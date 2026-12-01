# MeuZapi

Atendimento com IA no WhatsApp para academias, com **portal de entrada** (`/`), **credenciamento de parceiros** (`/credenciamento`) e **painel** (`/entrar`). O parceiro entra por um link, cadastra as academias da carteira dele, configura tudo (preços, perguntas frequentes, jeito de falar, agenda), conecta o WhatsApp lendo o QR Code e acompanha os atendimentos num CRM. Ele não instala nada.

- **Manual do parceiro** (quem usa o painel): [MANUAL-PARCEIRO.md](MANUAL-PARCEIRO.md)
- **Operação** (só você): [OPERACAO.md](OPERACAO.md)

## Como funciona

```
Cliente no WhatsApp
      │
      ▼
VPS Oracle (grátis) ── Evolution API (WhatsApp) ──┐
      │  túnel gratuito Cloudflare (sem abrir portas)
      ▼                                           │ webhook de cada academia
Vercel (grátis) ── MeuZapi: painel + robô ◄───────┘
      │   ├─ monta as instruções da IA a partir do que o parceiro configurou
      │   ├─ Gemini decide: responder, agendar ou chamar atendente (e diz o MOTIVO)
      │   ├─ regras validam (a IA nunca tem a palavra final na agenda)
      │   └─ responde pelo WhatsApp e avisa o n8n (agendou, precisa de humano, matriculou)
      ▼
Supabase (grátis) ── parceiros, academias, contatos, conversas, agenda
```

| Parte | Onde roda | O que faz |
|---|---|---|
| `api/`, `src/`, `public/` | Vercel | Painel, login, regras, robô |
| `db/schema.sql` | Supabase | Banco multi-academia (criado sozinho no 1º acesso) |
| `vps/` | Servidor (Google Cloud grátis ou VPS) | Evolution (WhatsApp), túnel, anunciador e n8n opcional |

---

## Instalação (uma vez, cerca de 30 minutos)

### 1. Banco: Supabase
O projeto **meuzapi** já está criado na sua conta (região São Paulo), com as tabelas prontas.
1. Abra o projeto no supabase.com → botão **Connect** → **Transaction pooler**.
2. Copie a "connection string" (porta **6543**) e troque `[YOUR-PASSWORD]` pela senha do banco. Se não souber a senha: *Project Settings → Database → Reset database password*.

### 2. Painel: Vercel
1. vercel.com → **Add New → Project** → importe o repositório `meuzapi` (sem mudar nada no build).
2. Em **Environment Variables**, cadastre:

| Variável | Valor |
|---|---|
| `DATABASE_URL` | string do Supabase (passo 1) |
| `SESSION_SECRET` | 64 caracteres aleatórios (`openssl rand -hex 32`) |
| `ADMIN_EMAIL` / `ADMIN_SENHA` | seu login de administrador (o 1º acesso cria a conta) |
| `GEMINI_API_KEY` | chave grátis em aistudio.google.com/apikey (ou `simulado` para testar sem IA) |
| `GEMINI_MODEL` | `gemini-2.5-flash` (confira no AI Studio se ainda está no plano grátis) |
| `EVOLUTION_API_KEY` | gerada na VPS (passo 3) |
| `INFRA_KEY` | gerada na VPS (passo 3) |

3. **Deploy**. Anote o endereço gerado (ex.: `https://meuzapi.vercel.app`).

### 3. Servidor do WhatsApp (Google Cloud grátis, ou Oracle/VPS)
Máquina Ubuntu ligada 24h. Na grátis do Google (e2-micro, 1 GB), os bancos do WhatsApp e do n8n ficam no Supabase.
```bash
git clone -b claude/ecstatic-ritchie-01wgh6 https://github.com/volotaodavi/meuzapi.git
bash ~/meuzapi/vps/scripts/preparar-servidor.sh   # fuso, memória extra, Docker — depois saia e entre de novo
cd ~/meuzapi/vps && ./scripts/criar-env.sh       # pergunta: endereço da Vercel, onde ficam os bancos, se liga o n8n
docker compose up -d && docker compose ps
```
Para os bancos no Supabase, use a string do **Session pooler** (porta **5432**), não a da Vercel.
Cole as 2 chaves mostradas (`EVOLUTION_API_KEY` e `INFRA_KEY`) na Vercel e faça **Redeploy**. Depois:
```bash
docker compose logs anunciador  # deve dizer "MeuZapi avisada: https://....trycloudflare.com"
```
Ligar o n8n depois: no `.env`, `COMPOSE_PROFILES=n8n` e `docker compose up -d`.

### 4. Conferir e cadastrar o primeiro parceiro
1. Abra `https://SEU-ENDERECO/api/saude`: deve mostrar `"banco":true` e `"whatsapp_servidor":true`.
2. Entre no painel com `ADMIN_EMAIL`/`ADMIN_SENHA` → **Parceiros → Cadastrar parceiro**.
3. Mande para o parceiro o link, o e-mail, a senha e o [manual](MANUAL-PARCEIRO.md).

---

## Desenvolvimento
```bash
npm install
TEST_DATABASE_URL=postgresql://usuario:senha@localhost:5432/teste npm test   # testes completos
DATABASE_URL=... SESSION_SECRET=... GEMINI_API_KEY=simulado npm run dev      # http://localhost:3000
```
Com `GEMINI_API_KEY=simulado`, a IA responde com frases de exemplo, previsíveis, e não gasta cota.

## Limites da versão grátis (avisar antes de vender)
- **Vercel Hobby** é para uso pessoal/não comercial: serve para testar com a primeira academia. Com cliente pagando, mude para o plano Pro.
- **Túnel gratuito da Cloudflare** não tem garantia de disponibilidade e o endereço muda quando a VPS reinicia (o anunciador avisa a MeuZapi sozinho). Para produção, use um túnel com nome e domínio próprio.
- **Gemini grátis**: há limite diário de uso e o Google pode usar os dados para melhorar os produtos. Cada academia pode ter a própria chave (Configurar → Avançado).
- **Evolution** usa o WhatsApp não oficial: há risco de banimento do número. Use um chip dedicado.
- Áudios e fotos sem legenda são ignorados pelo robô. Cada horário da agenda recebe 1 pessoa.
