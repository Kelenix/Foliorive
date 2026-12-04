import { ArrowRight, ChevronDown, Lock, Mail, ShoppingBag, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { PageIcon } from "@/components/brand/logo";
import { CategoryLinks } from "@/components/category-links";
import { BookCover, EbookGrid, EbookGridSkeleton } from "@/components/ebook-card";
import { JsonLd } from "@/components/json-ld";
import { buttonVariants } from "@/components/ui/button";
import { VisitBeacon } from "@/components/visit-beacon";
import { brand } from "@/lib/brand";
import { type EbookCard, getActiveSellers, getPublishedEbooks } from "@/lib/catalog";
import { siteUrl } from "@/lib/env";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** Un seul nom de site pour Google : Foliorive, avec le domaine comme autre nom. */
function SiteStructuredData() {
  const home = siteUrl("/");
  return (
    <JsonLd
      data={{
        "@graph": [
          { "@type": "Organization", "@id": `${home}#organisation`, name: brand.name, url: home, logo: siteUrl("/brand/foliorive-logo.png") },
          {
            "@type": "WebSite",
            "@id": `${home}#site`,
            name: brand.name,
            alternateName: new URL(home).host,
            url: home,
            inLanguage: "fr-FR",
            publisher: { "@id": `${home}#organisation` },
          },
        ],
      }}
    />
  );
}

export default function HomePage() {
  return (
    <>
      <SiteStructuredData />
      <VisitBeacon page="accueil" />
      <Suspense fallback={<HeroSkeleton />}>
        <Hero />
      </Suspense>
      <Suspense fallback={null}>
        <Promotions />
      </Suspense>
      <section id="catalogue" className="mx-auto max-w-7xl scroll-mt-20 px-4 pt-14 sm:px-6 lg:px-8">
        <h2 className="text-3xl sm:text-4xl">Tous les ebooks</h2>
        <Suspense fallback={null}>
          <CategoryLinks className="mt-6" />
        </Suspense>
        <div className="mt-8">
          <Suspense fallback={<EbookGridSkeleton />}>
            <Catalog />
          </Suspense>
        </div>
      </section>
      <Promises />
      <Suspense fallback={null}>
        <Shops />
      </Suspense>
    </>
  );
}

// Ouverture : le titre de la charte et une pile de vraies couvertures ---------------------------

/** Apparition en douceur, décalée élément par élément (désactivée si l'appareil réduit les animations). */
const ENTREE = "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-4 motion-safe:duration-700 motion-safe:fill-mode-both";

/** Le premier écran entier, sous l'en-tête (4 rem) : titre, appel à l'action et couvertures. */
const PLEIN_ECRAN = "min-h-[calc(100svh-4rem)]";

async function Hero() {
  const ebooks = await getPublishedEbooks();
  return (
    <section className={cn("relative isolate flex flex-col overflow-hidden bg-gradient-to-br from-ivoire via-ivoire to-peche-pale", PLEIN_ECRAN)}>
      <div aria-hidden="true" className="absolute -left-48 top-1/4 -z-10 size-[30rem] rounded-full bg-peche/25 blur-3xl" />
      <div className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:px-8">
        <div>
          {ebooks.length > 0 ? (
            <p className={cn(ENTREE, "inline-flex items-center gap-2 rounded-full bg-papier px-3.5 py-1.5 text-sm font-medium text-vert ring-1 ring-encre/10")}>
              <Sparkles className="size-4" aria-hidden="true" />
              {ebooks.length} {ebooks.length > 1 ? "ebooks à télécharger" : "ebook à télécharger"} tout de suite
            </p>
          ) : null}
          <h1 className={cn(ENTREE, "mt-5 text-balance text-5xl leading-[1.02] delay-100 sm:text-6xl xl:text-7xl")}>Trouve ta prochaine lecture.</h1>
          <p className={cn(ENTREE, "mt-5 max-w-xl text-lg text-muted-foreground delay-200 sm:text-xl")}>{brand.tagline}</p>
          <div className={cn(ENTREE, "mt-8 flex flex-wrap items-center gap-x-6 gap-y-4 delay-300")}>
            <Link href="#catalogue" className={cn(buttonVariants({ size: "lg" }), "h-12 rounded-xl px-6 text-base")}>
              Voir les ebooks
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Lock className="size-4 text-vert" aria-hidden="true" />
              Achat sans compte, paiement sécurisé
            </p>
          </div>
        </div>
        <CoverStack ebooks={ebooks.slice(0, 3)} />
      </div>
      <Link
        href="#catalogue"
        className={cn(ENTREE, "mx-auto mb-5 flex flex-col items-center gap-1 rounded-md px-3 py-1 text-sm font-medium text-muted-foreground delay-700 hover:text-vert")}
      >
        Découvrir le catalogue
        <ChevronDown className="size-5 motion-safe:animate-bounce" aria-hidden="true" />
      </Link>
    </section>
  );
}

const STACK_POSITIONS = [
  "left-[8%] top-[16%] w-[34%] -rotate-[9deg] delay-300",
  "right-[7%] top-[13%] w-[34%] rotate-[8deg] delay-500",
  "left-[30%] top-[9%] w-[40%] delay-150",
];

function CoverStack({ ebooks }: { ebooks: EbookCard[] }) {
  // Ordre d'empilement : les deux couvertures du fond d'abord, la plus récente devant.
  const ordered = ebooks.length === 3 ? [ebooks[1], ebooks[2], ebooks[0]] : ebooks;
  const positions = ebooks.length === 3 ? STACK_POSITIONS : ebooks.length === 2 ? STACK_POSITIONS.slice(0, 2) : STACK_POSITIONS.slice(2);

  return (
    <div className="relative mx-auto aspect-[6/5] w-full max-w-2xl overflow-hidden rounded-[2.5rem] lg:aspect-[8/7] bg-vert shadow-2xl shadow-vert/20">
      {/* Décor : halo de lumière, trame de points, soleil pêche qui dérive lentement. */}
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_28%_18%,rgb(255_248_240/0.18),transparent_55%)]" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(rgb(255_248_240/0.10)_1px,transparent_1px)] bg-[size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_70%)]"
      />
      <div aria-hidden="true" className="absolute -bottom-[38%] -right-[18%] aspect-square w-[85%] rounded-full bg-peche/90 motion-safe:animate-derive" />
      <div aria-hidden="true" className="absolute -left-[12%] -top-[22%] aspect-square w-[45%] rounded-full border-[18px] border-ivoire/10" />
      <div aria-hidden="true" className="absolute inset-x-[18%] bottom-[9%] h-[8%] rounded-[50%] bg-vert-nuit/40 blur-2xl" />
      {ordered.length === 0 ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <PageIcon tone="clair" className="size-28" />
        </div>
      ) : (
        ordered.map((ebook, index) => (
          <Link
            key={ebook.id}
            href={`/ebooks/${ebook.slug}`}
            aria-label={`${ebook.title}, de ${ebook.authorName}`}
            className={cn(
              "group absolute block motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-8 motion-safe:duration-700 motion-safe:fill-mode-both",
              positions[index],
            )}
          >
            {/* Chaque couverture flotte à son rythme ; elle se soulève au survol. */}
            <div className="motion-safe:animate-flotte" style={{ animationDelay: `${index * -2.3}s` }}>
              <div className="transition-transform duration-300 motion-safe:group-hover:-translate-y-3 motion-safe:group-hover:scale-[1.03]">
                <BookCover src={ebook.coverUrl} title={ebook.title} priority sizes="(min-width: 1024px) 260px, 40vw" />
              </div>
            </div>
          </Link>
        ))
      )}
    </div>
  );
}

