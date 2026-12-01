import { Suspense } from "react";
import { EbookGrid, EbookGridSkeleton } from "@/components/ebook-card";
import { PageShell } from "@/components/page-shell";
import { brand } from "@/lib/brand";
import { getPublishedEbooks } from "@/lib/catalog";

export default function HomePage() {
  return (
    <PageShell>
      <section className="max-w-2xl pb-10 pt-4 sm:pb-14 sm:pt-10">
        <h1 className="text-4xl leading-[1.1] sm:text-6xl">Trouve ta prochaine lecture.</h1>
        <p className="mt-4 text-lg text-muted-foreground">{brand.tagline}</p>
      </section>
      <Suspense fallback={<EbookGridSkeleton />}>
        <Catalog />
      </Suspense>
    </PageShell>
  );
}

async function Catalog() {
  const ebooks = await getPublishedEbooks();
  if (ebooks.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border px-6 py-12 text-center text-muted-foreground">
        Les premiers ebooks arrivent bientôt. Reviens très vite.
      </p>
    );
  }
  return <EbookGrid ebooks={ebooks} />;
}
