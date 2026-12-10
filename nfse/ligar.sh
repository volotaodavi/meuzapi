#!/usr/bin/env bash
# Liga o emissor de NFS-e da MeuZapi na Cloudflare. É o "fio": rodar uma vez, quando houver
# Cloudflare Workers Paid e o certificado A1 do MEI. Pede confirmação antes de cada passo.
#
# Uso (na máquina do Davi, com Docker aberto e Node 22.12+):
#   bash nfse/ligar.sh caminho/do/certificado.pfx
#
# O certificado e a senha ficam só na máquina e nos secrets do Worker; nunca no repositório nem no chat.
set -euo pipefail
cd "$(dirname "$0")/emissor"

PFX="${1:-}"
[ -n "$PFX" ] && [ -f "$PFX" ] || { echo "Informe o caminho do certificado .pfx: bash nfse/ligar.sh caminho/do/certificado.pfx"; exit 1; }
command -v docker >/dev/null && docker info >/dev/null 2>&1 || { echo "Abra o Docker antes (o deploy monta a imagem do container)."; exit 1; }

passo() { echo; read -r -p "==> $1 [Enter para seguir, Ctrl+C para parar] " _; }

passo "Instalar dependências"
corepack enable >/dev/null 2>&1 || true
pnpm install --frozen-lockfile

passo "Entrar na Cloudflare (abre o navegador)"
pnpm wrangler login

passo "Publicar o emissor (ambiente de TESTES do governo: restricted)"
pnpm run deploy

passo "Criar as tabelas no banco D1"
pnpm run migrate

passo "Enviar o certificado A1 (o script pede a senha)"
pnpm run certificate "$PFX"

passo "Gerar e salvar o token da API"
TOKEN="$(node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))")"
printf '%s' "$TOKEN" | pnpm wrangler secret put API_TOKEN

read -r -p "URL do Worker que o deploy mostrou (https://emissor-nfse.<subdominio>.workers.dev): " URL
URL="${URL%/}"

passo "Conferir a instalação no governo (/health?deep=1)"
curl -s -H "Authorization: Bearer $TOKEN" "$URL/health?deep=1"; echo

cat <<EOF

Pronto. Falta colar na Vercel da MeuZapi (Settings > Environment Variables) e fazer redeploy:
  NFSE_URL   = $URL
  NFSE_TOKEN = o token abaixo (guarde num lugar seguro; ele também assina os links das notas)

$TOKEN

Depois: emitir uma nota de teste no painel. Com tudo certo, siga "Ir para produção" em nfse/README.md.
EOF
