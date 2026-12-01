import { CircleAlert, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { getOverview } from "@/lib/admin-stats";
import { dataScope, requireAdminArea } from "@/lib/auth";
import { formatDate, formatPrice } from "@/lib/format";
import { AdminSkeleton } from "./_components/admin-skeleton";
import { Kpi, PageHeader, Panel } from "./_components/dashboard";
import { ORDER_STATUS_LABELS } from "./_components/labels";
import { RevenueChart } from "./_components/revenue-chart";

export default function OverviewPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Overview />
    </Suspense>
  );
}

const euros = (cents: number) => formatPrice(cents, "eur");

async function Overview() {
  const context = await requireAdminArea("/admin");
  const overview = await getOverview(dataScope(context));
  const name = context.seller?.display_name ?? "";
  const conversion = overview.visits.current > 0 ? (overview.sales.current / overview.visits.current) * 100 : null;

  return (
    <>
      <PageHeader
        title={name ? `Bonjour, ${name}` : "Vue d'ensemble"}
        description={context.isPlatformAdmin ? "Toute la plateforme, sur les 30 derniers jours." : "Ta boutique, sur les 30 derniers jours."}
        action={
          context.seller ? (
            <Link href="/admin/ebooks#nouveau" className={buttonVariants()}>
              <Plus className="size-4" aria-hidden="true" />
              Nouvel ebook
            </Link>
          ) : null
        }
      />

      {overview.alerts.failedDeliveries > 0 || overview.alerts.stalePending > 0 ? (
        <div role="status" className="mb-6 flex gap-3 rounded-2xl bg-peche-pale p-4 text-sm text-encre">
          <CircleAlert className="mt-0.5 size-5 shrink-0 text-vert" aria-hidden="true" />
          <div className="space-y-1">
            {overview.alerts.failedDeliveries > 0 ? (
              <p>
                {overview.alerts.failedDeliveries} e-mail{overview.alerts.failedDeliveries > 1 ? "s" : ""} de livraison en échec.{" "}
                <Link href="/admin/revenus?filtre=payees" className="font-semibold underline underline-offset-4">
                  Renvoyer le lien
                </Link>
              </p>
            ) : null}
            {overview.alerts.stalePending > 0 ? (
              <p>
                {overview.alerts.stalePending} paiement{overview.alerts.stalePending > 1 ? "s" : ""} sans confirmation depuis plus d&apos;une heure.{" "}
                <Link href="/admin/systeme" className="font-semibold underline underline-offset-4">
                  Vérifier l&apos;état du système
                </Link>
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label="Revenus" value={euros(overview.revenue.current)} current={overview.revenue.current} previous={overview.revenue.previous} />
        <Kpi label="Ventes" value={String(overview.sales.current)} current={overview.sales.current} previous={overview.sales.previous} />
        <Kpi label="Visites" value={String(overview.visits.current)} current={overview.visits.current} previous={overview.visits.previous} />
        <Kpi
          label="Visites qui achètent"
          value={conversion === null ? "Aucune" : `${conversion.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`}
          note={conversion === null ? "Pas encore de visite" : "Ventes divisées par les visites"}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title="Revenus par jour" description="Survole une colonne pour voir le détail.">
          <RevenueChart data={overview.daily} />
        </Panel>
        <Panel title="Ebooks qui se vendent le mieux">
          {overview.topEbooks.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Pas encore de vente sur la période.</p>
          ) : (
            <ol className="space-y-4">
              {overview.topEbooks.map((ebook) => (
                <li key={ebook.ebookId} className="flex items-center gap-3">
                  <span className="relative aspect-[2/3] w-10 shrink-0 overflow-hidden rounded-sm bg-muted">
                    {ebook.coverUrl ? <Image src={ebook.coverUrl} alt="" fill sizes="40px" className="object-cover" /> : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{ebook.title}</span>
                    <span className="text-sm text-muted-foreground">
                      {ebook.sales} vente{ebook.sales > 1 ? "s" : ""}
                    </span>
                  </span>
                  <span className="font-semibold tabular-nums">{euros(ebook.cents)}</span>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title="Dernières ventes">
          {overview.recentSales.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Ta première vente apparaîtra ici.</p>
          ) : (
            <ul className="divide-y divide-encre/10">
              {overview.recentSales.map((sale) => (
                <li key={sale.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <span className="min-w-0">
                    <span className="block font-medium">{sale.ebookTitle}</span>
                    <span className="text-muted-foreground">
                      {formatDate(sale.paidAt ?? sale.createdAt)}
                      {sale.customerEmail ? `, ${sale.customerEmail}` : ""}
                    </span>
                  </span>
                  <span className="flex items-center gap-3">
                    <Badge variant={sale.status === "paid" ? "default" : "secondary"}>{ORDER_STATUS_LABELS[sale.status]}</Badge>
                    <span className="font-semibold tabular-nums">{euros(sale.amountCents)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/admin/revenus" className="mt-4 inline-block text-sm font-semibold text-vert underline-offset-4 hover:underline">
            Toutes les ventes
          </Link>
        </Panel>
        <Panel title="Catalogue">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Ebooks publiés</dt>
              <dd className="font-semibold">{overview.catalog.published}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Brouillons</dt>
              <dd className="font-semibold">{overview.catalog.drafts}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">En promotion</dt>
              <dd className="font-semibold">{overview.catalog.onSale}</dd>
            </div>
          </dl>
          {context.seller ? (
            <Link href="/admin/ebooks" className="mt-4 inline-block text-sm font-semibold text-vert underline-offset-4 hover:underline">
              Gérer mes ebooks
            </Link>
          ) : null}
        </Panel>
      </div>
    </>
  );
}
