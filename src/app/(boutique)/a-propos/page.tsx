import type { Metadata } from "next";
import Link from "next/link";
import { Contact, LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "À propos",
  description: "Ce qu'est Foliorive, qui l'exploite, comment se passent l'achat et la livraison, et comment l'IA est utilisée.",
  alternates: { canonical: "/a-propos" },
};

export default function AboutPage() {
  return (
    <LegalPage title="À propos">
      {(operator) => (
        <>
          <section>
            <h2>Foliorive, c&apos;est quoi ?</h2>
            <p>
              Une boutique d&apos;ebooks où les auteurs vendent directement à leurs lecteurs. Chaque auteur a sa page boutique,
              un lien à mettre dans sa bio TikTok ou Instagram.
            </p>
          </section>
          <section>
            <h2>Qui est derrière ?</h2>
            <p>
              Foliorive est exploité par {operator.name}. Pour toute question : <Contact operator={operator} />. Les
              informations complètes sont dans les{" "}
              <Link href="/mentions-legales" className="underline underline-offset-4">
                mentions légales
              </Link>
              .
            </p>
          </section>
          <section>
            <h2>Comment ça marche ?</h2>
            <ul>
              <li>L&apos;achat se fait sans compte, avec une adresse e-mail.</li>
              <li>Le paiement passe par Stripe : Foliorive ne voit ni ne garde tes données bancaires.</li>
              <li>L&apos;ebook se télécharge tout de suite, et le lien part aussi par e-mail.</li>
              <li>Quand l&apos;auteur en propose un, un extrait gratuit se lit avant d&apos;acheter.</li>
            </ul>
          </section>
          <section>
            <h2>Et l&apos;intelligence artificielle ?</h2>
            <p>
              Les auteurs peuvent demander à un assistant d&apos;écriture (Claude, d&apos;Anthropic) de proposer une
              description ou des textes de promotion pour leurs ebooks. Ils les relisent avant de les publier. Aucune donnée
              des lecteurs n&apos;est envoyée à l&apos;assistant.
            </p>
          </section>
          <section>
            <h2>Tes données</h2>
            <p>
              Pas de publicité, pas de cookie de suivi. La mesure des visites est anonyme. Le détail est dans la{" "}
              <Link href="/confidentialite" className="underline underline-offset-4">
                politique de confidentialité
              </Link>
              .
            </p>
          </section>
        </>
      )}
    </LegalPage>
  );
}
