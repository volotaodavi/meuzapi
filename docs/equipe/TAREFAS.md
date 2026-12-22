# Quadro de tarefas (mantido pelo coord-institucional)

Status: a fazer, fazendo, em revisão, feito. Uma tarefa = um dono.

## Pedido 2026-12-22: Reel ATENDIMENTO (academias, boxes, estúdios, lutas)
Pedido do Davi: vídeo com as cores da MeuZapi, proporção certa (9:16), parâmetros no lugar, com voz, direcionado a donos de academia e clubes de luta, CTA final "comente ATENDIMENTO que enviaremos o link pra você".

| tarefa | dono | status | prazo | prova |
|---|---|---|---|---|
| Renderizar filme meuzapi-atendimento (Remotion, 1080x1920, cores #0B2E2A/#00A884/#C6F36B, CTA ATENDIMENTO) e mixar locução scratchpad/atend/voz.mp3. Pronto: MP4 9:16 com voz audível do início ao CTA, sem travessão nem "IA" na tela | editor-video | feito | 2026-12-22 | /home/user/meuzapi/marketing/reel/meuzapi-atendimento.mp4 + frame do CTA |
| Generalizar scripts/ig-gymates-dm.js para a palavra ATENDIMENTO (DM com cartão para /solicitar), atualizar ROTINA.md e escrever legenda. Pronto: script aceita a palavra, legenda sem preço nem promessa de %, testes passando | coord-marketing | feito | 2026-12-22 | scripts/ig-gymates-dm.js, ROTINA.md, marketing/reel/legenda-atendimento.txt, saída do `npm test` |
| Veredito final (aprova ou reprova vídeo, legenda e DM) antes de qualquer entrega ao Davi. Publicar no Instagram só com ok do Davi | ceo-meuzapi | feito: REFAZER (1a), APROVADO (2a). Pronto para prévia ao Davi; publicar só com ok dele | 2026-12-22 | docs/equipe/DECISOES.md (2026-12-22) |
| Ajuste locução (ElevenLabs, voz Paulo, só os trechos): trocar "responder, agendar aula, lembrar quem sumiu e matricular. Automaticamente!" por "responder, agendar aula e chamar quem sumiu. Automaticamente!"; trocar "E sem perder nenhum aluno!" por "E sem deixar aluno sem resposta!" | editor-video | feito | 2026-12-22 | voz.mp3 nova + transcrição |
| Ajuste vídeo: tirar o botão "Matricular" (lista vira Responder, Agendar aula, Lembrar quem sumiu); trocar "sem perder nenhum aluno!" por "nenhum aluno sem resposta!"; remover os contadores "-R$" (valor inventado e fora da área segura), deixar só o gráfico caindo; trocar foto.jpg por foto gratuita com licença registrada (Pexels/Unsplash, link da fonte) ou remover. Re-renderizar e re-mixar | editor-video | feito | 2026-12-22 | MP4 novo + folha de quadros com área segura |
| Ajuste textos: legenda "e faz a matrícula" -> "e organiza cada contato até a matrícula"; DM ATENDIMENTO (subtitle e reserva) trocar "matricula sozinho/matriculando sozinho" por "chama quem sumiu"; npm test | coord-marketing | feito | 2026-12-22 | diff + saída do npm test |
