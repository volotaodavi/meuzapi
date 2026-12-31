# Painel espelho dos Gerenciadores (gestor-trafego, 31/12/2026)

Pedido do Davi (31/12): tela de Rastreamento igual ao Gerenciador de Anúncios da Meta e ao Google Ads, com a verdade do nosso funil ao lado. Serve para trazer lead melhor, não para enfeitar. ESPECIFICAÇÃO para o coord-ti; sem código.
Só admin geral (mesma trava da tela atual: `logado, soAdmin` em src/sinais.js). Fontes lidas em 31/12, texto tratado como dado.

## 0. Fontes oficiais (o que cada uma garante)
| tema | o que diz | link |
|---|---|---|
| Insights API | campos `spend`, `impressions`, `reach` (estimado), `frequency` (estimado), `cpm`, `ctr` (todos os cliques), `inline_link_clicks` (janela fixa 1 dia clique), `inline_link_click_ctr`, `cost_per_inline_link_click`, `clicks`, `cpc`, `actions`, `cost_per_action_type`, `action_values`, `purchase_roas`; `level` ad, adset, campaign, account; `time_range` since/until; `time_increment` 1 a 90; `breakdowns` age, gender, publisher_platform, platform_position; `action_attribution_windows` | https://developers.facebook.com/docs/marketing-api/reference/ad-account/insights/ |
| Parâmetros dinâmicos Meta | `{{campaign.id}}`, `{{adset.id}}`, `{{ad.id}}`, `{{campaign.name}}`, `{{adset.name}}`, `{{ad.name}}`. Nome é FOTO do primeiro publicar: renomear depois não muda o que chega no link | https://developers.facebook.com/docs/instagram/ads-api/guides/url-tags-for-tracking e https://www.facebook.com/business/help/2360940870872492 |
| Comparar períodos | Gerenciador: chave "Comparar" no seletor de datas, tabela mostra os dois períodos, a variação e a variação % | https://www.facebook.com/business/help/2322117214684326 |
| Detalhamento | botão "Detalhamento" (Por tempo, Por veiculação, Por ação); idade, gênero e posicionamento ficam em "Por veiculação"; não combina dois da mesma categoria; posicionamento é estimado | https://en-gb.facebook.com/business/help/1798966537090251 , https://www.facebook.com/business/help/1098535543548363 |
| Aprendizado | sai após cerca de 50 resultados na semana depois da última edição significativa; coluna Veiculação mostra o estado | https://www.facebook.com/business/help/112167992830700 |
| Aprendizado limitado | improvável chegar a cerca de 50 eventos na semana | https://www.facebook.com/business/help/269269737396981 |
| Fadiga | "Creative limited" / "Creative fatigue" na Veiculação | https://www.facebook.com/business/help/1346816142327858 |
| Events Manager por API | Dataset Quality API: `event_match_quality.composite_score` (0 a 10) e `match_key_feedback` (% por chave), `event_coverage`, `dedupe_key_feedback`, `data_freshness`; pede `ads_read` + acesso ao conjunto de dados. EMQ só para evento web | https://developers.facebook.com/docs/marketing-api/conversions-api/dataset-quality-api , https://developers.facebook.com/docs/marketing-api/conversions-api/best-practices |
| Deduplicação | mesmo `event_name` + `event_id` no pixel e no servidor, até 48 h | https://developers.facebook.com/docs/marketing-api/conversions-api/deduplicate-pixel-and-server-events |
| ValueTrack Google | `{campaignid}`, `{adgroupid}`, `{creative}` (id do anúncio), `{keyword}`, `{matchtype}`, `{network}`, `{device}`, `{placement}`; NÃO existe nome da campanha | https://support.google.com/google-ads/answer/6305348 |
| GAQL | `SELECT campaign.name, campaign.status, metrics.impressions, metrics.clicks, metrics.ctr, metrics.average_cpc, metrics.cost_micros FROM campaign WHERE segments.date DURING LAST_30_DAYS`; micros: 1.000.000 = 1 unidade da moeda | https://developers.google.com/google-ads/api/docs/reporting/example , https://developers.google.com/google-ads/api/fields/v26/campaign_budget |
| Status da conversão Google | Não verificada (tag nunca disparou), Sem conversões recentes (7 dias), Registrando conversões, Tag inativa | https://support.google.com/sa360/answer/9780742 , https://support.google.com/google-ads/answer/10993988 |

