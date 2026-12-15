// MeuZapi XP: regras de pontos (sempre) + fluxo do aluno contra Postgres real (com TEST_DATABASE_URL).
const test = require('node:test');
const assert = require('node:assert/strict');
const URL_BANCO = process.env.TEST_DATABASE_URL;
if (URL_BANCO) process.env.DATABASE_URL = URL_BANCO; // o pool nasce no require do db.js
const { nivel, sequencia, xpDoTreino } = require('../src/xp');

test('nível: 0, 100, 300, 600 XP e faixas', () => {
  assert.equal(nivel(0).nivel, 1);
  assert.equal(nivel(99).nivel, 1);
  assert.equal(nivel(100).nivel, 2);
  assert.equal(nivel(300).nivel, 3);
  assert.deepEqual([nivel(300).inicio, nivel(300).proximo], [300, 600]);
  assert.equal(nivel(1000).faixa, 'Prata'); // nível 5
  assert.equal(nivel(4500).faixa, 'Ouro'); // nível 10
});

test('sequência conta até hoje, ou até ontem se ainda não treinou hoje', () => {
  assert.equal(sequencia([], '2026-12-15'), 0);
  assert.equal(sequencia(['2026-12-15', '2026-12-14', '2026-12-13'], '2026-12-15'), 3);
  assert.equal(sequencia(['2026-12-14', '2026-12-13'], '2026-12-15'), 2);
  assert.equal(sequencia(['2026-12-13'], '2026-12-15'), 0);
  assert.equal(sequencia(['2026-12-15', '2026-12-13'], '2026-12-15'), 1);
  assert.equal(sequencia(['2027-01-01', '2026-12-31'], '2027-01-01'), 2); // virada de ano
});

test('XP do treino: 20 + 5 por dia seguido, até 50', () => {
  assert.equal(xpDoTreino(0), 20);
  assert.equal(xpDoTreino(2), 30);
  assert.equal(xpDoTreino(30), 50);
});

