const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { entrada, main } = require('../scripts/ig-publicar-reel');

test('ig-publicar-reel: valida mp4 e legenda antes de tocar na Graph', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-'));
  const mp4 = path.join(d, 'v.mp4'), leg = path.join(d, 'l.txt'), vazio = path.join(d, 'z.mp4');
  fs.writeFileSync(mp4, 'x'); fs.writeFileSync(leg, ' oi \n'); fs.writeFileSync(vazio, '');
  assert.deepEqual(entrada([mp4, leg, '--validar']), { mp4, tam: 1, legenda: 'oi' });
  assert.throws(() => entrada([mp4]), /uso/);
  assert.throws(() => entrada([leg, leg]), /mp4/);
  assert.throws(() => entrada([mp4, leg, '--valida']), /opção desconhecida/);
  assert.throws(() => entrada([vazio, leg]), /vazio/);
  fs.writeFileSync(leg, 'a'.repeat(2201));
  assert.throws(() => entrada([mp4, leg]), /2200/);
});

test('ig-publicar-reel: permalink falhou depois de publicar → sai como PUBLICADO, publica 1 vez', async (t) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-'));
  const mp4 = path.join(d, 'v.mp4'), leg = path.join(d, 'l.txt');
  fs.writeFileSync(mp4, 'x'); fs.writeFileSync(leg, 'oi');
  let publicou = 0; const saida = [];
  t.mock.method(global, 'setTimeout', (f) => { setImmediate(f); });
  t.mock.method(console, 'log', (...a) => saida.push(a.join(' ')));
  t.mock.method(global, 'fetch', async (url) => {
    const u = String(url);
    if (u.endsWith('/media')) return Response.json({ id: 'c1', uri: 'https://rupload.facebook.com/x' });
    if (u.startsWith('https://rupload.')) return Response.json({ success: true });
    if (u.includes('status_code')) return Response.json({ status_code: 'FINISHED' });
    if (u.endsWith('/media_publish')) { publicou++; return Response.json({ id: 'm1' }); }
    if (u.includes('permalink')) return Response.json({ error: { code: 2, message: 'fora' } }, { status: 500 });
    throw new Error('rota inesperada: ' + u);
  });
  await main([mp4, leg]);
  assert.equal(publicou, 1);
  assert.match(saida.at(-1), /^PUBLICADO id m1/);
});