Não confirmado em doc oficial lida: ordem exata das colunas do predefinido "Desempenho" da Meta. A ordem abaixo segue o Gerenciador como visto no uso; o TI não precisa acertar 100%, precisa ser estável e igual entre as abas.

## 1. Layout espelho
Tela "Rastreamento" ganha abas no topo (mesmo componente `data-rt-aba` de public/rastreamento-ajuda.js):
**Campanhas | Conjuntos | Anúncios | Eventos | Diagnóstico | Ponte e listas | Como funciona**
- "Ponte e listas" = o painel atual (cartões de status, checklist, qualidade, exportar). Nada se perde.
- Barra de filtros fixa acima da tabela, igual para Campanhas, Conjuntos e Anúncios:
  - Período: Hoje, Ontem, 7 dias, 14 dias, 30 dias, Este mês, Mês passado, Personalizado (de/até). Padrão 7 dias.
  - "Comparar": liga um segundo período (padrão: período anterior de mesmo tamanho). Cada célula mostra valor e, embaixo, variação % em letra pequena (verde melhorou, vermelho piorou; para custo, subir = vermelho).
  - Plataforma: Todas, Meta, Google, Orgânico/Direto.
  - Atribuição: Último toque (padrão) ou Primeiro toque (já existe `modelo`).
  - Busca por nome.
- Clique na linha de campanha → abre Conjuntos filtrado por ela (migalha "Campanhas > Nome"). Conjunto → Anúncios. Igual ao Gerenciador.
- Caixa de seleção por linha + "Ver selecionados" (filtra a próxima aba). Sem edição pela tela nesta fase.
- Botão "Detalhamento" (só com ponte ligada e ads_read): Por tempo (dia, semana), Por veiculação (idade, gênero, plataforma, posicionamento). Colunas nossas ficam traço no detalhamento por idade e posicionamento (não temos esse dado por lead); por dia elas aparecem.

### Colunas (ordem fixa)
Bloco Gerenciador (fonte API):
1. Nome (fixa na esquerda) · 2. Veiculação · 3. Orçamento · 4. Resultados (evento de otimização) · 5. Alcance · 6. Frequência · 7. Impressões · 8. Custo por resultado · 9. Valor gasto · 10. CPM · 11. Cliques no link · 12. CTR (link) · 13. CPC (link) · 14. Valor de conversão · 15. ROAS (Meta)
Bloco MeuZapi (fonte nosso banco), separado por linha vertical mais grossa e cabeçalho "Nosso funil":
16. Visitas (Rastro) · 17. Leads reais · 18. Lead qualificado · 19. Cliente · 20. Valor fechado (R$/mês) · 21. Custo por lead real · 22. Custo por qualificado · 23. Custo por cliente · 24. ROAS real · 25. Divergência Meta x nosso
- Linhas "Orgânico/Direto" (lead sem anúncio: sem fbclid/gclid e sem utm_medium paid/cpc) e "Outras origens com UTM" (bio, reel, status) aparecem só no nível Campanhas, sempre no fim, com bloco Gerenciador em traço.
- Gymates: fora das linhas de anúncio e fora da ponte. No rodapé, linha só leitura "Cadastros Gymates no período: N (orgânico, fora da ponte)". Só contagem.
- Rodapé de totais: soma de gasto, impressões, cliques, leads, qualificados, clientes, valor; custos recalculados do total (gasto total / total), nunca média de custos. Alcance e frequência no total: só da API no nível da conta (`level=account`), não somar linhas (alcance é pessoa única, estimado).

