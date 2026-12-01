import "server-only";
import { publicMediaUrl } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Enums } from "@/lib/supabase/database.types";
import { SOURCE_LABELS, TRAFFIC_SOURCES, type TrafficSource } from "@/lib/traffic";

/*
 * Chiffres de l'administration. Chaque fonction reçoit un périmètre déjà vérifié par la page :
 * null pour toute la plateforme (administrateur), ou l'identifiant d'un vendeur.
 * Les volumes d'une boutique d'ebooks restent modestes : l'agrégation se fait ici, en mémoire.
 */

const DAY_MS = 86_400_000;
const PERIOD_DAYS = 30;
const parisDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function dayKey(date: Date): string {
  return parisDay.format(date);
}

function periodDays(now: Date): string[] {
  return Array.from({ length: PERIOD_DAYS }, (_, index) =>
    dayKey(new Date(now.getTime() - (PERIOD_DAYS - 1 - index) * DAY_MS)),
  );
}

type Scope = string | null;

type SaleRow = {
  id: string;
  ebook_id: string;
  ebook_title: string;
  amount_cents: number;
  list_price_cents: number | null;
  currency: string;
  paid_at: string | null;
  created_at: string;
  status: Enums<"order_status">;
  delivery_status: Enums<"delivery_status">;
  customer_email: string | null;
  customer_country: string | null;
  source: TrafficSource;
};

const SALE_COLUMNS =
  "id, ebook_id, ebook_title, amount_cents, list_price_cents, currency, paid_at, created_at, status, delivery_status, customer_email, customer_country, source";

async function settledOrdersSince(scope: Scope, since: Date): Promise<SaleRow[]> {
  let query = createAdminClient()
    .from("orders")
    .select(SALE_COLUMNS)
    .in("status", ["paid", "refunded"])
    .gte("paid_at", since.toISOString());
  if (scope) query = query.eq("seller_id", scope);
  const { data, error } = await query.returns<SaleRow[]>();
  if (error) throw new Error(`Ventes illisibles : ${error.message}`);
  return data;
}

async function visitsSince(scope: Scope, since: Date) {
  let query = createAdminClient()
    .from("traffic_daily")
    .select("day, source, page, views")
    .gte("day", dayKey(since));
  if (scope) query = query.eq("seller_id", scope);
  const { data, error } = await query;
  if (error) throw new Error(`Visites illisibles : ${error.message}`);
  return data as { day: string; source: TrafficSource; page: string; views: number }[];
}

export type DailyPoint = { day: string; cents: number; sales: number };

function dailySeries(orders: SaleRow[], days: string[]): DailyPoint[] {
  const byDay = new Map(days.map((day) => [day, { day, cents: 0, sales: 0 }]));
  for (const order of orders) {
    if (order.status !== "paid" || !order.paid_at) continue;
    const point = byDay.get(dayKey(new Date(order.paid_at)));
    if (point) {
      point.cents += order.amount_cents;
      point.sales += 1;
    }
  }
  return [...byDay.values()];
}

function sumPaid(orders: SaleRow[]) {
  const paid = orders.filter((order) => order.status === "paid");
  return { cents: paid.reduce((total, order) => total + order.amount_cents, 0), count: paid.length };
}

// Vue d'ensemble -------------------------------------------------------------------------------

export type Overview = {
  revenue: { current: number; previous: number };
  sales: { current: number; previous: number };
  visits: { current: number; previous: number };
  daily: DailyPoint[];
  topEbooks: { ebookId: string; title: string; sales: number; cents: number; coverUrl: string | null }[];
  recentSales: Sale[];
  catalog: { published: number; drafts: number; onSale: number };
  alerts: { failedDeliveries: number; stalePending: number };
};

