import "server-only";
import type { User } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Enums } from "@/lib/supabase/database.types";

/*
 * Comptes de la plateforme, pour l'administrateur uniquement (la page vérifie le rôle avant
 * d'appeler ces fonctions). Lecture avec la clé de service : les comptes vivent dans auth.users.
 */

export type UserRoleFilter = "tous" | "lecteurs" | "vendeurs" | "admins" | "bloques";

export const USER_ROLE_FILTERS: { value: UserRoleFilter; label: string }[] = [
  { value: "tous", label: "Tous les rôles" },
  { value: "lecteurs", label: "Lecteurs" },
  { value: "vendeurs", label: "Vendeurs" },
  { value: "admins", label: "Administrateurs" },
  { value: "bloques", label: "Comptes bloqués" },
];

export function isUserRoleFilter(value: unknown): value is UserRoleFilter {
  return USER_ROLE_FILTERS.some((filter) => filter.value === value);
}

export type PlatformUser = {
  id: string;
  email: string;
  /** Nom donné par Google ou nom de la boutique ; null si le compte n'en a pas. */
  name: string | null;
  createdAt: string;
  lastSignInAt: string | null;
  provider: string;
  isAdmin: boolean;
  seller: { id: string; slug: string; displayName: string } | null;
  purchases: number;
  spentCents: number;
  country: string | null;
  banned: boolean;
};

const regionNames = new Intl.DisplayNames(["fr"], { type: "region" });

type PaidOrder = { user_id: string | null; customer_email: string | null; amount_cents: number; customer_country: string | null; paid_at: string | null };
type SellerRow = { id: string; user_id: string; slug: string; display_name: string };

/** Une commande invitée compte pour le compte qui porte la même adresse e-mail. */
function belongsTo(order: { user_id: string | null; customer_email: string | null }, user: User): boolean {
  return order.user_id === user.id || (!order.user_id && order.customer_email === (user.email ?? "").toLowerCase());
}

function toPlatformUser(user: User, seller: SellerRow | undefined, isAdmin: boolean, orders: PaidOrder[], now: number): PlatformUser {
  const bought = orders.filter((order) => belongsTo(order, user));
  const latestCountry = bought
    .filter((order) => order.customer_country)
    .sort((a, b) => (b.paid_at ?? "").localeCompare(a.paid_at ?? ""))[0]?.customer_country;
  const meta = user.user_metadata ?? {};
  const googleName = typeof meta.full_name === "string" ? meta.full_name : typeof meta.name === "string" ? meta.name : null;

  return {
    id: user.id,
    email: user.email ?? "",
    name: googleName || seller?.display_name || null,
    createdAt: user.created_at,
    lastSignInAt: user.last_sign_in_at ?? null,
    provider: String(user.app_metadata?.provider ?? "email"),
    isAdmin,
    seller: seller ? { id: seller.id, slug: seller.slug, displayName: seller.display_name } : null,
    purchases: bought.length,
    spentCents: bought.reduce((total, order) => total + order.amount_cents, 0),
    country: latestCountry ? (regionNames.of(latestCountry) ?? latestCountry) : null,
    banned: Boolean(user.banned_until && new Date(user.banned_until).getTime() > now),
  };
}

function matchesRole(user: PlatformUser, role: UserRoleFilter): boolean {
  if (role === "lecteurs") return !user.seller && !user.isAdmin;
  if (role === "vendeurs") return user.seller !== null;
  if (role === "admins") return user.isAdmin;
  if (role === "bloques") return user.banned;
  return true;
}