## 2. Fonte de cada coluna
Regra: sem dado = "-" (mesmo sinal que o painel já usa em `rtPct`). Nunca zero inventado: zero só quando a fonte respondeu zero.
| coluna | fonte | campo / cálculo |
|---|---|---|
| Veiculação | API Meta | `effective_status` da campanha/conjunto/anúncio + estado de aprendizado do conjunto (`learning_stage_info`, conferir nome na referência ad-campaign antes de codar). Google: `campaign.status` + status da estratégia de lance |
| Orçamento | API | Meta `daily_budget`/`lifetime_budget` (moeda da conta, centavos); Google `campaign_budget.amount_micros` / 1.000.000 |
| Resultados | API | Meta: item de `actions` cujo `action_type` = evento de otimização do conjunto (ex. `lead`, `offsite_conversion.fb_pixel_lead`, personalizado LeadQualificado). Google: `metrics.conversions` |
| Custo por resultado | API | Meta `cost_per_action_type` do mesmo `action_type`; Google gasto / `metrics.conversions` |
| Alcance, Frequência, Impressões, CPM | API | `reach`, `frequency`, `impressions`, `cpm`; Google sem alcance → traço; `metrics.impressions`, `metrics.average_cpm` |
| Valor gasto | API | Meta `spend`; Google `metrics.cost_micros` / 1.000.000 |
| Cliques no link, CTR (link), CPC (link) | API | `inline_link_clicks`, `inline_link_click_ctr`, `cost_per_inline_link_click`; Google `metrics.clicks`, `metrics.ctr`, `metrics.average_cpc` |
| Valor de conversão, ROAS (Meta) | API | `action_values` do Purchase, `purchase_roas`; Google `metrics.conversions_value`, valor / gasto |
| Visitas (Rastro) | nosso | `eventos` tipo `visita`, área `site`, agrupado por `utm_campaign` (só nível campanha: tabela `eventos` não guarda conteúdo nem termo). Conjunto e anúncio: traço |
| Leads reais | nosso | `origens` produto meuzapi com `solicitacao_id`, no período por `criado_em` |
| Lead qualificado | nosso | `solicitacoes.qualificado_em` não nulo (admin ou assistente; desfeito não conta) |
| Cliente / Valor fechado | nosso | `status = 'fechou'` / soma `preco_final` (mensal, como já em `receita_mensal`) |
| Custos nossos | cálculo | Valor gasto (API) / Leads reais, / Qualificado, / Cliente. Sem gasto (ponte desligada) → traço |
| ROAS real | cálculo | Valor fechado x meses de referência / Valor gasto. Definir com o Davi o multiplicador (sugestão: 12 = valor do ano). Mostrar a regra no cabeçalho (title) |
| Divergência | cálculo | (Resultados Meta de Lead - Leads reais) / Leads reais, em %. Destaque se módulo > 20% (regra do gestor) |

Aviso fixo acima da tabela, uma linha: "Meta conta pela janela de atribuição dela (padrão 7 dias clique, 1 dia visualização); nosso funil conta por último ou primeiro toque. Diferença pequena é normal; acima de 20% tem defeito de tag ou de UTM."

### Sem ponte ligada: a tela já funciona por UTM
Bloco Gerenciador inteiro em traço, bloco "Nosso funil" cheio. Hierarquia montada com o que chega no link:
- Campanha = `utm_campaign`, Conjunto = `utm_term`, Anúncio = `utm_content` (chaves `c`, `tm`, `ct` de `origens.primeiro/ultimo`, já gravadas por public/sinal.js e src/ponte-dados.js). Hoje o painel agrupa só c e ct: precisa incluir tm.
- Junção com a API, quando ligar: PELO ID, não pelo nome (nome é foto do primeiro publicar, fonte acima). Nome só para exibir e para casar o histórico sem ID.

