import type { Metadata } from "next";
import { Contact, LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Mentions légales", alternates: { canonical: "/mentions-legales" } };

export default function LegalNoticePage() {
  return (
    <LegalPage title="Mentions légales">
      {(operator) => (
        <>
          <section>
            <h2>Éditeur du site</h2>
            <p>
              Foliorive est édité par {operator.name}
              {operator.legalAddress ? `, ${operator.legalAddress}` : ""}.
            </p>
            {operator.legalSiret ? <p>SIRET : {operator.legalSiret}</p> : null}
            <p>
              Contact : <Contact operator={operator} />
            </p>
            <p>Directeur de la publication : {operator.name}.</p>
          </section>
          <section>
            <h2>Hébergement</h2>
            <p>
              Site, base de données et fichiers hébergés par Hostinger International Ltd, 61 Lordou
              Vironos Street, 6023 Larnaca, Chypre (hostinger.fr).
            </p>
          </section>
          <section>
            <h2>Propriété intellectuelle</h2>
            <p>
              Les ebooks, couvertures et textes présentés sur Foliorive sont protégés par le droit
              d&apos;auteur. Toute reproduction ou diffusion sans autorisation est interdite.
            </p>
          </section>
        </>
      )}
    </LegalPage>
  );
}
