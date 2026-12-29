#!/usr/bin/env node
// Publica o Reel "Confira 3 coisas antes de janeiro" por video_url (raw do GitHub num commit fixo).
// Motivo: upload resumable (ig-publicar-reel.js) recusado pela Meta em 29/12 (rupload NotAuthorized).
// Uso: NODE_USE_ENV_PROXY=1 node scripts/pub-confira-url.mjs --validar | --publicar
// Token: injetado pelo proxy em graph.facebook.com. Nunca imprimir token. Publicar só com ok do Davi.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REL = 'marketing/reel/auto/2026-12-29-confira-janeiro.mp4';
const COMMIT = '0ce98e0db943fe7f162191dfac17e4846094d6df'; // commit com o MP4 voz Celina aprovado pelo Davi
const BLOB = '30445b5f760bf1d08242eb3c6926d977f8749505';
const IG = '17841472666653774';
const API = 'https://graph.facebook.com/v23.0';

const modo = process.argv[2];
if (process.argv.length !== 3 || !['--validar', '--publicar'].includes(modo)) {
  console.error('uso: pub-confira-url.mjs --validar | --publicar');
  process.exit(1);
}
const noCommit = execFileSync('git', ['rev-parse', `${COMMIT}:${REL}`], { cwd: raiz }).toString().trim();
if (noCommit !== BLOB) { console.error('ERRO mp4 do commit diferente do aprovado: não publicar'); process.exit(1); }

async function chama(metodo, url, corpo) {
  const r = await fetch(url, { method: metodo, headers: corpo ? { 'content-type': 'application/json' } : {}, body: corpo && JSON.stringify(corpo) });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(`HTTP ${r.status} ${j.error?.message || ''}`);
  return j;
}

const video_url = `https://raw.githubusercontent.com/volotaodavi/meuzapi/${COMMIT}/${REL}`;
const caption = readFileSync(path.join(raiz, 'marketing/reel/auto/confira-janeiro/legenda.txt'), 'utf8').trim();
const c = await chama('POST', `${API}/${IG}/media`, { media_type: 'REELS', video_url, caption, share_to_feed: true });
console.log('container ok');
let st = '';
for (let i = 0; i < 40 && st !== 'FINISHED'; i++) {
  await new Promise((r) => setTimeout(r, 6000));
  st = (await chama('GET', `${API}/${c.id}?fields=status_code`)).status_code;
  if (st === 'ERROR' || st === 'EXPIRED') { console.error('ERRO status', st); process.exit(1); }
}
if (st !== 'FINISHED') { console.error('ERRO processamento não terminou'); process.exit(1); }
console.log('processado');
if (modo === '--validar') { console.log('validado, não publicado (container expira em 24 h)'); process.exit(0); }
const p = await chama('POST', `${API}/${IG}/media_publish`, { creation_id: c.id });
const { permalink } = await chama('GET', `${API}/${p.id}?fields=permalink`).catch(() => ({}));
console.log('publicado', permalink || p.id);
