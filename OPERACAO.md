# Operação da MeuZapi (administrador)

A MeuZapi tem 3 partes, e você só mexe por terminal em uma delas, a VPS:

| Parte | Onde | Para ver se está bem |
|---|---|---|
| Painel e robô | Vercel | `https://SEU-ENDERECO/api/saude` mostra `"ok":true` |
| Banco (academias, contatos, conversas) | Supabase | painel do supabase.com → projeto **meuzapi** |
| WhatsApp e n8n | VPS, pasta `~/meuzapi/vps` | `docker compose ps` |

Os comandos abaixo rodam **na VPS**, dentro de `~/meuzapi/vps`.

## 1. Ver se está tudo funcionando
```bash
docker compose ps                         # postgres, evolution, n8n, roteador, tunel e anunciador: "running"
docker compose logs --tail 20 anunciador  # último endereço do túnel avisado à MeuZapi
docker compose logs -f --tail 50 evolution
docker compose restart                    # reinicia tudo
```
Erros do robô (IA, regras): no painel da Vercel → projeto → **Logs**.

## 2. Painéis internos (só por túnel SSH)
No **seu computador**, abra o túnel e deixe a janela aberta:
```bash
ssh -i chave.key -L 5678:localhost:5678 -L 8080:localhost:8080 ubuntu@IP_DA_VPS
```
- **n8n:** http://localhost:5678 (integrações; crie o usuário no 1º acesso)
- **Evolution:** http://localhost:8080/manager (chave: `EVOLUTION_API_KEY` do `.env`)

## 3. n8n: ligar com Google Agenda, planilha etc.
1. No n8n: *Workflows → Import from File* → `n8n/fluxo-eventos-meuzapi.json` → ative (**Publish**).
   Ou pela linha de comando:
   ```bash
   docker compose cp n8n/fluxo-eventos-meuzapi.json n8n:/tmp/f.json
   docker compose exec n8n n8n import:workflow --input=/tmp/f.json
   docker compose exec n8n n8n list:workflow        # pega o ID
   docker compose exec n8n n8n publish:workflow --id=O_ID && docker compose restart n8n
   ```
2. A MeuZapi avisa esse fluxo quando alguém **agenda**, **precisa de atendente**, **manda mensagem enquanto o atendente cuida** ou é **matriculado**.
3. Depois do nó "Resumo do evento", adicione o que quiser: *Google Calendar → Create Event*, *Google Sheets → Append Row*, *Telegram*, e-mail...

## 4. Parceiros e academias
- **Novo parceiro:** painel → **Parceiros → Cadastrar parceiro** (a senha aparece uma vez só, então envie na hora).
- **Bloquear parceiro:** **Desativar**. Ele perde o acesso ao painel, mas as academias dele continuam atendendo.
- **Academia que não pagou:** abra a academia → **WhatsApp → Desligar robô / suspender**. Os dados ficam guardados.
- **Excluir academia de vez:** a exclusão apaga contatos, conversas e agenda e desconecta o WhatsApp. Por enquanto é feita pela API: `DELETE /api/academias/ID` com `{"confirmacao": "Nome exato"}`. Antes, prefira suspender.

## 5. Backup
- **Contatos, conversas e agenda** ficam no Supabase. O plano grátis faz backup diário, mas **não** tem restauração para um momento específico. Por segurança, de vez em quando baixe a planilha de cada academia no painel (**Atendimentos → Baixar planilha**).
- **WhatsApp e n8n (VPS):**
  ```bash
  ./scripts/instalar-cron.sh            # backup todo dia 03:30 em ~/backups (7 dias) + limpeza do Docker aos domingos
  ./scripts/backup.sh                   # backup agora
  ./scripts/restaurar.sh ~/backups/agente-AAAA-MM-DD_HHMM.sql.gz
  ```

## 6. Se o WhatsApp de uma academia desconectar
1. O parceiro (ou você) abre a academia → aba **WhatsApp** → **Conectar WhatsApp** e lê o QR Code de novo.
2. Se o painel disser "Servidor do WhatsApp fora do ar":
   - na VPS, rode `docker compose ps` e `docker compose logs --tail 20 anunciador`;
   - se o anunciador disser "não consegui avisar a MeuZapi", confira `MEUZAPI_URL` e `INFRA_KEY` no `.env` (têm que ser iguais às da Vercel);
   - `docker compose restart tunel anunciador` gera um endereço novo e avisa de novo.
3. Se o número for **banido**: não dá para recuperar. É preciso outro chip e uma nova leitura do QR Code.

## 7. A IA parou de responder
Os clientes recebem "Só um instante…" e as conversas vão para "Precisa de humano". O motivo aparece na conversa, no painel.
- `429`: acabou a cota grátis do dia. Volta sozinho no dia seguinte, ou coloque uma chave própria na academia (Configurar → Avançado).
- `400` ou `404`: o modelo do Gemini mudou. Troque `GEMINI_MODEL` na Vercel e faça um Redeploy.

## 8. Depois de reiniciar a VPS
Tudo volta sozinho (`restart: unless-stopped`). O túnel ganha um **endereço novo** e o anunciador avisa a MeuZapi em até 30 segundos. Confira com `docker compose logs --tail 5 anunciador`.

## Nota fiscal (NFS-e)
Estrutura pronta no painel (admin), emissor ainda desligado. Como ligar: [nfse/README.md](nfse/README.md).

## Entrar com Google (pronto, desligado)
O botão "Continuar com o Google" já está no código (`/entrar` e `/@academia`). Ele só aparece quando existe `GOOGLE_CLIENT_ID` na Vercel. Não precisa de segredo e não custa nada.

1. Acesse console.cloud.google.com e crie o projeto "MeuZapi".
2. Vá em APIs e serviços > Tela de consentimento OAuth: tipo Externo, nome MeuZapi, logo, seu e-mail de suporte. Escopos: só os básicos (e-mail e perfil). Publique o app.
3. Vá em Credenciais > Criar credencial > ID do cliente OAuth > Aplicativo da Web.
   - Origens JavaScript autorizadas: `https://meuzapi.vercel.app` (e o domínio próprio, quando houver).
   - Não precisa de URI de redirecionamento.
4. Copie o ID do cliente (termina em `.apps.googleusercontent.com`) e coloque na Vercel como `GOOGLE_CLIENT_ID`. Faça um redeploy.

Regra: o Google não cria conta. Só entra quem já tem o mesmo e-mail cadastrado (convite, credenciamento ou admin). E-mail e senha continuam funcionando.