Padrão de link (substitui os dois primeiros de `AJ_UTMS` em public/rastreamento-ajuda.js):
- Meta, em "Parâmetros de URL" do anúncio:
  `utm_source=facebook&utm_medium=paid&utm_campaign={{campaign.name}}&utm_term={{adset.name}}&utm_content={{ad.name}}&utm_id={{campaign.id}}&mz_cj={{adset.id}}&mz_an={{ad.id}}`
- Google, em "Sufixo do URL final" (auto-tagging ligado para o gclid):
  `utm_source=google&utm_medium=cpc&utm_campaign={campaignid}&utm_term={adgroupid}&utm_content={creative}&mz_kw={keyword}&mz_rede={network}`
  Google não tem nome por ValueTrack: sem API a linha mostra o ID; com API o nome vem de `campaign.name`, `ad_group.name`.
- TI: capturar `utm_id`, `mz_cj`, `mz_an`, `mz_kw`, `mz_rede` no toque (novas chaves curtas, ex. `ci`, `cj`, `an`, `kw`, `rd`, até 40 caracteres, só dígitos para os IDs). Sem migração: vão no JSONB.
- Nome de campanha, conjunto e anúncio: único, sem dado pessoal, minúsculo, sem acento, hífen no lugar de espaço, até 40 caracteres (limite da captura acima; acento e espaço viram `%C3%A7`/`%20` no link). Padrão: `AAAAMM-objetivo-publico` (campanha), `publico-idade-posicionamento` (conjunto), `formato-gancho-v1` (anúncio, ex. `reel-turma15h-v1`). Renomear não muda o link (foto); mudou a ideia → anúncio novo. Ajuste do marketing na seção 6.

## 3. Aba "Eventos" (estilo Gerenciador de Eventos)
Fonte: `ponte_fila` (já deduplicada pela chave única destino + evento + evento_id) e `origens`.
- Topo: seletor de período + destino (Meta, Google). Gráfico de barras simples por dia (uma cor por status), sem biblioteca nova se der.
- Tabela por evento (linhas: PageView, ViewContent, IniciouFormulario, Contact, Lead, LeadQualificado, Purchase; nomes de `AJ_EVENTOS`), colunas: Evento · Recebidos (período) · Último recebido · Simulado · Na fila · Enviado · Erro · Descartado · Sem aceite · % com e-mail · % com telefone · % com fbc · % com gclid · % com external_id.
  - % por chave lida do payload (hash presente), nunca do dado bruto. Mesmo jeito da `match_key_feedback` da Meta.
- Coluna extra só com ponte ligada e `ads_read`: "Qualidade (EMQ) Meta" = `composite_score` da Dataset Quality API, e "Cobertura" = `event_coverage.percentage`. Sem isso: traço e dica "liga com ads_read".
- Linha clicável → últimos 30 eventos daquele nome (o que já existe em "Últimos eventos"), com payload em `<details>`.
- Cabeçalho mostra o status geral em pílula: simulado (cinza), enviando (verde), com erro (vermelho, conta erros das últimas 24 h).
- CompleteRegistration do Gymates não aparece aqui (não entra na ponte).

