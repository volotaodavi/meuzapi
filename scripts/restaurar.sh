#!/usr/bin/env bash
# Restaura um backup. Uso: ./scripts/restaurar.sh ~/backups/agente-AAAA-MM-DD_HHMM.sql.gz
set -euo pipefail
cd "$(dirname "$0")/.."
ARQ="${1:?Informe o arquivo de backup}"
[ -f "$ARQ" ] || { echo "Arquivo não encontrado: $ARQ"; exit 1; }
read -rp "Isso SUBSTITUI todos os dados atuais pelo backup $ARQ. Digite SIM para continuar: " ok
[ "$ok" = "SIM" ] || { echo "Cancelado."; exit 1; }
docker compose stop evolution n8n crm
gunzip -c "$ARQ" | docker compose exec -T postgres sh -c 'psql -q -o /dev/null -U "$POSTGRES_USER" -d postgres' 2>&1 | grep -v 'current user cannot be dropped\|already exists' || true
docker compose start evolution n8n crm
echo "Restaurado. Confira o painel."
