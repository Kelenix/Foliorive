import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { SAMPLE_PAGES, firstPages } from "./sample";

async function pdfWithPages(count: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle("Livre complet");
  for (let index = 0; index < count; index += 1) doc.addPage([300, 400]);
  return doc.save();
}

async function pageCount(pdf: Uint8Array): Promise<number> {
  return (await PDFDocument.load(pdf)).getPageCount();
}

describe("firstPages", () => {
  it("ne garde que les 3 premières pages d'un livre", async () => {
    const sample = await firstPages(await pdfWithPages(40));
    expect(await pageCount(sample)).toBe(SAMPLE_PAGES);
  });

  it("garde un livre plus court tel quel, sans ajouter de page", async () => {
    expect(await pageCount(await firstPages(await pdfWithPages(2)))).toBe(2);
  });

  it("indique que c'est un extrait", async () => {
    const sample = await PDFDocument.load(await firstPages(await pdfWithPages(5)));
    expect(sample.getTitle()).toBe("Extrait : Livre complet");
  });

  it("refuse un fichier qui n'est pas un PDF", async () => {
    await expect(firstPages(new TextEncoder().encode("pas un pdf"))).rejects.toThrow();
  });
});
