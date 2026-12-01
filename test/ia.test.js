const test = require('node:test');
const assert = require('node:assert/strict');

test('fila de modelos: Lite primeiro; 503/404 passa na hora para o próximo e lembra o que funcionou', async () => {
  process.env.GEMINI_MODEL = 'gemini-2.5-flash'; // aposentado: deve ser ignorado
  const ia = require('../src/ia');
  assert.equal(ia.MODELO(), 'gemini-flash-lite-latest');
  const chamadas = [];
  const original = global.fetch;
  global.fetch = async (url) => {
    const u = String(url); chamadas.push(u);
    if (u.includes('gemini-flash-lite-latest:')) return new Response(JSON.stringify({ error: { message: 'high demand' } }), { status: 503 });
    if (u.includes('gemini-3.1-flash-lite:')) return new Response(JSON.stringify({ error: { message: 'no longer available' } }), { status: 404 });
    if (u.includes('gemini-flash-latest:')) return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"resposta":"Oi!","acao":"nenhuma"}' }] } }] }), { status: 200 });
    return new Response('{}', { status: 500 });
  };
  try {
    const r = await ia.chamarGemini({ contents: [] }, 'chave-teste');
    assert.ok(r.candidates[0].content.parts[0].text.includes('Oi!'));
    assert.ok(!chamadas.some((u) => u.includes('gemini-2.5')), 'nunca chama modelo aposentado');
    assert.equal(chamadas.length, 3);
    assert.equal(ia.MODELO(), 'gemini-flash-latest', 'próxima conversa já começa pelo que respondeu');
  } finally { global.fetch = original; delete process.env.GEMINI_MODEL; }
});

test('tudo fora do ar: devolve erro (vira transbordo) sem travar', async () => {
  const ia = require('../src/ia');
  const original = global.fetch;
  global.fetch = async () => new Response(JSON.stringify({ error: { message: 'high demand', models: [] } }), { status: 503 });
  try {
    const r = await ia.chamarGemini({ contents: [] }, 'chave-teste');
    assert.ok(r.error && /503/.test(r.error.message));
  } finally { global.fetch = original; }
});

test('motivo de falha da IA em português simples', () => {
  const L = require('../src/logica');
  assert.equal(L.interpretarGemini({ error: { message: '404 This model models/x is no longer available' } }).motivo, 'IA indisponível (configuração da IA)');
  assert.equal(L.interpretarGemini({ error: { message: '429 Resource exhausted' } }).motivo, 'IA indisponível (limite de uso do dia)');
});
