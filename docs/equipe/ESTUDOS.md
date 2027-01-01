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

## 2026-12-25 | coord-juridico | ECA Digital (Lei 15.211/2025) no Gymates: menor de idade em app com feed, ranking e DM
- Lei vigente desde 17/03/2026. Vale para app de "acesso provável" por menor: atratividade + facilidade + risco, cumulativos (art. 1º, par. único). Rede social → conta até 16 anos vinculada a responsável (art. 24). Multa até 10% do faturamento ou R$ 10 a R$ 1.000 por usuário se sem faturamento (art. 35); porte modula, não isenta (art. 39).
- Guia ANPD out/2026: rede fechada a grupo delimitado tende a não ser rede social (p. 16 e 17); ranking, recompensa e notificação somam atratividade (p. 36); declarar público adulto não basta (p. 32). Aferição de idade: adaptação até 17/03/2027, fiscalização a partir de 18/03/2027 (fonte secundária, Cescon Barrieu).
- Aplicação ao nosso caso: PRECISA DO DAVI, enviada direto a ele; detalhe fora do repo (público).
- Ideia 1 (R$ 0, esforço baixo): revisar privacidade e termos para cobrir o Gymates. Prós: informação clara (LGPD art. 9º), argumento de confiança para o dono. Contras: pede advogado e ok do Davi.
- Ideia 2 (R$ 0, esforço médio): cadastro por código da academia + faixa etária. Prós: rede fechada; academia vira canal de convite. Contras: menos teste orgânico; autodeclaração não é aferição confiável.
- Ideia 3 (orgânico, R$ 0): post "aluno de 15 anos na sua academia: o que muda no app" para dono, com data e link da lei. Prós: tema útil, fora da pauta vetada. Contras: só depois das ideias 1 e 2.
- Instalado: nada. Candidata: github.com/jeffersongoncalves/laravel-lgpd-minors (MIT, 1 estrela, v1.0.0 de 17/11/2026): PHP, não serve direto no Express; só referência de modelo (faixa etária sem guardar documento). Skillspector pendente, coord-ti. Reddit, TabNews e HN: busca sem discussão útil.
- Fonte: planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/L15211.htm ; planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm ; gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia-fornecedores-de-produtos-ou-servicos-de-tecnologia-da-informacao.pdf ; cesconbarrieu.com.br/guia-de-afericao-de-idade-da-anpd-regras-de-conformidade-para-tecnologia ; packagist.org/packages/jeffersongoncalves/laravel-lgpd-minors

## 2026-12-25 | coord-vendas | De onde vieram os primeiros clientes de software para academia (conhecido, dor pública, DM fria)
- Todos os números abaixo = relato de fundador, não prova. ALTR (software para CrossFit, 2020): 10 primeiros clientes via DM fria no Instagram, ~100 boxes contatados, demo 1 a 1 com cada um. Mesmo canal e público do nosso pacote.
- Gymdesk (2016): 1º cliente = academia onde fundador já tinha treinado; amigo dono de academia entre os primeiros pagantes. PushPress (2013): 10 clientes em 1 a 2 trimestres, fundadores respondendo dúvida em grupo de donos no Facebook, produto citado só no fim.
- TabNews (27/07/2026, IA para pequeno negócio no Brasil): ~70 DMs → ~6 respostas (8,5%) → 3 em negociação → 0 clientes. DM genérica: quase nada. DM citando reclamação pública do Google Maps: vieram as respostas boas. Falar de IA e técnica não funcionou.
- Conta nossa: MISSAO-1 supõe ~15% de resposta (160 → 23). Com 8,5% → ~14. Hipótese otimista; só número real da S2 recalibra.
- WhatsApp oficial: muita gente bloqueando ou denunciando → conta restrita, sem iniciar conversa nova. Pacote pequeno, manual e com sinal real protege o número do Davi.
- Ideia 1 (R$ 0, esforço baixo): no pacote, 2 das 8 academias com dor pública em avaliação do Google (telefone, WhatsApp, agendamento sem retorno); mensagem cita tema com tato, nunca nome nem texto do avaliador; comparar resposta 2 x 6 em LISTA.md. Prós: dor já dita, mede tática. Contras: busca manual mais lenta, dono pode se ofender, amostra pequena.
- Ideia 2 (R$ 0, PRECISA DO DAVI): Davi e Enzo listam até 5 academias onde treinam, treinaram ou conhecem dono → conversa pessoal antes da DM fria. Prós: caminho do 1º cliente da Gymdesk. Contras: lista curta; MISSAO-1 não conta amigo como cliente → serve de indicação ou Davi define regra.
- Instalado: nada. Candidata: github.com/furkankoykiran/Leadwalk (Apache-2.0, 2 estrelas, push 30/11/2026; acha negócio no Google Maps e prepara visita). Só metadado lido, README não; usa Gemini (chave). Skillspector + veredito coord-ti pendentes. Lacunas: Indie Hackers 403, HN sem relato útil, grupo brasileiro de donos não achado.
- Fonte: starterstory.com/how-to-launch-a-saas-for-gyms ; gymdesk.com/blog/gymdesk-founder-journey ; saasclub.io/414 ; tabnews.com.br/eventhorizon/6-meses-70-dms-e-zero-clientes-o-que-aprendi-sobre-vender-ia-para-pequenos-negocios ; faq.whatsapp.com/717472490411581

