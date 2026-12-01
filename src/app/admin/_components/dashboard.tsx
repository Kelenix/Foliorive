import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({ title, description, action }: { title: string; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl sm:text-4xl">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-muted-foreground">{description}</p> : null}
      </div>
      {action ? <div className="flex flex-wrap gap-2">{action}</div> : null}
    </div>
  );
}

export function Panel({ title, description, children, className }: { title?: string; description?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-3xl bg-papier p-5 ring-1 ring-encre/10 sm:p-6", className)}>
      {title ? <h2 className="text-xl">{title}</h2> : null}
      {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      <div className={title || description ? "mt-5" : undefined}>{children}</div>
    </section>
  );
}

/**
 * Chiffre clé avec son évolution par rapport aux 30 jours précédents. L'évolution est dite en
 * mots et par un signe, jamais par la couleur seule.
 */
export function Kpi({
  label,
  value,
  current,
  previous,
  note = "30 derniers jours",
}: {
  label: string;
  value: string;
  current?: number;
  previous?: number;
  note?: string;
}) {
  let trend: { text: string; up: boolean | null } | null = null;
  if (current !== undefined && previous !== undefined) {
    if (previous === 0) trend = current > 0 ? { text: "Nouveau sur la période", up: true } : null;
    else {
      const change = Math.round(((current - previous) / previous) * 100);
      trend = { text: `${change > 0 ? "+" : ""}${change} % sur 30 jours`, up: change === 0 ? null : change > 0 };
    }
  }
  return (
    <div className="rounded-3xl bg-papier p-4 ring-1 ring-encre/10 sm:p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 font-heading text-2xl font-semibold text-encre sm:text-3xl">{value}</p>
      {trend ? (
        <p className={cn("mt-2 text-sm", trend.up === false ? "text-encre/70" : "text-vert")}>
          <span aria-hidden="true">{trend.up === null ? "= " : trend.up ? "▲ " : "▼ "}</span>
          {trend.text}
        </p>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">{note}</p>
      )}
    </div>
  );
}

/** Classement horizontal : une barre par ligne, la valeur écrite au bout. */
export function BarList({
  rows,
  emptyText,
}: {
  rows: { key: string; label: ReactNode; value: number; display: string; detail?: string }[];
  emptyText: string;
}) {
  if (rows.length === 0) return <p className="py-6 text-center text-sm text-muted-foreground">{emptyText}</p>;
  const max = Math.max(...rows.map((row) => row.value), 1);
  return (
    <ul className="space-y-4">
      {rows.map((row) => (
        <li key={row.key}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium text-encre">{row.label}</span>
            <span className="shrink-0 tabular-nums text-encre">
              {row.display}
              {row.detail ? <span className="ml-2 text-muted-foreground">{row.detail}</span> : null}
            </span>
          </div>
          <div className="mt-1.5 h-2.5 w-full rounded-full bg-secondary">
            <div className="h-full rounded-full bg-data" style={{ width: `${Math.max((row.value / max) * 100, 2)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
