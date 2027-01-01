const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { auditar } = require('../scripts/regras-auditoria');
const { montar, html, ideias } = require('../scripts/painel-conteudo');

test('regras-auditoria: acha duplicada, status velho e nunca x sempre', () => {
  const r = auditar([
    { nome: 'a.md', texto: '- Nunca publicar Reels sem aprovação explícita do dono da conta\n- ponytail (instalando) ferramenta enxuta para código resposta\n' },
    { nome: 'b.md', texto: '- Nunca publicar Reels sem aprovação explícita do dono da conta.\n- Sempre publicar Reels sem aprovação explícita dono conta amanhã\n' },
  ]);
  assert.deepEqual(r.duplicadas.map((d) => `${d.a}=${d.b}`), ['a.md:1=b.md:1']);
  assert.equal(r.pendentes.length, 1);
  assert.match(r.pendentes[0].onde, /^a\.md:2$/);
  assert.ok(r.contradicoes.some((c) => c.b === 'b.md:2'));
});

test('regras-auditoria: "Todo dia" não conta como pendente', () => {
  const r = auditar([{ nome: 'c.md', texto: '- Todo dia às 21h lê relatórios rotina julga entregas propostas\n' }]);
  assert.equal(r.pendentes.length, 0);
});

test('painel-conteudo: lê ideias, roteiros, posts e escapa HTML', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'conteudo-'));
  const mk = (f, t) => { fs.mkdirSync(path.dirname(path.join(raiz, f)), { recursive: true }); fs.writeFileSync(path.join(raiz, f), t); };
  mk('marketing/diretor/REPERTORIO.md', '## P1. Gestão (base)\n| # | F | G | P | W |\n|---|---|---|---|---|\n| 1.1 | Reels | <b>Janeiro</b> lota | TELA | X |\n');
  mk('marketing/posts/2026-12-01-a/PLANO.md', '# Plano A\n');
  mk('marketing/posts/2026-12-01-a/r.mp4', '');
  mk('marketing/posts/2026-12-01-a/legenda.txt', 'x');
  mk('marketing/posts/2026-12-02-b/slide-1.png', '');
  mk('marketing/reel/proposta.md', '# Proposta\n');
  mk('marketing/reel/LEIA-ME.md', '# nao\n');
  const d = montar(raiz);
  assert.equal(d.ideias.length, 1);
  assert.equal(d.ideias[0].pilar, 'P1. Gestão');
  assert.deepEqual(d.roteiros.map((r) => r.titulo), ['Plano A', 'Proposta']);
  assert.deepEqual(d.posts.map((p) => p.estado), ['falta legenda', 'arquivo pronto']);
  const h = html(d, 'agora');
  assert.ok(h.includes('&lt;b&gt;Janeiro&lt;/b&gt;'));
  assert.ok(!h.includes('<b>Janeiro'));
});

test('painel-conteudo: ignora linha fora de pilar', () => {
  assert.equal(ideias('| 1.1 | Reels | x | y |\n').length, 0);
});