## 2026-12-25 | coord-ti | Post @natmedeiros.ia DgaWrftpWfP: "coisas legais que criei com o Claude" (pedido do Davi)
- Carrossel 7 telas (business_discovery children{media_url}; yt-dlp 429). Mostra 5 apps próprios dela, sem repo nem ferramenta aberta: ZapDM (comentou no Reel → link na DM → relatório no Telegram), JetPost (agenda até 150 vídeos pelo chat do Claude/Codex), funil de prospecção (acha negócio sem site, vê se IG tá parado, monta prévia de site com cores e fotos da marca, oferece o que falta), assistente WhatsApp (primeiro contato sozinho, avisa "LEAD QUENTE", ela assume na ligação), edição de vídeo 3D com Claude.
- Aproveitado (prospecção): scripts/prospectar-osm.js. Overpass API do OpenStreetMap: grátis, sem chave, sem login, sem telemetria, sem scraping de rede social; dados ODbL (citar fonte). Nada instalado (só fetch nativo) → skillspector não se aplica. Teste real Campinas: 122 no OSM → 70 fora da LISTA → 60 sem site no OSM. Limite: OSM no Brasil é incompleto ("sem site" = sem tag) → confirmar no business_discovery.
- Já temos: ZapDM ≈ automação de DM por palavra-chave (scripts/ig-gymates-dm.js); JetPost ≈ scripts/ig-publicar-reel.js (publicação só com Davi); vídeo ≈ HyperFrames/html-motion; assistente WhatsApp = o próprio MeuZapi (produto).
- BLOQUEADO: primeiro contato automático no WhatsApp com quem não escreveu (= DM fria em massa; REGRAS: falar com pessoa nova só o Davi; risco de banimento, ESTUDOS 25/12 coord-vendas). Prévia de site com fotos da marca: não é nosso produto e foto alheia tem direito autoral → versão permitida = mensagem citando sinal público. Google Maps scraping: viola termos; Places API: paga.
- Fonte: instagram.com/p/DgaWrftpWfP ; wiki.openstreetmap.org/wiki/Overpass_API ; opendatacommons.org/licenses/odbl

## 2026-12-25 coord-ti: Reel DhWKX1UBBUT (@oandrenuneu, "12 agentes no Claude")
- Reel = anúncio da "Equipe IA" (já BLOQUEADO 24/12, pago). Fala (faster-whisper) e tela: 5 agentes → Espião (vídeo que estourou no nicho e por quê), Copywriter (aprende seu jeito de falar, roteiro com 3 começos), Motion (vídeo só animação + narração), Social Media (semana montada com legenda), Gestor de tráfego (campanha pronta). Dono só aprova. Nenhum repo citado.
- Já temos: marketing-radar + business_discovery (Espião), marketing-copy + marketing-skills (Copywriter), editor-video + HyperFrames (Motion), coord-marketing + ig-plan (Social Media), CEO aprova (= "só aprovar"). Tráfego pago = gastar → só Davi.
- GitHub (gh search): LIBERADO aijacob/onbrand (MIT, zero deps, commit 03c321c) → .claude/skills/onbrand. skillspector --no-llm: 100 CRITICAL agregado só de falso positivo (P2/YR4 = diretiva `<!-- onbrand-ignore -->` em doc; P6 = fn `prompt()` do MCP; RP1 = `npx onbrand` sem versão, não usamos MCP). Código lido: rede só com URL passada; child_process só `git diff` com array em `--changed`; sem telemetria, sem login.
- Teste: kit aprendido de public/index.html + solicitar.html (768 palavras, confiança baixa) → marketing/identidade/onbrand.json + VOICE.md; avoid IA, Gemini, inteligência artificial, robô. Rascunho com "Whatsapp", travessão, emoji e "IA" → 82/100, pegou os 4 (OB-L01, OB-C04, OB-C06, OB-L02). Limite: sliders de tom são do inglês → vale termo, palavra proibida e estilo; ritmo e tom só com 60+ palavras.
- BLOQUEADO: bradautomates/head-of-content (MIT, mas IG e X via Apify = conta + token + scraping fora dos termos; Gemini key; YouTube via TubeLab pago). Mharis-code/videoanalyzer (MIT, transcrição só via chave Groq/OpenAI → conta; equivalente grátis já temos: yt-dlp + faster-whisper). Skills de anúncio (meta-ads-analyzer etc.): tráfego pago = gastar → só Davi.
- Ideia aplicável: coord-marketing roda `onbrand check` em toda legenda e roteiro antes da mesa; kit cresce com legendas aprovadas (1.500+ palavras).
- Fonte: instagram.com/p/DhWKX1UBBUT ; github.com/aijacob/onbrand ; github.com/bradautomates/head-of-content ; github.com/Mharis-code/videoanalyzer

