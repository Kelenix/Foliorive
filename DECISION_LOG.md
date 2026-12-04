# Journal de décisions

Chaque décision prise en autonomie : contexte, décision, alternatives écartées, conséquences.
Statut « Proposé » tant que le plan n'est pas validé pour les choix qui touchent au produit.
Le plus récent en haut.

---

## ADR-044 Paiements abandonnés fermés au bout de 35 minutes

- **Date** : 2026-12-04 · **Statut** : Accepté · **Rôle** : backend-engineer
- **Contexte** : chaque clic sur « Acheter » crée une commande « en attente ». Si l'acheteur quitte la page Stripe, la commande restait « en attente » 24 h (durée par défaut chez Stripe), et pour toujours si Stripe ne prévenait pas le site (sessions de test après le passage en mode réel). Ces lignes encombraient les ventes et déclenchaient l'alerte « paiements sans confirmation ».
- **Décision** : la page de paiement Stripe expire après 35 minutes (`expires_at`, minimum Stripe 30 min). Le webhook `checkout.session.expired` passe la commande en « expirée ». En plus, à l'ouverture du tableau de bord, de Revenus et d'État du système, `closeAbandonedCheckouts` interroge Stripe pour les commandes encore « en attente » après 35 min (20 au plus par passage) : session expirée ou inconnue → « expirée » ; payée → commande finalisée, ce qui rattrape un webhook perdu ; encore ouverte → inchangée. Une erreur Stripe ne bloque jamais la page. Le filtre « Toutes » et les dernières ventes du tableau de bord ne montrent plus les paiements en cours, visibles seulement sous « En attente ».
- **Alternatives écartées** : supprimer les commandes abandonnées (on perd la trace des tentatives) ; les passer en « expirée » à l'aveugle après un délai (une commande payée dont le webhook est en retard serait fermée à tort) ; tâche planifiée sur le VPS (plus de pièces à maintenir pour un besoin qui ne compte qu'à l'affichage).
- **Conséquences** : l'alerte « paiements sans confirmation » ne signale plus que de vrais problèmes (Stripe injoignable ou webhook en panne). Les commandes expirées restent en base, invisibles dans les listes.

## ADR-043 Liens courts foliorive.com/<mot>, gérés par chaque vendeur

- **Date** : 2026-12-04 · **Statut** : Accepté · **Rôle** : backend-engineer
- **Contexte** : les liens à mettre dans une bio Instagram ou TikTok étaient longs (`/boutique/lebonchoix?utm_source=instagram`), donc peu lisibles et difficiles à recopier.
- **Décision** : table `short_links` (mot unique, vendeur, ebook facultatif, réseau, compteur de clics), protégée par la RLS : le vendeur ne voit, ne crée et ne supprime que ses liens, et seulement vers ses ebooks ; personne ne modifie le compteur. Route `/[code]` à la racine du site : les pages du site passent avant elle, les mots qu'elles utilisent sont refusés à la création, un mot inconnu donne la page « introuvable ». La redirection (307, `noindex`) ajoute `utm_source`, donc la page Provenance compte la visite sans rien changer à la mesure. La fonction `follow_short_link`, réservée au serveur, compte le clic, sauf pour les robots et les aperçus de liens, et renvoie vers la boutique si l'ebook n'est plus publié. Page « Liens courts » dans l'Espace vendeur.
- **Alternatives écartées** : raccourcisseur externe (bit.ly : le nom du site disparaît du lien, et le service tiers voit les clics) ; préfixe `/l/` (lien plus long, sans gain réel) ; redirections figées dans la configuration (chaque nouveau lien demanderait une mise en ligne).
- **Conséquences** : un mot pris par un vendeur ne l'est plus pour les autres, c'est le premier arrivé qui l'obtient. Une future page du site au même nom qu'un lien existant masquerait ce lien : la liste des mots réservés est à compléter en même temps que la page.

## ADR-042 Extrait gratuit limité aux 3 premières pages, fabriqué par le site

- **Date** : 2026-12-04 · **Statut** : Accepté · **Rôle** : security-engineer
- **Contexte** : l'extrait était un fichier envoyé par le vendeur et servi tel quel par un lien signé. Un livre entier envoyé comme extrait devenait téléchargeable gratuitement, depuis le lecteur PDF du navigateur ou l'inspecteur.
- **Décision** : le vendeur n'envoie plus d'extrait. Le bouton « Créer l'extrait » prend les 3 premières pages du PDF du livre (pdf-lib, licence MIT) et enregistre un nouveau PDF reconstruit page par page, sans le reste du livre ni ses pièces jointes. Il est refait à chaque nouveau PDF. `/api/extrait` envoie lui-même le PDF (aucun lien vers le stockage) et le recoupe à 3 pages à chaque envoi, ce qui couvre aussi les extraits enregistrés avant cette règle. Les extraits EPUB sont retirés (migration), un EPUB ne se découpant pas en pages.
- **Alternatives écartées** : lecteur page par page en images (plus lourd, n'empêche pas les captures d'écran) ; limite de pages contrôlée à l'envoi par le vendeur (le vendeur doit préparer un fichier, et le contrôle peut être contourné).
- **Conséquences** : 3 pages sont lisibles et enregistrables par tous, c'est le but d'un extrait ; le reste du livre ne sort que par l'achat. Un ebook vendu seulement en EPUB n'a pas d'extrait. Les anciens fichiers EPUB d'extrait restent dans le stockage, sans aucun lien vers eux.

## ADR-041 Catégories communes et mots-clés libres sur chaque ebook

