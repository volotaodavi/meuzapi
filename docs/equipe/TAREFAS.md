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

## Pedido 2026-12-22 (3): legenda que conecta + plano orgânico de 30 dias
| tarefa | dono | status | prazo | prova |
|---|---|---|---|---|
| Legenda de conexão (opção A na 2a pessoa) gravada em marketing/reel/legenda-atendimento.txt | ceo-meuzapi | feito | 2026-12-22 | DECISOES.md |
| Corte de 12 a 15 s do meuzapi-atendimento: gancho no quadro 0 ("10 mins" ou "concorrente"), MeuZapi respondendo e "Comente ATENDIMENTO" na tela nos 2 últimos s. Mesmas cores e ícones, voz recortada ou com nova fala curta pela voz Paulo, -14 LUFS. Saída: marketing/reel/meuzapi-atendimento-curto.mp4. O de 40 s não muda | editor-video | feito (vídeo aprovado; som volta na linha de ajuste) | 2026-12-23 | MP4 + folha de 1 fps com área segura |
| Tabela da DM: adicionar ZAP (mesma mensagem do ATENDIMENTO) e XP (mesma do GYMATES) em scripts/ig-gymates-dm.js, sem ativar em post; npm test | coord-marketing | a fazer | 2026-12-23 | diff + npm test |
| Pauta da semana 1 do plano (4 posts, Reels de 8 a 15 s) para a prévia de domingo às 19h | coord-marketing | a fazer | 2026-12-27 | prévias |
| PRECISA DO DAVI: aprovar o nome "MeuZapi \| WhatsApp da academia 24h", a bio sem emoji com "Comenta ZAP", os destaques e os fixados, arquivar os Reels Júlia e Escala, e publicar o corte curto e depois o de 40 s | Davi | aguardando ok | 2026-12-23 | ok do Davi |
| PRECISA DO ENZO/DAVI: aceitar a collab do carrossel de 21/12, gravar 1 Reels por semana com rosto e fazer 20 min por dia de comentários manuais | Enzo / Davi | aguardando | 2026-12-24 | print das collabs aceitas |
| Corte curto: no VOZT de scratchpad/atend/som_curto.py, trocar (VOZ,2.88,...) por (VOZ,2.82,4.88,...) e (VOZ2,0.0,3.3,...) por (VOZ2,0.0,3.10,...). Re-mixar e re-muxar sem mexer no vídeo, confirmar cerca de -14 LUFS | editor-video | feito (aprovado) | 2026-12-23 | MP4 + saída do som_curto.py + LUFS |
| Veredito do corte curto | ceo-meuzapi | feito: REFAZER (som), depois APROVADO. Pronto para prévia ao Davi; publicar só com ok dele | 2026-12-22 | DECISOES.md |

## Pedido 2026-12-22 (4): legenda reprovada pela 3a vez ("faça-os estudar")
| tarefa | dono | status | prazo | prova |
|---|---|---|---|---|
| Estudo do nicho + 3 opções (docs/equipe/pesquisa/legenda-atendimento-v4.md) | coord-marketing | feito | 2026-12-22 | arquivo v4 |
| Ranking (A > C > B), ajustes e recomendada A gravada em legenda-atendimento.txt | ceo-meuzapi | feito | 2026-12-22 | DECISOES.md |
| Escolher entre A, B e C (prévia com o corte curto) | Davi | aguardando | 2026-12-23 | resposta do Davi |

## Pedido 2026-12-22 (5): autonomia 24h, skills, caveman, carrossel de aquisição
Pedido do Davi: "Os coordenadores podem propor soluções e o CEO, vendo todas as tratativas prós e contra pode colocar em prática. Principalmente envolvendo na aquisição de clientes via orgânico, usando vídeos. Marketing, veja um carrossel top para isso também. Quero todos funcionando 24hrs, sem eu precisar mandar [...] Cada um com sua skill [...] A skill caveman são para todas, sem excessão". Depois: novas coordenadorias, contratações, economia de tokens, tempo ocioso = estudo.
Carrossel: já produzido e APROVADO em paralelo como carrossel ZAP (marketing/carrossel-zap/, seção "(5): carrossel ZAP" abaixo). Não refazer: as linhas do carrossel aqui apontam para ele; visual só audita a arte pronta.

