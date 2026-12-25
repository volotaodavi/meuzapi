# Memória: editor-video

Regra (REGRAS.md § Memória): ler antes de trabalhar; gravar ao terminar; até 5 linhas por entrada; só acrescentar; sem dado pessoal nem segredo; sem fonte não entra.

## Referências (link, data, o que aprendi)

- 2026-12-24 https://www.instagram.com/p/DggKEnImMQl/ (@o.bonatti): prompt = formato+GSAP → duração → estilo 1 linha → marca → cenas em setas → logo+tagline. Transcrição em marketing/referencias/obonatti-prompts-motion.md.
- 2026-12-25 voz: Celina escolhida pelo Davi para lançamento Gymates; Ana Alice reprovada pelo Davi ("voz tá ruim"); Kokoro reprovada antes. TTS: grafia fonética "Djim-mêits". Fonte: DECISOES.md 25/12.
- 2026-12-25 publicações: Bingo 24/12 19h https://www.instagram.com/reel/DhWOlTjSXBk/ ; João 25/12 11h; lançamento Gymates proposto seg 28/12 19h. Fonte: DECISOES.md 24 e 25/12.

## Padrões que funcionam
- 2026-12-24 html-motion (animation-films/html-motion): globalTimeline.pause(0) no addInitScript + seek(t) por quadro → determinístico (teste: x=150 em t=0,5 de tween 0→300/1 s). 14 s 1080x1920 ≈ 4 min de render.
- preview.mjs para quadro-chave antes do render completo; mini celular sem texto (esqueleto) → respeita fonte mínima 36 px.
- 2026-12-25 comum: ler BASE.md antes de qualquer peça. Mesa: proposta → crítica por outro agente → réplica → CEO fecha (mesa/MODELO.md). Tudo passa pelo CEO; só R6 sobe para main. Escala 5x2 (seg a sex). Caveman entre agentes. Fonte: REGRAS.md, DECISOES.md 24 e 25/12.
- 2026-12-25 vídeo: corte a cada 1,5 a 3,5 s; nada parado > 1,7 s; títulos 140 px; telas reais do /xp; sem vermelho fora da paleta; quadro 0 = verbo gigante + tarja lima (C15). HyperFrames instalado; pipeline GSAP em animation-films/html-motion. Fonte: marketing/diretor/PORTA-QUALIDADE.md.

## Erros a não repetir
- 2026-12-24 tarja cobre letra vizinha ("Binao") → tarja atrás do texto + 0,06em de entrelinha (DECISOES.md Bingo).
- Emoji na tela reprovado pelo Davi → só ícone SVG da marca (TAREFAS.md 22/12 (2)).
- 2026-12-24 page.evaluate devolvendo Timeline do gsap → serialização circular trava o render. Sempre `{ seek(); }` sem retorno.
- 2026-12-24 gsap.set fora do timeline reaplica a cada seek → texto aparece antes da hora. Estado inicial via tl.set(...,0) ou CSS.
- 2026-12-24 background-clip:text em span com várias .w transformadas some → cor por palavra (span.v em cada palavra).
- 2026-12-24 Gymates lançamento REFAZER (sem voz, gancho fora do quadro 0, foguinho sem número, fim sem pedido) → v2: gancho da legenda visível em t=0 (opacity 1 no CSS, só pulso), número de exemplo + "exemplo" em toda tela de app, pedido da legenda na tela final, tempos em const T para ressincronizar com a voz. Logo de abertura só gasta o quadro 0.
- 2026-12-24 ressincronizar reel html pela voz: MAPA [voz, cena] + seek(T)=cena(interp) → sem reescrever tempos; trilha.py usa mesmo mapa (np.interp nos eventos, acorde estica). Pausas internas da frase via silencedetect -38dB d=0,12.
- 2026-12-24 loudnorm 2 passadas linear encurta áudio ~0,09 s → encode com -af apad -t DUR, nunca -shortest (perdeu 3 quadros). loudnorm TP mínimo -9.
- 2026-12-25 subagente não chama outro subagente → orquestrador encadeia. Agente sem Bash não afirma nota de ferramenta sem rodar. Chip Agents pago e conectores pagos bloqueados → não comprar, não criar conta. Fonte: DECISOES.md 25/12.

## 2026-12-24 gymates-lancamento ressincronia voz
- T = início de cada frase (voz-tempos.txt); fim = última fala + 0,6 s (render.mjs faz fade 0,6 s no fim → não cortar a cauda).
- Trilha: cópia de joao-academia/trilha.py com ANC remapeado para o T novo; -17 dB sob a voz.
- -14 LUFS sem estourar TP: volume + alimiter a 192 kHz (limit 0,74) → MP4 final -13,9 LUFS, TP -2,6 (ebur128 peak=true).

## 2026-12-25 gymates-lancamento v4 voz Celina
- Troca de voz sem reescrever tl: arrays T (voz nova) e VELHO (voz antiga) por onset de silencedetect; tl.pause(0) + gsap.to({}, {duration, onUpdate: tl.seek(cena(time))}) no globalTimeline → render.mjs intacto.
- trilha.py: voz(t)=interp(interp(t, ANC), VELHO, T); DUR=18,3. Mix: trilha -17 dB, +9,7 dB, alimiter 0,74 a 192 kHz → MP4 -13,9 LUFS, TP -2,4.
- Conferência: freezedetect n=-60dB d=1.7 (0 trechos) + pixel máx. do título ≤ 850 (839 em "primeiro").

## 2026-12-25 joao-academia refeito (R6 7,3)
- Quadro 0 = gancho "PARA." 160 px em tarja lima girada -3deg + linha 54 px; sai em 0,9 s cena, fala entra por máscara. 180 px estoura 620 px com pulso de escala.
- Vermelho trocado: fundo preto→#0B2E2A, "Qual deles?" lima, foco avatar #00A884.
- Refazer só vídeo: áudio copiado do MP4 antigo (-c:a copy) → LUFS intacto, sem remixar.
