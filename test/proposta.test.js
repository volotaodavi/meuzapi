const test = require('node:test');
const assert = require('node:assert/strict');
const { proporPreco } = require('../src/proposta');

test('proposta: nunca abaixo de R$ 97 e cresce com o porte', () => {
  assert.equal(proporPreco({ alunos: 0, atendentes: 1, unidades: 1 }).sugerido, 97);
  const peq = proporPreco({ alunos: 80, atendentes: 1, unidades: 1, mensagens_dia: 'ate-20' });
  const gde = proporPreco({ alunos: 450, atendentes: 3, unidades: 2, mensagens_dia: '50-100' });
  assert.equal(peq.sugerido, 97);
  assert.equal(gde.sugerido, 527);
  assert.ok(gde.faixa[0] >= 97 && gde.faixa[0] < gde.sugerido && gde.faixa[1] > gde.sugerido);
  assert.equal(gde.sugerido % 10, 7);
  assert.ok(proporPreco({ alunos: 5000, atendentes: 10, unidades: 5, mensagens_dia: 'mais-100' }).sugerido > 3000, 'sem teto');
});
