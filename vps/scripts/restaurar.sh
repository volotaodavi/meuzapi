#!/usr/bin/env bash
# Restaura um backup da VPS (WhatsApp + n8n). Uso: ./scripts/restaurar.sh ~/backups/agente-AAAA-MM-DD_HHMM.sql.gz
# Os dados das academias (contatos, conversas, agenda) ficam no Supabase, que tem backup próprio.
set -euo pipefail
cd "$(dirname "$0")/.."
ARQ="${1:?Informe o arquivo de backup}"
[ -f "$ARQ" ] || { echo "Arquivo não encontrado: $ARQ"; exit 1; }
read -rp "Isso SUBSTITUI os dados atuais da VPS pelo backup $ARQ. Digite SIM para continuar: " ok
[ "$ok" = "SIM" ] || { echo "Cancelado."; exit 1; }
docker compose stop evolution n8n
gunzip -c "$ARQ" | docker compose exec -T postgres sh -c 'psql -q -o /dev/null -U "$POSTGRES_USER" -d postgres' 2>&1 | grep -v 'current user cannot be dropped\|already exists' || true
docker compose start evolution n8n
echo "Restaurado. Confira o WhatsApp no painel."
