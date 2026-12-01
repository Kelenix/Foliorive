# Foliorive

Des ebooks à découvrir, à lire, à garder.

Foliorive est une boutique d'ebooks en français. Le vendeur publie ses livres et partage leurs
liens sur TikTok et Instagram. Le lecteur paie avec Stripe Checkout, sans compte, et reçoit son
fichier par e-mail. Il peut aussi se connecter avec Google pour retrouver ses achats.

Stack : Next.js 16 (App Router, TypeScript), Supabase (Postgres, Auth, Storage, RLS),
Stripe Checkout, Resend, Tailwind CSS et shadcn/ui, Zod, Vitest, Playwright.

## Sommaire

1. [Ce que fait l'application](#1-ce-que-fait-lapplication)
2. [Démarrer en local](#2-démarrer-en-local)
3. [Configurer Stripe](#3-configurer-stripe)
4. [Configurer Google](#4-configurer-la-connexion-google)
5. [Configurer Resend](#5-configurer-resend)
6. [Créer le compte vendeur](#6-créer-le-compte-vendeur)
7. [Déployer sur Vercel](#7-déployer-sur-vercel)
8. [Avant d'accepter de vrais paiements](#8-avant-daccepter-de-vrais-paiements)
9. [Vérifications](#9-vérifications)
10. [Organisation du code](#10-organisation-du-code)

## 1. Ce que fait l'application

| Page | Rôle |
|---|---|
| `/` | Accueil « Trouve ta prochaine lecture. » et tous les ebooks publiés |
| `/boutique/<slug>` | Page boutique du vendeur (photo, bio, ebooks) : le lien à mettre en bio |
| `/ebooks/<slug>` | Fiche ebook, adresse stable, bouton « Acheter l'ebook » fixé en bas sur téléphone |
| `/commande/<id>` | Confirmation : attente du paiement puis « Télécharger mon ebook » |
| `/telechargement/<jeton>` | Lien reçu par e-mail, utilisable sans compte |
| `/connexion` | « Continuer avec Google », avec une aide dans les navigateurs de TikTok et Instagram |
| `/bibliotheque` | « Ma bibliothèque » du lecteur connecté |
| `/admin` | Espace vendeur : ebooks, ventes, profil |
| `/mentions-legales`, `/cgv`, `/confidentialite` | Pages légales remplies depuis le profil vendeur |

Le parcours d'achat :

1. « Acheter l'ebook » envoie le formulaire au serveur, qui relit l'ebook et son prix en base,
   crée la session Stripe et une commande « en attente », puis redirige vers Checkout.
2. Le navigateur de l'acheteur reçoit un cookie protégé : lui seul (ou le compte propriétaire)
   ouvre la page de confirmation.
3. Stripe appelle `/api/stripe/webhook`. La signature est vérifiée, puis la commande passe à
   « payée » en une seule mise à jour conditionnelle. Un webhook répété ou simultané ne trouve
   plus rien à changer : ni commande ni e-mail en double.
4. L'e-mail part avec un jeton imprévisible (seule son empreinte est stockée). Chaque clic
   produit un lien de fichier valable 5 minutes. Si l'envoi échoue, l'accès reste ouvert et le
   vendeur peut renvoyer le lien depuis ses ventes.

## 2. Démarrer en local

Prérequis : Node.js 24, Docker Desktop lancé, [Supabase CLI](https://supabase.com/docs/guides/cli).

```powershell
npm install
```

```powershell
supabase start
```

```powershell
npm run db:reset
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

- Boutique : http://localhost:3000 (boutique de démo : `/boutique/atelier-foliorive`)
- Supabase Studio (base, fichiers, comptes) : http://127.0.0.1:54323
- `npm run env:local` écrit les clés du Supabase local dans `.env.local` (non versionné).
- `npm run seed` crée un vendeur de démo, deux ebooks publiés et un brouillon. Ce compte de
  démo se connecte par mot de passe (voir `scripts/seed-dev.mts`), uniquement en local.

Sans clés Stripe, la vitrine fonctionne mais le bouton d'achat affiche « Le paiement n'a pas pu
démarrer ». Sans clé Resend, le lien de téléchargement s'affiche dans la console du serveur et la
livraison est notée « échec » dans les ventes.

## 3. Configurer Stripe

1. Crée un compte sur [stripe.com](https://dashboard.stripe.com) et reste en **mode test**.
2. Développeurs, Clés API : copie la clé secrète `sk_test_...` dans `STRIPE_SECRET_KEY`.
3. Paramètres, Informations publiques : renseigne l'**adresse des conditions d'utilisation**
   avec l'URL de ta page CGV (`https://ton-domaine/cgv`). Stripe l'exige pour afficher la case
   de renonciation au droit de rétractation : sans elle, la création du paiement échoue.
4. Webhook en local, avec la [Stripe CLI](https://docs.stripe.com/stripe-cli) :

   ```powershell
   stripe listen --forward-to localhost:3000/api/stripe/webhook --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,checkout.session.expired,charge.refunded
   ```

   Copie le secret `whsec_...` affiché dans `STRIPE_WEBHOOK_SECRET`, puis relance `npm run dev`.
5. Webhook en production : Développeurs, Webhooks, ajouter une destination
   `https://ton-domaine/api/stripe/webhook` avec les cinq événements ci-dessus. Copie son secret
   de signature dans les variables de Vercel.
6. Carte de test : `4242 4242 4242 4242`, n'importe quelle date future et n'importe quel code.

## 4. Configurer la connexion Google

1. [Google Cloud Console](https://console.cloud.google.com), API et services, Identifiants :
   crée un **ID client OAuth** de type « Application Web ».
2. URI de redirection autorisés :
   - production : `https://<ref-du-projet>.supabase.co/auth/v1/callback`
   - local : `http://127.0.0.1:54321/auth/v1/callback`
3. Supabase en ligne : Authentication, Sign In / Providers, Google : active-le et colle l'ID
   client et le secret.
4. Supabase en ligne : Authentication, URL Configuration :
   - Site URL : `https://ton-domaine`
   - Redirect URLs : `https://ton-domaine/auth/callback` et `http://localhost:3000/auth/callback`
5. En local : renseigne `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` et
   `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` dans `supabase/.env` (non versionné) ou dans les
   variables d'environnement de ton terminal, passe
   `enabled = true` dans la section `[auth.external.google]` de `supabase/config.toml`, puis
   `supabase stop` et `supabase start`.

Google refuse la connexion dans les navigateurs intégrés de TikTok, Instagram et Facebook. La
page de connexion le détecte et explique comment ouvrir le vrai navigateur. L'achat sans
compte, lui, fonctionne partout.

## 5. Configurer Resend

1. Crée un compte sur [resend.com](https://resend.com) et une clé API : `RESEND_API_KEY`.
2. Ajoute ton domaine et les enregistrements DNS demandés (SPF, DKIM), puis attends la
   vérification.
3. `EMAIL_FROM="Foliorive <bonjour@ton-domaine.fr>"`, sur ce domaine vérifié.

Avant la vérification du domaine, Resend n'envoie qu'à l'adresse de ton compte Resend depuis
`onboarding@resend.dev` : pratique pour un premier test.

## 6. Créer le compte vendeur

L'administration est réservée aux comptes qui ont un profil vendeur. Aucun e-mail n'est écrit
dans le code : tout autre compte Google reste un compte lecteur.

1. Ouvre `/connexion` et connecte-toi une fois avec ton compte Google.
2. Dans Supabase, SQL Editor (en local : Studio, SQL Editor), exécute en remplaçant les valeurs :

   ```sql
   insert into public.sellers (user_id, slug, display_name)
   select id, 'ton-slug', 'Ton nom ou ta marque'
   from auth.users
   where email = 'ton.adresse@gmail.com';
   ```

3. Ouvre `/admin`, puis Profil : complète ta bio, ta photo et les **informations légales**
   (affichées dans les mentions légales, les CGV et la politique de confidentialité).

## 7. Déployer sur Vercel

1. Crée un projet Supabase (région Europe conseillée), puis applique les migrations :

   ```powershell
   supabase login
   ```

   ```powershell
   supabase link --project-ref <ref-du-projet>
   ```

   ```powershell
   supabase db push
   ```

2. Pousse le dépôt sur GitHub (privé) et importe-le dans [Vercel](https://vercel.com).
3. Variables d'environnement Vercel (valeurs en ligne) :

   | Variable | Où la trouver |
   |---|---|
   | `NEXT_PUBLIC_SITE_URL` | ton domaine, par exemple `https://foliorive.fr` |
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase, Project Settings, API |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase, API Keys, clé publishable |
   | `SUPABASE_SECRET_KEY` | Supabase, API Keys, clé secrète |
   | `STRIPE_SECRET_KEY` | Stripe, Clés API |
   | `STRIPE_WEBHOOK_SECRET` | Stripe, Webhooks, secret de signature |
   | `RESEND_API_KEY` | Resend, API Keys |
   | `EMAIL_FROM` | expéditeur sur ton domaine vérifié |
   | `STORE_CURRENCY` | `eur` |

4. Branche ton domaine dans Vercel, puis mets à jour les adresses Supabase (section 4) et le
   webhook Stripe (section 3).

Le plan gratuit de Vercel est réservé à un usage non commercial : une boutique qui encaisse
relève du plan Pro. Un projet Supabase gratuit se met en pause après 7 jours sans activité.

## 8. Avant d'accepter de vrais paiements

- [ ] Activer le compte Stripe (identité, IBAN), passer aux clés **live** et créer le webhook live.
- [ ] Renseigner l'adresse des CGV dans les informations publiques Stripe en mode live.
- [ ] Compléter les informations légales dans Profil, et faire relire les trois pages légales.
- [ ] Choisir un **médiateur de la consommation** (obligatoire pour vendre à des particuliers en
      France) et ajouter ses coordonnées dans `src/app/cgv/page.tsx`, section 8.
- [ ] Valider le traitement de la TVA avec ton comptable (mention TVA dans Profil).
- [ ] Vérifier le domaine d'envoi chez Resend.
- [ ] Passer Vercel et Supabase sur des plans adaptés à un usage commercial.
- [ ] Faire un achat réel de faible montant, vérifier l'e-mail et le téléchargement, puis le
      rembourser depuis Stripe (l'accès doit se fermer).

## 9. Vérifications

| Commande | Ce qu'elle vérifie |
|---|---|
| `npm run lint` | ESLint (règles Next.js) |
| `npm run typecheck` | TypeScript strict, routes typées |
| `npm run test:unit` | Prix, adresses, jetons, détection TikTok et Instagram, gabarit e-mail |
| `npm run test:integration` | Contre le Supabase local : règles RLS, achat, webhook (signature, doublons, simultanés, paiement différé, remboursement), e-mail en échec et renvoi, accès aux commandes, téléchargements |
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
    orders/               achat, finalisation idempotente, accès et téléchargements
    supabase/             clients (session, public, secret) et types générés
    auth.ts               utilisateur et vendeur courants, gardes
    catalog.ts            lectures publiques mises en cache
    brand.ts              identité Foliorive (couleurs, polices)
  proxy.ts                rafraîchissement de la session Supabase
supabase/migrations/      schéma, RLS, stockage
tests/                    intégration (Vitest) et bout en bout (Playwright)
docs/                     plan, user stories, risques, tâches manuelles
```

Choix techniques et leurs raisons : `DECISION_LOG.md`. Avancement : `PROJECT_STATE.md`.
