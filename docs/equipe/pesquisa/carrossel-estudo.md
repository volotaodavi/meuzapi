# Estudo: carrossel educativo de negócio (para o carrossel ZAP v2)

Data: 22/12/2026. Autor: coord-visual. Motivo: Davi reprovou o carrossel ZAP v1 ("tá horrível").
Fonte dos dados: Graph API oficial (business_discovery), últimos 30 posts de cada conta, filtro CAROUSEL_ALBUM. Imagens baixadas e vistas uma a uma.

## Contas
| Conta | Seguidores | Carrosséis em 30 posts |
|---|---|---|
| nextfitsistema | 95.755 | maioria |
| enzopomposelle | 627 | maioria |
| rdstation | 455.518 | vários |
| sebrae | 2.336.343 | 17 |
| nuvemshop | 493.944 | 11 |
| contaazul | 376.461 | 9 |
(mlabs: conta não acessível pela API. tecnofit: só 2 carrosséis, fora.)

## Top 5 (curtidas + comentários; taxa = por seguidor; anúncio institucional excluído)
| # | Post | Eng. | Taxa | Telas |
|---|---|---|---|---|
| 1 | Enzo, anúncios para barbearias https://www.instagram.com/p/DfKlyVekUvA/ | 53 | 8,45% | 8 |
| 2 | Enzo, anúncios para imobiliárias https://www.instagram.com/p/DfKxzLribNt/ | 44 | 7,02% | 13 |
| 3 | Next Fit, quanto custa academia de 500 alunos https://www.instagram.com/p/DguUJnrEnZm/ | 371 | 0,39% | 9 |
| 4 | Sebrae, perdão de dívidas do MEI https://www.instagram.com/p/Dg8YpnpDhFU/ | 3.198 | 0,14% | 10 |
| 5 | RD Station, Wrapped e marketing contínuo https://www.instagram.com/p/DgdQVq8FfHS/ | 295 | 0,07% | 8 |

## O que vi (medidas convertidas para tela de 1080 px)
| Post | Fonte | Densidade | Foto ou ilustração | Contraste | Capa | Consistência |
|---|---|---|---|---|---|---|
| Enzo barbearia | título 70 a 110 px, corpo 30 a 34 px | 10 a 30 palavras | capa com rosto real + prints do Instagram; miolo com cartões e mockups de celular | alto: azul-noite + laranja, branco | 2 linhas, palavra-chave em cor de destaque, rosto no centro | alterna fundo escuro e claro, mesmo sistema de cartão |
| Enzo imobiliária | igual | 10 a 25 palavras | cartões, números grandes (2 a 4, 30%) | alto | mesma fórmula da barbearia (série) | alterna claro/escuro a cada tela |
| Next Fit | título 60 a 90 px, corpo 26 a 30 px | 40 a 70 palavras (denso) | foto 3D/ilustração isométrica + tabelas | alto, roxo + branco | pergunta com número gigante ("500 ALUNOS?") | rodapé de toda tela puxa a próxima: "Para onde vai esse dinheiro? >>" |
| Sebrae | título 55 a 70 px, corpo 30 px | 20 a 40 palavras | prints reais do portal, cortados em ângulo | alto, azul/roxo + lima | foto de pessoa + título em bloco | alterna 2 fundos; selo "PASSO 1, 2, 3" fixo |
| RD Station | título 60 a 80 px | 30 a 60 palavras | foto e textura, objeto 3D recorrente | alto | frase longa com foto | objeto (seta 3D) repete; última tela pede envio: "Manda esse post para quem cuida de..." |

## Web (2025/2026)
- Capa tem um trabalho: fazer deslizar. Lacuna de curiosidade; não entregar a resposta na capa. 5 a 10 palavras.
- Uma ideia por tela, texto grande, alto contraste, 2 a 3 cores.
- Salva: passo a passo, lista, "cola" para usar depois. Compartilha: tela que funciona sozinha como print.
- Formato 4:5 (1080x1350). Contraste de 4,5:1 ou mais. Texto à esquerda lê melhor que centralizado.
- Os números das fontes divergem e são de blogs de ferramenta; tratar como regra prática, não como dado.
Fontes: https://www.socialmediaexaminer.com/how-to-grow-on-instagram/ , https://viraly.io/blog/how-to-make-instagram-carousels , https://www.adobe.com/express/learn/blog/carousels-stand-out , https://dev.to/wedgemethoddev/why-your-instagram-carousels-arent-getting-saves-and-how-to-fix-it-m3k

## Diagnóstico do v1 (5 motivos de estar feio)
1. Mesma tela 6 vezes: hora gigante + balão + balão. Sem ritmo; parece modelo preenchido.
2. Buraco no meio: nas telas 3 a 7 sobra 250 a 300 px vazios entre a explicação e a resposta. A composição flutua.
3. Nenhum objeto visual. Todos os top 5 têm âncora (rosto, print real, mockup, número-herói). O v1 só tem retângulos arredondados: não parece WhatsApp nem academia.
4. A noite não aparece: o fundo é o mesmo #0B2E2A de 21h a 00h30. O roteiro prometia escurecer e amanhecer; o olho não vê.
5. Capa entrega tudo e apaga o resto: as 5 perguntas estão escritas (sem lacuna) e as 2 últimas ficam em contraste baixo (abaixo de AA). Nenhuma tela chama a próxima (sem "próxima" nem seta).

## 3 lições que entram no v2
1. Cada tela puxa a próxima (Next Fit DguUJnrEnZm): rodapé com teaser da próxima hora + seta.
2. Objeto real como âncora (Sebrae Dg8YpnpDhFU e Enzo DfKlyVekUvA): mostrar o celular e a conversa, cortados para sangrar na borda, não caixas soltas.
3. Ritmo por alternância e destaque de uma palavra (Enzo DfKxzLribNt): fundo muda de tela em tela, uma palavra-chave em lima, no máximo 25 palavras por tela. Tela de resumo pede envio (RD DgdQVq8FfHS).