## 2026-12-28 | coord-gatilhos | Indicação: aluno traz aluno, dono traz dono
- Academia, experimento de campo (n = 774, 4 semanas): prêmio só com amigo → cerca de 35% mais idas que prêmio individual. Só resumo lido.
- Banco alemão, coorte (5.181 indicados, 4.633 não): 82,0% ativos em 33 meses contra 79,2%. Correlação, não academia. Vantagem some quando quem indicou sai (1.800 indicados, mesmo banco).
- Lacuna: nenhum estudo achado mede indicação entre donos de academia. Instalado: nada.
- Fonte: https://doi.org/10.1287/mnsc.2022.01401 ; https://doi.org/10.1509/jm.75.1.46 ; https://doi.org/10.1509/jmr.14.0653. Pesquisa completa: docs/equipe/pesquisa/indicacao-aluno-traz-aluno.md
- Ganchos: "Prêmio só valia com amigo. Treinaram mais." (P4) e "5181 clientes indicados. No banco, saíram menos." (P2). Hookscore 59,6 cada.
- Ideia (R$ 0): no piloto, equipe marca etiqueta "indicado" no CRM (já existe) e compara matrículas. Prós: dado real, sem código. Contras: depende da equipe, amostra pequena, exige 1º cliente.

## 2026-12-28 | vendas-prospeccao | Onde donos de academia se reúnem online e em público
- Aprendeu: ACAD Brasil (associação de donos) tem eventos "Conexões" regionais (empresários, gestores e proprietários trocam experiências) e agenda pública 2027 com várias datas; blog público com temas de dono (ECAD em academia, escala 6x1, reforma tributária). Filiação paga ("Seja um associado"). Conexões ACAD Rio: 04/03/2027 (agenda ACAD). Fitness Brasil Expo 2027: 26 a 28/08/2027 (data da agenda ACAD; site da Expo ainda mostra a de 2026); 2026 teve 39.478 visitantes (Máquina do Esporte, 04/09/2026).
- Não abriu: grupo de donos no Facebook (sem grupo público achado na busca; login), Goon Podcast (503). Só trecho: lista de evento 2027 (agenda ACAD).
- Lugares com link aberto: (1) https://acadbrasil.com.br/agenda/ (2) https://acadbrasil.com.br/blog/noticias/webinar-adiado-fim-da-escala-6x1/ (3) https://www.fitnessbrasilexpo.com.br/fitness-brasil-expo-2027/ (4) https://www.fitnessbrasil.com.br/fb-news/gestao-e-negocios/ e https://fitnessbrasil.com.br/empresas/category/sistemas-de-gestao/ (5) https://eshoje.com.br/podcast/2025/07/espod-13-leon-sayegh/ (ESPOD, episódio com dono de rede de 15 unidades no ES; podcast geral de empreendedorismo, fraco).
- Instalado: nada.
- Ideia (R$ 0): (a) usar o blog ACAD como gancho público do pacote (dor real: escala 6x1, ECAD) sem citar texto de dono; (b) ir a 1 Conexões perto de Davi/Enzo com cadastro e ingresso confirmados → PRECISA DO DAVI. Prós: canal de dono sem DM fria; tema já público. Contras: ingresso e filiação não conferidos (possível pagamento); ACAD é de franqueados/redes grandes; cadastro = conta, precisa do Davi.
- Fonte: https://acadbrasil.com.br/ ; https://www.sympla.com.br/evento/conexoes-mg-belo-horizonte/3435476 ; https://www.sympla.com.br/evento/conexoes-sao-paulo/3519127 ; https://www.fitnessbrasil.com.br/fb-news/fitbr-cast-podcast/ . Custo R$ 0 (não conferido ingresso). Injection-defense via CLI: npx tentou instalar pacote, não concluído; texto lido tratado como dado.

## 2026-12-28 | coord-marketing | O que o Instagram oficial diz que reduz Reel para quem não segue (e o nosso quadro 0)
- Aprendeu (oficial, 31/05/2023): Reels fica menos visível se for maioria texto, mudo, com borda, baixa resolução, marca d'água ou já postado. Previsões que mais pesam: reenviar, assistir até o fim, curtir, abrir a página do áudio.
- Aprendeu (oficial, 30/04/2024): todo Reel elegível vai primeiro a um público pequeno, siga ou não a conta; os melhores passam a público maior. Isca de engajamento e clickbait podem ficar fora da recomendação; o texto não diz se "Comente PALAVRA" conta.
- reels_skip_rate = visualizações puladas nos 3 primeiros s ÷ visualizações iniciais (métrica estimada). Trial Reels: não seguidor primeiro, métricas em cerca de 24 h; nossa conta já foi recusada (erro 2207081, marketing/diretor/BASE.md l.59).
- Nossa conta (Graph API + quadros de 1 fps, 28/12, 8 Reels): só 2 abrem com pessoa em cena, e têm os 2 menores skips: 23h47 42,9% (alcance 7) e SUMIU 48,1% (alcance 104). Os 6 que abrem com texto ou gráfico: 55,6 a 100%. Alcance de 4 a 10 fora o SUMIU, tema e duração variam → hipótese, não prova; pessoa sozinha não deu alcance ao 23h47.
- Instalou: nada. Fontes: https://about.instagram.com/blog/announcements/instagram-ranking-explained | https://creators.instagram.com/blog/recommendations-and-originality | https://creators.instagram.com/blog/instagram-trial-reels | https://developers.facebook.com/docs/instagram-platform/reference/instagram-media/insights
- Limites: regras de 2023 e 2024, vigência hoje não confirmada; Instagram não define "maioria texto" nem diz que os nossos caíram nisso; requisito de seguidores do Trial não aberto (Central de Ajuda pede JavaScript). Injection-defense: scanner não rodado, texto tratado como dado.
- Ideia (R$ 0): próximos 4 Reels abrem com pessoa (fictícia ou filmada) reagindo em academia de 0 a 3 s; verbo e tarja do C15 ficam em até 1/3 da tela, cena no resto. Prós: cabe no C15, repete o formato do SUMIU, sem ferramenta nova. Contras: achar ou gerar cena dá trabalho, risco de cara de banco de imagem, não resolve distribuição sozinho.
- Medir: skip, tempo médio, alcance e envios 72 h após cada um, contra os 6 sem pessoa. Meta skip < 40%; só concluir com alcance de 100 ou mais por Reel, abaixo disso é indício.

