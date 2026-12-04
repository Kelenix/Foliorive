# Tâches manuelles

Ce que toi seul peux faire (comptes, clés, domaine). Le pas à pas est dans le `README.md`.
Ne colle jamais une clé dans le chat : renseigne-les dans `.env.local` (ordinateur) ou dans le fichier
`deploy/.env` du VPS (en ligne).

| # | Tâche | Bloque | Où | État |
|---|---|---|---|---|
| T1 | Louer le VPS Hostinger (8 Go de mémoire au moins), pare-feu 22, 80, 443, DNS du domaine et de api.domaine | mise en ligne | README §6, étape 1 | fait le 4 déc. (VPS partagé, DNS chez Hostinger) |
| T2 | Créer l'identifiant OAuth Google, l'activer dans Supabase, déclarer les adresses de redirection | connexion Google réelle (le code par e-mail marche sans) | README §4 | à faire |
| T3 | Compte Stripe en mode test : clé secrète, adresse des CGV dans les informations publiques, webhook (Stripe CLI en local) | achat réel de bout en bout | README §3 | fait en local le 4 déc. (bac à sable « Foliorive ») ; adresse des CGV à mettre sur le compte réel |
| T4 | Compte Resend, clé API, domaine d'envoi vérifié ; offre payante avant un lancement | liens de téléchargement et codes de connexion envoyés en ligne | README §5 et §6 | fait le 4 déc. : envoi depuis foliorive@kelenix.com (domaine déjà vérifié) ; plus tard, bonjour@foliorive.com avec l'offre Pro |
| T5 | Te connecter une fois (Google ou code par e-mail) puis créer ton profil vendeur et ton accès administrateur (requêtes SQL fournies) | accès à l'admin en ligne | README §7 | fait le 4 déc. : lionelkelenix@gmail.com vendeur (boutique « Foliorive », /boutique/foliorive) et administrateur |
| T6 | Compléter Profil : bio, photo, informations légales | pages légales complètes | /admin/profil | à faire |
| T7 | Installer Supabase puis la boutique sur le VPS (avec le SMTP de Resend pour les codes), appliquer les migrations, activer les sauvegardes | mise en ligne | README §6, étapes 2 à 4 | fait le 4 déc. (Supabase séparé, sauvegardes, codes envoyés par Resend) |
| T9 | Facultatif : créer une clé API Anthropic pour l'assistant d'écriture | section Intelligence artificielle | README §2 | à faire |
| T10 | Le jour de la mise en ligne : Google Search Console (propriété « Domaine », enregistrement TXT, plan du site `sitemap.xml`, demande d'indexation de l'accueil), puis Bing Webmaster Tools (import depuis Search Console) | être trouvé sur Google et Bing | docs/kit-acquisition-reutilisable.md, 4.2 et 4.3 | à faire |
| T11 | Chaque lundi après la mise en ligne : page Provenance (visites et ventes par source) et Search Console ; garder ce qui rapporte | savoir où mettre ton temps | /admin/provenance | à faire |
| T8 | Avant les vrais paiements : liste de contrôle (Stripe live, médiateur de la consommation, TVA, relecture juridique, test de restauration des sauvegardes) | encaissement réel | README §8 | en cours : Stripe en mode réel (clé et webhook live sur le VPS, vérifié le 4 déc.) ; restent l'adresse des CGV dans Stripe live, le médiateur, la TVA, la relecture juridique, le test de restauration et le remboursement de l'achat réel de 1 € (achat réussi le 4 déc.) |

Déjà fait en local, sans action de ta part : Supabase sous Docker, migrations, données de démo
(`npm run seed`), tests d'intégration et de bout en bout.
