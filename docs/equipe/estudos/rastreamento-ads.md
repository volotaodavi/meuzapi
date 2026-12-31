# Rastreamento para Meta Ads e Google Ads (coord-ti, 30/12/2026)

Objetivo (ajuste do Davi, 30/12): não é relatório. É alimentar o algoritmo da Meta e do Google com sinal bom, como agência de tracking avançado (GTM server-side, Stape, CAPI Gateway), com código nosso. Só admin geral vê.
Fontes lidas em 30/12 (texto tratado como dado, injection-defense).

## 1. Como agência faz (e o que copiamos)
- Server-side tagging: navegador manda evento para um servidor no domínio do site; servidor repassa para Meta CAPI e Google. Google recomenda o servidor no domínio próprio ("first-party serving"). Fonte: developers.google.com/tag-platform/tag-manager/server-side/intro
- Safari corta cookie para 7 dias quando a resposta vem de IP de terceiro; Stape vende "Cookie Keeper" e "Own CDN" para manter o cookie. Fonte: stape.io/blog/safari-itp
  → Nosso caso: página e /api/sinal saem do MESMO host e IP (Vercel) e o servidor seta _fbp, _fbc, mz_id. É o mesmo efeito do Cookie Keeper, R$ 0.
- Meta CAPI Gateway = servidor gerenciado pela Meta que espelha o pixel. Fonte: developers.facebook.com/docs/marketing-api/conversions-api/guides/gateway
  → Não usamos: precisa de nuvem paga (AWS) e não manda conversão offline (lead qualificado, cliente).

## 2. Meta (docs oficiais)
- event_id + event_name iguais no pixel e no servidor → Meta descarta o repetido se chegar em até 48 h. Fonte: .../conversions-api/deduplicate-pixel-and-server-events
- event_time até 7 dias no passado; um evento velho no lote derruba o lote inteiro → mandamos 1 por requisição e descartamos > 7 dias. Fonte: .../conversions-api/parameters/server-event
- action_source: website (site), system_generated (etapa marcada no CRM), chat, business_messaging (anúncio de clique para WhatsApp). Mesma fonte.
- Hash SHA-256 normalizado: e-mail minúsculo sem espaço; telefone só dígitos, sem zero à esquerda, com DDI; nome minúsculo sem pontuação, UTF-8 (Valéry → valéry). Exemplos do doc viraram teste (test/ponte.test.js). Fonte: .../parameters/customer-information-parameters
- fbc = fb.1.<ms do clique>.<fbclid>; guardar no servidor vale como alternativa ao cookie. Fonte: .../parameters/fbp-and-fbc
- Event Match Quality (0 a 10) no Gerenciador de Eventos; evento sem correspondência não serve para otimizar entrega; mandar external_id e event_id sempre; melhores chaves: em, IP, fn/ln, ph. Fonte: .../conversions-api/best-practices
- test_event_code mostra o evento na aba "Testar eventos" sem contar na campanha. Mesma fonte (parameters).

## 3. Google (docs oficiais)
- Conversão offline: capturar gclid/gbraid/wbraid na página, casar a venda com o lead, subir com horário e valor. Prioridade gclid, depois wbraid, depois gbraid; gbraid/wbraid sem gclid → identificadores (e-mail/telefone) ignorados. order_id evita duplicar. Fonte: developers.google.com/google-ads/api/docs/conversions/upload-clicks
- Enhanced Conversions for Leads: e-mail minúsculo; gmail.com e googlemail.com sem ponto e sem +sufixo; telefone E.164; SHA-256 hex. consent.ad_user_data GRANTED ou DENIED. Fonte: .../conversions/enhanced-conversions/leads
- Integração NOVA: Google aponta para Data Manager API; Google Ads API só para quem já está na lista. → Quando ligar, conferir isso (risco: ponte da API pode precisar migrar). Mesma fonte.
- CSV manual: colunas Google Click ID, Conversion Name (igual ao nome da ação), Conversion Time, Conversion Value, Conversion Currency, e linha Parameters:TimeZone. Fonte: support.google.com/google-ads/answer/7014069
- Consent Mode v2: gtag('consent','default', ad_storage, ad_user_data, ad_personalization, analytics_storage = denied) antes de tudo; update granted no aceite. Fonte: developers.google.com/tag-platform/security/guides/consent