- **Date** : 2026-12-04 · **Statut** : Accepté (demande de l'utilisateur) · **Rôle** : backend-engineer, seo-specialist
- **Contexte** : mieux référencer les ebooks et préparer une vitrine ouverte à plusieurs vendeurs.
- **Décision** : table `categories` commune à la plateforme (22 catégories, lisible par tous, modifiable seulement par migration) ; un ebook a une catégorie, **obligatoire pour publier** ; jusqu'à 15 mots-clés en minuscules, sans doublon (contrainte en base). Saisie en étiquettes (virgule, Entrée ou « Ajouter »). Page publique `/categories/<slug>` (titre, description, liste des ebooks, données structurées CollectionPage et fil d'Ariane, visites comptées), liens depuis l'accueil, plan du site et `llms.txt` ; une catégorie vide n'est pas indexée. Sur la fiche : catégorie dans le fil d'Ariane, mots-clés affichés, `genre` et `keywords` dans les données structurées, balise `keywords`.
- **Alternatives écartées** : catégories créées librement par chaque vendeur (doublons et fautes, rangement incohérent entre vendeurs) ; plusieurs catégories par ebook (pages de catégorie qui se répètent) ; une page par mot-clé (beaucoup de pages presque vides, mal vues par Google).
- **Conséquences** : un ebook déjà publié sans catégorie reste en ligne, mais doit en recevoir une à sa prochaine modification. Ajouter ou renommer une catégorie passe par une migration (une page d'administration pourra venir quand plusieurs vendeurs seront là).

## ADR-040 Mise en ligne automatique par GitHub Actions

- **Date** : 2026-12-04 · **Statut** : Accepté (demande de l'utilisateur) · **Rôle** : devops-engineer
- **Contexte** : la mise en ligne se faisait à la main depuis l'ordinateur ; la CI échouait depuis le 1er déc. (tests de bout en bout : catalogue construit avant les données de démo, Mailpit coupé, deux tests trop pressés ou trop larges, un test du raccourci de connexion locale lancé contre le serveur de production).
- **Décision** : CI corrigée ; nouveau job `deployer` qui ne part que si `verifier` est vert sur `main`. Il envoie `git archive` par SSH au script `/usr/local/bin/foliorive-deploy`, qui applique les nouvelles migrations (liste dans `/opt/foliorive/.migrations-appliquees`), reconstruit l'image et vérifie que le site répond. Clé SSH dédiée, limitée par une commande imposée à ce seul script ; adresse, clé et empreinte du serveur dans les secrets du dépôt (public).
- **Alternatives écartées** : image construite par GitHub et poussée dans un registre (registre à gérer, variables `NEXT_PUBLIC_*` à dupliquer) ; action SSH tierce (dépendance de plus pour trois lignes de shell) ; clé root sans restriction (trop de pouvoir si elle fuit).
- **Conséquences** : un envoi sur `main` met en ligne en une dizaine de minutes. Une migration qui échoue arrête la mise en ligne avant la reconstruction. Une migration doit rester compatible avec la version encore en service pendant la reconstruction (ajouts plutôt que suppressions).

## ADR-039 Visites comptées au premier geste, sans robots ni équipe

- **Date** : 2026-12-04 · **Statut** : Accepté (« Oui, filtre-les ») · **Rôle** : backend-engineer
- **Contexte** : le jour de la mise en ligne, 13 visites comptées dont environ 7 robots au navigateur réaliste (le filtre par nom de navigateur ne les voyait pas) et plusieurs passages du propriétaire.
- **Décision** : la visite part au premier geste (souris, toucher, clavier, défilement), une seule fois par page ; les navigateurs pilotés (`navigator.webdriver`) ne comptent pas ; `/api/visite` ignore un vendeur ou un administrateur connecté (session vérifiée seulement si un cookie de connexion existe). Toujours aucun cookie de mesure ni adresse IP. Visites du 4 déc. remises à zéro en production.
- **Alternatives écartées** : liste d'adresses IP de robots (donnée personnelle, à tenir à jour) ; outil de mesure externe (cookies, bannière).
- **Conséquences** : un visiteur qui repart sans aucun geste n'est plus compté (chiffres un peu plus bas, mais fiables). Un robot qui simule des gestes reste possible, mais rare.

## ADR-038 E-mails envoyés depuis foliorive@kelenix.com

- **Date** : 2026-12-04 · **Statut** : Accepté (choix de l'utilisateur) · **Rôle** : devops-engineer
- **Contexte** : l'offre gratuite de Resend est limitée à 3 domaines, déjà pris (cv30secondes.com, ponctio.com, kelenix.com). Sans domaine vérifié, Resend n'envoie qu'à l'adresse du compte.
- **Décision** : expéditeur `Foliorive <foliorive@kelenix.com>` pour les liens de téléchargement (`EMAIL_FROM`) et les codes de connexion (`SMTP_ADMIN_EMAIL` du Supabase de Foliorive). Aucun changement DNS.
- **Alternatives écartées** : offre Resend Pro à 20 $/mois pour vérifier foliorive.com (refusée pour l'instant).
- **Conséquences** : les acheteurs voient une adresse kelenix.com ; la réputation d'envoi est partagée avec Kelenix. Pour passer à `bonjour@foliorive.com` plus tard : offre Pro, ajout du domaine et de ses enregistrements DNS, puis changer ces deux réglages.

## ADR-037 Mise en ligne sur le VPS partagé, derrière son nginx

- **Date** : 2026-12-04 · **Statut** : Accepté (demande de l'utilisateur : « ne rien toucher des autres sites ») · **Rôle** : devops-engineer
- **Contexte** : le VPS Hostinger (2 processeurs, 8 Go) fait déjà tourner Mon CV en 30 Secondes et OCD Live. nginx occupe les ports 80 et 443 et gère le HTTPS avec Certbot ; chaque projet a son dossier dans `/opt`, son Supabase et des ports sur 127.0.0.1.
- **Décision** : suivre la même organisation. Supabase de Foliorive séparé (`/opt/supabase-foliorive`, projet Docker `supabase-foliorive`, services db, auth, rest, storage, imgproxy et passerelle seulement), boutique dans `/opt/foliorive` sur 127.0.0.1:3030, nouveau fichier nginx et certificat Certbot pour foliorive.com, www et api. Paiements avec le bac à sable Stripe (webhook dédié vers foliorive.com) tant que le vrai compte n'est pas activé. Sauvegarde quotidienne de la base et des fichiers, 14 jours.
- **Alternatives écartées** : Caddy de `deploy/compose.yaml` (ports 80 et 443 déjà pris) ; partager le Supabase d'un autre projet (données mélangées) ; Supabase complet avec Studio, Realtime et Functions (mémoire, inutile à la boutique).
- **Conséquences** : aucune modification des fichiers des autres projets. Tant que le domaine n'est pas vérifié chez Resend, codes de connexion et liens de téléchargement ne partent que vers l'adresse du compte Resend. Les sauvegardes restent sur le même serveur : les instantanés Hostinger complètent.

## ADR-036 Resend en local : clé dédiée sur le compte existant, expéditeur de test

- **Date** : 2026-12-04 · **Statut** : Accepté · **Rôle** : devops-engineer
- **Contexte** : le compte Resend de l'utilisateur sert déjà à d'autres projets (domaines cv30secondes.com, ponctio.com, kelenix.com, six clés). Foliorive n'a pas encore de domaine.
- **Décision** : une clé « Foliorive (local) » limitée à l'envoi ; expéditeur `Foliorive <onboarding@resend.dev>` en local. Resend n'envoie alors qu'à l'adresse du compte, ce qui suffit pour tester la livraison.
- **Alternatives écartées** : envoyer depuis un domaine d'un autre projet (marque et réputation d'envoi mélangées) ; réutiliser une clé existante (impossible de couper Foliorive sans toucher l'autre projet).
- **Conséquences** : avant la mise en ligne, ajouter le domaine de Foliorive chez Resend (SPF, DKIM), créer une clé limitée à ce domaine pour le VPS et régler `EMAIL_FROM` sur ce domaine. La clé locale pourra alors être supprimée.

## ADR-035 Bac à sable Stripe dédié à Foliorive

- **Date** : 2026-12-04 · **Statut** : Accepté (choix de l'utilisateur) · **Rôle** : devops-engineer
- **Contexte** : le compte Stripe de l'utilisateur sert déjà au projet « Mon CV en 30 Secondes », dont la clé de test est en service.
- **Décision** : un bac à sable « Foliorive » vide (rien copié du compte) porte la clé de test et les paiements de test de Foliorive. En local, le relais des webhooks utilise la clé du bac à sable (`stripe listen --api-key`), sans `stripe login`.
- **Alternatives écartées** : réutiliser la clé de test de l'autre projet (paiements mélangés, réglages publics partagés).
- **Conséquences** : le nom affiché sur la page de paiement de test est celui donné par Stripe au bac à sable. Pour les vrais paiements, Foliorive aura son propre compte Stripe activé, avec l'adresse des CGV dans ses informations publiques.

## ADR-034 « Ce que tu vas apprendre » et nombre de pages

- **Date** : 2026-12-01 · **Statut** : Accepté (demande de l'utilisateur) · **Rôle** : product-owner
- **Contexte** : comme chez Gumroad, Payhip ou Stan Store, le visiteur doit voir tout de suite ce qu'il achète.
- **Décision** : le vendeur écrit jusqu'à 8 points (un par ligne, 160 caractères chacun) et, s'il le veut, le nombre de pages. Les points s'affichent avec une coche dans un bloc pleine largeur entre l'achat et le résumé ; le bloc n'apparaît pas s'il n'y a aucun point (roman). Le nombre de pages complète la ligne du format (« Format PDF de 64 pages ») et les données structurées (`numberOfPages`). Les limites sont vérifiées par le serveur et par la base.
- **Alternatives écartées** : compter les pages du PDF automatiquement (peu fiable, et un EPUB n'a pas de pages) ; titre du bloc modifiable (un roman laisse simplement le champ vide).
- **Conséquences** : les ebooks déjà en ligne n'ont pas de points tant que le vendeur ne les remplit pas.

## ADR-033 Avis des lecteurs

- **Date** : 2026-12-01 · **Statut** : Accepté (demande de l'utilisateur) · **Rôle** : product-owner, security-engineer
- **Contexte** : rassurer les nouveaux visiteurs avec les avis d'autres lecteurs, en respectant les règles françaises sur les avis en ligne (article L111-7-2 du Code de la consommation) : dire si les avis sont vérifiés, comment ils sont classés et modérés, ne pas écarter un avis parce qu'il est négatif, prévenir l'auteur d'un avis retiré et lui en donner la raison.
- **Décision** : une note de 1 à 5 et un texte facultatif, un seul avis par acheteur et par ebook, signé d'un prénom ou pseudo choisi par l'auteur. Seul un compte qui a payé l'ebook peut écrire : la règle est en base (RLS), pas seulement dans l'écran. L'avis paraît tout de suite. Seul l'administrateur de la plateforme peut le masquer, pour une raison choisie dans une liste fermée ; l'auteur la voit sur la fiche. S'il corrige son avis, l'avis reparaît. Le vendeur voit les avis de ses ebooks mais ne peut pas les masquer. Le compte de l'auteur n'est jamais lisible publiquement. Note moyenne sur les cartes et dans les données structurées (étoiles possibles dans Google). Règles affichées sous les avis et dans les questions fréquentes.
- **Alternatives écartées** : relecture avant publication (retard, travail pour l'administrateur) ; modération par le vendeur (conflit d'intérêts) ; avis ouverts à tous (faux avis) ; avis de démonstration dans les données de test (de faux avis ne doivent jamais pouvoir partir en ligne).
- **Conséquences** : un avis publié ou masqué met à jour la vitrine aussitôt ; une ligne ajoutée à la main dans la base n'apparaît qu'au bout de quelques minutes (cache).

## ADR-032 Page Provenance détaillée et pays des visiteurs

- **Date** : 2026-12-01 · **Statut** : Accepté (modèle fourni par l'utilisateur) · **Rôle** : ui-ux-designer
- **Contexte** : l'utilisateur veut, comme sur son autre projet, des courbes par jour, les canaux d'arrivée, les principales sources et les pays des visiteurs, avec des pourcentages.
- **Décision** : visites et ventes par jour en courbes lissées ; sources regroupées en canaux (accès direct, moteurs, réseaux sociaux, assistants IA, sites, campagnes) ; totaux calculés en base (`traffic_totals`) pour tenir sur 12 mois. Pays des visiteurs estimé dans le navigateur d'après le fuseau horaire de l'appareil, envoyé avec le signal de visite : ni adresse IP, ni cookie, ni base de géolocalisation à télécharger. Retour depuis Stripe compté en accès direct.
- **Alternatives écartées** : géolocalisation par adresse IP (base à télécharger et à mettre à jour, donnée plus sensible) ; drapeaux (mal affichés sous Windows).
- **Conséquences** : un fuseau peut couvrir plusieurs pays ; la page le dit (« estimé ») et la politique de confidentialité aussi.

## ADR-031 Kit d'acquisition

- **Date** : 2026-12-01 · **Statut** : Accepté (demande de l'utilisateur) · **Rôle** : seo-specialist
- **Contexte** : `docs/kit-acquisition-reutilisable.md` liste 21 canaux ; l'état de chacun est dans `PROJECT_STATE.md`.
- **Décision** : tout ce qui se fait dans le code avant la mise en ligne est en place : plan du site complet, `robots.txt` limité aux routes techniques (une page en `noindex` doit rester lisible), adresses canoniques, données structurées (site, livre avec prix, fil d'Ariane, questions fréquentes), images de partage 1200 × 630 générées sans police ni service externe, pages « Questions fréquentes » et « À propos », `/llms.txt`. La mesure reste sans cookie (ADR-024), mais garde maintenant toute valeur `utm_source` et tout site d'origine sous leur nom, propose une période au choix, respecte « Ne pas me pister » et efface les compteurs après 25 mois.
- **Alternatives écartées** : le comptage dans le proxy avec un cookie de première arrivée proposé par le kit (la mesure par signal de page, sans cookie, est déjà en place et évite toute déclaration de cookie) ; `hreflang` (une seule langue) ; Product Hunt et publicités sur le site (public et modèle inadaptés).
- **Conséquences** : Search Console, Bing, Lighthouse, annuaires et articles attendent la mise en ligne et une étude de mots-clés (tâches T10 et T11).

## ADR-030 Liens vers les réseaux du vendeur

- **Date** : 2026-12-01 · **Statut** : Accepté (choix de l'utilisateur) · **Rôle** : security-engineer
- **Contexte** : la page boutique sert de lien en bio ; les visiteurs doivent pouvoir revenir vers les comptes du vendeur.
- **Décision** : cinq colonnes `sellers.link_*` (TikTok, Instagram, YouTube, Facebook, site web). Le vendeur écrit « @compte » ou colle le lien ; le serveur complète l'adresse et refuse un lien qui n'est pas un profil du bon réseau ; la base n'accepte que des adresses web. Icônes rondes dessinées sur place (aucun script ni image des réseaux), liens ouverts dans un nouvel onglet sans transmettre la page d'origine.
- **Alternatives écartées** : un champ libre unique (liens non vérifiés) ; les boutons officiels des réseaux (scripts tiers et pisteurs).
- **Conséquences** : les formulaires de l'administration gardent maintenant ce qui a été saisi quand un champ est refusé.

## ADR-029 Extrait gratuit

- **Date** : 2026-12-01 · **Statut** : Accepté (choix de l'utilisateur) · **Rôle** : backend-engineer
- **Contexte** : sur les plateformes concurrentes, lire les premières pages avant d'acheter est le premier levier de vente d'un ebook.
- **Décision** : le vendeur envoie son propre extrait (PDF ou EPUB, 20 Mo au maximum) sur la page de l'ebook. Le fichier reste dans l'espace privé des livres ; `/api/extrait?ebook=<adresse>` délivre un lien de 5 minutes, seulement pour un ebook publié qui a un extrait. Le PDF s'ouvre dans le navigateur, l'EPUB se télécharge. Bouton « Lire un extrait gratuit » sous « Acheter l'ebook ».
- **Alternatives écartées** : découper automatiquement les premières pages du livre (impossible proprement pour l'EPUB, et le vendeur choisit mieux ce qui donne envie) ; un lecteur intégré à la page (lourd sur téléphone).
- **Conséquences** : le vendeur prépare l'extrait lui-même ; il peut le remplacer ou le retirer à tout moment.

## ADR-028 Page boutique avec bannière

- **Date** : 2026-12-01 · **Statut** : Accepté (demande de l'utilisateur : page boutique jugée fade, bannière à pouvoir changer) · **Rôle** : ui-ux-designer
- **Contexte** : les plateformes de vente d'ebooks des créateurs (Gumroad, Payhip, Stan Store) ouvrent toutes la page boutique sur une grande image, la photo du vendeur posée dessus, une courte bio, puis les produits en grandes cartes.
- **Décision** : colonne `sellers.banner_path` (lecture publique, modification par le vendeur), envoi depuis Profil comme la photo (5 Mo, JPG, PNG ou WebP, format 3:1). Sans bannière, le fond reprend les couleurs de la dernière couverture, floutée, avec les couvertures au premier plan. En-tête : photo qui chevauche la bannière, nom, nombre d'ebooks, bouton « Partager » (partage natif sur téléphone). Le dernier ebook est mis « à la une » dans une grande carte avec le début du résumé, le prix et « Découvrir l'ebook ».
- **Alternatives écartées** : un thème de couleurs par boutique (plus de réglages pour peu de gain) ; un carrousel (lent sur téléphone, peu lu).
- **Conséquences** : la bannière sert aussi d'image de partage du lien de la boutique.

## ADR-027 Connexion par code à 6 chiffres

- **Date** : 2026-12-01 · **Statut** : Accepté (demande de l'utilisateur : « il n'y a même pas l'interface de connexion ») · **Rôle** : security-engineer
- **Contexte** : seule la connexion Google existait ; elle demande une configuration et Google la refuse dans les navigateurs de TikTok et Instagram, d'où vient une bonne part des visiteurs.
- **Décision** : page `/connexion` en deux colonnes avec « Continuer avec Google », puis une adresse e-mail et « Recevoir un code ». Supabase envoie un code à 6 chiffres valable une heure (`signInWithOtp` puis `verifyOtp`, côté serveur). Le compte est créé au premier code (compte lecteur) ; les achats faits sans compte avec la même adresse sont rattachés. E-mail aux couleurs de la boutique (`public/emails/code-connexion.html`). En local, les e-mails arrivent dans Mailpit ; en ligne, Supabase les envoie par le SMTP de Resend. Une personne déjà connectée qui ouvre `/connexion` va directement à sa bibliothèque. Bouton « Se connecter » dans l'en-tête pour les visiteurs.
- **Alternatives écartées** : lien magique (s'ouvre souvent dans un autre navigateur que celui de TikTok, la session est alors perdue) ; mot de passe (à retenir, à réinitialiser, plus de risques).
- **Conséquences** : la connexion fonctionne partout, même sans Google configuré. Limite Supabase de 30 e-mails par heure en local ; en ligne, la limite et l'expéditeur dépendent du SMTP configuré.

## ADR-026 Direction visuelle

- **Date** : 2026-12-01 · **Statut** : Accepté (le site était jugé fade) · **Rôle** : ui-ux-designer
- **Contexte** : charte imposée (ivoire, encre, vert, pêche, Fraunces, Inter), demande d'une boutique plus vivante.
- **Décision** : les couvertures portent la personnalité. Elles sont présentées comme de vrais livres (dos relié, ombre portée) ; l'accueil ouvre sur une pile de couvertures posées sur un bloc vert, avec le titre de la charte en très grand Fraunces. Le reste reste sobre : panneaux pêche clair, pied de page vert, un seul mouvement au chargement (désactivé si l'utilisateur réduit les animations). Dérivés de la charte ajoutés au thème : pêche clair, vert de survol, fond des cartes, et un vert validé pour les graphiques (#00987E).
- **Alternatives écartées** : cartes génériques identiques avec dégradés ; animations sur chaque section.
- **Conséquences** : les couvertures de qualité comptent beaucoup ; format portrait 2:3 conseillé dans l'administration.

## ADR-025 Assistant d'écriture IA

- **Date** : 2026-12-01 · **Statut** : Accepté (choix de l'utilisateur) · **Rôle** : backend-engineer
- **Contexte** : section « Intelligence artificielle » de l'administration.
- **Décision** : appel unique à l'API Claude (SDK officiel), modèle Claude Opus 5.5 avec effort « low », réponse JSON validée par un schéma (description, 3 accroches, texte de promotion, hashtags). Repli automatique côté Anthropic en cas de refus (`fallbacks: "default"`). Clé `ANTHROPIC_API_KEY` facultative ; le coût de chaque demande est affiché et noté au journal. Aucune donnée client n'est envoyée.
- **Alternatives écartées** : un agent multi-étapes (inutile pour quelques textes) ; un modèle plus petit (choix de coût laissé à l'utilisateur).
- **Conséquences** : quelques centimes par demande ; le vendeur relit avant d'utiliser.

## ADR-024 Provenance sans cookie

- **Date** : 2026-12-01 · **Statut** : Accepté (choix de l'utilisateur) · **Rôle** : security-engineer
- **Contexte** : connaître les sources (TikTok, Instagram…) et les pays des acheteurs sans bandeau de consentement.
- **Décision** : un signal envoyé par la page (`/api/visite`) incrémente un compteur par jour, page et origine (table `traffic_daily`, aucune IP, aucun identifiant, robots ignorés). L'origine de la visite est gardée dans le navigateur le temps de l'onglet (`sessionStorage`) et jointe à la commande. Le pays vient de Stripe (adresse ou carte).
- **Alternatives écartées** : outil d'analyse tiers (cookies, consentement) ; géolocalisation par adresse IP (base de données de géolocalisation à maintenir).
- **Conséquences** : chiffres agrégés, sans parcours individuel. La politique de confidentialité le décrit ; à faire valider lors de la relecture juridique.

## ADR-023 Promotions

- **Date** : 2026-12-01 · **Statut** : Accepté (choix de l'utilisateur) · **Rôle** : database-architect
- **Contexte** : mettre des ebooks en promotion.
- **Décision** : prix promo inférieur au prix normal, dates de début et de fin facultatives (saisies en heure de Paris). Le paiement recalcule toujours le prix au moment de l'achat ; la commande garde le prix normal pour mesurer l'effet des promotions.
- **Alternatives écartées** : codes promo (non retenus par l'utilisateur).
- **Conséquences** : la vitrine, mise en cache, peut afficher le changement de prix avec une minute de retard au début ou à la fin d'une promotion ; le prix payé reste exact.

## ADR-022 Administrateur de la plateforme

- **Date** : 2026-12-01 · **Statut** : Accepté · **Rôle** : security-engineer
- **Contexte** : l'utilisateur administre la plateforme et vend lui-même.
- **Décision** : table `platform_admins`. Un administrateur voit toute la plateforme (utilisateurs, état du système, chiffres de tous les vendeurs) ; un vendeur ne voit que sa boutique. Les lectures de l'administration passent par le serveur après contrôle du rôle ; un compte ne peut ni lire la table des administrateurs des autres, ni s'y ajouter.
- **Alternatives écartées** : e-mail administrateur dans la configuration (ADR-008).
- **Conséquences** : le premier administrateur se crée par une requête SQL documentée, les suivants depuis la page Utilisateurs.

---

## ADR-021 Connexion locale sans Google

- **Date** : 2026-12-01 · **Statut** : Accepté · **Rôle** : backend-engineer
- **Contexte** : sans identifiants Google, impossible d'ouvrir l'espace vendeur sur l'ordinateur pour l'essayer.
- **Décision** : `npm run connexion:locale` affiche un lien à usage unique (généré par l'API d'administration de Supabase) vers `/auth/confirm`. La route refuse toute requête en production ou si Supabase n'est pas celui de l'ordinateur.
- **Alternatives écartées** : formulaire de connexion par e-mail visible sur le site (surface d'attaque inutile en ligne) ; mot de passe vendeur (non demandé).
- **Conséquences** : aucun effet en ligne. La connexion réelle reste Google.

## ADR-020 Hébergement sur un VPS Hostinger

- **Date** : 2026-12-01 · **Statut** : Accepté (demande de l'utilisateur), remplace l'hébergement Vercel prévu par la stack par défaut · **Rôle** : devops-engineer
- **Contexte** : l'utilisateur veut tout héberger sur un VPS Hostinger.
- **Décision** : Supabase auto-hébergé (docker compose officiel) et boutique Next.js en image Docker (sortie `standalone`), derrière Caddy qui gère le HTTPS. Deux domaines : le site et `api.` pour Supabase. Fichiers : `Dockerfile`, `deploy/compose.yaml`, `deploy/Caddyfile`, `deploy/.env.example`.
- **Alternatives écartées** : Vercel et Supabase en ligne (refusés par l'utilisateur) ; Node lancé à la main avec PM2 (redémarrages et mises à jour moins simples que Docker).
- **Conséquences** : un seul coût d'hébergement. Les sauvegardes, les mises à jour de Supabase et le pare-feu sont à la charge de l'exploitant (README, section 6). Les mentions légales et la politique de confidentialité nomment Hostinger.

---

## ADR-019 Page introuvable rendue en streaming

- **Date** : 2026-12-01 · **Statut** : Accepté · **Rôle** : seo-engineer
- **Contexte** : avec Cache Components, les données d'une fiche se chargent dans un bloc Suspense, après l'envoi des en-têtes HTTP.
- **Décision** : une fiche inconnue, un brouillon ou une page d'administration refusée affichent la page « introuvable » avec la balise `noindex`, mais le statut HTTP reste 200.
- **Alternatives écartées** : bloquer tout le rendu pour obtenir un vrai 404 (pages plus lentes pour tous les visiteurs venus de TikTok et Instagram).
- **Conséquences** : les moteurs de recherche n'indexent pas ces pages. Aucune donnée n'est exposée. Les tests vérifient le contenu et la balise, pas le statut.

## ADR-018 Option A pour la rétractation et les pages légales, TVA sans calcul automatique

- **Date** : 2026-12-01 · **Statut** : Accepté (réponse « Q1 » de l'utilisateur) · **Rôle** : product-owner
- **Contexte** : questions Q1 et Q2 du plan.
- **Décision** : case obligatoire dans Stripe Checkout (renonciation au droit de rétractation et acceptation des CGV), pages mentions légales, CGV et confidentialité alimentées par le profil vendeur. Pas de Stripe Tax : le prix saisi est le prix payé, une mention TVA facultative s'affiche dans les CGV.
- **Alternatives écartées** : simple phrase d'information (consentement non exprès) ; Stripe Tax (coût par transaction, non demandé).
- **Conséquences** : l'adresse des CGV doit être renseignée dans Stripe avant le premier paiement de test. Le médiateur de la consommation reste à ajouter avant la mise en ligne.

## ADR-017 Renvoi du lien : nouveau jeton

- **Date** : 2026-12-01 · **Statut** : Accepté · **Rôle** : security-engineer
- **Contexte** : seule l'empreinte du jeton est stockée, le serveur ne peut donc pas renvoyer l'ancien lien.
- **Décision** : « Renvoyer le lien » produit un nouveau jeton qui remplace l'ancien.
- **Alternatives écartées** : jeton chiffré réversible (une clé de plus à protéger) ; table de jetons multiples (plus de code pour un cas rare).
- **Conséquences** : un lien transmis par erreur peut être révoqué par un renvoi. Le client utilise le dernier e-mail reçu.

## ADR-016 Next.js 16 et Cache Components

- **Date** : 2026-12-01 · **Statut** : Accepté · **Rôle** : solution-architect
- **Contexte** : Next.js 16.4 active Cache Components par défaut, et l'option deviendra obligatoire à la prochaine version majeure.
- **Décision** : garder Cache Components. Les lectures publiques (catalogue, boutique, exploitant) sont mises en cache (`use cache`, étiquette `catalog`, durée « minutes ») et invalidées par chaque action vendeur (`updateTag`). Les lectures liées à la session passent par `connection()` et des blocs Suspense. `proxy.ts` remplace l'ancien middleware.
- **Alternatives écartées** : désactiver Cache Components (migration forcée plus tard).
- **Conséquences** : accueil et pages légales pré-rendus. Sur plusieurs serveurs, une modification peut mettre quelques minutes à apparaître partout ; le paiement relit toujours le prix et le statut en base.

## ADR-015 Tests contre le Supabase local (Docker)

- **Date** : 2026-12-01 · **Statut** : Accepté, remplace ADR-010 · **Rôle** : qa-engineer
- **Contexte** : Docker est finalement disponible sur la machine.
- **Décision** : les tests d'intégration et de bout en bout tournent contre le Supabase local complet (Postgres, Auth, Storage). Stripe et Resend sont remplacés par des doubles ; les webhooks sont signés avec la vraie bibliothèque Stripe.
- **Alternatives écartées** : PGlite (simulation partielle d'Auth et sans Storage).
- **Conséquences** : la CI démarre aussi Supabase. Les parcours qui dépendent de Google, Stripe et Resend réels restent à vérifier avec des clés.

## ADR-014 Exploitant de la boutique

- **Date** : 2026-12-01 · **Statut** : Accepté · **Rôle** : product-owner
- **Contexte** : les pages légales doivent nommer l'exploitant ; un seul vendeur au lancement.
- **Décision** : les informations légales sont saisies dans le profil vendeur, et les pages légales affichent celles du premier vendeur créé.
- **Alternatives écartées** : table de réglages dédiée (concept de plus pour un seul vendeur).
- **Conséquences** : à l'ouverture à d'autres vendeurs, il faudra séparer l'exploitant de la plateforme et les vendeurs.

---

## ADR-013 Devise et montants

- **Date** : 2026-12-01 · **Statut** : Accepté (hypothèse H6, plan validé) · **Rôle** : database-architect
- **Contexte** : l'INTAKE demande l'EUR comme devise initiale configurable.
- **Décision** : devise par défaut lue dans une variable d'environnement (`eur`), stockée sur chaque ebook et copiée sur chaque commande. Montants en centimes entiers. Minimum 0,50 €.
- **Alternatives écartées** : devise globale non stockée (casse l'historique si elle change) ; montants décimaux (erreurs d'arrondi).
- **Conséquences** : changer de devise ne modifie pas les ventes passées.

## ADR-012 Un remboursement retire l'accès

- **Date** : 2026-12-01 · **Statut** : Accepté (hypothèse H4, plan validé) · **Rôle** : backend-engineer
- **Contexte** : l'INTAKE dit d'accorder l'accès seulement après confirmation du paiement, sans parler des remboursements.
- **Décision** : l'événement Stripe `charge.refunded` passe la commande en « remboursée » et le téléchargement est refusé.
- **Alternatives écartées** : ignorer les remboursements (l'accès resterait ouvert sans paiement).
- **Conséquences** : la référence du paiement Stripe est conservée sur la commande.

## ADR-011 Pas de suppression d'ebook

- **Date** : 2026-12-01 · **Statut** : Accepté (hypothèse H5, plan validé) · **Rôle** : product-owner
- **Contexte** : un ebook dépublié doit rester accessible à ses acheteurs.
- **Décision** : aucune action de suppression, seulement dépublier. Les fichiers restent dans le stockage privé.
- **Alternatives écartées** : suppression avec garde-fous (risque de casser un accès payé pour un gain faible).
- **Conséquences** : un brouillon abandonné reste visible dans l'admin.

## ADR-010 Tests de base de données sans Docker

- **Date** : 2026-12-01 · **Statut** : Remplacé par ADR-015 (Docker disponible) · **Rôle** : qa-engineer
- **Contexte** : Docker est absent, donc pas de Supabase local. La RLS doit pourtant être testée.
- **Décision** : exécuter les vraies migrations dans PGlite (Postgres compilé en WebAssembly) avec un schéma `auth` minimal simulé, et tester la RLS en changeant de rôle (`anon`, `authenticated`). Tests Playwright exécutables dès qu'un environnement de test est configuré.
- **Alternatives écartées** : installer Docker (modifie ta machine) ; ne tester que la logique applicative (RLS non prouvée).
- **Conséquences** : le schéma `auth` simulé doit rester fidèle à celui de Supabase sur les points utilisés (`auth.uid()`, `auth.users`).

## ADR-009 Slug figé à la publication

- **Date** : 2026-12-01 · **Statut** : Accepté (hypothèse H2, plan validé) · **Rôle** : product-owner
- **Contexte** : chaque ebook doit avoir une adresse stable et partageable.
- **Décision** : slug généré depuis le titre, modifiable en brouillon, figé dès la première publication.
- **Alternatives écartées** : slug suivant le titre avec redirections (plus de code pour un besoin absent).
- **Conséquences** : un lien partagé sur TikTok ou Instagram ne casse jamais.

## ADR-008 Rôle vendeur par propriété

- **Date** : 2026-12-01 · **Statut** : Accepté · **Rôle** : security-engineer
- **Contexte** : admin réservée à ton compte Google, préparation multi-vendeurs.
- **Décision** : un compte est vendeur s'il possède une ligne dans `sellers`. Chaque ebook et chaque commande portent un `seller_id`. Les permissions (pages, actions, RLS) se fondent sur cette propriété. Le premier vendeur est créé par une commande documentée après ta première connexion.
- **Alternatives écartées** : e-mail admin dans une variable d'environnement (ne prépare pas le multi-vendeurs, risque de confusion entre « admin » et « propriétaire »).
- **Conséquences** : ajouter un vendeur plus tard revient à créer une ligne `sellers`.

## ADR-007 Rattachement des achats invités

- **Date** : 2026-12-01 · **Statut** : Accepté · **Rôle** : security-engineer
- **Contexte** : un achat invité doit apparaître dans la bibliothèque si l'e-mail Google vérifié correspond, avec vérification côté serveur.
- **Décision** : fonction SQL appelée côté serveur qui rattache au compte connecté les commandes payées sans compte dont l'e-mail correspond, sans tenir compte des majuscules, uniquement si l'e-mail du compte est confirmé dans `auth.users`. La bibliothèque ne lit ensuite que les commandes du compte (RLS).
- **Alternatives écartées** : comparaison faite dans le navigateur ; lecture directe par e-mail dans la RLS (plus difficile à auditer).
- **Conséquences** : le rattachement est lancé à la connexion et à l'ouverture de la bibliothèque.

## ADR-006 Envoi direct des fichiers vers le stockage

- **Date** : 2026-12-01 · **Statut** : Accepté · **Rôle** : solution-architect
- **Contexte** : les fonctions serverless limitent la taille des requêtes (quelques Mo), un ebook peut peser bien plus.
- **Décision** : le serveur vérifie la propriété puis délivre une adresse d'envoi signée. Le navigateur envoie le fichier directement à Supabase Storage.
- **Alternatives écartées** : transit par le serveur (bloqué par la limite) ; règles d'écriture Storage ouvertes aux comptes connectés (plus large que nécessaire).
- **Conséquences** : limite fixée par Supabase (50 Mo par fichier en plan gratuit).

## ADR-005 Formats de fichier

- **Date** : 2026-12-01 · **Statut** : Accepté (hypothèse H1, plan validé) · **Rôle** : database-architect
- **Contexte** : l'INTAKE parle d'un PDF ou EPUB, et de stocker les PDF et EPUB.
- **Décision** : table `ebook_files`, au plus un fichier par format et par ebook. Au moins un pour publier. L'acheteur accède à tous les formats présents.
- **Alternatives écartées** : un seul fichier par ebook (bloque l'offre PDF plus EPUB, migration plus tard).
- **Conséquences** : la fiche affiche « PDF », « EPUB » ou « PDF et EPUB ».

## ADR-004 Jeton de livraison et liens temporaires

- **Date** : 2026-12-01 · **Statut** : Accepté · **Rôle** : security-engineer
- **Contexte** : lien utilisable sans connexion, jeton imprévisible, liens de fichier temporaires.
- **Décision** : jeton aléatoire de 256 bits envoyé par e-mail, seule son empreinte SHA-256 est stockée. Chaque demande vérifie le jeton et le statut « payée », puis produit un lien Storage signé valable 5 minutes.
- **Alternatives écartées** : lien Storage signé directement dans l'e-mail (expire, ne peut pas être renouvelé) ; jeton en clair en base (fuite de la base = fuite des accès).
- **Conséquences** : le jeton n'expire pas (hypothèse H3).

## ADR-003 Protection de la page de confirmation

- **Date** : 2026-12-01 · **Statut** : Accepté · **Rôle** : security-engineer
- **Contexte** : une autre personne ne doit pas pouvoir consulter la commande, l'identifiant de session Stripe dans l'adresse ne suffit pas.
- **Décision** : à la création de la commande, un secret aléatoire est placé dans un cookie httpOnly du navigateur acheteur, et son empreinte en base. La page s'ouvre si le cookie correspond ou si le compte connecté est propriétaire de la commande. Sinon, elle renvoie vers l'e-mail de livraison sans rien dévoiler.
- **Alternatives écartées** : identifiant de session seul (fuite par historique ou partage d'écran).
- **Conséquences** : un acheteur qui change de navigateur passe par le lien de l'e-mail.

## ADR-002 Commande créée avant Checkout, passage atomique à « payée »

- **Date** : 2026-12-01 · **Statut** : Accepté · **Rôle** : backend-engineer
- **Contexte** : webhooks répétés ou simultanés, aucune commande ni aucun e-mail en double.
- **Décision** : la commande « en attente » est créée par le serveur avec la session Stripe (identifiant unique en base). Le webhook et la page de confirmation appellent la même finalisation, qui fait une mise à jour conditionnelle « en attente » vers « payée ». Seul le traitement qui réussit cette mise à jour envoie l'e-mail, avec une clé d'idempotence Resend.
- **Alternatives écartées** : création de la commande dans le webhook (le compte et le secret de confirmation devraient transiter par les métadonnées Stripe) ; table d'événements seule (ne couvre pas la finalisation depuis la page de confirmation).
- **Conséquences** : des commandes « en attente » existent pour les paiements abandonnés, elles passent en « expirée ».

## ADR-001 Stack technique

- **Date** : 2026-12-01 · **Statut** : Accepté · **Rôle** : solution-architect
- **Contexte** : dépôt vide, stack imposée par l'INTAKE et le skill.
- **Décision** : Next.js App Router et TypeScript, Supabase (Postgres, Auth, Storage, RLS), Stripe Checkout, Resend, Tailwind CSS et shadcn/ui, Zod, Vitest, PGlite, Playwright, GitHub Actions. TanStack Query non retenu. Hébergement : voir ADR-020.
- **Alternatives écartées** : TanStack Query (aucun cache client complexe à gérer, les Server Components et les actions serveur suffisent).
- **Conséquences** : moins de code côté client. TanStack Query pourra être ajouté si un écran devient très interactif.
