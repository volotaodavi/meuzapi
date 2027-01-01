// Nota fiscal da mensalidade contra um Postgres real e um emissor de NFS-e falso.
// Rodar: TEST_DATABASE_URL=postgresql://... npm test   (pula se a variável não existir)
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const URL_BANCO = process.env.TEST_DATABASE_URL;

test('nota fiscal: desligado salva cobrança; ligado emite sem duplicar', { skip: !URL_BANCO && 'defina TEST_DATABASE_URL' }, async (t) => {
  // Emissor falso: guarda os pedidos e responde como o emissor real (mesmo id = mesma nota)
  const pedidos = [];
  const emitidas = new Map();
  const fakeNfse = http.createServer((req, res) => {
    let corpo = '';
    req.on('data', (c) => (corpo += c));
    req.on('end', () => {
      res.setHeader('Content-Type', 'application/json');
      if (req.headers.authorization !== 'Bearer nfse-teste') return res.writeHead(401).end('{"error":"unauthorized"}');
      const j = JSON.parse(corpo);
      pedidos.push(j);
      if (j.taker.name === 'RECUSAR') return res.writeHead(422).end(JSON.stringify({ id: j.id, status: 'rejected', errors: [{ code: 'E0001', message: 'Recusada no teste' }] }));
      if (!emitidas.has(j.id)) emitidas.set(j.id, { id: j.id, status: 'issued', nfseNumber: String(emitidas.size + 1), accessKey: '9'.repeat(50), links: { pdf: `https://nfse.test/${j.id}.pdf` } });
      res.end(JSON.stringify(emitidas.get(j.id)));
    });
  });
  await new Promise((ok) => fakeNfse.listen(0, ok));

  Object.assign(process.env, {
    DATABASE_URL: URL_BANCO, SESSION_SECRET: 'x'.repeat(40), ADMIN_EMAIL: 'admin@meuzapi.test', ADMIN_SENHA: 'senha-admin-123',
    EVOLUTION_URL: 'http://127.0.0.1:9', EVOLUTION_API_KEY: 'evo-teste', GEMINI_API_KEY: 'simulado', LOGIN_POR_MINUTO: '1000',
  });
  delete process.env.NFSE_URL; delete process.env.NFSE_CODIGO_SERVICO;
  const db = require('../src/db');
  await db.garantirSchema();
  await db.q('TRUNCATE parceiros, academias, notas_fiscais, ajustes, login_falhas RESTART IDENTITY CASCADE');
  const app = require('../src/app');
  const srv = app.listen(0);
  const B = `http://127.0.0.1:${srv.address().port}`;
  t.after(async () => { srv.close(); fakeNfse.close(); await db.pool.end(); });

  const chamar = async (metodo, caminho, corpo, cookie) => {
    const r = await fetch(B + caminho, { method: metodo, headers: { 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined });
    return { s: r.status, j: await r.json().catch(() => null), cookie: (r.headers.get('set-cookie') || '').split(';')[0] };
  };
  const adm = await chamar('POST', '/api/login', { email: 'admin@meuzapi.test', senha: 'senha-admin-123' });
  const ac = (await chamar('POST', '/api/academias', { nome: 'Academia Nota' }, adm.cookie)).j;
  // mês de Brasília (src/nfse.js usa America/Sao_Paulo): em UTC, nas 3 h da virada, o mês já mudou
  const mesPassado = (() => { const [a, m] = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }).split('-').map(Number); const d = new Date(Date.UTC(a, m - 2, 1)); return d.toISOString().slice(0, 7); })();
  const pedido = { tomador: { documento: '12.345.678/0001-90', nome: 'Academia Nota LTDA', email: 'fin@nota.test' }, valor: '97,00', mes: mesPassado };

  // Só admin
  const par = await chamar('POST', '/api/parceiros', { nome: 'Pat', email: 'pat@x.com', senha: 'parceiro123' }, adm.cookie);
  assert.equal(par.s, 201);
  const pc = await chamar('POST', '/api/login', { email: 'pat@x.com', senha: 'parceiro123' });
  assert.equal((await chamar('GET', `/api/academias/${ac.id}/notas`, null, pc.cookie)).s, 403);

  // Desligado: 503, mas a cobrança fica salva
  assert.equal((await chamar('GET', `/api/academias/${ac.id}/notas`, null, adm.cookie)).j.ligado, false);
  assert.equal((await chamar('POST', `/api/academias/${ac.id}/notas`, pedido, adm.cookie)).s, 503);
  const salvo = (await chamar('GET', `/api/academias/${ac.id}/notas`, null, adm.cookie)).j;
  assert.equal(salvo.cobranca.tomador.documento, '12345678000190');
  assert.equal(salvo.cobranca.valor, 97);
  assert.equal(pedidos.length, 0);

  // Validações
  assert.equal((await chamar('POST', `/api/academias/${ac.id}/notas`, { ...pedido, tomador: { ...pedido.tomador, documento: '123' } }, adm.cookie)).s, 400);
  assert.equal((await chamar('POST', `/api/academias/${ac.id}/notas`, { ...pedido, mes: '2999-01' }, adm.cookie)).s, 400);

  // Ligado: emite, e o segundo clique devolve a mesma nota sem chamar o emissor de novo
  Object.assign(process.env, { NFSE_URL: `http://127.0.0.1:${fakeNfse.address().port}`, NFSE_TOKEN: 'nfse-teste' });
  const n1 = await chamar('POST', `/api/academias/${ac.id}/notas`, pedido, adm.cookie);
  assert.equal(n1.s, 200);
  assert.equal(n1.j.status, 'issued');
  assert.equal(n1.j.numero, '1');
  assert.equal(pedidos[0].id, `mz-${ac.id}-${mesPassado}`);
  assert.equal(pedidos[0].valueCents, 9700);
  assert.equal(pedidos[0].serviceCode, '010301');
  assert.equal(pedidos[0].taker.taxId, '12345678000190');
  assert.match(pedidos[0].competence, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(!/\bIA\b/.test(pedidos[0].description));
  const n2 = await chamar('POST', `/api/academias/${ac.id}/notas`, pedido, adm.cookie);
  assert.equal(n2.j.id, n1.j.id);
  assert.equal(pedidos.length, 1);

  // Recusada pelo governo: 422 com o erro guardado
  const mesAtual = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }).slice(0, 7);
  const rec = await chamar('POST', `/api/academias/${ac.id}/notas`, { ...pedido, mes: mesAtual, tomador: { ...pedido.tomador, nome: 'RECUSAR' } }, adm.cookie);
  assert.equal(rec.s, 422);
  assert.equal(rec.j.status, 'rejected');
  assert.equal(rec.j.erros[0].code, 'E0001');
  assert.equal((await chamar('GET', `/api/academias/${ac.id}/notas`, null, adm.cookie)).j.notas.length, 2);
});
