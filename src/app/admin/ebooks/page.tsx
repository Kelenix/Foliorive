import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { listSellerEbooks } from "@/lib/admin";
import { requireSeller } from "@/lib/auth";
import { siteUrl } from "@/lib/env";
import { formatPrice } from "@/lib/format";
import { saleStatus } from "@/lib/pricing";
import { createEbook } from "../actions";
import { AdminSkeleton } from "../_components/admin-skeleton";
import { CopyLinkButton } from "../_components/copy-link-button";
import { PageHeader } from "../_components/dashboard";
import { EBOOK_STATUS_LABELS } from "../_components/labels";
import { PromotionBadge } from "../_components/promotion-badge";

export const metadata: Metadata = { title: "Ebooks" };

export default function EbooksPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <EbookList />
    </Suspense>
  );
}

async function EbookList() {
  const { seller } = await requireSeller("/admin/ebooks");
  const ebooks = await listSellerEbooks(seller.id);
  const now = new Date();

  return (
    <>
      <PageHeader
        title="Mes ebooks"
        description={`Ta boutique : ${siteUrl(`/boutique/${seller.slug}`)}`}
        action={
          <>
            <CopyLinkButton url={siteUrl(`/boutique/${seller.slug}`)} label="Copier le lien de ma boutique" />
            <Link href={`/boutique/${seller.slug}`} className={buttonVariants({ variant: "ghost", size: "sm" })}>
              Voir ma boutique
            </Link>
          </>
        }
      />

      <form id="nouveau" action={createEbook} className="mb-8 flex scroll-mt-24 flex-col gap-3 rounded-3xl bg-papier p-5 ring-1 ring-encre/10 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-2">
          <Label htmlFor="new-title">Nouvel ebook</Label>
          <Input id="new-title" name="title" placeholder="Titre de l'ebook" maxLength={160} required />
        </div>
        <Button type="submit">Créer un brouillon</Button>
      </form>

      {ebooks.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-encre/20 px-6 py-12 text-center text-muted-foreground">
          Aucun ebook pour l&apos;instant. Donne un titre à ton premier brouillon ci-dessus.
        </p>
      ) : (
        <ul className="divide-y divide-encre/10 overflow-hidden rounded-3xl bg-papier ring-1 ring-encre/10">
          {ebooks.map((ebook) => {
            const promotion = saleStatus(
              { priceCents: ebook.priceCents, salePriceCents: ebook.salePriceCents, saleStartsAt: ebook.saleStartsAt, saleEndsAt: ebook.saleEndsAt },
              now,
            );
            const onSale = promotion === "en-cours";
            return (
              <li key={ebook.id} className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
                <div className="relative aspect-[2/3] w-14 shrink-0 overflow-hidden rounded-sm bg-muted shadow-sm">
                  {ebook.coverUrl ? <Image src={ebook.coverUrl} alt="" fill sizes="56px" className="object-cover" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-heading text-lg font-semibold">{ebook.title}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    <Badge variant={ebook.status === "published" ? "default" : "secondary"}>{EBOOK_STATUS_LABELS[ebook.status]}</Badge>
                    <PromotionBadge status={promotion} />
                    {ebook.priceCents === null ? (
                      "Prix à définir"
                    ) : onSale ? (
                      <span>
                        <span className="font-semibold text-encre">{formatPrice(ebook.salePriceCents!, ebook.currency)}</span>{" "}
                        <s>{formatPrice(ebook.priceCents, ebook.currency)}</s>
                      </span>
                    ) : (
                      formatPrice(ebook.priceCents, ebook.currency)
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {ebook.status === "published" ? <CopyLinkButton url={siteUrl(`/ebooks/${ebook.slug}`)} /> : null}
                  <Link href={`/admin/ebooks/${ebook.id}`} className={buttonVariants({ size: "sm" })}>
                    Modifier
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
