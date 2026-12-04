import Image from "next/image";
import Link from "next/link";
import { formatRating, Stars } from "@/components/stars";
import type { EbookCard as EbookCardData } from "@/lib/catalog";
import { formatList, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Couverture présentée comme un vrai livre : coins à peine arrondis, dos relié à gauche,
 * ombre portée. C'est l'élément fort de toute la boutique.
 */
export function BookCover({
  src,
  title,
  sizes,
  priority = false,
  className,
}: {
  src: string;
  title: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative aspect-[2/3] w-full overflow-hidden rounded-[3px] rounded-r-[7px] bg-muted shadow-[0_1px_2px_rgba(28,41,40,0.12),0_18px_36px_-14px_rgba(28,41,40,0.5)]",
        className,
      )}
    >
      <Image
        src={src}
        alt={`Couverture de ${title}`}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.04]"
      />
      {/* Reflet qui balaie la couverture au survol d'un lien parent (classe group). */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -left-full w-2/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/35 to-transparent motion-safe:transition-[left] motion-safe:duration-700 motion-safe:ease-out motion-safe:group-hover:left-[130%]"
      />
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-[7%] bg-gradient-to-r from-encre/30 via-white/15 to-transparent" />
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-encre/10" />
    </div>
  );
}

export function PriceTag({
  priceCents,
  listPriceCents,
  onSale,
  discountPercent,
  currency,
  size = "md",
}: Pick<EbookCardData, "priceCents" | "listPriceCents" | "onSale" | "discountPercent" | "currency"> & {
  size?: "md" | "lg";
}) {
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span className={cn("font-semibold text-encre", size === "lg" ? "text-4xl" : "text-base")}>
        {formatPrice(priceCents, currency)}
      </span>
      {onSale ? (
        <>
          <s className={cn("text-muted-foreground", size === "lg" ? "text-xl" : "text-sm")}>
            <span className="sr-only">au lieu de </span>
            {formatPrice(listPriceCents, currency)}
          </s>
          <span className="self-center rounded-full bg-peche px-2 py-0.5 text-xs font-bold text-encre">
            -{discountPercent} %
          </span>
        </>
      ) : null}
    </span>
  );
}

export function EbookCard({ ebook, priority }: { ebook: EbookCardData; priority?: boolean }) {
  return (
    <Link href={`/ebooks/${ebook.slug}`} className="group block rounded-lg">
      {/* Au survol, le livre se soulève et s'incline légèrement, son ombre s'allonge. */}
      <div className="transition-transform duration-300 ease-out motion-safe:group-hover:-translate-y-2 motion-safe:group-hover:-rotate-1 motion-safe:group-focus-visible:-translate-y-2">
        <BookCover
          src={ebook.coverUrl}
          title={ebook.title}
          priority={priority}
          sizes="(min-width: 1024px) 22vw, (min-width: 640px) 30vw, 46vw"
          className="transition-shadow duration-300 group-hover:shadow-[0_2px_4px_rgba(28,41,40,0.14),0_30px_48px_-16px_rgba(28,41,40,0.55)]"
        />
      </div>
      <div className="mt-4 space-y-1">
        <h3 className="text-lg leading-snug transition-colors group-hover:text-vert group-hover:underline group-hover:decoration-peche group-hover:decoration-2 group-hover:underline-offset-4">
          {ebook.title}
        </h3>
        <p className="text-sm text-muted-foreground">{ebook.authorName}</p>
        {ebook.rating ? (
          <p className="flex items-center gap-1.5 text-sm">
            <Stars rating={ebook.rating.average} className="text-[0.8rem]" />
            <span className="font-medium">{formatRating(ebook.rating.average)}</span>
            <span className="text-muted-foreground">
              ({ebook.rating.count}
              <span className="sr-only"> avis</span>)
            </span>
          </p>
        ) : null}
        <p className="flex flex-wrap items-baseline gap-x-2 pt-1">
          <PriceTag {...ebook} />
          <span className="text-xs text-muted-foreground">{formatList(ebook.formats)}</span>
        </p>
      </div>
    </Link>
  );
}

export function EbookGrid({ ebooks, priorityCount = 2 }: { ebooks: EbookCardData[]; priorityCount?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-12 sm:grid-cols-3 sm:gap-x-8 lg:grid-cols-4">
      {ebooks.map((ebook, index) => (
        <li key={ebook.id} className="apparait">
          <EbookCard ebook={ebook} priority={index < priorityCount} />
        </li>
      ))}
    </ul>
  );
}

export function EbookGridSkeleton() {
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-12 sm:grid-cols-3 sm:gap-x-8 lg:grid-cols-4" aria-hidden="true">
      {Array.from({ length: 4 }, (_, index) => (
        <li key={index} className="space-y-3">
          <div className="aspect-[2/3] animate-pulse rounded bg-muted" />
          <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
        </li>
      ))}
    </ul>
  );
}
