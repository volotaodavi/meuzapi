# Manual de Operação — Agente de IA da Academia

Tudo roda na VPS, dentro da pasta `~/agente-ia`. Os comandos abaixo são executados **no servidor**, depois de entrar pelo SSH.

## 1. Acessar os painéis
Os painéis **não ficam abertos na internet**. Pra acessar, abra o túnel **no seu computador** e deixe a janela aberta:
```bash
ssh -i chave.key -L 3000:localhost:3000 -L 5678:localhost:5678 -L 8080:localhost:8080 ubuntu@IP_DO_SERVIDOR
```
| Painel | Endereço | Login |
|---|---|---|
| CRM (funil, conversas, agenda) | http://localhost:3000 | `CRM_USUARIO` / `CRM_SENHA` do `.env` |
| n8n (fluxo) | http://localhost:5678 | usuário criado no 1º acesso |
| Evolution (WhatsApp) | http://localhost:8080/manager | `EVOLUTION_API_KEY` do `.env` |

Pra ver a senha do painel: `grep CRM_SENHA .env`

## 2. Editar o que a IA sabe e fala
```bash
nano crm/prompt.txt          # preços, horários, regras
docker compose restart crm   # vale a partir da próxima mensagem
```
Horários de agendamento (`HORA_INICIO`, `HORA_FIM`, `DURACAO_MIN`, `DIAS_SEMANA`): edite o `.env` e rode `docker compose up -d`.

## 3. Pausar o robô
- **Para 1 cliente:** no CRM, abra o lead e clique em pausar o robô. Se um atendente responder pelo painel, o robô pausa sozinho pra aquele cliente.
- **Para todo mundo:** no n8n, desligue a chave **Active** do fluxo. Ou, pelo terminal: `docker compose stop n8n` (pra voltar: `docker compose start n8n`).

## 4. Ver se está tudo funcionando
```bash
docker compose ps                    # os 4 serviços devem aparecer "running"
docker compose logs -f --tail 50 crm # erros do CRM (Ctrl+C para sair)
docker compose logs -f --tail 50 n8n
docker compose logs -f --tail 50 evolution
docker compose restart               # reinicia tudo
```
As execuções de cada mensagem aparecem no n8n, em **Executions**, inclusive as que deram erro.

## 5. Backup e restauração
- O backup roda sozinho **todo dia às 03:30** e fica em `~/backups` (guarda os últimos 7 dias). O log está em `~/backups/backup.log`.
- Fazer um backup agora: `./scripts/backup.sh`
- **Restaurar** (substitui os dados atuais e pede confirmação):
  ```bash
  ls ~/backups
  ./scripts/restaurar.sh ~/backups/agente-AAAA-MM-DD_HHMM.sql.gz
  ```
- Pra ter cópia fora do servidor, puxe para o seu computador de vez em quando: `scp -i chave.key ubuntu@IP:~/backups/*.gz .`

A limpeza do Docker roda **todo domingo às 04:30** (`docker system prune`) e não apaga os dados. Pra ver o agendamento: `crontab -l`.

## 6. Se o WhatsApp desconectar
1. Abra o túnel e entre em http://localhost:8080/manager
2. Se a instância estiver `close` ou `connecting`, clique em conectar e leia o QR Code de novo, com o celular do chip da academia.
3. Confira pelo terminal (deve aparecer `"state":"open"`):
   ```bash
   source .env; curl -s -H "apikey: $EVOLUTION_API_KEY" localhost:8080/instance/connectionState/$EVOLUTION_INSTANCE
   ```
4. Se não aparecer o QR Code: `docker compose restart evolution` e tente de novo.
5. Se o número for **banido** pelo WhatsApp, não tem como recuperar por aqui. Vai precisar de outro chip e de uma nova leitura do QR Code.

## 7. A IA parou de responder
- Veja a última execução no n8n (**Executions**). Erro `429` no nó Gemini quer dizer que **acabou a cota grátis do dia**: os clientes recebem "Só um instante…" e vão para "Precisa de humano". Volta sozinho no dia seguinte.
- Erro `400` ou `404` no Gemini quer dizer que o modelo saiu do ar. Troque o `GEMINI_MODEL` no `.env` e rode `docker compose up -d`.

## 8. Depois de reiniciar o servidor
Tudo volta sozinho (`restart: unless-stopped`). Confira com `docker compose ps`.
