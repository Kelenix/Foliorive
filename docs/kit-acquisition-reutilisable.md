# Kit d'acquisition réutilisable

> Indications pour mettre en place, dans un nouveau projet web, les canaux qui font connaître
> le site et la mesure de ce que rapporte chacun. Rien n'y est propre à un projet : l'IA s'en
> sert pour créer le code et les contenus au moment venu.
>
> Repères à remplacer : `<domaine>` (domaine du site), `<Nom du site>` et `<objet>` (ce
> que l'utilisateur crée avec le produit : un devis, une facture…).

## 1. Principes

1. **Mesurer avant d'agir.** La mesure par canal est le levier n° 1. Elle suit la source
   jusqu'aux comptes et aux achats, pas seulement jusqu'aux visites. Sans elle, impossible de
   savoir où mettre son temps et son argent.
2. **Partir de ce que les gens cherchent.** Une étude de mots-clés (volume par mois et
   difficulté, avec un outil comme Ubersuggest) désigne les recherches faciles à viser d'abord.
   Les recherches très disputées sont hors de portée d'un domaine neuf pendant des mois.
3. **Un message unique et honnête**, qui dit exactement ce qui est gratuit. Les recherches du
   type « sans payer », « sans inscription » trahissent une méfiance envers les offres
   « gratuites » qui font payer au dernier moment.
4. **Le gratuit d'abord, le payant ensuite.** Publicité payante seulement quand la mesure dit
   ce que rapporte un visiteur.
5. **Séparer ce que fait le code et ce que fait le fondateur.** Le site, les contenus et les
   textes se préparent ; les publications partent des comptes du fondateur, qui s'engage
   publiquement. Claude rédige, le fondateur publie.
6. **Suivre les saisons** du public : publier les contenus d'une saison avant qu'elle commence.
7. **Revoir chaque semaine** : visites par canal, conversion à chaque étape, pages indexées
   et positions dans Search Console ; garder ce qui rapporte.
8. **Rien d'inventé** : pas de faux chiffre, pas de faux avis, pas de promesse de résultat.
   Toujours dire qu'on est le créateur. Pas d'achat de votes, pas de spam, un seul lien par
   plateforme.
9. **Un domaine neuf est lent** : compter plusieurs semaines avant que Google lui fasse
   confiance. Les objectifs sont des objectifs, pas des promesses.

## 2. Tableau d'état (à recopier dans le projet)

États : ✅ en place · ⏳ en attente d'une tâche manuelle · 📅 prévu · ➖ non prévu.

| #    | Canal                                              | Famille              | État | Preuve (fichier, décision, tâche) |
| ---- | -------------------------------------------------- | -------------------- | ---- | --------------------------------- |
| 4.1  | Mesure par canal et liens `utm_source`             | Mesure               |      |                                   |
| 4.2  | Google Search Console                              | Moteurs de recherche |      |                                   |
| 4.3  | Bing Webmaster Tools                               | Moteurs de recherche |      |                                   |
| 4.4  | Plan du site (`sitemap.xml`)                       | Moteurs de recherche |      |                                   |
| 4.5  | `robots.txt` et pages en `noindex`                 | Moteurs de recherche |      |                                   |
| 4.6  | `hreflang`, adresses canoniques et traduites       | Moteurs de recherche |      |                                   |
| 4.7  | Données structurées et nom du site                 | Moteurs de recherche |      |                                   |
| 4.8  | Aperçu de partage (Open Graph)                     | Moteurs et réseaux   |      |                                   |
| 4.9  | Performance et accessibilité                       | Moteurs de recherche |      |                                   |
| 4.10 | Articles de conseils                               | Contenus             |      |                                   |
| 4.11 | Page vitrine (galerie, catalogue)                  | Contenus             |      |                                   |
| 4.12 | Outil gratuit sans compte                          | Outil gratuit        |      |                                   |
| 4.13 | Liens de contenu dans l'en-tête et le pied de page | Maillage interne     |      |                                   |
| 4.14 | Assistants IA (`llms.txt`, FAQ, page « À propos ») | Assistants IA        |      |                                   |
| 4.15 | Mention de la marque sur ce qui est gratuit        | Boucle produit       |      |                                   |
| 4.16 | Connexion avec Google                              | Conversion           |      |                                   |
| 4.17 | Annuaires et avis                                  | Présence externe     |      |                                   |
| 4.18 | Product Hunt                                       | Présence externe     |      |                                   |
| 4.19 | E-mails                                            | E-mails              |      |                                   |
| 4.20 | Publicité payante                                  | Payant               |      |                                   |
| 4.21 | Publicités sur le site (revenu, pas acquisition)   | Revenu               |      |                                   |

## 3. Ordre de mise en place

**Avant la mise en ligne (dans le code)**

- [ ] Mesure par canal : comptage des arrivées, cookie de première arrivée, compteurs par étape,
      tableau d'administration, page Cookies (4.1).
- [ ] Plan du site, `robots.txt`, `noindex` des pages privées (4.4, 4.5).
- [ ] Adresses canoniques, `hreflang` à une seule source, adresses traduites (4.6).
- [ ] Données structurées, un seul nom de site, domaine écrit dans le pied de page (4.7).
- [ ] Image de partage par langue (4.8) ; Lighthouse sur mobile (4.9).
- [ ] `llms.txt` (4.14).
- [ ] Mention de la marque sur ce qui est gratuit (4.15) ; connexion Google (4.16).
- [ ] Domaine d'envoi d'e-mails vérifié (4.19).

**Le jour de la mise en ligne (comptes)**

- [ ] Search Console : propriété « Domaine », enregistrement TXT, plan du site, demande
      d'indexation (4.2).
- [ ] Bing Webmaster Tools : import depuis Search Console, plan du site (4.3).

**Semaines 1 à 4**

- [ ] Étude de mots-clés, puis premier lot d'articles, page vitrine et outil gratuit
      (4.10 à 4.13).
- [ ] Lancement : textes de présentation, liens `utm_source`, annuaires, Product Hunt (4.17,
      4.18).

**Ensuite, chaque semaine**

- [ ] Revue du lundi : visites et conversion par canal, Search Console ; décider ce qu'on
      garde, arrête ou traduit.
- [ ] 2 articles ; traduction de ceux qui marchent dans Search Console.
- [ ] Publicité payante seulement quand la valeur d'un visiteur est connue (4.20).

## 4. Fiches par canal

Chaque fiche : ce que c'est, comment le mettre en place, les pièges, comment le mesurer, et
quand le considérer comme fait.

### A. Mesure

#### 4.1 Mesure par canal et liens `utm_source`

- **Ce que c'est** : un comptage maison, sans outil tiers ni cookie publicitaire, de l'origine
  des visiteurs et de ce que chaque origine rapporte (comptes, `<objet>` créés, essais, achats,
  revenus).
- **Classement d'une arrivée** :
  - paramètre `utm_source` dans l'adresse : canal « campagne », source = sa valeur ;
  - sinon, d'après le site d'origine (en-tête `Referer`) : moteur de recherche, réseau social
    ou site référent (nom de domaine) ;
  - sans origine : accès direct ;
  - navigation interne, robots et préchargements : non comptés.
- **Mettre en place** :
  1. Dans le middleware (`proxy.ts` avec Next.js 16, `middleware.ts` avant), compter chaque
     arrivée sur une page (requête `GET`, `sec-fetch-dest: document`,
     `sec-fetch-mode: navigate`, hors préchargement et robots) dans une table de compteurs par
     jour, canal, source et pays. Ne garder ni adresse IP ni lien avec un compte. Compter après
     la réponse (`event.waitUntil`) pour ne pas ralentir la page.
  2. Pays : base « IP to Country Lite » de DB-IP (licence CC BY 4.0, à citer), embarquée dans
     le site : aucun appel extérieur.
  3. Poser un cookie propriétaire de première arrivée (canal et source), valable 30 jours, sauf
     si le navigateur envoie Do Not Track (`dnt: 1`) ou Global Privacy Control (`sec-gpc: 1`).
  4. Aux étapes clés (inscription, premier `<objet>` créé, essai, achat), lire ce cookie et
     incrémenter un compteur par source. **Ne jamais enregistrer la source sur le compte.**
  5. Paiement : garder la source avec l'identifiant de la session de paiement ; le webhook la
     compte (essai si le montant est nul, achat sinon) puis l'efface ; une purge quotidienne
     supprime ce qui reste au-delà de 2 jours.
  6. Tables fermées par RLS aux visiteurs et aux comptes ; écriture et lecture par des fonctions
     `security definer` réservées au rôle serveur.
  7. Page d'administration réservée aux adresses d'une variable `ADMIN_EMAILS` : tuiles
     (visites, nouveaux comptes, taux de conversion, part des inscriptions avec Google) et un
     tableau « Ce que rapporte chaque source » (visites, comptes, `<objet>` créés, essais,
     achats, revenus), période de 7, 30, 90 jours ou 12 mois.
  8. Purge quotidienne : compteurs gardés 25 mois.
  9. Déclarer le cookie dans la page Cookies et la politique de confidentialité, dans chaque
     langue (§6).
- **Pièges** :
  - un échec de comptage ne doit jamais bloquer l'inscription, la création ou le paiement :
    journaliser l'erreur et continuer ;
  - un visiteur sans cookie (refus, Do Not Track) est compté en « direct » pour les
    conversions ;
  - un paiement de plus de 2 jours n'est pas attribué ;
  - un outil d'analyse tiers (Google Analytics, PostHog…) impose des cookies tiers et un
    bandeau de consentement.
- **Mesurer** : c'est l'outil qui mesure tous les autres canaux.
- **Fini quand** : une visite de test avec `?utm_source=test` apparaît dans le tableau, puis son
  inscription et son premier `<objet>` dans la même ligne.

### B. Moteurs de recherche

#### 4.2 Google Search Console

- **Ce que c'est** : l'outil gratuit de Google pour déclarer son site, lui donner le plan du
  site, demander l'indexation et voir sur quelles recherches le site apparaît.
- **Mettre en place** :
  1. Ajouter une propriété de type **« Domaine »** (elle couvre `http`, `https` et les
     sous-domaines), la valider par l'enregistrement TXT `google-site-verification=…` dans la
     zone DNS du domaine.
  2. Menu **Sitemaps** : saisir `sitemap.xml`.
  3. Inspection d'URL : demander l'indexation de l'accueil et des pages clés.
  4. Quelques jours plus tard : vérifier dans **Pages** que ces pages sont indexées.
- **Pièges** : ne jamais supprimer l'enregistrement TXT, il garde la propriété validée.
- **Mesurer** : clics, impressions, taux de clic et position par recherche et par page ; pages
  indexées.
- **Fini quand** : plan du site « Opération effectuée » et accueil indexé.

#### 4.3 Bing Webmaster Tools

- **Ce que c'est** : l'équivalent de Search Console pour Bing.
- **Mettre en place** : importer le site depuis Google Search Console (la validation est
  reprise ; Bing reçoit un accès en lecture seule, révocable dans le compte Google), n'importer
  que le site concerné, puis envoyer le plan du site.
- **Mesurer** : rapports de Bing ; source `bing` dans la mesure par canal.

#### 4.4 Plan du site (`sitemap.xml`)

- **Ce que c'est** : la liste des adresses publiques à explorer, avec leurs versions dans les
  autres langues et leur date de mise à jour.
- **Mettre en place** : `src/app/sitemap.ts`. Adresses absolues construites depuis
  `NEXT_PUBLIC_SITE_URL` ; seulement les pages indexables ; versions linguistiques dans
  `alternates.languages` ; articles tirés de leur catalogue pour n'en oublier aucun ; date de
  mise à jour de chaque article.
- **Pièges** : une page en `noindex` ne va pas dans le plan du site.
- **Fini quand** : un test de bout en bout vérifie que le plan liste les pages publiques.

#### 4.5 `robots.txt` et pages en `noindex`

- **Mettre en place** : `src/app/robots.ts` autorise tout sauf les routes
  techniques (`/api/`, retours de connexion) et donne l'adresse du plan du site. Les pages
  privées (création, compte, connexion, invitation, administration) portent
  `robots: { index: false }` dans leurs métadonnées.
- **Pièges** : ne pas bloquer une page privée dans `robots.txt` : le robot ne pourrait plus lire
  sa consigne `noindex`.

#### 4.6 `hreflang`, adresses canoniques et adresses traduites

- **Mettre en place** :
  - chaque page publique déclare son adresse canonique, ses versions dans les autres langues et
    une version `x-default` (la langue de repli) ;
  - une seule source pour ces versions : les métadonnées des pages et le plan du site ;
  - adresses traduites dans chaque langue (`/en/pricing`, `/fr/tarifs`) ;
  - langue toujours présente dans l'adresse (`localePrefix: "always"` avec next-intl).
- **Pièges** :
  - désactiver tout en-tête `Link` automatique (`alternateLinks: false` avec next-intl) : déduit
    de l'hôte de la requête, il contredit l'adresse canonique sur un domaine de prévisualisation ;
  - un contenu qui n'existe que dans une langue a une adresse canonique, sans `hreflang`.

#### 4.7 Données structurées et nom du site

- **Mettre en place** :
  - accueil : `Organization` (éditeur, logo), `WebSite`, `WebApplication` avec son offre
    gratuite (`Offer` à 0) ;
  - tarifs : les offres réelles, tirées du catalogue des prix du code (jamais recopiées à la
    main) ;
  - articles : `Article`, `FAQPage` et `BreadcrumbList` ;
  - échapper `<` dans le JSON-LD injecté dans la page.
- **Un seul nom de site par domaine** : Google n'en retient qu'un. Mettre le même nom dans toutes
  les langues (celui du marché prioritaire), les autres noms et le domaine en `alternateName`,
  et l'adresse à la racine du domaine (`https://<domaine>/`).
- **Écrire le domaine en toutes lettres** dans le pied de page de toutes les pages : sans lui,
  une recherche du domaine, ou d'une faute de frappe proche, ne trouve aucun mot sur le site.
- **Mesurer** : outil de test des résultats enrichis de Google ; rapports de Search Console.

#### 4.8 Aperçu de partage (Open Graph)

- **Mettre en place** : titre, description, type (`website` ou `article`), langue
  (`fr_FR`…), image 1 200 × 630 par langue générée à la compilation
  (`src/app/[locale]/opengraph-image.tsx` avec `ImageResponse`), carte large pour X
  (`summary_large_image`).
- **Pièges** : un bloc `openGraph` déclaré dans une page remplace celui de la mise en page ;
  y redéclarer l'image.
- **Fini quand** : un lien collé dans une messagerie ou sur un réseau social affiche l'image et le titre.

#### 4.9 Performance et accessibilité

- **Mettre en place** : mesurer avec Lighthouse sur mobile, **sur le domaine de production**
  (HTTP/2, compression), médiane de 3 passages ; viser au moins 90 en performance, 100 en
  accessibilité et SEO, un LCP sous 2,5 s.
- Un test de bout en bout d'audit à plusieurs largeurs (1 440, 1 024, 768, 375 px) évite les
  régressions : aucun défilement horizontal, champs d'au moins 16 px et zones tactiles d'au
  moins 44 px sur mobile, axe sans violation, aucune ressource refusée par la CSP.

### C. Contenus et outil gratuit

#### 4.10 Articles de conseils

- **Ce que c'est** : des pages qui répondent à des recherches précises et faciles (longue
  traîne), chacune utile et unique.
