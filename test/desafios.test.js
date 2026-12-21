// Gymates rodada 8: desafios com hashtag, "Aceito o desafio", parceiros de treino (post só para parceiros) e aberturas do app.
const test = require('node:test');
const assert = require('node:assert/strict');
const URL_BANCO = process.env.TEST_DATABASE_URL;
if (URL_BANCO) process.env.DATABASE_URL = URL_BANCO;
const D = require('../src/xp-desafios');

test('desafios: hashtag, período e média de uso', () => {
  assert.equal(D.hashtagOk('#30DiasDePerna'), '30DiasDePerna');
  assert.equal(D.hashtagOk('Pernão'), 'Pernao', 'tira acento');
  assert.equal(D.hashtagOk('#com espaço'), null);
  assert.equal(D.hashtagOk('#a'), null);
  assert.equal(D.hashtagOk('#perna-dia'), null);
  assert.equal(D.periodoOk('2026-12-21', '2026-12-20', '2026-12-21'), 'O fim precisa ser depois do início');
  assert.equal(D.periodoOk('2026-12-01', '2026-12-10', '2026-12-21'), 'O fim já passou');
  assert.equal(D.periodoOk('2026-12-21', '2027-06-30', '2026-12-21'), 'O desafio pode durar no máximo 120 dias');
  assert.equal(D.periodoOk('2026-02-30', '2026-03-10', '2026-01-01'), 'Escolha as datas de início e fim');
  assert.equal(D.periodoOk('2026-12-21', '2027-01-19', '2026-12-21'), null);
  assert.equal(D.mediaUso(56, 4, 7), 2);
  assert.equal(D.mediaUso(10, 0, 7), 0);
  assert.equal(D.mediaUso(10, 3, 28), 0.12);
  assert.match(D.PODE_VER('o', '$9'), /o\.so_parceiros.*pp\.parceiro_id = \$9/);
});

