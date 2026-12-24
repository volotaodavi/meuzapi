# Memória: editor-video

Regra (REGRAS.md § Memória): ler antes de trabalhar; gravar ao terminar; até 5 linhas por entrada; só acrescentar; sem dado pessoal nem segredo; sem fonte não entra.

## Referências (link, data, o que aprendi)

- 2026-12-24 https://www.instagram.com/p/DggKEnImMQl/ (@o.bonatti): prompt = formato+GSAP → duração → estilo 1 linha → marca → cenas em setas → logo+tagline. Transcrição em marketing/referencias/obonatti-prompts-motion.md.

## Padrões que funcionam
- 2026-12-24 html-motion (animation-films/html-motion): globalTimeline.pause(0) no addInitScript + seek(t) por quadro → determinístico (teste: x=150 em t=0,5 de tween 0→300/1 s). 14 s 1080x1920 ≈ 4 min de render.
- preview.mjs para quadro-chave antes do render completo; mini celular sem texto (esqueleto) → respeita fonte mínima 36 px.

## Erros a não repetir
- 2026-12-24 tarja cobre letra vizinha ("Binao") → tarja atrás do texto + 0,06em de entrelinha (DECISOES.md Bingo).
- Emoji na tela reprovado pelo Davi → só ícone SVG da marca (TAREFAS.md 22/12 (2)).
- 2026-12-24 page.evaluate devolvendo Timeline do gsap → serialização circular trava o render. Sempre `{ seek(); }` sem retorno.
- 2026-12-24 gsap.set fora do timeline reaplica a cada seek → texto aparece antes da hora. Estado inicial via tl.set(...,0) ou CSS.
- 2026-12-24 background-clip:text em span com várias .w transformadas some → cor por palavra (span.v em cada palavra).
