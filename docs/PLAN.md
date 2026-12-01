# Plan de réalisation Foliorive

Statut : **validé le 2026-12-01** (Q1 : option A ; Q2 : pas de Stripe Tax, mention TVA facultative ; Docker disponible pour les vérifications locales). Implémenté : voir `PROJECT_STATE.md`.

Documents liés : `docs/product/user-stories.md` (stories et critères d'acceptation),
`docs/risks.md` (registre des risques), `docs/manual-tasks.md` (ce que toi seul peux faire),
`DECISION_LOG.md` (choix techniques), `PROJECT_STATE.md` (avancement).

## 1. Compréhension du besoin

**Objectif.** Foliorive est une boutique d'ebooks en français. Tu es le seul vendeur au
lancement. Tu publies tes livres, tu partages leurs liens sur TikTok et Instagram, le paiement
passe par Stripe Checkout et le fichier est livré automatiquement. Les lecteurs achètent sans
compte, ou se connectent avec Google pour retrouver leurs achats.

**État du dépôt.** Le dossier contient seulement `CLAUDE.md`, `INTAKE.md` et les skills : pas de
code à réutiliser, pas de dépôt Git. Je pars donc sur la stack demandée : Next.js et TypeScript,
Supabase (base, authentification, stockage), Stripe Checkout, Resend.

### Ce qui sera livré

- **Vitrine** : accueil « Trouve ta prochaine lecture. », page boutique à mettre en lien dans ta
  bio, fiche ebook à adresse stable `/ebooks/<slug>`, métadonnées de partage.
- **Achat invité** : « Acheter l'ebook » ouvre Stripe Checkout directement, sans compte.
- **Paiement et livraison** : session créée côté serveur à partir du prix en base, webhook signé,
  page de confirmation protégée avec état d'attente, e-mail Foliorive avec lien de
  téléchargement, fichiers privés, liens temporaires, aucun doublon.
- **Espace lecteur** : « Continuer avec Google », « Ma bibliothèque », rattachement des achats
  invités par e-mail Google vérifié, e-mail prérempli au paiement.
- **Navigateurs de TikTok et Instagram** : achat invité toujours possible, indication claire
  pour ouvrir le navigateur externe avant la connexion Google.
- **Espace vendeur** réservé à ton compte : profil, brouillons, couverture, fichier, prix,
  publier, modifier, dépublier, copier le lien, ventes et renvoi du lien.
- **Préparation multi-vendeurs** : vendeur propriétaire sur chaque ebook et chaque commande,
  permissions selon cette propriété.
- **Configuration** : migrations, règles RLS, `.env.example`, README complet.
- **Identité Foliorive** partout (boutique, espace lecteur, admin, e-mails), au tutoiement.

### Hors périmètre (version suivante)

Inscription d'autres vendeurs, commissions et reversements, codes promo, panier, ebooks gratuits,
lecture en ligne, filigrane ou DRM, statistiques avancées, newsletter.

### Hypothèses qui comblent les trous du cahier des charges

Tu peux en contester une. Sans retour de ta part, je les applique.

| # | Sujet | Hypothèse retenue |
|---|---|---|
| H1 | Formats | Un ebook peut avoir un PDF, un EPUB ou les deux. Il en faut au moins un pour publier. L'acheteur reçoit tous les formats disponibles. |
| H2 | Adresse stable | Le slug vient du titre. Il reste modifiable en brouillon et se fige à la première publication, même si le titre change ensuite. |
| H3 | Lien de l'e-mail | Le jeton de commande n'expire pas (un livre « à garder »). Chaque clic produit un lien de fichier valable 5 minutes. |
| H4 | Remboursement | Un paiement remboursé dans Stripe passe la commande en « remboursée » et retire l'accès au fichier. |
| H5 | Suppression | Pas de suppression d'ebook, seulement dépublier, pour ne jamais couper l'accès d'un acheteur. |
| H6 | Devise et prix | EUR par défaut, réglable par variable d'environnement. Prix en centimes sur l'ebook, copié sur la commande. Minimum 0,50 € (limite Stripe). |
| H7 | Accueil et boutique | L'accueil liste tous les ebooks publiés. Ta page boutique est `/boutique/<ton-slug>` : c'est elle qui va dans ta bio. |
| H8 | Premier vendeur | Aucun e-mail admin écrit dans le code. Tu te connectes une fois avec Google, puis une commande documentée crée ton profil vendeur. Tout autre compte est lecteur. |
| H9 | Cookies | Seulement des cookies techniques (session, accès à la confirmation de commande) : pas de bandeau de consentement, pas d'outil d'analyse. |
| H10 | Fichiers lourds | 50 Mo maximum par fichier (limite du plan gratuit Supabase). L'envoi part directement du navigateur vers le stockage privé. |

## 2. Architecture cible

| Bloc | Choix |
|---|---|
| Application | Next.js App Router, Server Components, actions serveur pour l'admin, routes API pour Stripe et le téléchargement |
| Données | Supabase Postgres, RLS activée sur toutes les tables |
| Authentification | Supabase Auth avec Google |
| Fichiers | Supabase Storage : un bucket public (couvertures, photo), un bucket privé (PDF, EPUB) |
| Paiement | Stripe Checkout, paiement unique, prix construit côté serveur |
| E-mails | Resend, gabarit HTML aux couleurs Foliorive |
| Interface | Tailwind CSS et shadcn/ui, thème centralisé (couleurs, Fraunces, Inter) |
| Validation | Zod sur chaque entrée côté serveur |
| Tests | Vitest (logique), PGlite (vrai Postgres local sans Docker, pour les migrations et la RLS), Playwright (parcours navigateur, mobile compris) |
| Livraison | GitHub Actions (lint, types, tests, build), déploiement Vercel |

TanStack Query n'est pas retenu : aucun état client complexe, les Server Components suffisent
(ADR-001).

**Modèle de données**

| Table | Contenu |
|---|---|
| `sellers` | profil vendeur lié à un compte : nom, slug de boutique, bio, photo |
| `ebooks` | vendeur, slug, titre, auteur, description, prix, devise, couverture, statut (brouillon, publié, dépublié) |
| `ebook_files` | un fichier PDF ou EPUB d'un ebook, rangé dans le bucket privé |
| `orders` | ebook, vendeur, compte éventuel, e-mail client, montant, statut de paiement, statut de livraison, références Stripe, empreintes des secrets |

**Parcours d'achat**

1. « Acheter l'ebook » envoie un formulaire au serveur. Le serveur relit l'ebook publié et son
   prix, crée une commande « en attente », crée la session Stripe et redirige vers Checkout.
2. Le navigateur de l'acheteur reçoit un cookie protégé. Seuls ce cookie ou le compte
   propriétaire ouvrent la page de confirmation.
3. Stripe appelle le webhook, dont la signature est vérifiée. La commande passe de « en attente »
   à « payée » en une seule opération atomique : un webhook répété ou simultané ne trouve plus
   rien à changer, donc ni commande ni e-mail en double.
4. Le traitement qui a validé le paiement envoie l'e-mail. Si l'envoi échoue, c'est noté,
   l'accès reste ouvert et tu peux renvoyer depuis l'admin.
5. La page de confirmation affiche l'attente puis « Télécharger mon ebook ». Si le webhook
   tarde, elle interroge Stripe et lance la même finalisation, sans risque de doublon.

## 3. Incréments, dans l'ordre

| # | Incrément | Contenu | Stories | Taille |
|---|---|---|---|---|
| 1 | Socle | projet Next.js, thème, logo et favicon, clients Supabase, migrations et RLS, outillage de tests, CI | transverse | M |
| 2 | Vitrine | accueil, page boutique, fiche ebook avec bouton fixe sur mobile, partage, 404, ebooks de démo | US-01 à US-04 | M |
| 3 | Achat invité | session Checkout, commande en attente, webhook, confirmation protégée, téléchargement temporaire | US-05 à US-08 | L |
| 4 | Livraison par e-mail | gabarit Foliorive, jeton de commande, page de téléchargement par jeton, statut de livraison | US-09, US-10 | M |
| 5 | Espace vendeur | connexion Google, garde admin, commande premier vendeur, profil, brouillon, envois de fichiers, publier, dépublier, copier | US-11 à US-15, US-22 | L |
| 6 | Ventes | liste des ventes, renvoi du lien, remboursements | US-16, US-17, US-24 | S |
| 7 | Espace lecteur | Ma bibliothèque, rattachement des achats invités, e-mail prérempli, navigateurs intégrés | US-18 à US-21 | M |
| 8 | Conformité | selon tes réponses à Q1 et Q2 | US-23 | S |
| 9 | Finition | SEO (sitemap, robots), images, accessibilité, revue de sécurité, tests de bout en bout, README, tâches manuelles | transverse | M |

**Jalons**

- **M1**, après l'incrément 2 : la vitrine tourne en local avec des ebooks de démo.
- **M2**, après l'incrément 4 : l'achat invité est complet en mode test.
- **M3**, après l'incrément 6 : tu gères catalogue et ventes seul.
- **M4**, après l'incrément 9 : prêt à déployer.

**Fin de chaque incrément** : lint, types, tests et build au vert, relecture du code, mise à
jour de `PROJECT_STATE.md`. J'initialise un dépôt Git local et je fais un commit par incrément.
Rien n'est poussé en ligne sans ton accord.

## 4. Phases et rôles

0 Cadrage (ce document) → 1 Produit (`docs/product/user-stories.md`) → 2 Planification (ce plan,
`docs/risks.md`) → 3 Architecture et design → 4 Implémentation incrément par incrément, sécurité
en continu → 5 Qualité → 6 Mise en production → 7 Documentation → 8 Passation.

## 5. Risques principaux

Registre complet dans `docs/risks.md`.

1. **Google refuse la connexion dans les navigateurs de TikTok et Instagram** (certain). Parade :
   détection, message pour ouvrir le navigateur, achat invité toujours disponible.
2. **Webhooks répétés ou simultanés.** Parade : passage atomique à « payée », contrainte
   d'unicité sur la session Stripe, tests dédiés.
3. **E-mails non délivrés** (domaine d'envoi non vérifié). Parade : statut de livraison, renvoi
   depuis l'admin, téléchargement direct depuis la page de confirmation.
4. **Pas de Docker ni de Stripe CLI sur ta machine, pas encore de clés.** Parade : tests de base
   de données avec PGlite, logique testée avec des doubles, liste précise des parcours à
   vérifier en conditions réelles.

## 6. Tâches manuelles prévues

Détail pas à pas dans `docs/manual-tasks.md` : Supabase, Google OAuth, Stripe et son webhook,
Resend et domaine d'envoi, création du premier vendeur, Vercel. Aucune ne bloque l'écriture du
code. Elles bloquent seulement la vérification réelle et la mise en ligne.

## 7. Questions

Deux décisions t'appartiennent (impact légal et financier). Si tu valides le plan sans y
répondre, j'applique l'option A.

**Q1. Droit de rétractation et pages légales.** Pour un contenu numérique livré tout de suite,
la loi demande l'accord exprès de l'acheteur et sa renonciation au délai de rétractation de
14 jours. Une boutique en ligne doit aussi afficher des mentions légales, des CGV et une
politique de confidentialité.

- **A (recommandé)** : case obligatoire dans Stripe Checkout (« Je veux recevoir mon ebook tout
  de suite et je renonce à mon droit de rétractation », plus acceptation des CGV). Trois pages
  `/mentions-legales`, `/cgv` et `/confidentialite` remplies à partir d'informations que tu
  saisis dans l'admin (nom ou raison sociale, adresse, SIRET, e-mail de contact, mention TVA).
  Les textes sont un modèle sobre à faire relire. Petite tâche manuelle : indiquer l'adresse des
  CGV dans Stripe.
- **B** : seulement une phrase d'information sur la page de paiement. Les pages légales restent
  hors périmètre et seront à ajouter avant d'encaisser.

**Q2. TVA.**

- **A (recommandé)** : le prix que tu saisis est le prix payé, TTC. Une mention TVA réglable
  s'affiche (par exemple « TVA non applicable, art. 293 B du CGI » en franchise, ou « TVA
  incluse »). Pas de calcul automatique.
- **B** : activer Stripe Tax, qui calcule la TVA selon le pays de l'acheteur. Service payant,
  facturé par transaction.

À faire valider par ton comptable avant les vrais paiements, quelle que soit l'option.

**Q3. Vérification en conditions réelles (pratique).** Si tu as ou crées un projet Supabase, un
compte Stripe en mode test et une clé Resend, tu renseignes toi-même un fichier `.env.local`
(ne colle jamais une clé dans le chat) et je vérifie les parcours de bout en bout. Pour recevoir
les webhooks en local, il faut la Stripe CLI : je ne l'installe pas sans ton accord. Par défaut,
je code tout, je vérifie avec les tests locaux et je liste précisément ce qui reste à vérifier.

### À savoir sur les coûts

- Le plan gratuit Hobby de Vercel est réservé à un usage personnel non commercial. Une boutique
  qui encaisse relève du plan Pro, environ 20 $ par mois et par membre d'après la grille
  actuelle.
- Un projet Supabase gratuit se met en pause après 7 jours sans aucune activité, ce qui
  couperait la boutique. Le plan Pro coûte environ 25 $ par mois.
- Stripe prélève une commission par paiement. Resend est gratuit jusqu'à un certain volume
  d'e-mails par mois.

Rien à décider maintenant : tout reste gratuit pendant le développement et les tests. Le code
est le même quel que soit le plan choisi.
