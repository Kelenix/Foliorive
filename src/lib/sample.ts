import { PDFDocument } from "pdf-lib";

/** Nombre de pages de l'extrait gratuit : de quoi découvrir le livre, jamais de quoi s'en passer. */
export const SAMPLE_PAGES = 3;

/**
 * Nouveau PDF fait des premières pages seulement. Le document est reconstruit page par page :
 * le reste du livre, les pièces jointes et les métadonnées d'origine n'y figurent pas.
 */
export async function firstPages(pdf: Uint8Array, count = SAMPLE_PAGES): Promise<Uint8Array> {
  const source = await PDFDocument.load(pdf, { ignoreEncryption: true });
  const sample = await PDFDocument.create();
  const pages = await sample.copyPages(source, source.getPageIndices().slice(0, count));
  pages.forEach((page) => sample.addPage(page));
  sample.setTitle(`Extrait : ${source.getTitle() ?? "ebook"}`);
  return sample.save();
}
