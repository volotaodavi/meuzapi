# Estudos da equipe (só acrescentar no fim)

## 22/12/2026, coord-visual: carrossel educativo de negócio
- Aprendeu: top 5 carrosséis (Enzo, Next Fit, Sebrae, RD) têm objeto visual âncora, ritmo por alternância de fundo e rodapé que puxa a próxima tela.
- Instalou: nada.
- Fonte: Graph API (business_discovery) de 6 contas + blogs listados em docs/equipe/pesquisa/carrossel-estudo.md.
- Ideia aplicável: carrossel ZAP v2 (marketing/carrossel-zap/v2/) com celular sangrando na borda, noite visível e teaser "próxima" em toda tela.

## 2026-12-24 | coord-marketing | ser achado na busca do Instagram e no Google (conta com 3 seguidores)
- Aprendeu: busca do Instagram pesa, em ordem: texto digitado (usuário, bio, legenda, hashtag, local) → atividade de quem busca → popularidade. Popularidade joga contra nós → inferência: mirar frase específica ("WhatsApp da academia"), não termo amplo ("academia"). Frase e hashtag na legenda, não em comentário.
- Google: pode indexar post e Reel público desde 01/01/2020, se conta profissional, maior de 18 e opção de buscadores ligada. Poder indexar ≠ aparecer. alt_text via API: só imagem (única ou em carrossel, até 1000 caracteres), não Reel nem story.
- Nossa conta (Graph API, lida pelo assistente principal em 24/12): nome já traz "academias"; bio com 3 emojis, contra DECISOES.md linha 41; legenda do Reel Duelo sem "academia" nem hashtag. alt_text vazio nos 4 últimos posts: só é lacuna nos que forem imagem.
- Instalou: nada. Skill usada: ig-caption (termo em frase natural, até 5 hashtags como rótulo, não como alavanca de alcance).
- Fontes: https://about.instagram.com/blog/announcements/break-down-how-instagram-search-works (oficial) | https://buffer.com/library/instagram-search/ (secundária, base da parte Google) | https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media (oficial)
- Limites: ajuda do Instagram citada pelo Buffer não foi aberta; Buffer diz que bio não é pesquisável, oficial diz que é → vale o oficial. Buscas não trouxeram Reddit nem HN; nenhum relato medido de ganho. Opção de buscadores da nossa conta não conferida.
- Ideia (R$ 0), próximos posts: 1 a 2 frases de busca no corpo da legenda, 3 a 5 hashtags específicas, alt_text descritivo em toda imagem. PRECISA DO DAVI: bio sem emoji com "WhatsApp para academias" e cidade (se fizer sentido) + conferir opção de buscadores no app.
- Prós: rápido, reversível, vale para todo post novo. Contras: ganho incerto e sem prova medida, conta pequena perde em popularidade, não substitui Reel com envio. Medir: buscar as frases no app antes e depois (resultado varia por usuário → usar mesma conta).

## 2026-12-24 | coord-ti | veredito skillspector: 6 ferramentas de QA e SEO
- LIBERADO: @lhci/cli 0.18.0 (Apache-2.0), unlighthouse 0.20.0 (MIT), linkinator 8.1.0 (MIT), pa11y-ci 5.0.0 (LGPL-3.0, só CLI), pytrends 4.9.2 (Apache-2.0), backstopjs 6.3.25 (MIT, ressalva: score 100 por fontes e bundle minificado, sem achado CRITICAL).
- Motivo: achados HIGH conferidos linha a linha → falso positivo ou trecho que não usamos (`lhci server`). Scan sem LLM, sem dependências transitivas.
- Detalhe e prova: docs/equipe/rotina/2026-12-24-ti.md.

## 2026-12-24 | editor-video | pipeline HTML + GSAP → MP4 (método @o.bonatti)
- Instalado gsap 3.15.1 (npm, --ignore-scripts) em /home/user/animation-films/html-motion. Licença: Standard "no charge" (gsap.com/standard-license), grátis e comercial ok; proibido só em ferramenta no-code que concorra com Webflow.
- skillspector scan --no-llm em dist/gsap.min.js + package.json + README: nota 0/100, LOW, 0 achados (cobertura parcial: minificado). Pacote inteiro estourou 300 s. Veredito LIBERADO/BLOQUEADO → pendente coord-ti.
- Prova: marketing/reel/auto/2026-12-24-gymates-lancamento.mp4 (14 s). Transcrição dos 5 prompts: marketing/referencias/obonatti-prompts-motion.md.

