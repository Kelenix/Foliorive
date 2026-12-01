import { Suspense } from "react";
import { AdminSkeleton } from "../../_components/admin-skeleton";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { getSellerEbook } from "@/lib/admin";
import { requireSeller } from "@/lib/auth";
import { siteUrl } from "@/lib/env";
import { centsToInput, formatLabel } from "@/lib/format";
import { CopyLinkButton } from "../../_components/copy-link-button";
import { EbookForm } from "../../_components/ebook-form";
import { EBOOK_STATUS_LABELS } from "../../_components/labels";
import { StatusActions } from "../../_components/status-actions";
import { UploadField } from "../../_components/upload-field";

export const metadata: Metadata = { title: "Modifier un ebook" };

function formatSize(bytes: number): string {
  return `${(bytes / 1024 / 1024).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`;
}

export default function EditEbookPage({ params }: PageProps<"/admin/ebooks/[id]">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <EditEbook params={params} />
    </Suspense>
  );
}

async function EditEbook({ params }: Pick<PageProps<"/admin/ebooks/[id]">, "params">) {
  const { id } = await params;
  const { seller } = await requireSeller(`/admin/ebooks/${id}`);
  const ebook = await getSellerEbook(seller.id, id);
  if (!ebook) notFound();

  const publicUrl = siteUrl(`/ebooks/${ebook.slug}`);
  const published = ebook.status === "published";

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <Link href="/admin" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
          Retour à mes ebooks
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl">{ebook.title}</h1>
          <Badge variant={published ? "default" : "secondary"}>{EBOOK_STATUS_LABELS[ebook.status]}</Badge>
        </div>
        {ebook.publishedAt ? (
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span className="break-all">{publicUrl}</span>
            <CopyLinkButton url={publicUrl} />
            {published ? (
              <Link href={`/ebooks/${ebook.slug}`} className="underline underline-offset-4">
                Voir la fiche
              </Link>
            ) : null}
          </div>
        ) : null}
        <StatusActions ebookId={ebook.id} published={published} />
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section aria-labelledby="infos" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 id="infos" className="mb-6 text-xl">Informations</h2>
          <EbookForm
            ebook={{
              id: ebook.id,
              title: ebook.title,
              authorName: ebook.authorName,
              description: ebook.description,
              price: centsToInput(ebook.priceCents),
              slug: ebook.slug,
              slugLocked: ebook.publishedAt !== null,
              currencyLabel: ebook.currency.toUpperCase(),
            }}
          />
        </section>

        <div className="space-y-10">
          <section aria-labelledby="cover" className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
            <h2 id="cover" className="text-xl">Couverture</h2>
            {ebook.coverUrl ? (
              <div className="relative mx-auto aspect-[2/3] w-40 overflow-hidden rounded-lg bg-muted">
                <Image src={ebook.coverUrl} alt="Couverture actuelle" fill sizes="160px" className="object-cover" />
              </div>
            ) : null}
            <UploadField
              kind="cover"
              ebookId={ebook.id}
              label={ebook.coverUrl ? "Remplacer la couverture" : "Ajouter une couverture"}
              hint="JPG, PNG ou WebP, 5 Mo au maximum. Format portrait conseillé (2:3)."
            />
          </section>

          <section aria-labelledby="files" className="space-y-6 rounded-2xl border border-border bg-card p-5 sm:p-6">
            <h2 id="files" className="text-xl">Fichiers</h2>
            {(["pdf", "epub"] as const).map((format) => {
              const file = ebook.files.find((item) => item.format === format);
              return (
                <div key={format} className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    {file ? `${formatLabel(format)} enregistré (${formatSize(file.sizeBytes)}).` : `Aucun ${formatLabel(format)}.`}
                  </p>
                  <UploadField
                    kind={format}
                    ebookId={ebook.id}
                    label={file ? `Remplacer le ${formatLabel(format)}` : `Ajouter un ${formatLabel(format)}`}
                    hint="50 Mo au maximum. Les acheteurs reçoivent toujours la dernière version."
                  />
                </div>
              );
            })}
          </section>
        </div>
      </div>
    </div>
  );
}
