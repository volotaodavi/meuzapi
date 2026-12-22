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

## Pedido 2026-12-22 (2): Reel ATENDIMENTO, emojis, alinhamento e legenda
Pedido do Davi: "Os emojis estão feios e tem algumas coisas fora do lugar, de vdd. Outra coisa, a copy da legenda na descrição está meio ruim. Conserte."
Arquivos separados (editor-video só mexe em animation-films/src/films/meuzapi-atendimento.tsx e no mp4; coord-marketing só em legenda-atendimento.txt), então podem rodar em paralelo.

| tarefa | dono | status | prazo | prova |
|---|---|---|---|---|
| Trocar todos os emojis da tela (⏰ 💨 👊 🔊 💪 📩 e outros) por ícones SVG da marca (#0B2E2A, #00A884, lima #C6F36B), sem fonte de emoji. Varredura 2 quadros/s e corrigir: desalinhado, sobreposto, cortado, fora da área segura (y 230 a 1440, 230 px livres à direita), descentralizado, balões do chat, pílulas/mão/cursor sobre texto, "10 mins" acima de y 230, "nenhum aluno" além de x 850. Sem mudar edição, tempos ou locução. Render com --ignore-certificate-errors, mux com o mesmo som.wav (ou som.py se tempo mudar), sobrescrever mp4. Pronto: zero emoji na fonte e no vídeo, folha antes/depois sem nenhum item fora da área segura, duração e áudio iguais | editor-video | feito (emojis e 13 posições ok; 3 ajustes na linha 26) | 2026-12-22 | mp4 + folha antes + folha depois |
| Reescrever legenda-atendimento.txt: voz de dono de academia para dono de academia, gancho na 1a linha, até 5 linhas, CTA "Comenta ATENDIMENTO", 3 a 5 hashtags (academia, box, luta). Sem travessão, preço, "IA" ou %. Só funções reais: responde 24h, agenda aula, chama quem sumiu, organiza contatos; não diz que matricula sozinho. Skills ig-caption e ig-human. Pronto: arquivo novo cumprindo todos os itens | coord-marketing | feito (aprovada) | 2026-12-22 | legenda-atendimento.txt |
| Veredito sobre vídeo e legenda novos; se REFAZER, novo ciclo até aprovar. Publicar só com ok do Davi | ceo-meuzapi | feito: rodada 3 REFAZER (vídeo, 3 itens); rodada 4 APROVADO. Pronto para prévia ao Davi; publicar só com ok dele | 2026-12-22 | DECISOES.md |
| Rodada 3 (Davi: emojis feios, coisas fora do lugar, legenda ruim). Legenda nova: APROVADA. Vídeo: 3 ajustes. (1) Remover as barras "=" ao lado de "9" e "10 mins". (2) Trocar a lâmpada com cérebro rosa por ícone de linha SVG em #00A884/#0B2E2A, no mesmo estilo dos outros ícones. (3) Centralizar o número e o rótulo do contador de 24 horas no círculo durante toda a contagem. Não mexer em tempos nem em áudio. Re-render e varredura de 1 fps com área segura | editor-video | feito (aprovado na rodada 4) | 2026-12-22 | MP4 novo + quadros de 2, 14,5 e 17,8 s |
