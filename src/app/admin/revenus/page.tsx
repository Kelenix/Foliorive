import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { closeAbandonedCheckouts } from "@/lib/orders/fulfillment";
import { getRevenueSummary, listSales, SALE_FILTERS, type SaleFilter } from "@/lib/admin-stats";
import { dataScope, requireAdminArea } from "@/lib/auth";
import { formatDate, formatPrice } from "@/lib/format";
import { sourceLabel } from "@/lib/traffic";
import { cn } from "@/lib/utils";
import { AdminSkeleton } from "../_components/admin-skeleton";
import { Kpi, PageHeader, Panel } from "../_components/dashboard";
import { DELIVERY_STATUS_LABELS, ORDER_STATUS_LABELS } from "../_components/labels";
import { ResendButton } from "../_components/resend-button";
import { RevenueChart } from "../_components/revenue-chart";

export const metadata: Metadata = { title: "Revenus et paiements" };

const PAGE_SIZE = 25;
const euros = (cents: number) => formatPrice(cents, "eur");

export default function RevenuePage({ searchParams }: PageProps<"/admin/revenus">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Revenue searchParams={searchParams} />
    </Suspense>
  );
}

async function Revenue({ searchParams }: Pick<PageProps<"/admin/revenus">, "searchParams">) {
  const context = await requireAdminArea("/admin/revenus");
  const scope = dataScope(context);
  const params = await searchParams;
  const filter: SaleFilter = typeof params.filtre === "string" && params.filtre in SALE_FILTERS ? (params.filtre as SaleFilter) : "toutes";
  const page = Math.max(1, Number.parseInt(typeof params.page === "string" ? params.page : "1", 10) || 1);

  await closeAbandonedCheckouts();
  const [summary, { sales, total }] = await Promise.all([getRevenueSummary(scope), listSales(scope, filter, page, PAGE_SIZE)]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageHref = (target: number) => `/admin/revenus?filtre=${filter}&page=${target}`;

  return (
    <>
      <PageHeader
        title="Revenus et paiements"
        description="Les paiements sont encaissés par Stripe. Les virements vers ton compte bancaire se suivent dans Stripe."
        action={
          <a href="https://dashboard.stripe.com/payouts" target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Virements dans Stripe
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label="Revenus sur 30 jours" value={euros(summary.periodCents)} />
        <Kpi label="Prix moyen payé" value={summary.periodSales > 0 ? euros(summary.averageCents) : "Aucun"} note={summary.periodSales > 0 ? "30 derniers jours" : "Pas encore de vente"} />
        <Kpi label="Ventes en promotion" value={`${summary.promoSales} sur ${summary.periodSales}`} />
        <div className="rounded-3xl bg-papier p-4 ring-1 ring-encre/10 sm:p-5">
          <p className="text-sm text-muted-foreground">Depuis le début</p>
          <p className="mt-2 font-heading text-2xl font-semibold sm:text-3xl">{euros(summary.allTimeCents)}</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {summary.refunds.count} remboursement{summary.refunds.count > 1 ? "s" : ""} ({euros(summary.refunds.cents)})
          </p>
        </div>
      </div>

      <Panel title="Revenus par jour" description="30 derniers jours." className="mt-6">
        <RevenueChart data={summary.daily} />
      </Panel>

      <Panel title="Ventes" className="mt-6">
        <nav aria-label="Filtrer les ventes" className="-mt-1 mb-5 flex flex-wrap gap-2">
          {(Object.keys(SALE_FILTERS) as SaleFilter[]).map((key) => (
            <Link
              key={key}
              href={`/admin/revenus?filtre=${key}`}
              aria-current={key === filter ? "page" : undefined}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 ring-encre/15 hover:ring-vert",
                key === filter && "bg-vert text-ivoire ring-vert",
              )}
            >
              {SALE_FILTERS[key].label}
            </Link>
          ))}
        </nav>

        {sales.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-encre/20 px-6 py-10 text-center text-muted-foreground">
            Aucune vente dans cette catégorie. Partage le lien de tes ebooks pour lancer la première.
          </p>
        ) : (
          <div className="-mx-5 overflow-x-auto sm:-mx-6">
            <table className="w-full min-w-[900px] text-left text-sm">
              <caption className="sr-only">Liste des ventes</caption>
              <thead className="border-y border-encre/10 text-muted-foreground">
                <tr>
                  {["Date", "Ebook", "Montant", "Client", "Origine", "Paiement", "Livraison"].map((heading) => (
                    <th key={heading} scope="col" className="px-5 py-3 font-medium first:pl-5 sm:first:pl-6">
                      {heading}
                    </th>
                  ))}
                  <th scope="col" className="px-5 py-3">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-encre/10">
                {sales.map((sale) => (
                  <tr key={sale.id} className="align-top">
                    <td className="whitespace-nowrap px-5 py-3 sm:pl-6">{formatDate(sale.paidAt ?? sale.createdAt)}</td>
                    <td className="px-5 py-3 font-medium">{sale.ebookTitle}</td>
                    <td className="whitespace-nowrap px-5 py-3 tabular-nums">
                      {formatPrice(sale.amountCents, sale.currency)}
                      {sale.listPriceCents && sale.listPriceCents > sale.amountCents ? (
                        <span className="block text-xs text-muted-foreground">promo, au lieu de {formatPrice(sale.listPriceCents, sale.currency)}</span>
                      ) : null}
                    </td>
                    <td className="break-all px-5 py-3">
                      {sale.customerEmail ?? "Non communiqué"}
                      {sale.customerCountry ? <span className="block text-xs text-muted-foreground">{sale.customerCountry}</span> : null}
                    </td>
                    <td className="px-5 py-3">{sourceLabel(sale.source)}</td>
                    <td className="px-5 py-3">
                      <Badge variant={sale.status === "paid" ? "default" : "secondary"}>{ORDER_STATUS_LABELS[sale.status]}</Badge>
                    </td>
                    <td className="px-5 py-3">
                      {sale.status === "paid" ? (
                        <Badge variant={sale.deliveryStatus === "failed" ? "destructive" : "outline"}>{DELIVERY_STATUS_LABELS[sale.deliveryStatus]}</Badge>
                      ) : (
                        <span className="text-muted-foreground">Sans objet</span>
                      )}
                    </td>
                    <td className="px-5 py-3">{sale.status === "paid" ? <ResendButton orderId={sale.id} /> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pageCount > 1 ? (
          <nav aria-label="Pages des ventes" className="mt-5 flex items-center justify-between gap-4 text-sm">
            {page > 1 ? (
              <Link href={pageHref(page - 1)} className={buttonVariants({ variant: "outline", size: "sm" })}>
                Plus récentes
              </Link>
            ) : (
              <span />
            )}
            <span className="text-muted-foreground">
              Page {page} sur {pageCount}
            </span>
            {page < pageCount ? (
              <Link href={pageHref(page + 1)} className={buttonVariants({ variant: "outline", size: "sm" })}>
                Plus anciennes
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