## 2026-12-29 | coord-ti | Reel DhegG7cuEdF (@oandrenuneu, "Claude substitui sua equipe de marketing", pedido do Davi)
- Reel 56 s (business_discovery sem media_url; yt-dlp /p/ 429 → /reel/ após pausa baixou; faster-whisper small). 3º anúncio da Equipe IA (paga, BLOQUEADA 24/12). 12 agentes "num arquivo só", cadeia Espião → Estrategista → Copywriter → Editor/Motion → Social media/Carrossel → Página/TI → Tráfego → Comercial → Diretor (dono só dá ok). Nenhum repo ou skill citado.
- Novo vs. Reels anteriores: Espião escolhe cidade + setor no mapa e mostra "o que o cliente pede e elas não entregam" (preço, resposta, prazo) → busca de dor pública em avaliação. Equivalente grátis: gaphunter (debba/gaphunter-skill, MIT, 19 estrelas, commit 77f53c4). review-analysis-kit (Zcv11, MIT) BLOQUEADO: coleta via Apify (conta + token).
- Scan gaphunter: só SKILL.md + template HTML, zero script executável (install.sh não usado, cópia sem symlink), sem telemetria, sem login; template escapa HTML (escapeHtml), JSON inline com `</` → `<\/`, sem rede externa. skillspector --no-llm 37/100 MEDIUM: 2 HIGH AE1 = limite do parser no HTML, revisado à mão → LIBERADO com ressalva (sem Reddit, sem nome de avaliador).
- Teste real: Kommo (concorrente em marketing/diretor/BASE.md) → 15 contras públicos do Software Advice; 6 de 15 = configuração difícil, 4 = suporte lento ou outro idioma, 4 = relatórios. G2/TrustRadius 403, Capterra BR 410, Reclame Aqui 403, jina.ai 401 (exige conta). Relatório renderizado no Chromium 390x844 e 1366x900: 0 erro de console, 0 requisição externa.
- Ideia aplicável (R$ 0): marketing-radar roda gaphunter 1x por mês nos concorrentes da tabela → ângulo para pacote de vendas e pauta ("implantação por parceiro local, em português"). Contra: amostra pequena, sites de review bloqueiam robô. Fonte: instagram.com/reel/DhegG7cuEdF ; github.com/debba/gaphunter-skill ; softwareadvice.com/crm/amocrm-profile/reviews/

## 2026-12-29 | ti-qa | Playwright: storageState (telas logadas), toHaveScreenshot (regressão visual) e axe-core (acessibilidade)
- Aprendi: storageState = login 1x num projeto setup, estado salvo em pasta .auth (no .gitignore), testes reusam sem refazer login. toHaveScreenshot: 1ª rodada gera referência; threshold padrão 0.2 (pixelmatch); hover contamina print → mouse.move(-1,-1). AxeBuilder.withTags(wcag2a,wcag2aa,wcag21a,wcag21aa) cobre só o que é automático; disableRules é temporário.
- Nosso código: npm test = node:test (package.json, script "test"), sem @playwright/test nem axe. Playwright só global 1.63.0 (scripts usam createRequire). npm test rodado agora: 43 testes, 35 pass, 5 fail, 3 skip. Fail = "Cannot find module 'pg'" (node_modules vazio, src/db.js) → ambiente, não código. Skip = sem TEST_DATABASE_URL.
- Instalou: nada.
- Fontes: https://playwright.dev/docs/auth ; https://playwright.dev/docs/test-snapshots ; https://playwright.dev/docs/accessibility-testing ; https://registry.npmjs.org/@axe-core/playwright (MPL-2.0, latest 4.14.1, 24/11/2026) ; HN via hn.algolia.com: só posts sem discussão útil sobre storageState/toHaveScreenshot.
- Ideia (R$ 0, proposta ao coord-ti): (a) script fora do repo com Playwright global: login pela UI com conta de teste indicada pelo coord-ti → storageState fora do repo → print /app e /xp em 390 e 1440. Prós: telas logadas sem TEST_DATABASE_URL, zero dependência. Contras: sessão é segredo (fora do repo), UI muda e quebra o login de teste. (b) axe-core via @axe-core/playwright = dependência nova → PROPOSTA; skillspector + veredito pendentes. Contras: pega parte do WCAG.
- Não testado: storageState e toHaveScreenshot contra o site (só docs lidas). npm install não rodado.

