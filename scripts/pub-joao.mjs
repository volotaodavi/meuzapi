#!/usr/bin/env node
// Publica o Reel João Academia 2 aprovado (CEO R6 25/12, commit 67930c1) via scripts/ig-publicar-reel.js.
// ig-publicar-reel.js sobe os bytes (upload resumable) → não usa video_url. Trava: o mp4 local tem de ser o blob do 67930c1.
// Uso: NODE_USE_ENV_PROXY=1 node scripts/pub-joao.mjs --validar | --publicar
// Publicar = só o Davi (REGRAS.md, faixa SÓ COM O DAVI).
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MP4 = path.join(raiz, 'marketing/reel/auto/2026-12-23-joao-academia.mp4');
const LEG = path.join(raiz, 'marketing/reel/auto/joao-academia/legenda.txt');
const BLOB = 'e2c77a102b388e00bb55b0b8733b55288ddf12f4'; // git rev-parse 67930c1:marketing/reel/auto/2026-12-23-joao-academia.mp4

const modo = process.argv[2];
if (process.argv.length !== 3 || !['--validar', '--publicar'].includes(modo)) {
  console.error('uso: pub-joao.mjs --validar | --publicar');
  process.exit(1);
}
const hash = execFileSync('git', ['hash-object', MP4], { cwd: raiz }).toString().trim();
if (hash !== BLOB) {
  console.error('ERRO mp4 diferente do aprovado (67930c1): não publicar');
  process.exit(1);
}
const { main } = createRequire(import.meta.url)(path.join(raiz, 'scripts/ig-publicar-reel.js'));
main(modo === '--validar' ? [MP4, LEG, '--validar'] : [MP4, LEG])
  .catch((e) => { console.error('ERRO', e.message); process.exit(1); });
