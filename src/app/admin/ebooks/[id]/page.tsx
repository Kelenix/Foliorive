import { ArrowLeft, ExternalLink, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { getSellerEbook } from "@/lib/admin";
import { requireSeller } from "@/lib/auth";
import { getCategories } from "@/lib/catalog";
import { siteUrl } from "@/lib/env";
import { centsToInput, formatDayTime, formatLabel, isoToParisLocal } from "@/lib/format";
import { saleStatus } from "@/lib/pricing";
import { AdminSkeleton } from "../../_components/admin-skeleton";
import { CopyLinkButton } from "../../_components/copy-link-button";
import { Panel } from "../../_components/dashboard";
import { EbookForm } from "../../_components/ebook-form";
import { EBOOK_STATUS_LABELS } from "../../_components/labels";
import { PromotionBadge } from "../../_components/promotion-badge";
import { PromotionForm } from "../../_components/promotion-form";
import { RemoveSampleButton } from "../../_components/remove-sample-button";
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
  const [ebook, categories] = await Promise.all([getSellerEbook(seller.id, id), getCategories()]);
  if (!ebook) notFound();

  const publicUrl = siteUrl(`/ebooks/${ebook.slug}`);
  const published = ebook.status === "published";
  const promotion = saleStatus({
    priceCents: ebook.priceCents,
    salePriceCents: ebook.salePriceCents,
    saleStartsAt: ebook.saleStartsAt,
    saleEndsAt: ebook.saleEndsAt,
  });

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <Link href="/admin/ebooks" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-vert">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Mes ebooks
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl sm:text-4xl">{ebook.title}</h1>
          <Badge variant={published ? "default" : "secondary"}>{EBOOK_STATUS_LABELS[ebook.status]}</Badge>
          <PromotionBadge status={promotion} />
        </div>
        {ebook.publishedAt ? (
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span className="break-all">{publicUrl}</span>
            <CopyLinkButton url={publicUrl} />
            {published ? (
              <Link href={`/ebooks/${ebook.slug}`} className="inline-flex items-center gap-1 font-semibold text-vert underline-offset-4 hover:underline">
                Voir la fiche
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        ) : null}
        <StatusActions ebookId={ebook.id} published={published} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Panel title="Informations">
            <EbookForm
              ebook={{
                id: ebook.id,
                title: ebook.title,
                authorName: ebook.authorName,
                description: ebook.description,
                learningPoints: ebook.learningPoints,
                pageCount: ebook.pageCount,
                categorySlug: ebook.categorySlug,
                keywords: ebook.keywords,
                price: centsToInput(ebook.priceCents),
                slug: ebook.slug,
                slugLocked: ebook.publishedAt !== null,
                currencyLabel: ebook.currency.toUpperCase(),
              }}
              categories={categories}
            />
            <Link href={`/admin/ia?ebook=${ebook.id}`} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-vert underline-offset-4 hover:underline">
              <Sparkles className="size-4" aria-hidden="true" />
              Écrire la description avec l&apos;assistant
            </Link>
          </Panel>

          <Panel title="Promotion" description="Le prix promo s'applique à la boutique et au paiement, avec l'ancien prix barré.">
            <PromotionForm
              values={{
                ebookId: ebook.id,
                priceCents: ebook.priceCents,
                currencyLabel: ebook.currency.toUpperCase(),
                salePrice: centsToInput(ebook.salePriceCents),
                startsAt: isoToParisLocal(ebook.saleStartsAt),
                endsAt: isoToParisLocal(ebook.saleEndsAt),
                status: promotion,
                startsLabel: ebook.saleStartsAt ? formatDayTime(ebook.saleStartsAt) : null,
                endsLabel: ebook.saleEndsAt ? formatDayTime(ebook.saleEndsAt) : null,
              }}
            />
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Couverture">
            {ebook.coverUrl ? (
              <div className="relative mx-auto mb-5 aspect-[2/3] w-40 overflow-hidden rounded-[3px] rounded-r-md bg-muted shadow-lg">
                <Image src={ebook.coverUrl} alt="Couverture actuelle" fill sizes="160px" className="object-cover" />
              </div>
            ) : null}
            <UploadField
              kind="cover"
              ebookId={ebook.id}
              label={ebook.coverUrl ? "Remplacer la couverture" : "Ajouter une couverture"}
              hint="JPG, PNG ou WebP, 5 Mo au maximum. Format portrait conseillé (2:3)."
            />
          </Panel>

          <Panel title="Fichiers">
            <div className="space-y-6">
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
            </div>
          </Panel>

          <Panel title="Extrait gratuit" description="Facultatif. Les premières pages, que tout le monde peut lire avant d'acheter.">
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                {ebook.sampleFormat
                  ? `Extrait ${formatLabel(ebook.sampleFormat)} en ligne : le bouton « Lire un extrait gratuit » apparaît sur la fiche.`
                  : "Aucun extrait pour l'instant."}
              </p>
              <UploadField
                kind="sample"
                ebookId={ebook.id}
                label={ebook.sampleFormat ? "Remplacer l'extrait" : "Ajouter un extrait"}
                hint="PDF ou EPUB, 20 Mo au maximum. Une dizaine de pages suffit, avec le sommaire."
              />
              {ebook.sampleFormat ? <RemoveSampleButton ebookId={ebook.id} /> : null}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
