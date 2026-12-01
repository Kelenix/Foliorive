import type { Metadata } from "next";
import { Contact, LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Conditions générales de vente", alternates: { canonical: "/cgv" } };

export default function TermsPage() {
  return (
    <LegalPage title="Conditions générales de vente">
      {(operator) => (
        <>
          <section>
            <h2>1. Objet</h2>
            <p>
              Ces conditions encadrent la vente d&apos;ebooks (fichiers numériques au format PDF ou EPUB)
              sur Foliorive par {operator.name}. Passer commande implique leur acceptation.
            </p>
          </section>
          <section>
            <h2>2. Prix</h2>
            <p>
              Les prix sont indiqués en euros, toutes taxes comprises. Le prix appliqué est celui affiché
              au moment de la commande.
            </p>
            {operator.vatNotice ? <p>{operator.vatNotice}.</p> : null}
          </section>
          <section>
            <h2>3. Commande et paiement</h2>
            <p>
              Tu peux commander sans compte. Le paiement se fait en ligne par l&apos;intermédiaire de
              Stripe. Foliorive ne reçoit ni ne conserve tes données bancaires. La commande est validée
              dès la confirmation du paiement.
            </p>
          </section>
          <section>
            <h2>4. Livraison</h2>
            <p>
              L&apos;ebook est livré immédiatement après la confirmation du paiement : un lien de
              téléchargement s&apos;affiche sur la page de confirmation et t&apos;est envoyé par e-mail. Ce
              lien te permet de télécharger l&apos;ebook à nouveau plus tard.
            </p>
          </section>
          <section>
            <h2>5. Droit de rétractation</h2>
            <p>
              Selon l&apos;article L221-28 13° du Code de la consommation, le droit de rétractation ne
              s&apos;applique pas à un contenu numérique fourni sans support matériel dont l&apos;exécution
              commence, avec ton accord exprès, avant la fin du délai de rétractation, et pour lequel tu
              as renoncé à ce droit.
            </p>
            <p>
              Au moment du paiement, une case à cocher te permet de demander la livraison immédiate de
              l&apos;ebook et de renoncer expressément à ton droit de rétractation. Sans cette case
              cochée, la commande ne peut pas être passée.
            </p>
          </section>
          <section>
            <h2>6. Utilisation des ebooks</h2>
            <p>
              Les ebooks sont destinés à un usage personnel. Leur revente, leur partage ou leur diffusion
              publique sont interdits.
            </p>
          </section>
          <section>
            <h2>7. Problème avec une commande</h2>
            <p>
              Fichier illisible, lien perdu, question sur un achat : écris à <Contact operator={operator} />.
              Un fichier défectueux est remplacé, ou la commande remboursée.
            </p>
          </section>
          <section>
            <h2>8. Litiges et droit applicable</h2>
            <p>
              Ces conditions sont soumises au droit français. En cas de désaccord, contacte-nous d&apos;abord
              pour trouver une solution amiable. Tu peux aussi recourir gratuitement au médiateur de la
              consommation dont dépend le vendeur, ou saisir la juridiction compétente.
            </p>
          </section>
        </>
      )}
    </LegalPage>
  );
}
