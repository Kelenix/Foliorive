import { BadgeCheck, EyeOff } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Stars } from "@/components/stars";
import { dataScope, requireAdminArea } from "@/lib/auth";
import { formatShortDate } from "@/lib/format";
import { listReviews, MODERATION_REASONS, REVIEW_FILTERS, type ReviewFilter } from "@/lib/reviews";
import { cn } from "@/lib/utils";
import { AdminSkeleton } from "../_components/admin-skeleton";
import { PageHeader, Panel } from "../_components/dashboard";
import { ReviewModeration } from "../_components/review-moderation";

export const metadata: Metadata = { title: "Avis des lecteurs" };

export default function ReviewsPage({ searchParams }: PageProps<"/admin/avis">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Reviews searchParams={searchParams} />
    </Suspense>
  );
}

async function Reviews({ searchParams }: Pick<PageProps<"/admin/avis">, "searchParams">) {
  const context = await requireAdminArea("/admin/avis");
  const { filtre } = await searchParams;
  const filter: ReviewFilter = typeof filtre === "string" && filtre in REVIEW_FILTERS ? (filtre as ReviewFilter) : "tous";
  const reviews = await listReviews(dataScope(context), filter);

  return (
    <>
      <PageHeader
        title="Avis des lecteurs"
        description={
          context.isPlatformAdmin
            ? "Les avis paraissent tout de suite. Masque seulement ceux qui ne respectent pas les règles, jamais un avis parce qu'il est négatif : son auteur voit la raison et peut le corriger."
            : "Les avis laissés par les acheteurs de tes ebooks. Seul l'administrateur de la plateforme peut en masquer un."
        }
      />
      <Panel>
        <nav aria-label="Filtrer les avis" className="mb-5 flex flex-wrap gap-2">
          {(Object.keys(REVIEW_FILTERS) as ReviewFilter[]).map((key) => (
            <Link
              key={key}
              href={`/admin/avis?filtre=${key}`}
              aria-current={key === filter ? "page" : undefined}
              className={cn("rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 ring-encre/15 hover:ring-vert", key === filter && "bg-vert text-ivoire ring-vert")}
            >
              {REVIEW_FILTERS[key]}
            </Link>
          ))}
        </nav>

        {reviews.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">Aucun avis pour l&apos;instant.</p>
        ) : (
          <ol className="divide-y divide-encre/10">
            {reviews.map((review) => (
              <li key={review.id} className="grid gap-4 py-5 lg:grid-cols-[minmax(0,1fr)_auto]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Stars rating={review.rating} className="text-base" />
                    <Link href={`/ebooks/${review.ebook.slug}#avis`} className="font-medium hover:text-vert hover:underline">
                      {review.ebook.title}
                    </Link>
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    {context.isPlatformAdmin ? (
                      <Link href={`/admin/utilisateurs/${review.userId}`} className="font-semibold hover:text-vert hover:underline">
                        {review.authorName}
                      </Link>
                    ) : (
                      <span className="font-semibold">{review.authorName}</span>
                    )}
                    <span className="inline-flex items-center gap-1 text-xs text-vert">
                      <BadgeCheck className="size-3.5" aria-hidden="true" />
                      Achat vérifié
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatShortDate(review.createdAt)}
                      {review.edited ? " (modifié depuis)" : null}
                    </span>
                  </p>
                  {review.body ? <p className="mt-2 max-w-prose whitespace-pre-line text-encre/90">{review.body}</p> : null}
                  {review.hiddenReason ? (
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-peche-pale px-3 py-1 text-xs font-medium">
                      <EyeOff className="size-3.5" aria-hidden="true" />
                      Masqué : {MODERATION_REASONS[review.hiddenReason].toLowerCase()}
                    </p>
                  ) : null}
                </div>
                {context.isPlatformAdmin ? (
                  <ReviewModeration reviewId={review.id} hidden={review.status === "hidden"} reasons={MODERATION_REASONS} />
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </>
  );
}