export async function getOverview(scope: Scope, now = new Date()): Promise<Overview> {
  const admin = createAdminClient();
  const periodStart = new Date(now.getTime() - PERIOD_DAYS * DAY_MS);
  const previousStart = new Date(now.getTime() - 2 * PERIOD_DAYS * DAY_MS);

  const hourAgo = new Date(now.getTime() - 3_600_000).toISOString();
  const dayAgo = new Date(now.getTime() - DAY_MS).toISOString();

  let ebookQuery = admin.from("ebooks").select("id, status, cover_path, sale_price_cents");
  let failedQuery = admin
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("status", "paid")
    .eq("delivery_status", "failed");
  // Paiements restés « en attente » plus d'une heure : signe d'un webhook qui n'arrive pas.
  let staleQuery = admin
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending")
    .lt("created_at", hourAgo)
    .gt("created_at", dayAgo);
  if (scope) {
    ebookQuery = ebookQuery.eq("seller_id", scope);
    failedQuery = failedQuery.eq("seller_id", scope);
    staleQuery = staleQuery.eq("seller_id", scope);
  }

  const [orders, visits, recent, ebooks, failed, stale] = await Promise.all([
    settledOrdersSince(scope, previousStart),
    visitsSince(scope, previousStart),
    listSales(scope, "toutes", 1, 5),
    ebookQuery.throwOnError(),
    failedQuery.throwOnError(),
    staleQuery.throwOnError(),
  ]);

  const current = orders.filter((order) => new Date(order.paid_at!) >= periodStart);
  const previous = orders.filter((order) => new Date(order.paid_at!) < periodStart);
  const currentKey = dayKey(periodStart);

  const top = new Map<string, { ebookId: string; title: string; sales: number; cents: number }>();
  for (const order of current) {
    if (order.status !== "paid") continue;
    const entry = top.get(order.ebook_id) ?? { ebookId: order.ebook_id, title: order.ebook_title, sales: 0, cents: 0 };
    entry.sales += 1;
    entry.cents += order.amount_cents;
    top.set(order.ebook_id, entry);
  }
  const covers = new Map((ebooks.data ?? []).map((ebook) => [ebook.id, publicMediaUrl(ebook.cover_path)]));

  return {
    revenue: { current: sumPaid(current).cents, previous: sumPaid(previous).cents },
    sales: { current: sumPaid(current).count, previous: sumPaid(previous).count },
    visits: {
      current: visits.filter((visit) => visit.day >= currentKey).reduce((total, visit) => total + visit.views, 0),
      previous: visits.filter((visit) => visit.day < currentKey).reduce((total, visit) => total + visit.views, 0),
    },
    daily: dailySeries(current, periodDays(now)),
    topEbooks: [...top.values()]
      .sort((a, b) => b.cents - a.cents)
      .slice(0, 5)
      .map((entry) => ({ ...entry, coverUrl: covers.get(entry.ebookId) ?? null })),
    recentSales: recent.sales,
    catalog: {
      published: (ebooks.data ?? []).filter((ebook) => ebook.status === "published").length,
      drafts: (ebooks.data ?? []).filter((ebook) => ebook.status === "draft").length,
      onSale: (ebooks.data ?? []).filter((ebook) => ebook.status === "published" && ebook.sale_price_cents !== null).length,
    },
    alerts: { failedDeliveries: failed.count ?? 0, stalePending: stale.count ?? 0 },
  };
}

// Revenus et paiements -------------------------------------------------------------------------

export type Sale = {
  id: string;
  createdAt: string;
  paidAt: string | null;
  ebookTitle: string;
  amountCents: number;
  listPriceCents: number | null;
  currency: string;
  customerEmail: string | null;
  customerCountry: string | null;
  source: TrafficSource;
  status: Enums<"order_status">;
  deliveryStatus: Enums<"delivery_status">;
};

export const SALE_FILTERS = {
  toutes: { label: "Toutes", statuses: ["paid", "pending", "failed", "refunded"] },
  payees: { label: "Payées", statuses: ["paid"] },
  attente: { label: "En attente", statuses: ["pending"] },
  echouees: { label: "Échouées", statuses: ["failed"] },
  remboursees: { label: "Remboursées", statuses: ["refunded"] },
} as const;

