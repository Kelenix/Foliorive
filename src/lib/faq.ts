/**
 * Règles des avis, affichées sous les avis de chaque fiche et dans les questions fréquentes
 * (information obligatoire sur les avis en ligne, article L111-7-2 du Code de la consommation).
 */
export const REVIEWS_RULES =
  "Seuls les lecteurs qui ont acheté l'ebook sur Foliorive peuvent donner un avis, une fois connectés avec l'adresse de leur achat. Aucun avis n'est payé ni récompensé. Un avis paraît tout de suite et les avis sont classés du plus récent au plus ancien. Foliorive ne retire jamais un avis parce qu'il est négatif : seulement s'il contient des propos insultants ou discriminatoires, des données personnelles ou de la publicité, s'il n'a pas de rapport avec l'ebook, ou s'il vient d'une personne liée à l'auteur. Son auteur voit alors la raison sur la fiche et peut le corriger. Chacun peut modifier ou supprimer son avis à tout moment.";

/**
 * Questions fréquentes : une seule source pour la page, ses données structurées et /llms.txt.
 * Les réponses reprennent les CGV ; toute modification des CGV se répercute ici.
 */
export const FAQ: { question: string; answer: string }[] = [
  {
    question: "Faut-il créer un compte pour acheter un ebook ?",
    answer:
      "Non. Tu paies avec ton adresse e-mail et le lien de téléchargement t'est envoyé tout de suite. Un compte, créé avec un code reçu par e-mail ou avec Google, sert seulement à retrouver tous tes achats dans « Ma bibliothèque ».",
  },
  {
    question: "Comment est-ce que je reçois mon ebook ?",
    answer:
      "Juste après le paiement, un bouton « Télécharger mon ebook » s'affiche et le même lien part par e-mail. Ce lien reste valable : tu peux télécharger ton ebook à nouveau plus tard.",
  },
  {
    question: "Dans quel format sont les ebooks ?",
    answer:
      "En PDF, en EPUB, ou dans les deux selon l'ebook : le format est indiqué sur chaque fiche. Le PDF se lit partout ; l'EPUB s'adapte à la taille de l'écran et convient aux liseuses.",
  },
  {
    question: "Puis-je lire un extrait avant d'acheter ?",
    answer:
      "Oui, quand l'auteur en propose un : le bouton « Lire un extrait gratuit » apparaît alors sous « Acheter l'ebook ». Il est gratuit et sans inscription.",
  },
  {
    question: "Comment fonctionnent les avis des lecteurs ?",
    answer: REVIEWS_RULES,
  },
  {
    question: "Le paiement est-il sécurisé ?",
    answer:
      "Oui. Le paiement passe par Stripe. Foliorive ne reçoit ni ne conserve tes données bancaires.",
  },
  {
    question: "Puis-je me faire rembourser ?",
    answer:
      "Pour un ebook, le droit de rétractation ne s'applique pas une fois la livraison immédiate demandée au paiement. En revanche, un fichier défectueux est remplacé ou la commande remboursée : écris à l'adresse indiquée dans les mentions légales.",
  },
  {
    question: "J'ai perdu le lien de téléchargement, que faire ?",
    answer:
      "Connecte-toi avec l'adresse e-mail utilisée pour l'achat : l'ebook apparaît dans « Ma bibliothèque ». Sinon, écris à l'adresse indiquée dans les mentions légales.",
  },
  {
    question: "Puis-je acheter depuis TikTok ou Instagram ?",
    answer:
      "Oui. L'achat fonctionne directement dans le navigateur de ces applications, sans compte.",
  },
];
