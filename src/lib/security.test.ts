import { describe, expect, it } from "vitest";
import { hashToken, randomToken, safeRedirectPath, tokenMatchesHash } from "./security";

describe("jetons", () => {
  it("sont imprévisibles et de 256 bits", () => {
    const tokens = new Set(Array.from({ length: 50 }, randomToken));
    expect(tokens.size).toBe(50);
    for (const token of tokens) expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("ne sont stockés que sous forme d'empreinte vérifiable", () => {
    const token = randomToken();
    const hash = hashToken(token);
    expect(hash).not.toContain(token);
    expect(tokenMatchesHash(token, hash)).toBe(true);
    expect(tokenMatchesHash(randomToken(), hash)).toBe(false);
    expect(tokenMatchesHash(token, "abc")).toBe(false);
  });
});

describe("safeRedirectPath", () => {
  it("garde les chemins internes", () => {
    expect(safeRedirectPath("/bibliotheque")).toBe("/bibliotheque");
  });

  it.each(["https://evil.example", "//evil.example", "/\\evil.example", "", null])(
    "refuse %s",
    (value) => {
      expect(safeRedirectPath(value, "/")).toBe("/");
    },
  );
});
