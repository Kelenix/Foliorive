# User stories Foliorive (phase 1, Product Owner)

Chaque story trace vers une section de `INTAKE.md`. Les critères d'acceptation sont écrits en
« Étant donné / Quand / Alors » et servent de base aux tests. Priorités MoSCoW : Must (MVP),
Should (MVP si la question associée est validée), Won't (version suivante).

## Personas

| Persona | Contexte | Objectif |
|---|---|---|
| Visiteur | Arrive depuis TikTok ou Instagram, sur téléphone, souvent dans le navigateur intégré de l'app | Voir l'ebook, payer vite, recevoir le fichier |
| Lecteur connecté | A un compte Google, achète parfois en invité | Retrouver tous ses achats au même endroit |
| Vendeur | Toi, seul vendeur au lancement | Publier, partager, suivre les ventes, dépanner un client |
| Système | Stripe, Resend, webhooks | Livrer uniquement ce qui est payé, une seule fois |

## Vitrine publique

**US-01 Accueil** (Must, S). En tant que visiteur, je veux voir les ebooks publiés dès l'accueil afin de trouver ma prochaine lecture.
- Étant donné des ebooks publiés et des brouillons, quand j'ouvre `/`, alors je lis « Trouve ta prochaine lecture. » et je vois uniquement les ebooks publiés, couverture en avant, prix lisible.
- Étant donné aucun ebook publié, quand j'ouvre `/`, alors un état vide explicite s'affiche.

**US-02 Page boutique** (Must, S). En tant que vendeur, je veux une page avec mon nom, ma photo, ma bio et mes ebooks publiés afin de la mettre en lien dans ma bio.
- Étant donné mon profil rempli, quand un visiteur ouvre `/boutique/<slug>`, alors il voit mon nom ou ma marque, ma photo ou mon logo, ma bio et mes ebooks publiés.
- Étant donné un slug inconnu, alors une page 404 aux couleurs Foliorive s'affiche.

**US-03 Fiche ebook** (Must, M). En tant que visiteur, je veux une fiche claire à une adresse stable afin de décider d'acheter.
- Étant donné un ebook publié, quand j'ouvre `/ebooks/<slug>`, alors je vois la couverture, le titre, l'auteur, la description, le ou les formats, le prix, le bouton « Acheter l'ebook » et la phrase « Achat sans compte. Lien de téléchargement envoyé par e-mail. »
- Étant donné un écran de 375 px de large, alors le bouton d'achat reste visible sans défiler jusqu'en bas et le texte se lit sans zoom.
- Étant donné un ebook en brouillon ou dépublié, alors la fiche publique répond 404.
- Étant donné un titre modifié après publication, alors l'adresse de la fiche ne change pas.

**US-04 Partage** (Must, S). En tant que vendeur, je veux que mes liens s'affichent avec titre, description et couverture afin d'attirer les clics.
- Quand un réseau social récupère `/ebooks/<slug>`, alors les balises Open Graph et Twitter contiennent le titre, la description et l'adresse absolue de la couverture.

## Achat, paiement et livraison

**US-05 Achat invité** (Must, M). En tant que visiteur, je veux payer sans créer de compte afin d'acheter en quelques secondes.
- Quand je touche « Acheter l'ebook », alors j'arrive directement sur Stripe Checkout, j'y saisis mon e-mail et je paie.
- Le montant et la devise viennent de la base, jamais du navigateur. Un ebook inconnu ou non publié est refusé.
- Le parcours fonctionne dans les navigateurs intégrés de TikTok et d'Instagram.

**US-06 Confirmation par Stripe** (Must, M). En tant que système, je veux ouvrir l'accès seulement après confirmation du paiement afin de ne jamais livrer un achat impayé.
- Étant donné un appel webhook sans signature valide, alors il est refusé et rien ne change.
- Étant donné `checkout.session.completed` avec un paiement réglé, alors la commande passe en « payée » avec l'e-mail du client, la date et les références Stripe.
- Étant donné un moyen de paiement différé, alors l'accès s'ouvre seulement à `checkout.session.async_payment_succeeded`.
- Étant donné le même événement reçu deux fois, ou deux événements traités en même temps, alors il existe une seule commande payée et un seul e-mail envoyé.

