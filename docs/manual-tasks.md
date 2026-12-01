# Tâches manuelles

Ce que toi seul peux faire (comptes, clés, domaine). Le pas à pas est dans le `README.md`.
Ne colle jamais une clé dans le chat : renseigne-les dans `.env.local` (local) ou dans les
variables d'environnement de Vercel (production).

| # | Tâche | Bloque | Où | État |
|---|---|---|---|---|
| T1 | Créer le projet Supabase en ligne et appliquer les migrations (`supabase db push`) | mise en ligne | README §7 | à faire |
| T2 | Créer l'identifiant OAuth Google, l'activer dans Supabase, déclarer les adresses de redirection | connexion Google réelle, accès à l'admin en ligne | README §4 | à faire |
| T3 | Compte Stripe en mode test : clé secrète, adresse des CGV dans les informations publiques, webhook (Stripe CLI en local) | achat réel de bout en bout | README §3 | à faire |
| T4 | Compte Resend, clé API, domaine d'envoi vérifié | e-mails vers n'importe quelle adresse | README §5 | à faire |
| T5 | Te connecter une fois avec Google puis créer ton profil vendeur (requête SQL fournie) | accès à l'admin | README §6 | à faire |
| T6 | Compléter Profil : bio, photo, informations légales | pages légales complètes | /admin/profil | à faire |
| T7 | Importer le dépôt dans Vercel, variables d'environnement, domaine | mise en ligne | README §7 | à faire |
| T8 | Avant les vrais paiements : liste de contrôle (Stripe live, médiateur de la consommation, TVA, relecture juridique, plans payants) | encaissement réel | README §8 | à faire |

Déjà fait en local, sans action de ta part : Supabase sous Docker, migrations, données de démo
(`npm run seed`), tests d'intégration et de bout en bout.
