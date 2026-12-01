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