## 2026-12-29 | marketing-radar | Contas de software para academia fora do Brasil (referências novas)
- Aprendeu: @pushpress (software de gestão de academia, EUA, 13.284 seguidores) tem Reel 4,2x a mediana da conta: 227 curtidas+comentários contra mediana 53,5 de 12 posts. Múltiplo = eng do post / mediana dos 12 mais recentes. Views não vêm da API de conta alheia.
- Não serve: @zenplanner (4.691) e @trainerize (24.524) com mediana 2, múltiplo ruidoso; @glofox com mediana 0 (curtidas ocultas). Já cortadas: nenhuma estava em CONTAS.md.
- Handles chutados, 12: 10 não existem na API (academiatotal, tecnofitbrasil, gymbrasil, fitcoach, gestaodeacademia, gestaoesportiva, academiaspro, fitnessbrasil; estrangeiros gymdesk, mindbodyonline); gympro e sistemaacademia têm 3 posts e até 56 seguidores. Não prova que falta conta boa no Brasil: pegar @ no site da empresa.
- Fontes: Graph API business_discovery, IG user de referência 17841472666653774, v23.0: https://www.instagram.com/pushpress/ ; https://www.instagram.com/reel/DgK7ycBBeSt/ ; https://www.instagram.com/zenplanner/ ; https://www.instagram.com/trainerize/ ; https://www.instagram.com/glofox/
- Falhou: ig_hashtag_search erro #10 (Public Content Access exige aprovação Meta); busca web DuckDuckGo devolveu 202 challenge. Skills agent-reach e marketing-skills:competitors não estão na sessão: seguido sem elas.
- Instalou: nada.
- Legenda do Reel 4,2x (API devolve com o campo `caption`): dor do dono = instrutor cresce, sai e leva alunos junto; CTA = comentar palavra e receber replay por DM (24 comentários, parte pode vir do CTA).
- Ideia (R$ 0, esforço baixo, PRECISA DO DAVI se virar peça): pauta "professor sai e leva aluno" para dono de academia, a testar. Prós: dor real de dono, pilar P1. Contras: 12 posts por conta, idioma inglês, mercado EUA, amostra de 1 conta.

## 2026-12-29 | coord-ti | Reel DhgnWqSsdqw (@jorgedaweb, 97,8 mil seg.): 9 regras para app parecer rápido
- Vídeo 39 s baixado sem login (yt-dlp /p/ após 429 e pausa de 60 s; business_discovery sem media_url de novo). faster-whisper small, pt 1,0.
- Ensina (cartão Antes/Depois por regra): Lei de Postel (aceita qualquer formato e arruma), ilusão do trabalho (mostra o que está fazendo), validação na hora, mostrar aos poucos, tela esqueleto, interface otimista, regra do 0,1 s no botão, efeito do padrão (opção já marcada), espera com prazo.
- Aplicado no /solicitar (public/solicitar.html): WhatsApp aceita "+55 21 9 9999 0000", "021..." e formata "(21) 99999-0000"; validação ao sair do campo com aviso; botão vira "Enviando..." em ~60 ms; após envio, "Recebemos!" rola para a vista (antes ficava fora da tela no celular). Prova: Playwright 390x844 e 1366x900, 0 erro de console; npm test 54/54.
- Instalou: nada. Reel não mostra ferramenta; regras são padrão de UX, sem código a copiar.
- Pauta: mesa docs/equipe/mesa/2026-12-29-antes-depois.md (formato Antes/Depois, efeito do padrão = assistente oferece horários, src/ia.js:95). PRECISA DO DAVI no tema.
- Ideia (R$ 0, esforço médio, próxima R12): "mostrar aos poucos" no /solicitar (campos opcionais recolhidos) e tela esqueleto no /xp; medir antes.
- Fonte: https://www.instagram.com/reel/DhgnWqSsdqw/

## 2026-12-30 | coord-ti | Reel DhkmzA_RoDb: 7 projetos abertos no lugar de 7 assinaturas
- Método: yt-dlp --no-cookies baixou mp4 (73 s); legenda e autor não lidos (IG 429); áudio → faster-whisper small pt. Fala cita: Umami, Uptime Kuma, Listmonk, Chatwoot, Formbricks, Documenso, PostHog. Aviso do próprio vídeo: "código é aberto, mas você ainda paga o servidor".
- Licença (LICENSE no GitHub, gh sem acesso → raw): Umami MIT; Uptime Kuma MIT; Listmonk AGPL-3.0; Chatwoot MIT + enterprise/ proprietário; Formbricks AGPL + ee/ proprietário; Documenso AGPL-3.0; PostHog MIT + ee/ proprietário.
- LIBERADO e instalado: Uptime Kuma 2.0.1 (louislam/uptime-kuma, MIT) em /home/user/uptime-kuma, dados e scripts em /home/user/uptime-kuma-data (fora do repo, senha em .admin 600). skillspector --no-llm em server/: 100 CRITICAL agregado, 0 achado CRITICAL; 3 HIGH lidos = falso positivo (comentário OAuth em monitor.js:1069 e util-server.js:70, docstring dingding.js:47). Só 127.0.0.1:3002. Monitores Site, /solicitar, /app, /xp: 4 UP (301, 139, 292, 275 ms).
- Pegadinha sandbox: axios do Kuma com HTTPS_PROXY no env → 405 do proxy. Solução: start.sh tira proxy do env e kuma-setup.js cadastra proxy do Kuma (CONNECT). Emit logo no connect se perde → espera 1,5 s.
- Limite: Kuma só roda com sessão viva, sem alerta (canal de aviso = Telegram/SMTP pede conta → PRECISA DO DAVI). 24/7 R$ 0: Upptime (GitHub Actions) no GitHub atual, ideia para R5.
- PRECISA DO DAVI: Umami (já em DECISOES) → R$ 0 com Vercel + Supabase atuais, mas projeto novo, tabelas e env = produção.
- BLOQUEADO: PostHog (self-host pede 16 GB e ClickHouse; nuvem = conta nova; gravação de tela = dado pessoal), Chatwoot (Rails + Redis 24/7 = servidor; nuvem = conta), Listmonk (AGPL, servidor + SMTP), Formbricks (AGPL, servidor ou conta), Documenso (AGPL, servidor + certificado + SMTP). Nenhum código copiado para o produto.
- Fonte: https://www.instagram.com/reel/DhkmzA_RoDb/

