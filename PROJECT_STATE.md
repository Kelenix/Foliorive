# Où en est Foliorive ?

Mis à jour le 1er décembre 2026.

## En un coup d'œil

**Avancement global : 70 %**

`██████████████░░░░░░` 70 %

- ✅ **Fait** : la boutique est construite et testée sur ton ordinateur.
- 🟡 **En attente de toi** : tes comptes Stripe, Resend et Google, et le VPS Hostinger.
- ⬜ **Pas commencé** : la mise en ligne et les premiers vrais paiements.

## Les étapes

| | Étape | Avancement | Ce qu'il reste |
|---|---|---|---|
| ✅ | 1. Comprendre ton besoin, faire le plan | `██████████` 100 % | rien |
| ✅ | 2. Vitrine : accueil, page boutique, fiches ebook | `██████████` 100 % | rien |
| 🟡 | 3. Paiement Stripe et envoi du livre par e-mail | `████████░░` 80 % | tester avec ton compte Stripe et ton compte Resend |
| 🟡 | 4. Espace vendeur et « Ma bibliothèque » | `█████████░` 90 % | tester la vraie connexion Google |
| 🟡 | 5. Pages légales (mentions, CGV, confidentialité) | `█████████░` 90 % | ajouter ton médiateur de la consommation |
| ✅ | 6. Tests automatiques | `██████████` 100 % | rien |
| 🟡 | 7. Préparer la mise en ligne sur ton VPS Hostinger | `██████░░░░` 60 % | louer le VPS, puis installer (README, section 6) |
| ⬜ | 8. Mise en ligne | `░░░░░░░░░░` 0 % | après l'étape 7 |
| ⬜ | 9. Premiers vrais paiements | `░░░░░░░░░░` 0 % | liste de contrôle du README, section 8 |

## À faire de ton côté, dans l'ordre

1. ⬜ Créer ton compte **Stripe** en mode test et mettre ta clé dans `.env.local` (README, section 3).
   Dis-le-moi : je teste un vrai paiement de bout en bout.
2. ⬜ Créer ton compte **Resend** (README, section 5).
3. ⬜ Louer le **VPS Hostinger** et préparer ton domaine (README, section 6, étape 1).
4. ⬜ Créer l'accès **Google** pour la connexion (README, section 4).
5. ⬜ Mettre en ligne, puis créer ton compte vendeur (README, sections 6 et 7).

Le détail de chaque tâche : `docs/manual-tasks.md`.

## À essayer tout de suite sur ton ordinateur

- La boutique : lance `npm run dev`, puis ouvre http://localhost:3000
- Ton espace vendeur : lance `npm run connexion:locale`, puis ouvre le lien affiché.

## Preuves de vérification (1er décembre 2026)

- ✅ 70 tests automatiques réussis (règles d'accès, paiement, webhook en double, e-mail en échec, téléchargements).
- ✅ 18 tests dans un vrai navigateur, sur téléphone et sur ordinateur.
- ✅ Vérification du code (lint, types) sans erreur, build de production réussi.

## Historique

- 1er déc. : hébergement passé sur un VPS Hostinger (fichiers Docker prêts), connexion locale à
  l'espace vendeur, lien « Espace vendeur » en bas de page, ce tableau de bord simplifié. Image Docker testée.
- 1er déc. : boutique complète construite et testée.
- 1er déc. : plan validé.
