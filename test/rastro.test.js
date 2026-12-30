// Rastro (analytics próprio): validação do lote (sempre) + coleta, limites, agregações e permissão contra Postgres real.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const URL_BANCO = process.env.TEST_DATABASE_URL;
if (URL_BANCO) process.env.DATABASE_URL = URL_BANCO;
const { validarLote, limpaCaminho, semPessoal, POR_MINUTO } = require('../src/rastro');

const lote = (a, e) => JSON.stringify({ a, e });

test('rastro: caminho sem token nem id, texto sem dado pessoal', () => {
  assert.equal(limpaCaminho('/convite/abcdef0123456789abcdef?x=1'), '/convite/:x');
  assert.equal(limpaCaminho('/app#/a/12/xp'), '/app#/a/:n/xp');
  assert.equal(limpaCaminho('/xp#perfil/4521'), '/xp#perfil/:n');
  assert.equal(semPessoal('Fale com ana@x.com 21999998888'), 'Fale com #');
});

test('rastro: lote válido e inválido', () => {
  const ok = validarLote(lote('site', [{ t: 'v', c: '/', rf: 'google.com', u: { s: 'insta' }, w: 'm' }, { t: 'c', c: '/', al: 'a /solicitar', tx: 'Quero testar' }, { t: 's', c: '/', r: 80, s: 12 }]));
  assert.equal(ok.eventos.length, 3);
  assert.deepEqual([ok.eventos[0].tipo, ok.eventos[0].tela, ok.eventos[0].utm_source], ['visita', 'celular', 'insta']);
  assert.equal(ok.eventos[1].texto, 'Quero testar');
  // Painel e app: texto do botão nunca é guardado (pode ter nome de pessoa)
  assert.equal(validarLote(lote('xp', [{ t: 'c', c: '/xp', al: 'button[data-perfil]', tx: 'Maria Silva' }])).eventos[0].texto, null);
  for (const ruim of ['{', '[]', lote('outra', [{ t: 'v', c: '/' }]), lote('site', []), lote('site', [{ t: 'x', c: '/' }]),
    lote('site', [{ t: 'v', c: 'http://fora' }]), lote('site', [{ t: 's', c: '/', r: 101 }]), lote('site', [{ t: 's', c: '/', s: 1.5 }]),
    lote('site', [{ t: 'v', c: '/', rf: 'https://x.com/caminho?q=1' }]), lote('site', [{ t: 'c', c: '/', tx: 'x'.repeat(41) }]),
    lote('site', Array.from({ length: 51 }, () => ({ t: 'v', c: '/' })))]) {
    assert.equal(validarLote(ruim), null, ruim.slice(0, 60));
  }
});

