# Memória: ceo-meuzapi

Regra (REGRAS.md § Memória): ler antes de trabalhar; gravar ao terminar; até 5 linhas por entrada; só acrescentar; sem dado pessoal nem segredo; sem fonte não entra.

## Referências (link, data, o que aprendi)
- 2026-12-25 publicações: Bingo 24/12 19h https://www.instagram.com/reel/DhWOlTjSXBk/ ; João 25/12 11h; lançamento Gymates proposto seg 28/12 19h. Fonte: DECISOES.md 24 e 25/12.
- 2026-12-25 voz: Celina escolhida pelo Davi para lançamento Gymates; Ana Alice reprovada pelo Davi ("voz tá ruim"); Kokoro reprovada antes. TTS: grafia fonética "Djim-mêits". Fonte: DECISOES.md 25/12.
- 2026-12-25 oferta A+B: 14 dias sem custo → 1º mês no valor do /solicitar, mín. R$ 97. Meta: 1 cliente até 29/01/2027. Fonte: marketing/vendas/MISSAO-1-CLIENTE.md.

## Padrões que funcionam
- 2026-12-24 gargalo = distribuição, não gancho: maior alcance da semana 7 → revisar gancho só após post com alcance 100+ (BASE.md).
- 2026-12-25 comum: ler BASE.md antes de qualquer peça. Mesa: proposta → crítica por outro agente → réplica → CEO fecha (mesa/MODELO.md). Tudo passa pelo CEO; só R6 sobe para main. Escala 5x2 (seg a sex). Caveman entre agentes. Fonte: REGRAS.md, DECISOES.md 24 e 25/12.
- 2026-12-25 vídeo: corte a cada 1,5 a 3,5 s; nada parado > 1,7 s; títulos 140 px; telas reais do /xp; sem vermelho fora da paleta; quadro 0 = verbo gigante + tarja lima (C15). Fonte: marketing/diretor/PORTA-QUALIDADE.md.
- 2026-12-25 legenda: não repetir tela nem fala (C2); detect ≥ 70; hookscore ≥ 50; nome de exemplo marcado. Fonte: marketing/diretor/PORTA-QUALIDADE.md.
- 2026-12-25 táticas V4/agências: palavra-chave PILOTO (desligada até 1º post); pergunta sim/não sem DM; notícia do setor com data, até 1 por semana. Fonte: marketing/referencias/v4company.md, agencias.md.

## Erros a não repetir
- Organograma sem dono de vendas por 2 semanas → 0 leads sem ninguém responsável pelo funil. Corrigido com coord-vendas (DECISOES.md 24/12).
- 2026-12-24 prova de voz sem whisper: espectrograma ffmpeg (showspectrumpic) → voz = formantes variáveis; trilha = linhas tonais retas + batida. render.mjs --audio aceita só trilha → checar voz sempre.
- 2026-12-24 legenda proposta pelo CEO copiou texto da tela → vídeo seguiu a legenda → C2 veto. Antes de propor legenda: rodar teste de riscar contra roteiro da tela. Fonte: DECISOES.md 24/12 Gymates lançamento.
- 24/12 Gymates legenda refeita: APROVADO 10,0. C2 x C8: linha do pedido repete tela por exigência do C8, não conta como veto. Contar palavras com awk NF, não confiar no número do pedido (vieram 19, não 20).
- 2026-12-24 fatos do negócio espalhados (REGRAS, README, MANUAL, SISTEMA, MISSAO, DECISOES) → docs/equipe/BASE.md único, 80 linhas máx., cada fato com fonte. Número real muda → atualizar BASE.md na leitura de métricas.
- 2026-12-24 palavra-chave nova → grep histórico (ROTINA.md § C) antes: TESTE já existia (09/12, teste manual do Davi) → trocada por PILOTO. Palavra-chave + pergunta sim/não juntas = 2 pedidos (C8). Fonte: DECISOES.md 24/12 táticas V4.
- 2026-12-24 R6: C7 pede hookscore na legenda E no 1º texto da tela; medi só a legenda do João → 9,3 virou 7,3. Rodar os dois sempre. Trocar data de post → conferir pilar do post anterior. Mensagem de venda → material prometido já existe? CTA "marca amigo" → testar regex das DMs ativas. Fonte: DECISOES.md 24/12 R6.
- 2026-12-25 mesa por arquivo (proponente → crítico → réplica → CEO) em R2, R8, R12. Crítico de outra área com prova > crítico da mesma área. R12 hora a hora → Fecho em lote na R6 para não gastar CEO 24x/dia. Fonte: DECISOES.md 25/12 Mesa.
- 2026-12-25 subagente não chama outro subagente → orquestrador encadeia. Agente sem Bash não afirma nota de ferramenta (detect, hookscore) sem rodar. Chip Agents pago e conectores pagos bloqueados → não comprar, não criar conta. Fonte: DECISOES.md 25/12.
- 2026-12-25 site: medir scrollWidth - innerWidth em 320 px e comparar com commit anterior (worktree em scratchpad, porta 3998) → regressão vira prova objetiva. Botão novo no header quebrou 320. Playwright global: import de $(npm root -g)/playwright/index.mjs. Fonte: DECISOES.md 25/12 redesign.

