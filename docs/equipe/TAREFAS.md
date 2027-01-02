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
| Tabela da DM: adicionar ZAP (mesma mensagem do ATENDIMENTO) e XP (mesma do GYMATES) em scripts/ig-gymates-dm.js, sem ativar em post; npm test | coord-marketing | feito (ZAP trocada depois por DM_ZAP) | 2026-12-23 | scripts/ig-gymates-dm.js:94 e :100; npm test 43 pass, 0 fail (rotina/2026-12-23-ti.md) |
| Pauta da semana 1 do plano (4 posts, Reels de 8 a 15 s) para a prévia de domingo às 19h | coord-marketing | a fazer | 2026-12-28 (era 27/12, domingo) | prévias |
| PRECISA DO DAVI: aprovar o nome "MeuZapi \| WhatsApp da academia 24h", a bio sem emoji com "Comenta ZAP", os destaques e os fixados, arquivar os Reels Júlia e Escala, e publicar o corte curto e depois o de 40 s | Davi | ATRASADA, aguardando ok (1 Reel ATENDIMENTO saiu em 22/12, versão a medir; perfil sem prova no repo) | 2026-12-23 | ok do Davi |
| PRECISA DO ENZO/DAVI: aceitar a collab do carrossel de 21/12, gravar 1 Reels por semana com rosto e fazer 20 min por dia de comentários manuais | Enzo / Davi | ATRASADA, aguardando (sem prova no repo) | 2026-12-24 | print das collabs aceitas |
| Corte curto: no VOZT de scratchpad/atend/som_curto.py, trocar (VOZ,2.88,...) por (VOZ,2.82,4.88,...) e (VOZ2,0.0,3.3,...) por (VOZ2,0.0,3.10,...). Re-mixar e re-muxar sem mexer no vídeo, confirmar cerca de -14 LUFS | editor-video | feito (aprovado) | 2026-12-23 | MP4 + saída do som_curto.py + LUFS |
| Veredito do corte curto | ceo-meuzapi | feito: REFAZER (som), depois APROVADO. Pronto para prévia ao Davi; publicar só com ok dele | 2026-12-22 | DECISOES.md |

## Pedido 2026-12-22 (4): legenda reprovada pela 3a vez ("faça-os estudar")
| tarefa | dono | status | prazo | prova |
|---|---|---|---|---|
| Estudo do nicho + 3 opções (docs/equipe/pesquisa/legenda-atendimento-v4.md) | coord-marketing | feito | 2026-12-22 | arquivo v4 |
| Ranking (A > C > B), ajustes e recomendada A gravada em legenda-atendimento.txt | ceo-meuzapi | feito | 2026-12-22 | DECISOES.md |
| Escolher entre A, B e C (prévia com o corte curto) | Davi | feito (Davi escolheu a B) | 2026-12-23 | commit 2e2b83c; post de 22/12 "experimental no meio da aula" (rotina/2026-12-23-marketing.md) |

## Pedido 2026-12-22 (5): autonomia 24h, skills, caveman, carrossel de aquisição
Pedido do Davi: "Os coordenadores podem propor soluções e o CEO, vendo todas as tratativas prós e contra pode colocar em prática. Principalmente envolvendo na aquisição de clientes via orgânico, usando vídeos. Marketing, veja um carrossel top para isso também. Quero todos funcionando 24hrs, sem eu precisar mandar [...] Cada um com sua skill [...] A skill caveman são para todas, sem excessão". Depois: novas coordenadorias, contratações, economia de tokens, tempo ocioso = estudo.
Carrossel: já produzido e APROVADO em paralelo como carrossel ZAP (marketing/carrossel-zap/, seção "(5): carrossel ZAP" abaixo). Não refazer: as linhas do carrossel aqui apontam para ele; visual só audita a arte pronta.