## 4. Aba "Diagnóstico do gestor"
Regras de .claude/agents/gestor-trafego.md aplicadas linha a linha, por conjunto (orçamento é do conjunto). Cada achado = uma linha: Nível · Nome · Regra · Número que disparou · Ação sugerida · Faixa (FAZ SOZINHO / PRECISA DO DAVI).
| regra | dispara quando | ação |
|---|---|---|
| Aprendizado | Veiculação = aprendizado | "Não mexer; faltam N resultados para ~50 na semana" |
| Aprendizado limitado | estado limitado ou < 50 resultados/7 dias | "Juntar conjuntos ou ampliar público antes de subir verba" (PRECISA DO DAVI) |
| Pausar anúncio | gasto >= 2x CPL limite sem lead, ou CPL > limite com gasto >= 3x limite, 72 h no ar, não é o último ativo | "Pausar" (FAZ SOZINHO) |
| Redistribuir | mesma campanha, custo por qualificado do conjunto A < metade do B, nenhum em aprendizado, última mudança > 72 h | "Mover até 20% de B para A, total igual" (FAZ SOZINHO) |
| Fadiga | aviso de criativo na Veiculação, ou frequência 7 dias subindo e custo por qualificado subindo 2 semanas | "Trocar criativo em lote" (PRECISA DO DAVI) |
| Divergência | módulo > 20% | "Conferir tag e UTM antes de decidir" |
| Sinal fraco | % com e-mail ou telefone no Lead < 50% | "Rever formulário e caixa de aceite" |
| Escada do evento | qualificados/semana no conjunto >= 50 | "Pode subir otimização para LeadQualificado" (PRECISA DO DAVI) |
- CPL limite e custo alvo vêm de `ajustes` (chaves novas `trafego_cpl_limite`, `trafego_custo_qualificado_alvo`). Sem valor → regra mostra "aguardando número do Davi", não dispara.
- Ponte desligada: faixa amarela "Simulação: nada foi executado". As regras que só usam nosso banco (divergência não, sinal fraco sim, escada sim) rodam de verdade; as que precisam de gasto mostram "precisa da API".
- Histórico: cada execução grava as linhas (o quê, por quê, número, fonte), para o relatório diário do gestor. Nenhuma escrita na Meta nesta fase.

## 5. Visual
- Densidade do Gerenciador: linha de 32 px, fonte 13 px, cabeçalho 12 px em `--suave`, zebra leve com `--painel-2`, borda `--linha`. Nada de cartões grandes nas abas de tabela.
- Números alinhados à direita, `font-variant-numeric: tabular-nums`, R$ com 2 casas, % com 1 casa, milhar com ponto.
- Primeira coluna (caixa + Nome) fixa à esquerda (`position: sticky`), cabeçalho fixo no topo, rodapé de totais fixo embaixo da tabela.
- Celular: tabela inteira com rolagem horizontal (já usa `overflow-x:auto` + `tabindex=0`); filtros quebram em duas linhas; Nome fixo continua.
- Cores do painel (public/estilo.css): `--verde` para melhora e status ativo, `--alerta` para piora e erro, `--suave` para traço e simulado. Tema escuro já coberto pelas variáveis. Pílula de Veiculação usa a classe `pilula` existente.
- Cabeçalho da coluna com `title` curto explicando o cálculo e a fonte ("Meta API" ou "nosso banco").
- Arquivo novo por aba se passar de 500 linhas (regra do repo); tela atual vira só a aba "Ponte e listas".

## 6. Revisão do marketing (coord-marketing, 31/12/2026)
Uso da tela pelo marketing: decidir qual criativo repetir, qual público manter, qual Reel vira anúncio. Campos conferidos na lista oficial do SDK da Meta (facebook-python-business-sdk, `adsinsights.py` e `adcreative.py`, lidos 31/12) e nas referências abaixo.

### 6.1 Proposta do gestor: veredito
| item | veredito | ajuste |
|---|---|---|
| Funil por campanha (Visitas → Leads reais → Qualificado → Cliente, taxa no `title`) | VALIDO | Marketing decide por anúncio, não por campanha. Mesmo funil na aba Anúncios a partir de Leads reais (já vem de `ct`). Visitas por anúncio: TI grava `ct` e `tm` no JSON do evento `visita` (sem migração); até lá, traço |
| Orgânico/Direto lado a lado com pago | VALIDO COM CORREÇÃO | Uma linha só "Orgânico/Direto" não decide nada. Abrir por `utm_medium` (bio, dm, story, reel) e por `utm_content` (nome do Reel ou palavra-chave). Ver 6.3 |
| Ordenar por "Lead qualificado" | VALIDO COM CORREÇÃO | Padrão: Qualificados (maior primeiro), empate por Custo por qualificado (menor). Linha com menos de 5 Leads reais no período ganha pílula cinza "pouco dado" e não entra em comparação nem no Diagnóstico. Sem isso, 1 lead de sorte vira "melhor criativo" |

