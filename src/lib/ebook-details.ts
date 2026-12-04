/** Limites reprises de la base (contrainte ebooks_learning_points_valid). */
export const MAX_LEARNING_POINTS = 8;
export const MAX_POINT_LENGTH = 160;

/**
 * « Ce que tu vas apprendre » : un point par ligne. Les lignes vides et les puces tapées en
 * début de ligne (-, *, •, 1.) sont retirées.
 */
export function parseLearningPoints(raw: string): { points: string[] } | { error: string } {
  const points = raw
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•–]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
  if (points.length > MAX_LEARNING_POINTS) return { error: `${MAX_LEARNING_POINTS} points au maximum, un par ligne.` };
  if (points.some((point) => point.length > MAX_POINT_LENGTH)) {
    return { error: `${MAX_POINT_LENGTH} caractères au maximum par point.` };
  }
  return { points };
}

/** Nombre de pages facultatif : vide donne null, sinon un entier de 1 à 10 000. */
export function parsePageCount(raw: string): number | null | "invalide" {
  const value = raw.trim().replace(/\s/g, "");
  if (value === "") return null;
  if (!/^\d+$/.test(value)) return "invalide";
  const count = Number(value);
  return count >= 1 && count <= 10_000 ? count : "invalide";
}

/** Limites reprises de la base (contrainte ebooks_keywords_valid). */
export const MAX_KEYWORDS = 15;
export const KEYWORD_LENGTH = { min: 2, max: 40 } as const;

/** Un mot-clé tel qu'il est gardé : sans # ni espaces en trop, en minuscules. */
export function normalizeKeyword(raw: string): string {
  return raw.trim().replace(/^#+/, "").replace(/\s+/g, " ").trim().toLocaleLowerCase("fr-FR");
}

/** Mots-clés séparés par des virgules ; les doublons et les cases vides sont ignorés. */
export function parseKeywords(raw: string): { keywords: string[] } | { error: string } {
  const keywords = [...new Set(raw.split(",").map(normalizeKeyword).filter(Boolean))];
  if (keywords.length > MAX_KEYWORDS) return { error: `${MAX_KEYWORDS} mots-clés au maximum.` };
  const invalid = keywords.find((keyword) => keyword.length < KEYWORD_LENGTH.min || keyword.length > KEYWORD_LENGTH.max);
  if (invalid) return { error: `« ${invalid} » : de ${KEYWORD_LENGTH.min} à ${KEYWORD_LENGTH.max} caractères par mot-clé.` };
  return { keywords };
}
