import { describe, expect, it } from "vitest";
import { SLUG_PATTERN, slugify } from "./slug";

describe("slugify", () => {
  it("produit une adresse lisible et stable", () => {
    expect(slugify("L'Été à Paris !")).toBe("l-ete-a-paris");
    expect(slugify("  Œuvres  complètes, tome 2 ")).toBe("uvres-completes-tome-2");
  });

  it("respecte le format accepté en base", () => {
    for (const title of ["Hello World", "Ça, c'est fini...", "2026 : l'année"]) {
      expect(slugify(title)).toMatch(SLUG_PATTERN);
    }
  });

  it("coupe sans laisser de tiret final", () => {
    expect(slugify("a ".repeat(60), 10)).toBe("a-a-a-a-a");
  });
});
