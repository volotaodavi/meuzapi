const test = require('node:test');
const assert = require('node:assert/strict');

test('/equipe e /api/equipe/status: só o Davi (admin ADMIN_EMAIL), resto 404', async (t) => {
  Object.assign(process.env, { SESSION_SECRET: 'x'.repeat(40), ADMIN_EMAIL: 'davi@meuzapi.test' });
  const db = require('../src/db');
  const A = require('../src/auth');
  const contas = {
    1: { id: 1, email: 'davi@meuzapi.test', papel: 'admin', ativo: true, senha_hash: 'h1' },
    2: { id: 2, email: 'outro@meuzapi.test', papel: 'admin', ativo: true, senha_hash: 'h2' },
  };
  t.mock.method(db, 'garantirSchema', async () => {});
  t.mock.method(db, 'q1', async (_sql, [id]) => ({ ...contas[id] }));
  const raw = { atualizado: 'x', agentes: { 'coord-ti': { estado: 'feito' } } };
  let chamadasRaw = 0, auth = '';
  const fetchReal = global.fetch;
  t.mock.method(global, 'fetch', async (url, o) => {
    if (String(url).startsWith('https://api.github.com/repos/')) { chamadasRaw++; auth = o.headers.Authorization; return new Response(JSON.stringify(raw)); }
    return fetchReal(url, o);
  });
  const cookie = (p) => { let c; A.criarSessao({ setHeader: (_k, v) => { c = v.split(';')[0]; } }, p, { get: () => '' }); return c; };

  const app = require('../src/app');
  const srv = app.listen(0);
  t.after(() => srv.close());
  const B = `http://127.0.0.1:${srv.address().port}`;
  const get = (p, c) => fetchReal(B + p, { headers: c ? { cookie: c } : {} });

  for (const p of ['/equipe', '/api/equipe/status']) {
    assert.equal((await get(p)).status, 404, p + ' sem login');
    assert.equal((await get(p, cookie(contas[2]))).status, 404, p + ' outro admin');
  }
  const davi = cookie(contas[1]);
  // sem token → 200 vazio (página cai no horário), nunca 500, nem chama o GitHub
  delete process.env.GITHUB_STATUS_TOKEN;
  const sem = await get('/api/equipe/status', davi);
  assert.equal(sem.status, 200);
  assert.deepEqual(await sem.json(), { atualizado: null, agentes: {} });
  assert.equal(chamadasRaw, 0);
  const pg = await get('/equipe', davi);
  assert.equal(pg.status, 200);
  assert.match(await pg.text(), /api\/equipe\/status/);

  process.env.GITHUB_STATUS_TOKEN = 'tok-teste';
  const r = await get('/api/equipe/status', davi);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.deepEqual(await r.json(), raw);
  await get('/api/equipe/status', davi);
  assert.equal(chamadasRaw, 1, 'cache 20 s');
  assert.equal(auth, 'Bearer tok-teste');
  delete process.env.GITHUB_STATUS_TOKEN;
});
