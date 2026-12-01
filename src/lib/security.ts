import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/** Jeton imprévisible de 256 bits, utilisable dans une adresse. */
export function randomToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Empreinte stockée en base à la place du jeton lui-même. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Compare un jeton reçu à une empreinte stockée, en temps constant. */
export function tokenMatchesHash(token: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashToken(token), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** N'accepte que des chemins internes, pour éviter toute redirection vers un autre site. */
export function safeRedirectPath(value: string | null | undefined, fallback = "/"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  return value;
}
