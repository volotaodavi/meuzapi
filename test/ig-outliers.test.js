'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { outliers, mediana, conta } = require('../scripts/ig-outliers');

const r = (v, p = 'x') => ({ media_product_type: 'REELS', view_count: v, permalink: p });

test('ig-outliers: marca só Reel com >= 10x a mediana da conta', () => {
  const o = outliers([r(100), r(120), r(80), r(1500, 'A'), r(999), { media_product_type: 'FEED', like_count: 9 }], 10);
  assert.strictEqual(o.n, 5);
  assert.strictEqual(o.med, 120);
  assert.deepStrictEqual(o.fora, [{ link: 'A', views: 1500, mult: 12.5 }]);
});

test('ig-outliers: mediana par e conta sem view → nada', () => {
  assert.strictEqual(mediana([4, 1, 3, 2]), 2.5);
  assert.deepStrictEqual(outliers([r(0), r(0), r(5)], 10).fora, []);
  assert.deepStrictEqual(outliers([], 10).fora, []);
});

test('ig-outliers: conta com caractere de query é recusada', () => {
  assert.strictEqual(conta('@meu.zapi_1'), 'meu.zapi_1');
  assert.throws(() => conta('a){id}'));
  assert.throws(() => conta('a b'));
});
