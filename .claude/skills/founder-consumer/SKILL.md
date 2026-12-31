---
name: founder-consumer
description: >-
  O painel de consumidores. Sobe um enxame de subagentes compradores (padrão 100,
  --quick para 20) treinados no cliente-alvo do usuário, cada um com renda em R$,
  idade, comportamento de compra, cidade e objeção diferentes, mostra o mesmo
  pitch para todos e passa o negócio por 100 cenários de compra para ver quem
  compra, quem não compra e por quê. Apura taxa de compra por segmento, os motivos
  de quem não compra nas palavras deles, o que viraria um não e as respostas de
  preço para o founder-pricing. Use quando o usuário disser "as pessoas comprariam
  isso", "testar com cliente", "rodar o painel de compradores", "simular
  compradores", "quem é meu cliente", "validar demanda" ou "run the consumer panel".
argument-hint: "[--n 100 | --quick] [--seed S]"
---

<!-- Adaptado para PT-BR e R$ pela MeuZapi, original MIT de Jakeschincariol/founder-skill (licença em ../founder-LICENSE-MIT.txt). -->

# founder-consumer

A parte mais doida do pacote. Em vez de chutar se as pessoas vão comprar, você
pergunta a cem delas, cada uma um subagente fazendo um comprador específico tirado
do seu cliente-alvo. Você é o moderador. Você nunca responde por um comprador.

Idioma e moeda: fale com o usuário em português do Brasil. Renda e preço em reais,
formato R$ 1.234,56. Nunca use cifrão sozinho nem dólar.

O que o usuário digitou depois de `/founder-consumer`: `$ARGUMENTS`

## A ferramenta

Toda a contabilidade passa pelo `panel.py` desta pasta:

```bash
python3 "${CLAUDE_SKILL_DIR}/panel.py" <comando>
```

Abaixo, `PANEL` quer dizer exatamente isso. Se o caminho não expandir, use a pasta
base que o Claude Code mostrou para esta skill. O estado fica em `founder/panel/`.

## Passo 1: o cliente-alvo

Escreva `founder/customer.json` (formato: `customer.example.json` nesta pasta):

- `business` e `target`: quem é o cliente, numa linha específica.
- `income_period`: `"mes"` (renda mensal, como o brasileiro pensa salário).
- `segments`: 2 a 4 grupos com `share` e faixa `income` [mínimo, máximo] em R$.
  Baseie a faixa em dado público com fonte (IBGE PNAD Contínua, tabela SIDRA
  4659, rendimento médio por posição na ocupação) e escreva a fonte em `_fontes`.
  Sem fonte, diga que é chute.
- `behaviours`: 4 a 8 comportamentos de compra com `share` e uma linha `how`
  (cliente de todo dia, caça promoção, lê toda avaliação, fiel ao concorrente...).
- `objections`: as 4 a 8 dúvidas que esse comprador tem de verdade.
- `habits` (opcional): linhas do dia a dia que deixam o comprador concreto.
- `cities` (opcional): cidades brasileiras; cada comprador recebe uma.

Ancore em algo real. Use o que o usuário sabe dos clientes e, se o
`/founder-competitors` rodou, as reclamações em `founder/competitors.md`. Se o
usuário tem dado real (entrevista, avaliação, pesquisa), prefira ao seu chute e
diga o que é chute. Mostre o perfil em poucas linhas e deixe o usuário corrigir
antes de distribuir: cliente errado deixa o painel inteiro errado.

## Passo 2: o pitch

Escreva `founder/pitch.md`: o que o comprador veria de fato. O produto, o preço em
R$, onde e como conseguir, oferta de abertura. Três a seis linhas simples, sem
superlativo, nada que o negócio não entregue. Todo comprador vê exatamente isso.
Comentário `<!-- ... -->` no arquivo é nota interna e não vai para o comprador.

## Passo 3: distribuir e rodar

```bash
PANEL init --customer founder/customer.json --pitch founder/pitch.md --n 100
PANEL prompts
```

`init` distribui as cartas (mesma seed, mesmas cartas; a seed fica gravada).
`prompts` escreve um briefing por comprador e lista em ondas de 10. Para cada
onda, mande UMA mensagem com uma chamada da ferramenta Agent por comprador da onda
(a ferramenta Agent se chama Task em versões antigas do Claude Code):

- `subagent_type`: `general-purpose`
- `description`: `painel <id>`
- `prompt`: `Leia <caminho do briefing> e siga exatamente. É todo o seu briefing.`

Espere a onda inteira antes da próxima. O Claude Code roda cerca de 10 chamadas
ao mesmo tempo por padrão, então 100 compradores são 10 ondas. Depois da última:

```bash
PANEL check      # lista respostas faltando ou quebradas
PANEL prompts    # reescreve briefings só dessas; rode mais uma vez
PANEL tally
```

Se um comprador imprimiu o JSON na resposta em vez de gravar o arquivo (acontece),
arquive a resposta dele com `PANEL save <id>` e a resposta na entrada padrão;
`save` recusa o que não for resposta válida. Comprador que falha duas vezes fica
de fora e é contado no resultado. Nunca escreva resposta por um comprador.

Antes de rodar 100, avise que são 100 chamadas de subagente e sugira `--quick`
(20 compradores) para uma primeira olhada. Cada subagente grava um arquivo em
`founder/panel/answers/`; no modo de permissão padrão é uma aprovação por arquivo,
então sugira o modo aceitar edições (Shift+Tab) para a rodada.

## Passo 4: contar para o usuário

`PANEL tally` grava `founder/panel/results.md` e `results.json`. Entregue:

1. A manchete: "8 compram · 12 não compram" e a taxa de compra.
2. Quem compra e quem não: as linhas de segmento e comportamento que mais diferem.
3. Por que não compram: os três motivos principais com uma frase de cada, como
   escrita.
4. O que viraria um não: as respostas que mais se repetem.
5. Uma frase sobre o que mudar antes de gastar dinheiro, e qual skill faz isso
   (pricing, offer, marketing).

## Limites honestos, diga uma vez

São compradores simulados. São bons para achar objeções, segmentos e palavras que
você não tinha pensado, e ruins para prever conversão real: modelo de linguagem
tende a concordar, então trate a taxa de compra como teto. Confirme as decisões
grandes com gente de verdade (lista de espera, pré-venda, página com preço) antes
de assinar qualquer coisa. Não apresente frase do painel como depoimento de cliente.

## O briefing que todo comprador recebe

O `panel.py` preenche a carta num modelo fixo (veja `BRIEF` no script): quem é o
comprador (nome, idade, segmento, renda em R$ por mês, cidade, comportamento de
compra, um hábito, a dúvida que vem à cabeça), o pitch palavra por palavra, a
ordem de não ser agradável e não inventar fato, e o JSON exato a gravar: compra ou
não, compras no primeiro mês, um código de motivo (preco, habito, necessidade,
confianca, qualidade, conveniencia, momento, valores, outro), o motivo com a voz
dele, a principal objeção, o que mudaria a cabeça dele e quatro respostas de preço
em R$ (barato demais, pechincha, ficando caro, caro demais). Nunca edite o
briefing de um comprador só.

## Saída

`founder/customer.json`, `founder/pitch.md`, `founder/panel/` (cartas, briefings,
respostas, resultado). Próximo: `/founder-pricing` lê as respostas de preço;
`/founder-offer` e `/founder-marketing` leem as objeções.
