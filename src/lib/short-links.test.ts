import { describe, expect, it } from "vitest";
import { isShortCode, normalizeShortCode, shortCodeProblem, shortLinkPath } from "./short-links";

describe("liens courts", () => {
  it("met le mot au format d'une adresse", () => {
    expect(normalizeShortCode("  Échanges Malins ")).toBe("echanges-malins");
    expect(normalizeShortCode("IG")).toBe("ig");
  });

  it("refuse un mot trop court ou pris par une page du site", () => {
    expect(shortCodeProblem("a")).toMatch(/au moins 2/);
    expect(shortCodeProblem("admin")).toMatch(/déjà utilisé/);
    expect(shortCodeProblem("ebooks")).toMatch(/déjà utilisé/);
    expect(shortCodeProblem("100")).toBeNull();
  });

  it("ne reconnaît que des mots valides dans l'adresse", () => {
    expect(isShortCode("ig")).toBe(true);
    expect(isShortCode("favicon.ico")).toBe(false);
    expect(isShortCode("x".repeat(31))).toBe(false);
  });

  it("mène à l'ebook ou à la boutique, avec le réseau d'origine", () => {
    expect(shortLinkPath({ seller_slug: "lebonchoix", ebook_slug: "100-echanges-malins", source: "instagram" })).toBe(
      "/ebooks/100-echanges-malins?utm_source=instagram",
    );
    expect(shortLinkPath({ seller_slug: "lebonchoix", ebook_slug: null, source: "tiktok" })).toBe("/boutique/lebonchoix?utm_source=tiktok");
  });
});