| tarefa | dono | status | prazo | prova |
|---|---|---|---|---|
| REGRAS.md (autonomia, coordenadorias, contratações, economia de tokens, estudo), 8 agentes (caveman escrito, skills da área, rotina 24h, estudo) e ROTINA-24H.md com 6 rotinas e PROMPTS | coord-institucional | feito | 2026-12-22 | docs/equipe/REGRAS.md, .claude/agents/*.md, docs/equipe/ROTINA-24H.md |
| Criar as 6 tarefas agendadas com os PROMPTS de ROTINA-24H.md | Davi / assistente principal | a fazer | 2026-12-23 | lista das tarefas agendadas |
| Carrossel top de aquisição orgânica (dono de academia): copy e roteiro de 7 a 10 slides (1080x1350). Slide 1 com gancho que para o dedo na dor do dono (lead sem resposta, aluno que some); 1 ideia por slide; prova só real ou com fonte; último slide com CTA "Comenta ZAP" ou "Comenta ATENDIMENTO"; legenda de até 5 linhas com 3 a 5 hashtags. Sem preço, %, "IA", travessão ou emoji. Skills ig-carousel, ig-viral, ig-caption, ig-human, marketing-skills:social, marketing-skills:content-strategy. Pronto: marketing/carrossel/aquisicao-dono/roteiro.md + legenda.txt, com 2 referências de carrossel de alto envio no nicho (link) | coord-marketing | feito (atendido pelo carrossel ZAP) | 2026-12-22 | marketing/carrossel-zap/ROTEIRO.md, legenda.txt, dm-zap.txt |
| Auditoria visual da arte pronta do carrossel ZAP (slide-1 a slide-9.png): leitura em celular 390 px, contraste AA, nada fora da margem, sem "cara de IA". Skills design:design-critique e design:accessibility-review. Só aponta ajustes; não refaz. Pronto: lista de ajustes ou "ok" com folha de contato | coord-visual | a fazer | 2026-12-24 | folha de contato + lista |
| Veredito do carrossel | ceo-meuzapi | feito: APROVADO (DM_ZAP é condição para publicar) | 2026-12-22 | DECISOES.md (Carrossel ZAP) |

## Pedido 2026-12-22 (5): carrossel ZAP
| tarefa | dono | status | prazo | prova |
|---|---|---|---|---|
| Veredito do carrossel ZAP | ceo-meuzapi | feito: APROVADO | 2026-12-22 | DECISOES.md |
| Criar DM_ZAP (texto de marketing/carrossel-zap/dm-zap.txt) e apontar a entrada ZAP de scripts/ig-gymates-dm.js para ela, mantendo ativa: false; npm test | coord-marketing | a fazer | 2026-12-23 | diff + npm test |
| Publicar em collab com o Enzo (sexta) e ligar a ZAP | Davi / Enzo | aguardando ok | 2026-12-26 | ok do Davi + convite aceito |

## Pedido 2026-12-22 (6): carrossel ZAP v2, REFAZER
| tarefa | dono | status | prazo | prova |
|---|---|---|---|---|
| (1) Telas 3 a 7: trocar o círculo do avatar por um ícone de academia (halter lima sobre #0B2E2A); tela 9: símbolo "m" da MeuZapi. (2) Telas 4 e 6: inverter a ordem (celular em cima, hora e frase embaixo) para quebrar a repetição. (3) Rodapé da tela 3: "22h40: o preço" vira "22h40: quanto tá?". (4) Tela 5: quebrar a linha antes de "A turma". (5) Tela 9: corpo com até 22 palavras ("e a gente te manda no direct as 5 respostas prontas pra copiar e o passo a passo da mensagem de ausência.") e fechar o buraco subindo a faixa da MeuZapi. (6) Tela 9: "ZAP" em lima #C6F36B e campo de comentário em #0B2E2A com borda lima, para recuperar o impacto do v1. Re-render das 9 PNGs | coord-visual | a fazer | 2026-12-23 | 9 PNGs novas |
| ZAP v2: resposta da tela 7 vira "Hoje a gente abre às 7h e vai até as 22h. Que horas você vem? Me fala seu nome que eu aviso a recepção." (marcar 7h e 22h) e re-render só da slide-7.png | coord-visual | feito | 2026-12-23 | slide-7.png |
| ZAP v2: mesma frase no item 5 de marketing/carrossel-zap/dm-zap.txt (e em DM_ZAP, se já criado) | coord-marketing | feito | 2026-12-23 | diff |