## 2026-12-24 | coord-ti | Reel DhTlawSxrix (@oandrenuneu, "Equipe IA")
- Vídeo: Claude com 12 agentes de marketing (Diretor, Espião, Estrategista, Copywriter, Editor de vídeo, Motion, Social media, Carrossel, Página, Tráfego, Comercial, TI); "Modo Chefe" = dono fala só com Diretor; "Cérebro Mestre" = memória do negócio; nada vai ao ar sem ok.
- Produto: "Chip Agents", arquivo de prompt pago (R$ 297, checkout Hubla, equipeiahub.com). Sem repo público (gh search "chip agents", "Modo Chefe": nada). → BLOQUEADO: pago, sem licença, sem código para skillspector.
- mp4 não baixado: embed devolve httpErrorPage; Graph business_discovery traz o media sem media_url (provável áudio com direito autoral). Sem login → só legenda, capa e site.
- Ideia aplicável, R$ 0: já temos o mesmo desenho (CEO = Diretor, coordenadorias, APROVADO). Falta só "memória do negócio" única lida por todos antes de peça → candidato: consolidar BASE.md como Cérebro Mestre. Pró: menos texto genérico. Contra: mais um arquivo lido (tokens).
- Fonte: instagram.com/reel/DhTlawSxrix (og:description), bio.editiapro.com, equipeiahub.com.

## 2026-12-25 | coord-ti | Reel DhVcEochwp2 (@jeandrigue, "Claude divulga a loja")
- Vídeo (64 s, baixado sem login via yt-dlp público; business_discovery sem media_url de novo): passo 1 instalar skill de vídeo (tela do GitHub = heygen-com/hyperframes), passo 2 ligar conector social (nome borrado), passo 3 prompt "o que vendo" → 7 roteiros/semana, agenda 1 por dia, refaz os melhores.
- HyperFrames 0.10.69, Apache-2.0, 113k estrelas, commit 207bc8d de 24/12. skillspector --no-llm (sem chave LLM): CRITICAL agregado (100 e 93), só achados HIGH; revisados → falso positivo (PE3 = texto defensivo sobre .npmrc, P2 = comentário HTML de doc, TM1 = `cloud delete`). → LIBERADO com ressalva: telemetria desligada, sem `cloud/share/publish/login`.
- Teste: `hyperframes render -q draft` → out.mp4 1080x1920 3,0 s, texto renderizado ok (~10 s). Chrome headless-shell ausente → captura por screenshot (mais lenta).
- Conector: BLOQUEADO, não identificado (busca web sem resultado), SaaS com conta. Ideia aplicável R$ 0: Graph API já publica e lê métricas; loop "refazer o melhor" = R7 Radar + SWIPE.md.
- Fonte: instagram.com/reel/DhVcEochwp2 (og:description, mp4), github.com/heygen-com/hyperframes.

## 2026-12-25 | coord-ti | Reel DhWKvqnTaUg (@oandrenuneu, "funcionários de IA brigando")
- Vídeo 59 s (yt-dlp --no-cookies; /reel/ deu 429, /p/ baixou). Esquete encenada: Meet falso "Reunião diária · Equipe IA", mascotes pixel com cargo (Espião, Copywriter, Editor, Gestor de Tráfego, Diretor, +7 = 12), vozes dubladas.
- Mecanismo mostrado: handoff em cadeia Espião → Copywriter → Tráfego → Editor; "debate" é briga de crédito, sem crítica de conteúdo; Diretor modera ("Chega de conversa, tá tudo pronto, só falta seu OK"); 1 rodada; humano dá OK geral. Sem votação.
- Ferramenta/repo/comando: nenhum na tela nem na fala. CTA = "aula gratuita" na bio (funil de curso). → nada instalável; curso/funil BLOQUEADO (sem conta).
- Nosso estado: CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1 já em .claude/settings.json (time + SendMessage só na sessão principal; subagente não cria time). Rotinas = sessões principais → time viável, não testado em cron.
- Proposta R$ 0: "mesa" por peça em docs/equipe/mesa/<data>-<peca>.md: R1 proponente, R2 crítico (nota + 3 falhas com prova), R3 réplica, CEO fecha (APROVADO/REFAZER), máx 3 rodadas. Liga hoje na R2/R6: orquestrador chama subagentes em sequência no mesmo arquivo. Fase 2: teste de time com SendMessage numa R6.
- Fonte: instagram.com/p/DhWKvqnTaUg (og:title, mp4, transcrição faster-whisper small).

## 2026-12-25 | coord-visual | Carrossel DhV55xYkT5_ (@socialmediadeelite, "design do Claude sem referência sai genérico")
- 7 slides (yt-dlp /p/ deu só metadado; imagens via Graph API business_discovery children{media_url}). Técnica: prints de referência → comando de identidade → 3 paletas, par de fontes, regra por tipo de slide, 3 "nunca" → escolher → salvar bloco ESTILO VISUAL no Projeto.
- Ferramenta: nenhuma (usa skill de design do Claude, que já temos). CTA = curso pago "Destrava Social Media" → BLOQUEADO, sem conta. Nada instalado.
- Aplicado: bloco ESTILO VISUAL do site em marketing/identidade/SISTEMA.md + public/portal.css (tema escuro na cor da marca, 1 destaque, 44 px, sem emoji, sem verde WhatsApp). Comparação: marketing/design/2026-12-25-antes-depois.png.
- Ideia aplicável: todo pedido de tela ou arte cita o bloco ESTILO VISUAL em vez de descrever cor de novo. Próximo: mesmo bloco para /xp (Gymates).
- Fonte: instagram.com/p/DhV55xYkT5_ (legenda + slides 2 a 4).