test('fluxo: desafio, Aceito o desafio, parceiros e aberturas', { skip: !URL_BANCO && 'defina TEST_DATABASE_URL' }, async () => {
  Object.assign(process.env, { DATABASE_URL: URL_BANCO, SESSION_SECRET: 'x'.repeat(40), ADMIN_EMAIL: 'admin@teste.dev', ADMIN_SENHA: 'senha-admin-123', LOGIN_POR_MINUTO: '1000', GEMINI_API_KEY: 'simulado' });
  const db = require('../src/db');
  await db.garantirSchema();
  await db.q('TRUNCATE parceiros, academias, login_falhas RESTART IDENTITY CASCADE');
  // Schema aplicado de novo por cima (idempotente, com notificação 'desafio' já gravada mais abaixo na segunda rodada)
  const schema = require('fs').readFileSync(require('path').join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
  await db.q(schema);
  const app = require('../src/app');
  const srv = app.listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  const cliente = () => {
    let cookie = '';
    return async (metodo, url, corpo) => {
      const r = await fetch(base + url, { method: metodo, headers: { 'Content-Type': 'application/json', cookie }, body: corpo ? JSON.stringify(corpo) : undefined });
      const sc = r.headers.get('set-cookie');
      if (sc) cookie = sc.split(';')[0];
      return { status: r.status, j: (r.headers.get('content-type') || '').includes('json') ? await r.json() : null };
    };
  };
  try {
    const dono = cliente(), ana = cliente(), bia = cliente(), caio = cliente(), duda = cliente();
    const login = await dono('POST', '/api/login', { email: 'admin@teste.dev', senha: 'senha-admin-123' });
    const ac = await db.q1("INSERT INTO academias (parceiro_id, nome, instancia, webhook_token, handle) VALUES ($1, 'Academia R8', 'inst-r8', 'tok-r8', 'acr8') RETURNING id", [login.j.id]);
    const ac2 = await db.q1("INSERT INTO academias (parceiro_id, nome, instancia, webhook_token, handle) VALUES ($1, 'Outra', 'inst-r8b', 'tok-r8b', 'acr8b') RETURNING id", [login.j.id]);
    await dono('POST', `/api/academias/${ac.id}/xp/ativo`, { ativo: true });
    await dono('POST', `/api/academias/${ac2.id}/xp/ativo`, { ativo: true });
    for (const [c, n, a] of [[ana, 'ana', 'acr8'], [bia, 'bia', 'acr8'], [caio, 'caio', 'acr8'], [duda, 'duda', 'acr8b']]) {
      assert.equal((await c('POST', '/api/xp/cadastro', { academia: a, nome: n, email: `${n}@r8.dev`, senha: '12345678', peso: 70, aceite: true })).status, 200);
    }
    const id = async (n) => (await db.q1('SELECT id FROM xp_alunos WHERE email = $1', [`${n}@r8.dev`])).id;
    const [aId, bId, cId, dId] = [await id('ana'), await id('bia'), await id('caio'), await id('duda')];
    const hoje = (await db.q1("SELECT to_char((now() AT TIME ZONE 'America/Sao_Paulo')::date, 'YYYY-MM-DD') AS d")).d;
    const mais = (n) => new Date(Date.parse(`${hoje}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

    // ---------- Desafio com hashtag (só a academia cria) ----------
    const corpo = { nome: '30 dias de perna', hashtag: '#30DiasDePerna', descricao: 'Poste seu treino de perna', inicio: hoje, fim: mais(29) };
    assert.notEqual((await ana('POST', `/api/academias/${ac.id}/xp/desafios`, corpo)).status, 200, 'aluno não cria desafio');
    assert.equal((await dono('POST', `/api/academias/${ac.id}/xp/desafios`, { ...corpo, hashtag: 'perna dia' })).status, 400);
    assert.equal((await dono('POST', `/api/academias/${ac.id}/xp/desafios`, { ...corpo, fim: mais(-1) })).status, 400);
    const ds = await dono('POST', `/api/academias/${ac.id}/xp/desafios`, corpo);
    assert.equal(ds.status, 200);
    assert.equal(ds.j.hashtag, '30DiasDePerna');
    assert.equal((await dono('POST', `/api/academias/${ac.id}/xp/desafios`, corpo)).status, 409, 'mesma hashtag nas mesmas datas');
    const futuro = await dono('POST', `/api/academias/${ac.id}/xp/desafios`, { ...corpo, hashtag: 'Natal', inicio: mais(3), fim: mais(5) });
    const lista = (await ana('GET', '/api/xp/desafios')).j;
    assert.equal(lista.length, 2);
    assert.equal(lista.find((d) => d.id === ds.j.id).ativo, true);
    assert.equal(lista.find((d) => d.id === futuro.j.id).em_breve, true);
    assert.deepEqual((await duda('GET', '/api/xp/desafios')).j, [], 'outra academia não vê');
    assert.equal((await duda('GET', `/api/xp/desafios/${ds.j.id}`)).status, 404);

    // Post marcado no desafio: só desafio ativo e da própria academia
    assert.equal((await ana('POST', '/api/xp/posts', { texto: 'cedo demais', desafio_id: futuro.j.id })).status, 400);
    assert.equal((await duda('POST', '/api/xp/posts', { texto: 'de fora', desafio_id: ds.j.id })).status, 400);
    await ana('POST', '/api/xp/treinei');
    const pAna = await ana('POST', '/api/xp/posts', { texto: 'Perna feita', desafio_id: ds.j.id });
    assert.equal(pAna.status, 200);
    await ana('POST', '/api/xp/posts', { texto: 'Perna de novo', desafio_id: ds.j.id });
    await bia('POST', '/api/xp/posts', { texto: 'Bora', desafio_id: ds.j.id });
    await caio('POST', '/api/xp/posts', { texto: 'sem desafio' });
    const fd = (await caio('GET', `/api/xp/feed?desafio=${ds.j.id}`)).j;
    assert.equal(fd.length, 3, 'feed do desafio só com posts marcados');
    assert.ok(fd.every((p) => p.hashtag === '30DiasDePerna'));
    const det = (await caio('GET', `/api/xp/desafios/${ds.j.id}`)).j;
    assert.equal(det.posts, 3);
    assert.equal(det.participantes, 2);
    assert.equal(det.ranking[0].id, aId, 'ana treinou no período: desempate pelos treinos');
    assert.equal(det.ranking[0].dias, 1, 'dois posts no mesmo dia contam 1 dia');
    assert.equal(det.ranking[0].treinos, 1);
    const painel = (await dono('GET', `/api/academias/${ac.id}/xp/desafios`)).j;
    assert.equal(painel.find((d) => d.id === ds.j.id).top.length, 2);

    // ---------- Aceito o desafio ----------
    const pTreino = (await ana('GET', '/api/xp/feed')).j.find((p) => p.id === pAna.j.id);
    assert.equal(pTreino.treino, true, 'post da ana é de treino');
    const semTreino = (await caio('GET', '/api/xp/feed')).j.find((p) => p.texto === 'sem desafio');
    assert.equal((await bia('POST', '/api/xp/posts', { texto: 'aceito', resposta_de: semTreino.id })).status, 404, 'só post de treino vira desafio');
    assert.equal((await ana('POST', '/api/xp/posts', { texto: 'eu mesma', resposta_de: pAna.j.id })).status, 400);
    assert.equal((await duda('POST', '/api/xp/posts', { texto: 'de fora', resposta_de: pAna.j.id })).status, 404, 'post não público de outra academia');
    const resp = await bia('POST', '/api/xp/posts', { texto: 'Aceito!', resposta_de: pAna.j.id });
    assert.equal(resp.status, 200);
    const pr = (await caio('GET', `/api/xp/posts/${resp.j.id}`)).j;
    assert.equal(pr.resposta.id, pAna.j.id);
    assert.equal(pr.resposta.autor_id, aId);
    const nt = await db.q1("SELECT count(*)::int AS n FROM xp_notificacoes WHERE tipo = 'desafio' AND aluno_id = $1 AND autor_id = $2 AND post_id = $3", [aId, bId, resp.j.id]);
    assert.equal(nt.n, 1, 'ana recebe aviso de desafio aceito');
    const ns = (await ana('GET', '/api/xp/notificacoes')).j;
    assert.ok(ns.some((n) => n.tipo === 'desafio' && n.texto === 'aceitou seu desafio'));

    // ---------- Parceiros e post só para parceiros ----------
    assert.equal((await ana('POST', `/api/xp/parceiros/${dId}`, {})).status, 404, 'parceiro só da mesma academia');
    assert.equal((await ana('POST', `/api/xp/parceiros/${aId}`, {})).status, 404, 'não marca a si mesmo');
    const mk = await ana('POST', `/api/xp/parceiros/${bId}`, {});
    assert.equal(mk.j.total, 1);
    assert.equal((await ana('POST', `/api/xp/parceiros/${bId}`, {})).j.total, 1, 'repetir não duplica');
    assert.equal((await ana('GET', `/api/xp/perfil/${bId}`)).j.meu_parceiro, true);
    assert.equal((await bia('GET', `/api/xp/perfil/${aId}`)).j.meu_parceiro, false, 'bia não fica sabendo que foi marcada');
    assert.equal(await db.q1("SELECT 1 FROM xp_notificacoes WHERE aluno_id = $1 AND autor_id = $2 AND tipo NOT IN ('desafio')", [bId, aId]), null, 'sem aviso de parceiro');
    assert.deepEqual((await ana('GET', '/api/xp/parceiros')).j.map((x) => x.id), [bId]);
    assert.deepEqual((await bia('GET', '/api/xp/parceiros')).j, []);

    const so = await ana('POST', '/api/xp/posts', { texto: 'só pros parceiros', parceiros: true, publico: true });
    assert.equal(so.status, 200);
    assert.equal((await db.q1('SELECT publico, so_parceiros FROM xp_posts WHERE id = $1', [so.j.id])).publico, false, 'só parceiros nunca vai pra comunidade geral');
    assert.ok((await bia('GET', '/api/xp/feed')).j.some((p) => p.id === so.j.id), 'parceira vê');
    const vistoBia = (await bia('GET', '/api/xp/feed')).j.find((p) => p.id === so.j.id);
    assert.equal(vistoBia.so_parceiros, false, 'parceira não vê marca de lista');
    assert.equal((await ana('GET', '/api/xp/feed')).j.find((p) => p.id === so.j.id).so_parceiros, true, 'autora vê que é só parceiros');
    assert.ok(!(await caio('GET', '/api/xp/feed')).j.some((p) => p.id === so.j.id), 'não parceiro não vê no feed');
    assert.ok(!(await caio('GET', `/api/xp/feed?autor=${aId}`)).j.some((p) => p.id === so.j.id), 'nem no perfil');
    assert.equal((await caio('GET', `/api/xp/posts/${so.j.id}`)).status, 404, 'nem abrindo direto');
    assert.equal((await caio('POST', `/api/xp/posts/${so.j.id}/curtir`, {})).status, 404);
    assert.equal((await caio('GET', `/api/xp/posts/${so.j.id}/comentarios`)).status, 404);
    assert.equal((await bia('POST', `/api/xp/posts/${so.j.id}/curtir`, {})).status, 200);

    // Tirar da lista: some na hora
    assert.equal((await ana('POST', `/api/xp/parceiros/${bId}`, { parceiro: false })).j.total, 0);
    assert.ok(!(await bia('GET', '/api/xp/feed')).j.some((p) => p.id === so.j.id), 'saiu da lista, não vê mais');

    // Limite de 10 parceiros
    const extras = [];
    for (let i = 0; i < 11; i++) extras.push((await db.q1("INSERT INTO xp_alunos (academia_id, nome, email, senha_hash) VALUES ($1, $2, $3, 'x') RETURNING id", [ac.id, `Extra ${i}`, `extra${i}@r8.dev`])).id);
    for (const x of extras.slice(0, 10)) assert.equal((await ana('POST', `/api/xp/parceiros/${x}`, {})).status, 200);
    const onze = await ana('POST', `/api/xp/parceiros/${extras[10]}`, {});
    assert.equal(onze.status, 400);
    assert.match(onze.j.erro, /10 parceiros/);

    // ---------- Aberturas do app ----------
    await ana('GET', '/api/xp/eu?abriu=1');
    await ana('GET', '/api/xp/eu?abriu=1');
    await ana('GET', '/api/xp/eu'); // recarga depois de postar não conta
    await bia('GET', '/api/xp/eu?abriu=1');
    const ab = await db.q1(`SELECT n FROM xp_aberturas WHERE aluno_id = $1 AND dia = (now() AT TIME ZONE 'America/Sao_Paulo')::date`, [aId]);
    assert.equal(ab.n, 2, 'upsert soma');
    const uso = await dono('GET', `/api/academias/${ac.id}/xp/uso`);
    assert.equal(uso.status, 200);
    assert.equal(uso.j.aberturas, 3);
    assert.equal(uso.j.alunos_ativos, 2);
    assert.equal(uso.j.media, D.mediaUso(3, 2, 28));
    assert.equal(uso.j.semanas.length, 4);
    assert.equal(uso.j.semanas[3].aberturas, 3, 'semana atual no fim');
    assert.equal(uso.j.semanas[3].media, D.mediaUso(3, 2, 7));
    assert.notEqual((await ana('GET', `/api/academias/${ac.id}/xp/uso`)).status, 200, 'aluno não vê o painel');
    assert.equal((await dono('GET', `/api/academias/${ac2.id}/xp/uso`)).j.aberturas, 0, 'cada academia com seus números');

    // Apagar desafio: posts ficam, sem a marca. Schema reaplicado com notificação 'desafio' gravada continua valendo.
    assert.equal((await dono('DELETE', `/api/academias/${ac.id}/xp/desafios/${ds.j.id}`)).status, 200);
    assert.equal((await db.q1('SELECT desafio_id FROM xp_posts WHERE id = $1', [pAna.j.id])).desafio_id, null);
    await db.q(schema);
  } finally {
    srv.close();
  }
});
