'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { candidatas, consulta } = require('../scripts/prospectar-osm');

test('prospectar-osm: tira duplicata da LISTA, marca sem site, não vaza telefone', () => {
  const lista = '| data | academia | cidade | @ comercial |\n| 2026-12-24 | CrossFit Campinas | Campinas SP | crossfitcampinas |';
  const els = [
    { type: 'node', id: 1, tags: { name: 'CrossFit Campinas' } },
    { type: 'node', id: 2, tags: { name: 'Academia Força', phone: '+55 19 99999-0000', website: 'https://forca.com.br' } },
    { type: 'way', id: 3, tags: { name: 'Box Ação', website: 'https://instagram.com/boxacao/' } },
    { type: 'way', id: 4, tags: { name: 'box acao' } },
    { type: 'node', id: 5, tags: {} },
  ];
  const c = candidatas(els, lista);
  assert.deepStrictEqual(c.map((x) => x.nome), ['Box Ação', 'Academia Força']);
  assert.strictEqual(c[0].site, 'sem site');
  assert.strictEqual(c[0].ig, 'boxacao');
  assert.ok(!JSON.stringify(c).includes('99999'));
});

test('prospectar-osm: cidade com aspas ou colchete é recusada', () => {
  assert.throws(() => consulta('X"];out;'));
  assert.match(consulta('São Paulo'), /"São Paulo"/);
});
