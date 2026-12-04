# Où en est Foliorive ?

Mis à jour le 4 décembre 2026.

## En un coup d'œil

**Avancement global : 90 %**

`██████████████████░░` 90 %

- ✅ **Fait** : la boutique est en ligne sur https://foliorive.com (HTTPS, sauvegardes chaque nuit), paiements en mode réel depuis le 4 déc.
- 🟡 **En attente de toi** : ton profil et tes ebooks dans l'administration, ton compte Google (et Anthropic si tu veux l'assistant IA).
- 🟡 **En cours** : les premiers vrais paiements. Stripe est en mode réel (4 déc.) ; restent le médiateur, la TVA, l'adresse des CGV dans Stripe et le remboursement de l'achat réel de 1 € (achat réussi le 4 déc.).

## Les étapes

| | Étape | Avancement | Ce qu'il reste |
|---|---|---|---|
| ✅ | 1. Comprendre ton besoin, faire le plan | `██████████` 100 % | rien |
| ✅ | 2. Vitrine (accueil, boutique, fiches avec « Ce que tu vas apprendre », avis des lecteurs) avec le nouveau design | `██████████` 100 % | rien |
| ✅ | 3. Paiement Stripe et envoi du livre par e-mail | `██████████` 100 % | rien en local ; en ligne, le domaine d'envoi (tâche T4) |
| ✅ | 4. Administration : vue d'ensemble, ebooks, avis des lecteurs, utilisateurs, revenus, provenance, état du système, journal, profil | `██████████` 100 % | rien |
| ✅ | 5. Promotions (prix promo, dates, ancien prix barré) | `██████████` 100 % | rien |
| 🟡 | 6. Assistant d'écriture IA | `████████░░` 80 % | ajouter ta clé Anthropic pour l'essayer |
| 🟡 | 7. Connexion (Google ou code par e-mail) et « Ma bibliothèque » | `█████████░` 95 % | tester la vraie connexion Google ; le code par e-mail marche déjà |
| 🟡 | 8. Pages légales | `█████████░` 90 % | ajouter ton médiateur de la consommation |
| ✅ | 9. Tests automatiques | `██████████` 100 % | rien |
| ✅ | 10. Préparer la mise en ligne sur ton VPS Hostinger | `██████████` 100 % | rien : installé à côté de tes autres sites, sans y toucher ; mise à jour automatique depuis GitHub |
| 🟡 | 11. Mise en ligne | `█████████░` 90 % | en ligne le 4 déc., ton compte est vendeur et administrateur ; reste ton profil et tes ebooks |
| ⬜ | 12. Premiers vrais paiements | `░░░░░░░░░░` 0 % | liste de contrôle du README, section 8 |

## Se faire connaître (kit d'acquisition)

D'après `docs/kit-acquisition-reutilisable.md`. États : ✅ en place · 🔧 en cours · ⏳ attend une tâche de ta part · 📅 prévu plus tard · ➖ non prévu.

