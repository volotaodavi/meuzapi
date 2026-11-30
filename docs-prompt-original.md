# Prompt para o Claude Code — Agente de IA para Academias

> Cole tudo abaixo no Claude Code, rodando **dentro da VPS**, na pasta onde está o projeto `agente-ia/`.

---

## 1. Quem sou e o que quero

Sou o Davi, de Maricá (RJ). Estou criando um serviço para vender a academias: um **agente de IA no WhatsApp** que responde clientes, agenda aula experimental / avaliação física e organiza tudo num **CRM próprio**. O primeiro cliente é uma academia de um conhecido. Não sou programador: explique o que for fazer em português simples, um passo por vez.

**Regra de ouro do começo: custo zero.** Tudo deve rodar em plano grátis. Só depois dos primeiros clientes pagantes a gente melhora a infraestrutura.

**Sua missão:** instalar, configurar, testar e deixar no ar o projeto que já está nesta pasta (`agente-ia/`), corrigindo o que for preciso. Não reescreva do zero — o código já foi testado.

---

## 2. Ambiente

- **Servidor:** VPS Oracle Cloud *Always Free*, shape `VM.Standard.A1.Flex` (**ARM64**), Ubuntu. Limite grátis atual: **2 OCPU e 12 GB RAM no total** (Oracle reduziu de 4/24 em 2026 — não crie nada acima disso, senão a instância pode ser desativada).
- **Fuso:** America/Sao_Paulo.
- **Acesso aos painéis:** por túnel SSH (`ssh -L`). **Não abra portas 3000/5678/8080 na internet** (nem no firewall da Oracle, nem no iptables/ufw).
- **Atenção ARM:** toda imagem Docker precisa ter build `linux/arm64`. A Evolution está fixada em `evoapicloud/evolution-api:v2.3.6` porque a tag `latest` não tinha ARM quando verifiquei. Confira com `docker manifest inspect` antes de trocar qualquer imagem.

---

## 3. Arquitetura

```
Cliente WhatsApp
      │
      ▼
Evolution API (container "evolution", porta 8080)
      │  webhook global: messages.upsert
      ▼
n8n (container "n8n", porta 5678) ── fluxo "Agente IA Academia"
      │
      │ 1. POST /api/n8n/entrada  (x-api-key)
      ▼
CRM (container "crm", Node/Express, porta 3000)
      │  registra lead+mensagem, deduplica por wa_id,
      │  calcula horários livres, monta o pedido pro Gemini
      ▼
n8n ── 2. POST Gemini generateContent (responseMimeType JSON)
      │
      │ 3. POST /api/n8n/saida  (x-api-key)
      ▼
CRM  ── interpreta JSON da IA, agenda (com trava pg_advisory_xact_lock),
      │  atualiza funil, pausa robô em transbordo, devolve texto final
      ▼
n8n ── 4. POST Evolution /message/sendText/{instância}
      ▼
Cliente recebe a resposta

Postgres 16 (container "postgres") com 3 bancos: evolution, n8n, crm
```

**Decisão de projeto importante:** toda regra de negócio fica no **CRM** (testável), o n8n só transporta dados. Mantenha assim.

### Arquivos

| Arquivo | Papel |
|---|---|
| `docker-compose.yml` | Sobe os 4 serviços na mesma rede Docker (eles se falam por nome: `http://crm:3000`, `http://n8n:5678`, `http://evolution:8080`) |
| `.env.example` → `.env` | Senhas, chaves, horários da agenda |
| `db/init.sql` | Cria bancos e tabelas (roda só no 1º start do volume) |
| `crm/server.js` | API (n8n + painel) e serve o painel |
| `crm/logica.js` | Regras puras: horários livres, pedido ao Gemini, leitura da resposta, etapas do funil |
| `crm/prompt.txt` | Personalidade e informações da academia (montado como volume) |
| `crm/public/index.html` | Painel: funil kanban, conversa, responder como humano, agenda |
| `crm/teste.js` | Testes das regras (`npm test`) |
| `n8n/fluxo-agente-academia.json` | Fluxo para importar no n8n |

### Banco `crm`
- `leads(id, telefone UNIQUE, nome, objetivo, etapa, bot_ativo, criado_em, atualizado_em)`
- `mensagens(id, lead_id, direcao 'entrada'|'saida', autor 'cliente'|'ia'|'humano', texto, wa_id UNIQUE, criado_em)`
- `agendamentos(id, lead_id, tipo 'aula_experimental'|'avaliacao_fisica', inicio, fim, status 'confirmado'|'compareceu'|'faltou'|'cancelado')`

### Funil (`definirEtapa` em `crm/logica.js`)
`novo → em_atendimento → agendado → humano → ganho (Matriculado) | perdido`
- transbordo da IA → `humano` e `bot_ativo=false`
- humano responde pelo painel → `bot_ativo=false`
- `ganho`/`perdido` só mudam manualmente

### Contrato com a IA
O Gemini deve responder **só JSON**:
```json
{ "resposta": "...", "acao": "nenhuma|agendar|transbordo", "nome": null, "objetivo": null,
  "agendamento": { "tipo": "aula_experimental|avaliacao_fisica", "inicio": "AAAA-MM-DD HH:mm" } }
```
Se vier erro/vazio, o CRM manda "Só um instante..." e faz transbordo. O CRM revalida o horário antes de gravar (a IA nunca tem a palavra final sobre a agenda).

---

## 4. O que fazer (nesta ordem — me mostre o resultado de cada etapa)

