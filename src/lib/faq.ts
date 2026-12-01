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
