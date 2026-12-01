import { Suspense } from "react";
import { AdminSkeleton } from "./_components/admin-skeleton";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { listSellerEbooks } from "@/lib/admin";
import { requireSeller } from "@/lib/auth";
import { siteUrl } from "@/lib/env";
import { formatPrice } from "@/lib/format";
import { createEbook } from "./actions";
import { CopyLinkButton } from "./_components/copy-link-button";
import { EBOOK_STATUS_LABELS } from "./_components/labels";

export default function AdminEbooksPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <EbookList />
    </Suspense>
  );
}

async function EbookList() {
  const { seller } = await requireSeller("/admin");
  const ebooks = await listSellerEbooks(seller.id);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl">Mes ebooks</h1>
          <p className="mt-1 text-sm text-muted-foreground">Ta boutique : {siteUrl(`/boutique/${seller.slug}`)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyLinkButton url={siteUrl(`/boutique/${seller.slug}`)} label="Copier le lien de ma boutique" />
          <Link href={`/boutique/${seller.slug}`} className={buttonVariants({ variant: "ghost", size: "sm" })}>
            Voir ma boutique
          </Link>
        </div>
      </div>

      <form action={createEbook} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-2">
          <Label htmlFor="new-title">Nouvel ebook</Label>
          <Input id="new-title" name="title" placeholder="Titre de l'ebook" maxLength={160} required />
        </div>
        <Button type="submit">Créer un brouillon</Button>
      </form>

      {ebooks.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-6 py-10 text-center text-muted-foreground">
          Aucun ebook pour l&apos;instant. Crée ton premier brouillon ci-dessus.
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {ebooks.map((ebook) => (
            <li key={ebook.id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="relative aspect-[2/3] w-12 shrink-0 overflow-hidden rounded bg-muted">
                {ebook.coverUrl ? <Image src={ebook.coverUrl} alt="" fill sizes="48px" className="object-cover" /> : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{ebook.title}</p>
                <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <Badge variant={ebook.status === "published" ? "default" : "secondary"}>
                    {EBOOK_STATUS_LABELS[ebook.status]}
                  </Badge>
                  {ebook.priceCents !== null ? formatPrice(ebook.priceCents, ebook.currency) : "Prix à définir"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {ebook.status === "published" ? <CopyLinkButton url={siteUrl(`/ebooks/${ebook.slug}`)} /> : null}
                <Link href={`/admin/ebooks/${ebook.id}`} className={buttonVariants({ size: "sm" })}>
                  Modifier
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
