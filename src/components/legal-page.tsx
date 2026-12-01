import type { ReactNode } from "react";
import { Suspense } from "react";
import { PageShell } from "@/components/page-shell";
import { getStoreOperator, type StoreOperator } from "@/lib/catalog";

export type Operator = StoreOperator & { name: string };

/**
 * Gabarit des pages légales : le texte est fixe, les informations de l'exploitant viennent du
 * profil vendeur (Espace vendeur, Profil, Informations légales).
 */
export function LegalPage({
  title,
  children,
}: {
  title: string;
  children: (operator: Operator) => ReactNode;
}) {
  return (
    <PageShell className="max-w-3xl">
      <h1 className="text-3xl sm:text-4xl">{title}</h1>
      <Suspense fallback={<div className="mt-8 h-64 animate-pulse rounded-2xl bg-muted" />}>
        <LegalContent>{children}</LegalContent>
      </Suspense>
    </PageShell>
  );
}

async function LegalContent({ children }: { children: (operator: Operator) => ReactNode }) {
  const operator = await getStoreOperator();
  const data: Operator = {
    displayName: operator?.displayName ?? "Foliorive",
    legalName: operator?.legalName ?? "",
    legalAddress: operator?.legalAddress ?? "",
    legalSiret: operator?.legalSiret ?? "",
    contactEmail: operator?.contactEmail ?? "",
    vatNotice: operator?.vatNotice ?? "",
    name: operator?.legalName || operator?.displayName || "Foliorive",
  };
  return (
    <div className="mt-8 space-y-8 leading-relaxed [&_h2]:mb-2 [&_h2]:text-xl [&_p+p]:mt-2 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
      {children(data)}
    </div>
  );
}

export function Contact({ operator }: { operator: Operator }) {
  return operator.contactEmail ? (
    <a href={`mailto:${operator.contactEmail}`} className="underline underline-offset-4">
      {operator.contactEmail}
    </a>
  ) : (
    <span>l&apos;adresse indiquée dans les mentions légales</span>
  );
}
