const test = require('node:test');
const assert = require('node:assert/strict');

test('modelo aposentado: descobre outro disponível e tenta de novo sozinho', async () => {
  delete process.env.GEMINI_MODEL;
  const ia = require('../src/ia');
  const chamadas = [];
  const original = global.fetch;
  global.fetch = async (url) => {
    chamadas.push(String(url));
    if (String(url).includes('gemini-flash-latest:generateContent')) return new Response(JSON.stringify({ error: { message: 'This model is no longer available to new users.' } }), { status: 404 });
    if (String(url).endsWith('/models?pageSize=200')) {
      return new Response(JSON.stringify({ models: [
        { name: 'models/gemini-3.6-flash', supportedGenerationMethods: ['generateContent'] },
        { name: 'models/gemini-3.7-flash', supportedGenerationMethods: ['generateContent'] },
        { name: 'models/gemini-3.8-flash-lite', supportedGenerationMethods: ['generateContent'] },
        { name: 'models/gemini-3.8-flash-image', supportedGenerationMethods: ['generateContent'] },
        { name: 'models/text-embedding-9', supportedGenerationMethods: ['embedContent'] },
      ] }), { status: 200 });
    }
    if (String(url).includes('gemini-3.7-flash:generateContent')) return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"resposta":"Oi!","acao":"nenhuma"}' }] } }] }), { status: 200 });
    return new Response('{}', { status: 500 });
  };
  try {
    const r = await ia.chamarGemini({ contents: [] }, 'chave-teste');
    assert.equal(r.candidates[0].content.parts[0].text.includes('Oi!'), true);
    assert.equal(ia.MODELO(), 'gemini-3.7-flash', 'escolhe o Flash mais novo, sem lite/imagem');
  } finally { global.fetch = original; }
});

test('motivo de falha da IA em português simples', () => {
  const L = require('../src/logica');
  assert.equal(L.interpretarGemini({ error: { message: '404 This model models/x is no longer available' } }).motivo, 'IA indisponível (configuração da IA)');
  assert.equal(L.interpretarGemini({ error: { message: '429 Resource exhausted' } }).motivo, 'IA indisponível (limite de uso do dia)');
});
