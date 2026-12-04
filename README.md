# Foliorive

Des ebooks à découvrir, à lire, à garder.

Foliorive est une boutique d'ebooks en français. Le vendeur publie ses livres et partage leurs
liens sur TikTok et Instagram. Le lecteur paie avec Stripe Checkout, sans compte, et reçoit son
fichier par e-mail. Il peut aussi se connecter avec Google pour retrouver ses achats.

Tout s'installe sur un **VPS Hostinger** : la boutique (Next.js), la base de données, les comptes
et les fichiers (Supabase), le tout avec Docker. Le paiement passe par Stripe, les e-mails par
Resend.

## Sommaire

1. [Ce que fait l'application](#1-ce-que-fait-lapplication)
2. [Travailler sur ton ordinateur](#2-travailler-sur-ton-ordinateur)
3. [Configurer Stripe](#3-configurer-stripe)
4. [Configurer la connexion Google](#4-configurer-la-connexion-google)
5. [Configurer Resend](#5-configurer-resend)
6. [Mettre en ligne sur ton VPS Hostinger](#6-mettre-en-ligne-sur-ton-vps-hostinger)
7. [Créer ton compte vendeur en ligne](#7-créer-ton-compte-vendeur-en-ligne)
8. [Avant d'accepter de vrais paiements](#8-avant-daccepter-de-vrais-paiements)
9. [Vérifications](#9-vérifications)
10. [Organisation du code](#10-organisation-du-code)

## 1. Ce que fait l'application

| Page | Rôle |
|---|---|
| `/` | Accueil « Trouve ta prochaine lecture. » et tous les ebooks publiés |
| `/boutique/<slug>` | Ta page boutique (bannière, photo, bio, ebook à la une, bouton Partager) : le lien à mettre en bio |
| `/ebooks/<slug>` | Fiche ebook : « Ce que tu vas apprendre », nombre de pages, bouton « Acheter l'ebook » fixé en bas sur téléphone, avis des lecteurs |
| `/commande/<id>` | Confirmation : attente du paiement puis « Télécharger mon ebook » |
| `/telechargement/<jeton>` | Lien reçu par e-mail, utilisable sans compte |
| `/connexion` | « Continuer avec Google » ou code à 6 chiffres reçu par e-mail (fonctionne aussi dans TikTok et Instagram) |
| `/bibliotheque` | « Ma bibliothèque » du lecteur connecté, avec « Donner mon avis » |
| `/admin` | Administration (lien « Espace vendeur » en bas de chaque page), détaillée ci-dessous |
| `/mentions-legales`, `/cgv`, `/confidentialite` | Pages légales remplies depuis ton profil |

L'administration, menu à gauche (tiroir sur téléphone) :

| Section | Contenu | Visible par |
|---|---|---|
| Vue d'ensemble | Revenus, ventes, visites et taux d'achat sur 30 jours, graphique, meilleurs ebooks, dernières ventes, alertes | tous |
| Ebooks | Brouillons, couverture, PDF et EPUB, « Ce que tu vas apprendre », nombre de pages, prix, **promotion** (prix réduit, dates, ancien prix barré), publier, copier le lien | vendeurs |
| Avis des lecteurs | Tous les avis, filtrés (affichés, masqués) ; l'administrateur masque un avis avec une raison que son auteur voit | tous (masquer : administrateur) |
| Utilisateurs | Tous les comptes en tableau (recherche, filtre par rôle) ; un clic sur un nom ouvre sa fiche : profil, achats, boutique, rôles, blocage | administrateur |
| Revenus et paiements | Chiffres, graphique, toutes les ventes filtrées par statut, origine et pays, renvoi du lien | tous |
| Intelligence artificielle | Assistant d'écriture : description, accroches TikTok et Instagram, texte de promotion, hashtags | vendeurs |
| Provenance | Visites et ventes par source (TikTok, Instagram, Google, direct) et pays des acheteurs, sans cookie | tous |
| État du système | Base, fichiers, Stripe, webhook, e-mails, assistant IA : fonctionne, à surveiller, en panne | administrateur |
| Journal | Ventes, publications, promotions, livraisons, actions sur les comptes | tous |
| Profil | Nom, bannière, photo, bio, réseaux (TikTok, Instagram, YouTube, Facebook, site), adresse de la boutique, informations légales | vendeurs |

Un vendeur ne voit que les chiffres de sa boutique ; l'administrateur voit toute la plateforme.

Le parcours d'achat :

1. « Acheter l'ebook » envoie le formulaire au serveur, qui relit l'ebook et son prix en base,
   crée la session Stripe et une commande « en attente », puis ouvre Stripe Checkout.
2. Le navigateur de l'acheteur reçoit un cookie protégé : lui seul (ou le compte propriétaire)
   ouvre la page de confirmation.
3. Stripe appelle `/api/stripe/webhook`. La signature est vérifiée, puis la commande passe à
   « payée » en une seule opération. Un webhook répété ou simultané ne trouve plus rien à
   changer : ni commande ni e-mail en double.
4. L'e-mail part avec un lien imprévisible. Chaque clic produit un lien de fichier valable
   5 minutes. Si l'envoi échoue, l'accès reste ouvert et tu peux renvoyer le lien depuis tes
   ventes.

## 2. Travailler sur ton ordinateur

Prérequis : Node.js 24, Docker Desktop, [Supabase CLI](https://supabase.com/docs/guides/cli).

### La première fois

Lance Docker Desktop, puis, dans le dossier du projet :

```powershell
npm install
```

```powershell
supabase start
```

```powershell
npm run env:local
```

```powershell
npm run seed
```

```powershell
npm run dev
```

Ouvre http://localhost:3000 : tu vois la boutique de démo (deux ebooks publiés).

### Les fois suivantes

Lance Docker Desktop, puis :

```powershell
supabase start
```

```powershell
npm run dev
```

Tes données locales sont conservées d'une fois sur l'autre.

### Te connecter sur ton ordinateur

1. Ouvre http://localhost:3000/connexion (bouton « Se connecter » en haut de chaque page).
2. Tape ton adresse e-mail, puis « Recevoir un code ».
3. Sur ton ordinateur, aucun vrai e-mail ne part : le message arrive dans **Mailpit**,
   http://127.0.0.1:54324. Ouvre-le, recopie le code à 6 chiffres, puis « Se connecter ».

Si ton compte est vendeur ou administrateur, le lien « Administration » apparaît dans l'en-tête.

Autre possibilité, sans passer par l'e-mail :

```powershell
npm run connexion:locale
```

La commande affiche un lien d'accès direct à l'espace vendeur du compte de démo (ou du compte
dont tu donnes l'adresse après `--`). Chaque lien ne sert qu'une fois. Ce raccourci est refusé
en ligne.

### Enregistrer ton travail et l'envoyer sur GitHub

Une seule commande ajoute tous les fichiers, vérifie qu'aucune clé secrète ne part, crée le commit
et l'envoie sur GitHub :

```powershell
npm run enregistrer -- "Ce que tu as changé"
```

Si une clé (Anthropic, Stripe, Supabase, Resend, Google) se trouve ailleurs que dans `.env.local`,
la commande s'arrête et dit dans quel fichier. Le même contrôle protège aussi un `git commit` fait
à la main. Après avoir cloné le projet sur un autre ordinateur, active-le une fois :

```powershell
git config core.hooksPath .githooks
```

### Repartir de zéro

`npm run db:reset` **efface toutes les données de ton ordinateur** (ebooks, ventes, comptes).
Relance ensuite `npm run seed` pour retrouver la boutique de démo. Les données en ligne ne sont
jamais touchées par cette commande.

### Bon à savoir

- Supabase Studio (voir la base, les fichiers, les comptes) : http://127.0.0.1:54323
- Mailpit (tous les e-mails de connexion envoyés sur ton ordinateur) : http://127.0.0.1:54324
- Sans clés Stripe, le bouton d'achat affiche « Le paiement n'a pas pu démarrer ».
- Sans clé Resend, le lien de téléchargement s'affiche dans le terminal de `npm run dev`.
- Assistant d'écriture IA : ajoute `ANTHROPIC_API_KEY` (console.anthropic.com, API Keys) dans
  `.env.local`, puis relance `npm run dev`. Il utilise Claude Opus 5.5 avec un effort réduit :
  quelques centimes par demande, coût affiché après chaque proposition.

## 3. Configurer Stripe

1. Crée un compte sur [stripe.com](https://dashboard.stripe.com) et reste en **mode test**.
2. Développeurs, Clés API : copie la clé secrète `sk_test_...` dans `STRIPE_SECRET_KEY` de
   ton fichier `.env.local`.
3. Paramètres, Informations publiques : renseigne l'**adresse des conditions d'utilisation**
   avec l'adresse de ta page CGV (`https://ton-domaine.fr/cgv`). Sans elle, Stripe refuse de
   créer le paiement, à cause de la case de renonciation au droit de rétractation.
4. Sur ton ordinateur, avec la [Stripe CLI](https://docs.stripe.com/stripe-cli) (installation :
   `winget install --id Stripe.StripeCli -e`). Connecte-la une fois avec `stripe login`, puis,
   dans un terminal laissé ouvert :

   ```powershell
   npm run stripe:listen
   ```

   Copie le secret `whsec_...` affiché dans `STRIPE_WEBHOOK_SECRET`, puis relance `npm run dev`.
5. En ligne : Développeurs, Webhooks, ajouter une destination
   `https://ton-domaine.fr/api/stripe/webhook` avec ces événements :
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
   `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`.
   Copie son secret de signature dans `STRIPE_WEBHOOK_SECRET` du fichier `deploy/.env` du VPS.
6. Carte de test : `4242 4242 4242 4242`, n'importe quelle date future et n'importe quel code.

## 4. Configurer la connexion Google

1. [Google Cloud Console](https://console.cloud.google.com), API et services, Identifiants :
   crée un **ID client OAuth** de type « Application Web ».
2. URI de redirection autorisés :
   - en ligne : `https://api.ton-domaine.fr/auth/v1/callback`
   - sur ton ordinateur : `http://127.0.0.1:54321/auth/v1/callback`
3. En ligne : voir la section 6, étape 4 (variables Google de Supabase).
4. Sur ton ordinateur : renseigne `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` et
   `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` dans `supabase/.env` (non versionné), passe
   `enabled = true` dans la section `[auth.external.google]` de `supabase/config.toml`, puis
   `supabase stop` et `supabase start`.

Google refuse la connexion dans les navigateurs intégrés de TikTok, Instagram et Facebook. La
page de connexion le détecte, masque le bouton Google et propose le code par e-mail, qui
fonctionne partout. L'achat sans compte fonctionne partout aussi.

En ligne, `GOOGLE_AUTH_ENABLED=false` dans `deploy/.env` masque le bouton Google tant qu'il n'est pas
configuré ; passe-le à `true` une fois Google prêt.

## 5. Configurer Resend

1. Crée un compte sur [resend.com](https://resend.com) et une clé API : `RESEND_API_KEY`.
2. Ajoute ton domaine et les enregistrements DNS demandés (SPF, DKIM), puis attends la
   vérification.
3. `EMAIL_FROM="Foliorive <bonjour@ton-domaine.fr>"`, sur ce domaine vérifié.

Avant la vérification du domaine, Resend n'envoie qu'à l'adresse de ton compte Resend depuis
`onboarding@resend.dev` : pratique pour un premier test.

Resend sert à deux envois : les liens de téléchargement (par la boutique) et les codes de
connexion (par Supabase, en SMTP, voir la section 6, étape 4).

## 6. Mettre en ligne sur ton VPS Hostinger

Tout tourne sur le VPS : Supabase (base, comptes, fichiers) dans son propre Docker, la boutique
et Caddy (HTTPS automatique) dans `deploy/compose.yaml`.

```
Internet ──> Caddy (ports 80, 443)
               ├── ton-domaine.fr      ──> boutique Foliorive (Docker)
               └── api.ton-domaine.fr  ──> Supabase (Docker)
```

### Installation actuelle : VPS partagé (foliorive.com)

Le VPS 2.24.51.140 héberge aussi Mon CV en 30 Secondes et OCD Live. Le nginx du serveur reçoit
tout le trafic (HTTPS par Certbot) ; Foliorive a ses propres dossiers et ports, sans Caddy :

| Élément | Où |
|---|---|
| Boutique | `/opt/foliorive`, `deploy/compose.vps-partage.yaml`, port `127.0.0.1:3030` |
| Configuration (secrets) | `/opt/foliorive/deploy/.env` (droits 600) |
| Supabase de Foliorive | `/opt/supabase-foliorive` (db, auth, rest, storage, imgproxy, passerelle), port `127.0.0.1:8200` |
| nginx | `/etc/nginx/sites-available/foliorive` (copie de `deploy/nginx-foliorive.conf` + Certbot) |
| Sauvegardes | `/usr/local/bin/foliorive-backup`, chaque nuit à 3 h 45, `/opt/backups/foliorive`, 14 jours |
| Mise en ligne automatique | `/usr/local/bin/foliorive-deploy` (copie de `deploy/foliorive-deploy.sh`), migrations notées dans `/opt/foliorive/.migrations-appliquees` |

**Mise en ligne automatique.** Chaque envoi sur `main` (`npm run enregistrer -- "..."`) lance
GitHub Actions (`.github/workflows/ci.yml`) :

1. job `verifier` : lint, types, tests, build, tests de bout en bout ;
2. job `deployer`, seulement si tout est vert : le code part sur le VPS, les **nouvelles
   migrations** de `supabase/migrations` sont appliquées (une fois chacune, en une transaction),
   l'application est reconstruite, puis le site est vérifié.

Si une vérification échoue, rien n'est mis en ligne. Pour relancer à la main : onglet Actions
du dépôt, « CI », « Run workflow ».

Secrets du dépôt (Settings, Secrets and variables, Actions) : `VPS_HOST`, `VPS_SSH_KEY` (clé
réservée à GitHub) et `VPS_KNOWN_HOSTS`. Sur le VPS, cette clé ne peut lancer que
`foliorive-deploy` (commande imposée dans `/root/.ssh/authorized_keys`, ligne
`github-actions-foliorive`) : elle ne touche ni aux autres sites ni au reste du serveur.
Pour la révoquer : supprimer cette ligne.

Mise en ligne à la main (dépannage), depuis le dossier du projet :

```bash
git archive --format=tar HEAD | ssh -i ~/.ssh/foliorive_deploy root@2.24.51.140 foliorive-deploy
```

Les étapes ci-dessous décrivent l'installation sur un VPS vide, avec Caddy.

### Étape 1. Le VPS et le domaine

1. Chez Hostinger, prends un VPS avec **au moins 8 Go de mémoire** (Supabase en demande une
   bonne partie) et le système **Ubuntu 24.04** (modèle avec Docker si proposé).
2. Dans hPanel, Pare-feu du VPS : n'autorise que les ports **22, 80 et 443**.
3. Chez ton fournisseur de domaine, crée deux enregistrements DNS de type **A** vers l'adresse
   IP du VPS : `ton-domaine.fr` et `api.ton-domaine.fr`.
4. Connecte-toi au VPS (`ssh root@<ip>`) et vérifie Docker : `docker compose version`. S'il
   manque : `curl -fsSL https://get.docker.com | sh`.

### Étape 2. Installer Supabase sur le VPS

Suis le guide officiel [Self-Hosting with Docker](https://supabase.com/docs/guides/self-hosting/docker) :

```bash
git clone --depth 1 https://github.com/supabase/supabase
mkdir supabase-projet
cp -rf supabase/docker/* supabase-projet
cp supabase/docker/.env.example supabase-projet/.env
cd supabase-projet
```

Dans `supabase-projet/.env` :

- génère **tous** les secrets comme indiqué dans le guide (mot de passe Postgres, `JWT_SECRET`,
  `ANON_KEY`, `SERVICE_ROLE_KEY`, identifiants du tableau de bord) ;
- `SITE_URL=https://ton-domaine.fr`
- `ADDITIONAL_REDIRECT_URLS=https://ton-domaine.fr/auth/callback`
- `API_EXTERNAL_URL=https://api.ton-domaine.fr` et `SUPABASE_PUBLIC_URL=https://api.ton-domaine.fr`
- `ENABLE_EMAIL_SIGNUP=true` et `ENABLE_EMAIL_AUTOCONFIRM=false` (connexion par code reçu
  par e-mail) ; `ENABLE_PHONE_SIGNUP=false`, `ENABLE_ANONYMOUS_USERS=false` ;
- l'envoi des e-mails par Resend :
  `SMTP_HOST=smtp.resend.com`, `SMTP_PORT=465`, `SMTP_USER=resend`,
  `SMTP_PASS=` ta clé API Resend, `SMTP_ADMIN_EMAIL=bonjour@ton-domaine.fr` (adresse de ton
  domaine vérifié), `SMTP_SENDER_NAME=Foliorive`.

Démarre Supabase, puis vérifie que le réseau `supabase_default` existe :

```bash
docker compose up -d
docker network ls
```

### Étape 3. Installer la boutique

```bash
cd ~
git clone <adresse-de-ton-depot-github> foliorive
cd foliorive
cp deploy/.env.example deploy/.env
nano deploy/.env
```

Remplis `deploy/.env` : domaines, `ANON_KEY` dans `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
`SERVICE_ROLE_KEY` dans `SUPABASE_SECRET_KEY`, clés Stripe et Resend.

Crée les tables, les règles d'accès et les espaces de fichiers (tous les fichiers de migration,
dans l'ordre, à la première installation) :

```bash
for f in supabase/migrations/*.sql; do docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < "$f"; done
```

Lance la boutique et Caddy :

```bash
docker compose -f deploy/compose.yaml up -d --build
```

Après une minute, https://ton-domaine.fr répond (le certificat HTTPS est automatique).

### Étape 4. Connexion Google et e-mail du code sur le VPS

Dans `supabase-projet/docker-compose.yml`, service `auth`, ajoute dans `environment` :

```yaml
# Connexion Google
GOTRUE_EXTERNAL_GOOGLE_ENABLED: "true"
GOTRUE_EXTERNAL_GOOGLE_CLIENT_ID: ${GOOGLE_CLIENT_ID}
GOTRUE_EXTERNAL_GOOGLE_SECRET: ${GOOGLE_CLIENT_SECRET}
GOTRUE_EXTERNAL_GOOGLE_REDIRECT_URI: ${API_EXTERNAL_URL}/auth/v1/callback
# E-mail du code de connexion, aux couleurs de Foliorive
GOTRUE_MAILER_SUBJECTS_MAGIC_LINK: "Ton code de connexion Foliorive"
GOTRUE_MAILER_SUBJECTS_CONFIRMATION: "Ton code de connexion Foliorive"
GOTRUE_MAILER_TEMPLATES_MAGIC_LINK: https://ton-domaine.fr/emails/code-connexion.html
GOTRUE_MAILER_TEMPLATES_CONFIRMATION: https://ton-domaine.fr/emails/code-connexion.html
# Plafond d'e-mails de connexion par heure, pour tout le site
GOTRUE_RATE_LIMIT_EMAIL_SENT: "60"
```

L'offre gratuite de Resend envoie peu d'e-mails par jour, partagés entre les codes de connexion et
les liens de téléchargement : passe à l'offre payante avant un lancement ou une campagne.

Ajoute `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET` dans `supabase-projet/.env`, puis
`docker compose up -d` dans `supabase-projet`.

Vérifie ensuite : sur https://ton-domaine.fr/connexion, demande un code avec ta propre
adresse. L'e-mail doit arriver en quelques secondes avec le code en grand.

### Mettre à jour la boutique

```bash
cd ~/foliorive
git pull
docker compose -f deploy/compose.yaml up -d --build
```

Lors d'une mise à jour, applique seulement les **nouveaux** fichiers de `supabase/migrations`,
un par un, avec la même commande `docker exec ... < fichier.sql`.

### Sauvegardes

Sur un VPS, les sauvegardes sont de ta responsabilité :

- active les sauvegardes automatiques du VPS dans hPanel ;
- ajoute une sauvegarde quotidienne de la base (`crontab -e`) :

  ```bash
  0 3 * * * docker exec supabase-db pg_dump -U postgres -d postgres -Fc > /root/sauvegardes/foliorive-$(date +\%F).dump
  ```

- efface chaque nuit les compteurs de visites de plus de 25 mois (règle de la CNIL) :

  ```bash
  30 3 * * * docker exec supabase-db psql -U postgres -d postgres -c "select public.purge_old_traffic()"
  ```

- copie régulièrement `/root/sauvegardes` et le dossier `supabase-projet/volumes/storage`
  (les fichiers des ebooks) hors du VPS.

## 7. Créer ton compte vendeur en ligne

L'administration est réservée aux comptes qui ont un profil vendeur. Aucun e-mail n'est écrit
dans le code : tout autre compte reste un compte lecteur.

1. Ouvre `https://ton-domaine.fr/connexion` et connecte-toi une fois, avec Google ou avec un
   code reçu par e-mail.
2. Ouvre Supabase Studio sur `https://api.ton-domaine.fr` (identifiants du tableau de bord
   choisis à l'étape 2), SQL Editor, et exécute en remplaçant les valeurs :

   ```sql
   insert into public.sellers (user_id, slug, display_name)
   select id, 'ton-slug', 'Ton nom ou ta marque'
   from auth.users
   where email = 'ton.adresse@gmail.com';
   ```

3. Donne-toi l'accès administrateur de la plateforme (Utilisateurs, État du système) :

   ```sql
   insert into public.platform_admins (user_id)
   select id from auth.users where email = 'ton.adresse@gmail.com';
   ```

4. Ouvre `/admin` (lien « Espace vendeur » en bas de page), puis Profil : complète ta bio, ta
   photo et les **informations légales**. Les vendeurs suivants s'ajoutent ensuite depuis
   Utilisateurs, bouton « Autoriser à vendre ».

## 8. Avant d'accepter de vrais paiements

- [ ] Activer le compte Stripe (identité, IBAN), passer aux clés **live** et créer le webhook live.
- [ ] Renseigner l'adresse des CGV dans les informations publiques Stripe en mode live.
- [ ] Compléter les informations légales dans Profil, et faire relire les trois pages légales.
- [ ] Choisir un **médiateur de la consommation** (obligatoire pour vendre à des particuliers en
      France) et ajouter ses coordonnées dans les CGV (`src/app/cgv/page.tsx`, section 8).
- [ ] Valider le traitement de la TVA avec ton comptable (mention TVA dans Profil).
- [ ] Vérifier le domaine d'envoi chez Resend.
- [ ] Vérifier que les sauvegardes du VPS et de la base fonctionnent (restauration d'essai).
- [ ] Faire un achat réel de faible montant, vérifier l'e-mail et le téléchargement, puis le
      rembourser depuis Stripe (l'accès doit se fermer).

## 9. Vérifications

| Commande | Ce qu'elle vérifie |
|---|---|
| `npm run lint` | ESLint (règles Next.js) |
| `npm run typecheck` | TypeScript strict, routes typées |
| `npm run test:unit` | Prix, adresses, jetons, détection TikTok et Instagram, gabarit e-mail |
| `npm run test:integration` | Contre le Supabase local : règles d'accès, avis réservés aux acheteurs, achat, webhook (signature, doublons, simultanés, paiement différé, remboursement), e-mail en échec et renvoi, téléchargements |
| `npm run test:e2e` | Navigateur réel (téléphone et ordinateur) : vitrine, partage, connexion dans TikTok, accès protégés, confirmation, lien e-mail, bibliothèque, espace vendeur avec envoi de fichiers |
| `npm run build` | Build de production |

Les tests d'intégration et de bout en bout demandent `supabase start` et `npm run seed`.
La CI GitHub Actions (`.github/workflows/ci.yml`) enchaîne tout cela sur chaque push.

## 10. Organisation du code

```
src/
  app/                    pages, routes API, actions serveur
    api/checkout/         création de la session Stripe
    api/stripe/webhook/   webhook signé
    api/telechargement/   liens de fichier temporaires
    admin/                espace vendeur (actions.ts : toutes les écritures)
  components/             interface partagée (shadcn/ui dans components/ui)
  lib/
    orders/               achat, finalisation sans doublon, accès et téléchargements
    supabase/             clients (session, public, secret) et types générés
    auth.ts               utilisateur et vendeur courants, gardes
    catalog.ts            lectures publiques mises en cache
    brand.ts              identité Foliorive (couleurs, polices)
  proxy.ts                rafraîchissement de la session Supabase
supabase/migrations/      schéma, règles d'accès, espaces de fichiers
deploy/                   mise en ligne sur le VPS (Docker, Caddy)
tests/                    intégration (Vitest) et bout en bout (Playwright)
docs/                     plan, user stories, risques, tâches manuelles
```

Choix techniques et leurs raisons : `DECISION_LOG.md`. Avancement : `PROJECT_STATE.md`.
