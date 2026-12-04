import { SLUG_PATTERN, slugify } from "@/lib/slug";

/** Réseaux proposés pour un lien court : la visite est comptée sous ce nom dans Provenance. */
export const SHORT_LINK_SOURCES = [
  { value: "instagram", label: "Instagram" },
  { value: "tiktok", label: "TikTok" },
  { value: "facebook", label: "Facebook" },
  { value: "youtube", label: "YouTube" },
  { value: "pinterest", label: "Pinterest" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "email", label: "E-mail" },
] as const;

export type ShortLinkSource = (typeof SHORT_LINK_SOURCES)[number]["value"];

export function shortLinkSourceLabel(source: string): string {
  return SHORT_LINK_SOURCES.find((item) => item.value === source)?.label ?? source;
}

/**
 * Premiers mots des adresses du site (dossiers de src/app et de public) : ces pages passent
 * avant les liens courts, un lien qui les prendrait ne mènerait jamais à sa destination.
 */
const RESERVED = new Set([
  "a-propos", "admin", "api", "auth", "bibliotheque", "boutique", "brand", "categories", "cgv", "commande",
  "confidentialite", "connexion", "ebooks", "emails", "favicon", "icon", "llms", "mentions-legales",
  "opengraph-image", "questions-frequentes", "robots", "sitemap", "telechargement",
]);

export const SHORT_CODE_MAX = 30;

/** Mot du lien tel qu'il sera enregistré : minuscules, sans accent, tirets entre les mots. */
export function normalizeShortCode(input: string): string {
  return slugify(input, SHORT_CODE_MAX);
}

/** Message d'erreur pour un mot refusé, ou null s'il convient. */
export function shortCodeProblem(code: string): string | null {
  if (code.length < 2) return "Choisis un mot d'au moins 2 caractères (lettres ou chiffres).";
  if (!SLUG_PATTERN.test(code)) return "Utilise seulement des lettres, des chiffres et des tirets.";
  if (RESERVED.has(code)) return "Ce mot est déjà utilisé par une page du site. Choisis-en un autre.";
  return null;
}

export function isShortCode(code: string): boolean {
  return code.length <= SHORT_CODE_MAX && shortCodeProblem(code) === null;
}

/** Page de destination, avec l'origine de la visite pour la page Provenance. */
export function shortLinkPath(link: { seller_slug: string; ebook_slug: string | null; source: string }): string {
  const page = link.ebook_slug ? `/ebooks/${link.ebook_slug}` : `/boutique/${link.seller_slug}`;
  return `${page}?utm_source=${encodeURIComponent(link.source)}`;
}