| # | Canal | État | Ce qui est fait ou reste à faire |
|---|---|---|---|
| 4.1 | Mesure par canal et liens `utm_source` | ✅ | visites sans cookie, comptées au premier geste (robots, navigateurs pilotés et passages de l'équipe connectée écartés), source gardée jusqu'à l'achat, pays des visiteurs (estimé par le fuseau horaire) et des acheteurs ; page Provenance avec courbes par jour, canaux d'arrivée et pourcentages ; toute valeur `utm_source` (annuaire, campagne) et tout site d'origine gardés sous leur nom ; période 7 jours, 30 jours, 90 jours ou 12 mois ; « Ne pas me pister » respecté ; compteurs effacés après 25 mois |
| 4.2 | Google Search Console | ⏳ | le jour de la mise en ligne (tâche T10) |
| 4.3 | Bing Webmaster Tools | ⏳ | le jour de la mise en ligne (tâche T10) |
| 4.4 | Plan du site | ✅ | accueil, ebooks, catégories non vides, toutes les boutiques, pages d'information ; vérifié par un test |
| 4.5 | `robots.txt` et `noindex` | ✅ | seules les routes techniques sont bloquées ; pages privées en `noindex` |
| 4.6 | Adresses canoniques | ✅ | sur toutes les pages publiques ; pas de `hreflang` (site en français seulement) |
| 4.7 | Données structurées et nom du site | ✅ | accueil (Foliorive, site, éditeur), fiche ebook (livre, catégorie, mots-clés, prix du jour, note des lecteurs, fil d'Ariane), pages de catégorie (liste d'ebooks), questions fréquentes ; domaine écrit dans le pied de page |
| 4.8 | Aperçu de partage | ✅ | image 1200 × 630 : Foliorive pour l'accueil, couverture, titre et prix pour chaque ebook |
| 4.9 | Performance et accessibilité | ✅ | test sur 4 largeurs (375 à 1440 px), aucun débordement ; ⏳ Lighthouse sur le vrai domaine après la mise en ligne |
| 4.10 | Articles de conseils | 📅 | semaines 1 à 4, après une étude de mots-clés |
| 4.11 | Page vitrine | ✅ | catalogue de l'accueil et pages boutique |
| 4.12 | Outil gratuit sans compte | ➖ | l'extrait gratuit joue ce rôle |
| 4.13 | Liens dans l'en-tête et le pied de page | ✅ | « Questions fréquentes » et « À propos » ajoutés au pied de page |
| 4.14 | Assistants IA | ✅ | `/llms.txt` tiré du catalogue, page « Questions fréquentes », page « À propos » (qui, comment, IA) |
| 4.15 | Mention de la marque sur le gratuit | 📅 | mention « Extrait offert par Foliorive » sur les extraits PDF |
| 4.16 | Connexion avec Google | ⏳ | code prêt, bouton coupé avec `GOOGLE_AUTH_ENABLED=false` ; tes identifiants Google (T2) |
| 4.17 | Annuaires et avis | 📅 | après la mise en ligne, textes préparés à l'avance |
| 4.18 | Product Hunt | ➖ | public francophone, peu tourné vers la tech |
| 4.19 | E-mails | ⏳ | domaine vérifié chez Resend et offre payante avant un lancement (T4) ; plafond d'e-mails de connexion documenté |
| 4.20 | Publicité payante | 📅 | quand la page Provenance dira ce que rapporte un visiteur |
| 4.21 | Publicités sur le site | ➖ | une boutique vend ses ebooks, des publicités feraient fuir les acheteurs |

Revue chaque lundi après la mise en ligne : tâche T11.

## À essayer tout de suite sur ton ordinateur

- La boutique : http://localhost:3000
- Te connecter : « Se connecter » en haut de la page, ton adresse e-mail, « Recevoir un code ».
  Le code arrive dans Mailpit : http://127.0.0.1:54324 (sur ton ordinateur, aucun vrai e-mail ne part).
  Ton compte est vendeur (« Ma boutique ») et administrateur : le lien « Administration » apparaît en haut.

## À faire de ton côté, dans l'ordre

1. ✅ Compte **Stripe** en mode test : bac à sable « Foliorive », clé et webhook dans `.env.local`, paiement de test réussi le 4 déc.
2. 🟡 **Resend** : clé « Foliorive (local) » en place, e-mail de livraison reçu le 4 déc. ; reste à vérifier le domaine de Foliorive (README, section 5), le jour où tu l'as.
3. ⬜ Facultatif : créer une clé **Anthropic** pour l'assistant d'écriture (README, section 2).
4. ✅ **VPS Hostinger** et domaine : foliorive.com en ligne le 4 déc. (README, section 6, « VPS partagé »).
5. 🟡 Compte lionelkelenix@gmail.com vendeur et administrateur (fait le 4 déc.) ; reste à compléter Profil (bio, photo, informations légales) sur https://foliorive.com/admin, puis créer l'accès **Google** (README, section 4).

Le détail : `docs/manual-tasks.md`.

## Preuves de vérification (1er décembre 2026, après « Ce que tu vas apprendre »)

- ✅ 131 tests automatiques réussis (4 déc.) : paiements abandonnés (fermés, rattrapés s'ils sont payés, intacts si Stripe ne répond pas), liens courts (chacun ne gère que les siens, compteur protégé), extrait limité aux 3 premières pages, règles d'accès, points « Ce que tu vas apprendre » et nombre de pages limités en base, avis réservés aux acheteurs (un seul par ebook, personne ne touche à l'avis d'un autre, avis masqué invisible), paiement au prix promo, webhook en double, e-mail en échec, téléchargements, mesure des visites, liens vers les réseaux.
- ✅ 40 tests dans un vrai navigateur, sur téléphone et sur ordinateur : rond du compte, liens courts, vitrine, « Ce que tu vas apprendre » et nombre de pages, achat, connexion par code, bibliothèque, avis (publier, corriger, masquer), administration, promotions, bannière, extrait gratuit, réseaux, plan du site, données structurées, aucun débordement sur 4 largeurs.
- ✅ Vérification du code (lint, types) sans erreur, build de production réussi.

## Historique

- 4 déc. : Stripe en mode réel. Clé secrète live et webhook live (5 événements, vers https://foliorive.com/api/stripe/webhook) placés dans `deploy/.env` du VPS ; « État du système » indique « Mode réel ». Premier achat réel réussi : « 28 jours pour bien manger sans se priver » à 1,00 €, page de confirmation et téléchargement, vente visible dans Revenus.
- 4 déc. : paiements abandonnés fermés au bout de 35 minutes (page Stripe qui expire, plus vérification auprès de Stripe à l'ouverture de l'Espace vendeur). Les paiements en cours n'apparaissent plus dans « Toutes » ni dans les dernières ventes, et l'alerte ne signale plus que les vrais blocages.
- 4 déc. : Espace vendeur, le compte (adresse, retour au site, déconnexion) passe dans un rond en haut à droite. Étoiles du formulaire d'avis rattachées à leur case (le clic sur téléphone tombait à côté, ce qui bloquait la mise en ligne).

- 4 déc. : liens courts. Dans l'Espace vendeur, la page « Liens courts » crée des liens comme foliorive.com/ig, vers la boutique ou un ebook, pour un réseau choisi (Instagram, TikTok…). Chaque lien compte ses clics (sans les robots ni les aperçus de liens), et les visites apparaissent sous le nom du réseau dans Provenance. Fiche ebook : couverture à la hauteur du texte, posée sur l'image de fond, animée au survol. Textes sur toute la largeur de l'écran dans tout le site.

- 4 déc. : plus d'animations. Au survol, un livre se soulève, s'incline, sa couverture grossit légèrement avec un reflet ; boutiques et catégories se soulèvent aussi. Les sections et les cartes glissent en douceur en entrant dans l'écran (CSS seul, coupé si l'appareil demande moins de mouvement). Bouton de connexion : icône ronde sur téléphone, bouton vert « Se connecter » sur ordinateur.

- 4 déc. : accueil avec ton image de fond (coin de lecture) sur toute la largeur de l'écran, couvertures posées directement sur la scène, plus grandes. Image convertie de 3,4 Mo à 68 Ko.

- 4 déc. : extrait gratuit protégé. Il ne contient plus que les 3 premières pages du PDF, découpées par le site (« Créer l'extrait » dans l'administration, plus d'envoi de fichier). Le PDF est envoyé directement par le site, sans lien vers le fichier stocké, et recoupé à 3 pages à chaque envoi : les extraits déjà en ligne sont donc protégés eux aussi. Les extraits EPUB sont retirés.

- 4 déc. : ouverture de l'accueil en plein écran (fond sur toute la largeur, nombre d'ebooks disponibles, texte qui apparaît en douceur, couvertures qui flottent et se soulèvent au survol, lien « Découvrir le catalogue »). Animations coupées si l'appareil demande moins de mouvement.

- 4 déc. : pages publiques moins vides. Contenu plus large (jusqu'à 1 280 px au lieu de 1 152), écarts entre sections réduits, titre de l'accueil sur deux lignes au lieu de trois. Fiche ebook : résumé sur toute la largeur avec un encadré « En bref » à côté (catégorie, format, auteur, boutique, mots-clés), « de l'auteur » masqué quand il répète le nom de la boutique, couverture limitée sur tablette. Page boutique : bannière moins haute, présentation plus large. 118 tests automatiques et 38 tests dans un navigateur réussis.

- 4 déc. : catégorie (obligatoire pour publier) et mots-clés sur chaque ebook. Pages publiques par catégorie (`/categories/romans`…), liées depuis l'accueil et ajoutées au plan du site ; catégorie et mots-clés dans les données lues par Google.
- 4 déc. : mise en ligne automatique. Chaque envoi sur GitHub lance les vérifications (lint, types, tests, build, tests dans un navigateur) puis, si tout est vert, met le site à jour sur le VPS (nouvelles migrations comprises). La CI, en échec depuis le 1er déc., est corrigée.
- 4 déc. : visites filtrées : une visite compte au premier geste (souris, toucher, clavier, défilement), les navigateurs pilotés par un programme et tes passages connecté en vendeur ou administrateur ne comptent plus. Les 14 visites du 4 déc. (surtout des robots et toi) remises à zéro.
- 4 déc. : mise en ligne sur https://foliorive.com, sur le VPS Hostinger, à côté de Mon CV en 30 Secondes et OCD Live sans les toucher. Supabase séparé, HTTPS Let's Encrypt (foliorive.com, www, api), webhook Stripe du bac à sable vers le site, sauvegarde de la base et des fichiers chaque nuit. E-mails envoyés depuis foliorive@kelenix.com. Compte lionelkelenix@gmail.com vendeur (boutique « Foliorive ») et administrateur.
- 4 déc. : Resend branché en local (clé dédiée « Foliorive (local) », expéditeur de test `onboarding@resend.dev`) ; nouvel achat de test : commande payée, e-mail de livraison « envoyé » et reçu par Resend comme « délivré ».
- 4 déc. : Stripe branché en mode test dans un bac à sable « Foliorive » séparé de ton autre projet ; achat de bout en bout vérifié (paiement par carte de test, webhook reçu, commande payée, ebook téléchargeable). Sans clé Resend, l'e-mail est noté « échec » comme prévu.
- 1er déc. : bloc « Ce que tu vas apprendre » (jusqu'à 8 points avec une coche) et nombre de pages sur la fiche, à remplir dans la page de l'ebook ; la fiche à remplir (`docs/fiche-ebook.md`) les présente.
- 1er déc. : avis des lecteurs. Seuls les acheteurs peuvent noter et commenter (« Achat vérifié »). La note moyenne s'affiche sur les cartes, la fiche et dans Google. L'administrateur peut masquer un avis pour une raison que son auteur voit. Lien « Donner mon avis » dans « Ma bibliothèque ».
- 1er déc. : commande « npm run enregistrer » (ajout, commit et envoi sur GitHub en une fois) ; tout commit contenant une clé secrète est refusé.
- 1er déc. : page Provenance détaillée (visites et ventes par jour, canaux d'arrivée, principales sources, pays des visiteurs et des acheteurs, en pourcentages).
- 1er déc. : kit d'acquisition mis en place (plan du site, robots.txt, données structurées, images de partage, questions fréquentes, à propos, llms.txt, mesure par canal ouverte aux annuaires et campagnes, période au choix, effacement après 25 mois).
- 1er déc. : liens vers tes réseaux sur la page boutique (Profil, « Tes réseaux ») ; les formulaires gardent la saisie en cas d'erreur.
- 1er déc. : extrait gratuit (« Lire un extrait gratuit » sur la fiche, envoyé depuis la page de l'ebook).
- 1er déc. : page boutique modernisée (bannière à changer dans Profil, ebook à la une, bouton Partager) ; gestion des utilisateurs avec fiche détaillée ; promotions programmées signalées dans l'administration ; résumé de l'ebook sur toute la largeur.
- 1er déc. : vraie page de connexion (Google ou code à 6 chiffres par e-mail, y compris dans TikTok et Instagram), bouton « Se connecter » dans l'en-tête.
- 1er déc. : nouveau design de la boutique ; administration avec menu latéral (vue d'ensemble, ebooks, utilisateurs, revenus et paiements, intelligence artificielle, provenance, état du système, journal, profil) ; promotions ; mesure des visites sans cookie ; ton compte local créé.
- 1er déc. : hébergement passé sur un VPS Hostinger, connexion locale à l'espace vendeur.
- 1er déc. : boutique complète construite et testée, plan validé.
