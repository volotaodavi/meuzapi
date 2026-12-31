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
- Nome de campanha, conjunto e anúncio: único, sem dado pessoal, sem espaço duplo. Sugestão: `AAAAMM_objetivo_publico` (campanha), `publico_idade_posicionamento` (conjunto), `formato_gancho_v1` (anúncio). Renomear não muda o link (foto); mudou a ideia → anúncio novo.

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

## 6. Revisão do marketing (o que o coord-marketing precisa ver)
Pendente de revisão do coord-marketing (gestor não conseguiu chamar o agente nesta sessão). Proposta para ele validar:
- Funil por campanha na aba Campanhas: Visitas → Leads reais → Qualificado → Cliente, com taxa entre etapas no `title` da célula.
- Orgânico/Direto lado a lado com pago: decide se Reel ou anúncio traz lead mais qualificado.
- Coluna "Lead qualificado" é a métrica que manda; ordenar por ela por padrão.

## 7. Critérios de aceite (anti elefante branco)
1. Lead de teste por `/solicitar?mz_teste=1&utm_source=facebook&utm_medium=paid&utm_campaign=TesteA&utm_term=ConjA&utm_content=AnuncioA&utm_id=111&mz_cj=222&mz_an=333` aparece em até 1 min em Campanhas (TesteA), Conjuntos (ConjA) e Anúncios (AnuncioA), com Leads reais = 1 e bloco Gerenciador em traço; marcar qualificado e "Fechou" com valor no pedido muda as colunas 18 a 20 na hora.
2. Com ponte desligada, nenhuma célula do bloco Gerenciador mostra número (teste automático: payload da rota sem `spend` → todas as colunas 2 a 15 = "-").
3. Totais do rodapé batem com a soma das linhas (leads, qualificados, clientes, valor) e com `count(*)` direto no banco para o mesmo período (teste em test/).
4. Aba Eventos: mesmo evento enviado duas vezes com o mesmo `event_id` conta 1; % com e-mail igual ao cálculo manual de 10 payloads de teste.
5. Diagnóstico, em 7 dias de dado real (pago ou orgânico), gera pelo menos 1 linha acionável com número e fonte, ou mostra exatamente qual número do Davi falta. Se ninguém abrir a aba em 14 dias, o gestor reporta ao CEO para cortar ou simplificar.
