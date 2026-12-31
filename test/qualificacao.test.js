// Qualificação automática do lead pela conversa do WhatsApp de vendas (src/qualificacao.js).
// Pontuação explicável, sinal pelo mesmo caminho da marcação manual, desfazer sem reenvio, só admin. Banco: TEST_DATABASE_URL.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const URL_BANCO = process.env.TEST_DATABASE_URL;
if (URL_BANCO) process.env.DATABASE_URL = URL_BANCO;
for (const k of ['META_PIXEL_ID', 'META_CAPI_TOKEN', 'PONTE_POLITICA_OK', 'PONTE_DESLIGADA', 'GOOGLE_ADS_CLIENTE_ID', 'GOOGLE_ADS_DEV_TOKEN']) delete process.env[k];
const Q = require('../src/qualificacao');

test('qualificacao: conversa de dono com interesse qualifica; curioso não', () => {
  const sim = Q.pontuar({ textos: ['Oi! Sou a dona do studio', 'temos uns 150 alunos, ficamos em Niterói, perto do centro', 'quanto custa? queria testar'] });
  assert.deepEqual([sim.qualifica, sim.pontos, sim.criterios], [true, 9, ['dono', 'interesse', 'porte', 'cidade']]);
  assert.match(sim.motivo, /^9\/7 pts: dono\/gestor \+ pediu teste, perguntou preço \+ 150 alunos \+ niteroi$/);
  // Pedido tem cidade e alunos, mas a conversa não confirma dono: 6 pontos, não passa
  const curioso = Q.pontuar({ textos: ['oi, quanto custa?'], cidade: 'Maricá, RJ', alunos: 200 });
  assert.deepEqual([curioso.qualifica, curioso.pontos, curioso.criterios], [false, 6, ['interesse', 'porte', 'cidade']]);
  assert.equal(Q.pontuar({ textos: ['não sou dono, sou aluno. Quero testar'], cidade: 'Rio', alunos: 50 }).criterios.includes('dono'), false);
  assert.equal(Q.pontuar({ textos: ['sou o gestor da academia'], cidade: 'Rio', alunos: 50 }).qualifica, false, 'sem interesse real não passa');
  assert.equal(Q.LIMIAR, Q.PESOS.dono + Q.PESOS.interesse + Q.PESOS.cidade, 'limiar exige dono e interesse');
  assert.equal(Q.pontuar().motivo, '0/7 pts: nada confirmado');
  // Mesmo número com 55, com ou sem o 9
  assert.deepEqual(Q.chaveFone('5521999990000'), Q.chaveFone('(21) 99999-0000'));
  assert.deepEqual(Q.chaveFone('552199990000'), { ddd: '21', fim: '99990000' });
  assert.equal(Q.chaveFone('123'), null);
});

test('rastreamento-ajuda: todos os eventos e variáveis da ponte explicados, gerador de UTM, sem travessão', () => {
  const H = require('../public/rastreamento-ajuda.js');
  const P = require('../src/ponte');
  const nossos = H.AJ_EVENTOS.map((e) => e[0]);
  for (const ev of [...P.NAVEGADOR, ...P.CONVERSAO]) assert.ok(nossos.includes(ev), `evento ${ev} na tabela`);
  const vars = H.AJ_VARS.map((v) => v[0]).join(' ');
  for (const c of P.status().checklist) for (const v of c.onde.split(/,\s*/)) if (v !== 'db') assert.ok(vars.includes(v.replace(/=1$/, '')), `variável ${v} explicada`);
  assert.equal(H.ajMontarLink({ base: 'https://x.dev', pagina: '/solicitar', origem: 'instagram', meio: 'social', campanha: 'Lançamento Janeiro!', conteudo: ' ' }),
    'https://x.dev/solicitar?utm_source=instagram&utm_medium=social&utm_campaign=lancamento-janeiro');
  assert.match(H.ajMontarLink({ base: 'https://x.dev', pagina: '/qualquer', origem: 'google', meio: 'cpc', campanha: '', conteudo: 'Vídeo 1' }), /^https:\/\/x\.dev\/\?utm_source=google&utm_medium=cpc&utm_campaign=sem-nome&utm_content=video-1$/);
  const txt = fs.readFileSync(path.join(__dirname, '..', 'public', 'rastreamento-ajuda.js'), 'utf8');
  assert.doesNotMatch(txt, /[\u2013\u2014]/, 'sem travessão');
  assert.doesNotMatch(txt, /\bIA\b|Gemini/, 'produto é "assistente"');
});