**US-07 Page de confirmation** (Must, M). En tant qu'acheteur, je veux voir ma commande confirmée et télécharger tout de suite.
- Étant donné un paiement confirmé, alors la page affiche « Télécharger mon ebook ».
- Étant donné un paiement encore en cours, alors la page affiche un état d'attente qui se met à jour seul.
- Étant donné une autre personne qui ouvre la même adresse sans le cookie de l'acheteur ni le compte propriétaire, alors elle ne voit aucune information sur la commande.

**US-08 Téléchargement sécurisé** (Must, M). En tant qu'acheteur, je veux un téléchargement fiable et privé.
- Les fichiers sont dans un stockage privé, sans adresse publique.
- Après vérification de l'accès, un lien temporaire valable 5 minutes est généré à la demande.
- Sans accès valide, la demande est refusée et aucun lien n'est produit.
- Un ebook dépublié reste téléchargeable par ceux qui l'ont payé.

**US-09 E-mail de livraison** (Must, M). En tant qu'acheteur, je veux recevoir mon lien par e-mail afin de retrouver mon livre plus tard.
- Après confirmation du paiement, un e-mail aux couleurs de Foliorive, au tutoiement, avec le titre et un lien de téléchargement part automatiquement, même si j'ai fermé la page.
- Le lien contient un jeton imprévisible, stocké en base uniquement sous forme d'empreinte. Il ouvre une page de téléchargement sans connexion et chaque clic produit un nouveau lien temporaire.

**US-10 Échec d'envoi** (Must, S). En tant que vendeur, je veux qu'un e-mail raté ne prive pas le client de son livre.
- Étant donné une erreur de Resend, alors la commande reste payée et téléchargeable, et la livraison est notée « échec » avec la raison.

## Espace vendeur

**US-11 Connexion Google** (Must, S). En tant qu'utilisateur, je veux « Continuer avec Google » afin de me connecter sans mot de passe.
- Quand je termine la connexion, alors je reviens sur la page d'où je venais. Je peux me déconnecter.

**US-12 Administration réservée** (Must, M). En tant que vendeur, je veux être le seul à accéder à l'administration.
- Étant donné un visiteur non connecté sur `/admin`, alors il est redirigé vers la connexion.
- Étant donné un compte Google sans profil vendeur, alors l'accès est refusé, y compris pour une action serveur appelée directement.
- Chaque action vérifie côté serveur que l'ebook ou la commande appartient au vendeur connecté, et les règles RLS le garantissent aussi en base.
- La création du premier compte vendeur est documentée et se fait par une commande.

**US-13 Profil vendeur** (Must, S). En tant que vendeur, je veux modifier mon nom ou ma marque, l'adresse de ma boutique, ma bio et ma photo ou mon logo.

**US-14 Créer et modifier un ebook** (Must, L). En tant que vendeur, je veux créer un brouillon puis le compléter.
- Je téléverse une couverture (JPG, PNG ou WebP) et un fichier PDF, EPUB ou les deux, puis je saisis le titre, l'auteur, la description et le prix.
- Les types de fichiers, la taille maximale et le prix minimum (0,50 €) sont vérifiés côté serveur avec un message clair.

**US-15 Publier, dépublier, copier le lien** (Must, M).
- Publier exige un titre, un prix, une couverture et au moins un fichier.
- Dépublier retire l'ebook de la vitrine sans toucher à l'accès des acheteurs.
- « Copier le lien » copie l'adresse publique complète de la fiche.

**US-16 Ventes** (Must, M). En tant que vendeur, je veux voir mes ventes avec la date, le titre, le montant, l'e-mail du client, le statut du paiement et le statut de la livraison, de la plus récente à la plus ancienne, page par page.

**US-17 Renvoi du lien** (Must, S). En tant que vendeur, je veux renvoyer le lien d'une commande payée.
- Le bouton envoie un nouvel e-mail et met à jour le statut de livraison.
- Il est refusé pour une commande non payée ou appartenant à un autre vendeur.