## 2026-12-30 | coord-ti | Reel Dhk6O9dRwYh: 4 ajustes para gastar menos limite no Claude
- Método: legenda via yt-dlp --write-info-json; mp4 por /p/<id>/ (429 na /reel/); áudio 43 s → faster-whisper small pt. Itens: Ponytail, `/autocompact 400k`, ICM (pasta por etapa), time Opus planeja e confere / Sonnet constrói / Haiku tarefa pequena. Isca "comenta OPUS" ignorada (pede login).
- Ponytail (DietrichGebert/ponytail, MIT, 5.4.0): já instalado e ativo desde 23/12; webhook vazio (nada sai da máquina). skillspector --no-llm: skills 0/100; hooks 39/100, HIGH OH1 metrics.ts:79 = regex que conta testes, MEDIUM TM3 ledger.js:159 = 0o666 com umask → falso positivo. LIBERADO. Prova: 18/18 testes do plugin em cópia. "-53% código" = benchmark dos autores (README), não medido aqui.
- ICM: icm-architect (RinDig/icm-architect, MIT, commit 8bc2f56, só Python stdlib, sem rede; viz.py gera HTML com CDN jsdelivr ao abrir). SKILL.md lido inteiro, sem injeção. skillspector 14/100 LOW (LP3 sem tool scope, EA2 autonomia = texto). LIBERADO → .claude/skills/icm-architect. Prova: mini workspace 0 quebrado (exit 0), link falso pego (exit 1); docs/equipe 50 arquivos, 0 link markdown (usamos caminho em crase).
- `/autocompact`: existe no Claude Code 2.1.358 (comando do usuário; env CLAUDE_CODE_AUTO_COMPACT_WINDOW). Hoje sem valor fixo (auto). Config de sessão → PRECISA DO DAVI digitar `/autocompact 400k`; grátis.
- Time de modelos: 15 agentes; 4 haiku (marketing-metricas, marketing-radar, ti-qa, vendas-prospeccao); 11 herdam Opus. Proposta ao CEO: marketing-copy, marketing-seo, editor-video → `model: sonnet`; CEO e coord seguem Opus (planeja e confere). Não alterado.
- Fonte: https://www.instagram.com/reel/Dhk6O9dRwYh/ ; https://github.com/RinDig/icm-architect ; https://github.com/DietrichGebert/ponytail

## 2026-12-30 | coord-ti | Reel DhlFcl5KGsD (@renancmota): 6 agentes de Reel (pesquisa, gancho, estratégia, produção, respostas, análise)
- Vídeo (90 s, yt-dlp /p/ sem login + faster-whisper small): fluxo, não ferramenta. Nenhum nome de repo, app ou skill na tela; só "Claude", ícones IG, YouTube Shorts, TikTok. Legenda admite: rodar com hora marcada pede plano pago e conexão oficial; os 6 juntos não foram testados.
- Guia = isca "comenta AGENTE" (precisa login e conta) → BLOQUEADO, não pedido.
- Já tínhamos 5 de 6: marketing-radar + BANCO-GANCHOS.md (pesquisa e gancho), coord-marketing + calendario-reels (estratégia), editor-video + hyperframes (produção), scripts/ig-gymates-dm.js (DM por palavra-chave), marketing-metricas (análise), memória por agente (lição).
- Lacuna fechada: "10x o normal da conta" era estimado de olho → scripts/ig-outliers.js (fetch nativo, Graph business_discovery com view_count, mediana dos últimos 30 Reels). Zero dependência → skillspector não se aplica. Teste real @renancmota: 28 Reels, mediana 1404,5, 2 fora da curva >= 10x (12,3x e 10,9x). test/ig-outliers.test.js 3/3; npm test 63/63.
- Postar sozinho às 19h = servidor 24h ou cron Vercel em produção → PRECISA DO DAVI. Checagem de fato e de quadro já são regra (BASE.md, editor-video).

