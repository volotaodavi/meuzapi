# Rotina do diretor de marketing (@meuzapi)

Antes de tudo: ler `marketing/diretor/BASE.md` (regras, ICP, pilares, concorrência, aprendizados).
API: `https://graph.facebook.com/v23.0/17841472666653774/...` (o token é injetado pelo proxy; nunca imprimir nem pedir no chat).
Mídia: a Meta busca a arte em URL pública. Salvar em `public/mkt/AAAA-MM-DD-slug.png|mp4`, commit + push no `main` (Vercel publica em ~1 min) e usar `https://meuzapi.vercel.app/mkt/<arquivo>`. Conferir com curl 200 antes de publicar.

## A) Domingo: planejar a semana (tarefa "MeuZapi · marketing semanal")
1. **Medir**: `/media?fields=id,caption,media_type,timestamp,like_count,comments_count,permalink` dos últimos posts. Se `/insights` responder (permissão instagram_manage_insights), pegar reach, saves, shares, profile_views e online_followers. Se der erro #10, seguir sem e avisar o Davi em 1 linha.
2. **Olhar o mercado**: 2 ou 3 buscas na web (tendências de conteúdo B2B fitness, dores de dono de academia, novidades dos concorrentes da BASE). Se business_discovery funcionar, medir os @ dos concorrentes/referências.
3. **Planejar** com as skills `marketing-skills:social`, `marketing-skills:marketing-psychology` e `calendario-reels`: 3 posts (ter, qua, sex 19h, horário de Brasília) cobrindo pilares diferentes, sendo pelo menos 1 Reels.
4. **Fazer**:
   - Arte/carrossel: HTML 1080x1350 nas cores do logo (limão #C6F36B, verde-escuro #0B2E2A), render com Playwright.
   - Reels: 1080x1920, 15 a 30 s, animação HTML gravada com Playwright (recordVideo) + ffmpeg; legenda queimada; trilha livre ou sem áudio. Narração ElevenLabs só se o Davi liberar créditos.
   - Legenda curta, gancho na 1ª linha, 3 a 5 hashtags, palavra-chave para comentar.
5. **Prévia**: mandar ao Davi (SendUserFile com as imagens/vídeo + texto com dia, hora e legenda de cada post), com notificação. Nada é publicado antes do "ok".
6. **Depois do ok**: subir mídias para `public/mkt/`, conferir URLs, e criar um lembrete (send_later) para cada horário: "Publicar o post X da semana" com o caminho e a legenda. Ajustes pedidos: refazer e mandar de novo.
7. **Fechar a semana**: anotar em "Aprendizados" da BASE o que performou (curtidas, comentários, salvamentos) e o que mudar. Commit.

## B) Publicar (lembrete no horário)
- Imagem: `POST /media` (image_url, caption) → `POST /media_publish` (creation_id).
- Carrossel: um container por imagem com `is_carousel_item=true`, depois `media_type=CAROUSEL&children=...`.
- Reels: `media_type=REELS&video_url=...&caption=...&share_to_feed=true`; aguardar `status_code=FINISHED` antes do publish.
- Responder ao Davi com o permalink.

## C) Todo dia: comentários (tarefa "MeuZapi · comentários")
1. Para os posts dos últimos 14 dias: `/{media}/comments?fields=id,text,username,timestamp,replies{id,username}`.
2. Sem resposta da @meuzapi e simples (elogio, emoji, "quero saber mais", dúvida respondida no site): responder `POST /{comment}/replies` no tom da BASE, curto, sem prometer preço.
2b. Palavra-chave (sem precisar do ok, porque o texto já foi aprovado):
   - RESPOSTAS (carrossel 5 mensagens): resposta privada `POST /17841472666653774/messages` com `{"recipient":{"comment_id":"<id>"},"message":{"text":"..."}}` levando as 5 respostas do carrossel em texto, e responder o comentário com "Te mandei no direct 📩".
   - QUERO (Reels duas academias): SEM link enquanto não houver domínio próprio (link .vercel.app passa imagem amadora). Resposta privada: "Oi! Que bom 😊 Pra gente montar uma proposta do tamanho da sua academia, me conta: nome da academia, quantos alunos vocês têm, quantas pessoas atendem o WhatsApp e um número pra gente te chamar." e responder o comentário com "Te mandei no direct 📩".
   - Nos dias seguintes, ler as respostas no direct (`/17841472666653774/conversations?platform=instagram&fields=messages{message,from,created_time}`). Quando vierem os dados, cadastrar em `solicitacoes` (Supabase, projeto trtrxkkanlmdtwlancbt) com mensagem "Veio do Instagram (@usuario)" e aceite_em = now(); o pedido aparece na aba Interessadas com a proposta. Agradecer no direct: "Recebido! Em breve a gente te chama no WhatsApp 😊". Faltou dado obrigatório (academia ou WhatsApp): perguntar só o que falta.
   - Quando o domínio próprio estiver no ar, voltar a mandar o link <dominio>/solicitar.
   - Resposta privada só vale até 7 dias depois do comentário e só uma por comentário: conferir se já foi enviada antes.
3. Sensível (preço, reclamação, crítica, jurídico, dados pessoais) ou spam: não responder; avisar o Davi com o texto e uma sugestão de resposta.
4. Nada novo: encerrar sem mandar notificação.
