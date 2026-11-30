# Agente de IA para Academias — WhatsApp + Agenda + CRM

Atende no WhatsApp, tira dúvidas, agenda **aula experimental / avaliação física** e organiza tudo num **CRM próprio** com funil.
Custo: **R$ 0** (Oracle Cloud Free + Gemini grátis + softwares open source).

```
Cliente no WhatsApp → Evolution API → n8n → CRM (registra + horários livres) → Gemini (IA)
                                              ↓
              Cliente recebe resposta ← Evolution ← CRM (agenda, atualiza funil)
```

> **Vai instalar com o Claude Code?** Rode o Claude Code dentro da VPS, na pasta `agente-ia/`, e cole o conteúdo de `PROMPT-CLAUDE-CODE.md`.

## O que vem no pacote
| Pasta/arquivo | O que é |
|---|---|
| `docker-compose.yml` | Sobe tudo: Postgres, Evolution API, n8n e CRM |
| `.env.example` | Senhas e configurações (copiar para `.env`) |
| `crm/prompt.txt` | **Regras e informações da academia** (editar!) |
| `crm/` | CRM: painel web (funil, conversas, agenda) + API |
| `n8n/fluxo-agente-academia.json` | Fluxo pronto para importar no n8n |
| `db/init.sql` | Cria o banco na primeira vez |

---

## Passo a passo

### 1. Servidor grátis (Oracle Cloud)
1. Crie conta em **cloud.oracle.com** (pede cartão só para verificação, não cobra no plano Always Free).
2. *Compute → Instances → Create instance*:
   - Imagem: **Ubuntu 22.04 ou 24.04**
   - Shape: **Ampere (VM.Standard.A1.Flex)** com 2 OCPU e 12 GB de RAM (grátis)
   - Baixe a chave SSH.
3. Conecte: `ssh -i chave.key ubuntu@IP_DO_SERVIDOR`

### 2. Instalar Docker
```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER && newgrp docker
```

### 3. Enviar o projeto e configurar
No seu computador: `scp -i chave.key -r agente-ia ubuntu@IP_DO_SERVIDOR:~`
No servidor:
```bash
cd ~/agente-ia
./scripts/criar-env.sh   # gera senhas fortes e pede a GEMINI_API_KEY
nano crm/prompt.txt   # coloque nome, endereço, planos e horários da academia
```
Chave do Gemini (grátis): **aistudio.google.com/apikey**
Confira no AI Studio qual modelo "Flash" está disponível no plano grátis e coloque o nome exato em `GEMINI_MODEL` (os modelos mudam com frequência).

### 4. Subir tudo
```bash
docker compose up -d --build
docker compose ps    # os 4 serviços devem estar "running"
```

### 5. Acessar os painéis com segurança (túnel SSH)
As portas **não ficam abertas na internet** (o firewall da Oracle bloqueia por padrão — deixe assim).
No seu computador:
```bash
ssh -i chave.key -L 3000:localhost:3000 -L 5678:localhost:5678 -L 8080:localhost:8080 ubuntu@IP_DO_SERVIDOR
```
Com esse terminal aberto, use no navegador:
- **CRM:** http://localhost:3000 (usuário/senha do `.env`)
- **n8n:** http://localhost:5678
- **Evolution:** http://localhost:8080/manager

### 6. Conectar o WhatsApp
1. Abra **http://localhost:8080/manager**, entre com a `EVOLUTION_API_KEY`.
2. Crie uma instância com o **mesmo nome** do `EVOLUTION_INSTANCE` (padrão: `academia`).
3. Clique em conectar e leia o **QR Code** com o WhatsApp do número da academia.
   ⚠️ Use um **chip dedicado**, nunca seu número pessoal.

### 7. Ativar o fluxo no n8n
1. Abra **http://localhost:5678** e crie seu usuário.
2. *Workflows → Import from File* → `n8n/fluxo-agente-academia.json`.
3. Ligue a chave **Active** no canto superior.

### 8. Testar
Mande "oi" de **outro celular** para o número conectado. A resposta chega e o lead aparece no CRM.

---

## Usando o CRM
- **Funil:** Novo → Em atendimento → Agendado → Precisa de humano → Matriculado / Perdido
- Clique num lead para ver a conversa, mudar etapa, **pausar/reativar o robô** e **responder como atendente** (o robô pausa sozinho quando um humano responde).
- **Agenda:** lista os agendamentos; marque *compareceu / faltou / cancelado*.
- A IA passa para "Precisa de humano" quando pedem desconto, reclamam, querem cancelar ou falar com pessoa.

## Personalizar
- **Informações e regras da IA:** `crm/prompt.txt` → depois `docker compose restart crm`
- **Horários da agenda:** `HORA_INICIO`, `HORA_FIM`, `DURACAO_MIN`, `DIAS_SEMANA` no `.env` → `docker compose up -d`
- **Regras do funil:** função `definirEtapa` em `crm/logica.js` → `docker compose up -d --build crm`

### 9. Backup automático e limpeza
```bash
./scripts/instalar-cron.sh   # backup diário 03:30 em ~/backups (7 dias) + limpeza do Docker aos domingos
```

**Operação do dia a dia (acessar, pausar robô, logs, backup, WhatsApp caiu): veja [OPERACAO.md](OPERACAO.md).**

## Comandos úteis
```bash
docker compose logs -f crm        # ver erros do CRM
docker compose logs -f evolution  # ver conexão do WhatsApp
docker compose restart            # reiniciar tudo
cd crm && npm install && npm test # rodar testes das regras
```

## Limitações da versão grátis (trocar quando tiver clientes pagando)
- **Gemini grátis** tem limite diário e o Google pode usar os dados para treino → migrar para API paga (Gemini pago ou Claude) quando fechar cliente. Se a IA falhar, o cliente recebe "Só um instante" e o lead vai para "Precisa de humano".
- **Evolution** usa WhatsApp não oficial → risco de banimento do número. Para clientes maiores, migrar para a API oficial da Meta.
- **Áudios e fotos sem legenda** são ignorados pelo robô (aparecem só no celular).
- **1 agendamento por horário** (bom para avaliação física). Para aulas em grupo, aumentar a capacidade em `horariosLivres`.
- 1 instalação = 1 academia. Para várias academias, suba uma cópia por cliente (pastas e portas diferentes).
