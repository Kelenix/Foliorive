import "server-only";
import { z } from "zod";
import type { EbookFormat } from "@/lib/format";
import { hashToken, tokenMatchesHash } from "@/lib/security";
import { createDownloadLink } from "@/lib/storage";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { fulfillCheckoutSession } from "./fulfillment";

export type OrderStatus = "pending" | "paid" | "expired" | "failed" | "refunded";

export type ViewerOrder = {
  id: string;
  status: OrderStatus;
  ebookId: string;
  ebookTitle: string;
  amountCents: number;
  currency: string;
  customerEmail: string | null;
  formats: EbookFormat[];
};

/** Preuves d'accès présentées par le visiteur : cookie posé au paiement, ou compte connecté. */
export type OrderCredentials = {
  cookieSecret?: string | null;
  userId?: string | null;
};

const ORDER_COLUMNS =
  "id, status, ebook_id, ebook_title, amount_cents, currency, customer_email, user_id, confirmation_secret_hash, stripe_checkout_session_id, ebooks(ebook_files(format))";

type OrderRow = {
  id: string;
  status: OrderStatus;
  ebook_id: string;
  ebook_title: string;
  amount_cents: number;
  currency: string;
  customer_email: string | null;
  user_id: string | null;
  confirmation_secret_hash: string;
  stripe_checkout_session_id: string;
  ebooks: { ebook_files: { format: EbookFormat }[] } | null;
};

function toViewerOrder(row: OrderRow): ViewerOrder {
  return {
    id: row.id,
    status: row.status,
    ebookId: row.ebook_id,
    ebookTitle: row.ebook_title,
    amountCents: row.amount_cents,
    currency: row.currency,
    customerEmail: row.customer_email,
    formats: row.ebooks?.ebook_files.map((file) => file.format) ?? [],
  };
}

function canView(row: OrderRow, credentials: OrderCredentials): boolean {
  if (credentials.userId && row.user_id === credentials.userId) return true;
  return Boolean(
    credentials.cookieSecret && tokenMatchesHash(credentials.cookieSecret, row.confirmation_secret_hash),
  );
}

async function loadOrder(orderId: string): Promise<OrderRow | null> {
  if (!z.uuid().safeParse(orderId).success) return null;
  const { data, error } = await createAdminClient()
    .from("orders")
    .select(ORDER_COLUMNS)
    .eq("id", orderId)
    .maybeSingle<OrderRow>();
  if (error) throw new Error(`Commande illisible : ${error.message}`);
  return data;
}

/** Commande visible uniquement par son acheteur. Renvoie null sans rien révéler sinon. */
export async function getOrderForViewer(
  orderId: string,
  credentials: OrderCredentials,
): Promise<ViewerOrder | null> {
  const row = await loadOrder(orderId);
  return row && canView(row, credentials) ? toViewerOrder(row) : null;
}

/**
 * Page de confirmation : si le webhook n'est pas encore arrivé, on interroge Stripe et on
 * lance la même finalisation, sans risque de doublon.
 */
export async function refreshPendingOrder(
  orderId: string,
  credentials: OrderCredentials,
): Promise<ViewerOrder | null> {
  const row = await loadOrder(orderId);
  if (!row || !canView(row, credentials)) return null;
  if (row.status !== "pending") return toViewerOrder(row);

  try {
    const session = await stripe().checkout.sessions.retrieve(row.stripe_checkout_session_id);
    if (session.payment_status !== "paid") return toViewerOrder(row);
    await fulfillCheckoutSession(session);
  } catch (error) {
    // Stripe injoignable : on affiche l'attente, le webhook finalisera la commande.
    console.error("[commande] vérification Stripe impossible", { orderId, error });
    return toViewerOrder(row);
  }
  const refreshed = await loadOrder(orderId);
  return refreshed ? toViewerOrder(refreshed) : null;
}

/** Commande retrouvée grâce au jeton du lien envoyé par e-mail. */
export async function getOrderByDownloadToken(token: string): Promise<ViewerOrder | null> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const { data, error } = await createAdminClient()
    .from("orders")
    .select(ORDER_COLUMNS)
    .eq("download_token_hash", hashToken(token))
    .maybeSingle<OrderRow>();
  if (error) throw new Error(`Commande illisible : ${error.message}`);
  return data ? toViewerOrder(data) : null;
}

export type DownloadRequest =
  | { token: string; format: EbookFormat }
  | { orderId: string; format: EbookFormat; credentials: OrderCredentials };

/**
 * Produit un lien temporaire vers le fichier, seulement pour une commande payée et un
 * demandeur autorisé. Renvoie null dans tous les autres cas.
 */
export async function resolveDownload(request: DownloadRequest): Promise<string | null> {
  const order =
    "token" in request
      ? await getOrderByDownloadToken(request.token)
      : await getOrderForViewer(request.orderId, request.credentials);
  if (!order || order.status !== "paid") return null;

  const { data: file, error } = await createAdminClient()
    .from("ebook_files")
    .select("storage_path, file_name")
    .eq("ebook_id", order.ebookId)
    .eq("format", request.format)
    .maybeSingle();
  if (error) throw new Error(`Fichier illisible : ${error.message}`);
  if (!file) return null;

  return createDownloadLink(file.storage_path, file.file_name);
}
