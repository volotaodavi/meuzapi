const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { montar, gravar, publicar } = require('../scripts/status-agente');

test('status-agente: 2 clones publicam sem conflito e index.json tem os dois', () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'st-git-'));
  const git = (cwd, ...a) => execFileSync('git', a, { cwd, stdio: 'pipe' }).toString();
  const branch = 'claude/ecstatic-ritchie-01wgh6';
  const clonar = (nome) => {
    git(base, 'clone', '-q', 'origem.git', nome);
    const d = path.join(base, nome);
    for (const [k, v] of [['user.name', 't'], ['user.email', 't@t.test'], ['commit.gpgsign', 'false']]) git(d, 'config', k, v);
    return d;
  };
  git(base, 'init', '-q', '--bare', '-b', branch, 'origem.git');
  const a = clonar('a');
  git(a, 'checkout', '-q', '-b', branch);
  git(a, 'commit', '-q', '--allow-empty', '-m', 'ini');
  git(a, 'push', '-q', 'origin', branch);
  const b = clonar('b');
  const st = (agente, ts) => ({ agente, estado: 'feito', tarefa: 't', rotina: 'R3', ts, commit: null });
  for (const [raiz, s] of [[a, st('coord-ti', '2026-01-01T00:00:01.000Z')], [b, st('coord-vendas', '2026-01-01T00:00:02.000Z')]])
    publicar(s, gravar(s, raiz), raiz);
  const idx = JSON.parse(git(path.join(base, 'origem.git'), 'show', `${branch}:docs/equipe/status/index.json`));
  assert.deepEqual(Object.keys(idx.agentes), ['coord-ti', 'coord-vendas']);
  assert.equal(idx.atualizado, '2026-01-01T00:00:02.000Z');
});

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
