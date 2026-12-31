// Leitores do painel espelho: Insights da Meta (ads_read) e GAQL do Google Ads. DESLIGADOS até a ponte ligar
// (PONTE_POLITICA_OK=1) e ter a chave de leitura: Meta = META_ADS_TOKEN + META_AD_ACCOUNT; Google = mesmas variáveis da ponte.
// Desligado → devolve null e a tela mostra traço. Só leitura: nada é escrito na Meta nem no Google. Token nunca vai para log nem banco.
// Fontes: developers.facebook.com/docs/marketing-api/reference/ad-account/insights/ ; developers.google.com/google-ads/api/docs/reporting/example
const P = require('./ponte');

let rede = (...a) => fetch(...a);
const _usarFetch = (f) => { rede = f; }; // testes: mock
const PRAZO = 8000;
const semToken = (s) => String(s || '').replace(/access_token=[^&\s"]+/g, 'access_token=***').slice(0, 200);
const n = (v) => (v === undefined || v === null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const div = (a, b) => (a === null || b === null || !b ? null : a / b);
const conta = () => { const a = String(process.env.META_AD_ACCOUNT || '').replace(/^act_/, ''); return /^\d{5,20}$/.test(a) ? a : null; };

function metaLeitura(c = P.config()) {
  return !c.desligada && !!process.env.META_ADS_TOKEN && !!conta();
}
const googleLeitura = (c = P.config()) => P.googleLigada(c);

// ---------- Meta ----------
const NIVEL_META = { campanha: 'campaign', conjunto: 'adset', anuncio: 'ad' };
const CAMPOS = ['campaign_id', 'campaign_name', 'adset_id', 'adset_name', 'ad_id', 'ad_name', 'spend', 'impressions', 'reach', 'frequency', 'cpm',
  'inline_link_clicks', 'inline_link_click_ctr', 'cost_per_inline_link_click', 'actions', 'cost_per_action_type', 'action_values', 'purchase_roas',
  'video_thruplay_watched_actions', 'cost_per_thruplay', 'video_p25_watched_actions', 'video_p50_watched_actions', 'video_p75_watched_actions',
  'video_p100_watched_actions', 'video_avg_time_watched_actions', 'quality_ranking', 'engagement_rate_ranking', 'conversion_rate_ranking'];
// Evento de otimização mais comum para lead; o primeiro presente vira "Resultados"
const RESULTADO = ['offsite_conversion.fb_pixel_custom', 'offsite_conversion.fb_pixel_lead', 'lead', 'onsite_conversion.lead_grouped'];
const LEAD = ['offsite_conversion.fb_pixel_lead', 'lead'];
const acao = (lista, tipos) => { for (const t of tipos) { const a = (lista || []).find((x) => x.action_type === t); if (a) return n(a.value); } return null; };
const VEIC = { ACTIVE: 'Ativa', PAUSED: 'Pausada', CAMPAIGN_PAUSED: 'Pausada (campanha)', ADSET_PAUSED: 'Pausada (público)', PENDING_REVIEW: 'Em análise',
  DISAPPROVED: 'Reprovada', WITH_ISSUES: 'Com problema', IN_PROCESS: 'Processando', ARCHIVED: 'Arquivada', DELETED: 'Excluída' };
const RANK = { ABOVE_AVERAGE: 'acima da média', AVERAGE: 'na média', BELOW_AVERAGE_35: 'abaixo da média (35% piores)', BELOW_AVERAGE_20: 'abaixo da média (20% piores)', BELOW_AVERAGE_10: 'abaixo da média (10% piores)' };

async function getMeta(caminho, params) {
  const c = P.config();
  const q = new URLSearchParams({ ...params, access_token: process.env.META_ADS_TOKEN });
  let url = `https://graph.facebook.com/${c.meta.versao}/${caminho}?${q}`;
  const out = [];
  for (let pag = 0; url && pag < 5; pag++) {
    const r = await rede(url, { signal: AbortSignal.timeout(PRAZO) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(`Meta ${r.status}: ${semToken(j.error?.message)}`), { status: 502 });
    out.push(...(j.data || []));
    url = j.paging?.next && j.paging.next.startsWith('https://graph.facebook.com/') ? j.paging.next : null;
  }
  return out;
}

// Uma linha de Insights → colunas do Gerenciador (nomes nossos)
function linhaMeta(r, nivel, est = {}) {
  const id = r[`${NIVEL_META[nivel]}_id`];
  const gasto = n(r.spend), imp = n(r.impressions);
  const res = acao(r.actions, RESULTADO);
  const v3 = acao(r.actions, ['video_view']);
  const thru = acao(r.video_thruplay_watched_actions, ['video_view']);
  const s = est[id] || {};
  return {
    plat: 'meta', id, nome: r[`${NIVEL_META[nivel]}_name`] || id, pai: nivel === 'conjunto' ? r.campaign_id : nivel === 'anuncio' ? r.adset_id : null, pai_nome: nivel === 'conjunto' ? r.campaign_name : nivel === 'anuncio' ? r.adset_name : null,
    veiculacao: s.veiculacao || null, orcamento: s.orcamento ?? null, aprendizado: s.aprendizado || null,
    resultados: res, alcance: n(r.reach), frequencia: n(r.frequency), impressoes: imp, custo_resultado: acao(r.cost_per_action_type, RESULTADO) ?? div(gasto, res),
    gasto, cpm: n(r.cpm), cliques: n(r.inline_link_clicks), ctr: n(r.inline_link_click_ctr), cpc: n(r.cost_per_inline_link_click),
    valor_conv: acao(r.action_values, ['offsite_conversion.fb_pixel_purchase', 'purchase']), roas: n(r.purchase_roas?.[0]?.value), lead_meta: acao(r.actions, LEAD),
    // Criativo (6.2): vídeo sem dado (imagem) → null, nunca zero
    video: v3 === null ? null : {
      segurou3s: div(v3, imp), ate_fim: div(thru, v3), thruplay: thru, custo_thruplay: acao(r.cost_per_thruplay, ['video_view']),
      p25: acao(r.video_p25_watched_actions, ['video_view']), p50: acao(r.video_p50_watched_actions, ['video_view']),
      p75: acao(r.video_p75_watched_actions, ['video_view']), p100: acao(r.video_p100_watched_actions, ['video_view']),
      tempo: acao(r.video_avg_time_watched_actions, ['video_view']),
    },
    ranking: r.quality_ranking && r.quality_ranking !== 'UNKNOWN' ? [r.quality_ranking, r.engagement_rate_ranking, r.conversion_rate_ranking].map((x) => RANK[x] || '-') : null,
    miniatura: s.miniatura || null, texto: s.texto || null, ig_media: s.ig_media || null,
  };
}

// Situação, orçamento, aprendizado e criativo (fora do Insights)
async function estadosMeta(nivel, a) {
  const ed = { campanha: 'campaigns', conjunto: 'adsets', anuncio: 'ads' }[nivel];
  const f = nivel === 'anuncio' ? 'id,effective_status,creative{thumbnail_url,body,title,effective_instagram_media_id,instagram_permalink_url}'
    : `id,effective_status,daily_budget,lifetime_budget${nivel === 'conjunto' ? ',learning_stage_info' : ''}`;
  const out = {};
  for (const x of await getMeta(`act_${a}/${ed}`, { fields: f, limit: '500' })) {
    const ap = x.learning_stage_info?.status;
    out[x.id] = {
      veiculacao: ap === 'LEARNING' ? 'Aprendizado' : ap === 'FAIL' ? 'Aprendizado limitado' : VEIC[x.effective_status] || x.effective_status || null,
      aprendizado: ap || null,
      orcamento: x.daily_budget ? Number(x.daily_budget) / 100 : x.lifetime_budget ? Number(x.lifetime_budget) / 100 : null,
      miniatura: x.creative?.thumbnail_url || null, texto: [x.creative?.title, x.creative?.body].filter(Boolean).join(' · ').slice(0, 300) || null,
      ig_media: x.creative?.effective_instagram_media_id || null,
    };
  }
  return out;
}

// level=account dá alcance e frequência do total (alcance é pessoa única: não se soma linha)
async function lerMeta({ nivel, desde, ate, breakdowns }) {
  if (!metaLeitura()) return null;
  const a = conta();
  const tr = JSON.stringify({ since: desde, until: ate });
  const extra = breakdowns ? { breakdowns } : {};
  const [linhas, est, total] = await Promise.all([
    getMeta(`act_${a}/insights`, { level: NIVEL_META[nivel], fields: CAMPOS.join(','), time_range: tr, limit: '500', ...extra }),
    estadosMeta(nivel, a),
    getMeta(`act_${a}/insights`, { level: 'account', fields: 'reach,frequency,spend,impressions', time_range: tr }),
  ]);
  return { linhas: linhas.map((r) => linhaMeta(r, nivel, est)), conta: total[0] ? { alcance: n(total[0].reach), frequencia: n(total[0].frequency) } : null };
}

// ---------- Google (GAQL, searchStream) ----------
const SEL = {
  campanha: 'campaign.id, campaign.name, campaign.status, campaign_budget.amount_micros FROM campaign',
  conjunto: 'ad_group.id, ad_group.name, ad_group.status, campaign.id FROM ad_group',
  anuncio: 'ad_group_ad.ad.id, ad_group_ad.ad.name, ad_group_ad.status, ad_group.id FROM ad_group_ad',
};
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const gaql = (nivel, desde, ate) => {
  if (!DATA.test(desde) || !DATA.test(ate)) throw new Error('data inválida');
  const [cols, from] = SEL[nivel].split(' FROM ');
  return `SELECT ${cols}, metrics.impressions, metrics.clicks, metrics.ctr, metrics.average_cpc, metrics.average_cpm, metrics.cost_micros, metrics.conversions, metrics.conversions_value FROM ${from} WHERE segments.date BETWEEN '${desde}' AND '${ate}'`;
};
const micros = (v) => (n(v) === null ? null : n(v) / 1e6);
const GST = { ENABLED: 'Ativa', PAUSED: 'Pausada', REMOVED: 'Removida' };
function linhaGoogle(r, nivel) {
  const m = r.metrics || {};
  const obj = nivel === 'campanha' ? r.campaign : nivel === 'conjunto' ? r.adGroup : r.adGroupAd?.ad;
  const st = nivel === 'anuncio' ? r.adGroupAd?.status : obj?.status;
  const gasto = micros(m.costMicros), conv = n(m.conversions);
  return {
    plat: 'google', id: String(obj?.id ?? ''), nome: obj?.name || String(obj?.id ?? ''), pai: nivel === 'conjunto' ? String(r.campaign?.id ?? '') : nivel === 'anuncio' ? String(r.adGroup?.id ?? '') : null,
    veiculacao: GST[st] || st || null, orcamento: nivel === 'campanha' ? micros(r.campaignBudget?.amountMicros) : null, aprendizado: null,
    resultados: conv, alcance: null, frequencia: null, impressoes: n(m.impressions), custo_resultado: div(gasto, conv), gasto, cpm: micros(m.averageCpm),
    cliques: n(m.clicks), ctr: n(m.ctr) === null ? null : n(m.ctr) * 100, cpc: micros(m.averageCpc), valor_conv: n(m.conversionsValue),
    roas: div(n(m.conversionsValue), gasto), lead_meta: null, video: null, ranking: null, miniatura: null, texto: null, ig_media: null,
  };
}
async function lerGoogle({ nivel, desde, ate }) {
  const c = P.config();
  if (!googleLeitura(c)) return null;
  const h = { 'Content-Type': 'application/json', Authorization: `Bearer ${await P.acessoGoogle(c)}`, 'developer-token': c.google.devToken };
  if (c.google.login) h['login-customer-id'] = c.google.login;
  const r = await rede(`https://googleads.googleapis.com/${c.google.versao}/customers/${c.google.cliente}/googleAds:searchStream`, {
    method: 'POST', headers: h, body: JSON.stringify({ query: gaql(nivel, desde, ate) }), signal: AbortSignal.timeout(PRAZO),
  });
  const j = await r.json().catch(() => ([]));
  if (!r.ok) throw Object.assign(new Error(`Google ${r.status}`), { status: 502 });
  return { linhas: (Array.isArray(j) ? j : [j]).flatMap((b) => b.results || []).map((x) => linhaGoogle(x, nivel)), conta: null };
}

module.exports = { lerMeta, lerGoogle, linhaMeta, linhaGoogle, gaql, metaLeitura, googleLeitura, _usarFetch };
