import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getProvenance, PROVENANCE_PERIODS } from "@/lib/admin-stats";
import { dataScope, requireAdminArea } from "@/lib/auth";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminSkeleton } from "../_components/admin-skeleton";
import { BarList, Kpi, PageHeader, Panel } from "../_components/dashboard";

export const metadata: Metadata = { title: "Provenance" };

const euros = (cents: number) => formatPrice(cents, "eur");

export default function ProvenancePage({ searchParams }: PageProps<"/admin/provenance">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Provenance searchParams={searchParams} />
    </Suspense>
  );
}

async function Provenance({ searchParams }: Pick<PageProps<"/admin/provenance">, "searchParams">) {
  const context = await requireAdminArea("/admin/provenance");
  const { periode } = await searchParams;
  const days = PROVENANCE_PERIODS.find((period) => String(period.days) === periode)?.days ?? 30;
  const periodText = days === 365 ? "12 derniers mois" : `${days} derniers jours`;
  const { sources, countries, totals } = await getProvenance(dataScope(context), days);
  const best = [...sources].sort((a, b) => b.sales - a.sales)[0];

  return (
    <>
      <PageHeader
        title="Provenance"
        description={`D'où viennent tes visiteurs et tes acheteurs, sur les ${periodText}. Mesuré sans cookie : seuls des totaux par jour sont gardés, 25 mois au plus.`}
      />

      <nav aria-label="Période" className="-mt-4 mb-6 flex flex-wrap gap-2">
        {PROVENANCE_PERIODS.map((period) => (
          <Link
            key={period.days}
            href={period.days === 30 ? "/admin/provenance" : `/admin/provenance?periode=${period.days}`}
            aria-current={period.days === days ? "page" : undefined}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-encre/15",
              period.days === days ? "bg-vert text-ivoire ring-vert" : "bg-papier text-encre hover:ring-vert",
            )}
          >
            {period.label}
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <Kpi label="Visites" value={String(totals.visits)} note={periodText} />
        <Kpi label="Ventes" value={String(totals.sales)} note={periodText} />
        <Kpi
          label="Source qui vend le plus"
          value={best && best.sales > 0 ? best.label : "Aucune"}
          note={best && best.sales > 0 ? periodText : "Pas encore de vente"}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Visites par source" description="Réseaux, moteurs de recherche, sites, annuaires et campagnes (liens avec utm_source).">
          <BarList
            emptyText="Aucune visite enregistrée pour l'instant."
            rows={sources.map((row) => ({ key: row.source, label: row.label, value: row.visits, display: `${row.visits} visite${row.visits > 1 ? "s" : ""}` }))}
          />
        </Panel>
        <Panel title="Ventes par source" description="La source de la visite pendant laquelle l'achat a eu lieu.">
          <BarList
            emptyText="Aucune vente sur la période."
            rows={sources
              .filter((row) => row.sales > 0)
              .sort((a, b) => b.cents - a.cents)
              .map((row) => ({
                key: row.source,
                label: row.label,
                value: row.cents,
                display: euros(row.cents),
                detail: `${row.sales} vente${row.sales > 1 ? "s" : ""}${row.visits > 0 ? `, ${((row.sales / row.visits) * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} % des visites` : ""}`,
              }))}
          />
        </Panel>
      </div>

      <Panel title="Pays des acheteurs" description="Pays de la carte ou de l'adresse indiquée sur la page de paiement." className="mt-6">
        <BarList
          emptyText="Le pays s'affiche dès la première vente."
          rows={countries.map((row) => ({
            key: row.code,
            label: (
              <span>
                {row.flag ? <span aria-hidden="true" className="mr-2">{row.flag}</span> : null}
                {row.name}
              </span>
            ),
            value: row.sales,
            display: `${row.sales} vente${row.sales > 1 ? "s" : ""}`,
            detail: euros(row.cents),
          }))}
        />
      </Panel>

      <Panel title="Suivre tes propres liens" className="mt-6">
        <p className="text-sm leading-relaxed text-muted-foreground">
          Les visites venant de TikTok, Instagram, Facebook, YouTube ou Google sont reconnues toutes seules. Pour distinguer une
          campagne précise, ajoute <code className="rounded bg-secondary px-1.5 py-0.5 text-encre">?utm_source=tiktok</code> (ou
          instagram, facebook…) à la fin du lien que tu partages.
        </p>
      </Panel>
    </>
  );
}
