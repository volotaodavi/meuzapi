// Testes das regras de negócio: node teste.js
process.env.TZ = 'America/Sao_Paulo';
process.env.HORA_INICIO = '6'; process.env.HORA_FIM = '21'; process.env.DURACAO_MIN = '60';
process.env.DIAS_SEMANA = '1,2,3,4,5,6';
const assert = require('assert');
const L = require('./logica');

// Terça 01/12/2026 às 10:20
const agora = new Date(2026, 11, 1, 10, 20);

// Horários: começa 1h depois de agora, pula ocupados e domingo
const ocup = [{ inicio: new Date(2026, 11, 1, 13, 0), fim: new Date(2026, 11, 1, 14, 0) }];
const livres = L.horariosLivres(ocup, agora, 7, 200);
assert.strictEqual(livres[0], '2026-12-01 12:00');
assert.ok(!livres.includes('2026-12-01 13:00'), 'horário ocupado não pode aparecer');
assert.ok(!livres.some((h) => h.startsWith('2026-12-06')), 'domingo não abre');
assert.ok(livres.includes('2026-12-05 20:00') && !livres.includes('2026-12-05 21:00'), 'último horário termina às 21h');

// Pedido ao Gemini: alterna papéis e começa com o cliente
const hist = [
  { direcao: 'saida', texto: 'oi antigo' },
  { direcao: 'entrada', texto: 'Oi' },
  { direcao: 'entrada', texto: 'quanto custa?' },
  { direcao: 'saida', texto: 'Mensal R$ 99,90' },
  { direcao: 'entrada', texto: 'quero agendar' },
];
const body = L.montarPedidoGemini('PROMPT', { nome: 'Ana' }, hist, livres.slice(0, 3), agora);
assert.deepStrictEqual(body.contents.map((c) => c.role), ['user', 'model', 'user']);
assert.strictEqual(body.contents[0].parts[0].text, 'Oi\nquanto custa?');
assert.ok(body.systemInstruction.parts[0].text.includes('2026-12-01 12:00 (terça 01/12 12:00)'));

// Interpretar respostas do Gemini
const resp = (t) => ({ candidates: [{ content: { parts: [{ text: t }] } }] });
const ok = L.interpretarGemini(resp('{"resposta":"Marcado!","acao":"agendar","nome":"Ana","agendamento":{"tipo":"avaliacao_fisica","inicio":"2026-12-02 07:00"}}'));
assert.strictEqual(ok.acao, 'agendar');
assert.strictEqual(L.fmt(L.parseLocal(ok.agendamento.inicio)), '2026-12-02 07:00');
assert.strictEqual(L.interpretarGemini(resp('```json\n{"resposta":"Oi","acao":"xyz"}\n```')).acao, 'nenhuma');
assert.strictEqual(L.interpretarGemini(resp('texto solto')).resposta, 'texto solto');
assert.strictEqual(L.interpretarGemini({ error: { code: 429 } }).acao, 'transbordo', 'erro da IA vai pro humano');

// Funil
assert.strictEqual(L.definirEtapa('novo', 'nenhuma', false), 'em_atendimento');
assert.strictEqual(L.definirEtapa('em_atendimento', 'agendar', true), 'agendado');
assert.strictEqual(L.definirEtapa('em_atendimento', 'agendar', false), 'em_atendimento');
assert.strictEqual(L.definirEtapa('agendado', 'transbordo', false), 'humano');
assert.strictEqual(L.definirEtapa('ganho', 'transbordo', false), 'ganho');

console.log('✔ todos os testes passaram');
