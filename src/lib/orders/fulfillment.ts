import "server-only";
import type Stripe from "stripe";
import { sendDeliveryEmail } from "@/lib/email/delivery";
import { siteUrl } from "@/lib/env";
import { hashToken, randomToken } from "@/lib/security";
import { createAdminClient } from "@/lib/supabase/admin";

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
    .select("id, status, amount_cents, currency")
    .eq("id", orderId)
    .eq("stripe_checkout_session_id", session.id)
    .maybeSingle();
  if (error) throw new Error(`Commande illisible : ${error.message}`);
  if (!order) return "unknown_order";
  if (order.status !== "pending") return "already_processed";
  if (session.amount_total !== order.amount_cents || session.currency !== order.currency) {
    console.error("[commande] montant Stripe différent de la commande", { orderId });
    return "amount_mismatch";
  }

  const downloadToken = randomToken();
  const { data: paid, error: updateError } = await admin
    .from("orders")
    .update({
      status: "paid",
      paid_at: new Date().toISOString(),
      customer_email: session.customer_details?.email?.toLowerCase() ?? null,
      stripe_payment_intent_id: paymentIntentId(session),
      download_token_hash: hashToken(downloadToken),
      delivery_status: "sending",
      delivery_attempts: 1,
    })
    .eq("id", orderId)
    .eq("status", "pending")
    .select("id, ebook_title, customer_email")
    .maybeSingle();
  if (updateError) throw new Error(`Commande non validée : ${updateError.message}`);
  if (!paid) return "already_processed";

  await deliver(paid.id, paid.customer_email, paid.ebook_title, downloadToken, 1);
  return "fulfilled";
}

async function deliver(
  orderId: string,
  to: string | null,
  ebookTitle: string,
  downloadToken: string,
  attempt: number,
): Promise<boolean> {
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
    .select("id, status, customer_email, ebook_title, delivery_attempts")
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

  const sent = await deliver(order.id, order.customer_email, order.ebook_title, downloadToken, attempt);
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

/** Un remboursement total retire l'accès au fichier. */
export async function markPaymentRefunded(paymentIntent: string): Promise<void> {
  await createAdminClient()
    .from("orders")
    .update({ status: "refunded" })
    .eq("stripe_payment_intent_id", paymentIntent)
    .eq("status", "paid")
    .throwOnError();
}
