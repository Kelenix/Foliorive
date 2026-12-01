import Image from "next/image";
import Link from "next/link";
import type { EbookCard as EbookCardData } from "@/lib/catalog";
import { formatList, formatPrice } from "@/lib/format";

export function Cover({
  src,
  title,
  priority = false,
  sizes,
}: {
  src: string;
  title: string;
  priority?: boolean;
  sizes: string;
}) {
  return (
    <div className="relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-muted shadow-[0_18px_40px_-24px_rgba(28,41,40,0.55)] ring-1 ring-encre/5">
      <Image
        src={src}
        alt={`Couverture de ${title}`}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover"
      />
    </div>
  );
}

export function EbookCard({ ebook, priority }: { ebook: EbookCardData; priority?: boolean }) {
  return (
    <Link href={`/ebooks/${ebook.slug}`} className="group block rounded-xl focus-visible:outline-2">
      <Cover
        src={ebook.coverUrl}
        title={ebook.title}
        priority={priority}
        sizes="(min-width: 1024px) 22vw, (min-width: 640px) 30vw, 46vw"
      />
      <div className="mt-3 space-y-1">
        <h3 className="text-lg leading-snug group-hover:underline group-hover:underline-offset-4">
          {ebook.title}
        </h3>
        <p className="text-sm text-muted-foreground">{ebook.authorName}</p>
        <p className="flex items-baseline gap-2">
          <span className="text-base font-semibold">{formatPrice(ebook.priceCents, ebook.currency)}</span>
          <span className="text-xs text-muted-foreground">{formatList(ebook.formats)}</span>
        </p>
      </div>
    </Link>
  );
}

export function EbookGrid({ ebooks }: { ebooks: EbookCardData[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
      {ebooks.map((ebook, index) => (
        <li key={ebook.id}>
          <EbookCard ebook={ebook} priority={index < 2} />
        </li>
      ))}
    </ul>
  );
}

export function EbookGridSkeleton() {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4" aria-hidden="true">
      {Array.from({ length: 4 }, (_, index) => (
        <li key={index} className="space-y-3">
          <div className="aspect-[2/3] animate-pulse rounded-lg bg-muted" />
          <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
        </li>
      ))}
    </ul>
  );
}
