import { describe, expect, it } from "vitest";
import { centsToInput, formatList, formatPrice, isoToParisLocal, parisLocalToIso, parsePriceToCents } from "./format";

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

describe("heure de Paris", () => {
  it("convertit un champ date et heure en UTC, été comme hiver", () => {
    expect(parisLocalToIso("2026-12-05T10:00")).toBe("2026-12-05T09:00:00.000Z");
    expect(parisLocalToIso("2026-07-14T10:00")).toBe("2026-07-14T08:00:00.000Z");
    expect(parisLocalToIso("pas une date")).toBeNull();
  });

  it("revient à la valeur du champ", () => {
    expect(isoToParisLocal("2026-12-05T09:00:00.000Z")).toBe("2026-12-05T10:00");
    expect(isoToParisLocal("2026-07-14T08:00:00Z")).toBe("2026-07-14T10:00");
    expect(isoToParisLocal(null)).toBe("");
  });
});
