#!/usr/bin/env bash
# Cria o .env do servidor: gera senhas fortes, pergunta onde ficam os bancos e se liga o n8n.
# No final mostra só as 2 chaves que vão para a Vercel.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env ] && { echo ".env já existe — não vou sobrescrever. (Para refazer: mv .env .env.antigo)"; exit 1; }

gerar() { openssl rand -hex 24; }
read -rp "1) Endereço do painel na Vercel (ex.: https://meuzapi.vercel.app): " url
url="${url%/}"
[[ "$url" =~ ^https:// ]] || { echo "O endereço precisa começar com https://"; exit 1; }

echo
echo "2) Onde ficam os bancos do WhatsApp e do n8n?"
echo "   [1] No Supabase  — para máquina pequena (Google e2-micro, 1 GB)   <- recomendado"
echo "   [2] Aqui mesmo   — para máquina grande (Oracle ou VPS com 4 GB+)"
read -rp "   Escolha 1 ou 2: " onde

read -rp "3) Ligar o n8n agora? (s/N): " n8n
perfis=""
[ "$onde" = "2" ] && perfis="banco-local"
if [[ "$n8n" =~ ^[sS] ]]; then perfis="${perfis:+$perfis,}n8n"; fi

senha_pg=$(gerar)
if [ "$onde" = "2" ]; then
  evo_db="postgresql://agente:${senha_pg}@postgres:5432/evolution"
  n8n_host=postgres; n8n_port=5432; n8n_user=agente; n8n_pass=$senha_pg; n8n_db=n8n; n8n_schema=public; n8n_ssl=false; n8n_rej=true
else
  echo
  echo "   No Supabase: Connect > Session pooler (porta 5432). Copie a string com a SENHA já colocada."
  echo "   Dica: use uma senha só com letras e números (sem @ : / # ?)."
  read -rp "   Cole aqui: " sb
  # postgresql://USUARIO:SENHA@HOST:PORTA/BANCO
  if [[ ! "$sb" =~ ^postgres(ql)?://([^:]+):([^@]+)@([^:/]+):([0-9]+)/([^?]+) ]]; then
    echo "Não reconheci a string. Ela deve ser assim: postgresql://postgres.xxxx:SENHA@aws-...pooler.supabase.com:5432/postgres"; exit 1
  fi
  sb_user=${BASH_REMATCH[2]}; sb_pass=${BASH_REMATCH[3]}; sb_host=${BASH_REMATCH[4]}; sb_port=${BASH_REMATCH[5]}; sb_db=${BASH_REMATCH[6]}
  [ "$sb_port" = "6543" ] && { echo "Essa é a do Transaction pooler (6543). Aqui precisa ser a do Session pooler (5432)."; exit 1; }
  [[ "$sb_pass" == *"YOUR-PASSWORD"* ]] && { echo "Troque [YOUR-PASSWORD] pela senha do banco."; exit 1; }
  # Cada um na sua "gaveta" (schema), separado das tabelas da MeuZapi
  evo_db="postgresql://${sb_user}:${sb_pass}@${sb_host}:${sb_port}/${sb_db}?schema=evolution&sslmode=require"
  n8n_host=$sb_host; n8n_port=$sb_port; n8n_user=$sb_user; n8n_pass=$sb_pass; n8n_db=$sb_db; n8n_schema=n8n; n8n_ssl=true; n8n_rej=false
fi

umask 077
cat > .env <<EOF
# Gerado por criar-env.sh em $(date '+%F %T'). NÃO compartilhe este arquivo.
COMPOSE_PROFILES=${perfis}
MEUZAPI_URL=${url}
EVOLUTION_API_KEY=$(gerar)
INFRA_KEY=$(gerar)

# Bancos
POSTGRES_USER=agente
POSTGRES_PASSWORD=${senha_pg}
EVOLUTION_DB_URL=${evo_db}
N8N_DB_HOST=${n8n_host}
N8N_DB_PORT=${n8n_port}
N8N_DB_USER=${n8n_user}
N8N_DB_PASSWORD=${n8n_pass}
N8N_DB_NAME=${n8n_db}
N8N_DB_SCHEMA=${n8n_schema}
N8N_DB_SSL=${n8n_ssl}
N8N_DB_SSL_REJECT=${n8n_rej}
EOF
chmod 600 .env
echo
echo "Pronto: $(pwd)/.env criado (perfis: ${perfis:-leve, sem n8n})."
echo "Copie estas 2 linhas para a Vercel (Settings > Environment Variables):"
echo
grep -E '^(EVOLUTION_API_KEY|INFRA_KEY)=' .env
