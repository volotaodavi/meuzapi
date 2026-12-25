# Sistema visual @meuzapi: grade fixa sem mascote

Origem: veredito do ceo-meuzapi em 24/12 (DECISOES.md, item 2 da referência @useiplug). Dono: coord-visual.
Gerador: `python3 marketing/identidade/gerar.py` (Chrome headless + Pillow). Gera capa-1 a capa-3, grade-3x3 e guia-safezone.
Da referência usamos só a ideia (cor fixa, título grande, selo de série). Mascote, cores, frases e layout deles ficam de fora.

## Ideia central
O tipo é o personagem. Sem mascote, o que marca a grade é o título gigante com uma palavra em marca-texto.
Uma peça tem um único gesto forte: a tarja. Todo o resto fica quieto.

## Cores
| token | hex | uso |
|---|---|---|
| fundo | #0B2E2A | cor dominante, fundo padrão |
| verde | #00A884 | fundo de ritmo: 1 em cada 4 posts |
| lima | #C6F36B | tarja da palavra no fundo escuro, selo, texto da tarja no fundo verde |
| texto | #F1F6EE | título no fundo escuro |
| apoio | #A9C2BC | linha de apoio e assinatura no fundo escuro |

Contraste (WCAG): texto/fundo 13,4:1; apoio/fundo 7,7:1; lima/fundo 11,4:1; fundo/verde 4,8:1. Tudo passa AA.
Proibido: lima como texto sobre verde (contraste baixo); branco puro; gradiente; sombra; outra cor.

## Tipografia
Fonte única: Onest (local em /home/user/animation-films/public/duelo/onest-latin.woff2, OFL).
| papel | peso | tamanho (1080 px) | entrelinha | espaçamento |
|---|---|---|---|---|
| título | 800 | 168 px (mín. 140) | 0,97 | -0,045em |
| apoio | 500 | 44 px | 1,2 | 0 |
| selo | 600 | 36 px (mínimo) | 1 | -0,01em |
| assinatura | 600 | 36 px | 1 | 0 |
- Título em frase (sentence case), nunca caixa alta. 3 a 4 linhas, 2 a 3 palavras por linha, quebra manual.
- Título com no máximo 6 palavras. Não cabe → corta a frase, não diminui a fonte abaixo de 140 px.
- Sem itálico, sem sublinhado, sem contorno.

## Palavra destacada (tarja)
- Exatamente 1 palavra por capa. É a palavra que muda o sentido da frase (o verbo ou o contraste), não o nome da série.
- Fundo escuro: tarja lima #C6F36B, texto #0B2E2A. Fundo verde: tarja #0B2E2A, texto lima.
- Tarja: padding 0,03em em cima, 0,07em embaixo, 0,1em nos lados; raio 0,06em; recuo de -0,1em para alinhar a letra com a margem.
- Pontuação fica fora da tarja.
- A tarja fica atrás do texto (z-index abaixo das letras, num contexto isolado). Nenhuma letra pode ficar coberta: nem descendente da linha de cima ("g" de "Bingo"), nem acento da linha de baixo ("ê" de "você").
- A linha com tarja ganha +0,06em de entrelinha (0,97 → 1,03 no título).

## Selo de série
- Pílula com contorno de 3 px, altura 76 px, raio 38 px, ícone de linha SVG 38 px (traço 2,2, ponta redonda) + nome da série.
- Posição: x 80, y 290 (canto superior esquerdo da safe zone). Nunca no canto direito, onde ficam os botões do Reels.
- Cor: lima no fundo escuro, #0B2E2A no fundo verde. Sem emoji.
- Séries atuais (pilares do REPERTORIO.md):
| série | ícone | pilar |
|---|---|---|
| Gestão | calendário | P1 gestão da academia |
| Gymates | troféu | P4 Gymates e comunidade |
| Vida de dono | chave | P5 humor da rotina do dono (Bingo do dono) |
| Opinião | megafone | P6 opinião do setor |
- Série nova → ícone de linha novo, mesmo traço. No máximo 5 séries ativas.

## Grid e safe zone (Reels 1080x1920)
- Safe zone: y 230 a 1440. Faixa direita de 230 px livre (x 850 a 1080) em toda a altura útil.
- Margem esquerda 80 px. Largura máxima de texto: 770 px (x 80 a 850).
- Recorte da grade do perfil (3:4): y 240 a 1680. Selo, título e assinatura caem dentro dele e da safe zone.
- Linhas-guia: selo em y 290; título começa em y 470; apoio 64 px abaixo do título; assinatura em y 1368.
- Abaixo de y 1440: nada. Ali entram legenda, nome e áudio do Instagram.
- Prova: guia-safezone.png (vermelho = zona proibida; tracejado = recorte da grade).
```
y 0    ┌──────────────────────────┐
       │  (interface IG)          │
y 230  ├──────────────────┬───────┤
y 290  │ [selo]           │       │
y 470  │ TÍTULO           │ 230px │
       │ GIGANTE          │ livre │
       │ [palavra]        │       │
       │ apoio            │       │
y 1368 │ @meuzapi         │       │
y 1440 ├──────────────────┴───────┤
       │  (legenda, áudio)        │
y 1920 └──────────────────────────┘
```

