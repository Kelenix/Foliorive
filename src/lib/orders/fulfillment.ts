import "server-only";
import type Stripe from "stripe";
import { logActivity } from "@/lib/activity";
import { sendDeliveryEmail } from "@/lib/email/delivery";
import { siteUrl } from "@/lib/env";
import { hashToken, randomToken } from "@/lib/security";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { CHECKOUT_TTL_MINUTES } from "./checkout";

export type FulfillmentOutcome =
  | "fulfilled"
  | "already_processed"
  | "not_paid"
  | "unknown_order"
  | "amount_mismatch";

function paymentIntentId(session: Stripe.Checkout.Session): string | null {
  const intent = session.payment_intent;
  if (!intent) return null;
  return typeof intent === "string" ? intent : intent.id;
}

/**
 * Finalise une commande payée. Appelée par le webhook et par la page de confirmation :
 * le passage « en attente » vers « payée » est une seule mise à jour conditionnelle, donc un
 * seul appel gagne, quel que soit le nombre de webhooks reçus, et lui seul envoie l'e-mail.
 */
export async function fulfillCheckoutSession(
  session: Stripe.Checkout.Session,
): Promise<FulfillmentOutcome> {
  if (session.payment_status !== "paid") return "not_paid";
  const orderId = session.client_reference_id;
  if (!orderId) return "unknown_order";

  const admin = createAdminClient();
  const { data: order, error } = await admin
    .from("orders")
    .select("id, status, amount_cents, currency, seller_id")
    .eq("id", orderId)
    .eq("stripe_checkout_session_id", session.id)
    .maybeSingle();
  if (error) throw new Error(`Commande illisible : ${error.message}`);
  if (!order) return "unknown_order";
  if (order.status !== "pending") return "already_processed";
  if (session.amount_total !== order.amount_cents || session.currency !== order.currency) {
    console.error("[commande] montant Stripe différent de la commande", { orderId });
    await logActivity({
      level: "error",
      action: "commande.montant_incoherent",
      message: "Paiement reçu avec un montant différent de la commande : commande non validée.",
      sellerId: order.seller_id,
      details: { orderId, stripeAmount: session.amount_total, orderAmount: order.amount_cents },
    });
    return "amount_mismatch";
  }

  const downloadToken = randomToken();
  const { data: paid, error: updateError } = await admin
    .from("orders")
    .update({
      status: "paid",
      paid_at: new Date().toISOString(),
      customer_email: session.customer_details?.email?.toLowerCase() ?? null,
      customer_country: session.customer_details?.address?.country?.toUpperCase() ?? null,
      stripe_payment_intent_id: paymentIntentId(session),
      download_token_hash: hashToken(downloadToken),
      delivery_status: "sending",
      delivery_attempts: 1,
    })
    .eq("id", orderId)
    .eq("status", "pending")
    .select("id, ebook_title, customer_email, amount_cents, currency, seller_id")
    .maybeSingle();
  if (updateError) throw new Error(`Commande non validée : ${updateError.message}`);
  if (!paid) return "already_processed";

  await logActivity({
    action: "commande.payee",
    message: `Vente de « ${paid.ebook_title} » (${(paid.amount_cents / 100).toFixed(2)} ${paid.currency.toUpperCase()}).`,
    sellerId: paid.seller_id,
    details: { orderId: paid.id },
  });

  await deliver({ orderId: paid.id, sellerId: paid.seller_id, to: paid.customer_email, ebookTitle: paid.ebook_title, downloadToken, attempt: 1 });
  return "fulfilled";
}

