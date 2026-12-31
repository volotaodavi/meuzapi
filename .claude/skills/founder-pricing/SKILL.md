---
name: founder-pricing
description: >-
  Acha o preço que o comprador paga de verdade, em reais (R$). Lê as quatro
  respostas de preço de cada comprador do painel do founder-consumer e monta a
  faixa de sensibilidade a preço Van Westendorp (barato demais, pechincha,
  ficando caro, caro demais), compara com o que o concorrente cobra de fato e com
  a margem do CFO, e recomenda um preço, uma escada de planos (bom / melhor /
  ótimo) e uma oferta de abertura para testar. Use quando o usuário disser
  "quanto cobrar", "precificar", "R$ X está caro?", "estratégia de preço", "qual
  preço", "how much should I charge", ou depois do painel de compradores.
argument-hint: "[preço atual em R$]"
---

<!-- Adaptado para PT-BR e R$ pela MeuZapi, original MIT de Jakeschincariol/founder-skill (licença em ../founder-LICENSE-MIT.txt). -->

# founder-pricing

Preço é a alavanca mais rápida da margem e a que o empreendedor mais chuta. Esta
skill define o preço a partir de três coisas que dá para conferir: o que os
compradores disseram, o que o concorrente cobra e o que o negócio precisa ganhar.

Idioma e moeda: fale com o usuário em português do Brasil. Todo valor em reais,
no formato R$ 1.234,56. Nunca use cifrão sozinho nem dólar.

Ferramenta nesta pasta:

```bash
python3 "${CLAUDE_SKILL_DIR}/van_westendorp.py" founder/panel/answers --price 97 --out founder/pricing-curve.md
```

`--price` aceita `97`, `97.00` ou `97,00`. O relatório sai em R$.

## Passo 1: o que os compradores disseram

Se o `/founder-consumer` rodou, todo comprador respondeu quatro perguntas de
preço. Rode a ferramenta em `founder/panel/answers` (ou num CSV com as colunas
`too_cheap, cheap, expensive, too_expensive` de pesquisa real, que sempre vale
mais que resposta simulada). Ela mostra:

| ponto | significado |
| --- | --- |
| PMC | abaixo disso, gente demais acha barato demais para ser bom |
| OPP | o preço com menos resistência para os dois lados |
| IPP | onde tantos acham pechincha quanto acham caro |
| PME | acima disso, gente demais não compra |

De PMC a PME é a faixa aceitável. Se o painel não rodou, diga e ofereça rodar
`/founder-consumer --quick` antes. Não invente faixa.

## Passo 2: o que o concorrente cobra

De `founder/competitors.md` (ou pesquise agora, na página pública de preço de cada
um, com link): o preço dos substitutos mais próximos para o mesmo trabalho. Anote
o que cada preço inclui, para comparar igual com igual. Um sistema de atendimento
para academia se compara com outros sistemas de atendimento e com a recepcionista
ou o tempo do dono que ele substitui, não com um aplicativo grátis qualquer.

## Passo 3: o que o negócio precisa

De `founder/numbers.json`: o custo variável por unidade e o ponto de equilíbrio.
Rode a ferramenta do CFO em dois ou três preços candidatos para ver margem e
equilíbrio em cada um:

```bash
python3 "${CLAUDE_SKILL_DIR}/../founder-cfo/unit_economics.py" founder/numbers.json --price 127
```

## Passo 4: decidir

Escreva `founder/pricing.md`:

1. **O preço** e por quê: onde fica na faixa aceitável, contra os concorrentes, e
   a margem que dá (da ferramenta, não de chute).
2. **A escada**, se o negócio comporta: bom / melhor / ótimo (tamanho, pacote,
   assinatura, plano anual) com um motivo para subir cada degrau.
3. **A oferta de abertura**: preço ou bônus de lançamento que não ensina o
   comprador a esperar desconto, com data para acabar.
4. **O que testar com comprador real**: dois preços dentro da faixa e como testar
   (duas páginas, pré-venda em cada, teste A/B na proposta).
5. As três objeções de preço do painel, ao pé da letra, para o marketing responder.

## Regras

- Resposta de preço de comprador simulado escolhe o que testar. Não é prova.
- Nunca ponha preço abaixo do custo variável para "comprar" cliente sem dizer,
  e por quanto tempo o CFO diz que o negócio aguenta.
- Sem âncora falsa: nada de "de R$ X por" com preço que nunca foi cobrado.

## Saída

`founder/pricing-curve.md`, `founder/pricing.md`. Se o preço mudou, atualize
`founder/numbers.json` e rode o `/founder-cfo` de novo. Próximo: `/founder-offer`.
