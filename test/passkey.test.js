// Gymates: salvar login e login rápido (passkey). Sessão com "manter" + desafios de uso único + recusas.
const test = require('node:test');
const assert = require('node:assert/strict');
const URL_BANCO = process.env.TEST_DATABASE_URL;
if (URL_BANCO) process.env.DATABASE_URL = URL_BANCO;

test('sessão guarda "manter conectado" e a validade', () => {
  process.env.SESSION_SECRET ||= 'x'.repeat(40);
  const A = require('../src/auth');
  let cookie = '';
  const res = { setHeader: (_k, v) => { cookie = v.split(';')[0]; } };
  A.criarSessao(res, { id: 7, senha_hash: 'h' }, { secure: false, get: () => '' }, true, 'mzx');
  const s = A.lerSessao({ get: () => cookie }, 'mzx');
  assert.equal(s.id, 7);
  assert.equal(s.m, 1);
  assert.ok(s.exp - Date.now() > 29 * 864e5, 'manter = 30 dias');
  A.criarSessao(res, { id: 7, senha_hash: 'h' }, { secure: false, get: () => '' }, false, 'mzx');
  assert.equal(A.lerSessao({ get: () => cookie }, 'mzx').m, 0, 'sem manter = sessão curta');
});

test('login rápido: desafio de uso único, só logado cadastra, credencial desconhecida é recusada', { skip: !URL_BANCO && 'defina TEST_DATABASE_URL' }, async () => {
  Object.assign(process.env, { DATABASE_URL: URL_BANCO, SESSION_SECRET: 'x'.repeat(40), ADMIN_EMAIL: 'admin@teste.dev', ADMIN_SENHA: 'senha-admin-123', LOGIN_POR_MINUTO: '1000', GEMINI_API_KEY: 'simulado' });
  const db = require('../src/db');
  await db.garantirSchema();
  await db.q('TRUNCATE parceiros, academias, login_falhas RESTART IDENTITY CASCADE');
  await db.q(require('fs').readFileSync(require('path').join(__dirname, '..', 'db', 'schema.sql'), 'utf8'));
  const app = require('../src/app');
  const srv = app.listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  // Cliente com pote de cookies (a passkey usa dois: sessão + desafio)
  const cliente = () => {
    const pote = {};
    return async (metodo, url, corpo) => {
      const cookie = Object.entries(pote).map(([k, v]) => `${k}=${v}`).join('; ');
      const r = await fetch(base + url, { method: metodo, headers: { 'Content-Type': 'application/json', cookie }, body: corpo ? JSON.stringify(corpo) : undefined });
      for (const sc of r.headers.getSetCookie()) { const [kv] = sc.split(';'); const i = kv.indexOf('='); pote[kv.slice(0, i)] = kv.slice(i + 1); }
      return { status: r.status, j: await r.json().catch(() => ({})), cookies: r.headers.getSetCookie() };
    };
  };
  try {
    const dono = cliente(), ana = cliente(), anon = cliente();
    const login = await dono('POST', '/api/login', { email: 'admin@teste.dev', senha: 'senha-admin-123' });
    const ac = await db.q1(`INSERT INTO academias (parceiro_id, nome, instancia, webhook_token, handle) VALUES ($1, 'Academia PK', 'inst-pk', 'tok-pk', 'acpk') RETURNING id`, [login.j.id]);
    assert.equal((await dono('POST', `/api/academias/${ac.id}/xp/ativo`, { ativo: true })).status, 200);
    assert.equal((await ana('POST', '/api/xp/cadastro', { academia: 'acpk', nome: 'Ana Lima', email: 'ana@pk.dev', senha: '12345678', peso: 70, aceite: true })).status, 200);

    // Salvar login: entrar com "manter" dá cookie de 30 dias; sem manter, cookie de sessão
    const comManter = await anon('POST', '/api/xp/entrar', { email: 'ana@pk.dev', senha: '12345678', manter: true });
    assert.match(comManter.cookies.join(), /mzx=.*Max-Age=2592000/);
    const semManter = await cliente()('POST', '/api/xp/entrar', { email: 'ana@pk.dev', senha: '12345678', manter: false });
    assert.doesNotMatch(semManter.cookies.join(), /Max-Age/);
    // Sessão nova não é reemitida a cada pedido (renova no máximo 1x por dia)
    assert.equal((await ana('GET', '/api/xp/eu')).cookies.filter((c) => c.startsWith('mzx=')).length, 0);

    // Cadastrar digital/Face ID exige estar logado
    assert.equal((await cliente()('POST', '/api/xp/passkey/opcoes-cadastro')).status, 401);
    const op = await ana('POST', '/api/xp/passkey/opcoes-cadastro');
    assert.equal(op.status, 200);
    assert.ok(op.j.challenge && op.j.rp.id === '127.0.0.1');
    assert.equal(op.j.authenticatorSelection.userVerification, 'required');
    // Resposta falsa é recusada e o desafio não serve de novo
    assert.equal((await ana('POST', '/api/xp/passkey/cadastrar', { id: 'x', rawId: 'x', type: 'public-key', response: {} })).status, 400);
    const deNovo = await ana('POST', '/api/xp/passkey/cadastrar', { id: 'x', rawId: 'x', type: 'public-key', response: {} });
    assert.match(deNovo.j.erro, /tempo acabou/i, 'desafio é de uso único');

    // Entrar: credencial que não existe não abre sessão
    const fora = cliente();
    assert.equal((await fora('POST', '/api/xp/passkey/opcoes-entrar')).status, 200);
    const tentativa = await fora('POST', '/api/xp/passkey/entrar', { id: 'nao-existe', rawId: 'nao-existe', type: 'public-key', response: {} });
    assert.equal(tentativa.status, 401);
    assert.equal(tentativa.cookies.filter((c) => c.startsWith('mzx=')).length, 0, 'sem sessão');
    assert.equal((await fora('POST', '/api/xp/passkey/entrar', { id: 'nao-existe' })).status, 400, 'desafio já usado');
    assert.equal((await fora('GET', '/api/xp/eu')).status, 401);
    // Lista do aluno começa vazia
    assert.deepEqual((await ana('GET', '/api/xp/passkey')).j, []);
  } finally {
    srv.close();
    await db.fim?.();
  }
});
