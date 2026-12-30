# Memória: coord-ti

Regra (REGRAS.md § Memória): ler antes de trabalhar; gravar ao terminar; até 5 linhas por entrada; só acrescentar; sem dado pessoal nem segredo; sem fonte não entra.

## Referências (link, data, o que aprendi)
- 2026-12-25 HyperFrames instalado; pipeline GSAP em animation-films/html-motion. Fonte: ESTUDOS.md 25/12.
- 2026-12-25 TTS: voz Celina escolhida pelo Davi (lançamento Gymates); Ana Alice e Kokoro reprovadas; grafia fonética "Djim-mêits". Fonte: DECISOES.md 25/12.

## Padrões que funcionam
- 2026-12-25 comum: ler BASE.md antes de qualquer peça. Mesa: proposta → crítica por outro agente → réplica → CEO fecha (mesa/MODELO.md). Tudo passa pelo CEO; só R6 sobe para main. Escala 5x2 (seg a sex). Caveman entre agentes. Fonte: REGRAS.md, DECISOES.md 24 e 25/12.
- 2026-12-24 403 no portal.css = desafio anti-robô da Vercel em rajada de curl (17/200), 0 em 20 cargas no navegador (rotina/2026-12-24-ti.md).

## Erros a não repetir
- 2026-12-28 conflito do status = `index.json` agregado versionado; script refaz índice dos arquivos por agente. Merge manual do branch ainda pode conflitar nele → refazer igual. Fonte: test/status-agente.test.js.
- 2026-12-24 lhci, unlighthouse, linkinator, pa11y-ci, backstopjs (npm -g) e pytrends (pip --user) instalados; Chromium `/opt/pw-browsers/chromium-1243/chrome-linux64/chrome` via executablePath; `PUPPETEER_SKIP_DOWNLOAD=1` no install (rotina/2026-12-24-ti.md).
- 2026-12-24 skillspector em pacote grande (backstopjs) estoura tempo → escanear por pasta; fonte e bundle minificado dão SC9/OH1 falso positivo (rotina/2026-12-24-ti.md).
- 2026-12-24 pytrends com `python3 -I` não acha módulo (ignora site do usuário) → rodar sem `-I` em pasta vazia.
- 2026-12-24 Reel IG sem login: embed/captioned pode dar httpErrorPage; UA `facebookexternalhit/1.1` na URL /reel/ dá og:url (autor) e og:description (legenda); business_discovery pode vir sem media_url (áudio protegido) → mp4 indisponível (ESTUDOS.md 24/12).
- 2026-12-25 Reel sem media_url no business_discovery → `yt-dlp --no-cookies URL` baixa público sem login. faster-whisper com PyAV quebrado (`metadata_errors`) → ffmpeg s16le 16k + numpy array.
- 2026-12-25 skillspector sem chave LLM → usar `--no-llm`; CRITICAL agregado só com HIGH falso positivo (texto sobre .npmrc) → revisar linha a linha. HyperFrames: `HYPERFRAMES_NO_TELEMETRY=1` sempre (ESTUDOS.md 25/12).
- 2026-12-25 yt-dlp IG 429 na URL /reel/ → trocar para /p/<id>/ após pausa baixou (ESTUDOS.md 25/12 DhWKvqnTaUg).
- 2026-12-25 Reel "agentes conversando" = esquete, sem ferramenta; debate real R$ 0 = mesa em arquivo (proponente → crítico → réplica → CEO) ou time SendMessage (flag já ligada, só sessão principal) (ESTUDOS.md 25/12).
- 2026-12-25 subagente não chama outro subagente → orquestrador encadeia. Agente sem Bash não afirma nota de ferramenta sem rodar. Chip Agents pago e conectores pagos bloqueados → não comprar, não criar conta. Fonte: DECISOES.md 25/12.
- 2026-12-25 Playwright só no npm global → em script fora do repo usar `require(execSync('npm root -g')+'/playwright')`; 30 cargas reais (5 páginas, celular e desktop) → 0 desafio 403 da Vercel. Fonte: R3 25/12.
- 2026-12-25 script que publica: opção desconhecida tem de dar erro (nunca virar publicação real) e falha depois de publicar não sai como ERRO (repetir = post duplicado). Fonte: scripts/ig-publicar-reel.js.
- 2026-12-25 Overpass: overpass-api.de cai no proxy (ws_closed) e private.coffee dá 504 às vezes → maps.mail.ru responde. OSM Brasil: Campinas 122 academias, só 14 com site e 2 com IG → serve de descoberta, não de sinal. Fonte: ESTUDOS.md 25/12 natmedeiros.
- 2026-12-25 owner de post IG sem login: embed/captioned dá `UsernameText`; UA facebookexternalhit segue 302 → og:url com @. Fonte: ESTUDOS.md 25/12.
- 2026-12-25 Reel @oandrenuneu "12 agentes" = anúncio da Equipe IA paga; repo grátis com skill pronta: aijacob/onbrand (MIT, zero deps) funciona em pt-BR para termo, palavra proibida, emoji, travessão; tom é do inglês. Skill de "pesquisa de viral" no GitHub quase sempre = Apify (conta) → BLOQUEADO. Fonte: ESTUDOS.md 25/12 DhWKX1UBBUT.
- 2026-12-28 403 da Vercel no curl não prova site fora: 9/15 no curl e 0/30 no navegador, mesma máquina, minutos de diferença → medir os dois e contar `x-vercel-mitigated`. Fonte: rotina/2026-12-28-ti.md.
- 2026-12-29 gaphunter (MIT, só prompt + template) LIBERADO; skill de review mining quase sempre = Apify → checar coleta antes. Sites de review: G2/TrustRadius/Reclame Aqui 403, Capterra BR 410, jina.ai 401 neste IP; Software Advice 200 com bloco "Cons" no HTML. skillspector AE1 em HTML grande = limite do parser, não achado. Fonte: ESTUDOS.md 29/12 DhegG7cuEdF.
- 2026-12-29 Reel UX sem ferramenta → aplicar padrão direto no código (Postel, validação na hora, botão 0,1 s) em vez de procurar skill. Playwright pós-envio mostrou "Recebemos!" fora da vista no celular → sempre print depois do sucesso, não só do formulário. business_discovery: `shortcode` não é campo → usar `permalink`. Fonte: ESTUDOS.md 29/12 DhgnWqSsdqw.
- 2026-12-30 Uptime Kuma local (MIT) = monitor da R3: `/home/user/uptime-kuma-data/start.sh` (127.0.0.1:3002, sem proxy no env) + `KUMA_PROXY="$HTTPS_PROXY" node /home/user/uptime-kuma-data/kuma-setup.js` (idempotente; `dedup` apaga repetido). Status: `curl -u coordti:$(cat .admin) :3002/metrics | grep monitor_status` (1 = UP). Porta do proxy muda por sessão → rodar setup de novo. Fonte: ESTUDOS.md 30/12 DhkmzA_RoDb.
- 2026-12-30 Reel "7 ferramentas grátis" = quase tudo servidor 24/7; Vercel não hospeda → só local ou PRECISA DO DAVI. Checar se "grátis" é self-host antes de prometer.
- 2026-12-30 Reel DhiWMSOt9Hd (checklist anti-hack): legenda só CTA → conteúdo no áudio (yt-dlp /p/ + faster-whisper small). Auditoria: 60/60 tabelas com RLS no schema.sql, SQL parametrizado, headers ok, npm audit 0, histórico sem segredo real. Lacunas: cron aceita UA "vercel-cron" sem CRON_SECRET, TLS do banco sem verificar CA (DB_CA_SUPABASE), sem audit log, backup Supabase não confirmado.
- 2026-12-30 Teste de integração roda local: `pg_ctlcluster 16 main start` + `TEST_DATABASE_URL=postgres://postgres:teste@127.0.0.1:5432/meuzapi_teste npm test` (60/60, 0 skip). Provar teste novo: voltar só o src antigo (git show HEAD:arq) e ver falhar. Fonte: commit fix(seg) 30/12.
- 2026-12-30 Reel Dhk6O9dRwYh (4 ajustes Opus): legenda sai no `--write-info-json` mesmo com 429 no mp4; mp4 por /p/ em pasta nova (pasta velha do rascunho tem mp4 de outro Reel → yt-dlp pula). icm-architect (MIT) em .claude/skills; teste = `python3 -I .claude/skills/icm-architect/scripts/links.py <pasta>` (exit 1 = link quebrado). Ponytail já ativo, LIBERADO. `/autocompact` e modelo dos agentes = config → só Davi/CEO. Fonte: ESTUDOS.md 30/12 Dhk6O9dRwYh.
- 2026-12-30 business_discovery traz `view_count` em media (Reels) → múltiplo sobre a mediana da conta sai exato: scripts/ig-outliers.js (radar). Reel "6 agentes" = fluxo que já tínhamos; guia por "comenta palavra" = isca com login → BLOQUEADO. scratchpad/reel é compartilhado com outro agente → baixar em pasta própria por Reel. Fonte: ESTUDOS.md 30/12 DhlFcl5KGsD.
- 2026-12-30 Reel checklist legal (DgQjCKXttlQ) sem ferramenta → auditar código direto. axe sem dependência nova: Playwright global (createRequire /root/node-tools/node_modules/) + axe.min.js de /home/user/wacrm/node_modules/axe-core + servidor estático de public/ em 127.0.0.1. Achou th 4,37:1 e tabela rolável sem tabindex. Gymates sem excluir conta do aluno → proposta, precisa Davi. Fonte: ESTUDOS.md 30/12 DgQjCKXttlQ.
