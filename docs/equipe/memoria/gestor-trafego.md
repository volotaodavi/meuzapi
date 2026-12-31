# Memória: gestor-trafego

Regra (REGRAS.md § Memória): ler antes de trabalhar; gravar ao terminar; até 5 linhas por entrada; só acrescentar; sem dado pessoal nem segredo; sem fonte não entra.

## Referências (link, data, o que aprendi)
- 2026-12-31 fase de aprendizado: sai após cerca de 50 resultados na semana depois da última edição significativa; coluna Veiculação mostra "Learning". Fonte: https://www.facebook.com/business/help/112167992830700
- 2026-12-31 edição significativa (reinicia): qualquer mudança de público, criativo, evento de otimização; anúncio novo no conjunto; pausa de 7+ dias; estratégia de lance. Talvez: limite de gasto, alvo de custo/ROAS, orçamento (100 → 101 não; 100 → 1000 pode). Fonte: https://www.facebook.com/business/help/316478108955072
- 2026-12-31 aprendizado limitado = conjunto improvável de ter cerca de 50 eventos na semana; não é punição. Correção oficial: juntar conjuntos e campanhas, ampliar público, subir orçamento. Fonte: https://www.facebook.com/business/help/269269737396981 e /2419480091640105
- 2026-12-31 fadiga: público viu o mesmo criativo vezes demais → custo por resultado sobe; status "Creative limited" ou "Creative fatigue"; conta exposições do mesmo vídeo em outras campanhas da Página. Fonte: https://www.facebook.com/business/help/1346816142327858
- 2026-12-31 semelhante: origem mínima 100 pessoas, recomendado 1.000 a 5.000; origem excluída do semelhante; melhores clientes > todos os clientes. Advantage+ semelhante pode entregar fora do semelhante se render mais. Fonte: https://www.facebook.com/business/help/465262276878947 , /164749007013531 , /1212225059146059
- 2026-12-31 leads de conversão (CRM): exige 200+ leads/mês, envio ao menos 1x por dia, etapa em até 28 dias do lead, taxa lead → etapa entre 1% e 40%; tempo até resultado cerca de 1 mês. Fonte: https://developers.facebook.com/docs/marketing-api/conversions-api/conversion-leads-integration
- 2026-12-31 Insights API: level {ad, adset, campaign, account}; time_increment 1 a 90 ou all_days; action_attribution_windows (1d_click, 7d_click, 1d_view...); cost_per_action_type. Ad set: status ACTIVE/PAUSED (PAUSED pausa os anúncios), daily_budget na moeda da conta, bid_strategy {LOWEST_COST_WITHOUT_CAP, LOWEST_COST_WITH_BID_CAP, COST_CAP, LOWEST_COST_WITH_MIN_ROAS}, optimization_goal inclui LEAD_GENERATION, QUALITY_LEAD, OFFSITE_CONVERSIONS, VALUE. Fonte: https://developers.facebook.com/docs/marketing-api/reference/ad-account/insights/ e /reference/ad-campaign/
- 2026-12-31 Google Target CPA: recomendado medir 30 dias com 30+ conversões. Target ROAS Pesquisa: 15+ conversões em 30 dias; conversão com valor > 0. Fonte: https://support.google.com/google-ads/answer/2471188 e /6268637
- 2026-12-31 Google "Aprendizado": até 7 dias; só por estratégia nova, mudança de composição ou de meta de conversão; orçamento, alvo, criativo e segmentação não apagam histórico (diferente da Meta). Fonte: https://support.google.com/google-ads/answer/6263057
- 2026-12-31 Google offline: GCLID casado com venda; enhanced conversions for leads usa e-mail/telefone em hash; Data Manager importa até 90 dias (GCS, S3, HTTP, SFTP, Sheets). Upload API em lote com partial_failure=true. Fonte: https://support.google.com/google-ads/answer/7012522 , https://developers.google.com/google-ads/api/docs/conversions/upload-clicks
- 2026-12-31 nome em {{campaign.name}}/{{adset.name}}/{{ad.name}} é foto do primeiro publicar; renomear não muda o link → juntar API x painel por ID ({{campaign.id}}, {{adset.id}}, {{ad.id}}). Fonte: https://developers.facebook.com/docs/instagram/ads-api/guides/url-tags-for-tracking
- 2026-12-31 ValueTrack Google não tem nome de campanha: só {campaignid}, {adgroupid}, {creative}, {keyword}, {network}. Nome vem da API. Fonte: https://support.google.com/google-ads/answer/6305348
- 2026-12-31 Dataset Quality API (ads_read): event_match_quality.composite_score, match_key_feedback, event_coverage, dedupe_key_feedback, data_freshness; EMQ só evento web. Fonte: https://developers.facebook.com/docs/marketing-api/conversions-api/dataset-quality-api
- 2026-12-31 inline_link_clicks usa janela fixa 1 dia clique; reach e frequency são estimados (não somar linhas). Fonte: https://developers.facebook.com/docs/marketing-api/reference/ad-account/insights/