export type SaleFilter = keyof typeof SALE_FILTERS;

export async function listSales(
  scope: Scope,
  filter: SaleFilter,
  page: number,
  pageSize = 25,
): Promise<{ sales: Sale[]; total: number }> {
  const from = (page - 1) * pageSize;
  let query = createAdminClient()
    .from("orders")
    .select(SALE_COLUMNS, { count: "exact" })
    .in("status", [...SALE_FILTERS[filter].statuses])
    .order("created_at", { ascending: false })
    .range(from, from + pageSize - 1);
  if (scope) query = query.eq("seller_id", scope);
  const { data, error, count } = await query.returns<SaleRow[]>();
  if (error) throw new Error(`Ventes illisibles : ${error.message}`);
  return {
    total: count ?? 0,
    sales: data.map((row) => ({
      id: row.id,
      createdAt: row.created_at,
      paidAt: row.paid_at,
      ebookTitle: row.ebook_title,
      amountCents: row.amount_cents,
      listPriceCents: row.list_price_cents,
      currency: row.currency,
      customerEmail: row.customer_email,
      customerCountry: row.customer_country,
      source: row.source,
      status: row.status,
      deliveryStatus: row.delivery_status,
    })),
  };
}

export type RevenueSummary = {
  allTimeCents: number;
  periodCents: number;
  periodSales: number;
  averageCents: number;
  refunds: { count: number; cents: number };
  promoSales: number;
  daily: DailyPoint[];
};

export async function getRevenueSummary(scope: Scope, now = new Date()): Promise<RevenueSummary> {
  const periodStart = new Date(now.getTime() - PERIOD_DAYS * DAY_MS);
  let allTime = createAdminClient().from("orders").select("amount_cents, status").in("status", ["paid", "refunded"]);
  if (scope) allTime = allTime.eq("seller_id", scope);
  const [{ data: everything, error }, period] = await Promise.all([allTime, settledOrdersSince(scope, periodStart)]);
  if (error) throw new Error(`Revenus illisibles : ${error.message}`);

  const paid = sumPaid(period);
  const refunded = (everything ?? []).filter((order) => order.status === "refunded");
  return {
    allTimeCents: (everything ?? []).filter((order) => order.status === "paid").reduce((total, order) => total + order.amount_cents, 0),
    periodCents: paid.cents,
    periodSales: paid.count,
    averageCents: paid.count > 0 ? Math.round(paid.cents / paid.count) : 0,
    refunds: { count: refunded.length, cents: refunded.reduce((total, order) => total + order.amount_cents, 0) },
    promoSales: period.filter((order) => order.status === "paid" && order.list_price_cents !== null && order.list_price_cents > order.amount_cents).length,
    daily: dailySeries(period, periodDays(now)),
  };
}

// Provenance -----------------------------------------------------------------------------------

export type SourceStats = { source: TrafficSource; label: string; visits: number; sales: number; cents: number };
export type CountryStats = { code: string; name: string; flag: string; sales: number; cents: number };

const regionNames = new Intl.DisplayNames(["fr"], { type: "region" });

function flagOf(code: string): string {
  return String.fromCodePoint(...[...code].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65));
}

export async function getProvenance(scope: Scope, now = new Date()) {
  const since = new Date(now.getTime() - PERIOD_DAYS * DAY_MS);
  const [visits, orders] = await Promise.all([visitsSince(scope, since), settledOrdersSince(scope, since)]);
  const paid = orders.filter((order) => order.status === "paid");

  const sources: SourceStats[] = TRAFFIC_SOURCES.map((source) => ({
    source,
    label: SOURCE_LABELS[source],
    visits: visits.filter((visit) => visit.source === source).reduce((total, visit) => total + visit.views, 0),
    sales: paid.filter((order) => order.source === source).length,
    cents: paid.filter((order) => order.source === source).reduce((total, order) => total + order.amount_cents, 0),
  }))
    .filter((row) => row.visits > 0 || row.sales > 0)
    .sort((a, b) => b.visits - a.visits || b.sales - a.sales);

  const countries = new Map<string, CountryStats>();
  for (const order of paid) {
    const code = order.customer_country ?? "??";
    const entry =
      countries.get(code) ??
      (code === "??"
        ? { code, name: "Pays inconnu", flag: "", sales: 0, cents: 0 }
        : { code, name: regionNames.of(code) ?? code, flag: flagOf(code), sales: 0, cents: 0 });
    entry.sales += 1;
    entry.cents += order.amount_cents;
    countries.set(code, entry);
  }

  return {
    sources,
    countries: [...countries.values()].sort((a, b) => b.sales - a.sales),
    totals: {
      visits: visits.reduce((total, visit) => total + visit.views, 0),
      sales: paid.length,
    },
  };
}