export async function listPlatformUsers(search: string, role: UserRoleFilter = "tous"): Promise<PlatformUser[]> {
  const admin = createAdminClient();
  const [{ data, error }, sellers, admins, orders] = await Promise.all([
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    admin.from("sellers").select("id, user_id, slug, display_name").throwOnError(),
    admin.from("platform_admins").select("user_id").throwOnError(),
    admin.from("orders").select("user_id, customer_email, amount_cents, customer_country, paid_at").eq("status", "paid").throwOnError(),
  ]);
  if (error) throw new Error(`Comptes illisibles : ${error.message}`);

  const sellerByUser = new Map((sellers.data ?? []).map((seller) => [seller.user_id, seller]));
  const adminIds = new Set((admins.data ?? []).map((row) => row.user_id));
  const needle = search.trim().toLowerCase();
  const now = Date.now();

  return data.users
    .map((user) => toPlatformUser(user, sellerByUser.get(user.id), adminIds.has(user.id), orders.data ?? [], now))
    .filter((user) => !needle || user.email.toLowerCase().includes(needle) || (user.name ?? "").toLowerCase().includes(needle))
    .filter((user) => matchesRole(user, role))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export type UserOrder = {
  id: string;
  createdAt: string;
  ebookTitle: string;
  ebookSlug: string | null;
  amountCents: number;
  currency: string;
  status: Enums<"order_status">;
  deliveryStatus: Enums<"delivery_status">;
  source: string | null;
};

export type PlatformUserDetail = PlatformUser & {
  emailConfirmedAt: string | null;
  orders: UserOrder[];
  shop: { published: number; drafts: number; sales: number; revenueCents: number } | null;
};

const ORDER_FIELDS =
  "id, created_at, ebook_title, amount_cents, currency, status, delivery_status, source, user_id, customer_email, customer_country, paid_at, ebook:ebooks(slug)";

/** Fiche complète d'un compte : profil, commandes (y compris invitées à la même adresse), boutique. */
export async function getPlatformUser(userId: string): Promise<PlatformUserDetail | null> {
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.getUserById(userId);
  if (error || !data.user) return null;
  const user = data.user;
  const email = (user.email ?? "").toLowerCase();

  const [seller, adminRow, ownOrders, guestOrders] = await Promise.all([
    admin.from("sellers").select("id, user_id, slug, display_name").eq("user_id", userId).maybeSingle().throwOnError(),
    admin.from("platform_admins").select("user_id").eq("user_id", userId).maybeSingle().throwOnError(),
    admin.from("orders").select(ORDER_FIELDS).eq("user_id", userId).order("created_at", { ascending: false }).limit(50).throwOnError(),
    email
      ? admin.from("orders").select(ORDER_FIELDS).is("user_id", null).eq("customer_email", email).order("created_at", { ascending: false }).limit(50).throwOnError()
      : Promise.resolve({ data: [] }),
  ]);

  const orders = [...(ownOrders.data ?? []), ...(guestOrders.data ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const paid = orders.filter((order) => order.status === "paid");
  const base = toPlatformUser(user, seller.data ?? undefined, Boolean(adminRow.data), paid, Date.now());

  let shop: PlatformUserDetail["shop"] = null;
  if (seller.data) {
    const [ebooks, sales] = await Promise.all([
      admin.from("ebooks").select("status").eq("seller_id", seller.data.id).throwOnError(),
      admin.from("orders").select("amount_cents").eq("seller_id", seller.data.id).eq("status", "paid").throwOnError(),
    ]);
    shop = {
      published: (ebooks.data ?? []).filter((ebook) => ebook.status === "published").length,
      drafts: (ebooks.data ?? []).filter((ebook) => ebook.status === "draft").length,
      sales: (sales.data ?? []).length,
      revenueCents: (sales.data ?? []).reduce((total, order) => total + order.amount_cents, 0),
    };
  }

  return {
    ...base,
    emailConfirmedAt: user.email_confirmed_at ?? null,
    orders: orders.map((order) => ({
      id: order.id,
      createdAt: order.created_at,
      ebookTitle: order.ebook_title,
      ebookSlug: order.ebook?.slug ?? null,
      amountCents: order.amount_cents,
      currency: order.currency,
      status: order.status,
      deliveryStatus: order.delivery_status,
      source: order.source,
    })),
    shop,
  };
}
