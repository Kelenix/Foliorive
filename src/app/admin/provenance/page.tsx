import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getProvenance, PROVENANCE_PERIODS } from "@/lib/admin-stats";
import { dataScope, requireAdminArea } from "@/lib/auth";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminSkeleton } from "../_components/admin-skeleton";
import { BarList, Kpi, PageHeader, Panel } from "../_components/dashboard";
import { TrendChart } from "../_components/trend-chart";

export const metadata: Metadata = { title: "Provenance" };

const euros = (cents: number) => formatPrice(cents, "eur");
const percent = new Intl.NumberFormat("fr-FR", { style: "percent", maximumFractionDigits: 1 });

/** « 3 visites », « 1 vente » */
const count = (value: number, singular: string, plural: string) => `${value} ${value > 1 ? plural : singular}`;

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
  const { daily, channels, sources, visitorCountries, countries, totals } = await getProvenance(dataScope(context), days);
  const share = (value: number, of: number) => (of > 0 ? percent.format(value / of) : "");
  const best = [...sources].sort((a, b) => b.cents - a.cents)[0];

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

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label="Visites" value={String(totals.visits)} note={periodText} />
        <Kpi label="Ventes" value={String(totals.sales)} note={euros(totals.cents)} />
        <Kpi label="Visites qui achètent" value={percent.format(totals.conversion)} note="Ventes divisées par les visites" />
        <Kpi
          label="Source qui rapporte le plus"
          value={best && best.cents > 0 ? best.label : "Aucune"}
          note={best && best.cents > 0 ? euros(best.cents) : "Pas encore de vente"}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Visites par jour">
          <TrendChart title="Visites par jour" unit={["visite", "visites"]} points={daily.map((day) => ({ day: day.day, value: day.visits }))} />
        </Panel>
        <Panel title="Ventes par jour">
          <TrendChart
            title="Ventes par jour"
            unit={["vente", "ventes"]}
            points={daily.map((day) => ({
              day: day.day,
              value: day.sales,
              detail: `${count(day.sales, "vente", "ventes")}${day.sales > 0 ? `, ${euros(day.cents)}` : ""}`,
            }))}
          />
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Canaux d'arrivée" description="Accès direct, moteurs de recherche, réseaux sociaux, assistants IA, sites et campagnes.">
          <BarList
            emptyText="Aucune visite enregistrée pour l'instant."
            rows={channels.map((row) => ({
              key: row.channel,
              label: row.label,
              value: row.visits,
              display: String(row.visits),
              detail: share(row.visits, totals.visits),
            }))}
          />
        </Panel>
        <Panel title="Principales sources" description="Moteurs, réseaux, sites et campagnes (utm_source).">
          <BarList
            emptyText="Aucune visite enregistrée pour l'instant."
            rows={sources
              .filter((row) => row.visits > 0)
              .slice(0, 10)
              .map((row) => ({ key: row.source, label: row.label, value: row.visits, display: String(row.visits), detail: share(row.visits, totals.visits) }))}
          />
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Pays des visiteurs" description="Estimé d'après le fuseau horaire de l'appareil, sans adresse IP.">
          <BarList
            emptyText="Le pays s'affiche dès les prochaines visites."
            rows={visitorCountries.slice(0, 10).map((row) => ({
              key: row.code,
              label: row.name,
              value: row.visits,
              display: String(row.visits),
              detail: share(row.visits, totals.visits),
            }))}
          />
        </Panel>
        <Panel title="Pays des acheteurs" description="Pays de la carte ou de l'adresse indiquée sur la page de paiement.">
          <BarList
            emptyText="Le pays s'affiche dès la première vente."
            rows={countries.map((row) => ({
              key: row.code,
              label: row.name,
              value: row.sales,
              display: count(row.sales, "vente", "ventes"),
              detail: share(row.sales, totals.sales),
            }))}
          />
        </Panel>
      </div>

      <Panel title="Ventes par source" description="La source de la visite pendant laquelle l'achat a eu lieu." className="mt-6">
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
              detail: `${count(row.sales, "vente", "ventes")}${row.visits > 0 ? `, ${share(row.sales, row.visits)} des visites` : ""}`,
            }))}
        />
      </Panel>

      <Panel title="Suivre tes propres liens" className="mt-6">
        <p className="text-sm leading-relaxed text-muted-foreground">
          Les visites venant de TikTok, Instagram, Facebook, YouTube, Google ou d&apos;un assistant IA sont reconnues toutes seules.
          Pour suivre un lien précis (annuaire, campagne, bio), ajoute{" "}
          <code className="rounded bg-secondary px-1.5 py-0.5 text-encre">?utm_source=nom-du-lien</code> à la fin de l&apos;adresse
          que tu partages : il apparaîtra sous ce nom ici.
        </p>
      </Panel>
    </>
  );
}
