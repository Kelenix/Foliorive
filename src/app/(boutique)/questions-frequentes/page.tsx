import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { PageShell } from "@/components/page-shell";
import { FAQ } from "@/lib/faq";

export const metadata: Metadata = {
  title: "Questions fréquentes",
  description: "Achat sans compte, livraison par e-mail, formats PDF et EPUB, extrait gratuit, paiement : les réponses en bref.",
  alternates: { canonical: "/questions-frequentes" },
};

export default function FaqPage() {
  return (
    <PageShell className="max-w-3xl">
      <JsonLd
        data={{
          "@type": "FAQPage",
          mainEntity: FAQ.map(({ question, answer }) => ({
            "@type": "Question",
            name: question,
            acceptedAnswer: { "@type": "Answer", text: answer },
          })),
        }}
      />
      <h1 className="text-3xl sm:text-4xl">Questions fréquentes</h1>
      <div className="mt-8 divide-y divide-encre/10 border-y border-encre/10">
        {FAQ.map(({ question, answer }) => (
          <details key={question} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-heading text-xl leading-snug [&::-webkit-details-marker]:hidden">
              {question}
              <span aria-hidden="true" className="text-2xl text-vert transition-transform group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="mt-3 max-w-prose leading-relaxed text-encre/80">{answer}</p>
          </details>
        ))}
      </div>
      <p className="mt-8 text-sm text-muted-foreground">
        Une autre question ? Écris à l&apos;adresse indiquée dans les{" "}
        <Link href="/mentions-legales" className="underline underline-offset-4">
          mentions légales
        </Link>
        .
      </p>
    </PageShell>
  );
}
