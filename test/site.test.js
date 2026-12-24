const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ler = (p) => fs.readFileSync(path.join(__dirname, '..', 'public', `${p}.html`), 'utf8');

test('site público: diz "assistente", nunca "IA" nem "Gemini"', () => {
  for (const p of ['index', 'entrar', 'convite', 'academia', 'solicitar']) assert.doesNotMatch(ler(p), /\bIA\b|Gemini/, p);
});

test('home: conversa de exemplo não mostra preço', () => {
  assert.doesNotMatch(ler('index'), /R\$\s*\d+,\d{2}/);
});