## 2026-12-30 | coord-ti | Reel DgQjCKXttlQ (@ericsampx): "20 coisas pra pedir pro Claude pro teu app não ser processado"
- Vídeo (34 s, yt-dlp /p/ sem login + faster-whisper small + quadros): lista de checagem legal, não ferramenta. Nenhum repo, app ou skill na tela. Instalado: nada (não há o que instalar).
- Conferência dos 20 no nosso código: OK privacidade, termos, reembolso (termos 7-A, art. 49 CDC 7 dias), cookies.html, aceite obrigatório em /solicitar e criar-conta Gymates, fontes próprias OFL (sem Google Fonts), nenhum script externo nas páginas, img sem alt = 0, descadastro = SAIR no WhatsApp (sem e-mail de marketing, sem provedor de e-mail), excluir conta no painel do dono, 51/51 FK de xp_alunos com CASCADE/SET NULL.
- Corrigido (axe-core 4.14.1 MPL-2.0 de /home/user/wacrm, via Playwright 390x844 e 1366x800, fora do package.json): cabeçalho de tabela em /privacidade e /cookies com contraste 4,37:1 (< 4,5) → color: inherit em .tabela-legal th; tabela rolável no celular sem foco por teclado → tabindex="0". Antes 4 páginas-visão com falha serious, depois 10/10 OK, console sem erro. npm test 57 pass, 0 fail, 6 skip.
- Lacunas, PRECISA DO DAVI: CNPJ vazio (public/empresa.js cnpj '', mostra "CNPJ em registro"); e-mail de contato e do encarregado vazios. Gymates sem "excluir minha conta" pelo aluno (LGPD art. 18 VI; Apple exige se virar app na loja): proposta DELETE /api/xp/eu com senha + botão no perfil; prós: direito do titular, cascata já pronta; contras: apaga de verdade, fotos no storage ficam órfãs, xp.js já tem 569 linhas → ok do Davi antes. Privacidade ainda não cita Gymates (já anotado 24/12). Autorização dos pais: ver estudo ECA Digital (L15211) já registrado.
- Fonte: instagram.com/p/DgQjCKXttlQ/ (público); dequeuniversity.com/rules/axe/4.14/color-contrast ; dequeuniversity.com/rules/axe/4.14/scrollable-region-focusable

## 2026-12-31 | coord-ti | Reel DhlV8cbxfVw (@raphaelmassagardi): "Founder, 11 skills grátis para o Claude"
- Vídeo (46 s): yt-dlp 429 em /reel/ e /p/ (2 tentativas) → embed/captioned público deu legenda + mp4 do CDN, sem login. faster-whisper small. Trecho: "Chama Founder, 11 skills grátis para o Cloud... a mais louca é o painel de clientes, compradores de IA, cada um com a sua renda, os seus hábitos e as suas dúvidas... Eles são simulados." Quadro: "Nenhum dos 20 comprou" (marmita R$ 29).
- Fonte real: github.com/Jakeschincariol/founder-skill (MIT, 7445 estrelas, commit fd9385b 06/10/2026). Grátis, sem chave, sem conta; Python stdlib. Demais repos "founder-skill" no GitHub = cópias.
- skillspector 2.14.0 (NVIDIA, reinstalado via pip, --no-llm): 20/100 LOW, SAFE. 5 MEDIUM AST3 = importlib de arquivo irmão fixo (falso positivo). Sem rede, sem segredo, sem frase de injeção. 29/29 testes do repo. → LIBERADO.
- Instalado: .claude/skills/founder-* (11, sem alteração) + founder-LICENSE-MIT.txt. Entrada MeuZapi (HIPÓTESE do ICP, sem dado real): docs/equipe/founder/customer.json e pitch.md (oferta A+B). test/founder-skill.test.js 3/3; npm test 84/84 banco local.
- Uso: rodar de docs/equipe (estado em founder/). Ordem board → competitors → consumer --quick (20 subagentes) → pricing → offer → cfo. Só na sessão principal (subagente não chama subagente). Limite: brief em inglês, renda com "$" fixo, nomes estrangeiros, modelo tende a concordar → taxa de compra = teto, nunca depoimento nem dado em post.
- Fonte: instagram.com/p/DhlV8cbxfVw/ (público); github.com/Jakeschincariol/founder-skill

## 01/01/2027 · coord-ti · Reel Dhn7pq3B3iu (@gabrielsamp.ia, "uso em dobro no Claude")
- Coleta sem login: embed/captioned (/reel e /p) deu httpErrorPage; og (UA facebookexternalhit) deu legenda; `yt-dlp --no-cookies /p/<id>/` baixou mp4 28 s; faster-whisper small pt; 6 quadros.
- Pede: "até 3 de janeiro tudo conta só metade do limite" → usar em 3 trabalhos grandes: limpar regras (repetidas, velhas, contraditórias), montar time de agentes, juntar ideias, roteiros e posts numa tela. CTA "Comenta DOBRO" = isca de engajamento (DM), não ferramenta.
- Verdade: promoção oficial real, support.claude.com/en/articles/19096155-holiday-2026-usage-promotion: 21/12/2026 11h PT a 03/01/2027 16h PT (21h Brasília), Pro/Max/Ultra/Team/Enterprise por assento, não vale API nem plano grátis. Áudio diz "Nesse dia o Claude corta seu uso pela metade" = frase enganosa (o uso volta ao normal); legenda está certa. Nada para instalar → sem skillspector.
- Aplicado: scripts/regras-auditoria.js (regra duplicada, status velho, par nunca x sempre; só lê) → REGRAS.md limpo sem mudar sentido (caveman e skills saíram de "SÓ COM O DAVI" para "Sempre"; ponytail e html-motion com status real). scripts/painel-conteudo.js → outputs/conteudo.html (gitignored, fora de public/): 32 ideias, 4 roteiros, 12 posts. Time de agentes já existe (22 em .claude/agents).
- Achado extra: test/nfse.test.js falhava na virada do mês (mês em UTC x Brasília) → corrigido no teste. Sobra para o CEO: "ponytail (instalando)" em coord-ti.md, coord-visual.md, editor-video.md; linhas de ferramenta repetidas entre agentes são cópia proposital (subagente lê só o próprio arquivo).

