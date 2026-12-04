import { BookOpen, Check, LibraryBig, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageIcon } from "@/components/brand/logo";
import { BookCover } from "@/components/ebook-card";
import { getCurrentUser } from "@/lib/auth";
import { getPublishedEbooks } from "@/lib/catalog";
import { safeRedirectPath } from "@/lib/security";
import { isGoogleAuthEnabled } from "./actions";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Connexion",
  robots: { index: false, follow: false },
};

const BENEFITS = [
  { icon: LibraryBig, title: "Tous tes ebooks au même endroit", text: "Retrouve et télécharge tes achats quand tu veux, sur tous tes appareils." },
  { icon: BookOpen, title: "Tes achats sans compte retrouvés", text: "Les ebooks achetés avec la même adresse e-mail apparaissent dans ta bibliothèque." },
  { icon: ShieldCheck, title: "Tes données protégées", text: "Jamais vendues. Aucune donnée bancaire n'est conservée par Foliorive." },
] as const;

const CHECKS = ["Achat sans compte", "Livraison immédiate par e-mail", "Paiement sécurisé par Stripe", "PDF et EPUB, sur téléphone ou liseuse"];

export default function LoginPage({ searchParams }: PageProps<"/connexion">) {
  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:px-8 lg:grid-cols-2 lg:gap-14 lg:py-16">
      <div className="max-w-lg">
        <h1 className="text-4xl leading-tight sm:text-5xl">Connecte-toi pour retrouver tes ebooks</h1>
        <p className="mt-3 text-muted-foreground">Pas de mot de passe : tu reçois un code à 6 chiffres par e-mail.</p>
        <div className="mt-8">
          <Suspense fallback={<div className="h-52 animate-pulse rounded-2xl bg-muted" />}>
            <LoginArea searchParams={searchParams} />
          </Suspense>
        </div>

        <ul className="mt-10 space-y-5 border-t border-encre/10 pt-8">
          {BENEFITS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-peche-pale text-vert">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-semibold text-encre">{title}</span>
                <span className="text-sm text-muted-foreground">{text}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-xs text-muted-foreground">
          En continuant, tu acceptes les{" "}
          <Link href="/cgv" className="underline underline-offset-2">
            CGV
          </Link>{" "}
          et tu confirmes avoir lu la{" "}
          <Link href="/confidentialite" className="underline underline-offset-2">
            politique de confidentialité
          </Link>
          .
        </p>
      </div>

      <aside className="relative overflow-hidden rounded-[2.5rem] bg-vert px-8 py-12 text-ivoire sm:px-12 lg:self-start">
        <div aria-hidden="true" className="absolute -right-16 -top-20 size-72 rounded-full bg-peche/90" />
        <div className="relative">
          <Suspense fallback={<div className="mx-auto h-56" />}>
            <CoverPair />
          </Suspense>
          <ul className="mt-10 space-y-3">
            {CHECKS.map((check) => (
              <li key={check} className="flex items-center gap-3 font-medium">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-ivoire text-vert">
                  <Check className="size-4" aria-hidden="true" />
                </span>
                {check}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}

async function LoginArea({ searchParams }: Pick<PageProps<"/connexion">, "searchParams">) {
  const { suivant, erreur } = await searchParams;
  const next = safeRedirectPath(typeof suivant === "string" ? suivant : null, "/bibliotheque");
  // Déjà connecté : pas besoin de cette page.
  if (await getCurrentUser()) redirect(next);
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const devMailbox =
    process.env.NODE_ENV !== "production" && /127\.0\.0\.1|localhost/.test(supabaseUrl) ? "http://127.0.0.1:54324" : null;

  return (
    <>
      {erreur === "google" ? (
        <p role="alert" className="mb-4 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          La connexion avec Google n&apos;a pas abouti. Réessaie, ou reçois un code par e-mail.
        </p>
      ) : null}
      {erreur === "lien" ? (
        <p role="alert" className="mb-4 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          Ce lien de connexion a déjà servi ou a expiré. Demande un code par e-mail.
        </p>
      ) : null}
      <LoginForm next={next} devMailbox={devMailbox} googleEnabled={await isGoogleAuthEnabled()} />
    </>
  );
}

async function CoverPair() {
  const covers = (await getPublishedEbooks()).slice(0, 2);
  if (covers.length === 0) {
    return <PageIcon tone="clair" className="mx-auto size-24" />;
  }
  return (
    <div className="relative mx-auto flex h-56 max-w-xs items-end justify-center">
      {covers.map((ebook, index) => (
        <div key={ebook.id} className={index === 0 ? "w-32 -rotate-6" : "-ml-6 w-36 rotate-[5deg]"}>
          <BookCover src={ebook.coverUrl} title={ebook.title} sizes="144px" />
        </div>
      ))}
    </div>
  );
}