- **Contenu d'un article** : deux ou trois exemples complets et réalistes, la structure à
  suivre, les erreurs à éviter, une FAQ, un bouton vers le produit, des données structurées, des
  liens vers les articles voisins.
- **Mettre en place** :
  1. Étude de mots-clés : retenir les recherches de difficulté basse, puis moyenne.
  2. Catalogue typé des articles : adresse, titre de 60 caractères au plus, description de 160
     caractères au plus, titre de page, sections, FAQ, articles liés, date de mise à jour.
  3. Une page par article générée à la compilation, un sommaire de rubrique ; ajout automatique
     au plan du site et à `llms.txt` depuis le catalogue.
  4. Un test unitaire qui contrôle les longueurs et les liens internes.
  5. Vérifier les faits sur les sites officiels et le noter.
  6. Rythme : un premier lot de 20 environ, en commençant par la saison, puis 2 articles par
     semaine ; traduire ceux qui marchent dans Search Console.
  7. Une langue sans article n'a pas de rubrique (ni lien, ni page vide).
- **Pièges** :
  - Google pénalise les pages produites en masse sans valeur : qualité avant quantité ;
  - respecter les règles des organismes cités (si une plateforme interdit l'IA pour un
    document, l'article n'y pousse pas l'IA).
- **Mesurer** : pages indexées et positions dans Search Console ; arrivées par recherche dans la
  mesure par canal. Objectif réaliste à 12 semaines : le premier lot indexé et quelques
  recherches faciles en première page.

#### 4.11 Page vitrine (galerie, catalogue)

- **Ce que c'est** : une page qui vise une recherche à fort volume sur ce que le produit propose
  (modèles, exemples, catalogue), avec un lien direct vers la création.
- **Mettre en place** : miniatures générées depuis le vrai rendu du produit (script, pas de
  capture à la main), adresses traduites, présence dans le plan du site, section reprise sur
  l'accueil.

#### 4.12 Outil gratuit sans compte

- **Ce que c'est** : un outil qui règle un petit problème du public, sans inscription. Il attire
  des recherches, des liens et des partages, et se termine par un bouton vers le produit.
- **Mettre en place** :
  - sans IA si possible : il ne coûte rien à chaque usage ;
  - fichier lu en mémoire, jamais gardé, signature vérifiée, taille limitée ;
  - plafond d'usages par heure et par adresse IP hachée avec un sel secret (`IP_HASH_SALT`) ;
    si la base ne répond pas, l'outil reste utilisable ;
  - disponible dans toutes les langues, adresse traduite, dans le plan du site.
- **Mesurer** : requêtes dans Search Console ; arrivées par les liens qui pointent vers lui.

#### 4.13 Liens de contenu dans l'en-tête et le pied de page

- **Mettre en place** : relier la rubrique d'articles, la vitrine et l'outil gratuit depuis
  toutes les pages. Dans l'en-tête seulement si la place le permet, mesurée par une requête de
  conteneur (CSS, sans script) : rien ne déborde, quelle que soit la langue ou le compte.
  Toujours dans le pied de page.
- **Pièges** : un seuil d'écran fixe déborde dans les langues longues (allemand) et une fois
  connecté ; tester la barre connectée à 1 024 px.

#### 4.14 Assistants IA (`llms.txt`, FAQ, page « À propos »)

- **Ce que c'est** : les assistants (ChatGPT, Perplexity, Gemini) répondent de plus en plus à
  « quel site pour… ». Pour être cité :
  - un fichier `/llms.txt` (format https://llmstxt.org) qui présente honnêtement le site (ce
    qui est gratuit, ce qui est payant), ses pages principales et ses articles, généré depuis
    les catalogues ;
  - une FAQ en données structurées ;
  - une page « À propos » : qui, pourquoi, comment l'IA est encadrée ;
  - une présence dans les annuaires et les comparatifs (4.17).
- **Mesurer** : les visites venues d'un assistant apparaissent comme « site référent », sous le
  nom de domaine de l'assistant ; demander régulièrement aux assistants « quel site pour… ».

### D. Boucles dans le produit

#### 4.15 Mention de la marque sur ce qui est gratuit

- **Ce que c'est** : chaque `<objet>` gratuit porte une petite mention « Créé avec `<Nom du
  site>` » : chaque `<objet>` envoyé montre le site à d'autres. La mention disparaît sur ce qui
  est payant.
- **Mettre en place** : mention discrète en bas de chaque page du document, dans la langue du
  document ; mettre aussi le domaine, pour qu'on puisse retrouver le site sans chercher.
- **Mesurer** : pas de mesure directe ; elle se voit dans les accès directs et les recherches du
  nom de la marque dans Search Console.

#### 4.16 Connexion avec Google

- **Ce que c'est** : un bouton « Continuer avec Google » qui retire une étape à l'inscription.
- **Mettre en place** :
  1. Projet Google Cloud ; écran de consentement **Externe** ; portées `openid`, `email` et
     `profile` seulement.
  2. Client OAuth « Application Web » : origines (`http://localhost:3000`, puis
     `https://<domaine>`) et adresses de retour du service d'authentification (Supabase local,
     puis celui de production).
  3. Branding : accueil, politique de confidentialité, conditions, domaine autorisé.
  4. Publier l'application en production. Sans logo ni portée sensible, Google ne demande pas
     d'examen.
  5. Bouton derrière une variable (`GOOGLE_AUTH_ENABLED`) pour pouvoir le couper.
