// Founder skill (Jakeschincariol/founder-skill, MIT) instalada em .claude/skills/founder-*.
// Garante: licença junto, entrada MeuZapi válida e panel.py distribui 20 cartas (--quick) sem rede.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const RAIZ = path.join(__dirname, '..');
const SKILLS = path.join(RAIZ, '.claude', 'skills');
const ENTRADA = path.join(RAIZ, 'docs', 'equipe', 'founder');
const NOMES = ['board', 'brand', 'cfo', 'competitors', 'consumer', 'launch',
  'marketing', 'offer', 'ops', 'plan', 'pricing'];
const temPython = spawnSync('python3', ['--version']).status === 0;

test('founder: 11 skills e licença MIT presentes', () => {
  for (const n of NOMES) {
    assert.ok(fs.existsSync(path.join(SKILLS, 'founder-' + n, 'SKILL.md')), n);
  }
  const lic = fs.readFileSync(path.join(SKILLS, 'founder-LICENSE-MIT.txt'), 'utf8');
  assert.match(lic, /^MIT License/);
});

test('founder: customer.json MeuZapi soma 1 e sem dado pessoal', () => {
  const c = JSON.parse(fs.readFileSync(path.join(ENTRADA, 'customer.json'), 'utf8'));
  const soma = (l) => l.reduce((a, x) => a + x.share, 0);
  assert.ok(Math.abs(soma(c.segments) - 1) < 1e-9);
  assert.ok(Math.abs(soma(c.behaviours) - 1) < 1e-9);
  assert.ok(c.objections.length >= 4 && c.objections.length <= 8);
  const txt = JSON.stringify(c) + fs.readFileSync(path.join(ENTRADA, 'pitch.md'), 'utf8');
  assert.doesNotMatch(txt, /@[a-z0-9_.]+|\b\d{8,}\b|[\w.-]+@[\w-]+\.\w+/i);
  assert.doesNotMatch(txt, /[—–]/); // voz da marca: sem travessão
});

test('founder: panel.py init --n 20 distribui cartas offline', { skip: !temPython }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'founder-'));
  try {
    const r = spawnSync('python3', ['-I', path.join(SKILLS, 'founder-consumer', 'panel.py'),
      '--dir', dir, 'init', '--customer', path.join(ENTRADA, 'customer.json'),
      '--pitch', path.join(ENTRADA, 'pitch.md'), '--n', '20', '--seed', '7'],
    { encoding: 'utf8', cwd: dir, env: { PATH: process.env.PATH } });
    assert.strictEqual(r.status, 0, r.stderr);
    const cartas = JSON.parse(fs.readFileSync(path.join(dir, 'personas.json'), 'utf8'));
    const lista = Array.isArray(cartas) ? cartas : cartas.personas;
    assert.strictEqual(lista.length, 20);
    // PT-BR e R$: renda mensal dentro da faixa IBGE do segmento, briefing sem dólar
    const c = JSON.parse(fs.readFileSync(path.join(ENTRADA, 'customer.json'), 'utf8'));
    for (const p of lista) {
      const seg = c.segments.find((s) => s.name === p.segment);
      assert.ok(p.income >= seg.income[0] - 50 && p.income <= seg.income[1] + 50, p.id);
    }
    const pr = spawnSync('python3', ['-I', path.join(SKILLS, 'founder-consumer', 'panel.py'),
      '--dir', dir, 'prompts'], { encoding: 'utf8', cwd: dir, env: { PATH: process.env.PATH } });
    assert.strictEqual(pr.status, 0, pr.stderr);
    assert.match(pr.stdout, /20 briefings em 2 ondas/);
    const brief = fs.readFileSync(path.join(dir, 'briefs', 'P001.md'), 'utf8');
    assert.match(brief, /Você ganha cerca de R\$ \d{1,2}\.\d{3} por mês/);
    assert.match(brief, /Não seja agradável/);
    assert.doesNotMatch(brief.replace(/R\$/g, ''), /\$/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('founder: testes do repo original (adaptados PT-BR e R$) passam', { skip: !temPython }, () => {
  const r = spawnSync('python3', ['-I', '-m', 'unittest', 'discover', '-s', path.join(__dirname, 'founder-py'),
    '-t', path.join(__dirname, 'founder-py')], { encoding: 'utf8', env: { PATH: process.env.PATH, PYTHONDONTWRITEBYTECODE: '1' } });
  assert.strictEqual(r.status, 0, r.stderr);
  assert.match(r.stderr, /OK/);
});
