/**
 * Origines de visite. Les réseaux connus ont un nom lisible ; toute autre valeur utm_source
 * (annuaire, campagne) ou tout autre site d'origine est gardé tel quel, par exemple
 * « producthunt » ou « chatgpt.com ». Utilisable côté navigateur et côté serveur.
 */
export type TrafficSource = string;

const LABELS: Record<string, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  facebook: "Facebook",
  youtube: "YouTube",
  google: "Google",
  bing: "Bing",
  direct: "Accès direct",
  autre: "Autres sites",
};

export function sourceLabel(source: string): string {
  return LABELS[source] ?? source;
}

const SOURCE_PATTERN = /^[a-z0-9]+([.-][a-z0-9]+)*$/;

/** Même règle que la base : minuscules, chiffres, points et tirets simples, 60 caractères au plus. */
export function isTrafficSource(value: unknown): value is TrafficSource {
  return typeof value === "string" && value.length <= 60 && SOURCE_PATTERN.test(value);
}

const RULES: [TrafficSource, RegExp][] = [
  ["tiktok", /(^|\.)tiktok\.com$|^tiktok$|^tt$/],
  ["instagram", /(^|\.)instagram\.com$|^instagram$|^ig$/],
  ["facebook", /(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$|^facebook$|^fb$/],
  ["youtube", /(^|\.)(youtube\.com|youtu\.be)$|^youtube$|^yt$/],
  ["google", /(^|\.)google\.[a-z.]+$|^google$/],
  ["bing", /(^|\.)bing\.com$|^bing$/],
];

function known(value: string): TrafficSource | undefined {
  return RULES.find(([, pattern]) => pattern.test(value))?.[0];
}

/**
 * Origine d'une visite : le paramètre utm_source (ou ref) d'abord, sinon le site d'où vient le
 * visiteur. Un lien venant de Foliorive lui-même compte comme un accès direct.
 */
export function classifySource(input: { utm?: string | null; referrer?: string | null; ownHost?: string }): TrafficSource {
  const tag = input.utm?.trim().toLowerCase();
  if (tag) {
    const cleaned = tag.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9.]+/g, "-").replace(/^[-.]+|[-.]+$/g, "").slice(0, 60);
    return known(tag) ?? (isTrafficSource(cleaned) ? cleaned : "autre");
  }

  if (!input.referrer) return "direct";
  let host: string;
  try {
    host = new URL(input.referrer).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "direct";
  }
  if (input.ownHost && host === input.ownHost.replace(/^www\./, "")) return "direct";
  return known(host) ?? (isTrafficSource(host) ? host : "autre");
}
