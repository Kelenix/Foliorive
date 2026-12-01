import { BadgeCheck, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { formatRating, Stars } from "@/components/stars";
import { buttonVariants } from "@/components/ui/button";
import { loginPath } from "@/lib/auth";
import { REVIEWS_RULES } from "@/lib/faq";
import { formatShortDate } from "@/lib/format";
import { getReviewerState, MODERATION_REASONS, type Review, type ReviewSummary } from "@/lib/reviews";
import { cn } from "@/lib/utils";
import { DeleteReviewButton, ReviewForm } from "./review-form";

const FIRST_REVIEWS = 10;

function reviewCount(count: number): string {
  return `${count} avis vérifié${count > 1 ? "s" : ""}`;
}

/** Note moyenne sous le titre, qui mène aux avis. Rien tant qu'il n'y a pas d'avis. */
export function RatingLink({ summary }: { summary: ReviewSummary }) {
  if (summary.count === 0) return null;
  return (
    <a href="#avis" className="mt-3 inline-flex w-fit items-center gap-2 text-sm hover:text-vert">
      <Stars rating={summary.average} className="text-base" />
      <span className="font-semibold">{formatRating(summary.average)}</span>
      <span className="text-muted-foreground underline underline-offset-4">{reviewCount(summary.count)}</span>
    </a>
  );
}

export function ReviewsSection({
  ebook,
  reviews,
  summary,
}: {
  ebook: { id: string; slug: string };
  reviews: Review[];
  summary: ReviewSummary;
}) {
  return (
    <section id="avis" aria-labelledby="avis-titre" className="mt-12 scroll-mt-24 border-t border-encre/10 pt-10 lg:mt-16">
      <h2 id="avis-titre" className="text-2xl">
        Avis des lecteurs
      </h2>
      {/* Sur téléphone : la note, les avis, puis le formulaire. Sur ordinateur : deux colonnes. */}
      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:grid-rows-[auto_1fr] lg:gap-x-16">
        <Summary summary={summary} />
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <ReviewList reviews={reviews} />
        </div>
        <div className="space-y-8">
          <Suspense fallback={<div className="h-32 animate-pulse rounded-2xl bg-muted" />}>
            <ReviewerBlock ebook={ebook} />
          </Suspense>
          <details className="group text-sm">
            <summary className="cursor-pointer font-medium text-vert underline underline-offset-4">
              Comment fonctionnent les avis ?
            </summary>
            <p className="mt-3 leading-relaxed text-encre/80">{REVIEWS_RULES}</p>
          </details>
        </div>
      </div>
    </section>
  );
}

function Summary({ summary }: { summary: ReviewSummary }) {
  if (summary.count === 0) {
    return (
      <div>
        <p className="font-heading text-xl">Pas encore d&apos;avis sur cet ebook.</p>
        <p className="mt-1 text-sm text-muted-foreground">Ses lecteurs peuvent donner le premier.</p>
      </div>
    );
  }
  return (
    <div>
      <p className="flex items-end gap-3">
        <span className="font-heading text-6xl font-semibold leading-none">{formatRating(summary.average)}</span>
        <span className="pb-1 text-muted-foreground">sur 5</span>
      </p>
      <Stars rating={summary.average} className="mt-3 text-2xl" />
      <p className="mt-2 text-sm text-muted-foreground">{reviewCount(summary.count)}</p>
      <ul className="mt-5 space-y-2">
        {summary.distribution.map(({ stars, count }) => (
          <li key={stars} className="flex items-center gap-3 text-sm">
            <span className="w-16 shrink-0">
              {stars} étoile{stars > 1 ? "s" : ""}
            </span>
            <span aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-encre/10">
              <span className="block h-full rounded-full bg-vert" style={{ width: `${(count / summary.count) * 100}%` }} />
            </span>
            <span className="w-8 shrink-0 text-right tabular-nums text-muted-foreground">{count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

async function ReviewerBlock({ ebook }: { ebook: { id: string; slug: string } }) {
  const state = await getReviewerState(ebook.id);

  if (state.kind === "visiteur") {
    return (
      <div className="rounded-2xl bg-peche-pale p-5">
        <p className="font-heading text-lg">Tu as lu cet ebook ?</p>
        <p className="mt-1 text-sm text-encre/80">Connecte-toi avec l&apos;adresse e-mail de ton achat pour donner ton avis.</p>
        <Link href={loginPath(`/ebooks/${ebook.slug}#avis`)} className={cn(buttonVariants({ variant: "outline" }), "mt-4 bg-papier")}>
          Me connecter pour donner mon avis
        </Link>
      </div>
    );
  }

  if (state.kind === "non-acheteur") {
    return (
      <p className="rounded-2xl bg-secondary p-5 text-sm text-encre/80">
        Seuls les lecteurs qui ont acheté cet ebook peuvent donner un avis. Si tu l&apos;as acheté avec une autre
        adresse e-mail, connecte-toi avec celle-ci.
      </p>
    );
  }

  const { review } = state;
  return (
    <div className="rounded-2xl bg-papier p-5 ring-1 ring-encre/10">
      <h3 className="text-xl">{review ? "Ton avis" : "Donne ton avis"}</h3>
      {review?.hiddenReason ? (
        <p role="alert" className="mt-3 flex gap-2 rounded-lg bg-peche-pale px-4 py-3 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            Ton avis n&apos;est pas affiché pour cette raison : {MODERATION_REASONS[review.hiddenReason].toLowerCase()}. Corrige-le et il
            sera de nouveau visible.
          </span>
        </p>
      ) : null}
      <div className="mt-4">
        <ReviewForm
          ebookId={ebook.id}
          existing={review !== null}
          defaults={review ?? { rating: 0, authorName: state.user.firstName ?? "", body: "" }}
        />
      </div>
      {review ? (
        <div className="mt-3">
          <DeleteReviewButton ebookId={ebook.id} />
        </div>
      ) : null}
    </div>
  );
}

function ReviewList({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) return null;
  const first = reviews.slice(0, FIRST_REVIEWS);
  const rest = reviews.slice(FIRST_REVIEWS);
  return (
    <div>
      <ReviewItems reviews={first} className="-mt-6" />
      {rest.length > 0 ? (
        <details className="group">
          <summary className={cn(buttonVariants({ variant: "outline" }), "mt-6 cursor-pointer list-none group-open:hidden")}>
            Voir les {rest.length} autres avis
          </summary>
          <ReviewItems reviews={rest} className="border-t border-encre/10" />
        </details>
      ) : null}
    </div>
  );
}

function ReviewItems({ reviews, className }: { reviews: Review[]; className?: string }) {
  return (
    <ol className={cn("divide-y divide-encre/10", className)}>
      {reviews.map((review) => (
        <li key={review.id} className="py-6">
          <article>
            <Stars rating={review.rating} className="text-lg" />
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-semibold">{review.authorName}</span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-vert">
                <BadgeCheck className="size-4" aria-hidden="true" />
                Achat vérifié
              </span>
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              <time dateTime={review.createdAt}>{formatShortDate(review.createdAt)}</time>
              {review.edited ? " (modifié depuis)" : null}
            </p>
            {review.body ? <p className="mt-3 max-w-prose whitespace-pre-line leading-relaxed">{review.body}</p> : null}
          </article>
        </li>
      ))}
    </ol>
  );
}
