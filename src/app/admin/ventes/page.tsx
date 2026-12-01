import { Suspense } from "react";
import { AdminSkeleton } from "../_components/admin-skeleton";
import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { listSales, SALES_PAGE_SIZE } from "@/lib/admin";
import { requireSeller } from "@/lib/auth";
import { formatDate, formatPrice } from "@/lib/format";
import { DELIVERY_STATUS_LABELS, ORDER_STATUS_LABELS } from "../_components/labels";
import { ResendButton } from "../_components/resend-button";

export const metadata: Metadata = { title: "Ventes" };

export default function SalesPage({ searchParams }: PageProps<"/admin/ventes">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Sales searchParams={searchParams} />
    </Suspense>
  );
}

async function Sales({ searchParams }: Pick<PageProps<"/admin/ventes">, "searchParams">) {
  const { seller } = await requireSeller("/admin/ventes");
  const { page: rawPage } = await searchParams;
  const page = Math.max(1, Number.parseInt(typeof rawPage === "string" ? rawPage : "1", 10) || 1);
  const { sales, total } = await listSales(seller.id, page);
  const pageCount = Math.max(1, Math.ceil(total / SALES_PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">Ventes</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {total} commande{total > 1 ? "s" : ""}. Les paiements abandonnés ne sont pas affichés.
        </p>
      </div>

      {sales.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-6 py-10 text-center text-muted-foreground">
          Pas encore de vente. Partage le lien de tes ebooks pour lancer la première.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[760px] text-left text-sm">
            <caption className="sr-only">Liste des ventes</caption>
            <thead className="border-b border-border text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Date</th>
                <th scope="col" className="px-4 py-3 font-medium">Ebook</th>
                <th scope="col" className="px-4 py-3 font-medium">Montant</th>
                <th scope="col" className="px-4 py-3 font-medium">Client</th>
                <th scope="col" className="px-4 py-3 font-medium">Paiement</th>
                <th scope="col" className="px-4 py-3 font-medium">Livraison</th>
                <th scope="col" className="px-4 py-3 font-medium"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sales.map((sale) => (
                <tr key={sale.id} className="align-top">
                  <td className="whitespace-nowrap px-4 py-3">{formatDate(sale.paidAt ?? sale.createdAt)}</td>
                  <td className="px-4 py-3 font-medium">{sale.ebookTitle}</td>
                  <td className="whitespace-nowrap px-4 py-3">{formatPrice(sale.amountCents, sale.currency)}</td>
                  <td className="break-all px-4 py-3">{sale.customerEmail ?? "Non communiqué"}</td>
                  <td className="px-4 py-3">
                    <Badge variant={sale.status === "paid" ? "default" : "secondary"}>{ORDER_STATUS_LABELS[sale.status]}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    {sale.status === "paid" ? (
                      <Badge variant={sale.deliveryStatus === "failed" ? "destructive" : "outline"}>
                        {DELIVERY_STATUS_LABELS[sale.deliveryStatus]}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground">Sans objet</span>
                    )}
                  </td>
                  <td className="px-4 py-3">{sale.status === "paid" ? <ResendButton orderId={sale.id} /> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pageCount > 1 ? (
        <nav aria-label="Pages des ventes" className="flex items-center justify-between gap-4 text-sm">
          {page > 1 ? (
            <Link href={`/admin/ventes?page=${page - 1}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
              Plus récentes
            </Link>
          ) : <span />}
          <span className="text-muted-foreground">Page {page} sur {pageCount}</span>
          {page < pageCount ? (
            <Link href={`/admin/ventes?page=${page + 1}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
              Plus anciennes
            </Link>
          ) : <span />}
        </nav>
      ) : null}
    </div>
  );
}