async function deliver({
  orderId,
  sellerId,
  to,
  ebookTitle,
  downloadToken,
  attempt,
}: {
  orderId: string;
  sellerId: string;
  to: string | null;
  ebookTitle: string;
  downloadToken: string;
  attempt: number;
}): Promise<boolean> {
  const admin = createAdminClient();
  try {
    if (!to) throw new Error("Adresse e-mail du client absente");
    await sendDeliveryEmail({
      to,
      ebookTitle,
      downloadUrl: siteUrl(`/telechargement/${downloadToken}`),
      idempotencyKey: `livraison-${orderId}-${attempt}`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[livraison] échec de l'envoi", { orderId, message });
    await logActivity({
      level: "warning",
      action: "livraison.echec",
      message: `E-mail de livraison non envoyé pour « ${ebookTitle} » : ${message}`.slice(0, 500),
      sellerId,
      details: { orderId },
    });
    await admin
      .from("orders")
      .update({ delivery_status: "failed", delivery_error: message.slice(0, 500) })
      .eq("id", orderId)
      .throwOnError();
    return false;
  }
  await admin
    .from("orders")
    .update({ delivery_status: "sent", delivered_at: new Date().toISOString(), delivery_error: null })
    .eq("id", orderId)
    .throwOnError();
  return true;
}

export type ResendResult = { ok: boolean; message: string };

/**
 * Renvoie le lien d'une commande payée appartenant au vendeur. Un nouveau jeton remplace
 * l'ancien : le lien précédent cesse de fonctionner.
 */
export async function resendDelivery(orderId: string, sellerId: string): Promise<ResendResult> {
  const admin = createAdminClient();
  const { data: order, error } = await admin
    .from("orders")
    .select("id, status, customer_email, ebook_title, delivery_attempts, seller_id")
    .eq("id", orderId)
    .eq("seller_id", sellerId)
    .maybeSingle();
  if (error) throw new Error(`Commande illisible : ${error.message}`);
  if (!order || order.status !== "paid") {
    return { ok: false, message: "Seule une commande payée peut recevoir un nouveau lien." };
  }

  const attempt = order.delivery_attempts + 1;
  const downloadToken = randomToken();
  await admin
    .from("orders")
    .update({
      download_token_hash: hashToken(downloadToken),
      delivery_status: "sending",
      delivery_attempts: attempt,
    })
    .eq("id", order.id)
    .eq("status", "paid")
    .throwOnError();

  const sent = await deliver({
    orderId: order.id,
    sellerId: order.seller_id,
    to: order.customer_email,
    ebookTitle: order.ebook_title,
    downloadToken,
    attempt,
  });
  return sent
    ? { ok: true, message: `Nouveau lien envoyé à ${order.customer_email}.` }
    : { ok: false, message: "L'envoi a échoué. L'accès reste ouvert, tu peux réessayer." };
}

export async function markCheckoutClosed(
  sessionId: string,
  status: "expired" | "failed",
): Promise<void> {
  await createAdminClient()
    .from("orders")
    .update({ status })
    .eq("stripe_checkout_session_id", sessionId)
    .eq("status", "pending")
    .throwOnError();
}

/**
 * Ferme les paiements abandonnés, même si Stripe n'a pas prévenu le site. Chaque commande encore
 * « en attente » après la durée de vie de sa page de paiement est vérifiée auprès de Stripe :
 * session expirée ou inconnue (une session de test après le passage en mode réel) → « expirée » ;
 * session payée → commande finalisée (rattrape un webhook perdu) ; encore ouverte → inchangée.
 * Ne bloque jamais la page qui l'appelle.
 */
export async function closeAbandonedCheckouts(now = new Date()): Promise<void> {
  try {
    const cutoff = new Date(now.getTime() - CHECKOUT_TTL_MINUTES * 60_000).toISOString();
    const { data } = await createAdminClient()
      .from("orders")
      .select("stripe_checkout_session_id")
      .eq("status", "pending")
      .lt("created_at", cutoff)
      .order("created_at")
      .limit(20)
      .throwOnError();
    await Promise.all(
      (data ?? []).map(async ({ stripe_checkout_session_id: sessionId }) => {
        try {
          const session = await stripe().checkout.sessions.retrieve(sessionId);
          if (session.status === "expired") await markCheckoutClosed(sessionId, "expired");
          else if (session.payment_status === "paid") await fulfillCheckoutSession(session);
        } catch (error) {
          if ((error as { code?: string }).code === "resource_missing") await markCheckoutClosed(sessionId, "expired");
          else throw error;
        }
      }),
    );
  } catch (error) {
    console.error("[commande] fermeture des paiements abandonnés impossible", { error });
  }
}

/** Un remboursement total retire l'accès au fichier. */
export async function markPaymentRefunded(paymentIntent: string): Promise<void> {
  const { data } = await createAdminClient()
    .from("orders")
    .update({ status: "refunded" })
    .eq("stripe_payment_intent_id", paymentIntent)
    .eq("status", "paid")
    .select("id, ebook_title, seller_id")
    .throwOnError();
  for (const order of data ?? []) {
    await logActivity({
      level: "warning",
      action: "commande.remboursee",
      message: `Commande remboursée : « ${order.ebook_title} ». Le téléchargement est fermé.`,
      sellerId: order.seller_id,
      details: { orderId: order.id },
    });
  }
}
