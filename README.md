# MeuZapi

Atendimento com IA no WhatsApp para academias, com **portal de parceiros**. O parceiro entra por um link, cadastra as academias da carteira dele, configura tudo (preços, perguntas frequentes, jeito de falar, agenda), conecta o WhatsApp lendo o QR Code e acompanha os atendimentos num CRM. Ele não instala nada.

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
| `vps/` | VPS Oracle | Evolution (WhatsApp), n8n (integrações), túnel e anunciador |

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

### 3. VPS: WhatsApp + n8n
Na VPS (Ubuntu ARM), com Docker instalado (`curl -fsSL https://get.docker.com | sudo sh && sudo usermod -aG docker $USER`, depois saia e entre de novo):
```bash
git clone https://github.com/volotaodavi/meuzapi.git && cd meuzapi/vps
./scripts/criar-env.sh          # pede o endereço da Vercel, gera as senhas e mostra 2 chaves
docker compose up -d
docker compose ps               # 6 serviços "running"
```
Cole as 2 chaves (`EVOLUTION_API_KEY` e `INFRA_KEY`) na Vercel e clique em **Redeploy**. Depois:
```bash
docker compose logs anunciador  # deve dizer "MeuZapi avisada: https://....trycloudflare.com"
./scripts/instalar-cron.sh      # backup diário + limpeza semanal
```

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
