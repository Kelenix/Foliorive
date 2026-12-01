/** Origines de visite suivies. Utilisable côté navigateur et côté serveur. */
export const TRAFFIC_SOURCES = ["tiktok", "instagram", "facebook", "youtube", "google", "direct", "autre"] as const;

export type TrafficSource = (typeof TRAFFIC_SOURCES)[number];

export const SOURCE_LABELS: Record<TrafficSource, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  facebook: "Facebook",
  youtube: "YouTube",
  google: "Google",
  direct: "Accès direct",
  autre: "Autres sites",
};

const RULES: [TrafficSource, RegExp][] = [
  ["tiktok", /(^|\.)tiktok\.com$|^tiktok$|^tt$/],
  ["instagram", /(^|\.)instagram\.com$|^instagram$|^ig$/],
  ["facebook", /(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$|^facebook$|^fb$/],
  ["youtube", /(^|\.)(youtube\.com|youtu\.be)$|^youtube$|^yt$/],
  ["google", /(^|\.)google\.[a-z.]+$|^google$/],
];

/**
 * Origine d'une visite : le paramètre utm_source (ou ref) d'abord, sinon le site d'où vient le
 * visiteur. Un lien venant de Foliorive lui-même compte comme un accès direct.
 */
export function classifySource(input: { utm?: string | null; referrer?: string | null; ownHost?: string }): TrafficSource {
  const tag = input.utm?.trim().toLowerCase();
  if (tag) return RULES.find(([, pattern]) => pattern.test(tag))?.[0] ?? "autre";

  if (!input.referrer) return "direct";
  let host: string;
  try {
    host = new URL(input.referrer).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "direct";
  }
  if (input.ownHost && host === input.ownHost.replace(/^www\./, "")) return "direct";
  return RULES.find(([, pattern]) => pattern.test(host))?.[0] ?? "autre";
}

export function isTrafficSource(value: unknown): value is TrafficSource {
  return typeof value === "string" && (TRAFFIC_SOURCES as readonly string[]).includes(value);
}
