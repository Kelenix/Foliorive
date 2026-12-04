import { ArrowLeft, BookOpen, CircleCheck, FileText, Lock, Mail } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookCover, EbookGrid, PriceTag } from "@/components/ebook-card";
import { JsonLd } from "@/components/json-ld";
import { buttonVariants } from "@/components/ui/button";
import { VisitBeacon } from "@/components/visit-beacon";
import { type EbookDetail, getPublishedEbook, getSellerShop } from "@/lib/catalog";
import { siteUrl } from "@/lib/env";
import { formatList, formatPrice } from "@/lib/format";
import { SAMPLE_PAGES } from "@/lib/sample";
import { getEbookReviews, type Review, type ReviewSummary } from "@/lib/reviews";
import { cn } from "@/lib/utils";
import { BuyForm } from "./buy-form";
import { RatingLink, ReviewsSection } from "./reviews-section";

const saleEnd = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });

function excerpt(text: string, max = 180): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max - 1).trimEnd()}…`;
}

export async function generateMetadata({ params }: PageProps<"/ebooks/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const ebook = await getPublishedEbook(slug);
  if (!ebook) return { title: "Ebook introuvable", robots: { index: false } };

  const description = excerpt(ebook.description) || `Un ebook de ${ebook.authorName}.`;
  return {
    title: `${ebook.title}, ${ebook.authorName}`,
    description,
    keywords: ebook.keywords.length > 0 ? ebook.keywords : undefined,
    alternates: { canonical: `/ebooks/${ebook.slug}` },
    // L'image de partage vient de opengraph-image.tsx (couverture, titre et prix en 1200 × 630).
    openGraph: { type: "book", title: ebook.title, description, authors: [ebook.authorName] },
    twitter: { card: "summary_large_image", title: ebook.title, description },
  };
}

export default function EbookPage({ params, searchParams }: PageProps<"/ebooks/[slug]">) {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-40 pt-6 sm:px-6 lg:px-8 lg:pb-10">
      <Suspense fallback={<EbookSkeleton />}>
        <EbookDetails params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function EbookDetails({ params, searchParams }: Pick<PageProps<"/ebooks/[slug]">, "params" | "searchParams">) {
  const { slug } = await params;
  const ebook = await getPublishedEbook(slug);
  if (!ebook) notFound();
  const [{ erreur }, { reviews, summary }] = await Promise.all([searchParams, getEbookReviews(ebook.id)]);
  const price = formatPrice(ebook.priceCents, ebook.currency);

  const [firstParagraph, ...otherParagraphs] = ebook.description.split(/\n\s*\n/).filter(Boolean);

  return (
    <>
      <EbookStructuredData ebook={ebook} reviews={reviews} summary={summary} />
      <VisitBeacon page="ebook" sellerId={ebook.sellerId} ebookId={ebook.id} />
      <nav aria-label="Fil d'Ariane" className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Link href="/#catalogue" className="inline-flex items-center gap-2 hover:text-vert">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Tous les ebooks
        </Link>
        {ebook.category ? (
          <>
            <span aria-hidden="true">/</span>
            <Link href={`/categories/${ebook.category.slug}`} className="hover:text-vert">
              {ebook.category.name}
            </Link>
          </>
        ) : null}
      </nav>

      <article className="mt-6">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
          {/* Sur PC, le panneau prend la hauteur du texte d'à côté et la couverture s'y ajuste : plus de grand bloc vide. */}
          {/* Au survol : le livre se soulève et pivote, un reflet le balaie, le décor se rapproche doucement. */}
          <div className="group relative isolate mx-auto w-full max-w-sm overflow-hidden rounded-[2rem] bg-peche-pale px-[20%] pb-[14%] pt-[10%] lg:min-h-[28rem] lg:max-w-none lg:p-0">
            <Image
              src="/brand/hero-fond.webp"
              alt=""
              fill
              unoptimized
              sizes="(min-width: 1024px) 40vw, 24rem"
              className="-z-10 object-cover object-bottom transition-transform duration-1000 ease-out motion-safe:group-hover:scale-105"
            />
            <BookCover
              src={ebook.coverUrl}
              title={ebook.title}
              priority
              sizes="(min-width: 1024px) 320px, 260px"
              className="transition-[translate,rotate,box-shadow] duration-500 ease-out group-hover:shadow-[0_2px_4px_rgba(28,41,40,0.12),0_36px_60px_-18px_rgba(28,41,40,0.55)] motion-safe:group-hover:-translate-y-4 motion-safe:group-hover:-rotate-2 lg:absolute lg:bottom-[9%] lg:left-1/2 lg:h-[80%] lg:w-auto lg:-translate-x-1/2"
            />
          </div>

          <div className="flex flex-col">
            <Link href={`/boutique/${ebook.seller.slug}`} className="inline-flex w-fit items-center gap-2 text-sm font-medium text-muted-foreground hover:text-vert">
              {ebook.seller.avatarUrl ? (
                <span className="relative size-6 overflow-hidden rounded-full">
                  <Image src={ebook.seller.avatarUrl} alt="" fill sizes="24px" className="object-cover" />
                </span>
              ) : null}
              {ebook.seller.displayName}
            </Link>
            <h1 className="mt-3 text-balance text-4xl leading-[1.05] sm:text-5xl">{ebook.title}</h1>
            {/* La boutique est déjà nommée juste au-dessus : l'auteur n'est rappelé que s'il est différent. */}
            {ebook.authorName !== ebook.seller.displayName ? <p className="mt-3 text-lg text-muted-foreground">de {ebook.authorName}</p> : null}
            <RatingLink summary={summary} />

            <div className="mt-6">
              <PriceTag {...ebook} size="lg" />
              {ebook.onSale && ebook.saleEndsAt ? (
                <p className="mt-2 text-sm font-medium text-vert">Promotion jusqu&apos;au {saleEnd.format(new Date(ebook.saleEndsAt))}</p>
              ) : null}
            </div>

            {erreur === "paiement" ? (
              <p role="alert" className="mt-6 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
                Le paiement n&apos;a pas pu démarrer. Réessaie dans un instant.
              </p>
            ) : null}

            <BuyForm ebookId={ebook.id} price={price} title={ebook.title} />

            {ebook.sampleFormat ? (
              <a
                href={`/api/extrait?ebook=${ebook.slug}`}
                target="_blank"
                rel="noopener"
                className={cn(buttonVariants({ variant: "outline", size: "lg" }), "mt-6 h-12 w-full rounded-xl bg-papier text-base lg:mt-4 lg:max-w-sm")}
              >
                <BookOpen className="size-5" aria-hidden="true" />
                Lire un extrait gratuit
                <span className="font-normal text-muted-foreground">({SAMPLE_PAGES} pages)</span>
              </a>
            ) : null}

            <ul className="mt-6 space-y-3 text-sm">
              <li className="flex items-center gap-3">
                <FileText className="size-5 text-vert" aria-hidden="true" />
                Format {formatList(ebook.formats)}
                {ebook.pageCount ? ` de ${ebook.pageCount.toLocaleString("fr-FR")} pages` : null}, à lire sur téléphone, liseuse ou
                ordinateur
              </li>
              <li className="flex items-center gap-3">
                <Mail className="size-5 text-vert" aria-hidden="true" />
                Lien de téléchargement par e-mail, juste après le paiement
              </li>
              <li className="flex items-center gap-3">
                <Lock className="size-5 text-vert" aria-hidden="true" />
                Paiement sécurisé par Stripe
              </li>
            </ul>
          </div>
        </div>

        {ebook.learningPoints.length > 0 ? (
          <section aria-labelledby="apprendre-titre" className="apparait mt-10 rounded-[2rem] bg-peche-pale p-6 sm:p-8">
            <h2 id="apprendre-titre" className="text-2xl">
              Ce que tu vas apprendre
            </h2>
            <ul className="mt-5 grid gap-x-10 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
              {ebook.learningPoints.map((point) => (
                <li key={point} className="flex gap-3 leading-snug">
                  <CircleCheck className="mt-0.5 size-5 shrink-0 text-vert" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* Résumé sur toute la largeur utile, avec l'essentiel à côté : plus de colonne étroite ni de vide à droite. */}
        <div className="mt-10 grid gap-8 border-t border-encre/10 pt-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-12">
          {firstParagraph ? (
            <section aria-labelledby="resume-titre" className="apparait">
              <h2 id="resume-titre" className="text-2xl">
                Résumé
              </h2>
              <div className="mt-4 space-y-4 text-[1.05rem] leading-relaxed">
                <p className="font-heading text-xl leading-snug">{firstParagraph}</p>
                {otherParagraphs.map((paragraph, index) => (
                  <p key={index} className="whitespace-pre-line">
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ) : null}
          <EbookFacts ebook={ebook} />
        </div>

        <ReviewsSection ebook={ebook} reviews={reviews} summary={summary} />
      </article>

      <Suspense fallback={null}>
        <MoreFromSeller sellerSlug={ebook.seller.slug} sellerName={ebook.seller.displayName} currentId={ebook.id} />
      </Suspense>
    </>
  );
}

/** L'essentiel en un coup d'œil, à côté du résumé. */
function EbookFacts({ ebook }: { ebook: EbookDetail }) {
  const facts = [
    ebook.category ? { label: "Catégorie", value: <Link href={`/categories/${ebook.category.slug}`} className="font-medium text-vert underline-offset-4 hover:underline">{ebook.category.name}</Link> } : null,
    { label: "Format", value: `${formatList(ebook.formats)}${ebook.pageCount ? `, ${ebook.pageCount.toLocaleString("fr-FR")} pages` : ""}` },
    { label: "Auteur", value: ebook.authorName },
    { label: "Boutique", value: <Link href={`/boutique/${ebook.seller.slug}`} className="font-medium text-vert underline-offset-4 hover:underline">{ebook.seller.displayName}</Link> },
  ].filter((fact) => fact !== null);
  return (
    <aside aria-labelledby="en-bref-titre" className="h-fit rounded-3xl bg-papier p-6 ring-1 ring-encre/10 lg:sticky lg:top-24">
      <h2 id="en-bref-titre" className="text-xl">
        En bref
      </h2>
      <dl className="mt-4 divide-y divide-encre/10 text-sm">
        {facts.map((fact) => (
          <div key={fact.label} className="flex justify-between gap-4 py-2.5">
            <dt className="text-muted-foreground">{fact.label}</dt>
            <dd className="text-right">{fact.value}</dd>
          </div>
        ))}
      </dl>
      {ebook.keywords.length > 0 ? (
        <section aria-labelledby="mots-cles-titre" className="mt-4">
          <h3 id="mots-cles-titre" className="text-sm text-muted-foreground">
            Mots-clés
          </h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {ebook.keywords.map((keyword) => (
              <li key={keyword} className="rounded-full bg-peche-pale px-3 py-1 text-sm">
                {keyword}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </aside>
  );
}

/** Livre en vente (prix du jour, disponibilité, note des lecteurs) et fil d'Ariane, pour les résultats enrichis. */
function EbookStructuredData({ ebook, reviews, summary }: { ebook: EbookDetail; reviews: Review[]; summary: ReviewSummary }) {
  const url = siteUrl(`/ebooks/${ebook.slug}`);
  const shopUrl = siteUrl(`/boutique/${ebook.seller.slug}`);
  return (
    <JsonLd
      data={{
        "@graph": [
          {
            "@type": ["Book", "Product"],
            name: ebook.title,
            author: { "@type": "Person", name: ebook.authorName },
            image: ebook.coverUrl,
            description: excerpt(ebook.description) || undefined,
            bookFormat: "https://schema.org/EBook",
            numberOfPages: ebook.pageCount ?? undefined,
            genre: ebook.category?.name,
            keywords: ebook.keywords.length > 0 ? ebook.keywords.join(", ") : undefined,
            inLanguage: "fr-FR",
            url,
            offers: {
              "@type": "Offer",
              price: (ebook.priceCents / 100).toFixed(2),
              priceCurrency: ebook.currency.toUpperCase(),
              availability: "https://schema.org/InStock",
              url,
              seller: { "@type": "Organization", name: ebook.seller.displayName, url: shopUrl },
            },
            ...(summary.count > 0
              ? {
                  aggregateRating: {
                    "@type": "AggregateRating",
                    ratingValue: summary.average,
                    reviewCount: summary.count,
                    bestRating: 5,
                    worstRating: 1,
                  },
                  review: reviews.slice(0, 5).map((review) => ({
                    "@type": "Review",
                    author: { "@type": "Person", name: review.authorName },
                    datePublished: review.createdAt.slice(0, 10),
                    reviewRating: { "@type": "Rating", ratingValue: review.rating, bestRating: 5, worstRating: 1 },
                    reviewBody: review.body || undefined,
                  })),
                }
              : {}),
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Accueil", item: siteUrl("/") },
              ebook.category
                ? { "@type": "ListItem", position: 2, name: ebook.category.name, item: siteUrl(`/categories/${ebook.category.slug}`) }
                : { "@type": "ListItem", position: 2, name: ebook.seller.displayName, item: shopUrl },
              { "@type": "ListItem", position: 3, name: ebook.title, item: url },
            ],
          },
        ],
      }}
    />
  );
}

async function MoreFromSeller({ sellerSlug, sellerName, currentId }: { sellerSlug: string; sellerName: string; currentId: string }) {
  const shop = await getSellerShop(sellerSlug);
  const others = shop?.ebooks.filter((ebook) => ebook.id !== currentId).slice(0, 4) ?? [];
  if (others.length === 0) return null;
  return (
    <section className="mt-14">
      <h2 className="apparait text-3xl">Aussi chez {sellerName}</h2>
      <div className="mt-6">
        <EbookGrid ebooks={others} priorityCount={0} />
      </div>
    </section>
  );
}

function EbookSkeleton() {
  return (
    <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16" aria-hidden="true">
      <div className="mx-auto aspect-[4/5] w-full max-w-sm animate-pulse rounded-[2rem] bg-muted lg:aspect-auto lg:h-[28rem] lg:max-w-none" />
      <div className="space-y-4">
        <div className="h-12 w-4/5 animate-pulse rounded bg-muted" />
        <div className="h-5 w-1/3 animate-pulse rounded bg-muted" />
        <div className="h-10 w-1/4 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}
