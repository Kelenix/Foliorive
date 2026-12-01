# Registre des risques

Probabilité et impact : faible, moyen, élevé. Niveau rouge : à traiter avant la mise en ligne.

| # | Risque | Probabilité | Impact | Niveau | Parade |
|---|---|---|---|---|---|
| R1 | Google refuse la connexion dans les navigateurs intégrés de TikTok et Instagram | élevée | moyen | orange | Détection du navigateur, message pour ouvrir la page dans le navigateur externe, bouton copier le lien, achat invité toujours possible |
| R2 | Webhooks répétés ou simultanés qui créent des doublons | moyenne | élevé | rouge | Le webhook ne crée jamais de commande, il fait passer une commande existante de « en attente » à « payée » en une opération atomique. Session Stripe unique en base. Tests avec double réception et réception simultanée |
| R3 | Accès à une commande par une personne qui a récupéré l'adresse de confirmation | moyenne | élevé | rouge | Page ouverte seulement avec le cookie protégé de l'acheteur ou le compte propriétaire. Test de refus |
| R4 | Accès à l'administration par un autre compte Google | faible | élevé | rouge | Garde côté serveur sur chaque page et chaque action, règles RLS par propriété vendeur, tests de refus |
| R5 | Fichiers récupérés sans achat | moyenne | élevé | rouge | Bucket privé, liens signés de 5 minutes produits après vérification, jeton de commande stocké sous forme d'empreinte. Le partage volontaire du lien reçu reste possible, comme pour tout ebook sans DRM |
| R6 | E-mail de livraison non reçu | moyenne | élevé | orange | Domaine d'envoi vérifié (tâche manuelle), statut de livraison visible, renvoi depuis l'admin, téléchargement direct depuis la page de confirmation |
| R7 | Fichiers trop lourds pour transiter par le serveur | élevée | moyen | orange | Envoi direct du navigateur vers Supabase Storage avec une adresse d'envoi signée délivrée après contrôle de propriété. Limite affichée (50 Mo) |
| R8 | Non-conformité légale (rétractation, mentions, TVA) | élevée sans action | élevé | rouge | Questions Q1 et Q2 du plan, tâches manuelles avant les vrais paiements |
| R9 | Panne ou perte de données sur le VPS (tout est hébergé au même endroit) | faible | élevé | orange | Sauvegardes automatiques Hostinger, sauvegarde quotidienne de la base, copie des fichiers hors du VPS, test de restauration avant les vrais paiements (README §6) |
| R10 | Pas de clés Stripe, Resend et Google pour l'instant | certaine | moyen | orange | Supabase local complet sous Docker, webhooks signés avec la vraie bibliothèque Stripe, doubles pour Stripe et Resend, liste précise des parcours à vérifier en réel (README, section 8) |
| R11 | Commandes « en attente » accumulées par des paiements abandonnés | moyenne | faible | vert | Passage en « expirée » via l'événement `checkout.session.expired`, filtre dans la liste des ventes |
| R12 | Livraison restée « en cours d'envoi » après une coupure du serveur | faible | faible | vert | Renvoi possible depuis l'admin quel que soit le statut de livraison |
