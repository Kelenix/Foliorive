export type EbookFormat = "pdf" | "epub";

const FORMAT_LABELS: Record<EbookFormat, string> = { pdf: "PDF", epub: "EPUB" };

export function formatPrice(cents: number, currency: string): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(cents / 100);
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Paris",
  }).format(new Date(iso));
}

export function formatLabel(format: EbookFormat): string {
  return FORMAT_LABELS[format];
}

/** « PDF », « EPUB » ou « PDF et EPUB », toujours dans le même ordre. */
export function formatList(formats: readonly EbookFormat[]): string {
  return (["pdf", "epub"] as const)
    .filter((format) => formats.includes(format))
    .map(formatLabel)
    .join(" et ");
}

/** Convertit une saisie « 9,90 » ou « 9.90 » en centimes. Renvoie null si invalide. */
export function parsePriceToCents(input: string): number | null {
  const normalized = input.trim().replace(/\s|€/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  return Math.round(Number(normalized) * 100);
}

export function centsToInput(cents: number | null): string {
  return cents === null ? "" : (cents / 100).toFixed(2).replace(".", ",");
}
