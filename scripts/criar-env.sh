#!/usr/bin/env bash
# Cria o .env a partir do .env.example com senhas fortes aleatórias (não mostra nenhuma na tela).
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env ] && { echo ".env já existe — não vou sobrescrever."; exit 1; }
cp .env.example .env
for v in POSTGRES_PASSWORD EVOLUTION_API_KEY CRM_API_KEY CRM_SENHA; do
  sed -i "s|^$v=.*|$v=$(openssl rand -hex 24)|" .env
done
read -rsp "Cole a GEMINI_API_KEY (não aparece na tela) e Enter: " k; echo
sed -i "s|^GEMINI_API_KEY=.*|GEMINI_API_KEY=$k|" .env
chmod 600 .env
echo "Pronto: senhas em $(pwd)/.env  (ver a senha do painel: grep CRM_SENHA .env)"
