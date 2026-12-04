#!/bin/sh
# Mise en ligne de Foliorive, lancée par GitHub Actions (job « deployer » de ci.yml).
# Installé en /usr/local/bin/foliorive-deploy ; la clé SSH de GitHub ne peut lancer que ce script
# (commande imposée dans /root/.ssh/authorized_keys). Ne touche qu'à /opt/foliorive et aux
# conteneurs de Foliorive : les autres sites du VPS restent intacts.
#
# Entrée : l'archive du code (git archive). Étapes : extraire, appliquer les nouvelles migrations,
# reconstruire l'application, vérifier qu'elle répond.
set -eu

APP=/opt/foliorive
APPLIQUEES=$APP/.migrations-appliquees

exec 9>/var/lock/foliorive-deploy.lock
flock -n 9 || { echo "Un déploiement est déjà en cours."; exit 1; }

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
cat > "$TMP/code.tar"
tar -tf "$TMP/code.tar" > /dev/null # archive incomplète : on s'arrête avant de rien toucher
tar -xf "$TMP/code.tar" -C "$APP"

# Migrations : chaque fichier n'est appliqué qu'une fois, en une seule transaction.
touch "$APPLIQUEES"
for file in "$APP"/supabase/migrations/*.sql; do
  name=$(basename "$file")
  grep -qx "$name" "$APPLIQUEES" && continue
  echo "Migration : $name"
  docker exec -i foliorive-supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 -1 -q < "$file"
  echo "$name" >> "$APPLIQUEES"
done

cd "$APP"
docker compose --env-file deploy/.env -f deploy/compose.vps-partage.yaml up -d --build

for _ in $(seq 1 30); do
  if curl -fsS -o /dev/null http://127.0.0.1:3030/; then
    echo "Foliorive est en ligne."
    exit 0
  fi
  sleep 2
done
echo "Foliorive ne répond pas après la mise en ligne."
exit 1
