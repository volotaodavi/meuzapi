#!/usr/bin/env bash
# Backup diário do banco LOCAL (modo "banco-local") em ~/backups, mantendo 7 dias.
# No modo leve os bancos ficam no Supabase, que faz o próprio backup: aqui não há nada a copiar.
set -euo pipefail
cd "$(dirname "$0")/.."
if ! docker compose ps --services --status running 2>/dev/null | grep -qx postgres; then
  echo "$(date '+%F %T') bancos no Supabase (backup feito por lá) — nada a fazer aqui"
  exit 0
fi
DEST="$HOME/backups"; mkdir -p "$DEST"
ARQ="$DEST/agente-$(date +%F_%H%M).sql.gz"
trap 'rm -f "$ARQ.tmp"' ERR
# --clean --if-exists: o arquivo já sabe apagar e recriar os bancos na hora de restaurar
docker compose exec -T postgres sh -c 'pg_dumpall -U "$POSTGRES_USER" --clean --if-exists' | gzip > "$ARQ.tmp"
mv "$ARQ.tmp" "$ARQ"
find "$DEST" -name 'agente-*.sql.gz' -mtime +6 -delete
echo "$(date '+%F %T') backup ok: $ARQ ($(du -h "$ARQ" | cut -f1))"
