Développe Foliorive, une boutique d’ebooks en français. Je suis le seul vendeur au lancement. Je veux pouvoir publier mes livres, partager leurs liens sur TikTok et Instagram, encaisser des paiements et livrer automatiquement les fichiers. Les lecteurs peuvent acheter en invité ou se connecter avec Google pour retrouver leurs achats.

Examine d’abord le dépôt et ses instructions. Réutilise la base existante si elle convient. Si le dépôt est vide, utilise Next.js avec TypeScript, Supabase pour la base de données, l’authentification et le stockage, Stripe Checkout pour le paiement et Resend pour les e-mails. Utilise EUR comme devise initiale configurable. Implémente la boutique et exécute les vérifications disponibles.

## Identité de Foliorive

- Nom officiel : Foliorive, en un mot.
- Signature : « Des ebooks à découvrir, à lire, à garder. »
- Ton : chaleureux, éditorial et direct. Utilise le tutoiement dans toute l’interface et dans les e-mails.
- Logo : le mot Foliorive en Fraunces SemiBold, accompagné d’une icône simple de page au coin plié. Prévois une version avec l’icône seule pour le favicon.
- Typographie : Fraunces SemiBold pour le logo et les titres, Inter pour les textes, les formulaires et les boutons.
- Palette : ivoire #FFF8F0 pour les fonds, encre #1C2928 pour les textes, vert profond #1F5950 pour les boutons avec du texte blanc, pêche #FFC6A6 pour les accents.
- Centralise les couleurs et les polices dans le thème. Utilise la même identité dans la boutique, l’espace lecteur, l’administration et les e-mails.
- Fais des couvertures le point fort des fiches. Prévois une mise en page aérée, des prix lisibles et un bouton d’achat facile à trouver sur téléphone.

Utilise ces textes dans l’interface :
- Accueil : « Trouve ta prochaine lecture. »
- Bouton d’achat : « Acheter l’ebook »
- Sous le bouton : « Achat sans compte. Lien de téléchargement envoyé par e-mail. »
- Connexion : « Continuer avec Google »
- Espace lecteur : « Ma bibliothèque »
- Confirmation : « Télécharger mon ebook »

## Boutique publique

- Crée une page boutique avec mon nom ou ma marque, ma photo ou mon logo, ma bio et mes ebooks publiés. Cette page doit pouvoir servir de lien dans ma bio.
- Donne à chaque ebook une URL stable et partageable, par exemple /ebooks/mon-ebook. La fiche affiche la couverture, le titre, le nom de l’auteur, la description, le format et le prix.
- Ajoute les métadonnées de partage avec le titre, la description et la couverture.
- Vérifie la lisibilité et le parcours d’achat sur téléphone. Prends en compte les navigateurs intégrés de TikTok et Instagram. Si la connexion Google exige un navigateur externe, affiche une indication claire. Le lecteur doit toujours pouvoir acheter en invité.

## Achat invité et connexion Google

- Le bouton « Acheter l’ebook » ouvre directement Stripe Checkout. Le client renseigne son adresse e-mail et paie sans créer de compte Foliorive.
- Propose « Continuer avec Google » séparément. Un client connecté peut consulter sa bibliothèque et télécharger les ebooks qu’il a achetés.
- Un achat invité apparaît dans la bibliothèque si l’adresse Google vérifiée correspond à l’adresse utilisée au paiement. Vérifie la correspondance côté serveur. Si les adresses diffèrent, le client peut toujours utiliser le lien reçu par e-mail.
- Pour un client déjà connecté, préremplis son adresse e-mail au paiement et associe la commande à son compte côté serveur.

## Paiement et livraison

- Crée la session Stripe côté serveur à partir de l’ebook publié et de son prix en base. Vérifie la signature des webhooks et accorde l’accès seulement après confirmation du paiement.
- Enregistre la commande payée et affiche « Télécharger mon ebook » sur la page de confirmation. Si le paiement est encore en cours, affiche un état d’attente. Protège cette page pour qu’une autre personne ne puisse pas accéder à la commande.
- Envoie automatiquement un e-mail aux couleurs de Foliorive avec le titre du livre et un lien de téléchargement utilisable sans connexion. L’envoi doit fonctionner même si le client ferme la page juste après le paiement.
- Stocke les PDF et EPUB dans un espace privé. Génère des liens de téléchargement temporaires après vérification de l’accès. Dans l’e-mail, utilise un jeton de commande imprévisible qui permet d’obtenir un nouveau lien temporaire.
- Gère les webhooks répétés ou simultanés sans créer de commandes ni d’e-mails en double. Si l’envoi échoue, conserve l’accès au téléchargement et permets un renvoi depuis l’administration.

## Espace vendeur

- Réserve l’administration à mon compte Google. Documente la configuration du premier compte vendeur et vérifie les autorisations côté serveur pour chaque action d’administration. Les autres comptes Google sont des comptes lecteurs.
- Permets de modifier mon profil, de créer un brouillon, de téléverser une couverture et un PDF ou EPUB, puis de saisir le titre, la description et le prix.
- Ajoute les actions publier, modifier, dépublier et copier le lien public. Un ebook dépublié reste accessible aux clients qui l’ont déjà payé.
- Affiche les ventes avec la date, le titre, le montant, l’e-mail du client, le statut du paiement et le statut de la livraison. Permets de renvoyer le lien pour une commande payée.

## Préparer l’arrivée d’autres vendeurs

- Donne à chaque ebook un vendeur propriétaire en base. Enregistre le vendeur sur la commande au moment de la vente et applique les permissions d’administration selon cette propriété.
- Configure un seul vendeur pour cette première version. Garde l’ouverture des inscriptions vendeurs, les commissions et les reversements pour une étape ultérieure.

## Configuration et vérification

- Fournis les migrations, les règles d’accès et un fichier .env.example sans secrets. Explique dans le README comment configurer Supabase, Google OAuth, Stripe et son webhook, Resend, puis démarrer et déployer Foliorive.
- Utilise Stripe en mode test pour la validation. Si des identifiants externes manquent, termine le code et indique précisément les parcours qui restent à vérifier.
- Vérifie au minimum l’achat invité, le téléchargement, la livraison par e-mail, la récupération d’un achat invité après connexion Google, le refus d’accès à une commande ou à l’administration sans autorisation et le traitement d’un webhook reçu deux fois.
- À la fin, indique les commandes de démarrage, les vérifications réellement exécutées et ce qu’il reste à configurer avant d’accepter de vrais paiements.



NB: Evite les flop AI, les tiret partous......