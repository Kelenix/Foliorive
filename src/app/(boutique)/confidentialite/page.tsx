import type { Metadata } from "next";
import { Contact, LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Politique de confidentialité", alternates: { canonical: "/confidentialite" } };

export default function PrivacyPage() {
  return (
    <LegalPage title="Politique de confidentialité">
      {(operator) => (
        <>
          <section>
            <h2>Responsable du traitement</h2>
            <p>
              {operator.name}, joignable à <Contact operator={operator} />.
            </p>
          </section>
          <section>
            <h2>Données utilisées</h2>
            <ul>
              <li>Ton adresse e-mail, saisie au paiement, pour t&apos;envoyer ton ebook.</li>
              <li>Le détail de tes commandes (ebook, montant, date, statut).</li>
              <li>Si tu te connectes avec Google : ton adresse e-mail Google et un identifiant de compte.</li>
              <li>
                Si tu donnes un avis : le prénom ou pseudo que tu choisis, ta note et ton texte, affichés
                publiquement sur la fiche de l&apos;ebook. Ton adresse e-mail n&apos;y apparaît jamais.
              </li>
            </ul>
            <p>Tes données bancaires sont traitées par Stripe et ne nous parviennent jamais.</p>
          </section>
          <section>
            <h2>Pourquoi</h2>
            <p>
              Exécuter ta commande, te livrer l&apos;ebook, te permettre de retrouver tes achats et
              respecter nos obligations comptables. Ces traitements reposent sur le contrat de vente et sur
              nos obligations légales.
            </p>
          </section>
          <section>
            <h2>Durée de conservation</h2>
            <p>
              Les commandes sont conservées 10 ans, durée imposée pour les pièces comptables. Ton compte est
              conservé tant que tu ne demandes pas sa suppression. Un avis reste publié jusqu&apos;à ce que tu le
              supprimes depuis la fiche de l&apos;ebook, ou que ton compte soit supprimé.
            </p>
          </section>
          <section>
            <h2>Prestataires</h2>
            <p>
              Hostinger (hébergement du site, de la base de données et des fichiers), Stripe (paiement),
              Resend (envoi des e-mails) et Google (connexion). L&apos;assistant d&apos;écriture du vendeur (Anthropic)
              ne reçoit que des textes sur les livres, jamais tes données. Certains sont établis hors de l&apos;Union
              européenne : les transferts sont encadrés par les garanties prévues par le RGPD.
            </p>
          </section>
          <section>
            <h2>Cookies</h2>
            <p>
              Foliorive utilise uniquement des cookies nécessaires au service : ta session de connexion et
              l&apos;accès à ta page de confirmation de commande. Aucun cookie de publicité.
            </p>
            <p>
              Pour savoir d&apos;où viennent les lecteurs, Foliorive compte les visites par jour, par origine
              (TikTok, Instagram, Google, accès direct…) et par pays, sans cookie, sans adresse IP et sans
              identifiant. Le pays est estimé d&apos;après le fuseau horaire réglé sur ton appareil. Ces totaux sont
              effacés au bout de 25 mois. L&apos;origine de ta visite est gardée dans ton navigateur le temps de
              l&apos;onglet, puis jointe à ta commande si tu achètes. Si ton navigateur demande à ne pas être pisté
              (« Do Not Track » ou « Global Privacy Control »), ta visite n&apos;est pas comptée.
            </p>
          </section>
          <section>
            <h2>Tes droits</h2>
            <p>
              Tu peux demander l&apos;accès à tes données, leur rectification, leur suppression ou leur
              portabilité, et t&apos;opposer à un traitement en écrivant à <Contact operator={operator} />. Tu
              peux aussi adresser une réclamation à la CNIL (cnil.fr).
            </p>
          </section>
        </>
      )}
    </LegalPage>
  );
}
