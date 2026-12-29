# Memória: ti-qa

Regra (REGRAS.md § Memória): ler antes de trabalhar; gravar ao terminar; até 5 linhas por entrada; só acrescentar; sem dado pessoal nem segredo; sem fonte não entra.

## Referências (link, data, o que aprendi)
- 2026-12-25 HyperFrames instalado; pipeline GSAP em animation-films/html-motion. Fonte: ESTUDOS.md 25/12, DECISOES.md 25/12.

## Padrões que funcionam
- 2026-12-25 comum: ler BASE.md antes de qualquer peça. Mesa: proposta → crítica por outro agente → réplica → CEO fecha (mesa/MODELO.md). Tudo passa pelo CEO; só R6 sobe para main. Escala 5x2 (seg a sex). Caveman entre agentes. Fonte: REGRAS.md, DECISOES.md 24 e 25/12.
- 2026-12-25 checar vídeo: corte 1,5 a 3,5 s; nada parado > 1,7 s; título 140 px; telas reais do /xp; sem vermelho fora da paleta; quadro 0 verbo gigante + tarja lima (C15). Legenda: detect ≥ 70, hookscore ≥ 50. Fonte: marketing/diretor/PORTA-QUALIDADE.md.

## Erros a não repetir
- 2026-12-25 agente sem Bash não afirma nota de ferramenta sem rodar. Subagente não chama outro subagente → orquestrador encadeia. Fonte: DECISOES.md 25/12.
- 2026-12-25 Chip Agents pago e conectores pagos bloqueados → não comprar, não criar conta. Fonte: DECISOES.md 25/12.
- 2026-12-29 storageState: login pela UI 1x num projeto setup, estado em pasta .auth (no .gitignore), reuso sem TEST_DATABASE_URL. Fonte: https://playwright.dev/docs/auth
- 2026-12-29 toHaveScreenshot: 1ª rodada = referência, threshold 0.2, hover contamina → mouse.move(-1,-1). Fonte: https://playwright.dev/docs/test-snapshots
- 2026-12-29 npm test: 43 testes, 35 pass, 5 fail "Cannot find module 'pg'" (node_modules vazio), 3 skip. Ambiente, não código. Fonte: rodada local 29/12.
- 2026-12-29 axe-core: @axe-core/playwright MPL-2.0 = dep nova → proposta; withTags wcag2aa cobre só o automático. Fonte: https://registry.npmjs.org/@axe-core/playwright e playwright.dev/docs/accessibility-testing
- 2026-12-29 erro a não repetir: rodar npm test sem npm install e reportar falha como bug. Checar node_modules antes.