function HeroSkeleton() {
  return (
    <div className={cn("mx-auto grid max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:px-8", PLEIN_ECRAN)} aria-hidden="true">
      <div className="space-y-4">
        <div className="h-16 w-4/5 animate-pulse rounded bg-muted" />
        <div className="h-16 w-3/5 animate-pulse rounded bg-muted" />
      </div>
      <div className="aspect-[6/5] animate-pulse rounded-[2.5rem] bg-muted lg:aspect-[8/7]" />
    </div>
  );
}

// Promotions et catalogue ------------------------------------------------------------------------

async function Promotions() {
  const onSale = (await getPublishedEbooks()).filter((ebook) => ebook.onSale);
  if (onSale.length === 0) return null;
  return (
    <section className="mt-14 bg-peche-pale">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h2 className="text-3xl sm:text-4xl">En promotion</h2>
        <p className="mt-2 text-muted-foreground">Prix réduit pour quelques jours. Le prix affiché est celui que tu paies.</p>
        <div className="mt-8">
          <EbookGrid ebooks={onSale.slice(0, 4)} priorityCount={0} />
        </div>
      </div>
    </section>
  );
}

async function Catalog() {
  const ebooks = await getPublishedEbooks();
  if (ebooks.length === 0) {
    return (
      <p className="rounded-3xl border border-dashed border-encre/20 px-6 py-14 text-center text-muted-foreground">
        Les premiers ebooks arrivent bientôt. Reviens très vite.
      </p>
    );
  }
  return <EbookGrid ebooks={ebooks} />;
}