### 6.2 O que falta para o marketing decidir (aba Anúncios)
Bloco novo "Criativo", entre Nome e Veiculação, só nível Anúncios. Tudo de API ou do nome; nada digitado à mão.
| coluna | fonte e campo oficial | uso |
|---|---|---|
| Miniatura | anúncio `creative{thumbnail_url}` (AdCreative). Buscar na hora, não gravar no banco | reconhecer o criativo sem abrir a Meta |
| Nome do anúncio / Gancho | `ad_name` (Insights). Gancho = parte do meio do nome no padrão `formato-gancho-v1` | agrupar por gancho entre campanhas |
| Texto do anúncio | `creative{body,title}` no `title` da miniatura | ver copy junto do número |
| Reel de origem | `creative{effective_instagram_media_id, instagram_permalink_url}` | casar anúncio com o mesmo Reel orgânico (6.3) |
| Segurou 3 s (hook rate) | item `video_view` de `actions` (visualização de 3 s) ÷ `impressions` | gancho funciona? |
| Assistiu até o fim (hold rate) | `video_thruplay_watched_actions` ÷ item `video_view` de `actions` | meio do vídeo segura? |
| ThruPlay e custo | `video_thruplay_watched_actions`, `cost_per_thruplay` (ThruPlay = 15 s ou vídeo todo se menor) | custo de atenção |
| Curva 25/50/75/100% | `video_p25_watched_actions`, `video_p50_watched_actions`, `video_p75_watched_actions`, `video_p100_watched_actions` no `title` ou detalhe da linha | onde o vídeo perde gente → corte do editor-video |
| Tempo médio | `video_avg_time_watched_actions` | comparar com duração do MP4 |
| CTR por criativo | `inline_link_click_ctr` já existe; aqui por anúncio | criativo leva ao clique? |
| Qualidade vs concorrentes | `quality_ranking`, `engagement_rate_ranking`, `conversion_rate_ranking` (Meta devolve faixa, ex. abaixo da média; mostrar texto, não número) | sinal de criativo fraco |
| Cansaço do anúncio | `frequency` por anúncio com `time_increment=7` (semana a semana) + `inline_link_click_ctr` da mesma semana | frequência sobe e CTR cai 2 semanas seguidas → trocar criativo |
Regras:
- Vídeo sem dado (anúncio de imagem) → traço nas colunas de vídeo, nunca zero.
- Sem faixa de referência inventada: cor de "bom/ruim" em hook e hold = acima/abaixo da mediana dos anúncios da própria conta no período (mín. 3 anúncios com 1.000 impressões; senão sem cor).
- Diagnóstico ganha 2 regras do marketing (faixa FAZ E AVISA para o coord-marketing pedir criativo novo; nada muda na Meta): "Gancho fraco" = Segurou 3 s abaixo da mediana e CTR abaixo da mediana com >= 1.000 impressões → "refazer quadro 0"; "Meio fraco" = Segurou 3 s acima e Assistiu até o fim abaixo da mediana → "cortar o meio, ver curva 25/50%".
Links: https://developers.facebook.com/docs/marketing-api/reference/ads-insights/ , https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/ , https://developers.facebook.com/docs/marketing-api/reference/ad-creative/ , https://github.com/facebook/facebook-python-business-sdk/blob/main/facebook_business/adobjects/adsinsights.py

