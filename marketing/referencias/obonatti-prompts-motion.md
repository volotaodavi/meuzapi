# Referência: "Prompts para criar motion graphics com o Claude" (@o.bonatti)

- Link: https://www.instagram.com/p/DggKEnImMQl/ (carrossel, 1 capa + 5 vídeos de 15 s, 720x900)
- Legenda do post: "Agora você pode criar motions profissionais só usando o Claude"
- Baixado via Graph API business_discovery em 24/12/2026. Transcrição palavra por palavra a partir de crop em resolução cheia (ffmpeg) dos MP4.
- Uso: referência de método (HTML + GSAP, cenas em sequência de frases). Não copiar a marca, o visual nem o texto dele em peça nossa. Crédito em docs/equipe/CREDITOS.md.

## PROMPT 01: Apresentação de app

> Crie em HTML (1920x1080, fundo preto, GSAP) um motion de 30s estilo lançamento de app: minimalista P&B, headlines grandes com reveal palavra por palavra, mockups de UI, transições rápidas com echo trail e sem cortes secos. Marca: [NOME] | Logo: [LOGO] | Tagline: [TAGLINE]
>
> Cenas: abertura com o logo → [FRASE 1] → [FRASE 2] → [FRASE 3] → [FRASE 4] → [FRASE 5] → elementos formam o logo → logo + tagline. Crie a UI de cada cena de acordo com a frase.

## PROMPT 02: Showreel de motion

> Crie em HTML (16:9, GSAP) um showreel de motion designer de 15s que ensina princípios de animação. Visual: fundo alternando cinza claro e grafite, fonte condensada pesada, azul e vermelho de destaque, anotações manuscritas com setinhas.
>
> Cenas: bolinha quicando com rastro (squash & stretch) → vira o ponto final de "[FRASE DE ABERTURA]." → palavras animadas pelo próprio significado: [PALAVRA 1], [PALAVRA 2], [PALAVRA 3], [PALAVRA 4] → gráfico de easing (linear vs ease in-out) → cobrinha de pontos num grid (follow-through) → dial carregando até 100% (anticipation) → "[CARGO] / [NOME]." + nota manuscrita "[CTA]".

## PROMPT 03: Lançamento de app

> Crie em HTML (1920x1080, GSAP) um vídeo promocional de app de 30s, estilo lançamento da App Store: fundo escuro com brilho colorido, iPhone 3D flutuando, headline com palavra-chave em [COR], zoom na tela, cards saltando do celular e transições com blur.
>
> App: [NOME] | Logo: [LOGO] | Tagline: [TAGLINE]
> Cenas: [FRASE 1] → [FRASE 2] → [FRASE 3] → [FRASE 4] → [FRASE 5] → celulares em leque → logo + tagline.
> Crie a tela do app de cada cena de acordo com a frase.

## PROMPT 04: Produto em destaque

> Crie em HTML (1920x1080, GSAP) um comercial de 15s para [PRODUTO]: duas cores ([COR] e quase-preto), tipografia extra bold em caixa alta, o produto em 3D girando como protagonista, transições rápidas com motion blur e echo trail.
>
> Marca: [NOME] | Logo: [LOGO] | Tagline: [TAGLINE]
>
> Cenas: pontinho explode na tela → [FRASE 1] → close nos detalhes do produto → [FRASE 2] com o produto girando → [BENEFÍCIO 1] e [BENEFÍCIO 2] aparecendo em cards ao redor do produto → [FRASE 3] → [PALAVRA 1] [PALAVRA 2] [PALAVRA 3] → logo + tagline.

## PROMPT 05: Motion de apresentação

> Crie em HTML (1920x1080, GSAP) um vídeo de apresentação pessoal de 15s: fundo preto alternando com [COR], tipografia bold com uma palavra por frase em itálico serifado colorido, transições com wipes e íris, números com count-up.
>
> Dados: [NOME] | [CARGO] | Foto: [FOTO] | Instagram: [@]
>
> Cenas: linha vira pílula que forma o "O" do nome → foto em círculo com texto girando + [FRASE DE IMPACTO] → [DESTAQUE 1], [DESTAQUE 2] e [DESTAQUE 3] com infográficos animados → foto + nome + [CTA] com botão "Seguir" sendo clicado.

## O que tirei (método)

- Estrutura fixa: formato + biblioteca → duração → estilo em 1 linha (fundo, tipo, cor, transição) → marca → cenas em setas, uma frase por cena → fecho logo + tagline.
- Demo do PROMPT 03 (15 s): eyebrow pequeno + headline de 2 a 4 palavras com palavra-chave colorida, celular 3D à direita, troca a cada 2 a 2,5 s com blur, cards saindo da tela, leque de 5 celulares, logo.
- Nosso pipeline: /home/user/animation-films/html-motion (render.mjs). Prova: marketing/reel/auto/2026-12-24-gymates-lancamento.mp4.
