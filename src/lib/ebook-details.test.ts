import { describe, expect, it } from "vitest";
import { parseKeywords, parseLearningPoints, parsePageCount } from "./ebook-details";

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

describe("parseKeywords", () => {
  it("sépare par des virgules, nettoie et retire les doublons", () => {
    expect(parseKeywords(" Café , #barista,,  café de spécialité ,CAFÉ")).toEqual({
      keywords: ["café", "barista", "café de spécialité"],
    });
    expect(parseKeywords("")).toEqual({ keywords: [] });
  });

  it("refuse un mot-clé trop court ou trop long, et plus de 15 mots-clés", () => {
    expect(parseKeywords("a, café")).toEqual({ error: "« a » : de 2 à 40 caractères par mot-clé." });
    expect("error" in parseKeywords("x".repeat(41))).toBe(true);
    expect(parseKeywords(Array.from({ length: 16 }, (_, i) => `mot ${i}`).join(","))).toEqual({ error: "15 mots-clés au maximum." });
  });
});