test('fluxo do aluno: cadastro, treino, post, curtida, conversa, ranking e painel do dono', { skip: !URL_BANCO && 'defina TEST_DATABASE_URL' }, async () => {
  Object.assign(process.env, { DATABASE_URL: URL_BANCO, SESSION_SECRET: 'x'.repeat(40), ADMIN_EMAIL: 'admin@teste.dev', ADMIN_SENHA: 'senha-admin-123', LOGIN_POR_MINUTO: '1000' });
  const db = require('../src/db');
  await db.garantirSchema();
  await db.q('TRUNCATE parceiros, academias, login_falhas RESTART IDENTITY CASCADE');
  const app = require('../src/app');
  const srv = app.listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  const cliente = () => {
    let cookie = '';
    return async (metodo, url, corpo) => {
      const r = await fetch(base + url, { method: metodo, headers: { 'Content-Type': 'application/json', cookie }, body: corpo ? JSON.stringify(corpo) : undefined });
      const sc = r.headers.get('set-cookie');
      if (sc) cookie = sc.split(';')[0];
      const tipo = r.headers.get('content-type') || '';
      return { status: r.status, j: tipo.includes('json') ? await r.json() : await r.arrayBuffer() };
    };
  };
  try {
    const dono = cliente();
    const login = await dono('POST', '/api/login', { email: 'admin@teste.dev', senha: 'senha-admin-123' });
    assert.equal(login.status, 200);
    const ac = await db.q1(`INSERT INTO academias (parceiro_id, nome, instancia, webhook_token, handle) VALUES ($1, 'Academia Teste', 'inst-xp', 'tok-xp', 'acteste') RETURNING id`, [login.j.id]);

    const ana = cliente(), bruno = cliente();
    assert.equal((await ana('GET', '/api/xp/academia/acteste')).j.nome, 'Academia Teste');
    assert.equal((await ana('POST', '/api/xp/cadastro', { academia: 'acteste', nome: 'Ana', email: 'ana@teste.dev', senha: '12345678', aceite: false })).status, 400, 'sem aceite não cria');
    assert.equal((await ana('POST', '/api/xp/cadastro', { academia: 'nao-existe', nome: 'Ana', email: 'ana@teste.dev', senha: '12345678', aceite: true })).status, 404);
    assert.equal((await ana('POST', '/api/xp/cadastro', { academia: 'acteste', nome: 'Ana', email: 'ana@teste.dev', telefone: '(11) 90000-0000', senha: '12345678', aceite: true })).status, 200);
    assert.equal((await bruno('POST', '/api/xp/cadastro', { academia: '@acteste', nome: 'Bruno', email: 'ANA@teste.dev', senha: '12345678', aceite: true })).status, 409, 'e-mail repetido');
    assert.equal((await bruno('POST', '/api/xp/cadastro', { academia: '@acteste', nome: 'Bruno', email: 'bruno@teste.dev', senha: '12345678', aceite: true })).status, 200);
    assert.equal((await cliente()('GET', '/api/xp/eu')).status, 401, 'sem sessão');
    assert.equal((await cliente()('POST', '/api/xp/entrar', { email: 'ana@teste.dev', senha: 'errada00' })).status, 401);

    // Treinei: +20 na primeira vez, só uma vez por dia
    const t1 = await ana('POST', '/api/xp/treinei');
    assert.equal(t1.status, 200);
    assert.equal(t1.j.ganho, 20);
    assert.equal(t1.j.sequencia, 1);
    assert.equal((await ana('POST', '/api/xp/treinei')).status, 409);
    // Sequência: com treinos em ontem e anteontem, hoje vale 30
    const bId = (await db.q1("SELECT id FROM xp_alunos WHERE email = 'bruno@teste.dev'")).id;
    await db.q(`INSERT INTO xp_treinos (aluno_id, academia_id, dia, xp) VALUES ($1, $2, (now() AT TIME ZONE 'America/Sao_Paulo')::date - 1, 20), ($1, $2, (now() AT TIME ZONE 'America/Sao_Paulo')::date - 2, 20)`, [bId, ac.id]);
    assert.equal((await bruno('POST', '/api/xp/treinei')).j.ganho, 30);

    // Post com foto dá +10 uma vez no dia
    const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const p1 = await ana('POST', '/api/xp/posts', { texto: 'Treino de perna <b>pago</b>', foto: png });
    assert.equal(p1.j.bonus, 10);
    assert.equal((await ana('POST', '/api/xp/posts', { foto: png })).j.bonus, 0);
    assert.equal((await ana('POST', '/api/xp/posts', {})).status, 400);
    assert.equal((await ana('GET', '/api/xp/eu')).j.xp, 30);

    // Feed, curtida, comentário, foto
    const feed = (await bruno('GET', '/api/xp/feed')).j;
    assert.equal(feed.length, 2);
    const post = feed.find((p) => p.id === p1.j.id);
    assert.equal(post.texto, 'Treino de perna <b>pago</b>', 'texto guardado como texto; o app escapa ao mostrar');
    assert.equal(post.treino, true);
    assert.deepEqual((await bruno('POST', `/api/xp/posts/${post.id}/curtir`)).j, { curti: true, curtidas: 1 });
    assert.deepEqual((await bruno('POST', `/api/xp/posts/${post.id}/curtir`)).j, { curti: false, curtidas: 0 });
    await bruno('POST', `/api/xp/posts/${post.id}/comentarios`, { texto: 'Boa!' });
    assert.equal((await ana('GET', `/api/xp/posts/${post.id}/comentarios`)).j[0].texto, 'Boa!');
    assert.equal((await bruno('GET', `/api/xp/fotos/${post.foto_id}`)).status, 200);
    assert.equal((await bruno('DELETE', `/api/xp/posts/${post.id}`)).status, 404, 'só o autor apaga');

    // Ranking do mês
    const rk = (await ana('GET', '/api/xp/ranking?periodo=mes')).j;
    assert.ok(rk.length === 2 && rk.some((x) => x.nome === 'Ana' && x.xp === 30));

    // Conversas: grupo geral + direta
    const cvA = (await ana('GET', '/api/xp/conversas')).j;
    assert.equal(cvA[0].tipo, 'grupo');
    await ana('POST', `/api/xp/conversas/${cvA[0].id}/msgs`, { texto: 'Bora treinar 18h?' });
    const cvB = (await bruno('GET', '/api/xp/conversas')).j;
    assert.equal(cvB[0].nao_lidas, 1);
    assert.equal((await bruno('GET', `/api/xp/conversas/${cvB[0].id}/msgs`)).j[0].texto, 'Bora treinar 18h?');
    assert.equal((await bruno('GET', '/api/xp/conversas')).j[0].nao_lidas, 0, 'abriu, leu');
    const aId = (await db.q1("SELECT id FROM xp_alunos WHERE email = 'ana@teste.dev'")).id;
    const d = (await bruno('POST', '/api/xp/conversas/direta', { aluno_id: aId })).j;
    assert.equal((await ana('POST', '/api/xp/conversas/direta', { aluno_id: bId })).j.id, d.id, 'mesma conversa dos dois lados');
    await bruno('POST', `/api/xp/conversas/${d.id}/msgs`, { texto: 'Oi Ana' });
    const intruso = cliente();
    await intruso('POST', '/api/xp/cadastro', { academia: 'acteste', nome: 'Caio', email: 'caio@teste.dev', senha: '12345678', aceite: true });
    assert.equal((await intruso('GET', `/api/xp/conversas/${d.id}/msgs`)).status, 404, 'quem não está na conversa não lê');

    // Denúncia e painel do dono
    await bruno('POST', `/api/xp/posts/${post.id}/denunciar`);
    await bruno('POST', `/api/xp/posts/${post.id}/denunciar`);
    const painel = (await dono('GET', `/api/academias/${ac.id}/xp`)).j;
    assert.equal(painel.alunos, 3);
    assert.equal(painel.treinos_hoje, 2);
    assert.equal(painel.denunciados[0].denuncias, 1, 'cada aluno denuncia uma vez');
    assert.equal(painel.alunos_lista.find((x) => x.nome === 'Ana').telefone, '5511900000000');
    assert.equal(painel.alunos_lista[0].nome, 'Caio', 'quem nunca treinou aparece primeiro');
    await dono('POST', `/api/academias/${ac.id}/xp/posts/${post.id}/ocultar`);
    assert.ok(!(await bruno('GET', '/api/xp/feed')).j.some((p) => p.id === post.id), 'post removido some do feed');
    await dono('POST', `/api/academias/${ac.id}/xp/alunos/${bId}/personal`);
    assert.equal((await bruno('GET', '/api/xp/eu')).j.papel, 'personal');
    await dono('POST', `/api/academias/${ac.id}/xp/alunos/${bId}/pausar`);
    assert.equal((await bruno('GET', '/api/xp/eu')).status, 401, 'pausado sai do app');
    assert.equal((await cliente()('POST', '/api/xp/entrar', { email: 'bruno@teste.dev', senha: '12345678' })).status, 403);
    assert.equal((await ana('GET', `/api/academias/${ac.id}/xp`)).status, 401, 'aluno não acessa o painel');
  } finally {
    srv.close();
    await db.pool.end();
  }
});
