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

/** « 25 nov. 2026 », heure de Paris. */
export function formatShortDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "Europe/Paris" }).format(new Date(iso));
}

const relative = new Intl.RelativeTimeFormat("fr-FR", { numeric: "auto" });

/** « il y a 7 jours », « hier », « il y a 3 heures ». */
export function formatRelative(iso: string, now: Date = new Date()): string {
  const minutes = Math.round((new Date(iso).getTime() - now.getTime()) / 60_000);
  if (Math.abs(minutes) < 60) return relative.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return relative.format(hours, "hour");
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 30) return relative.format(days, "day");
  const months = Math.round(days / 30);
  if (Math.abs(months) < 12) return relative.format(months, "month");
  return relative.format(Math.round(days / 365), "year");
}

/** « 2 décembre à 15:41 », heure de Paris. */
export function formatDayTime(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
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

const PARIS = "Europe/Paris";

/** Décalage (en minutes) de l'heure de Paris par rapport à UTC à un instant donné. */
function parisOffsetMinutes(date: Date): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: PARIS,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return Math.round((asUtc - date.getTime()) / 60_000);
}

/** « 2026-12-05T10:00 » (heure de Paris, champ datetime-local) vers une date ISO en UTC. */
export function parisLocalToIso(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const guess = new Date(`${value}:00Z`);
  if (Number.isNaN(guess.getTime())) return null;
  const firstPass = new Date(guess.getTime() - parisOffsetMinutes(guess) * 60_000);
  return new Date(guess.getTime() - parisOffsetMinutes(firstPass) * 60_000).toISOString();
}

/** Date ISO vers la valeur d'un champ datetime-local, en heure de Paris. */
export function isoToParisLocal(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  const local = new Date(date.getTime() + parisOffsetMinutes(date) * 60_000);
  return local.toISOString().slice(0, 16);
}
