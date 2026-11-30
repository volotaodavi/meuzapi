#!/usr/bin/env bash
# Agenda: backup todo dia 03:30 e limpeza do Docker todo domingo 04:30. Pode rodar mais de uma vez.
set -euo pipefail
DIR="$(cd "$(dirname "$0")/.." && pwd)"
mkdir -p "$HOME/backups"
( crontab -l 2>/dev/null | grep -v '# agente-ia' || true
  echo "30 3 * * * $DIR/scripts/backup.sh >> $HOME/backups/backup.log 2>&1 # agente-ia"
  echo "30 4 * * 0 docker system prune -af --filter until=168h >> $HOME/backups/prune.log 2>&1 # agente-ia"
) | crontab -
crontab -l | grep agente-ia
