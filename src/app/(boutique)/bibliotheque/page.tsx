import { Star } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/(boutique)/connexion/actions";
import { DownloadButtons } from "@/components/download-buttons";
import { PageShell } from "@/components/page-shell";
import { Button, buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getLibrary } from "@/lib/library";

export const metadata: Metadata = {
  title: "Ma bibliothèque",
  robots: { index: false, follow: false },
};

export default function LibraryPage() {
  return (
    <PageShell className="max-w-3xl">
      <h1 className="text-3xl sm:text-4xl">Ma bibliothèque</h1>
      <Suspense fallback={<div className="mt-8 h-40 animate-pulse rounded-2xl bg-muted" />}>
        <Library />
      </Suspense>
    </PageShell>
  );
}

async function Library() {
  const user = await requireUser("/bibliotheque");
  const items = await getLibrary(user.id);

  return (
    <>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <p>Connecté avec {user.email}</p>
        <form action={signOut}>
          <Button type="submit" variant="ghost" size="sm">
            Se déconnecter
          </Button>
        </form>
      </div>

      {items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border px-6 py-10 text-center">
          <p className="font-heading text-xl">Aucun ebook ici pour l&apos;instant.</p>
          <p className="mt-2 text-muted-foreground">
            Un achat fait avec une autre adresse e-mail n&apos;apparaît pas ici : utilise le lien reçu
            par e-mail pour le télécharger.
          </p>
          <Link href="/" className={buttonVariants({ className: "mt-6" })}>
            Voir les ebooks
          </Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {items.map((item) => (
            <li key={item.orderId} className="flex gap-4 rounded-2xl border border-border bg-card p-4 sm:gap-6">
              <div className="relative aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-md bg-muted sm:w-24">
                {item.coverUrl ? (
                  <Image src={item.coverUrl} alt="" fill sizes="96px" className="object-cover" />
                ) : null}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div>
                  <h2 className="text-lg leading-snug sm:text-xl">{item.title}</h2>
                  <p className="text-sm text-muted-foreground">{item.authorName}</p>
                </div>
                <div className="[&_a]:max-w-xs [&>div]:items-start">
                  <DownloadButtons formats={item.formats} query={{ commande: item.orderId }} />
                </div>
                {item.slug ? (
                  <Link href={`/ebooks/${item.slug}#avis`} className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-vert underline underline-offset-4">
                    <Star className="size-4" aria-hidden="true" />
                    Donner mon avis
                  </Link>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