test('rastro: coleta, robô, DNT, limites, agregação e permissão do dono', { skip: !URL_BANCO && 'defina TEST_DATABASE_URL' }, async () => {
  Object.assign(process.env, { DATABASE_URL: URL_BANCO, SESSION_SECRET: 'x'.repeat(40), ADMIN_EMAIL: 'admin@teste.dev', ADMIN_SENHA: 'senha-admin-123', LOGIN_POR_MINUTO: '1000', GEMINI_API_KEY: 'simulado' });
  const db = require('../src/db');
  const A = require('../src/auth');
  await db.garantirSchema();
  await db.q('TRUNCATE parceiros, academias, login_falhas RESTART IDENTITY CASCADE');
  await db.q(fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8'));
  await db.q('DROP TABLE IF EXISTS eventos');
  const app = require('../src/app');
  const srv = app.listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  const NAV = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36';
  const envia = (corpo, h = {}) => fetch(`${base}/api/rastro`, { method: 'POST', headers: { 'Content-Type': 'text/plain', 'User-Agent': NAV, ...h }, body: corpo }).then((r) => r.status);
  const cliente = () => {
    let cookie = '';
    const f = async (metodo, url, corpo) => {
      const r = await fetch(base + url, { method: metodo, headers: { 'Content-Type': 'application/json', cookie }, body: corpo ? JSON.stringify(corpo) : undefined });
      const sc = r.headers.get('set-cookie');
      if (sc) cookie = sc.split(';')[0];
      return { status: r.status, j: await r.json().catch(() => null) };
    };
    f.cookie = () => cookie;
    return f;
  };
  const conta = async (w = 'true') => (await db.q1(`SELECT count(*)::int AS n FROM eventos WHERE ${w}`)).n;
  try {
    // Sem a migração aplicada: painel avisa (coleta sem tabela é testada no fim)
    const adm = cliente();
    assert.equal((await adm('POST', '/api/login', { email: 'admin@teste.dev', senha: 'senha-admin-123' })).status, 200);
    assert.equal((await adm('GET', '/api/rastro/resumo?area=site')).j.sem_tabela, true);

    await db.q(fs.readFileSync(path.join(__dirname, '..', 'db', 'migracoes', '2026-12-30-eventos.sql'), 'utf8'));
    // Evento de 14 meses atrás + sal de ontem: a primeira coleta do dia troca o sal e apaga o velho
    await db.q(`INSERT INTO eventos (criado_em, area, tipo, caminho, visitante) VALUES (now() - interval '14 months', 'site', 'visita', '/', 'aaaaaaaaaaaaaaaa'), (now() - interval '12 months', 'site', 'visita', '/termos', 'aaaaaaaaaaaaaaaa')`);
    await db.q(`INSERT INTO ajustes (chave, valor) VALUES ('rastro_sal', '2000-01-01:velho') ON CONFLICT (chave) DO UPDATE SET valor = EXCLUDED.valor`);

    // Funil: mesma pessoa vê /, /solicitar e envia; outra (outro navegador) só vê /
    assert.equal(await envia(lote('site', [{ t: 'v', c: '/?utm_source=x', rf: 'google.com', w: 'm' }, { t: 'c', c: '/', al: 'a /solicitar', tx: 'Quero ana@x.com' }, { t: 's', c: '/', r: 70, s: 20 }])), 204);
    assert.equal(await conta(`criado_em < now() - interval '13 months'`), 0, 'apagou o que passou de 13 meses');
    assert.equal(await conta(`caminho = '/termos'`), 1, 'mantém o de 12 meses');
    assert.notEqual((await db.q1(`SELECT valor FROM ajustes WHERE chave = 'rastro_sal'`)).valor, '2000-01-01:velho', 'sal trocou');
    assert.equal(await envia(lote('site', [{ t: 'v', c: '/solicitar' }, { t: 'e', c: '/solicitar' }])), 204);
    assert.equal(await envia(lote('site', [{ t: 'v', c: '/' }]), { 'User-Agent': `${NAV} Outro` }), 204);
    const linha = await db.q1(`SELECT * FROM eventos WHERE tipo = 'clique'`);
    assert.equal(linha.texto, 'Quero', 'e-mail tirado do texto');
    assert.match(linha.visitante, /^[0-9a-f]{16}$/);
    assert.ok(!JSON.stringify(await db.q('SELECT * FROM eventos')).includes('127.0.0.1'), 'IP não é guardado');

    // Robô, DNT, GPC: 204 sem gravar
    const antes = await conta();
    assert.equal(await envia(lote('site', [{ t: 'v', c: '/' }]), { 'User-Agent': 'Googlebot/2.1' }), 204);
    assert.equal(await envia(lote('site', [{ t: 'v', c: '/' }]), { 'User-Agent': 'Mozilla/5.0 HeadlessChrome/131' }), 204);
    assert.equal(await envia(lote('site', [{ t: 'v', c: '/' }]), { DNT: '1' }), 204);
    assert.equal(await envia(lote('site', [{ t: 'v', c: '/' }]), { 'Sec-GPC': '1' }), 204);
    assert.equal(await conta(), antes, 'nada gravado');
    // Inválido, grande demais, JSON fora do formato
    assert.equal(await envia('{nao json'), 400);
    assert.equal(await envia(lote('site', [{ t: 'v', c: '/', r: 500 }])), 400);
    assert.equal(await envia('x'.repeat(9000)), 413);
    // JSON também passa pelo limite de 8 KB da rota (não pelo leitor de 1 MB do resto da API)
    assert.equal(await envia(lote('site', [{ t: 'v', c: '/' }]), { 'Content-Type': 'application/json' }), 204);
    assert.equal(await envia(JSON.stringify({ a: 'site', x: 'y'.repeat(9000) }), { 'Content-Type': 'application/json' }), 413);

    // Gymates: academia vem da sessão do aluno; dono da academia 1 só vê a dele
    const [a1, a2] = await db.q(`INSERT INTO academias (parceiro_id, nome, instancia, webhook_token, handle) VALUES
      (1, 'Acad Um', 'i1', 't1', 'acadum'), (1, 'Acad Dois', 'i2', 't2', 'acaddois') RETURNING id`);
    for (const a of [a1, a2]) assert.equal((await adm('POST', `/api/academias/${a.id}/xp/ativo`, { ativo: true })).status, 200);
    const ana = cliente(), bia = cliente();
    assert.equal((await ana('POST', '/api/xp/cadastro', { academia: 'acadum', nome: 'Ana', email: 'ana@t.dev', senha: '12345678', peso: 70, aceite: true })).status, 200);
    assert.equal((await bia('POST', '/api/xp/cadastro', { academia: 'acaddois', nome: 'Bia', email: 'bia@t.dev', senha: '12345678', peso: 70, aceite: true })).status, 200);
    assert.equal(await envia(lote('xp', [{ t: 'v', c: '/xp#treino' }, { t: 'c', c: '/xp#treino', al: 'button[data-treinei]', tx: 'Ana' }]), { cookie: ana.cookie() }), 204);
    assert.equal(await envia(lote('xp', [{ t: 'v', c: '/xp#ranking' }]), { cookie: bia.cookie() }), 204);
    assert.equal(await envia(lote('xp', [{ t: 'v', c: '/xp#sem-login' }])), 204);
    assert.equal(await conta(`area = 'xp' AND academia_id = ${a1.id}`), 2);
    assert.equal(await conta(`area = 'xp' AND academia_id IS NULL`), 1);
    assert.equal(await conta(`texto = 'Ana'`), 0, 'texto do app não é guardado');

    await db.q(`INSERT INTO parceiros (nome, email, senha_hash, papel, academia_id) VALUES ('Dono Um', 'dono@t.dev', $1, 'academia', $2)`, [await A.hashSenha('senha-dono-1'), a1.id]);
    const dono = cliente();
    assert.equal((await dono('POST', '/api/login', { email: 'dono@t.dev', senha: 'senha-dono-1' })).status, 200);
    const meu = await dono('GET', `/api/academias/${a1.id}/rastro?dias=7`);
    assert.equal(meu.status, 200);
    assert.deepEqual(meu.j.paginas.map((p) => p.caminho), ['/xp#treino']);
    assert.equal(meu.j.cliques[0].alvo, 'button[data-treinei]');
    assert.equal((await dono('GET', `/api/academias/${a2.id}/rastro`)).status, 404, 'academia de outro');
    assert.equal((await dono('GET', '/api/rastro/resumo?area=site')).status, 403, 'resumo geral só admin');
    assert.equal((await cliente()('GET', '/api/rastro/resumo')).status, 401);

    // Admin: agregações do site
    const r = (await adm('GET', '/api/rastro/resumo?area=site&dias=30')).j;
    assert.deepEqual(r.funil, { site: 2, solicitar: 1, envio: 1 });
    assert.equal(r.paginas.find((p) => p.caminho === '/').visitas, 3, 'duas pessoas, uma voltou');
    assert.equal(r.paginas.find((p) => p.caminho === '/').rolagem, 70);
    assert.equal(r.paginas.find((p) => p.caminho === '/').tempo, 20);
    assert.equal(r.por_dia.at(-1).visitantes, 2);
    assert.deepEqual(r.cliques.map((c) => [c.alvo, c.n]), [['a /solicitar', 1]]);
    assert.ok(r.origens.some((o) => o.origem === 'google.com'));
    assert.deepEqual(r.saidas.map((s) => [s.caminho, s.n]).sort(), [['/', 2]], 'a última página de cada um (a 1a voltou para /)');
    assert.equal((await adm('GET', '/api/rastro/resumo?area=xp')).j.paginas.length, 3, 'admin vê o Gymates de todas');

    // Tabela apagada (migração ainda não aplicada): coleta responde 204 sem quebrar
    await db.q('DROP TABLE eventos');
    assert.equal(await envia(lote('site', [{ t: 'v', c: '/' }])), 204);

    // Limite de taxa: passou de POR_MINUTO lotes por minuto no mesmo IP → 429
    let s = 0;
    for (let i = 0; i <= POR_MINUTO && s !== 429; i++) s = await envia(lote('site', [{ t: 'v', c: '/' }]));
    assert.equal(s, 429);
  } finally {
    srv.close();
    await db.pool.end();
  }
});
