#!/bin/sh
# Sauvegarde quotidienne de Foliorive sur le VPS (rétention 14 jours) : la base et les fichiers
# (ebooks, couvertures). Installé en /usr/local/bin/foliorive-backup, lancé par /etc/cron.d/foliorive-backup.
set -eu
dir=/opt/backups/foliorive
mkdir -p "$dir"
day=$(date +%F)
docker exec foliorive-supabase-db pg_dump -U postgres -d postgres --clean --if-exists | gzip > "$dir/base-$day.sql.gz.tmp"
mv "$dir/base-$day.sql.gz.tmp" "$dir/base-$day.sql.gz"
tar -czf "$dir/fichiers-$day.tar.gz.tmp" -C /opt/supabase-foliorive/volumes storage
mv "$dir/fichiers-$day.tar.gz.tmp" "$dir/fichiers-$day.tar.gz"
find "$dir" \( -name 'base-*.sql.gz' -o -name 'fichiers-*.tar.gz' \) -mtime +14 -delete
