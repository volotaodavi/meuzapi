#!/usr/bin/env node
// Publica o Reel "Confira 3 coisas antes de janeiro" (CEO APROVADO 8,6 para prévia, 29/12) via scripts/ig-publicar-reel.js.
// ig-publicar-reel.js sobe os bytes (upload resumable) → não usa video_url. Trava: o mp4 local tem de ser o blob aprovado.
// Voz Celina (ElevenLabs) aplicada 29/12; Davi aprovou para publicar às 19h.
// Uso: NODE_USE_ENV_PROXY=1 node scripts/pub-confira.mjs --validar | --publicar
// Publicar = só com ok do Davi (dado 29/12 para 19h Brasília).
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MP4 = path.join(raiz, 'marketing/reel/auto/2026-12-29-confira-janeiro.mp4');
const LEG = path.join(raiz, 'marketing/reel/auto/confira-janeiro/legenda.txt');
const BLOB = '30445b5f760bf1d08242eb3c6926d977f8749505'; // MP4 com voz Celina, ok do Davi 29/12 ("Chama bom")

const modo = process.argv[2];
if (process.argv.length !== 3 || !['--validar', '--publicar'].includes(modo)) {
  console.error('uso: pub-confira.mjs --validar | --publicar');
  process.exit(1);
}
const hash = execFileSync('git', ['hash-object', MP4], { cwd: raiz }).toString().trim();
if (hash !== BLOB) {
  console.error('ERRO mp4 diferente do aprovado (29/12): não publicar');
  process.exit(1);
}
const { main } = createRequire(import.meta.url)(path.join(raiz, 'scripts/ig-publicar-reel.js'));
main(modo === '--validar' ? [MP4, LEG, '--validar'] : [MP4, LEG])
  .catch((e) => { console.error('ERRO', e.message); process.exit(1); });
