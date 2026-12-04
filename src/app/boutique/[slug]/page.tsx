import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookCover, EbookGrid, EbookGridSkeleton, PriceTag } from "@/components/ebook-card";
import { ShareButton } from "@/components/share-button";
import { SocialLinks } from "@/components/social-links";
import { buttonVariants } from "@/components/ui/button";
import { VisitBeacon } from "@/components/visit-beacon";
import { getSellerShop, type SellerShop } from "@/lib/catalog";
import { formatList } from "@/lib/format";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/boutique/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const shop = await getSellerShop(slug);
  if (!shop) return { title: "Boutique introuvable", robots: { index: false } };
  const { seller } = shop;
  const description = seller.bio || `Les ebooks de ${seller.displayName} sur Foliorive.`;
  const image = seller.bannerUrl ?? seller.avatarUrl;
  return {
    title: seller.displayName,
    description,
    alternates: { canonical: `/boutique/${seller.slug}` },
    openGraph: {
      title: seller.displayName,
      description,
      images: [image ? { url: image, alt: seller.displayName } : { url: "/brand/foliorive-logo.png", alt: "Foliorive" }],
    },
  };
}

export default function ShopPage({ params }: PageProps<"/boutique/[slug]">) {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-4 sm:px-6 lg:px-8 sm:pt-6">
      <Suspense fallback={<ShopSkeleton />}>
        <Shop params={params} />
      </Suspense>
    </div>
  );
}

/** Premier paragraphe du résumé, coupé proprement pour la carte « À la une ». */
function lead(description: string, max = 240): string {
  const first = description.split(/\n\s*\n/)[0]?.replace(/\s+/g, " ").trim() ?? "";
  if (first.length <= max) return first;
  const cut = first.lastIndexOf(" ", max);
  return `${first.slice(0, cut > 0 ? cut : max).trimEnd()}…`;
}

async function Shop({ params }: Pick<PageProps<"/boutique/[slug]">, "params">) {
  const { slug } = await params;
  const shop = await getSellerShop(slug);
  if (!shop) notFound();
  const { seller, ebooks } = shop;
  const [featured, ...others] = ebooks;

  return (
    <>
      <VisitBeacon page="boutique" sellerId={seller.id} />

      <header>
        <Banner shop={shop} />
        <div className="px-2 sm:px-8">
          <div className="-mt-14 flex flex-wrap items-end justify-between gap-4 sm:-mt-20">
            <div className="relative size-28 shrink-0 overflow-hidden rounded-full bg-vert ring-[6px] ring-ivoire sm:size-40">
              {seller.avatarUrl ? (
                <Image src={seller.avatarUrl} alt={seller.displayName} fill sizes="160px" priority className="object-cover" />
              ) : (
                <span className="flex size-full items-center justify-center font-heading text-5xl text-ivoire">{seller.displayName.charAt(0)}</span>
              )}
            </div>
            <ShareButton title={seller.displayName} path={`/boutique/${seller.slug}`} />
          </div>
          <h1 className="mt-4 text-4xl leading-tight sm:text-5xl">{seller.displayName}</h1>
          <p className="mt-2 font-medium text-vert">
            {ebooks.length} ebook{ebooks.length > 1 ? "s" : ""} à télécharger tout de suite
          </p>
          {seller.bio ? <p className="mt-4 max-w-3xl whitespace-pre-line text-lg leading-relaxed text-encre/80">{seller.bio}</p> : null}
          {seller.links.length > 0 ? (
            <div className="mt-6">
              <SocialLinks links={seller.links} name={seller.displayName} />
            </div>
          ) : null}
        </div>
      </header>

      {featured ? (
        <section aria-labelledby="a-la-une" className="apparait mt-10">
          <h2 id="a-la-une" className="sr-only">
            À la une
          </h2>
          <Link
            href={`/ebooks/${featured.slug}`}
            className="group grid items-center gap-8 rounded-[2rem] bg-peche-pale p-6 transition-shadow duration-300 hover:shadow-[0_24px_50px_-28px_rgba(28,41,40,0.4)] sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] sm:gap-12 sm:p-10"
          >
            <div className="mx-auto w-44 transition-transform duration-300 motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:-rotate-1 sm:w-full">
              <BookCover src={featured.coverUrl} title={featured.title} sizes="240px" priority />
            </div>
            <div>
              <p className="text-sm font-semibold text-vert">{ebooks.length > 1 ? "Le plus récent" : "Son ebook"}</p>
              <p className="mt-2 font-heading text-3xl leading-tight sm:text-4xl">{featured.title}</p>
              {featured.description ? <p className="mt-4 max-w-xl leading-relaxed text-encre/80">{lead(featured.description)}</p> : null}
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
                <PriceTag {...featured} />
                <span className="text-sm text-muted-foreground">{formatList(featured.formats)}</span>
              </div>
              <span className={cn(buttonVariants({ size: "lg" }), "mt-6 rounded-xl")}>
                Découvrir l&apos;ebook
                <ArrowRight className="size-4 transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </div>
          </Link>
        </section>
      ) : (
        <p className="mt-10 text-center text-muted-foreground">Aucun ebook publié pour le moment.</p>
      )}

      {others.length > 0 ? (
        <section aria-labelledby="tous" className="mt-12">
          <h2 id="tous" className="apparait text-3xl">
            Ses autres ebooks
          </h2>
          <div className="mt-6">
            <EbookGrid ebooks={others} priorityCount={0} />
          </div>
        </section>
      ) : null}
    </>
  );
}

/** Image choisie par le vendeur, sinon ses couvertures posées sur un fond vert. */
function Banner({ shop }: { shop: SellerShop }) {
  const { seller, ebooks } = shop;
  return (
    <div className="relative aspect-[2/1] overflow-hidden rounded-[2rem] bg-vert sm:aspect-[3/1] lg:aspect-[4/1]">
      {seller.bannerUrl ? (
        <Image src={seller.bannerUrl} alt="" fill priority sizes="(min-width: 1280px) 1280px, 100vw" className="object-cover" />
      ) : ebooks.length > 0 ? (
        <div aria-hidden="true">
          {/* Les couleurs de la dernière couverture, très floutées, servent de fond. */}
          <Image src={ebooks[0].coverUrl} alt="" fill sizes="400px" className="scale-125 object-cover opacity-70 blur-2xl saturate-150" />
          <div className="absolute inset-0 bg-gradient-to-r from-vert via-vert/70 to-vert/10" />
          <div className="absolute inset-y-[12%] right-[5%] flex items-center">
            {ebooks.slice(0, 3).map((ebook, index) => (
              <div
                key={ebook.id}
                className={cn(
                  "relative aspect-[2/3] h-full shrink-0 drop-shadow-2xl",
                  index > 0 && "-ml-[6%]",
                  index === 0 && "z-30 -rotate-3",
                  index === 1 && "z-20 translate-y-[6%] rotate-3",
                  index === 2 && "z-10 -translate-y-[4%] rotate-[8deg]",
                )}
              >
                <BookCover src={ebook.coverUrl} title={ebook.title} sizes="200px" />
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ShopSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="aspect-[2/1] animate-pulse rounded-[2rem] bg-muted sm:aspect-[3/1] lg:aspect-[4/1]" />
      <div className="mt-10">
        <EbookGridSkeleton />
      </div>
    </div>
  );
}
