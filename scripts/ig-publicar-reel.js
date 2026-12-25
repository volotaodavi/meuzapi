#!/usr/bin/env node
// Publica Reel no @meuzapi por upload resumable oficial (Graph API v23.0) → não depende de URL pública do vídeo (repo privado).
// Fluxo: POST /{ig}/media (REELS, resumable) → bytes para rupload.facebook.com → poll status_code → /media_publish → permalink.
// Token: injetado pelo proxy (graph.facebook.com e rupload.facebook.com). Nunca imprimir token.
// Uso: NODE_USE_ENV_PROXY=1 node scripts/ig-publicar-reel.js <mp4> <legenda.txt> [--validar]
//   --validar: cria container + envia bytes + checa status, depois apaga o container. NÃO publica.
'use strict';
const fs = require('fs');

const G = 'https://graph.facebook.com/v23.0';
const IG = process.env.IG_USER_ID || '17841472666653774';
const MAX = 1024 ** 3; // Reels: até 1 GB
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// erro da Graph sem eco de URL/headers (podem carregar token)
async function json(r, passo) {
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`${passo}: HTTP ${r.status} ${j.error ? `${j.error.code || ''} ${j.error.message || ''}` : JSON.stringify(j).slice(0, 300)}`);
  return j;
}
const post = (p, corpo, passo) => fetch(G + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }).then((r) => json(r, passo));

function entrada(argv) {
  const [mp4, leg] = argv.filter((a) => !a.startsWith('--'));
  // opção errada ("--valida") nunca pode virar publicação real
  const ruim = argv.find((a) => a.startsWith('--') && a !== '--validar');
  if (ruim) throw new Error('opção desconhecida: ' + ruim);
  if (!mp4 || !leg) throw new Error('uso: ig-publicar-reel.js <mp4> <legenda.txt> [--validar]');
  if (!/\.mp4$/i.test(mp4)) throw new Error('vídeo precisa ser .mp4');
  const tam = fs.statSync(mp4).size;
  if (!tam || tam > MAX) throw new Error('mp4 vazio ou acima de 1 GB');
  const legenda = fs.readFileSync(leg, 'utf8').trim();
  if (!legenda || legenda.length > 2200) throw new Error('legenda: 1 a 2200 caracteres');
  return { mp4, tam, legenda };
}

async function main(argv = process.argv.slice(2)) {
  const validar = argv.includes('--validar');
  const { mp4, tam, legenda } = entrada(argv);

  const c = await post(`/${IG}/media`, { media_type: 'REELS', upload_type: 'resumable', caption: legenda, share_to_feed: true }, 'container');
  if (!c.id) throw new Error('container sem id');
  console.log('container ok');
  try {
    if (!/^https:\/\/rupload\.facebook\.com\//.test(c.uri || '')) throw new Error('container sem uri rupload');
    // Authorization: OAuth <token> → proxy injeta; sem token local, header não vai daqui
    const up = await fetch(c.uri, { method: 'POST', headers: { offset: '0', file_size: String(tam), 'content-type': 'application/octet-stream' }, body: fs.readFileSync(mp4) });
    const u = await json(up, 'upload');
    if (u.success === false) throw new Error('upload: success=false');
    console.log('upload ok', tam, 'bytes');

    let st;
    for (let i = 0; i < 60; i++) {
      await espera(5000);
      st = await json(await fetch(`${G}/${c.id}?fields=status_code,status`), 'status');
      if (st.status_code === 'FINISHED' || st.status_code === 'ERROR') break;
      if (validar && i >= 2) break; // validação: basta ver que a Meta recebeu
    }
    console.log('status', st.status_code);
    if (st.status_code === 'ERROR') throw new Error('processamento: ' + String(st.status).slice(0, 200));
    if (validar) return;
    if (st.status_code !== 'FINISHED') throw new Error('processamento não terminou em 5 min');

    const p = await post(`/${IG}/media_publish`, { creation_id: c.id }, 'publish');
    if (!p.id) throw new Error('publish sem id: conferir o perfil antes de repetir');
    // já está no ar: falha no permalink não pode sair como ERRO (repetir publicaria 2x)
    const m = await fetch(`${G}/${p.id}?fields=permalink`).then((r) => json(r, 'permalink')).catch(() => ({}));
    console.log('PUBLICADO', m.permalink || `id ${p.id} (permalink indisponível, não repetir)`);
  } finally {
    if (validar) {
      // container não publicado: tenta apagar; se a Graph recusar, expira sozinho em 24 h
      const d = await fetch(`${G}/${c.id}`, { method: 'DELETE' }).then((r) => json(r, 'apagar')).then(() => 'apagado', (e) => 'não apagado (' + e.message + '), expira em 24 h');
      console.log('container', d);
    }
  }
}

module.exports = { entrada, main };
if (require.main === module) main().catch((e) => { console.error('ERRO', e.message); process.exit(1); });
