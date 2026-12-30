'use strict';
// Radar "fora da curva" (Reel DhlFcl5KGsD): últimos 30 Reels de cada conta comercial pública via Graph API
// business_discovery → marca Reel com view_count >= N vezes a mediana da própria conta. Só dado público, sem login.
// O token vem do ambiente (proxy injeta em graph.facebook.com). Nunca imprimir token.
// Uso: NODE_USE_ENV_PROXY=1 node scripts/ig-outliers.js [--x 10] conta1 conta2 ...
const G = 'https://graph.facebook.com/v23.0';
const IG = process.env.IG_USER_ID || '17841472666653774';

// username entra na query da Graph → só o formato do Instagram
const conta = (u) => {
  const s = String(u).replace(/^@/, '');
  if (!/^[A-Za-z0-9._]{1,30}$/.test(s)) throw new Error(`conta inválida: ${u}`);
  return s;
};

const mediana = (ns) => {
  const v = [...ns].sort((a, b) => a - b);
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};

// Mediana sobre os Reels com view_count; mediana 0 → nada é outlier (evita divisão por zero)
function outliers(media, x) {
  const reels = media.filter((m) => m.media_product_type === 'REELS' && Number.isFinite(m.view_count));
  const med = reels.length ? mediana(reels.map((m) => m.view_count)) : 0;
  const fora = med > 0 ? reels.filter((m) => m.view_count >= x * med) : [];
  return { med, n: reels.length, fora: fora.map((m) => ({ link: m.permalink, views: m.view_count, mult: +(m.view_count / med).toFixed(1) })) };
}

async function buscar(u) {
  const f = `business_discovery.username(${u}){media.limit(30){view_count,media_product_type,permalink}}`;
  const r = await fetch(`${G}/${IG}?fields=${encodeURIComponent(f)}`);
  const j = await r.json();
  if (!j.business_discovery) throw new Error(`${u}: ${j.error ? j.error.message : 'sem business_discovery'}`);
  return j.business_discovery.media ? j.business_discovery.media.data : [];
}

async function main() {
  const a = process.argv.slice(2);
  const i = a.indexOf('--x');
  const x = i >= 0 ? Number(a.splice(i, 2)[1]) : 10;
  if (!(x > 1) || !a.length) { console.error('uso: node scripts/ig-outliers.js [--x 10] conta ...'); process.exit(2); }
  for (const u of a.map(conta)) {
    try {
      const o = outliers(await buscar(u), x);
      console.log(`@${u} reels=${o.n} mediana=${o.med} fora(>=${x}x)=${o.fora.length}`);
      for (const f of o.fora) console.log(`  ${f.mult}x ${f.views} views ${f.link}`);
    } catch (e) { console.error(`ERRO ${e.message}`); process.exitCode = 1; }
  }
}

if (require.main === module) main().catch((e) => { console.error(`ERRO ${e.message}`); process.exit(2); });
module.exports = { outliers, mediana, conta };
