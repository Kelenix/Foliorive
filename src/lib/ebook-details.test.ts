import { describe, expect, it } from "vitest";
import { parseLearningPoints, parsePageCount } from "./ebook-details";

describe("parseLearningPoints", () => {
  it("garde un point par ligne, sans puces ni lignes vides", () => {
    expect(parseLearningPoints("- Choisir son café\n\n• Régler la mouture \n2. Doser l'eau\r\n")).toEqual({
      points: ["Choisir son café", "Régler la mouture", "Doser l'eau"],
    });
  });

  it("accepte un champ vide (pas de bloc sur la fiche)", () => {
    expect(parseLearningPoints("  \n ")).toEqual({ points: [] });
  });

  it("refuse plus de 8 points ou un point trop long", () => {
    expect(parseLearningPoints(Array.from({ length: 9 }, (_, i) => `Point ${i}`).join("\n"))).toHaveProperty("error");
    expect(parseLearningPoints("a".repeat(161))).toHaveProperty("error");
  });
});

describe("parsePageCount", () => {
  it("lit un nombre de pages, ou rien", () => {
    expect(parsePageCount("124")).toBe(124);
    expect(parsePageCount(" 1 200 ")).toBe(1200);
    expect(parsePageCount("")).toBeNull();
  });

  it("refuse ce qui n'est pas un nombre de pages", () => {
    expect(parsePageCount("0")).toBe("invalide");
    expect(parsePageCount("12,5")).toBe("invalide");
    expect(parsePageCount("environ 100")).toBe("invalide");
    expect(parsePageCount("20000")).toBe("invalide");
  });
});
