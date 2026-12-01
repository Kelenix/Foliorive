# Où en est Foliorive ?

Mis à jour le 1er décembre 2026.

## En un coup d'œil

**Avancement global : 75 %**

`███████████████░░░░░` 75 %

- ✅ **Fait** : la boutique (nouveau design) et l'administration complète sont construites et testées sur ton ordinateur.
- 🟡 **En attente de toi** : tes comptes Stripe, Resend, Google (et Anthropic si tu veux l'assistant IA), et le VPS Hostinger.
- ⬜ **Pas commencé** : la mise en ligne et les premiers vrais paiements.

## Les étapes

| | Étape | Avancement | Ce qu'il reste |
|---|---|---|---|
| ✅ | 1. Comprendre ton besoin, faire le plan | `██████████` 100 % | rien |
| ✅ | 2. Vitrine (accueil, boutique, fiches) avec le nouveau design | `██████████` 100 % | rien |
| 🟡 | 3. Paiement Stripe et envoi du livre par e-mail | `████████░░` 80 % | tester avec tes comptes Stripe et Resend |
| ✅ | 4. Administration : vue d'ensemble, ebooks, utilisateurs, revenus, provenance, état du système, journal, profil | `██████████` 100 % | rien |
| ✅ | 5. Promotions (prix promo, dates, ancien prix barré) | `██████████` 100 % | rien |
| 🟡 | 6. Assistant d'écriture IA | `████████░░` 80 % | ajouter ta clé Anthropic pour l'essayer |
| 🟡 | 7. Connexion (Google ou code par e-mail) et « Ma bibliothèque » | `█████████░` 95 % | tester la vraie connexion Google ; le code par e-mail marche déjà |
| 🟡 | 8. Pages légales | `█████████░` 90 % | ajouter ton médiateur de la consommation |
| ✅ | 9. Tests automatiques | `██████████` 100 % | rien |
| 🟡 | 10. Préparer la mise en ligne sur ton VPS Hostinger | `██████░░░░` 60 % | louer le VPS, puis installer (README, section 6) |
| ⬜ | 11. Mise en ligne | `░░░░░░░░░░` 0 % | après l'étape 10 |
| ⬜ | 12. Premiers vrais paiements | `░░░░░░░░░░` 0 % | liste de contrôle du README, section 8 |

## À essayer tout de suite sur ton ordinateur

- La boutique : http://localhost:3000
- Te connecter : « Se connecter » en haut de la page, ton adresse e-mail, « Recevoir un code ».
  Le code arrive dans Mailpit : http://127.0.0.1:54324 (sur ton ordinateur, aucun vrai e-mail ne part).
  Ton compte est vendeur (« Ma boutique ») et administrateur : le lien « Administration » apparaît en haut.

## À faire de ton côté, dans l'ordre

1. ⬜ Créer ton compte **Stripe** en mode test et mettre ta clé dans `.env.local` (README, section 3). Je teste alors un vrai paiement.
2. ⬜ Créer ton compte **Resend** (README, section 5).
3. ⬜ Facultatif : créer une clé **Anthropic** pour l'assistant d'écriture (README, section 2).
4. ⬜ Louer le **VPS Hostinger** et préparer ton domaine (README, section 6).
5. ⬜ Créer l'accès **Google** (README, section 4), mettre en ligne, créer ton compte vendeur et administrateur (README, section 7).

Le détail : `docs/manual-tasks.md`.

## Preuves de vérification (1er décembre 2026)

- ✅ 87 tests automatiques réussis : règles d'accès, paiement au prix promo, webhook en double, e-mail en échec, téléchargements, compteur de visites, chiffres du tableau de bord.
- ✅ 21 tests dans un vrai navigateur, sur téléphone et sur ordinateur : vitrine, achat, connexion par code, bibliothèque, menu d'administration selon le rôle, promotion de bout en bout.
- ✅ Vérification du code (lint, types) sans erreur, build de production réussi.

## Historique

- 1er déc. : extrait gratuit (« Lire un extrait gratuit » sur la fiche, envoyé depuis la page de l'ebook).
- 1er déc. : page boutique modernisée (bannière à changer dans Profil, ebook à la une, bouton Partager) ; gestion des utilisateurs avec fiche détaillée ; promotions programmées signalées dans l'administration ; résumé de l'ebook sur toute la largeur.
- 1er déc. : vraie page de connexion (Google ou code à 6 chiffres par e-mail, y compris dans TikTok et Instagram), bouton « Se connecter » dans l'en-tête.
- 1er déc. : nouveau design de la boutique ; administration avec menu latéral (vue d'ensemble, ebooks, utilisateurs, revenus et paiements, intelligence artificielle, provenance, état du système, journal, profil) ; promotions ; mesure des visites sans cookie ; ton compte local créé.
- 1er déc. : hébergement passé sur un VPS Hostinger, connexion locale à l'espace vendeur.
- 1er déc. : boutique complète construite et testée, plan validé.
