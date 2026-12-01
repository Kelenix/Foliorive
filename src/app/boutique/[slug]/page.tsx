import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EbookGrid, EbookGridSkeleton } from "@/components/ebook-card";
import { PageShell } from "@/components/page-shell";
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
      images: [seller.avatarUrl ? { url: seller.avatarUrl, alt: seller.displayName } : { url: "/brand/foliorive-logo.png", alt: "Foliorive" }],
    },
  };
}

export default function ShopPage({ params }: PageProps<"/boutique/[slug]">) {
  return (
    <PageShell>
      <Suspense fallback={<EbookGridSkeleton />}>
        <Shop params={params} />
      </Suspense>
    </PageShell>
  );
}

async function Shop({ params }: Pick<PageProps<"/boutique/[slug]">, "params">) {
  const { slug } = await params;
  const shop = await getSellerShop(slug);
  if (!shop) notFound();
  const { seller, ebooks } = shop;

  return (
    <>
      <header className="flex flex-col items-center pb-12 pt-2 text-center">
        <div className="relative size-28 overflow-hidden rounded-full bg-accent ring-4 ring-card sm:size-32">
          {seller.avatarUrl ? (
            <Image src={seller.avatarUrl} alt={seller.displayName} fill sizes="128px" priority className="object-cover" />
          ) : (
            <span className="flex size-full items-center justify-center font-heading text-4xl text-encre">
              {seller.displayName.charAt(0)}
            </span>
          )}
        </div>
        <h1 className="mt-5 text-3xl sm:text-4xl">{seller.displayName}</h1>
        {seller.bio ? (
          <p className="mt-3 max-w-xl whitespace-pre-line text-lg text-muted-foreground">{seller.bio}</p>
        ) : null}
      </header>

      {ebooks.length > 0 ? (
        <EbookGrid ebooks={ebooks} />
      ) : (
        <p className="text-center text-muted-foreground">Aucun ebook publié pour le moment.</p>
      )}
    </>
  );
}
