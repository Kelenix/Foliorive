import { CircleAlert, Info, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { JOURNAL_PAGE_SIZE, listActivity } from "@/lib/admin-stats";
import { dataScope, requireAdminArea } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminSkeleton } from "../_components/admin-skeleton";
import { PageHeader, Panel } from "../_components/dashboard";

export const metadata: Metadata = { title: "Journal" };

const LEVELS = {
  tout: { label: "Tout" },
  info: { label: "Informations" },
  warning: { label: "À surveiller" },
  error: { label: "Erreurs" },
} as const;

type Level = keyof typeof LEVELS;

const ICONS = {
  info: { icon: Info, label: "Information", className: "bg-secondary text-encre" },
  warning: { icon: TriangleAlert, label: "À surveiller", className: "bg-peche text-encre" },
  error: { icon: CircleAlert, label: "Erreur", className: "bg-destructive/15 text-destructive" },
} as const;

export default function JournalPage({ searchParams }: PageProps<"/admin/journal">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Journal searchParams={searchParams} />
    </Suspense>
  );
}

async function Journal({ searchParams }: Pick<PageProps<"/admin/journal">, "searchParams">) {
  const context = await requireAdminArea("/admin/journal");
  const params = await searchParams;
  const level: Level = typeof params.niveau === "string" && params.niveau in LEVELS ? (params.niveau as Level) : "tout";
  const page = Math.max(1, Number.parseInt(typeof params.page === "string" ? params.page : "1", 10) || 1);
  const { entries, total } = await listActivity(dataScope(context), level, page);
  const pageCount = Math.max(1, Math.ceil(total / JOURNAL_PAGE_SIZE));

  return (
    <>
      <PageHeader
        title="Journal"
        description={
          context.isPlatformAdmin
            ? "Tout ce qui se passe sur la plateforme : ventes, publications, livraisons, actions sur les comptes."
            : "Ce qui se passe dans ta boutique : ventes, publications, livraisons."
        }
      />
      <Panel>
        <nav aria-label="Filtrer le journal" className="mb-5 flex flex-wrap gap-2">
          {(Object.keys(LEVELS) as Level[]).map((key) => (
            <Link
              key={key}
              href={`/admin/journal?niveau=${key}`}
              aria-current={key === level ? "page" : undefined}
              className={cn("rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 ring-encre/15 hover:ring-vert", key === level && "bg-vert text-ivoire ring-vert")}
            >
              {LEVELS[key].label}
            </Link>
          ))}
        </nav>

        {entries.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">Rien à signaler pour l&apos;instant.</p>
        ) : (
          <ol className="divide-y divide-encre/10">
            {entries.map((entry) => {
              const { icon: Icon, label, className } = ICONS[entry.level];
              return (
                <li key={entry.id} className="flex gap-4 py-4">
                  <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", className)}>
                    <Icon className="size-4" aria-hidden="true" />
                    <span className="sr-only">{label}</span>
                  </span>
                  <div className="min-w-0">
                    <p className="text-encre">{entry.message}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{formatDate(entry.createdAt)}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        {pageCount > 1 ? (
          <nav aria-label="Pages du journal" className="mt-5 flex items-center justify-between gap-4 text-sm">
            {page > 1 ? (
              <Link href={`/admin/journal?niveau=${level}&page=${page - 1}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                Plus récent
              </Link>
            ) : (
              <span />
            )}
            <span className="text-muted-foreground">
              Page {page} sur {pageCount}
            </span>
            {page < pageCount ? (
              <Link href={`/admin/journal?niveau=${level}&page=${page + 1}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                Plus ancien
              </Link>
            ) : (
              <span />
            )}
          </nav>
        ) : null}
      </Panel>
    </>
  );
}