// Engagements et boutiques ----------------------------------------------------------------------

const PROMISES = [
  { icon: ShoppingBag, title: "Achat sans compte", text: "Tu paies en quelques secondes, sans créer de compte." },
  { icon: Mail, title: "Livré par e-mail", text: "Ton lien de téléchargement arrive juste après le paiement, et reste valable." },
  { icon: Lock, title: "Paiement sécurisé", text: "Le paiement passe par Stripe. Tes données bancaires ne nous parviennent jamais." },
] as const;

function Promises() {
  return (
    <section className="mx-auto mt-14 max-w-7xl px-4 sm:px-6 lg:px-8">
      <ul className="grid gap-8 border-y border-encre/10 py-8 sm:grid-cols-3">
        {PROMISES.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex gap-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-peche-pale text-vert">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-lg">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function Shops() {
  const sellers = await getActiveSellers();
  if (sellers.length === 0) return null;
  return (
    <section className="mx-auto mt-14 max-w-7xl px-4 sm:px-6 lg:px-8">
      <h2 className="text-3xl sm:text-4xl">{sellers.length > 1 ? "Les boutiques" : "La boutique"}</h2>
      <ul className={cn("mt-6 grid gap-5", sellers.length > 1 && "md:grid-cols-2")}>
        {sellers.slice(0, 4).map((seller) => (
          <li key={seller.id}>
            <Link href={`/boutique/${seller.slug}`} className="flex items-center gap-5 rounded-3xl bg-papier p-5 ring-1 ring-encre/10 hover:ring-vert sm:p-6">
              <span className="relative size-20 shrink-0 overflow-hidden rounded-full bg-peche">
                {seller.avatarUrl ? (
                  <Image src={seller.avatarUrl} alt="" fill sizes="80px" className="object-cover" />
                ) : (
                  <span className="flex size-full items-center justify-center font-heading text-3xl text-encre">
                    {seller.displayName.charAt(0)}
                  </span>
                )}
              </span>
              <span className="min-w-0">
                <span className="block font-heading text-xl font-semibold">{seller.displayName}</span>
                {seller.bio ? <span className="mt-1 line-clamp-3 text-sm text-muted-foreground">{seller.bio}</span> : null}
                <span className="mt-2 block text-sm font-semibold text-vert">
                  {seller.ebookCount} ebook{seller.ebookCount > 1 ? "s" : ""} dans sa boutique
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
