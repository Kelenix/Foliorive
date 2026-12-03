import type { Metadata } from "next";
import { Suspense } from "react";
import { listEbookTexts } from "@/lib/admin";
import { isWriterConfigured } from "@/lib/ai/writer";
import { requireSeller } from "@/lib/auth";
import { AdminSkeleton } from "../_components/admin-skeleton";
import { PageHeader } from "../_components/dashboard";
import { WritingAssistant } from "../_components/writing-assistant";
import { COMPILER_INDEXES } from "next/dist/shared/lib/constants";

export const metadata: Metadata = { title: "Intelligence artificielle" };

export default function AiPage({ searchParams }: PageProps<"/admin/ia">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Ai searchParams={searchParams} />
    </Suspense>
  );
}

async function Ai({ searchParams }: Pick<PageProps<"/admin/ia">, "searchParams">) {
  const { seller } = await requireSeller("/admin/ia");
  const { ebook: requested } = await searchParams;
  const ebooks = await listEbookTexts(seller.id);
  const configured = isWriterConfigured();

  return (
    <>
      <PageHeader
        title="Intelligence artificielle"
        description="L'assistant d'écriture propose la description de tes ebooks et des textes pour TikTok et Instagram, dans le ton de Foliorive. Tu relis et tu choisis."
      />
      {!configured ? (
        <p className="mb-6 rounded-2xl bg-peche-pale p-4 text-sm text-encre">
          L&apos;assistant n&apos;est pas encore activé : ajoute ta clé <code className="font-semibold">ANTHROPIC_API_KEY</code> dans la
          configuration (fichier <code>.env.local</code> sur ton ordinateur, <code>deploy/.env</code> sur le VPS). Chaque demande coûte
          quelques centimes.
        </p>
      ) : null}
      <WritingAssistant
        configured={configured}
        initialEbookId={typeof requested === "string" ? requested : ""}
        ebooks={ebooks}
      />
    </>
  );
}

