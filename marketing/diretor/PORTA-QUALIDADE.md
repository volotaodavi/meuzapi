# Porta de qualidade (pedido do Davi, 24/12)

"Quero ter o menos trabalho possível, inclusive ao ver que a redação e o post estão uma merda."
Nenhuma legenda, texto na tela, Reels ou arte chega ao Davi sem passar aqui. Só chega o que passou, e com a nota.

## Fluxo (obrigatório)
1. marketing-copy escreve (lê antes este checklist e a própria memória).
2. Ferramentas, saída colada no relatório:
   - `python3 .claude/skills/ig-human/humanize.py <txt> --report` → reescreve à mão o que for sinalizado;
   - `python3 .claude/skills/ig-human/detect.py <txt>` → PASS (70 ou mais, nenhum check abaixo de 55);
   - `python3 .claude/skills/ig-reel/hookscore.py --hook "<1a linha>"` → 50 ou mais (vale também para o 1o texto na tela).
3. Crítico separado (outra chamada: subagent marketing-copy novo ou ceo-meuzapi; nunca quem escreveu, na mesma chamada) dá a nota pelo checklist abaixo, item a item, com prova.
4. Nota abaixo de 8 → refaz só os itens que falharam. No máximo 2 refações.
5. Ainda abaixo de 8 → DESCARTA. Não vai ao Davi. Registra o motivo em DECISOES.md (R6).
6. Ao Davi vai: peça + nota + itens que passaram + comparação com a peça aprovada citada no C13.
7. Trocou voz, imagem ou texto depois da nota → arquivo novo volta ao crítico (só itens afetados) e ao CEO antes de publicar; voz nova: medir LUFS (-14, tolerância 0,5) e ouvir o corte das falas. A fala do Davi que libera vai literal para DECISOES.md no mesmo commit.

## Nota
Nota = 10 x itens aprovados / itens aplicáveis (1 casa). C11 e C12 só valem para vídeo e arte; C15 só para vídeo.
Veto: C1, C2 ou C9 falhou → nota máxima 4, seja qual for a conta.

## Checklist (passa ou falha)
| # | item | passa se | fala do Davi |
|---|---|---|---|
| C1 | Pedido à risca (veto) | cada ponto do pedido ou briefing (PAUTA, DECISOES, referência do Davi) listado e cumprido, nenhum trocado nem "melhorado" | "copy da legenda cagou para o meu pedido" |
| C2 | Zero descrição (veto) | nenhuma linha da legenda repete, resume ou narra o que já aparece no vídeo, na tela ou no app. Teste: riscar toda linha que o espectador já leu na tela | "nada de descrição descritiva do anúncio" |
| C3 | Repertório | tema, cena e gancho diferentes dos 10 últimos posts e da lista negra (EMPRESA-AUTONOMA.md seção 2); pilar diferente do post anterior (REPERTORIO.md) | "sempre a mesma história, cadê o repertório" |
| C4 | Contexto sem o vídeo | lendo só a legenda, dá para saber quem (dono de academia) e qual situação | "muito solto, sem contexto" |
| C5 | Cena concreta | 1 detalhe checável ou mais (horário, número, objeto ou lugar da academia); nada abstrato ("gestão", "rotina", "resultados") | "muito solto, sem contexto" |
| C6 | Voz de dono | 2a pessoa ("você") ou 1a do Davi, frase que se fala em voz alta, tom de bastidor, nada de empresa ou vendedor; detect.py PASS | "cadê a voz" |
| C7 | Gancho | hookscore.py de 50 ou mais na 1a linha e no 1o texto na tela | "tá horrível" |
| C8 | Um pedido só | 1 pedido, no fim, igual ao da tela final. Com DM pronta no scripts/ig-gymates-dm.js: palavra-chave com entrega nomeada ("Comente PILOTO e receba na DM como funciona o piloto de 14 dias"). Sem DM pronta: pergunta de sim ou não sobre a rotina do dono, nunca de aluno no WhatsApp (DECISOES 24/12, agências) | (reprovado 2x, DECISOES 23/12) |
| C9 | Proibidos (veto) | zero emoji, travessão, "IA" ou "Gemini", preço, %, promessa falsa (matrícula automática), função que não existe | "emojis feios" |
| C10 | Formato | legenda de até 5 linhas, cada linha com até 20 palavras, 3 a 5 hashtags no fim | (regra R2) |
| C11 | Esquadro (vídeo e arte) | todo texto entre y 230 e 1440, 230 px livres à direita, nenhuma letra coberta por tarja, alinhado à grade de marketing/identidade/SISTEMA.md; prova = folha de 1 fps | "fora do esquadro" |
| C12 | Ícones (vídeo e arte) | só ícone SVG de linha na paleta #0B2E2A, #00A884, #C6F36B; nada com cara de emoji | "emojis feios" |
| C13 | Lado a lado com o aprovado | crítico cita a peça aprovada pelo Davi usada na comparação (legenda-atendimento.txt, meuzapi-atendimento-curto, SUMIU) e a peça se sustenta ao lado dela; cara de template ou de IA = falha (24/12: brilho difuso com iPhone inclinado, ou tela sem mudança por mais de 2 s = falha) | "tá horrível" |
| C14 | Fonte | linha no BANCO-GANCHOS.md ou decisão em DECISOES.md. Notícia do setor: data real na 1ª linha + link oficial na linha do banco; sem link oficial = falha | (regra 23/12) |
| C15 | Quadro 0 (vídeo) | 1 verbo em caixa alta, Onest, mín. 140 px, ocupando cerca de 1/3 da tela + 1 linha curta em tarja lima #C6F36B (padrão SUMIU, V4 24/12); voz desde o quadro 0, feminina, Celina (Ana Alice e Kokoro pf_dora reprovadas pelo Davi); prova = quadro 0 na folha de 1 fps | "tá horrível"; voz: "horrível, tem que ser mais feminina" (24/12) |

## Reprovação nova do Davi (mesmo dia)
R6 (ceo-meuzapi): a fala vira item novo aqui (ou reforça um item, citando a fala) + entrada na lista negra quando for tema ou formato. Manda o marketing-copy gravar em docs/equipe/memoria/marketing-copy.md § Erros a não repetir (fala literal, peça, data).

## Limite das ferramentas
hookscore.py e detect.py foram feitos para inglês. Em 24/12 o CEO acrescentou palavras de português (acentos, "não", "nunca", "você", "pra", "tá", "6h"); antes disso a legenda ATENDIMENTO, que o Davi aprovou, tirava 34,8. São heurísticas: o número não substitui o crítico. Revisão do patch: coord-ti.
