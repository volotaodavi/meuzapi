// Gymates: aluno exclui a própria conta (senha, trava, fotos, sessões, push, registro sem dado pessoal).
const test = require('node:test');
const assert = require('node:assert/strict');
const URL_BANCO = process.env.TEST_DATABASE_URL;

test('excluir a própria conta', { skip: !URL_BANCO && 'defina TEST_DATABASE_URL' }, async () => {
  Object.assign(process.env, { DATABASE_URL: URL_BANCO, SESSION_SECRET: 'x'.repeat(40), ADMIN_EMAIL: 'admin@teste.dev', ADMIN_SENHA: 'senha-admin-123', LOGIN_POR_MINUTO: '1000', GEMINI_API_KEY: 'simulado' });
  const db = require('../src/db');
  await db.garantirSchema();
  await db.q('TRUNCATE parceiros, academias, login_falhas, pedidos_exclusao RESTART IDENTITY CASCADE');
  const app = require('../src/app');
  const srv = app.listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  const cliente = () => {
    const c = async (metodo, url, corpo) => {
      const r = await fetch(base + url, { method: metodo, headers: { 'Content-Type': 'application/json', cookie: c.cookie }, body: corpo ? JSON.stringify(corpo) : undefined });
      const sc = r.headers.get('set-cookie');
      if (sc) c.cookie = sc.split(';')[0];
      return { status: r.status, j: (r.headers.get('content-type') || '').includes('json') ? await r.json() : null };
    };
    c.cookie = '';
    return c;
  };
  try {
    const dono = cliente(), ana = cliente(), bia = cliente(), outroAparelho = cliente(), estranho = cliente();
    const login = await dono('POST', '/api/login', { email: 'admin@teste.dev', senha: 'senha-admin-123' });
    const ac = await db.q1("INSERT INTO academias (parceiro_id, nome, instancia, webhook_token, handle) VALUES ($1, 'Academia Del', 'inst-del', 'tok-del', 'acdel') RETURNING id", [login.j.id]);
    await dono('POST', `/api/academias/${ac.id}/xp/ativo`, { ativo: true });
    for (const [c, n] of [[ana, 'ana'], [bia, 'bia']]) {
      assert.equal((await c('POST', '/api/xp/cadastro', { academia: 'acdel', nome: n, email: `${n}@del.dev`, senha: '12345678', peso: 70, aceite: true })).status, 200);
    }
    assert.equal((await outroAparelho('POST', '/api/xp/entrar', { email: 'ana@del.dev', senha: '12345678' })).status, 200);
    const aId = (await db.q1("SELECT id FROM xp_alunos WHERE email = 'ana@del.dev'")).id;
    const bId = (await db.q1("SELECT id FROM xp_alunos WHERE email = 'bia@del.dev'")).id;

    // Ana tem foto de perfil, post com foto, push e mensagem numa conversa com a Bia
    const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    assert.equal((await ana('PUT', '/api/xp/eu/foto', { foto: png })).status, 200);
    assert.equal((await ana('POST', '/api/xp/posts', { texto: 'treino feito', foto: png })).status, 200);
    await db.q("INSERT INTO xp_push (aluno_id, endpoint, p256dh, auth) VALUES ($1, 'https://push.teste/ana', 'k', 'a')", [aId]);
    const conv = await db.q1("INSERT INTO xp_conversas (academia_id, tipo) VALUES ($1, 'direta') RETURNING id", [ac.id]);
    await db.q('INSERT INTO xp_msgs (conversa_id, aluno_id, texto) VALUES ($1, $2, $3), ($1, $4, $5)', [conv.id, aId, 'oi da ana', bId, 'oi da bia']);
    assert.ok((await db.q1('SELECT count(*)::int AS n FROM xp_fotos WHERE aluno_id = $1', [aId])).n >= 2);

    // Sem login: 401
    assert.equal((await estranho('POST', '/api/xp/eu/excluir', { senha: '12345678' })).status, 401);
    // Senha errada: 400 e nada apagado
    assert.equal((await ana('POST', '/api/xp/eu/excluir', { senha: 'errada123' })).status, 400);
    assert.equal((await ana('POST', '/api/xp/eu/excluir', {})).status, 400);
    assert.ok(await db.q1('SELECT 1 FROM xp_alunos WHERE id = $1', [aId]));

    // Caso feliz
    const r = await ana('POST', '/api/xp/eu/excluir', { senha: '12345678' });
    assert.equal(r.status, 200);
    assert.equal(await db.q1('SELECT 1 FROM xp_alunos WHERE id = $1', [aId]), null);
    assert.equal((await db.q1('SELECT count(*)::int AS n FROM xp_fotos WHERE aluno_id = $1', [aId])).n, 0, 'fotos apagadas');
    assert.equal((await db.q1('SELECT count(*)::int AS n FROM xp_posts WHERE aluno_id = $1', [aId])).n, 0);
    assert.equal((await db.q1('SELECT count(*)::int AS n FROM xp_push WHERE aluno_id = $1', [aId])).n, 0, 'push apagado');
    assert.deepEqual((await db.q('SELECT texto FROM xp_msgs WHERE conversa_id = $1 ORDER BY id', [conv.id])).map((m) => m.texto), ['oi da bia'], 'só a mensagem da ana some');
    assert.equal((await db.q1("SELECT count(*)::int AS n FROM login_falhas WHERE chave LIKE '%ana@del.dev%' OR chave = $1", [`xpdel:${aId}`])).n, 0);
    // Sessões derrubadas: o cookie da resposta e o de outro aparelho
    assert.equal((await ana('GET', '/api/xp/eu')).status, 401);
    assert.equal((await outroAparelho('GET', '/api/xp/eu')).status, 401, 'outra sessão cai');
    assert.equal((await outroAparelho('POST', '/api/xp/entrar', { email: 'ana@del.dev', senha: '12345678' })).status, 401);
    // Registro sem dado pessoal
    const pe = await db.q('SELECT * FROM pedidos_exclusao');
    assert.equal(pe.length, 1);
    assert.equal(pe[0].status, 'feito');
    assert.doesNotMatch(JSON.stringify(pe[0]), /ana|del\.dev/i);
    // Bia segue normal
    assert.equal((await bia('GET', '/api/xp/eu')).status, 200);

    // Trava: 5 senhas erradas → 429 mesmo com a certa
    for (let i = 0; i < 5; i++) assert.equal((await bia('POST', '/api/xp/eu/excluir', { senha: `errada${i}xx` })).status, 400);
    assert.equal((await bia('POST', '/api/xp/eu/excluir', { senha: '12345678' })).status, 429);
    assert.ok(await db.q1('SELECT 1 FROM xp_alunos WHERE id = $1', [bId]));
  } finally {
    srv.close();
    await db.pool.end();
  }
});