- 2026-12-25: rejulgamento redesign → Playwright via /opt/node-tools/node_modules/playwright + executablePath /usr/bin/google-chrome. Não mudar critério entre REFAZER e rejulgamento; melhoria nova vira backlog.
- 2026-12-25 rejulgamento João: fala do Davi relatada por agente e sem registro no repo ≠ ok; vale só a fala dele registrada. Story não conta no rodízio de pilar. ig-publicar-reel.js sobe bytes (sem video_url) → wrapper trava no blob do commit aprovado (git hash-object). Fonte: DECISOES.md 25/12.
- 2026-12-28 tema próprio sem fonte → perguntar ao Davi antes de produzir. João (9,3, produzido) descartado pelo Davi: "Não publicar o João". Nota alta não salva tema que o Davi não pediu. Fonte: DECISOES.md 28/12.
- 2026-12-28 sem ferramenta Agent → `claude -p --agent <nome> --allowedTools ...` chama o agente de verdade; leitor devolve texto, CEO grava a mesa (1 escritor). Conferir fonte citada pelo proponente: item veio de peça do tema vetado. Fonte: mesa/2026-12-28-proximo.md.
- 2026-12-29 main local parada em c2a72b1 → `git diff main...HEAD` mente (arquivo aparece novo). Usar origin/main. Levar 1 arquivo à main: worktree detached em origin/main no scratchpad + checkout <hash> -- arquivo + symlink node_modules → npm test → push HEAD:main. Fonte: DECISOES.md 29/12.
- 2026-12-29 peça publicada após troca de voz sem voltar ao CEO → comparar MD5 da imagem (`ffmpeg -map 0:v -c copy -f md5`) + LUFS; -15,0 passou batido. Conferir post no ar por GET /media (permalink), não só pelo relatório. Fonte: DECISOES.md 29/12.
- 2026-12-29 bug visual relatado → montar trecho com CSS real + Chrome mede em 1 minuto (bateu com o relatório: 67 x 68 px). Alarme: R6 que não rodou também esconde FALHA → conferir sempre o dia útil anterior. Fonte: DECISOES.md 29/12.
- 2026-12-30 pacote LGPD/analytics: política dizia "número interno da conta" e código grava só academia_id → texto legal sempre conferido contra o INSERT real. Branch com commits antigos fora do pacote → cherry-pick em worktree de origin/main, conflito só em docs (juntar). Banco de teste: URL do scripts/rastro-e2e.js. Fonte: DECISOES.md 30/12.
- 2026-12-31 agente novo com regra técnica → ler a fonte oficial antes (Meta Help é JS: texto vem escapado \u003C no HTML; decodificar e pular blob JSON). Conferir código x política: achado Gymates na ponte (src/sinais.js aoCadastroXp x f9ac678). Número da casa (20%/dia) marcado como nosso, não da Meta. Fonte: DECISOES.md 31/12.
- 2026-12-31 ponte de anúncios: conferir saída externa com preload que troca globalThis.fetch e loga host (NODE_OPTIONS=--require) em 4 cenários (sem migração, IDs sem política, política sem consentimento, controle). Achou revogação mandando hash de quem nunca consentiu. Servidor sobe antes do schema: forçar 1 rota com banco antes de migrar. Fonte: DECISOES.md 31/12 central de rastreamento.
- 2027-01-01 controle do dono: modo rascunho herdou agendamento automático → vaga reservada sem aprovação e lembrete de aula nunca confirmada. Recurso novo que "segura" resposta → conferir todo efeito colateral da decisão (agenda, webhook, lembrete), não só o envio. JID BR pode vir sem o 9 → comparar telefone sem ele. Fonte: DECISOES.md 01/01/2027.
- 2027-01-01 skill em agente: conferir se o gatilho cabe no papel e no modo headless. brainstorming manda perguntar → rotina 24h sem humano trava; haiku de coleta não precisa (17,7 KB). Custo: wc -c do SKILL.md / 4 ≈ tokens. npm test sem TEST_DATABASE_URL pula 12 testes de banco → exportar TEST_DATABASE_URL (URL de scripts/rastro-e2e.js). Fonte: DECISOES.md 01/01/2027 be6ff67.
- 2027-01-01 cherry-pick de branch adiantada: conflito traz linhas de outros pacotes (onbrand, gaphunter) → resolver pegando lado da main + só linhas do pacote julgado; conferir com `git diff origin/main` filtrando as linhas do pacote. Fonte: DECISOES.md 01/01/2027 rejulgamento 49d7e83.
