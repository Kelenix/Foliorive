/** Réseaux affichés sur la page boutique, dans cet ordre. */
export const SOCIAL_NETWORKS = ["tiktok", "instagram", "youtube", "facebook", "website"] as const;
export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number];

export const SOCIAL_LABELS: Record<SocialNetwork, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  youtube: "YouTube",
  facebook: "Facebook",
  website: "Site web",
};

const HANDLE = /^@?[A-Za-z0-9._-]{1,60}$/;

const PROFILES: Record<Exclude<SocialNetwork, "website">, { hosts: string[]; profile: (handle: string) => string }> = {
  tiktok: { hosts: ["tiktok.com"], profile: (handle) => `https://www.tiktok.com/@${handle}` },
  instagram: { hosts: ["instagram.com"], profile: (handle) => `https://www.instagram.com/${handle}` },
  youtube: { hosts: ["youtube.com", "youtu.be"], profile: (handle) => `https://www.youtube.com/@${handle}` },
  facebook: { hosts: ["facebook.com", "fb.com"], profile: (handle) => `https://www.facebook.com/${handle}` },
};

function parseUrl(value: string): URL | null {
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`);
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

/**
 * Accepte « @compte », « compte » ou le lien du profil, et rend l'adresse complète.
 * null : champ vide. "invalide" : ce n'est pas un profil de ce réseau.
 */
export function normalizeSocialLink(network: SocialNetwork, raw: string): string | null | "invalide" {
  const value = raw.trim();
  if (!value) return null;
  if (value.length > 300) return "invalide";

  if (network === "website") {
    const url = parseUrl(value);
    return url && url.hostname.includes(".") ? url.toString() : "invalide";
  }

  const rule = PROFILES[network];
  const mentionsHost = rule.hosts.some((host) => value.toLowerCase().includes(host));
  if (HANDLE.test(value) && !mentionsHost) return rule.profile(value.replace(/^@/, ""));

  const url = parseUrl(value);
  if (!url) return "invalide";
  const host = url.hostname.toLowerCase().replace(/^(www|m)\./, "");
  if (!rule.hosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`))) return "invalide";
  if (url.pathname.length <= 1) return "invalide";
  url.protocol = "https:";
  return url.toString();
}