## Padrões que funcionam
- 2026-12-31 escada do evento: Lead (site) → LeadQualificado (quando ~50/semana no conjunto) → Purchase com valor. Pular degrau sem volume = aprendizado limitado. Fonte: regras acima.
- 2026-12-31 volume baixo (meta 1 cliente até 29/01, BASE.md) → 1 campanha, 1 a 2 conjuntos, público amplo, exclusão de clientes. Semelhante só com 100+ qualificados + clientes.
- 2026-12-31 junção API x painel por nome: utm_campaign={{campaign.name}}, utm_content={{ad.name}}, utm_term={{adset.name}} (rastreamento-ads.md § 5). Painel hoje agrupa campanha e anúncio, não conjunto (src/sinais.js painel).
- 2026-12-31 regra da casa: orçamento até 20% por conjunto por dia, 1 mudança a cada 72 h, nunca em aprendizado. Número nosso, conservador, a revisar com dado real. Fonte: DECISOES.md 31/12.
- 2026-12-31 painel espelho especificado: docs/equipe/estudos/painel-espelho.md (abas Campanhas/Conjuntos/Anúncios/Eventos/Diagnóstico, bloco API x bloco nosso funil, traço sem dado). Painel hoje não agrupa utm_term nem guarda IDs.

## Erros a não repetir
- 2026-12-31 código x política: src/sinais.js aoCadastroXp ainda manda CompleteRegistration do Gymates (e-mail, telefone, nome do aluno) para a ponte; política de 30/12 diz "Gymates fica de fora". Ponte não liga antes do coord-ti tirar isso. Fonte: src/sinais.js linha 47, commit f9ac678.
- 2026-12-31 sem tool Agent nesta sessão → não chamei coord-marketing; seção 6 da espec pendente de revisão dele. Pedir ao líder para chamar.

## PRECISA DO DAVI (para criar e performar campanhas)
Meta:
1. Conta de anúncios (act_ID) no Business Manager dele, com forma de pagamento. Página do Facebook e @meuzapi ligados à conta.
2. Teto de verba: mensal e diário (R$). Sem teto = nada roda.
3. CPL limite combinado (R$ por lead) e custo alvo por lead qualificado: base para pausar e redistribuir.
4. Aceitar a regra de redistribuição: até 20% por conjunto por dia, total igual (ou dizer outro %).
5. Pixel/dataset (META_PIXEL_ID) + token da API de Conversões (META_CAPI_TOKEN) + domínio meuzapi.vercel.app verificado no Business Manager.
6. Usuário do sistema com ads_read (ler) e ads_management (pausar e redistribuir), token injetado pelo proxy, nunca no repo.
7. Públicos personalizados criados (META_PUBLICO_CLIENTES, META_PUBLICO_QUALIFICADOS) para exclusão e semelhante.
Google:
8. Conta Google Ads (ID do cliente), auto-tagging ligado, token de desenvolvedor (GOOGLE_ADS_DEV_TOKEN, acesso básico), OAuth (id, segredo, refresh), ações de conversão criadas (lead, qualificado, cliente) e GOOGLE_ADS_TAG_ID + rótulo. Integração nova pode exigir Data Manager API (rastreamento-ads.md § 3).
Os dois:
9. Ligar a ponte: aplicar db/migracoes/2026-12-31-rastreamento.sql, PONTE_POLITICA_OK=1 após jurídico, INFRA_KEY no reenvio. Antes: coord-ti tira o Gymates da ponte.
10. Rotina de marcar no painel "qualificado" e "fechou" com valor no mesmo dia (sem isso o sinal offline não existe). Definir o que é lead qualificado (critério escrito).
11. Criativos: vídeos aprovados pelo CEO para anúncio; publicar anúncio = regra de posts.
12. Liberar leitura do painel para o agente sem login: rota agregada com INFRA_KEY (proposta ao coord-ti), só números, sem dado pessoal.