| tarefa | dono | status | prazo | prova |
|---|---|---|---|---|
| REGRAS.md (autonomia, coordenadorias, contratações, economia de tokens, estudo), 8 agentes (caveman escrito, skills da área, rotina 24h, estudo) e ROTINA-24H.md com 6 rotinas e PROMPTS | coord-institucional | feito | 2026-12-22 | docs/equipe/REGRAS.md, .claude/agents/*.md, docs/equipe/ROTINA-24H.md |
| Criar as 6 tarefas agendadas com os PROMPTS de ROTINA-24H.md | Davi / assistente principal | ATRASADA (R1 a R4 com relatório de 23/12 e R6 rodando; R5 sem entrada de 23/12; falta a lista) | 2026-12-23 | lista das tarefas agendadas |
| Carrossel top de aquisição orgânica (dono de academia): copy e roteiro de 7 a 10 slides (1080x1350). Slide 1 com gancho que para o dedo na dor do dono (lead sem resposta, aluno que some); 1 ideia por slide; prova só real ou com fonte; último slide com CTA "Comenta ZAP" ou "Comenta ATENDIMENTO"; legenda de até 5 linhas com 3 a 5 hashtags. Sem preço, %, "IA", travessão ou emoji. Skills ig-carousel, ig-viral, ig-caption, ig-human, marketing-skills:social, marketing-skills:content-strategy. Pronto: marketing/carrossel/aquisicao-dono/roteiro.md + legenda.txt, com 2 referências de carrossel de alto envio no nicho (link) | coord-marketing | feito (atendido pelo carrossel ZAP) | 2026-12-22 | marketing/carrossel-zap/ROTEIRO.md, legenda.txt, dm-zap.txt |
| Auditoria visual da arte pronta do carrossel ZAP (slide-1 a slide-9.png): leitura em celular 390 px, contraste AA, nada fora da margem, sem "cara de IA". Skills design:design-critique e design:accessibility-review. Só aponta ajustes; não refaz. Pronto: lista de ajustes ou "ok" com folha de contato | coord-visual | feito (v2; ressalva baixa: hora dos balões 20 px) | 2026-12-24 | rotina/2026-12-23-visual.md + prints/2026-12-23/09-carrossel-zap.jpg |
| Veredito do carrossel | ceo-meuzapi | feito: APROVADO (DM_ZAP é condição para publicar) | 2026-12-22 | DECISOES.md (Carrossel ZAP) |

## Pedido 2026-12-22 (5): carrossel ZAP
| tarefa | dono | status | prazo | prova |
|---|---|---|---|---|
| Veredito do carrossel ZAP | ceo-meuzapi | feito: APROVADO | 2026-12-22 | DECISOES.md |
| Criar DM_ZAP (texto de marketing/carrossel-zap/dm-zap.txt) e apontar a entrada ZAP de scripts/ig-gymates-dm.js para ela, mantendo ativa: false; npm test | coord-marketing | feito (hoje ativa: true) | 2026-12-23 | scripts/ig-gymates-dm.js:56 e :94; DECISOES.md (ZAP v2 APROVADO, npm test 42 ok) |
| Publicar em collab com o Enzo (sexta) e ligar a ZAP | Davi / Enzo | parcial: post no ar em 22/12 21:13 e ZAP ligada com ok do Davi (commit 0ab148c); falta prova da collab | 2026-12-28 (era 26/12, sábado) | marketing/diretor/BASE.md:140 + ig-gymates-dm.js:94; falta convite aceito |

## Pedido 2026-12-22 (6): carrossel ZAP v2, REFAZER
| tarefa | dono | status | prazo | prova |
|---|---|---|---|---|
| (1) Telas 3 a 7: trocar o círculo do avatar por um ícone de academia (halter lima sobre #0B2E2A); tela 9: símbolo "m" da MeuZapi. (2) Telas 4 e 6: inverter a ordem (celular em cima, hora e frase embaixo) para quebrar a repetição. (3) Rodapé da tela 3: "22h40: o preço" vira "22h40: quanto tá?". (4) Tela 5: quebrar a linha antes de "A turma". (5) Tela 9: corpo com até 22 palavras ("e a gente te manda no direct as 5 respostas prontas pra copiar e o passo a passo da mensagem de ausência.") e fechar o buraco subindo a faixa da MeuZapi. (6) Tela 9: "ZAP" em lima #C6F36B e campo de comentário em #0B2E2A com borda lima, para recuperar o impacto do v1. Re-render das 9 PNGs | coord-visual | feito | 2026-12-23 | marketing/carrossel-zap/v2/slide-1 a slide-9.png; DECISOES.md 23/12 ("6 correções estão no lugar") |
| ZAP v2: resposta da tela 7 vira "Hoje a gente abre às 7h e vai até as 22h. Que horas você vem? Me fala seu nome que eu aviso a recepção." (marcar 7h e 22h) e re-render só da slide-7.png | coord-visual | feito | 2026-12-23 | slide-7.png |
| ZAP v2: mesma frase no item 5 de marketing/carrossel-zap/dm-zap.txt (e em DM_ZAP, se já criado) | coord-marketing | feito | 2026-12-23 | diff |

## Rotina 2026-12-23
Fonte: DECISOES.md, blocos da R6 de 23/12. Coluna prova = o que o dono entrega.
Mesmo arquivo → sequência: ig-gymates-dm.js: regex (coord-ti) antes de JANEIRO (coord-marketing). credenciamento.html e CSS: coord-visual antes de textos (coord-ti).

| tarefa | dono | status | prazo | prova |
|---|---|---|---|---|
| Regra "todo Reels tem voz" no prompt R2 de ROTINA-24H.md e em REGRAS.md | coord-institucional | ATRASADA (R2 ainda aceita só som livre; REGRAS.md sem a regra) | 2026-12-24 | diff dos 2 arquivos |
| Medir Reel ATENDIMENTO de 22/12 no ar (40,3 s ou 15 s) e corrigir arquivo errado (relatório R1 ou BASE.md) | coord-marketing | ATRASADA (relatório de 23/12 segue 40,3 s; BASE.md segue 15 s) | 2026-12-24 | duração do vídeo no ar (ffprobe) + diff |
| Reel João Academia 2: 4 correções de 23/12 feitas; R6 de 24/12 REFAZER 7,3. Falta: (1) quadro 0 com "PARA." gigante + tarja lima, texto "PARA. Você tem 14 Joãos no celular."; (2) vermelho → cor da paleta; (3) fonte rastreável no BANCO-GANCHOS.md ou ok do Davi no tema. Mesma voz, R$ 0. Volta ao CEO | editor-video | encerrada: refeito e APROVADO 9,3 em 25/12; DESCARTADO pelo Davi em 28/12, não publicar | 2026-12-28 12h | commit 67930c1; DECISOES.md 25/12 e 28/12 |
| PLANO.md da semana, ordem nova (28 e 29/12): Gymates segurado, João descartado, Janeiro x março fora da fila; Confira saiu 29/12; qui 31/12 sem Reel; seg 04/01 19h "Juiz do supino" se passar. Tirar Duelo v4 de 30/12. Nunca 2 posts seguidos do mesmo pilar | coord-marketing | ATRASADA (PLANO.md ainda com Janeiro x março e Duelo v4) | 2026-12-28 12h | diff de marketing/posts/2026-12-29-semana/PLANO.md |
| Login rápido em branch, com testes. Prioridade alta. Sem produção; detalhe fora do repo | coord-ti | bloqueada (R6 24/12: só preparar depois de o Davi deixar o repo privado) | sem prazo até desbloquear (era 26/12) | branch + saída do npm test |
| Licença, scan e veredito de agent-reach, ponytail, skillspector e FreeLLMAPI. Uso suspenso até lá (menos skillspector para os scans). Sem registro → desinstalar | coord-ti | a fazer | 2026-12-28 (era 26/12; R6 24/12) | entradas em ESTUDOS.md |
| /solicitar no celular com formulário primeiro (desktop igual) + CTA do rodapé no escuro + /credenciamento sem vazar em 320 px. Envio testado sem criar lead real. Inclui "mostrar aos poucos" no /solicitar (aprovado 29/12) | coord-visual | ATRASADA (CTA no escuro resolvido; falta formulário primeiro, 1º campo em y 685, e /credenciamento com 354 px em 320; rotina/2026-12-29-visual.md) | 2026-12-28 | prints antes/depois em 320, 390, 430, 768 e 1440, claro e escuro |
| Tirar "IA" (inclui title e og) e "R$ 99,90" do chat de exemplo; cartão da home fora do nome da academia. Páginas: index, credenciamento, entrar, convite, academia. Páginas legais não mudam | coord-ti | ATRASADA (04b41a0 cobre 4 páginas; "IA" segue em credenciamento.html:7, :17 e :87; depois do coord-visual) | 2026-12-28 | diff + print da home + npm test |
| Regex ZAP e ATENDIMENTO: aceitar palavra sozinha ou pedido curto ("quero o ZAP"); recusar frase comum ("me chama no zap") | coord-ti | feito (R3 aprovada na R6) | 2026-12-28 | commit 82f1fc3; scripts/ig-gymates-dm.js:99, :104 e :109; rotina/2026-12-24-ti.md |
| Investigar 403 do portal.css (3 de 16 cargas no navegador) | coord-ti | feito (desafio anti-robô da Vercel; impacto em visitante real desconhecido) | 2026-12-28 | rotina/2026-12-24-ti.md: 17/200 em rajada, 0/20 no navegador |
| JANEIRO em scripts/ig-gymates-dm.js com ativa: false | coord-marketing | a fazer | 2026-12-30 | diff + npm test |
| COBRAR e VOLTA refeitos em roteiro, sem render, com os itens do DECISOES.md (voz, legenda 70 ou mais no ig-human, 3 mensagens cada, DM desligada). Vaga a partir de 05/01 | coord-marketing | a fazer | 2026-12-30 | 2 roteiros + nota ig-human |
| Revisar mensagens do COBRAR (CDC art. 42). Depende da linha acima | coord-juridico | a fazer | 2027-01-04 (era 02/01, sábado) | parecer por mensagem |
| Menção a "IA" nas páginas legais (privacidade, seguranca, cookies): manter ou mudar | coord-juridico | a fazer | 2027-01-04 (era 02/01, sábado) | parecer com base legal |
| PRECISA DO DAVI: ok da ordem da semana 29/12 e do tema João | Davi | encerrada: João negado, Gymates segurado; ordem antiga caiu | sem prazo do CEO (útil antes de 29/12) | DECISOES.md 28/12 |
| PRECISA DO DAVI: login rápido em produção, depois do branch testado | Davi | aguardando | sem prazo do CEO | ok do Davi |
| PRECISA DO DAVI: DB_CA_SUPABASE=1, só após teste no pooler real | Davi | aguardando | sem prazo do CEO | teste no pooler + ok do Davi |

## Rotina 2026-12-24
Fonte: DECISOES.md, blocos de 24/12 (R6 no fim). Coluna prova = o que o dono entrega. (inst.) = prazo ou dono posto pelo coord-institucional, CEO não fixou.
Já no quadro, atualizadas em "Rotina 2026-12-23": João Academia 2, PLANO.md, login, 4 ferramentas.
Mesmo arquivo → sequência em ig-gymates-dm.js: DUELO/GYMATES (coord-ti, 28/12) → JANEIRO → GRADE (coord-marketing, 30/12). CSS da home: cartão 768 px → rodapé (coord-visual).

| tarefa | dono | status | prazo | prova |
|---|---|---|---|---|
| DUELO e GYMATES: palavra sozinha ou pedido curto, sem @menção de terceiro ("@amigo duelo" não dispara). Condição para publicar Gymates | coord-ti | ATRASADA (scripts/ig-gymates-dm.js:102 e :113 ainda com \bpalavra\b; as 2 ligadas) | 2026-12-28 12h | testes dos dois lados + npm test |
| Cancelar agendamento que chame scripts/pub-joao.mjs (recriado em 25/12, Reel descartado em 28/12), se existir | coord-ti (inst.) | ATRASADA (sem lista de agendamentos no repo) | 2026-12-28 (inst.) | lista de agendamentos sem o script |
| GSAP: scan completo e veredito. Uso novo suspenso até lá; reprovado → desinstalar | coord-ti | ATRASADA (REGRAS.md § Ferramentas: veredito pendente) | 2026-12-28 | entrada em ESTUDOS.md |
| Revisar patch pt-BR de hookscore.py e detect.py | coord-ti | ATRASADA (sem parecer no repo) | 2026-12-28 | parecer + nota de 1 legenda aprovada |
| Tirar .claude-flow/policy e docs/equipe/.claude-flow do git e pôr no .gitignore | coord-ti | feito (APROVADO 28/12) | 2026-12-28 | commit 4f45ccf; .gitignore:22-23; DECISOES.md 28/12 |
| Registrar como recriar o ambiente (skillspector, animation-films, CLIs de QA) | coord-ti | a fazer | 2026-12-30 | passo a passo no repo, sem segredo |
| yt-dlp: licença e scan. Uso suspenso; sem registro completo no prazo → desinstalar | coord-ti | a fazer | 2026-12-30 | entrada em ESTUDOS.md + linha em § Ferramentas |
| yt-dlp: parecer sobre baixar Reel público | coord-juridico | a fazer | 2026-12-30 | parecer com base legal e termos da Meta |
| Incluir BackstopJS na R3, prints fora do repo | coord-ti (inst.) | a fazer | 2026-12-30 (inst.) | diff do prompt R3 em ROTINA-24H.md |
| TBT da home: reduzir long task do empresa.js | coord-ti | a fazer | 2027-01-04 | mediana de 5 medições antes/depois + npm test |
| Home em 768 px: cartão "Aula experimental marcada" não cobre "Marcado!" | coord-visual | a fazer | 2026-12-30 | print antes/depois |
| Contraste do rodapé: 3,08:1 → 4,5:1 nas páginas públicas | coord-visual | a fazer | 2026-12-30 | pa11y-ci sem erro no rodapé + print |
| Vídeo demo de 1 min: roteiro e texto (prioridade 1; João já descartado) | coord-marketing | ATRASADA (sem roteiro no repo) | 2026-12-28 | roteiro com nota da porta |
| Vídeo demo de 1 min: render. Depende do roteiro | editor-video | ATRASADA (travada pelo roteiro) | 2026-12-28 | MP4 + folha |
| Comparar HyperFrames e GSAP em 1 peça e ficar com um só. Depende do veredito do GSAP | editor-video | a fazer | 2027-01-04 | 2 MP4 + escolha com motivo |
| Reel "Turma das 15h" (GRADE), REFAZER 6 itens: fonte no BANCO-GANCHOS.md; quadro 0 no C15; CTA "Comente GRADE e receba 5 perguntas para revisar seus horários"; 5 perguntas + DM com ativa: false; linha 2 com até 20 palavras; licença do clipe. GRADE entra → pauta 1.4 sai | coord-marketing | a fazer (REFAZER) | 2026-12-30 | 6 itens + nota da porta + npm test |
| Levar humor de cena (agencias.md 5) como candidata à R8 | coord-marketing | a fazer | 2027-01-01 (R8) | linha na pauta com fonte |
| Post de fato próprio com prova (agencias.md 8), com autorização | coord-marketing (inst.) | aguardando gatilho: 1º piloto real | sem prazo (gatilho) | autorização + fato com fonte |
| Gravar na memória 2 reprovações do Davi: voz Kokoro e Gymates v2 com cara de template | marketing-copy | ATRASADA (Kokoro gravada; falta Gymates v2) | 2026-12-28 | diff de memoria/marketing-copy.md |
| Busca no Instagram: 1 frase natural ("WhatsApp da academia") na legenda e alt_text em toda imagem, a partir da pauta de 04/01 | marketing-copy | a fazer | 2027-01-04 | legendas e alt_text da pauta |
| Busca no Instagram: anotar posição antes da mudança; depois, repetir a leitura | marketing-seo | a fazer | 2027-01-04 (inst., leitura "antes") | posição com termo, data e método |
| PACOTE DO DIA de 28/12: 8 academias, sem repetir LISTA.md (1ª cobrança do alarme de constância) | coord-vendas | ATRASADA (FALHA R10 em 28/12; refazer) | 2026-12-28 10h49 (R10); novo: 2026-12-30 | marketing/vendas/pacote-2026-12-28.md + LISTA.md |
| Recalibrar funil da Missão 1 cliente com número real | ceo-meuzapi | a fazer | 2027-01-08 (R6) | diff de MISSAO-1-CLIENTE.md |
| PRECISA DO DAVI: enviar pacote de 26/12 (8 academias). CEO marcou sábado 26/12 como exceção pedida pelo Davi | Davi | ATRASADA, aguardando (LISTA.md segue "no pacote", sem envio marcado) | 2026-12-28 (dia útil; pode enviar em 26/12 se quiser) | status em LISTA.md |
| PRECISA DO DAVI: ouvir "Gymates" na voz e publicar Gymates lançamento. Só depois de DUELO/GYMATES corrigido | Davi | segurado pelo Davi em 28/12 ("Não, segura"); não cobrar | sem data (era 28/12 19h) | DECISOES.md 28/12 |
| PRECISA DO DAVI: publicar João ou Janeiro x março, o que passar na porta | Davi | encerrada: João descartado pelo Davi, Janeiro x março fora da fila; vaga usada pelo Confira | 2026-12-29 19h | DECISOES.md 28 e 29/12; https://www.instagram.com/reel/DhjGl12sSOK/ |
| PRECISA DO DAVI: deixar repo privado (destrava login) | Davi | aguardando | sem prazo do CEO | repo privado |
| PRECISA DO DAVI: olhar Firewall da Vercel, 7 dias (403, baixa prioridade) | Davi | aguardando | sem prazo do CEO | print ou contagem dos eventos |
| PRECISA DO DAVI: ligar PILOTO (apagar ativa: false) no dia do 1º post com a palavra | Davi | aguardando | dia do post | diff do script |
| PRECISA DO DAVI: bio "Assistente que responde o WhatsApp da sua academia \| Piloto de 14 dias sem custo \| link" (substitui a bio com ZAP de 22/12) | Davi | aguardando | sem prazo do CEO | bio no ar |
| PRECISA DO DAVI: Search Console e Google Business Profile (só se elegível) | Davi | aguardando | sem prazo do CEO | propriedade verificada |
| PRECISA DO DAVI: responder se libera publicação automática após APROVADO do CEO | Davi | feito (liberou por escrito 02/01) | sem prazo do CEO | resposta em DECISOES.md |

## Rotina 2026-12-29
Fonte: DECISOES.md, blocos de 29/12. Coluna prova = o que o dono entrega (linha feita: prova real). (inst.) = prazo ou dono posto pelo coord-institucional, CEO não fixou.
Já no quadro, atualizadas acima: pacote de 28/12, PLANO.md, /solicitar + /credenciamento (com "mostrar aos poucos"), "IA" no credenciamento.html, João, Gymates.
Mesmo arquivo → sequência: app.js e estilo.css: 4 bugs (coord-ti) antes do redesign (coord-visual).

| tarefa | dono | status | prazo | prova |
|---|---|---|---|---|
| /solicitar: WhatsApp em qualquer formato, validação no blur, "Enviando...", "Recebemos!" | coord-ti | feito (APROVADO 9,0, na main) | 2026-12-29 | commits dcee97d e 17ed7f1; DECISOES.md 29/12 |
| Reel "Confira 3 coisas antes de janeiro" (P1) | coord-marketing | feito: no ar 29/12 19h02, com ressalva do CEO (MP4 com voz nova não voltou à porta) | 2026-12-29 | https://www.instagram.com/reel/DhjGl12sSOK/ |
| Confira: registrar origem e custo da voz Celina (crédito ElevenLabs) | coord-marketing | a fazer | 2026-12-30 (inst.) | origem e custo escritos no repo, sem segredo |
| PACOTE DO DIA de 29/12: 8 academias, sem repetir LISTA.md (FALHA R10, 2ª seguida) | coord-vendas | ATRASADA (refazer) | 2026-12-29; novo: 2026-12-30 | marketing/vendas/pacote-2026-12-29.md + LISTA.md |
| PACOTE DO DIA de 30/12: 8 academias. Se 24 não couberem com qualidade → este primeiro | coord-vendas | a fazer | 2026-12-30 | marketing/vendas/pacote-2026-12-30.md + LISTA.md |
| Explicar falta do relatório R3 de 29/12 | coord-ti | a fazer | 2026-12-30 (inst., próxima R3) | causa no relatório da R3 |
| Painel, 4 bugs ALTA: conversa abre na última mensagem (app.js:1098-1101); barra de salvar empilha em 820 px ou menos (estilo.css:158, app.js:606); fila com minmax(0,1fr) (estilo.css:287); telaXP com typeof e aviso só na aba do app (app.js:399). Junto: "Material da IA" e "Regras da IA" → "do assistente". Só branch; CEO leva à main | coord-ti | a fazer | 2026-12-30 (inst.; CEO: "para já") | npm test + prints 320, 360 e 390 antes/depois |
| Painel fase 2, "conversa primeiro". Depende dos 4 bugs e de /solicitar + /credenciamento. Sair visível em Minha conta; botão salvar em até 2 linhas em 320; passos com 40 px ou mais; contraste 4,5:1 | coord-visual (inst.) | bloqueada (dependências) | sem prazo do CEO | prints antes/depois + npm test |
| Reel "Juiz do supino" (P5), REFAZER 6 itens: linha 2 da legenda até 20 palavras; quadro 0 com verbo gigante + tarja lima; tirar "né?"; fonte no BANCO-GANCHOS.md; licença do clipe; mesa + nota do crítico. "Manda pro professor" aceito só nesta peça | coord-marketing | a fazer (REFAZER) | 2026-12-31 (inst.) | 6 itens + mesa com nota |
| PRECISA DO DAVI: ok no tema "Juiz do supino", antes do render | Davi | aguardando | antes do render (vaga seg 04/01 19h) | resposta em DECISOES.md |
| "Juiz do supino": render. Depende dos 6 itens e do ok do Davi no tema | editor-video (inst.) | bloqueada (dependências) | 2027-01-04 12h (inst.; vaga 19h) | MP4 + folha + nota da porta |
| "Juiz do supino": medir envios em 72 h. Depende da publicação | marketing-metricas (inst.) | bloqueada (não publicado) | 72 h após o post | envios lidos na Graph API |
| Mesa "Antes / Depois": Rodada 1 (gancho melhor que 50,6, 2 ou 3 cartões com tempo, 1 pedido, quadro 0 com verbo, fonte no banco) e Rodada 3 (réplica). Sem Rodada 1 → DESCARTAR | coord-marketing | a fazer | 2026-12-31 | mesa/2026-12-29-antes-depois.md |
| Mesa "Antes / Depois": Rodada 2, nota + 3 falhas com prova. Depende da Rodada 1 | editor-video | a fazer | 2026-12-31 | mesa/2026-12-29-antes-depois.md |
| Mesa "Antes / Depois": fecho com nota ou descarte | ceo-meuzapi | a fazer | 2027-01-01 (R6) | Fecho na mesa + DECISOES.md |
| gaphunter nos concorrentes, 1x por mês. Indício, nunca citar concorrente em peça | marketing-radar | a fazer | 2027-01-08 (1ª rodada) | relatório da rodada, fora de public/ |
| 1 script Playwright versionado, com dados simulados: 5 páginas públicas + painel. Sem login salvo | ti-qa | a fazer | 2027-01-04 (inst.) | script no repo + saída de 1 rodada |
| Levar "Professor sai e leva aluno" (@pushpress, 4,2x) como candidato à R8 | coord-marketing (inst.) | a fazer | 2027-01-01 (R8) | linha na pauta com fonte |
| Apagar scripts/pub-joao.mjs, pub-confira.mjs e pub-confira-url.mjs (rodar de novo publica vetado ou duplica) | coord-ti | a fazer | 2026-12-30 (inst.) | 3 arquivos fora do repo + npm test |
| PRECISA DO DAVI: conferir se o agendamento da R10 existe (2 falhas seguidas; causa é hipótese do CEO) | Davi | aguardando | sem prazo do CEO | R10 na lista de agendamentos |
| PRECISA DO DAVI: confirmar por escrito o SIM ao tema e o ok de publicação do Confira (hoje só relato de agente) | Davi | aguardando | sem prazo do CEO | fala em DECISOES.md |
| Publicação automática diária pela fila (Davi por escrito 02/01: "100% automático, nem precisa do meu ok"): só item com aprovacao_ceo nota 8+, via scripts/ig-publicar.js, 1 por dia; commit + push de publicados/ após cada execução | coord-ti / ceo-meuzapi | APROVADO 9,0, na main (1e0c57a); 3 sobras antes do 1º item (DECISOES.md 02/01) | 2027-01-02 | docs/equipe/rotina/PRODUCAO-AUTO.md |