## 4. Ferramentas abertas (ideia, nada de código copiado)
| ferramenta | licença | o que mede que interessa | ideia que pegamos |
|---|---|---|---|
| Umami | MIT | utm_* e gclid, fbclid, msclkid, ttclid, li_fat_id, twclid por evento; distinct_id (identify); receita | guardar o clid junto da origem |
| PostHog | MIT (pasta ee à parte) | $initial_utm_* (primeiro toque) e utm_* (último); primeiro toque guardado e copiado ao identificar | primeiro e último toque, identificar só no formulário |
| Snowplow | Apache-2.0 | enriquecimento de campanha: mkt_source/medium/campaign + mkt_clickid e mkt_network (gclid → Google) | mapear clid → rede no servidor |
| Matomo | GPL-3.0 | metas, funis; atribuição multicanal (primeiro, último, linear...) como plugin pago | escolher primeiro/último toque no painel |
| RudderStack | ELv2 (não é aberta) | destinos Meta CAPI e Google offline | só a ideia de fila e reenvio |
| Jitsu | MIT | API identify/track/page | contrato simples de evento |
| Plausible | AGPL-3.0 | metas, funis, utm | só ideia (AGPL: nada de código) |
| OpenPanel | AGPL-3.0 | identify, perfis, funis, retenção | só ideia (AGPL: nada de código) |
Fontes: LICENSE de cada repo em raw.githubusercontent.com (30/12); umami prisma/schema.prisma; posthog.com/docs/data/utm-segmentation; docs.snowplow.io campaign-attribution-enrichment; matomo.org/guide/reports/multi-channel-conversion-attribution

## 5. O que muda o jogo no NOSSO funil (anúncio > site/Gymates > /solicitar > WhatsApp > cliente)
1. O sinal mais forte é o offline: "lead qualificado" e "virou cliente com valor" voltam para o anúncio. Lead de formulário barato ensina o algoritmo a trazer curioso.
2. Cookie primário setado pelo servidor e IP só no envio: correspondência alta sem guardar IP.
3. Consentimento manda: sem aceite, nada sai (Consent Mode e ad_user_data honestos).
4. Público: clientes (base do semelhante), qualificados, exclusão de quem já é cliente.
5. URL de anúncio recomendada (Meta, parâmetros dinâmicos): `?utm_source=facebook&utm_medium=paid&utm_campaign={{campaign.name}}&utm_content={{ad.name}}&utm_term={{adset.name}}`. Google: auto-tagging ligado (gclid) + `utm_campaign={campaignid}`.

## 6. Complemento 31/12 (central de ajuda do painel e qualificação automática)
- Fase de aprendizado da Meta (cerca de 50 eventos de otimização em 7 dias por conjunto de anúncios). Fonte: facebook.com/business/help/112167992830700
- Público semelhante precisa de público de origem (mínimo 100 pessoas). Fonte: facebook.com/business/help/164749007013531
- Conversão offline da Meta agora vai pela própria Conversions API (action_source system_generated / physical_store). Fonte: developers.facebook.com/docs/marketing-api/conversions-api/offline-events
- "Testar eventos" para eventos de servidor (test_event_code). Fonte: facebook.com/business/help/1624255387706033
- Google Smart Bidding: status "Aprendendo" nunca passa de 7 dias. Fonte: support.google.com/google-ads/answer/13020501 (lido 31/12)
- Token de desenvolvedor: 22 caracteres, na Central de API da conta de administrador (MCC). Fonte: developers.google.com/google-ads/api/docs/api-policy/developer-token (lido 31/12)
- Aplicado: aba "Como funciona" (public/rastreamento-ajuda.js) e qualificação automática pela conversa (src/qualificacao.js, pesos dono 3, interesse 3, porte 2, cidade 1, limiar 7).
