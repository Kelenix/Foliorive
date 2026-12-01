import { describe, expect, it } from "vitest";
import { centsToInput, formatList, formatPrice, parsePriceToCents } from "./format";

const nbsp = /[  ]/g;

describe("formatPrice", () => {
  it("affiche un prix en euros à la française", () => {
    expect(formatPrice(990, "eur").replace(nbsp, " ")).toBe("9,90 €");
  });
});

describe("parsePriceToCents", () => {
  it.each([
    ["9,90", 990],
    ["9.9", 990],
    ["12", 1200],
    [" 4,50 € ", 450],
  ])("convertit « %s » en %i centimes", (input, cents) => {
    expect(parsePriceToCents(input)).toBe(cents);
  });

  it.each(["", "abc", "9,999", "-3", "1,2,3"])("refuse « %s »", (input) => {
    expect(parsePriceToCents(input)).toBeNull();
  });
});

describe("centsToInput", () => {
  it("prépare la valeur d'un champ de saisie", () => {
    expect(centsToInput(990)).toBe("9,90");
    expect(centsToInput(null)).toBe("");
  });
});

describe("formatList", () => {
  it("nomme les formats dans un ordre stable", () => {
    expect(formatList(["epub", "pdf"])).toBe("PDF et EPUB");
    expect(formatList(["epub"])).toBe("EPUB");
  });
});
