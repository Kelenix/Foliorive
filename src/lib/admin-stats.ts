import "server-only";
import { closeAbandonedCheckouts } from "@/lib/orders/fulfillment";
import { publicMediaUrl } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Enums } from "@/lib/supabase/database.types";
import { CHANNEL_LABELS, type Channel, sourceChannel, sourceLabel, type TrafficSource } from "@/lib/traffic";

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
  await closeAbandonedCheckouts(now);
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
  // Un paiement en cours n'est pas encore une vente : il n'apparaît que sous « En attente ».
  toutes: { label: "Toutes", statuses: ["paid", "failed", "refunded"] },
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

export type SourceStats = { source: TrafficSource; label: string; channel: Channel; visits: number; sales: number; cents: number };
export type CountryStats = { code: string; name: string; flag: string; sales: number; cents: number };

const regionNames = new Intl.DisplayNames(["fr"], { type: "region" });

function flagOf(code: string): string {
  return String.fromCodePoint(...[...code].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65));
}

/** Périodes proposées sur la page Provenance, en jours. */
export const PROVENANCE_PERIODS = [
  { days: 7, label: "7 jours" },
  { days: 30, label: "30 jours" },
  { days: 90, label: "90 jours" },
  { days: 365, label: "12 mois" },
] as const;

type TrafficTotals = {
  by_day: { day: string; views: number }[];
  by_source: { source: TrafficSource; views: number }[];
  by_country: { country: string | null; views: number }[];
};

export type ProvenanceDay = { day: string; visits: number; sales: number; cents: number };
export type ChannelStats = { channel: Channel; label: string; visits: number; sales: number; cents: number };
export type VisitorCountry = { code: string; name: string; flag: string; visits: number };

function countryName(code: string) {
  return { code, name: regionNames.of(code) ?? code, flag: flagOf(code) };
}

export async function getProvenance(scope: Scope, days: number = PERIOD_DAYS, now = new Date()) {
  const dayList = Array.from({ length: days }, (_, index) => dayKey(new Date(now.getTime() - (days - 1 - index) * DAY_MS)));
  const since = new Date(now.getTime() - days * DAY_MS);
  const [{ data, error }, orders] = await Promise.all([
    createAdminClient().rpc("traffic_totals", { p_since: dayList[0], p_seller_id: scope ?? undefined }),
    settledOrdersSince(scope, since),
  ]);
  if (error) throw new Error(`Visites illisibles : ${error.message}`);
  const traffic = data as unknown as TrafficTotals;
  const paid = orders.filter((order) => order.status === "paid");

  // Visites et ventes jour par jour, jours sans activité compris.
  const byDay = new Map(dayList.map((day) => [day, { day, visits: 0, sales: 0, cents: 0 }]));
  for (const row of traffic.by_day) {
    const entry = byDay.get(row.day);
    if (entry) entry.visits = row.views;
  }
  for (const order of paid) {
    const entry = order.paid_at ? byDay.get(dayKey(new Date(order.paid_at))) : undefined;
    if (entry) {
      entry.sales += 1;
      entry.cents += order.amount_cents;
    }
  }

  // Toutes les sources vues sur la période : réseaux connus, annuaires, campagnes, autres sites.
  const visitsBySource = new Map(traffic.by_source.map((row) => [row.source, row.views]));
  const seen = new Set<TrafficSource>([...visitsBySource.keys(), ...paid.map((order) => order.source)]);
  const sources: SourceStats[] = [...seen]
    .map((source) => {
      const sold = paid.filter((order) => order.source === source);
      return {
        source,
        label: sourceLabel(source),
        channel: sourceChannel(source),
        visits: visitsBySource.get(source) ?? 0,
        sales: sold.length,
        cents: sold.reduce((total, order) => total + order.amount_cents, 0),
      };
    })
    .filter((row) => row.visits > 0 || row.sales > 0)
    .sort((a, b) => b.visits - a.visits || b.sales - a.sales);

  const channels: ChannelStats[] = (Object.keys(CHANNEL_LABELS) as Channel[])
    .map((channel) => {
      const rows = sources.filter((row) => row.channel === channel);
      return {
        channel,
        label: CHANNEL_LABELS[channel],
        visits: rows.reduce((total, row) => total + row.visits, 0),
        sales: rows.reduce((total, row) => total + row.sales, 0),
        cents: rows.reduce((total, row) => total + row.cents, 0),
      };
    })
    .filter((row) => row.visits > 0 || row.sales > 0)
    .sort((a, b) => b.visits - a.visits || b.sales - a.sales);

  const visitorCountries: VisitorCountry[] = traffic.by_country
    .map((row) => (row.country ? { ...countryName(row.country), visits: row.views } : { code: "??", name: "Pays inconnu", flag: "", visits: row.views }))
    .sort((a, b) => b.visits - a.visits);

  const countries = new Map<string, CountryStats>();
  for (const order of paid) {
    const code = order.customer_country ?? "??";
    const entry =
      countries.get(code) ?? (code === "??" ? { code, name: "Pays inconnu", flag: "", sales: 0, cents: 0 } : { ...countryName(code), sales: 0, cents: 0 });
    entry.sales += 1;
    entry.cents += order.amount_cents;
    countries.set(code, entry);
  }

  const visits = traffic.by_day.reduce((total, row) => total + row.views, 0);
  return {
    daily: [...byDay.values()] as ProvenanceDay[],
    channels,
    sources,
    visitorCountries,
    countries: [...countries.values()].sort((a, b) => b.sales - a.sales),
    totals: {
      visits,
      sales: paid.length,
      cents: paid.reduce((total, order) => total + order.amount_cents, 0),
      conversion: visits > 0 ? paid.length / visits : 0,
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
