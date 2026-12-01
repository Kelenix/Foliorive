export type InAppBrowser = "tiktok" | "instagram" | "facebook";

const SIGNATURES: [InAppBrowser, RegExp][] = [
  ["tiktok", /TikTok|musical_ly|BytedanceWebview|trill_/i],
  ["instagram", /Instagram/i],
  ["facebook", /FBAN|FBAV|FB_IAB|FBIOS/i],
];

/**
 * Détecte les navigateurs intégrés aux applications, où Google refuse la connexion.
 * L'achat sans compte, lui, y fonctionne normalement.
 */
export function detectInAppBrowser(userAgent: string): InAppBrowser | null {
  return SIGNATURES.find(([, pattern]) => pattern.test(userAgent))?.[0] ?? null;
}

export const IN_APP_BROWSER_NAMES: Record<InAppBrowser, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  facebook: "Facebook",
};
