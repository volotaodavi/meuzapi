'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const V = require('../scripts/ig-variedade');

const BANCO = path.join(__dirname, '..', 'marketing', 'formatos', 'BANCO.md');

function pasta(itens) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'igvar-'));
  fs.mkdirSync(path.join(d, 'publicados'));
  itens.forEach((it, i) => fs.writeFileSync(path.join(d, 'publicados', `p${i}.json`), JSON.stringify(it)));
  return d;
}
const base = { formato: 'tela-real', gancho: 'Abre o painel e olha a coluna da direita', tela: ['Coluna da direita'], legenda: 'Comenta ATENDIMENTO que eu te mando.' };

test('banco tem 15+ formatos com id, gancho-modelo e proibido', () => {
  const b = V.lerBanco(BANCO);
  assert.ok(b.size >= 15, `só ${b.size} formatos`);
  const txt = fs.readFileSync(BANCO, 'utf8');
  assert.ok((txt.match(/Gancho-modelo:/g) || []).length >= 15);
  assert.ok((txt.match(/Proibido:/g) || []).length >= 15);
});

test('roteiro limpo e formato novo passa', () => {
  const erros = V.checar(base, { banco: V.lerBanco(BANCO), historico: [] });
  assert.deepStrictEqual(erros, []);
});

test('recusa formato usado nos últimos 5', () => {
  const hist = [{ formato: 'tela-real', gancho: 'outra coisa bem diferente aqui', quando: '2027-01-01T10:00:00Z' }];
  const erros = V.checar(base, { banco: V.lerBanco(BANCO), historico: hist });
  assert.ok(erros.some((e) => /formato/.test(e)), erros.join());
});

test('formato usado há 6 posts volta a valer', () => {
  const fmts = ['mito-fato', 'tutorial-1-recurso', 'bastidor', 'ranking-gymates', 'pergunta-de-aluno', 'tela-real'];
  const hist = fmts.map((f, i) => ({ formato: f, gancho: `gancho distinto numero ${'abcdef'[i]} sobre ${f}`, quando: `2027-01-0${6 - i}T10:00:00Z` }));
  assert.deepStrictEqual(V.checar(base, { banco: V.lerBanco(BANCO), historico: hist }), []);
});

test('recusa formato fora do banco', () => {
  const erros = V.checar({ ...base, formato: 'inventado' }, { banco: V.lerBanco(BANCO), historico: [] });
  assert.ok(erros.some((e) => /banco/.test(e)));
});

test('recusa mesmo gancho-base com palavras trocadas de ordem e acento', () => {
  const hist = [{ formato: 'bastidor', gancho: 'Olha a coluna da direita: abre o painel!', quando: '2027-01-01T10:00:00Z' }];
  const erros = V.checar(base, { banco: V.lerBanco(BANCO), historico: hist });
  assert.ok(erros.some((e) => /gancho/.test(e)), erros.join());
});

test('recusa historinha proibida', () => {
  const casos = [
    'Aluno ficou no vácuo e foi embora',
    'O dono cansado às 23h respondendo',
    'Dono exausto, onze da noite, celular na mão',
    'A mensagem ficou sem resposta até segunda',
    'Mandou mensagem e ninguém respondeu',
  ];
  for (const c of casos) {
    const erros = V.checar({ ...base, roteiro: c }, { banco: V.lerBanco(BANCO), historico: [] });
    assert.ok(erros.some((e) => /historinha/.test(e)), c);
  }
});

test('regras fixas: IA, Gemini, preço, %, promessa, travessão, emoji na tela, CTA', () => {
  const b = V.lerBanco(BANCO);
  const r = (extra) => V.checar({ ...base, ...extra }, { banco: b, historico: [] });
  assert.ok(r({ legenda: 'Feito com IA. ATENDIMENTO' }).some((e) => /IA/.test(e)));
  assert.ok(r({ roteiro: 'usa o Gemini' }).some((e) => /IA/.test(e)));
  assert.ok(r({ legenda: 'Só R$ 99 ATENDIMENTO' }).some((e) => /preço/.test(e)));
  assert.ok(r({ roteiro: 'sobe 30% a matrícula' }).some((e) => /%/.test(e)));
  assert.ok(r({ roteiro: 'garantimos mais alunos' }).some((e) => /promessa/.test(e)));
  assert.ok(r({ roteiro: 'painel — aberto' }).some((e) => /travessão/.test(e)));
  assert.ok(r({ tela: ['Olha 🔥'] }).some((e) => /emoji/.test(e)));
  assert.ok(r({ legenda: 'Comenta QUERO' }).some((e) => /CTA/.test(e)));
  // "ia" dentro de palavra não conta
  assert.deepStrictEqual(r({ roteiro: 'academia todo dia, média da semana' }), []);
});

test('recusa mostrar como funciona por dentro', () => {
  const erros = V.checar({ ...base, roteiro: 'mostra o prompt e o webhook do sistema' }, { banco: V.lerBanco(BANCO), historico: [] });
  assert.ok(erros.some((e) => /por dentro/.test(e)));
});

test('historico lê publicados e fila, mais novo primeiro, no máximo 10', () => {
  const itens = Array.from({ length: 12 }, (_, i) => ({ formato: 'f' + i, gancho: 'g' + i, publicado_em: new Date(Date.UTC(2027, 0, 1 + i)).toISOString() }));
  const d = pasta(itens);
  fs.writeFileSync(path.join(d, 'nova.json'), JSON.stringify({ formato: 'fila', gancho: 'gf', horario_sugerido: '2027-02-01T10:00:00Z' }));
  const h = V.historico(d);
  assert.strictEqual(h.length, 10);
  assert.strictEqual(h[0].formato, 'fila');
  assert.strictEqual(h[1].formato, 'f11');
});

test('CLI sai 1 ao recusar e 0 ao aprovar', () => {
  const { spawnSync } = require('child_process');
  const d = pasta([{ formato: 'tela-real', gancho: 'x y z', publicado_em: '2027-01-01T10:00:00Z' }]);
  const fora = fs.mkdtempSync(path.join(os.tmpdir(), 'igrot-')); // roteiro fora da fila (na fila vira histórico)
  const ok = path.join(fora, 'ok.json');
  const ruim = path.join(fora, 'ruim.json');
  fs.writeFileSync(ok, JSON.stringify({ ...base, formato: 'bastidor' }));
  fs.writeFileSync(ruim, JSON.stringify(base));
  const cli = path.join(__dirname, '..', 'scripts', 'ig-variedade.js');
  assert.strictEqual(spawnSync('node', [cli, ok, '--fila', d]).status, 0);
  const r = spawnSync('node', [cli, ruim, '--fila', d], { encoding: 'utf8' });
  assert.strictEqual(r.status, 1);
  assert.match(r.stdout + r.stderr, /RECUSADO/);
});