**US-22 Propriété vendeur** (Must, S). En tant que futur opérateur multi-vendeurs, je veux que chaque ebook ait un vendeur propriétaire et que chaque commande enregistre le vendeur au moment de la vente, afin d'appliquer les permissions selon cette propriété.

**US-24 Remboursement** (Should, S, hypothèse H4). Étant donné un paiement remboursé dans Stripe, alors la commande passe en « remboursée », l'accès au fichier est retiré et la vente l'affiche.

## Espace lecteur

**US-18 Ma bibliothèque** (Must, M). En tant que lecteur connecté, je veux voir mes ebooks payés et les télécharger. Sans achat, un état vide m'oriente vers la boutique.

**US-19 Rattachement des achats invités** (Must, M).
- Étant donné un achat invité avec l'e-mail X et une connexion Google dont l'e-mail vérifié est X, alors l'achat apparaît dans « Ma bibliothèque ».
- Étant donné des e-mails différents, alors l'achat n'apparaît pas et le lien reçu par e-mail reste valable.
- La correspondance est vérifiée côté serveur, sans tenir compte des majuscules, et seulement sur un e-mail confirmé.

**US-20 Achat en étant connecté** (Must, S). Étant donné un lecteur connecté, alors son e-mail est prérempli dans Checkout et la commande est associée à son compte côté serveur.

**US-21 Navigateurs intégrés** (Must, S). Étant donné la page de connexion ouverte dans TikTok ou Instagram, alors un message explique comment ouvrir la page dans le navigateur, propose de copier le lien et rappelle que l'achat sans compte fonctionne ici.

## Conformité

**US-23 Rétractation et pages légales** (Should, S, selon Q1 et Q2 du plan). Étant donné l'option A retenue, alors Checkout exige une case de renonciation au droit de rétractation et d'acceptation des CGV, et les pages mentions légales, CGV et confidentialité affichent les informations saisies dans l'admin.

## Administration de la plateforme (demande du 1er décembre)

**US-25 Vue d'ensemble** (Must, M). En tant qu'administrateur, je veux voir revenus, ventes, visites et meilleurs ebooks sur 30 jours, avec les alertes de livraison.

**US-26 Utilisateurs** (Must, M). En tant qu'administrateur, je veux voir tous les comptes, leurs rôles et leurs achats, autoriser un compte à vendre, nommer un administrateur et bloquer un compte. Je ne peux pas retirer mes propres droits.

**US-27 Promotions** (Must, M). En tant que vendeur, je veux fixer un prix promo avec dates facultatives. La fiche affiche l'ancien prix barré et la remise ; le client paie le prix promo.

**US-28 Provenance** (Must, M). En tant que vendeur, je veux savoir d'où viennent mes visites et mes ventes (TikTok, Instagram, Google, direct) et le pays de mes acheteurs, sans cookie.

**US-29 Assistant d'écriture** (Should, M). En tant que vendeur, je veux qu'une IA me propose description, accroches et texte de promotion, que je relis avant de les utiliser.

**US-30 État du système et journal** (Must, S). En tant qu'administrateur, je veux voir si chaque service fonctionne et l'historique des actions importantes.

## Traçabilité INTAKE vers stories

| Section de l'INTAKE | Stories |
|---|---|
| Identité de Foliorive | toutes (thème centralisé, vérifié en revue UI) |
| Boutique publique | US-01, US-02, US-03, US-04, US-21 |
| Achat invité et connexion Google | US-05, US-11, US-18, US-19, US-20, US-21 |
| Paiement et livraison | US-06, US-07, US-08, US-09, US-10 |
| Espace vendeur | US-12, US-13, US-14, US-15, US-16, US-17 |
| Préparer l'arrivée d'autres vendeurs | US-22 |
| Configuration et vérification | transverse, incrément 9 (migrations, RLS, .env.example, README, tests) |
| Demande du 1er décembre (administration, promotions) | US-25 à US-30 |

## Won't (version suivante)

Inscription d'autres vendeurs, commissions et reversements, codes promo, panier de plusieurs
ebooks, ebooks gratuits, lecture en ligne, filigrane ou DRM, statistiques avancées, newsletter.
