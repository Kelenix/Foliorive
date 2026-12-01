import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EbookGrid, EbookGridSkeleton } from "@/components/ebook-card";
import { VisitBeacon } from "@/components/visit-beacon";
import { getSellerShop } from "@/lib/catalog";

export async function generateMetadata({ params }: PageProps<"/boutique/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const shop = await getSellerShop(slug);
  if (!shop) return { title: "Boutique introuvable", robots: { index: false } };
  const { seller } = shop;
  const description = seller.bio || `Les ebooks de ${seller.displayName} sur Foliorive.`;
  return {
    title: seller.displayName,
    description,
    alternates: { canonical: `/boutique/${seller.slug}` },
    openGraph: {
      title: seller.displayName,
      description,
      images: [
        seller.avatarUrl
          ? { url: seller.avatarUrl, alt: seller.displayName }
          : { url: "/brand/foliorive-logo.png", alt: "Foliorive" },
      ],
    },
  };
}

export default function ShopPage({ params }: PageProps<"/boutique/[slug]">) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
      <Suspense fallback={<EbookGridSkeleton />}>
        <Shop params={params} />
      </Suspense>
    </div>
  );
}

async function Shop({ params }: Pick<PageProps<"/boutique/[slug]">, "params">) {
  const { slug } = await params;
  const shop = await getSellerShop(slug);
  if (!shop) notFound();
  const { seller, ebooks } = shop;

  return (
    <>
      <VisitBeacon page="boutique" sellerId={seller.id} />
      <header className="relative overflow-hidden rounded-[2.5rem] bg-peche-pale px-6 py-12 text-center sm:px-12 sm:py-16">
        <div aria-hidden="true" className="absolute -right-16 -top-20 size-64 rounded-full bg-peche/70" />
        <div aria-hidden="true" className="absolute -bottom-24 -left-10 size-56 rounded-full bg-vert/10" />
        <div className="relative flex flex-col items-center">
          <div className="relative size-32 overflow-hidden rounded-full bg-vert ring-[6px] ring-ivoire sm:size-36">
            {seller.avatarUrl ? (
              <Image src={seller.avatarUrl} alt={seller.displayName} fill sizes="144px" priority className="object-cover" />
            ) : (
              <span className="flex size-full items-center justify-center font-heading text-5xl text-ivoire">
                {seller.displayName.charAt(0)}
              </span>
            )}
          </div>
          <h1 className="mt-6 text-4xl sm:text-5xl">{seller.displayName}</h1>
          {seller.bio ? <p className="mt-4 max-w-xl whitespace-pre-line text-lg leading-relaxed text-encre/80">{seller.bio}</p> : null}
          <p className="mt-6 rounded-full bg-ivoire px-4 py-1.5 text-sm font-semibold text-vert">
            {ebooks.length} ebook{ebooks.length > 1 ? "s" : ""}
          </p>
        </div>
      </header>

      <section className="mt-14">
        {ebooks.length > 0 ? (
          <EbookGrid ebooks={ebooks} />
        ) : (
          <p className="text-center text-muted-foreground">Aucun ebook publié pour le moment.</p>
        )}
      </section>
    </>
  );
}
