import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CategoryLinks } from "@/components/category-links";
import { EbookGrid, EbookGridSkeleton } from "@/components/ebook-card";
import { JsonLd } from "@/components/json-ld";
import { VisitBeacon } from "@/components/visit-beacon";
import { getCategoryShelf } from "@/lib/catalog";
import { siteUrl } from "@/lib/env";

function countLabel(count: number): string {
  return `${count} ebook${count > 1 ? "s" : ""}`;
}

export async function generateMetadata({ params }: PageProps<"/categories/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const shelf = await getCategoryShelf(slug);
  if (!shelf) return { title: "Catégorie introuvable", robots: { index: false } };
  const { category, ebooks } = shelf;
  const title = `${category.name} : ebooks en français`;
  const description = `${category.description} ${countLabel(ebooks.length)} à télécharger en PDF ou EPUB sur Foliorive.`;
  return {
    title,
    description,
    alternates: { canonical: `/categories/${category.slug}` },
    // Une catégorie encore vide n'a rien à montrer dans les résultats de recherche.
    robots: ebooks.length === 0 ? { index: false, follow: true } : undefined,
    openGraph: { title, description },
  };
}

export default function CategoryPage({ params }: PageProps<"/categories/[slug]">) {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <Suspense fallback={<EbookGridSkeleton />}>
        <Shelf params={params} />
      </Suspense>
    </div>
  );
}

async function Shelf({ params }: Pick<PageProps<"/categories/[slug]">, "params">) {
  const { slug } = await params;
  const shelf = await getCategoryShelf(slug);
  if (!shelf) notFound();
  const { category, ebooks } = shelf;
  const url = siteUrl(`/categories/${category.slug}`);

  return (
    <>
      <VisitBeacon page="categorie" />
      <JsonLd
        data={{
          "@graph": [
            {
              "@type": "CollectionPage",
              name: category.name,
              description: category.description,
              url,
              inLanguage: "fr-FR",
              mainEntity: {
                "@type": "ItemList",
                numberOfItems: ebooks.length,
                itemListElement: ebooks.map((ebook, index) => ({
                  "@type": "ListItem",
                  position: index + 1,
                  url: siteUrl(`/ebooks/${ebook.slug}`),
                  name: ebook.title,
                })),
              },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Accueil", item: siteUrl("/") },
                { "@type": "ListItem", position: 2, name: category.name, item: url },
              ],
            },
          ],
        }}
      />
      <Link href="/#catalogue" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-vert">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Tous les ebooks
      </Link>
      <header className="mt-6 max-w-3xl">
        <h1 className="text-4xl leading-[1.05] sm:text-6xl">{category.name}</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          {category.description} {countLabel(ebooks.length)}.
        </p>
      </header>
      <div className="mt-10">
        {ebooks.length > 0 ? (
          <EbookGrid ebooks={ebooks} />
        ) : (
          <p className="rounded-3xl border border-dashed border-encre/20 px-6 py-14 text-center text-muted-foreground">
            Pas encore d&apos;ebook dans cette catégorie. Reviens très vite.
          </p>
        )}
      </div>
      <section className="apparait mt-14">
        <h2 className="text-2xl">Toutes les catégories</h2>
        <Suspense fallback={null}>
          <CategoryLinks current={category.slug} className="mt-6" />
        </Suspense>
      </section>
    </>
  );
}