- **Pièges** : derrière un proxy, construire les redirections de retour en chemin relatif, pas
  depuis `request.url` (qui peut valoir l'adresse interne du conteneur).
- **Mesurer** : part des inscriptions avec Google face aux inscriptions par e-mail.

### E. Présence à l'extérieur

Tout le matériel se prépare à l'avance (textes, visuels, liens) ; les publications partent des
comptes du fondateur.

#### 4.17 Annuaires et avis

- **Mettre en place** : inscrire le site dans des annuaires de lancement, d'outils IA, de
  logiciels et de startups du pays visé, avec des textes de présentation préparés dans
  chaque langue et un lien tagué par annuaire. Ouvrir un profil Trustpilot, puis demander un avis aux premiers
  utilisateurs réels et contents.
- **Pièges** : prix et conditions changent, les revérifier avant chaque inscription ; refuser
  les services « 100 annuaires en un clic » (fermes de liens) ; jamais de faux avis.
- **Mesurer** : une ligne par `utm_source` ; si l'annuaire refuse les paramètres, la visite
  apparaît sous son nom de domaine.

#### 4.18 Product Hunt

- **Ce que c'est** : un lancement d'un jour sur un site anglophone et tech. Attendre des retours,
  une fiche durable et un lien, plus qu'une vague d'utilisateurs.
- **Mettre en place** : un mardi, un mercredi ou un jeudi ; fiche, premier commentaire du
  fondateur et visuels préparés à l'avance ; prévenir son réseau la veille en demandant un
  avis, jamais un vote ; répondre à chaque commentaire le jour J.
- **Mesurer** : visites, comptes et achats de `utm_source=producthunt`, pas le classement.

### F. E-mails

#### 4.19 E-mails

- **Mettre en place** :
  - vérifier le domaine d'envoi dès le départ (enregistrements DKIM et DMARC fournis par le
    service d'envoi, par exemple Resend en région Union européenne) : sans cela, les codes de
    connexion finissent en indésirables et l'inscription échoue ;
  - clé d'envoi limitée au domaine, adresse `no-reply@<domaine>` ;
  - plafond d'e-mails de connexion par heure (`AUTH_EMAILS_PER_HOUR`).
- **Pièges** : une offre gratuite (100 e-mails par jour chez Resend fin 2026, partagés entre
  tous les domaines du compte) bloque les connexions un jour d'affluence : passer à l'offre
  payante avant un lancement.
- **Lettre d'information** : seulement avec un consentement explicite et un lien de
  désinscription dans chaque envoi.

### G. Payant et revenus

#### 4.20 Publicité payante

- **Mettre en place** : seulement quand la mesure dit ce que rapporte un visiteur. Premier test
  sur des recherches peu chères (comparer le coût par clic dans l'étude de mots-clés) qui mènent
  à des pages d'exemples, ou une vidéo de démonstration sur un réseau ; un `utm_source` par
  campagne ; un budget plafonné et une date de bilan.
- **Mesurer** : coût par compte et par achat, comparé au revenu par source.

#### 4.21 Publicités sur le site (revenu, pas acquisition)

- **Ce que c'est** : elles rapportent de l'argent par visiteur, elles n'en amènent pas. À
  décider avec l'acquisition, parce qu'elles touchent le même trafic et que leur retrait peut se
  vendre.
- **Mettre en place** :
  1. **Un seul compte AdSense par personne**, qui accepte les sites (un compte créé pour YouTube
     n'a pas de rubrique « Sites ») ; Google Ad Manager n'a pas d'inscription en libre-service.
  2. Ajouter le site, servir `/ads.txt` (`google.com, pub-…, DIRECT, f08c47fec0942fa0`) dès
     l'identifiant d'éditeur connu, valider par « Extrait ads.txt », demander l'examen.
  3. Blocs manuels (bannière, annonce intégrée au contenu) ; **annonces automatiques
     désactivées**, sinon elles vont sur la création et le paiement.
  4. Message de consentement de Google (« Confidentialité et messages », certifié) : « Refuser »
     au même niveau qu'« Accepter », toutes les langues du site, lien vers la page Cookies ;
     chargé avant le script publicitaire.
  5. Mode piloté par une variable (`off`, `simulation` pour les tests sans script externe,
     `adsense`) ; audience décidée par le serveur (rien pour les abonnés) ; hauteur réservée
     pour éviter les décalages ; CSP ouverte seulement dans les modes publicitaires.

## 5. Convention des liens `utm_source`

- Seul `utm_source` est lu : inutile d'ajouter `utm_medium` ou `utm_campaign`.
- Valeurs en minuscules, avec des tirets simples entre les mots.
- Un même lien pour une même plateforme, partout, pour que les chiffres restent comparables. Seule
  la page peut changer selon le sujet du message.
- Si une plateforme refuse les paramètres, mettre l'adresse sans paramètre : la visite est
  comptée sous le nom de domaine d'origine.

| Où                                   | Valeur                     |
| ------------------------------------ | -------------------------- |
| Product Hunt                         | `producthunt`              |
| Chaque annuaire                      | son nom (`saashub`, `uneed`, `betalist`…) |
| Trustpilot                           | `trustpilot`               |
| Campagne payante                     | `<reseau>-<campagne>`      |

## 6. Cadre légal et honnêteté

- **Mesure d'audience sans consentement (France, CNIL)** : possible seulement si le traceur sert
  uniquement à des statistiques anonymes, sans recoupement avec d'autres données (donc jamais la
  source sur le compte), avec une durée de vie du cookie de 13 mois au plus et des données
  gardées 25 mois au plus. Le déclarer dans la page Cookies et la politique de confidentialité.
  Respecter Do Not Track et Global Privacy Control.
- **Publicités** : consentement certifié, refus aussi simple que l'acceptation.
- **Public mineur** : faire vérifier les conditions d'âge de création de compte par un juriste ;
  en attendant, mettre en avant ce qui se lit sans compte et s'adresser aussi aux parents.
- **Honnêteté** : rien d'inventé, aucune promesse de résultat, toujours dire qu'on est le
  créateur, aucun faux avis, aucune contrepartie contre un vote ou un avis.
