import { createHmac, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import type { Database } from "@/lib/supabase/database.types";
import { hashToken, randomToken } from "@/lib/security";

/** Données de test isolées (identifiants aléatoires) et supprimées après chaque fichier. */

export function serviceClient() {
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function anonClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

/**
 * Client authentifié par un jeton signé localement pour un compte donné, y compris un compte
 * dont l'adresse n'est pas confirmée (qui ne peut pas se connecter par mot de passe).
 */
export function clientForUserId(userId: string) {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const header = encode({ alg: "HS256", typ: "JWT" });
  const now = Math.floor(Date.now() / 1000);
  const body = encode({ sub: userId, role: "authenticated", aud: "authenticated", iat: now, exp: now + 600 });
  const signature = createHmac("sha256", process.env.SUPABASE_JWT_SECRET!).update(`${header}.${body}`).digest("base64url");
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${header}.${body}.${signature}` } },
  });
}

const created = { users: [] as string[], sellers: [] as string[], ebooks: [] as string[], files: [] as string[] };

export type TestUser = { id: string; email: string; password: string };

export async function createUser(options: { email?: string; confirmed?: boolean } = {}): Promise<TestUser> {
  const email = options.email ?? `lecteur-${randomUUID()}@foliorive.test`;
  const password = `Mdp-${randomUUID()}`;
  const { data, error } = await serviceClient().auth.admin.createUser({
    email,
    password,
    email_confirm: options.confirmed ?? true,
  });
  if (error) throw error;
  created.users.push(data.user.id);
  return { id: data.user.id, email, password };
}

/** Client connecté au nom d'un utilisateur : la RLS s'applique comme dans l'application. */
export async function signIn(user: TestUser) {
  const client = anonClient();
  const { error } = await client.auth.signInWithPassword({ email: user.email, password: user.password });
  if (error) throw error;
  return client;
}

export async function createSeller(user: TestUser) {
  const slug = `vendeur-${randomUUID().slice(0, 8)}`;
  const { data, error } = await serviceClient()
    .from("sellers")
    .insert({ user_id: user.id, slug, display_name: `Vendeur ${slug}` })
    .select()
    .single();
  if (error) throw error;
  created.sellers.push(data.id);
  return data;
}

const PDF_BYTES = new TextEncoder().encode("%PDF-1.4\n% Foliorive test\n");

export async function createEbook(
  sellerId: string,
  options: { published?: boolean; priceCents?: number; withFile?: boolean } = {},
) {
  const { published = true, priceCents = 990, withFile = true } = options;
  const admin = serviceClient();
  const slug = `ebook-${randomUUID().slice(0, 8)}`;
  const { data: ebook, error } = await admin
    .from("ebooks")
    .insert({
      seller_id: sellerId,
      slug,
      title: `Titre ${slug}`,
      author_name: "Autrice Test",
      description: "Description de test.",
      price_cents: priceCents,
      cover_path: `covers/${sellerId}/${slug}.png`,
    })
    .select()
    .single();
  if (error) throw error;
  created.ebooks.push(ebook.id);

  if (withFile) {
    const path = `${sellerId}/${ebook.id}/pdf-${randomUUID()}.pdf`;
    const upload = await admin.storage.from("ebook-files").upload(path, PDF_BYTES, { contentType: "application/pdf" });
    if (upload.error) throw upload.error;
    created.files.push(path);
    await admin
      .from("ebook_files")
      .insert({ ebook_id: ebook.id, format: "pdf", storage_path: path, file_name: `${slug}.pdf`, size_bytes: PDF_BYTES.length })
      .throwOnError();
  }
  if (published) {
    await admin.from("ebooks").update({ status: "published" }).eq("id", ebook.id).throwOnError();
  }
  return { ...ebook, status: published ? ("published" as const) : ebook.status };
}

export async function createPendingOrder(
  ebook: { id: string; seller_id: string; title: string; price_cents: number | null },
  options: { userId?: string } = {},
) {
  const orderId = randomUUID();
  const secret = randomToken();
  const sessionId = `cs_test_${randomUUID().replaceAll("-", "")}`;
  await serviceClient()
    .from("orders")
    .insert({
      id: orderId,
      ebook_id: ebook.id,
      seller_id: ebook.seller_id,
      user_id: options.userId ?? null,
      ebook_title: ebook.title,
      amount_cents: ebook.price_cents ?? 990,
      currency: "eur",
      stripe_checkout_session_id: sessionId,
      confirmation_secret_hash: hashToken(secret),
    })
    .throwOnError();
  return { orderId, secret, sessionId };
}

export async function getOrder(orderId: string) {
  const { data, error } = await serviceClient().from("orders").select("*").eq("id", orderId).single();
  if (error) throw error;
  return data;
}

/** Session Checkout telle que Stripe l'envoie, réduite aux champs utilisés. */
export function checkoutSession(
  order: { orderId: string; sessionId: string },
  overrides: Partial<Stripe.Checkout.Session> = {},
): Stripe.Checkout.Session {
  return {
    id: order.sessionId,
    object: "checkout.session",
    client_reference_id: order.orderId,
    payment_status: "paid",
    status: "complete",
    amount_total: 990,
    currency: "eur",
    customer_details: { email: "Lectrice@Example.com" },
    payment_intent: `pi_${randomUUID().replaceAll("-", "")}`,
    ...overrides,
  } as Stripe.Checkout.Session;
}

/** Requête webhook signée comme le ferait Stripe (ou mal signée pour les tests de refus). */
export function webhookRequest(type: string, object: unknown, options: { badSignature?: boolean } = {}) {
  const payload = JSON.stringify({
    id: `evt_${randomUUID().replaceAll("-", "")}`,
    object: "event",
    type,
    api_version: "2026-01-01",
    created: Math.floor(Date.now() / 1000),
    livemode: false,
    pending_webhooks: 0,
    request: null,
    data: { object },
  });
  const signature = new Stripe(process.env.STRIPE_SECRET_KEY!).webhooks.generateTestHeaderString({
    payload,
    secret: options.badSignature ? "whsec_pas_le_bon_secret" : process.env.STRIPE_WEBHOOK_SECRET!,
  });
  return new Request("http://localhost:3000/api/stripe/webhook", {
    method: "POST",
    body: payload,
    headers: { "stripe-signature": signature, "content-type": "application/json" },
  });
}

export async function cleanup() {
  const admin = serviceClient();
  if (created.ebooks.length > 0) {
    await admin.from("orders").delete().in("ebook_id", created.ebooks).throwOnError();
    await admin.from("ebook_files").delete().in("ebook_id", created.ebooks).throwOnError();
    await admin.from("ebooks").delete().in("id", created.ebooks).throwOnError();
  }
  if (created.files.length > 0) await admin.storage.from("ebook-files").remove(created.files);
  if (created.sellers.length > 0) {
    await admin.from("activity_log").delete().in("seller_id", created.sellers).throwOnError();
    await admin.from("sellers").delete().in("id", created.sellers).throwOnError();
  }
  for (const id of created.users) await admin.auth.admin.deleteUser(id);
  created.users = [];
  created.sellers = [];
  created.ebooks = [];
  created.files = [];
}