test('qualificacao: conversa marca, ponte desligada simula, sem consentimento sem hash, desfazer não reenvia, só admin', { skip: !URL_BANCO && 'defina TEST_DATABASE_URL' }, async () => {
  Object.assign(process.env, { SESSION_SECRET: 'x'.repeat(40), ADMIN_EMAIL: 'admin@teste.dev', ADMIN_SENHA: 'senha-admin-123', LOGIN_POR_MINUTO: '1000', GEMINI_API_KEY: 'simulado', AGRUPAR_MS: '0' });
  const db = require('../src/db');
  const A = require('../src/auth');
  const P = require('../src/ponte');
  const motor = require('../src/motor');
  await db.garantirSchema();
  await db.q('DROP TABLE IF EXISTS ponte_fila, origens');
  await db.q('TRUNCATE parceiros, academias, login_falhas, solicitacoes, leads RESTART IDENTITY CASCADE');
  for (const m of ['2026-12-31-rastreamento.sql', '2026-12-31-qualificacao.sql']) await db.q(fs.readFileSync(path.join(__dirname, '..', 'db', 'migracoes', m), 'utf8'));
  const app = require('../src/app');
  const srv = app.listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  const cliente = () => {
    let cookie = '';
    return async (metodo, url, corpo) => {
      const r = await fetch(base + url, { method: metodo, headers: { 'Content-Type': 'application/json', cookie }, body: corpo ? JSON.stringify(corpo) : undefined });
      for (const sc of r.headers.getSetCookie()) cookie = [cookie, sc.split(';')[0]].filter(Boolean).join('; ');
      return { status: r.status, j: await r.json().catch(() => null) };
    };
  };
  let rede = 0;
  P._usarFetch(async () => { rede++; return { ok: true, status: 200, json: async () => ({ events_received: 1 }) }; });
  try {
    const adm = cliente();
    assert.equal((await adm('POST', '/api/login', { email: 'admin@teste.dev', senha: 'senha-admin-123' })).status, 200);
    const dono = await db.q1(`INSERT INTO parceiros (nome, email, senha_hash, papel) VALUES ('Dono', 'dono@q.dev', $1, 'academia') RETURNING id`, [await A.hashSenha('senha-dono-1')]);
    const casa = await db.q1("INSERT INTO academias (parceiro_id, nome, instancia, webhook_token) VALUES ($1, 'MeuZapi vendas', 'inst-v', 'tok-v') RETURNING *", [dono.id]);
    const outra = await db.q1("INSERT INTO academias (parceiro_id, nome, instancia, webhook_token) VALUES ($1, 'Cliente', 'inst-c', 'tok-c') RETURNING *", [dono.id]);
    await db.q('UPDATE parceiros SET academia_id = $2 WHERE id = $1', [dono.id, outra.id]).catch(() => {});
    await db.salvarAjuste('vendas_academia_id', String(casa.id));
    Q._zerarCache();
    const pedido = async (zap, consent) => {
      const s = await db.q1(`INSERT INTO solicitacoes (academia, responsavel, whatsapp, email, cidade, alunos) VALUES ('Acad', 'Bia Lima', $1, 'bia@x.com', 'Niterói, RJ', 0) RETURNING id`, [zap]);
      await db.q(`INSERT INTO origens (produto, solicitacao_id, evento_id, consentimento_ads, consentimento_contato, fbc, fbp) VALUES ('meuzapi', $1, $2, $3, $4, 'fb.1.1700000000000.IwARx', 'fb.1.1.2')`,
        [s.id, `ev-${s.id}`, consent.ads, consent.contato]);
      return s.id;
    };
    let n = 0;
    const fala = (ac, tel, texto) => motor.processarEntrada(ac, { telefone: tel, nome: 'Bia', texto, wa_id: `w${++n}` });
    const sol = (id) => db.q1('SELECT * FROM solicitacoes WHERE id = $1', [id]);
    const fila = (id) => db.q("SELECT destino, status, payload FROM ponte_fila WHERE evento = 'LeadQualificado' AND evento_id = $1 ORDER BY destino", [`qualificado-${id}`]);

    // 1) Com a caixa do pedido marcada, ponte desligada: qualifica só quando a conversa confirma; simula com hash, nada sai
    const s1 = await pedido('(21) 99999-0000', { ads: false, contato: true });
    assert.equal((await fala(casa, '5521999990000', 'oi, quanto custa?')).status, 'academia_inativa');
    assert.equal((await sol(s1)).qualificado_em, null, 'curioso não qualifica');
    await fala(outra, '5521999990000', 'sou a dona, temos 120 alunos e quero testar');
    assert.equal((await sol(s1)).qualificado_em, null, 'conversa de outra academia não conta');
    await fala(casa, '5521999990000', 'sou a dona, temos 120 alunos e quero testar');
    const q1 = await sol(s1);
    assert.ok(q1.qualificado_em);
    assert.deepEqual([q1.qualificado_auto, q1.qualificado_pontos, q1.qualificado_criterios], [true, 9, ['dono', 'interesse', 'porte', 'cidade']]);
    assert.match(q1.qualificado_motivo, /dono\/gestor/);
    const f1 = await fila(s1);
    assert.deepEqual(f1.map((f) => [f.destino, f.status]), [['google', 'simulado'], ['meta', 'simulado']], 'ponte desligada: só simula');
    assert.match(f1[1].payload.user_data.em[0], /^[0-9a-f]{64}$/, 'com a caixa: e-mail em hash');
    assert.equal(f1[1].payload.action_source, 'system_generated');
    assert.equal(rede, 0, 'ponte desligada não envia');

    // 2) Sem consentimento nenhum: marca, mas nada é montado (sem hash). Só cookie de anúncios: sem e-mail nem WhatsApp.
    const s2 = await pedido('11988887777', { ads: false, contato: false });
    await fala(casa, '5511988887777', 'Sou o gestor da academia aqui em Osasco, tenho 80 alunos. Qual o valor?');
    assert.ok((await sol(s2)).qualificado_em);
    assert.deepEqual((await fila(s2)).map((f) => [f.status, f.payload]), [['sem_consentimento', null], ['sem_consentimento', null]]);
    const s3 = await pedido('11977776666', { ads: true, contato: false });
    await fala(casa, '551177776666', 'sou dono do box, 60 alunos, quero uma demonstração');
    const m3 = (await fila(s3)).find((f) => f.destino === 'meta').payload.user_data;
    assert.ok(m3.fbc && !m3.em && !m3.ph, 'só cookie: fbc sim, e-mail e telefone não (número sem o 9 casou)');

    // 3) Ponte ligada e com consentimento: envia uma vez. Desfazer não reenvia; assistente não remarca; remarcar à mão = duplicado.
    Object.assign(process.env, { META_PIXEL_ID: '123456789012345', META_CAPI_TOKEN: 'tok-teste', PONTE_POLITICA_OK: '1' });
    const s4 = await pedido('31966665555', { ads: true, contato: true });
    await fala(casa, '5531966665555', 'sou a proprietária, 200 alunos, quero ver o preço');
    assert.equal((await fila(s4)).find((f) => f.destino === 'meta').status, 'enviado');
    assert.equal(rede, 1);
    const d = await adm('POST', `/api/qualificacao/${s4}/desfazer`);
    assert.equal(d.status, 200);
    assert.deepEqual([d.j.qualificado_em, d.j.qualificado_auto, !!d.j.qualificado_desfeito_em], [null, false, true]);
    await fala(casa, '5531966665555', 'e qual horário vocês podem me ligar?');
    assert.equal((await sol(s4)).qualificado_em, null, 'depois de desfeito o assistente não marca de novo');
    assert.equal((await adm('PATCH', `/api/solicitacoes/${s4}`, { qualificado: true })).status, 200);
    assert.equal(rede, 1, 'desfazer e remarcar não reenviam (mesmo event_id)');
    assert.equal((await db.q1("SELECT count(*)::int AS n FROM ponte_fila WHERE evento_id = $1 AND destino = 'meta'", [`qualificado-${s4}`])).n, 1);

    // 4) Só admin: dono de academia e visitante não desfazem; entrada inválida
    const dn = cliente();
    assert.equal((await dn('POST', '/api/login', { email: 'dono@q.dev', senha: 'senha-dono-1' })).status, 200);
    assert.equal((await dn('POST', `/api/qualificacao/${s1}/desfazer`)).status, 403);
    assert.equal((await cliente()('POST', `/api/qualificacao/${s1}/desfazer`)).status, 401);
    assert.equal((await adm('POST', '/api/qualificacao/1x/desfazer')).status, 404);
    assert.ok((await sol(s1)).qualificado_em, 'dono não desfez');
    const lista = (await adm('GET', '/api/solicitacoes')).j;
    assert.ok((lista.solicitacoes || lista).some((s) => s.qualificado_auto && s.qualificado_motivo), 'admin vê o motivo no pedido');
  } finally {
    P._usarFetch((...a) => fetch(...a));
    for (const k of ['META_PIXEL_ID', 'META_CAPI_TOKEN', 'PONTE_POLITICA_OK', 'AGRUPAR_MS']) delete process.env[k];
    srv.close();
    await db.q("DELETE FROM ajustes WHERE chave = 'vendas_academia_id'");
    await db.q('DROP TABLE IF EXISTS ponte_fila, origens');
    await db.q(`ALTER TABLE solicitacoes DROP COLUMN IF EXISTS email, DROP COLUMN IF EXISTS qualificado_em, DROP COLUMN IF EXISTS fechou_em, DROP COLUMN IF EXISTS ultimo_contato_em,
      DROP COLUMN IF EXISTS qualificado_auto, DROP COLUMN IF EXISTS qualificado_motivo, DROP COLUMN IF EXISTS qualificado_criterios, DROP COLUMN IF EXISTS qualificado_pontos, DROP COLUMN IF EXISTS qualificado_desfeito_em`);
  }
});
