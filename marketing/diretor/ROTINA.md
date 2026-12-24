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
   - Reels: 1080x1920, 15 a 30 s, animação HTML gravada com Playwright (recordVideo) + ffmpeg; legenda queimada; trilha livre ou sem áudio. Sempre com voz (regra do Davi, 23/12): ElevenLabs Ana Alice se o conector estiver carregado; senão, voz local com marketing/posts/2026-12-29-semana/voz.py.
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
2b. Palavra-chave (o fluxo de conteúdo é sempre: plano para o Davi, ok, produção, prévia, ok para publicar) (sem precisar do ok, porque o texto já foi aprovado):
   - RESPOSTAS (carrossel 5 mensagens): resposta privada `POST /17841472666653774/messages` com `{"recipient":{"comment_id":"<id>"},"message":{"text":"..."}}` levando as 5 respostas do carrossel em texto, e responder o comentário com "Te mandei no direct 📩".
   - QUERO (Reels duas academias): resposta privada como cartão com botão (o link fica escondido atrás do botão):
     `{"recipient":{"comment_id":"<id>"},"message":{"attachment":{"type":"template","payload":{"template_type":"generic","elements":[{"title":"Proposta para a sua academia","subtitle":"Conta um pouco da academia em 1 minuto e a gente te chama no WhatsApp com a proposta.","buttons":[{"type":"web_url","url":"https://meuzapi.vercel.app/solicitar","title":"Quero minha proposta"}]}]}}}}`
     Testado em 09/12: o cartão com botão funciona na resposta privada. Só se a API recusar, mandar texto: "Oi! Que bom 😊 Conta um pouco da sua academia aqui que a gente monta uma proposta do tamanho de vocês: https://meuzapi.vercel.app/solicitar". Depois responder o comentário com "Te mandei no direct 📩".
   - ESCALA (Reels fim da 6x1): mesmo cartão do QUERO, com title "A recepção folga. O WhatsApp, não." e subtitle "Veja como deixar o WhatsApp da academia respondendo no domingo, sem hora extra. Conta da academia em 1 minuto." e botão "Quero na minha academia" para /solicitar. Depois "Te mandei no direct 📩".
   - JANEIRO (carrossel Kit Janeiro): texto abaixo + depois o mesmo cartão do QUERO. Depois "Te mandei no direct 📩".
   - TESTE (Reels 23h47, aprovado 09/12): resposta privada em texto "Fechado! 💪 Me manda o nome da sua academia e o WhatsApp de atendimento. Hoje à noite eu mando uma mensagem como se fosse aluno e amanhã te mando o print com quanto tempo levou pra responder." + depois o mesmo cartão do QUERO (botão "Quero na minha academia" para /solicitar). Depois "Te mandei no direct 📩". Avisar o Davi de cada TESTE (usuário e link), porque o teste como aluno é feito por ele à mão.
   - SUMIU (Reels reação, aprovado 11/12): resposta privada em texto "As 3 mensagens 👇\n\n1) 24h depois: Oi, [nome]! Ficou alguma dúvida sobre os planos? Se quiser, já separo um horário pra você fazer uma aula experimental 😊\n\n2) 3 dias depois: Oi, [nome]! Essa semana ainda tem horário livre pra você testar uma aula. Prefere de manhã ou à noite?\n\n3) 7 dias depois: Oi, [nome], última mensagem por aqui, prometo! Quando quiser começar, é só responder que eu te ajudo 💪 Se não quiser mais receber mensagens, responda SAIR.\n\nNa MeuZapi elas saem sozinhas e param quando o aluno responde." + depois o mesmo cartão do QUERO. Depois "Te mandei no direct 📩".
     "Aqui o Kit Janeiro 💪 Troca o que está entre colchetes:\n\n1) Vou começar em janeiro: Que bom! 💪 Janeiro enche rápido. Quer garantir sua aula experimental? Tenho [dia] às [hora] ou [hora]. Qual fica melhor?\n\n2) Quanto custa o anual: O anual sai [R$ X] por mês. Antes de decidir, que tal uma aula grátis pra conhecer? [dia] às [hora] ou [hora]?\n\n3) Tem promoção de janeiro: Tem sim! Até [data], [condição]. Quer que eu já reserve sua vaga?\n\n4) Aula experimental: Pode e deve 😊 É por nossa conta. [dia] às [hora] ou [hora]? Só traz roupa confortável e uma garrafinha.\n\n5) Sumiu depois do preço (24h depois): Oi, [nome]! Ficou alguma dúvida sobre o plano? Se quiser, seguro sua aula experimental de [dia] pra você."
   - GYMATES (Reels da Gymates; corrigido de novo 21/12 pelo Davi: o público é o DONO da academia, que ativa a Gymates para os alunos acessarem; sem marca da academia por enquanto): resposta privada como cartão com botão:
     `{"recipient":{"comment_id":"<id>"},"message":{"attachment":{"type":"template","payload":{"template_type":"generic","elements":[{"title":"Gymates para os seus alunos 💪","subtitle":"XP, foguinho, ranking e a galera treinando junto. No painel você vê quem sumiu. Conta da academia em 1 minuto.","buttons":[{"type":"web_url","url":"https://meuzapi.vercel.app/solicitar","title":"Ativar na minha academia"}]}]}}}}`
     Se a API recusar o cartão, texto: "Oi! Que bom 😊 Com a Gymates seus alunos ganham XP, foguinho e ranking, e no painel você vê quem sumiu. Conta um pouco da academia aqui que a gente te chama pra ativar: https://meuzapi.vercel.app/solicitar". Depois "Te mandei no direct 📩".
   - ATENDIMENTO (Reels "demorou no WhatsApp, fechou com a concorrente", 22/12): resposta privada como cartão com botão:
     `{"recipient":{"comment_id":"<id>"},"message":{"attachment":{"type":"template","payload":{"template_type":"generic","elements":[{"title":"O WhatsApp da sua academia respondendo 24h","subtitle":"Academia, box, estúdio ou luta: atende, agenda aula e chama quem sumiu.","buttons":[{"type":"web_url","url":"https://meuzapi.vercel.app/solicitar","title":"Quero na minha academia"}]}]}}}}`
     Se a API recusar o cartão, texto: "Oi! Que bom 😊 A MeuZapi deixa o WhatsApp da sua academia, box, estúdio ou clube de luta respondendo 24h, agendando aula e chamando quem sumiu. Conta um pouco de vocês aqui que a gente te chama: https://meuzapi.vercel.app/solicitar". Depois "Te mandei no direct 📩".
   - PILOTO (CTA "Comente PILOTO e receba na DM como funciona o piloto de 14 dias", DECISOES 24/12): texto do piloto de 14 dias sem custo + link /solicitar (DM_PILOTO no script). Pronta com `ativa: false`; ligar no dia em que o Davi publicar o 1º post com PILOTO. ATENDIMENTO segue mandando o cartão com link nos posts antigos.
   - ZAP (mesmo cartão do ATENDIMENTO) e XP (mesma DM do GYMATES, só se o comentário for "xp" sozinho): prontas no script com `ativa: false` (22/12). Ligar (apagar `ativa: false`) só no dia em que o Davi aprovar um post ou a bio com a palavra.
   - GYMATES e ATENDIMENTO são automáticos: `NODE_USE_ENV_PROXY=1 node scripts/ig-gymates-dm.js` (tabela de palavras no script; `--seco` só lista). Sem `NODE_USE_ENV_PROXY=1` o fetch do Node não passa pelo proxy e a Graph responde "(#200) Provide valid app ID".
   - Link na bio: NÃO colocar por enquanto (decisão do Davi, até ter domínio próprio).
   - Quando o domínio próprio estiver no ar, trocar a URL do botão para <dominio>/solicitar.
   - Resposta privada só vale até 7 dias depois do comentário e só uma por comentário: conferir se já foi enviada antes.
3. Sensível (preço, reclamação, crítica, jurídico, dados pessoais) ou spam: não responder; avisar o Davi com o texto e uma sugestão de resposta.
4. Nada novo: encerrar sem mandar notificação.