### 6.3 Orgânico Instagram x pago (o que já tem dado hoje)
Sem verba no ar, este é o único bloco com número real; sem ele a tela nasce vazia (elefante branco).
- Filtro Plataforma = "Orgânico" lista uma linha por Reel (Graph API `/{ig-user-id}/media` + `/{media-id}/insights`, mesma leitura do marketing-metricas: 1 métrica por chamada).
- Colunas: Miniatura (`thumbnail_url` do media) · Pessoas alcançadas (`reach`) · Visualizações (`views`) · Pulou nos 3 s (`reels_skip_rate`, meta < 40%) · Tempo médio (`ig_reels_avg_watch_time`, ms → s) · Envios por 100 alcançados (`shares` ÷ `reach` × 100, meta >= 1) · Salvos (`saved`) · Comentários (`comments`) · depois o bloco "Nosso funil" casado por `utm_content` = nome do Reel.
- Caminho real do lead orgânico: Reel não tem link clicável → lead vem do link da bio, do story e do link enviado na DM por palavra-chave. Por isso o link da DM leva `utm_medium=dm&utm_content=<nome-do-reel>`.
- Mesmo Reel impulsionado ou usado como anúncio: casar por `effective_instagram_media_id` = id do media e mostrar orgânico e pago em linhas vizinhas. Decide "esse Reel merece verba?".
- Metas da linha = DIAGNOSTICO-2026-12-11 (skip < 40%, assistido >= 40%, envios >= 1 por 100). Célula fora da meta em `--alerta`.
Link: https://developers.facebook.com/docs/instagram-platform/reference/instagram-media/insights