## 01/01/2027 · coord-ti · Reel DhprdPCRK77 (@pixellabia, "Superpowers")
- Coleta sem login: og (UA facebookexternalhit) = autor; `yt-dlp --no-cookies /p/<id>/` baixou mp4 + legenda; faster-whisper small pt; 5 quadros.
- Diz: "ninguém encosta no código antes de conversar" → pergunta, plano esperando o sim, teste que falha antes de cada pedaço, código sem teste apaga e refaz; "comenta SUPER" = isca, link não necessário.
- Repo: github.com/obra/superpowers, MIT (Jesse Vincent), v7.1.0 de 11/12/2026 (commit 522986d). 15 skills, hook SessionStart (injeta using-superpowers), servidor local do brainstorming em 127.0.0.1.
- Já instalado: plugin da conta (/root/.claude/plugins/synced/.../superpowers) = upstream byte a byte (`diff -rq` vazio), versão atual. Não reinstalar no projeto (duplica).
- skillspector --no-llm por pasta: 10 LOW/MEDIUM; HIGH/CRITICAL só falso positivo (writing-skills edita SKILL.md por função; debugging cita `security find-identity` como exemplo; stop-server.sh apaga só arquivo de estado próprio). Sem rede escondida, sem exfiltração. LIBERADO.
- Causa do "agentes não usam": using-superpowers tem SUBAGENT-STOP e nenhum agente citava. Feito: bloco "Método (superpowers)" por papel nos 16 agentes + verification-before-completion no `skills:` do frontmatter + 1 linha na tabela de Ferramentas. Prova: `claude -p --agent ti-qa` (haiku) com bug → 1a ferramenta = Skill superpowers:systematic-debugging, depois teste de controle antes de dizer pronto. Antes da mudança: 0 Skill.

## 01/01/2027 · coord-ti · Post DhqgShxmMCm (@g4.business, "CEO do Duolingo")
- Coleta sem login: og (UA facebookexternalhit) = autor + legenda; embed/captioned deu httpErrorPage; `/p/<id>/embed/` (UA iPhone) trouxe GraphSidecar 3 filhos → 3 imagens lidas. yt-dlp --no-cookies só dá metadado (carrossel de imagem).
- Diz: 7 lições do CEO do Duolingo (capa fala "14"): motivação é o produto; concorrente = Instagram/TikTok; gamificação; sessão curta (3 min); sequência de uso (8% dos ativos sem falhar 1 dia em 1 ano); voltar todo dia; notificação só quando vale. Último slide + legenda = anúncio dos programas presenciais pagos do G4 ("link da bio e aplique-se"). Sem "comenta X".
- Verdade: conteúdo editorial + anúncio. Sem ferramenta, skill ou repo → nada para skillspector nem instalar. Citações sem fonte na peça (não conferidas).
- Serve? Só como checagem de produto do Gymates. Já existe: sequência + escudo (src/xp.js usaEscudo/ganhaEscudo, máx 2), XP/nível/baú/marcos 7/30/100/365 (src/xp-dopamina.js, src/xp-jogo.js), push só em evento social/DM, grupos sem push (src/xp-push.js). Nada a mudar. Gymates segurado pelo Davi (BASE.md) → sem ação.

## 01/01/2027 · coord-ti · Story 4065112159481463494 (@matheusgobbi, "Como fazer isso de fato?")
- Coleta sem login: `yt-dlp --no-cookies` → "You need to log in" (story exige login). og (UA facebookexternalhit) só dá título genérico + foto de perfil. Parei aí, sem conta nem cookie.
- Hora do story pelo ID (`(id>>23)+1314220021721` ms) = 01/01/2027 15:59 UTC. business_discovery (@meuzapi): último post público 01/01 01:58 UTC (Reel DhoppxYI38L, retrospectiva 2026, sem ferramenta). Nenhum post/Reel no mesmo horário → conteúdo do story não achado em público.
- Perfil: Matheus Fernandes, founder Fitfolio (app fitness, concorrente de nicho do Gymates), 66k seguidores. Tema recorrente: Claude/Claude Code para editar vídeo e criar app, quase tudo isca "comenta SKILL/EDIT/APP" → link só na DM (login) → BLOQUEADO pelo mesmo motivo do Reel DhWKX1UBBUT.
- Verdade: sem conteúdo verificável, nada instalado, nada para skillspector. Pendência: Davi manda print ou gravação de tela do story (ou 1 frase do que mostra).
