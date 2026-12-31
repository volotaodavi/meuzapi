// Orgânico do @meuzapi por Reel (seção 6.3 do painel espelho): Graph API /{ig-user-id}/media + /{media-id}/insights,
// mesma leitura do marketing-metricas. Token: IG_TOKEN do ambiente (nunca no banco, nunca no log). Sem token ou erro →
// última leitura boa guardada em ajustes (espelho_ig), com a data; sem nenhuma → lista vazia e aviso. Cache de 30 min.
// Nome do Reel no link (utm_content) fica em ajustes reel_nomes {código do permalink: nome}; padrão = código.
const db = require('./db');

let rede = (...a) => fetch(...a);
const _usarFetch = (f) => { rede = f; cache = { ate: 0, v: null }; };
const G = 'https://graph.facebook.com/v23.0';
const METRICAS = 'reach,views,reels_skip_rate,ig_reels_avg_watch_time,shares,saved,comments';
const MAX = 12;
let cache = { ate: 0, v: null };

const igId = () => (/^\d{5,25}$/.test(process.env.IG_USER_ID || '') ? process.env.IG_USER_ID : '17841472666653774');
const comToken = (q) => (process.env.IG_TOKEN ? `${q}&access_token=${encodeURIComponent(process.env.IG_TOKEN)}` : q);
async function get(caminho, q) {
  const r = await rede(`${G}/${caminho}?${comToken(q)}`, { signal: AbortSignal.timeout(8000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`Graph ${r.status}`); // mensagem da Graph pode trazer o token: não repassa
  return j;
}
const codigo = (link) => (/\/(?:reel|p)\/([A-Za-z0-9_-]{5,40})/.exec(link || '') || [])[1] || null;
const valor = (ins, nome) => { const m = (ins.data || []).find((x) => x.name === nome); const v = m?.values?.[0]?.value; return Number.isFinite(v) ? v : null; };

// Uma linha por Reel com as métricas da 6.3 (envios por 100 alcançados = shares ÷ reach × 100)
function linhaReel(m, ins) {
  const alcance = valor(ins, 'reach'), envios = valor(ins, 'shares'), tempo = valor(ins, 'ig_reels_avg_watch_time');
  return {
    id: m.id, codigo: codigo(m.permalink), quando: m.timestamp || null, link: m.permalink || null, miniatura: m.thumbnail_url || null,
    legenda: String(m.caption || '').split('\n')[0].slice(0, 90), alcance, views: valor(ins, 'views'), pulou3s: valor(ins, 'reels_skip_rate'),
    tempo_s: tempo === null ? null : Math.round(tempo / 100) / 10, envios100: alcance ? Math.round((envios / alcance) * 1000) / 10 : null,
    salvos: valor(ins, 'saved'), comentarios: valor(ins, 'comments'),
  };
}

async function aoVivo() {
  const lista = await get(`${igId()}/media`, `fields=id,media_product_type,timestamp,permalink,thumbnail_url,caption&limit=${MAX * 2}`);
  const reels = (lista.data || []).filter((m) => m.media_product_type === 'REELS').slice(0, MAX);
  return Promise.all(reels.map(async (m) => linhaReel(m, await get(`${m.id}/insights`, `metric=${METRICAS}`).catch(() => ({})))));
}

async function nomes() {
  try { const j = JSON.parse((await db.ajuste('reel_nomes')) || '{}'); return j && typeof j === 'object' ? j : {}; } catch { return {}; }
}

// { reels, lido_em, fonte: 'ao vivo' | 'última leitura' | null }
async function reels() {
  if (cache.v && Date.now() < cache.ate) return cache.v;
  let v;
  try {
    const rs = await aoVivo();
    v = { reels: rs, lido_em: new Date().toISOString(), fonte: 'ao vivo' };
    await db.salvarAjuste('espelho_ig', JSON.stringify(v)).catch(() => null);
  } catch {
    try { v = { ...JSON.parse((await db.ajuste('espelho_ig')) || 'null'), fonte: 'última leitura' }; } catch { v = null; }
    if (!v?.reels) v = { reels: [], lido_em: null, fonte: null, aviso: 'Sem leitura do Instagram: falta IG_TOKEN (Graph API, instagram_manage_insights).' };
  }
  const ns = await nomes();
  v.reels = v.reels.map((r) => ({ ...r, nome: ns[r.codigo] || (r.codigo || '').toLowerCase() }));
  cache = { ate: Date.now() + 30 * 6e4, v };
  return v;
}

// Nome do Reel no link: mesmo padrão do gerador (minúsculo, sem acento, hífen, até 40)
const NOME = /^[a-z0-9][a-z0-9_-]{0,39}$/;
async function salvarNome(cod, nome) {
  if (!/^[A-Za-z0-9_-]{5,40}$/.test(cod || '') || (nome !== '' && !NOME.test(nome || ''))) return false;
  const ns = await nomes();
  if (nome) ns[cod] = nome; else delete ns[cod];
  await db.salvarAjuste('reel_nomes', JSON.stringify(ns));
  cache = { ate: 0, v: null };
  return true;
}

module.exports = { reels, salvarNome, linhaReel, codigo, _usarFetch, _limpar: () => { cache = { ate: 0, v: null }; } };
