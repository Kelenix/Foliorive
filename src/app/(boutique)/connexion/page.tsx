import type { Metadata } from "next";
import { Suspense } from "react";
import { PageShell } from "@/components/page-shell";
import { safeRedirectPath } from "@/lib/security";
import { GoogleSignIn } from "./google-sign-in";

export const metadata: Metadata = {
  title: "Connexion",
  robots: { index: false, follow: false },
};

export default function LoginPage({ searchParams }: PageProps<"/connexion">) {
  return (
    <PageShell className="max-w-md">
      <h1 className="text-3xl sm:text-4xl">Retrouve tes ebooks.</h1>
      <p className="mt-3 text-muted-foreground">
        Connecte-toi avec Google pour ouvrir ta bibliothèque. Les achats faits sans compte avec la
        même adresse e-mail y apparaissent aussi.
      </p>
      <div className="mt-8">
        <Suspense fallback={<div className="h-12 animate-pulse rounded-lg bg-muted" />}>
          <LoginForm searchParams={searchParams} />
        </Suspense>
      </div>
      <p className="mt-8 text-sm text-muted-foreground">
        Pas besoin de compte pour acheter : ton lien de téléchargement arrive toujours par e-mail.
      </p>
    </PageShell>
  );
}

async function LoginForm({ searchParams }: Pick<PageProps<"/connexion">, "searchParams">) {
  const { suivant, erreur } = await searchParams;
  const next = safeRedirectPath(typeof suivant === "string" ? suivant : null, "/bibliotheque");
  return (
    <>
      {erreur === "google" ? (
        <p role="alert" className="mb-4 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
          La connexion avec Google n&apos;a pas abouti. Réessaie.
        </p>
      ) : null}
      {erreur === "lien" ? (
        <p role="alert" className="mb-4 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
          Ce lien de connexion a déjà servi ou a expiré. Demande-en un nouveau.
        </p>
      ) : null}
      <GoogleSignIn next={next} />
    </>
  );
}
