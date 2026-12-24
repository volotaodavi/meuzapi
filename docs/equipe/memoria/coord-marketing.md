# Memória: coord-marketing

Regra (REGRAS.md § Memória): ler antes de trabalhar; gravar ao terminar; até 5 linhas por entrada; só acrescentar; sem dado pessoal nem segredo; sem fonte não entra.

## Referências (link, data, o que aprendi)
- https://about.instagram.com/blog/announcements/break-down-how-instagram-search-works | 2026-12-24 | busca do IG pesa texto digitado (usuário, bio, legenda) → frase específica na legenda.

## Padrões que funcionam
- 2026-12-24 @v4company (business_discovery, 50 posts): "Comente PALAVRA e receba X na DM" → comentários mediana 66,5 x 17 sem; capa = verbo gigante + tarja. Fonte: marketing/referencias/v4company.md.
- 2026-12-11 Reels SUMIU 10 s, gancho de identificação → alcance 104 (único fora de seguidores). Fonte: marketing/diretor/BASE.md.
- 2026-12-24 gancho "Dono de academia quando a turma das 15h tem 1 aluno" deu hookscore 43,4; número + custo ("Turma das 15h: 1 aluno. E você paga o professor.") deu 58,4 → pôr o que se perde no gancho. Fonte: hookscore.py, docs/equipe/rotina/2026-12-24-marketing.md.

## Erros a não repetir
- 2026-12-22/24 skip 75 a 100% em ATENDIMENTO, Gymates, Duelo → gancho perde antes de 3 s. Fonte: BASE.md métricas 23 e 24/12.
- Legenda ATENDIMENTO reprovada 3x → sempre 3 opções ranqueadas (TAREFAS.md pedido 22/12 (4)).
- 2026-12-24 Reel Gymates v2 reprovado pelo Davi: cara de template (glow + iPhone inclinado), 17,7 s sem troca, título 88 px. v5 aprovado 8,7: corte seco a cada <= 1,7 s, título 140 px, mock copiado do código real /xp (texto e fluxo: toque fecha folha → toast). Fonte: DECISOES 24/12.
- 2026-12-24 `claude -p --agent` serve de crítico/CEO (leitura), mas não escreve nem lê scratchpad → passar texto por stdin; editor-video sem Write em -p → coord edita. Medir layout com Playwright (seek GSAP) antes de render.
