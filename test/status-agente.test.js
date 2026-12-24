const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { montar, gravar } = require('../scripts/status-agente');

test('status-agente valida entrada na borda', () => {
  assert.throws(() => montar(['nao-existe', 'feito', 'x', 'R3']), /agente/);
  assert.throws(() => montar(['../../etc/passwd', 'feito', 'x', 'R3']), /agente/);
  assert.throws(() => montar(['coord-ti', 'dormindo', 'x', 'R3']), /estado/);
  assert.throws(() => montar(['coord-ti', 'feito', 'a'.repeat(81), 'R3']), /80/);
  assert.throws(() => montar(['coord-ti', 'feito', 'liga 11 98765-4321', 'R3']), /pessoal/);
  assert.throws(() => montar(['coord-ti', 'feito', 'mail joao@x.com', 'R3']), /pessoal/);
  assert.throws(() => montar(['coord-ti', 'feito', 'ok', 'R3;rm']), /rotina/);
  const st = montar(['coord-ti', 'trabalhando', 'checa site e npm test', 'R3']);
  assert.equal(st.estado, 'trabalhando');
  assert.ok(!Number.isNaN(Date.parse(st.ts)) && st.ts.endsWith('Z'));
});

test('status-agente grava arquivo do agente e index.json', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'st-'));
  const st = { agente: 'coord-ti', estado: 'feito', tarefa: 't', rotina: 'R3', ts: new Date().toISOString(), commit: null };
  const [arq, idx] = gravar(st, raiz);
  assert.deepEqual(JSON.parse(fs.readFileSync(arq, 'utf8')), st);
  assert.deepEqual(JSON.parse(fs.readFileSync(idx, 'utf8')).agentes['coord-ti'], st);
});

test('vercel.json libera GitHub no CSP só em /equipe', () => {
  const v = require('../vercel.json');
  const csp = r => r.headers.find(h => h.key === 'Content-Security-Policy')?.value || '';
  const eq = v.headers.find(r => r.source === '/equipe(/.*)?');
  assert.match(csp(eq), /connect-src 'self' https:\/\/raw\.githubusercontent\.com https:\/\/api\.github\.com/);
  assert.doesNotMatch(csp(v.headers.find(r => r.source === '/(.*)')), /github/);
});