// Journal --------------------------------------------------------------------------------------

export type ActivityRow = {
  id: number;
  createdAt: string;
  level: "info" | "warning" | "error";
  action: string;
  message: string;
};

export const JOURNAL_PAGE_SIZE = 50;

export async function listActivity(
  scope: Scope,
  level: "tout" | "info" | "warning" | "error",
  page: number,
): Promise<{ entries: ActivityRow[]; total: number }> {
  const from = (page - 1) * JOURNAL_PAGE_SIZE;
  let query = createAdminClient()
    .from("activity_log")
    .select("id, created_at, level, action, message", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + JOURNAL_PAGE_SIZE - 1);
  if (scope) query = query.eq("seller_id", scope);
  if (level !== "tout") query = query.eq("level", level);
  const { data, error, count } = await query;
  if (error) throw new Error(`Journal illisible : ${error.message}`);
  return {
    total: count ?? 0,
    entries: data.map((row) => ({
      id: row.id,
      createdAt: row.created_at,
      level: row.level as ActivityRow["level"],
      action: row.action,
      message: row.message,
    })),
  };
}

// Utilisateurs (administrateur de la plateforme) ------------------------------------------------

export type PlatformUser = {
  id: string;
  email: string;
  createdAt: string;
  lastSignInAt: string | null;
  provider: string;
  isAdmin: boolean;
  seller: { slug: string; displayName: string } | null;
  purchases: number;
  spentCents: number;
  banned: boolean;
};

export async function listPlatformUsers(search: string): Promise<PlatformUser[]> {
  const admin = createAdminClient();
  const [{ data: users, error }, sellers, admins, orders] = await Promise.all([
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    admin.from("sellers").select("user_id, slug, display_name").throwOnError(),
    admin.from("platform_admins").select("user_id").throwOnError(),
    admin.from("orders").select("user_id, customer_email, amount_cents").eq("status", "paid").throwOnError(),
  ]);
  if (error) throw new Error(`Comptes illisibles : ${error.message}`);

  const sellerByUser = new Map((sellers.data ?? []).map((seller) => [seller.user_id, seller]));
  const adminIds = new Set((admins.data ?? []).map((row) => row.user_id));
  const needle = search.trim().toLowerCase();
  const now = Date.now();

  return users.users
    .filter((user) => !needle || (user.email ?? "").toLowerCase().includes(needle))
    .map((user) => {
      const email = (user.email ?? "").toLowerCase();
      const bought = (orders.data ?? []).filter(
        (order) => order.user_id === user.id || (!order.user_id && order.customer_email === email),
      );
      const seller = sellerByUser.get(user.id);
      return {
        id: user.id,
        email: user.email ?? "",
        createdAt: user.created_at,
        lastSignInAt: user.last_sign_in_at ?? null,
        provider: String(user.app_metadata?.provider ?? "email"),
        isAdmin: adminIds.has(user.id),
        seller: seller ? { slug: seller.slug, displayName: seller.display_name } : null,
        purchases: bought.length,
        spentCents: bought.reduce((total, order) => total + order.amount_cents, 0),
        banned: Boolean(user.banned_until && new Date(user.banned_until).getTime() > now),
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
