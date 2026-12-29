#!/usr/bin/env node
// Publica o Reel "Confira 3 coisas antes de janeiro" (CEO APROVADO 8,6 para prévia, 29/12) via scripts/ig-publicar-reel.js.
// ig-publicar-reel.js sobe os bytes (upload resumable) → não usa video_url. Trava: o mp4 local tem de ser o blob aprovado.
// Voz provisória (gTTS); trocar por Celina → novo MP4 → novo BLOB → volta ao CEO.
// Uso: NODE_USE_ENV_PROXY=1 node scripts/pub-confira.mjs --validar | --publicar
// Publicar = só o Davi (REGRAS.md, faixa SÓ COM O DAVI). Sem agendamento.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MP4 = path.join(raiz, 'marketing/reel/auto/2026-12-29-confira-janeiro.mp4');
const LEG = path.join(raiz, 'marketing/reel/auto/confira-janeiro/legenda.txt');
const BLOB = '7ca96180f715448938177293a0786f12be7e6f5c'; // git hash-object do MP4 aprovado pelo CEO 29/12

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