### 6.4 UTM no dia a dia: veredito
Usável, com 3 ajustes:
1. Meta: colar uma vez em "Parâmetros de URL" do anúncio (dá para editar vários anúncios de uma vez no Gerenciador). Bom. Risco real é o nome: com acento ou espaço chega sujo. Regra de nome da seção 2 (minúsculo, hífen, até 40) resolve.
2. Google: `utm_campaign={campaignid}` chega como número e o Davi não reconhece sem API. Trocar por nome fixo escrito no Sufixo do URL final no nível da campanha e mandar o id em `utm_id`. Sufixo aceita nível conta, campanha, grupo e anúncio (https://support.google.com/google-ads/answer/9054021).
3. Orgânico: trocar `utm_medium=social` do Reel por `dm`, `bio` ou `story` (onde o link estava de fato) e pôr o nome do Reel em `utm_content`. O gerador de link já tem os campos.

Exemplos prontos (copiar):
- Meta. URL do site: `https://meuzapi.vercel.app/solicitar` · Parâmetros de URL:
  `utm_source=facebook&utm_medium=paid&utm_campaign={{campaign.name}}&utm_term={{adset.name}}&utm_content={{ad.name}}&utm_id={{campaign.id}}&mz_cj={{adset.id}}&mz_an={{ad.id}}`
  Com nomes `202601-leads-donos`, `donos-30a55-reels`, `reel-turma15h-v1` chega: `?utm_source=facebook&utm_medium=paid&utm_campaign=202601-leads-donos&utm_term=donos-30a55-reels&utm_content=reel-turma15h-v1&utm_id=<id>&mz_cj=<id>&mz_an=<id>`
- Google. URL final: `https://meuzapi.vercel.app/solicitar` · Sufixo do URL final (na campanha, trocar o nome por campanha):
  `utm_source=google&utm_medium=cpc&utm_campaign=202601-pesquisa-sistema-academia&utm_id={campaignid}&utm_term={adgroupid}&utm_content={creative}&mz_kw={keyword}&mz_rede={network}`
- Extra, DM por palavra-chave (orgânico): `https://meuzapi.vercel.app/solicitar?utm_source=instagram&utm_medium=dm&utm_campaign=organico-202601&utm_content=reel-turma15h`
TI: `AJ_UTMS` passa a ter esses 3 + bio + story; `utm_id` vale para Meta e Google (a origem separa).

### 6.5 Rótulos para o Davi
Regra: rótulo leigo na tela; nome do Gerenciador e cálculo no `title` (o Davi acha a mesma coluna na Meta).
| tela (técnico) | rótulo |
|---|---|
| Conjuntos | Públicos |
| Eventos | Sinais enviados |
| Diagnóstico | O que fazer |
| Veiculação | Situação |
| Resultados / Custo por resultado | Resultados (conta da Meta) / Custo por resultado (Meta) |
| Alcance / Frequência / Impressões | Pessoas alcançadas / Vezes por pessoa / Exibições |
| Valor gasto / CPM | Gasto / Custo por mil exibições |
| Cliques no link / CTR (link) / CPC (link) | Cliques no link / % que clicou / Custo por clique |
| Valor de conversão / ROAS (Meta) | Valor (conta da Meta) / Retorno (conta da Meta) |
| Visitas (Rastro) | Visitas ao site |
| Leads reais / Lead qualificado / Cliente | Pedidos recebidos / Pedidos bons / Viraram cliente |
| Valor fechado | Mensalidade fechada (R$/mês) |
| Custo por lead real / qualificado / cliente | Custo por pedido / por pedido bom / por cliente |
| ROAS real / Divergência | Retorno real (x) / Diferença Meta x nosso |
| Hook rate / Hold rate / ThruPlay | Segurou 3 s / Assistiu até o fim / Assistiu 15 s |
| p25 a p100 | Viu 25% · 50% · 75% · tudo |
| quality_ranking / Fadiga | Qualidade vs concorrentes / Cansaço do anúncio |
| reels_skip_rate / shares por 100 | Pulou nos 3 s / Envios por 100 pessoas |
"Pedidos bons" no `title`: "marcado como qualificado por você ou pelo assistente".

## 7. Critérios de aceite (anti elefante branco)
1. Lead de teste por `/solicitar?mz_teste=1&utm_source=facebook&utm_medium=paid&utm_campaign=TesteA&utm_term=ConjA&utm_content=AnuncioA&utm_id=111&mz_cj=222&mz_an=333` aparece em até 1 min em Campanhas (TesteA), Conjuntos (ConjA) e Anúncios (AnuncioA), com Leads reais = 1 e bloco Gerenciador em traço; marcar qualificado e "Fechou" com valor no pedido muda as colunas 18 a 20 na hora.
2. Com ponte desligada, nenhuma célula do bloco Gerenciador mostra número (teste automático: payload da rota sem `spend` → todas as colunas 2 a 15 = "-").
3. Totais do rodapé batem com a soma das linhas (leads, qualificados, clientes, valor) e com `count(*)` direto no banco para o mesmo período (teste em test/).
4. Aba Eventos: mesmo evento enviado duas vezes com o mesmo `event_id` conta 1; % com e-mail igual ao cálculo manual de 10 payloads de teste.
5. Diagnóstico, em 7 dias de dado real (pago ou orgânico), gera pelo menos 1 linha acionável com número e fonte, ou mostra exatamente qual número do Davi falta. Se ninguém abrir a aba em 14 dias, o gestor reporta ao CEO para cortar ou simplificar.
6. Orgânico (6.3): com ponte desligada, filtro "Orgânico" mostra os últimos Reels do @meuzapi com alcance, pulou nos 3 s, tempo médio e envios por 100 iguais aos do relatório do marketing-metricas do mesmo dia; lead de teste com `utm_medium=dm&utm_content=reel-teste` aparece na linha desse Reel.
7. Criativo (6.2): anúncio de imagem mostra traço nas colunas de vídeo; Segurou 3 s = `video_view` ÷ `impressions` conferido à mão em 1 anúncio real; linha com menos de 5 pedidos mostra "pouco dado" e não gera linha no Diagnóstico.
   - Exceção (CEO 31/12): "Pausar anúncio" dispara com 0 ou poucos pedidos, porque gasto sem pedido é o próprio sinal de corte, não comparação entre linhas. "Pouco dado" vale para comparar (Redistribuir, Gancho fraco, Meio fraco, Divergência). Pausar segue FAZ SOZINHO só com gasto da API, 72 h no ar e não sendo o último ativo.
