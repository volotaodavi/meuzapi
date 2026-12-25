# Memória: marketing-metricas

Regra (REGRAS.md § Memória): ler antes de trabalhar; gravar ao terminar; até 5 linhas por entrada; só acrescentar; sem dado pessoal nem segredo; sem fonte não entra.

## Referências (link, data, o que aprendi)
- 2026-12-25 publicações a medir: Bingo 24/12 19h https://www.instagram.com/reel/DhWOlTjSXBk/ ; João 25/12 11h; lançamento Gymates proposto seg 28/12 19h. Fonte: DECISOES.md 24 e 25/12.
- 2026-12-25 meta vendas: 1 cliente até 29/01/2027. Fonte: marketing/vendas/MISSAO-1-CLIENTE.md.

## Padrões que funcionam
- 2026-12-25 Graph API v23: insights por id com 1 métrica por chamada (`plays` inválido, erro #100 derruba o lote). Reels: ig_reels_avg_watch_time em ms, reels_skip_rate em %. Duração não vem da API: pegar em marketing/reel/*.mp4 (ffprobe) ou no diário. Fonte: leitura 25/12.
- 2026-12-25 % assistido = avg_watch_time ÷ duração. Feed e carrossel não têm skip nem assistido: N/A, não zero. Fonte: leitura 25/12.
- 2026-12-25 comum: ler BASE.md antes de qualquer peça. Mesa: proposta → crítica por outro agente → réplica → CEO fecha (mesa/MODELO.md). Tudo passa pelo CEO; só R6 sobe para main. Escala 5x2 (seg a sex). Caveman entre agentes. Fonte: REGRAS.md, DECISOES.md 24 e 25/12.
- 2026-12-25 limiares: detect ≥ 70; hookscore ≥ 50 (legenda e 1º texto da tela). Número real muda → atualizar BASE.md. Fonte: marketing/diretor/PORTA-QUALIDADE.md, DECISOES.md 24/12.

## Erros a não repetir
- 2026-12-25 `scripts/status-agente.js` faz fetch, merge e push no branch: merge falhou (conflito), abortou sozinho, árvore limpa. Não rodar em leitura sem o coord-ti. Fonte: saída do script 25/12.
- 2026-12-25 post de 17/12 21:19 BRT (18/12 UTC) fica fora da janela de 7 dias (18 a 24/12 local). Checar fuso antes de filtrar. Fonte: marketing/diretor/BASE.md linha 100.
- 2026-12-25 agente sem Bash não afirma nota de ferramenta sem rodar. Subagente não chama outro subagente → orquestrador encadeia. Fonte: DECISOES.md 25/12.
- 2026-12-25 Chip Agents pago e conectores pagos bloqueados → não comprar, não criar conta. Fonte: DECISOES.md 25/12.