## Regras de capa de Reels
1. Fundo chapado: #0B2E2A ou #00A884. Sem foto atrás do título.
2. Ordem fixa: selo → título → apoio OU objeto (opcional) → @meuzapi.
   - Apoio: 1 frase, até 2 linhas.
   - Objeto (prova visual): print real do produto (card do /xp, tela do painel), capturado com Playwright em deviceScaleFactor 3 e só reduzido (nunca ampliar; gerar.py barra imagem menor que 600 px), retângulo com raio 20 px, largura 600 px. Com objeto, o título tem no máximo 3 linhas. Nunca foto de banco, pessoa gerada, colagem nem recorte em círculo.
3. Alinhado à esquerda. Nada centralizado.
4. Capa = quadro 0 do vídeo quando possível (o gancho já aparece no primeiro segundo).
5. Texto público segue REGRAS.md: sem travessão, sem "IA", sem preço, sem %. Tema proibido de 23/12 continua valendo.
6. Capa nunca abre com tela vazia ou "..." (o 1º segundo do maior Reels da referência é fraco por isso).
7. Teste final: miniatura de 360x480 legível de longe (ver grade-3x3.png).

## Texto animado e ritmo (Reels)
- Quadro 0 e último quadro seguem esta grade (cor, selo, título com tarja, @meuzapi). Assim Bingo, Duelo e os próximos ficam na mesma família.
- Texto entra palavra por palavra com as curvas do curto aprovado (/home/user/animation-films/src/films/meuzapi-atendimento.tsx, base do ATEND curto): `Enter` (entrada com blur 14 px, sobe 30 px, ease out cubic, 0,25 s) e `bounce` (0,35 s, overshoot 0,18). Reusar essas funções, não criar curva nova.
- 1 frase por tela, de 3 a 4 s. Troca de tela em corte seco.
- Legenda na tela o tempo todo, dentro da safe zone. Trilha original sem direitos de terceiros.
- Render no Remotion (/home/user/animation-films), mesmas cores e fonte.

## Regras de grade
- Ritmo de cor: post 1, 5, 9... saem no verde (1 em cada 4). Numa grade de 3 colunas isso forma uma diagonal, nunca uma coluna inteira.
- Rodízio de série: nunca 2 posts seguidos da mesma série (mesma regra de pilar do REGRAS.md).
- Evitar a tarja na mesma linha em 3 posts seguidos, para não formar uma faixa reta na grade.
- Carrossel usa a mesma capa (1080x1350: mesmo selo e título, assinatura em y 1200). Slides internos levam o contador de página no canto inferior esquerdo, só quando o conteúdo é sequência.
- Carrossel não distribui (referência: nenhum passou de 3 interações). A grade se apoia em Reels; carrossel entra no máximo 1 a cada 4 posts.
- Prévia: grade-3x3.png. Os 6 títulos além das 3 capas são de exemplo e saem do REPERTORIO.md. Exemplo nunca usa pauta DESCARTADA em DECISOES.md.

## ESTILO VISUAL do site (bloco único; colar no briefing de qualquer tela pública)
- Paleta claro: fundo #F6F9F2, texto #0B2E2A, apoio #41545A, destaque lima #C6F36B. Escuro: fundo #0B2E2A, cartão #10372F, texto #F1F6EE, apoio #A9C2BC, destaque lima; #00A884 só em ícone, foco e link.
- Fonte única Onest. Título 800, -0,04em. Corpo 16 px, linha até 70 caracteres.
- Seção: capa = 1 destaque lima no título; prova (mock do produto) = sempre clara, como a tela real; CTA = botão lima com texto #0B2E2A; rodapé = fundo mais escuro que a página.
- Nunca: texto abaixo de 4,5:1; mais de um destaque por bloco; verde do WhatsApp (#25D366, #075E54) ou emoji. Alvo de toque mínimo 44 px.
- Código: public/portal.css § ESTILO VISUAL. Fonte da técnica: instagram.com/p/DhV55xYkT5_ (ESTUDOS.md 25/12).

## Fora deste sistema
- Mascote próprio: proposta ao Davi (muda a marca), não usar até ele decidir.
- Gymates usa a própria marca (#22C55E, #A3E635, Oxanium) dentro do app. Nas capas do @meuzapi vale este sistema.