1. **Checar o servidor:** arquitetura (`uname -m` deve ser `aarch64`), RAM, disco, Docker instalado (se não, instale com `curl -fsSL https://get.docker.com | sudo sh` e adicione o usuário ao grupo docker).
2. **Validar imagens ARM:** confirme que `postgres:16`, `n8nio/n8n`, `evoapicloud/evolution-api:v2.3.6` e `node:20-slim` têm `linux/arm64`. Se a Evolution tiver versão mais nova com ARM e estável, me pergunte antes de trocar.
3. **Rodar os testes do CRM:** `cd crm && npm install && npm test` (com Docker, ex.: `docker run --rm -v $PWD:/app -w /app node:20-slim sh -c "npm install && npm test"`).
4. **Criar o `.env`:** copie de `.env.example`, **gere senhas/chaves fortes aleatórias** (`openssl rand -hex 24`) para `POSTGRES_PASSWORD`, `EVOLUTION_API_KEY`, `CRM_API_KEY`, `CRM_SENHA`. **Me peça** a `GEMINI_API_KEY` (eu pego em aistudio.google.com/apikey). Nunca imprima as senhas completas no terminal depois de criadas; me diga onde estão.
5. **Escolher o modelo Gemini:** com a minha chave, liste os modelos (`GET https://generativelanguage.googleapis.com/v1beta/models` com header `x-goog-api-key`) e escolha um modelo **Flash** estável disponível no plano grátis que aceite `responseMimeType: application/json`. Faça uma chamada de teste. Coloque o nome em `GEMINI_MODEL`.
6. **Personalizar `crm/prompt.txt`:** me pergunte, de uma vez, os dados da academia (nome, endereço, horário de funcionamento, planos e preços, modalidades, regras da aula experimental/avaliação). Também me pergunte os horários de agendamento (`HORA_INICIO`, `HORA_FIM`, `DURACAO_MIN`, `DIAS_SEMANA`).
7. **Subir:** `docker compose up -d --build`, depois `docker compose ps` e `docker compose logs` de cada serviço. Corrija erros (ex.: variáveis da Evolution v2.3.x que mudaram — confira na documentação oficial antes de alterar).
8. **Teste de ponta a ponta sem WhatsApp:** dispare no webhook do n8n um payload falso de `messages.upsert` e confira: lead no CRM, chamada ao Gemini, resposta gravada. (O envio para o WhatsApp vai falhar até conectar a instância — tudo bem nesta etapa.)
9. **Me guiar para conectar o WhatsApp:** me passe o comando do túnel SSH, me mande abrir `http://localhost:8080/manager`, criar a instância com o nome de `EVOLUTION_INSTANCE` e ler o QR Code (com chip dedicado). Confirme pela API que a instância está `open`.
10. **Importar e ativar o fluxo no n8n:** pela CLI se possível (`docker compose exec n8n n8n import:workflow --input=...` e ativar), senão me guie pela interface. Confirme que o webhook de produção `/webhook/whatsapp` responde.
11. **Teste real:** me peça para mandar mensagens de outro celular e acompanhe os logs. Cenários: dúvida de preço; pedido de agendamento; pedido de desconto (deve ir para humano e o robô parar); responder pelo painel do CRM.
12. **Robustez mínima:**
    - garantir `restart: unless-stopped` e que tudo volta após `sudo reboot` (teste);
    - script de **backup diário** do Postgres (`pg_dumpall` compactado em `~/backups`, mantendo 7 dias) via cron;
    - `docker system prune` agendado semanalmente para não lotar o disco.
13. **Entrega:** escreva `OPERACAO.md` em português simples: como acessar, como editar o prompt, como pausar o robô, como ver logs, como restaurar backup, e o que fazer se o WhatsApp desconectar.

---

## 5. Regras de trabalho

- **Pesquise/verifique antes de afirmar** qualquer coisa sobre planos, limites, preços ou versões (documentação oficial). Diga a data/fonte.
- **Pergunte antes** de: apagar volumes/dados, trocar versões de imagem, abrir portas, mudar a arquitetura, ou qualquer coisa paga.
- Faça mudanças pequenas e teste depois de cada uma. Rode `npm test` sempre que mexer em `crm/`.
- Não exponha chaves em logs, commits ou mensagens.
- Se travar 2–3 vezes no mesmo erro, pare e me explique as opções.

## 6. Limitações conhecidas (não tente "resolver" agora, só me avise se impactar)

- Gemini grátis: o Google usa os dados enviados para melhorar produtos e há limite diário de requisições. Migração para API paga fica para quando houver cliente pagante.
- Evolution usa WhatsApp não oficial: risco de banimento do número. Usar chip dedicado.
- Áudios e fotos sem legenda são ignorados pelo robô.
- 1 agendamento por horário (ok para avaliação física).
- 1 instalação = 1 academia.

## 7. Próximos passos (só depois que tudo acima estiver funcionando — me pergunte antes)

1. Domínio próprio + Cloudflare Tunnel para o painel do CRM sem túnel SSH.
2. Transcrever áudios do WhatsApp.
3. Lembrete automático no WhatsApp 1 dia e 2h antes do agendamento.
4. Suporte a várias academias na mesma VPS (multi-tenant ou uma stack por cliente).
5. Trocar para modelo pago (Gemini pago ou Claude) quando houver cliente pagante.

## 8. Critério de pronto

- [ ] `docker compose ps` com os 4 serviços `running` e saudáveis, também após reboot
- [ ] `npm test` passando
- [ ] Mensagem real de WhatsApp recebe resposta da IA em menos de ~15 s
- [ ] Agendamento aparece no CRM (aba Agenda) e não permite 2 pessoas no mesmo horário
- [ ] Pedido de desconto vai para "Precisa de humano" e o robô para
- [ ] Resposta enviada pelo painel chega no WhatsApp do cliente
- [ ] Nenhuma porta de painel aberta para a internet
- [ ] Backup diário funcionando e `OPERACAO.md` escrito
