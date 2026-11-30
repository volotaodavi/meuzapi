#!/usr/bin/env bash
# Cria o .env da VPS com senhas fortes aleatórias e mostra só o que precisa ir para a Vercel.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env ] && { echo ".env já existe — não vou sobrescrever."; exit 1; }
read -rp "Endereço do painel na Vercel (ex.: https://meuzapi.vercel.app): " url
cp .env.example .env
for v in POSTGRES_PASSWORD EVOLUTION_API_KEY INFRA_KEY; do
  sed -i "s|^$v=.*|$v=$(openssl rand -hex 24)|" .env
done
sed -i "s|^MEUZAPI_URL=.*|MEUZAPI_URL=${url%/}|" .env
chmod 600 .env
echo
echo "Pronto: $(pwd)/.env criado."
echo "Copie estas 2 chaves para a Vercel (Settings > Environment Variables):"
grep -E '^(EVOLUTION_API_KEY|INFRA_KEY)=' .env
