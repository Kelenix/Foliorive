import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { BrowserContext } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local", quiet: true });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

export const DEMO_SELLER = { email: "vendeur@foliorive.test", password: "foliorive-demo-local" };

export function service() {
  return createClient(url, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const createdUsers: string[] = [];
const createdOrders: string[] = [];

export async function createReader(email = `lecteur-${randomUUID()}@foliorive.test`) {
  const password = `Mdp-${randomUUID()}`;
  const { data, error } = await service().auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  createdUsers.push(data.user.id);
  return { id: data.user.id, email, password };
}

/** Ouvre une vraie session Supabase et la dépose dans le navigateur, comme après Google. */
export async function signInBrowser(context: BrowserContext, user: { email: string; password: string }) {
  const jar = new Map<string, string>();
  const client = createServerClient(url, publishableKey, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (cookies) => cookies.forEach(({ name, value }) => (value ? jar.set(name, value) : jar.delete(name))),
    },
  });
  const { error } = await client.auth.signInWithPassword(user);
  if (error) throw error;
  await context.addCookies(
    [...jar].map(([name, value]) => ({ name, value, domain: "localhost", path: "/", sameSite: "Lax" as const })),
  );
}

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

/** Commande payée sur un ebook de démo, avec son jeton de téléchargement et son secret. */
export async function createPaidOrder(slug: string, options: { email?: string; userId?: string } = {}) {
  const admin = service();
  const { data: ebook, error } = await admin
    .from("ebooks")
    .select("id, seller_id, title, price_cents")
    .eq("slug", slug)
    .single();
  if (error) throw error;
  const orderId = randomUUID();
  const token = randomBytes(32).toString("base64url");
  const secret = randomBytes(32).toString("base64url");
  const { error: insertError } = await admin.from("orders").insert({
    id: orderId,
    ebook_id: ebook.id,
    seller_id: ebook.seller_id,
    user_id: options.userId ?? null,
    ebook_title: ebook.title,
    amount_cents: ebook.price_cents,
    currency: "eur",
    customer_email: (options.email ?? "lecteur@example.com").toLowerCase(),
    status: "paid",
    paid_at: new Date().toISOString(),
    stripe_checkout_session_id: `cs_test_${randomUUID().replaceAll("-", "")}`,
    confirmation_secret_hash: sha256(secret),
    download_token_hash: sha256(token),
    delivery_status: "sent",
  });
  if (insertError) throw insertError;
  createdOrders.push(orderId);
  return { orderId, token, secret, title: ebook.title as string };
}

/** Supprime un ebook créé pendant un test, ses fichiers compris. */
export async function deleteEbookByTitle(title: string) {
  const admin = service();
  const { data: ebooks } = await admin.from("ebooks").select("id, cover_path, ebook_files(storage_path)").eq("title", title);
  for (const ebook of ebooks ?? []) {
    if (ebook.cover_path) await admin.storage.from("public-media").remove([ebook.cover_path]);
    const files = (ebook.ebook_files as { storage_path: string }[]).map((file) => file.storage_path);
    if (files.length > 0) await admin.storage.from("ebook-files").remove(files);
    await admin.from("ebook_files").delete().eq("ebook_id", ebook.id);
    await admin.from("ebooks").delete().eq("id", ebook.id);
  }
}

/** Dernier code de connexion reçu dans Mailpit (boîte mail du Supabase local). */
export async function latestLoginCode(email: string): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const search = await fetch(`http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`);
    const { messages } = (await search.json()) as { messages?: { ID: string }[] };
    if (messages?.length) {
      const message = (await (await fetch(`http://127.0.0.1:54324/api/v1/message/${messages[0].ID}`)).json()) as { HTML: string };
      const code = message.HTML.replace(/<[^>]+>/g, " ").match(/\b(\d{6})\b/)?.[1];
      if (code) return code;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Aucun code reçu pour ${email}`);
}

export async function deleteUserByEmail(email: string) {
  const admin = service();
  const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const user = data.users.find((candidate) => candidate.email === email);
  if (user) await admin.auth.admin.deleteUser(user.id);
}

export async function cleanup() {
  const admin = service();
  if (createdOrders.length > 0) await admin.from("orders").delete().in("id", createdOrders);
  // Un profil vendeur empêche la suppression du compte : on le retire d'abord (comptes de test sans ebook).
  if (createdUsers.length > 0) await admin.from("sellers").delete().in("user_id", createdUsers);
  for (const id of createdUsers) await admin.auth.admin.deleteUser(id);
  createdOrders.length = 0;
  createdUsers.length = 0;
}
