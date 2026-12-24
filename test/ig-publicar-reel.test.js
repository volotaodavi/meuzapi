const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { entrada } = require('../scripts/ig-publicar-reel');

test('ig-publicar-reel: valida mp4 e legenda antes de tocar na Graph', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-'));
  const mp4 = path.join(d, 'v.mp4'), leg = path.join(d, 'l.txt'), vazio = path.join(d, 'z.mp4');
  fs.writeFileSync(mp4, 'x'); fs.writeFileSync(leg, ' oi \n'); fs.writeFileSync(vazio, '');
  assert.deepEqual(entrada([mp4, leg, '--validar']), { mp4, tam: 1, legenda: 'oi' });
  assert.throws(() => entrada([mp4]), /uso/);
  assert.throws(() => entrada([leg, leg]), /mp4/);
  assert.throws(() => entrada([vazio, leg]), /vazio/);
  fs.writeFileSync(leg, 'a'.repeat(2201));
  assert.throws(() => entrada([mp4, leg]), /2200/);
});
