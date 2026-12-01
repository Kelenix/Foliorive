import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Cover } from "@/components/ebook-card";
import { PageShell } from "@/components/page-shell";
import { getPublishedEbook } from "@/lib/catalog";
import { formatList, formatPrice } from "@/lib/format";
import { BuyForm } from "./buy-form";

function excerpt(text: string, max = 180): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max - 1).trimEnd()}…`;
}

export async function generateMetadata({ params }: PageProps<"/ebooks/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const ebook = await getPublishedEbook(slug);
  if (!ebook) return { title: "Ebook introuvable", robots: { index: false } };

  const description = excerpt(ebook.description) || `Un ebook de ${ebook.authorName}.`;
  const image = { url: ebook.coverUrl, alt: `Couverture de ${ebook.title}` };
  return {
    title: `${ebook.title}, ${ebook.authorName}`,
    description,
    alternates: { canonical: `/ebooks/${ebook.slug}` },
    openGraph: { type: "book", title: ebook.title, description, images: [image], authors: [ebook.authorName] },
    twitter: { card: "summary_large_image", title: ebook.title, description, images: [image] },
  };
}

export default function EbookPage({ params, searchParams }: PageProps<"/ebooks/[slug]">) {
  return (
    <PageShell className="pb-40 lg:pb-10">
      <Suspense fallback={<EbookSkeleton />}>
        <EbookDetails params={params} searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function EbookDetails({
  params,
  searchParams,
}: Pick<PageProps<"/ebooks/[slug]">, "params" | "searchParams">) {
  const { slug } = await params;
  const ebook = await getPublishedEbook(slug);
  if (!ebook) notFound();
  const { erreur } = await searchParams;

  return (
    <article className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
      <div className="mx-auto w-full max-w-[19rem] sm:max-w-sm lg:max-w-none">
        <Cover src={ebook.coverUrl} title={ebook.title} priority sizes="(min-width: 1024px) 40vw, 80vw" />
      </div>

      <div className="flex flex-col">
        <h1 className="text-3xl leading-tight sm:text-5xl">{ebook.title}</h1>
        <p className="mt-3 text-lg text-muted-foreground">
          {ebook.authorName}
          <span aria-hidden="true"> · </span>
          <Link href={`/boutique/${ebook.seller.slug}`} className="underline underline-offset-4">
            {ebook.seller.displayName}
          </Link>
        </p>

        <dl className="mt-6 flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <div>
            <dt className="sr-only">Prix</dt>
            <dd className="text-3xl font-semibold">{formatPrice(ebook.priceCents, ebook.currency)}</dd>
          </div>
          <div className="flex items-baseline gap-2 text-muted-foreground">
            <dt>Format</dt>
            <dd className="font-medium text-encre">{formatList(ebook.formats)}</dd>
          </div>
        </dl>

        {erreur === "paiement" ? (
          <p role="alert" className="mt-6 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
            Le paiement n&apos;a pas pu démarrer. Réessaie dans un instant.
          </p>
        ) : null}

        <BuyForm
          ebookId={ebook.id}
          price={formatPrice(ebook.priceCents, ebook.currency)}
          title={ebook.title}
        />

        <div className="mt-10 border-t border-border pt-8">
          <h2 className="text-xl">Résumé</h2>
          <div className="mt-4 max-w-prose space-y-4 whitespace-pre-line text-[1.05rem] leading-relaxed">
            {ebook.description}
          </div>
        </div>
      </div>
    </article>
  );
}

function EbookSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16" aria-hidden="true">
      <div className="mx-auto aspect-[2/3] w-full max-w-[19rem] animate-pulse rounded-lg bg-muted sm:max-w-sm lg:max-w-none" />
      <div className="space-y-4">
        <div className="h-10 w-4/5 animate-pulse rounded bg-muted" />
        <div className="h-5 w-1/3 animate-pulse rounded bg-muted" />
        <div className="h-8 w-1/4 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}
