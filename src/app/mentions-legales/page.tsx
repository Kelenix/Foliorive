import type { Metadata } from "next";
import { Contact, LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Mentions légales" };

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
              Site hébergé par Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis
              (vercel.com).
            </p>
            <p>Base de données et fichiers hébergés par Supabase Inc. (supabase.com).</p>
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
