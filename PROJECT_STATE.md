# État du projet

Mis à jour à la fin de chaque phase et de chaque incrément. À lire avant toute reprise du travail.

## Résumé

- **Phase courante** : 7, documentation et passation. Code complet et vérifié en local.
- **Dernière mise à jour** : 2026-12-01
- **Santé** : OK. Reste à brancher les vrais services (tâches T1 à T8).
- **Prochaine action** : tâches manuelles T3 et T4 (Stripe et Resend en mode test) pour vérifier
  le paiement et l'e-mail réels, puis T2 et T5 (Google, compte vendeur).

## Avancement par phase

| Phase | État | Notes |
|---|---|---|
| 0 Cadrage | fait | `docs/PLAN.md`, validé (Q1 option A, pas de Stripe Tax) |
| 1 Définition produit | fait | `docs/product/user-stories.md` |
| 2 Planification | fait | `docs/PLAN.md`, `docs/risks.md`, `docs/manual-tasks.md` |
| 3 Architecture et design | fait | migration `supabase/migrations`, thème `src/app/globals.css`, ADR-001 à ADR-019 |
| 4 Implémentation | fait | incréments 1 à 8 |
| 5 Qualité | fait | lint, types, 70 tests Vitest, 16 tests Playwright, build de production |
| 6 Mise en production | prêt, non déployé | CI `.github/workflows/ci.yml` écrite mais pas encore exécutée sur GitHub |
| 7 Documentation | fait | `README.md` (configuration, déploiement, liste avant vrais paiements) |
| 8 Maintenance | à faire | après la mise en ligne |

## Incréments

| # | Incrément | Stories | État |
|---|---|---|---|
| 1 | Socle | transverse | fait |
| 2 | Vitrine | US-01 à US-04 | fait |
| 3 | Achat invité | US-05 à US-08 | fait (Stripe simulé dans les tests) |
| 4 | Livraison par e-mail | US-09, US-10 | fait (Resend simulé dans les tests) |
| 5 | Espace vendeur | US-11 à US-15, US-22 | fait (connexion Google réelle non testée) |
| 6 | Ventes | US-16, US-17, US-24 | fait |
| 7 | Espace lecteur | US-18 à US-21 | fait |
| 8 | Conformité | US-23 | fait, médiateur de la consommation à ajouter |
| 9 | Finition | transverse | fait, sauf déploiement |

## Vérifications exécutées le 2026-12-01

| Commande | Résultat |
|---|---|
| `npm run lint` | 0 erreur, 0 avertissement |
| `npm run typecheck` | 0 erreur |
| `npm run test` | 70 tests passés (28 unitaires, 42 d'intégration contre le Supabase local) |
| `npm run test:e2e` | 16 tests passés (Chromium, téléphone Pixel 7 et ordinateur) |
| `npm run build` | réussi, 23 pages |

Contrôle de la garde anti-doublon : en la retirant volontairement, 2 tests échouent (double
webhook, webhooks simultanés). Elle est rétablie.

## Reste à vérifier avec de vrais identifiants

- Paiement sur la vraie page Stripe Checkout (carte de test), case de renonciation comprise.
- Réception du webhook envoyé par Stripe (Stripe CLI en local, puis webhook en ligne).
- Réception de l'e-mail Resend et rendu dans Gmail, Apple Mail et Outlook.
- Connexion Google réelle, puis rattachement d'un achat invité.
- Message dans les vrais navigateurs de TikTok et Instagram (testé avec leurs signatures).

## Décisions ouvertes

- Aucune. Points à trancher avant les vrais paiements : `README.md`, section 8.

## Blocages

- Aucun.

## Journal de session

- 2026-12-01 : plan validé. Supabase local sous Docker. Incréments 1 à 9 réalisés : schéma et
  RLS, vitrine, achat, webhook idempotent, livraison e-mail, espace vendeur avec envoi direct
  des fichiers, ventes et renvoi, bibliothèque et rattachement des achats invités, pages
  légales, SEO, tests, CI, README.
- 2026-12-01 : cadrage, user stories, plan, risques, tâches manuelles.
