import "server-only";
import { randomUUID } from "node:crypto";
import type Stripe from "stripe";
import type { CurrentUser } from "@/lib/auth";
import { siteUrl } from "@/lib/env";
import { hashToken, randomToken } from "@/lib/security";
import { publicMediaUrl } from "@/lib/storage";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

export const ORDER_COOKIE_PREFIX = "foliorive_commande_";
export const ORDER_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

export function orderCookieName(orderId: string): string {
  return `${ORDER_COOKIE_PREFIX}${orderId}`;
}

type CheckoutEbook = {
  id: string;
  slug: string;
  title: string;
  authorName: string;
  priceCents: number;
  currency: string;
  coverPath: string | null;
  sellerId: string;
};

/** Paramètres de la session Stripe, construits uniquement à partir de la base. */
export function buildCheckoutParams(
  ebook: CheckoutEbook,
  orderId: string,
  customerEmail: string | null,
): Stripe.Checkout.SessionCreateParams {
  const coverUrl = publicMediaUrl(ebook.coverPath);
  return {
    mode: "payment",
    locale: "fr",
    client_reference_id: orderId,
    metadata: { order_id: orderId, ebook_id: ebook.id, seller_id: ebook.sellerId },
    payment_intent_data: { metadata: { order_id: orderId } },
    ...(customerEmail ? { customer_email: customerEmail } : {}),
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: ebook.currency,
          unit_amount: ebook.priceCents,
          product_data: {
            name: ebook.title,
            description: `Ebook de ${ebook.authorName}`,
            // Stripe exige une adresse publique en https pour afficher la couverture.
            ...(coverUrl?.startsWith("https://") ? { images: [coverUrl] } : {}),
          },
        },
      },
    ],
    consent_collection: { terms_of_service: "required" },
    custom_text: {
      terms_of_service_acceptance: {
        message: `Je veux recevoir mon ebook tout de suite et je renonce à mon droit de rétractation. J'accepte les [conditions générales de vente](${siteUrl("/cgv")}).`,
      },
      submit: { message: "Ton lien de téléchargement arrive par e-mail juste après le paiement." },
    },
    success_url: siteUrl(`/commande/${orderId}`),
    cancel_url: siteUrl(`/ebooks/${ebook.slug}`),
  };
}

export type StartCheckoutResult =
  | { ok: true; orderId: string; checkoutUrl: string; confirmationSecret: string }
  | { ok: false; reason: "unavailable" };

/**
 * Crée la session Stripe puis la commande « en attente » qui lui correspond. Le prix vient
 * de la base, jamais du navigateur. Un compte connecté est rattaché à la commande ici.
 */
export async function startCheckout(
  ebookId: string,
  user: CurrentUser | null,
): Promise<StartCheckoutResult> {
  const admin = createAdminClient();
  const { data: row, error } = await admin
    .from("ebooks")
    .select("id, slug, title, author_name, price_cents, currency, cover_path, seller_id, status")
    .eq("id", ebookId)
    .maybeSingle();
  if (error) throw new Error(`Ebook illisible : ${error.message}`);
  if (!row || row.status !== "published" || row.price_cents === null) {
    return { ok: false, reason: "unavailable" };
  }

  const ebook: CheckoutEbook = {
    id: row.id,
    slug: row.slug,
    title: row.title,
    authorName: row.author_name,
    priceCents: row.price_cents,
    currency: row.currency,
    coverPath: row.cover_path,
    sellerId: row.seller_id,
  };
  const orderId = randomUUID();
  const confirmationSecret = randomToken();

  const session = await stripe().checkout.sessions.create(
    buildCheckoutParams(ebook, orderId, user?.email ?? null),
    { idempotencyKey: `checkout-${orderId}` },
  );
  if (!session.url) throw new Error("Stripe n'a pas renvoyé d'adresse de paiement");

  const { error: insertError } = await admin.from("orders").insert({
    id: orderId,
    ebook_id: ebook.id,
    seller_id: ebook.sellerId,
    user_id: user?.id ?? null,
    ebook_title: ebook.title,
    amount_cents: ebook.priceCents,
    currency: ebook.currency,
    stripe_checkout_session_id: session.id,
    confirmation_secret_hash: hashToken(confirmationSecret),
  });
  // Sans commande en base, la session Stripe inutilisée expirera d'elle-même.
  if (insertError) throw new Error(`Commande non enregistrée : ${insertError.message}`);

  return { ok: true, orderId, checkoutUrl: session.url, confirmationSecret };
}
