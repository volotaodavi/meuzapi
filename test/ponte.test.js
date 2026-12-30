// Ponte de sinal (Meta CAPI / Google Ads): hash oficial, payloads, deduplicação, ponte desligada sem rede, ligada com mock,
// origem do lead, etapas offline, CSV, públicos e permissão (só admin). Banco: TEST_DATABASE_URL.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const URL_BANCO = process.env.TEST_DATABASE_URL;
if (URL_BANCO) process.env.DATABASE_URL = URL_BANCO;
const D = require('../src/ponte-dados');
const P = require('../src/ponte');

const VARS = ['META_PIXEL_ID', 'META_CAPI_TOKEN', 'META_TEST_EVENT_CODE', 'GOOGLE_ADS_CLIENTE_ID', 'GOOGLE_ADS_DEV_TOKEN', 'GOOGLE_ADS_OAUTH_CLIENT_ID',
  'GOOGLE_ADS_OAUTH_SECRET', 'GOOGLE_ADS_OAUTH_REFRESH', 'GOOGLE_ADS_ACAO_LEAD', 'GOOGLE_ADS_ACAO_CLIENTE', 'GOOGLE_ADS_TAG_ID', 'PONTE_DESLIGADA', 'META_PIXEL_NAVEGADOR', 'PONTE_POLITICA_OK'];
const limparVars = () => { for (const k of VARS) delete process.env[k]; };
limparVars();

test('ponte: hash igual aos exemplos do doc da Meta', () => {
  // developers.facebook.com/docs/marketing-api/conversions-api/parameters/customer-information-parameters
  assert.equal(D.sha(D.emailMeta('  John_Smith@gmail.com ')), '62a14e44f765419d10fea99367361a727c12365e2520f32218d505ed9aa0f62f');
  assert.equal(D.telefone('(650)555-1212', '1'), '16505551212');
  assert.equal(D.sha(D.telefone('(650)555-1212', '1')), 'e323ec626319ca94ee8bff2e4c87cf613be6ea19919ed1364124e16807ab3176');
  assert.equal(D.sha(D.partesNome('Mary').fn), '6915771be1c5aa0c886870b6951b03d7eafc121fea0e80a5ea83beb7c449f4ec');
  assert.equal(D.sha(D.partesNome('Valéry').fn), '08e1996b5dd49e62a4b4c010d44e4345592a863bb9f8e3976219bac29417149c');
  // Brasil: DDD + número ganha 55; zero à esquerda sai
  assert.equal(D.telefone('(21) 99999-0000'), '5521999990000');
  assert.equal(D.telefone('021 3333-4444'), '552133334444');
  assert.equal(D.telefone('+55 21 99999-0000'), '5521999990000');
  assert.deepEqual(D.cidadeUf('Maricá, RJ'), { ct: 'marica', st: 'rj' });
  assert.deepEqual(D.partesNome('Ana Maria da Silva'), { fn: 'ana', ln: 'silva' });
  const u = D.userDataMeta({ email: 'A@B.com', telefone: '21999990000', nome: 'Ana Souza', cidade: 'Niterói - RJ', fbc: 'fb.1.1700000000000.abcdefghij' });
  assert.deepEqual(Object.keys(u).sort(), ['country', 'ct', 'em', 'fbc', 'fn', 'ln', 'ph', 'st']);
  assert.equal(u.em[0], D.sha('a@b.com'));
  assert.equal(u.fbc, 'fb.1.1700000000000.abcdefghij', 'fbc não leva hash');
});

test('ponte: normalização do Google e fbc', () => {
  assert.equal(D.emailGoogle(' Jane.Doe+promo@GMail.com '), 'janedoe@gmail.com');
  assert.equal(D.emailGoogle('jane.doe+x@empresa.com'), 'jane.doe+x@empresa.com', 'regra do ponto/+ só no gmail');
  assert.equal(D.telefoneE164('(21) 99999-0000'), '+5521999990000');
  assert.equal(D.fbcDe('IwAR2F4-dbP0l7Mn1IawQQ', 1554763741205), 'fb.1.1554763741205.IwAR2F4-dbP0l7Mn1IawQQ');
  assert.equal(D.fbcDe('<script>'), null);
  const o = D.lerOrigem({ id: 'abc-12345678', o: { p: { s: 'facebook', c: 'Campanha <b>', e: '/?x=1', t: Date.now() }, u: { s: 'ig' }, fbclid: 'x'.repeat(20), gclid: 'curto' } });
  assert.equal(o.evento_id, 'abc-12345678');
  assert.deepEqual(o.primeiro.e, '/');
  assert.equal(o.primeiro.c, 'Campanha b', 'sem < >');
  assert.equal(o.gclid, null, 'clid fora do formato é ignorado');
  assert.match(D.lerOrigem({ id: 'x' }).evento_id, /^[0-9a-f-]{36}$/, 'id inválido vira uuid do servidor');
});

test('ponte: payloads Meta e Google', () => {
  const lead = P.payloadMeta({ evento: 'Lead', eventoId: 'ev-1', quando: 1700000000000, url: 'https://x/solicitar', userData: { em: ['h'] }, ua: 'Mozilla' });
  assert.deepEqual(lead, { event_name: 'Lead', event_time: 1700000000, event_id: 'ev-1', action_source: 'website', user_data: { em: ['h'], client_user_agent: 'Mozilla' }, event_source_url: 'https://x/solicitar' });
  const cli = P.payloadMeta({ evento: 'Purchase', eventoId: 'cliente-9', userData: { em: ['h'] }, valor: 197 });
  assert.equal(cli.action_source, 'system_generated');
  assert.deepEqual(cli.custom_data, { value: 197, currency: 'BRL' });
  process.env.GOOGLE_ADS_CLIENTE_ID = '123-456-7890'; process.env.GOOGLE_ADS_ACAO_CLIENTE = '555';
  const g = P.payloadGoogle({ evento: 'Purchase', eventoId: 'cliente-9', quando: Date.UTC(2026, 11, 30, 15, 0, 0), clique: { gclid: 'G'.repeat(20), em: Date.now() }, email: 'a@gmail.com', telefone: '21999990000', valor: 197 });
  assert.equal(g.conversionAction, 'customers/1234567890/conversionActions/555');
  assert.equal(g.conversionDateTime, '2026-12-30 12:00:00-03:00');
  assert.equal(g.gclid, 'G'.repeat(20));
  assert.equal(g.userIdentifiers.length, 2);
  assert.deepEqual([g.conversionValue, g.currencyCode, g.orderId], [197, 'BRL', 'cliente-9']);
  const braid = P.payloadGoogle({ evento: 'Lead', eventoId: 'e', clique: { wbraid: 'W'.repeat(20) }, email: 'a@b.com' });
  assert.equal(braid.userIdentifiers, undefined, 'wbraid sem gclid: Google ignora identificadores');
  const velho = P.payloadGoogle({ evento: 'Lead', eventoId: 'e', clique: { gclid: 'G'.repeat(20), em: Date.now() - 100 * 864e5 }, email: 'a@b.com' });
  assert.equal(velho.gclid, undefined, 'clique com mais de 90 dias');
  assert.equal(P.payloadGoogle({ evento: 'Lead', eventoId: 'e' }), null, 'nada para casar');
  limparVars();
});

test('ponte: status e envio com mock (token fora da URL, IP só no envio)', async () => {
  assert.equal(P.status().meta, 'aguardando ID');
  assert.equal(P.configPublica().aviso, false, 'sem ID: nenhum aviso');
  process.env.META_PIXEL_ID = '1234567890';
  process.env.META_CAPI_TOKEN = 'tok-secreto';
  assert.equal(P.status().meta, 'aguardando jurídico', 'sem PONTE_POLITICA_OK nada liga');
  assert.equal(P.metaLigada(), false);
  delete process.env.META_CAPI_TOKEN; process.env.PONTE_POLITICA_OK = '1';
  assert.equal(P.status().meta, 'incompleta');
  process.env.META_CAPI_TOKEN = 'tok-secreto'; process.env.META_TEST_EVENT_CODE = 'TEST123';
  assert.equal(P.status().meta, 'ligada (modo teste)');
  assert.equal(P.configPublica().pixel, null, 'pixel no navegador só com META_PIXEL_NAVEGADOR=1');
  assert.ok(!JSON.stringify(P.configPublica()).includes('tok-secreto'));
  const chamadas = [];
  P._usarFetch(async (url, op) => { chamadas.push({ url, corpo: JSON.parse(op.body) }); return { ok: true, status: 200, json: async () => ({ events_received: 1 }) }; });
  const ev = P.payloadMeta({ evento: 'Lead', eventoId: 'ev-2', url: 'https://x/solicitar', userData: { em: ['h'] } });
  const r = await P.enviarMeta(ev, { ip: '200.1.2.3', ua: 'Mozilla/5.0' });
  assert.equal(r.ok, true);
  assert.equal(chamadas[0].url, 'https://graph.facebook.com/v24.0/1234567890/events');
  assert.equal(chamadas[0].corpo.test_event_code, 'TEST123');
  assert.equal(chamadas[0].corpo.access_token, 'tok-secreto');
  assert.equal(chamadas[0].corpo.data[0].user_data.client_ip_address, '200.1.2.3');
  assert.equal(ev.user_data.client_ip_address, undefined, 'payload original sem IP');
  assert.equal((await P.enviarMeta({ ...ev, event_time: Math.floor(Date.now() / 1000) - 8 * 86400 }, { ua: 'x' })).final, true, '7 dias: Meta recusa');
  process.env.PONTE_DESLIGADA = '1';
  assert.equal(P.status().meta, 'desligada');
  limparVars();
  P._usarFetch((...a) => fetch(...a));
});

test('ponte: lead, simulação, dedup, etapas, CSV, públicos e permissão', { skip: !URL_BANCO && 'defina TEST_DATABASE_URL' }, async () => {
  Object.assign(process.env, { DATABASE_URL: URL_BANCO, SESSION_SECRET: 'x'.repeat(40), ADMIN_EMAIL: 'admin@teste.dev', ADMIN_SENHA: 'senha-admin-123', LOGIN_POR_MINUTO: '1000', GEMINI_API_KEY: 'simulado' });
  const db = require('../src/db');
  const A = require('../src/auth');
  await db.garantirSchema();
  await db.q('DROP TABLE IF EXISTS ponte_fila, origens');
  await db.q('ALTER TABLE solicitacoes DROP COLUMN IF EXISTS email, DROP COLUMN IF EXISTS qualificado_em, DROP COLUMN IF EXISTS fechou_em');
  await db.q('TRUNCATE parceiros, academias, login_falhas, solicitacoes RESTART IDENTITY CASCADE');
  const app = require('../src/app');
  const srv = app.listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  const NAV = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36';
  const cliente = (extra = '') => {
    let cookie = extra;
    const f = async (metodo, url, corpo) => {
      const r = await fetch(base + url, { method: metodo, headers: { 'Content-Type': 'application/json', 'User-Agent': NAV, cookie }, body: corpo ? JSON.stringify(corpo) : undefined });
      for (const sc of r.headers.getSetCookie()) { const [kv] = sc.split(';'); const k = kv.split('=')[0]; cookie = [...cookie.split('; ').filter((x) => x && !x.startsWith(`${k}=`)), kv].join('; '); }
      const txt = await r.text();
      let j = null; try { j = JSON.parse(txt); } catch { /* csv */ }
      return { status: r.status, j, txt, h: r.headers };
    };
    f.cookie = () => cookie;
    return f;
  };
  let rede = 0;
  P._usarFetch(async () => { rede++; return { ok: true, status: 200, json: async () => ({ events_received: 1 }) }; });
  const pedido = (extra = {}) => ({ academia: 'Acad Teste', responsavel: 'Ana Souza', email: 'Ana@Exemplo.com', whatsapp: '(21) 99999-0000', cidade: 'Maricá, RJ', alunos: 200, atendentes: 2, aceite: 'sim', ...extra });
  const sinal = (id, o = {}) => ({ id, o: { p: { s: 'facebook', m: 'paid', c: 'lancamento', ct: 'video1', e: '/', t: Date.now() - 864e5 }, u: { s: 'instagram', c: 'remarketing', e: '/solicitar', t: Date.now() }, fbclid: 'IwAR' + 'a'.repeat(20), gclid: 'Cj0' + 'g'.repeat(20), tc: Date.now() - 864e5, ...o } });
  try {
    const adm = cliente();
    assert.equal((await adm('POST', '/api/login', { email: 'admin@teste.dev', senha: 'senha-admin-123' })).status, 200);
    // Sem migração: pedido funciona como antes e o painel avisa
    assert.equal((await cliente()('POST', '/api/solicitacao', pedido({ whatsapp: '21988887777' }))).status, 201);
    assert.equal((await adm('GET', '/api/ponte/painel')).j.sem_tabela, true);
    // E-mail e nome agora são obrigatórios
    assert.equal((await cliente()('POST', '/api/solicitacao', pedido({ email: 'sem-arroba', whatsapp: '21977776666' }))).status, 400);

    for (const m of ['2026-12-30-eventos.sql', '2026-12-31-rastreamento.sql']) await db.q(fs.readFileSync(path.join(__dirname, '..', 'db', 'migracoes', m), 'utf8'));

    // 1) Sem aceite de anúncios: origem gravada, evento "sem_consentimento", nada sai para a rede
    assert.equal((await cliente()('POST', '/api/solicitacao', pedido({ sinal: sinal('lead-sem-aceite-1') }))).status, 201);
    const s1 = await db.q1("SELECT * FROM solicitacoes WHERE email = 'ana@exemplo.com'");
    assert.equal(s1.responsavel, 'Ana Souza');
    const o1 = await db.q1('SELECT * FROM origens WHERE solicitacao_id = $1', [s1.id]);
    assert.deepEqual([o1.primeiro.s, o1.primeiro.c, o1.ultimo.s, o1.ultimo.c, o1.primeiro.ct], ['facebook', 'lancamento', 'instagram', 'remarketing', 'video1']);
    assert.match(o1.fbc, /^fb\.1\.\d{13}\.IwARa+$/, 'fbc derivado do fbclid');
    assert.equal(o1.consentimento_ads, false);
    assert.match(o1.visita, /^[0-9a-f]{16}$/, 'id da visita do Rastro');
    const f1 = await db.q('SELECT destino, evento, status, payload FROM ponte_fila WHERE origem_id = $1 ORDER BY destino', [o1.id]);
    assert.deepEqual(f1.map((f) => [f.destino, f.evento, f.status]), [['google', 'Lead', 'sem_consentimento'], ['meta', 'Lead', 'sem_consentimento']]);
    assert.equal(rede, 0);

    // 2) Com aceite, ponte desligada: simulação com payload exato, sem rede, sem IP nem user agent gravados
    const vis = cliente();
    assert.equal((await vis('POST', '/api/sinal/consentimento', { ads: true, fbclid: 'IwAR' + 'b'.repeat(20) })).status, 204);
    assert.match(vis.cookie(), /mz_ads=1/); assert.match(vis.cookie(), /_fbp=fb\.1\./); assert.match(vis.cookie(), /_fbc=fb\.1\.\d+\.IwARb+/); assert.match(vis.cookie(), /mz_id=[0-9a-f]{32}/);
    assert.equal((await vis('POST', '/api/solicitacao', pedido({ email: 'bia@gmail.com', responsavel: 'Bia Lima', whatsapp: '21966665555', sinal: sinal('lead-com-aceite-1') }))).status, 201);
    const f2 = await db.q("SELECT destino, status, payload FROM ponte_fila WHERE evento_id = 'lead-com-aceite-1' ORDER BY destino");
    assert.deepEqual(f2.map((f) => f.status), ['simulado', 'simulado']);
    const pm = f2[1].payload;
    assert.equal(pm.event_id, 'lead-com-aceite-1');
    assert.equal(pm.user_data.em[0], D.sha('bia@gmail.com'));
    assert.match(pm.user_data.fbp, /^fb\.1\./);
    assert.match(pm.user_data.fbc, /IwARb+$/, 'fbc do cookie primário');
    assert.equal(pm.user_data.external_id[0].length, 64);
    assert.ok(!JSON.stringify(await db.q('SELECT payload FROM ponte_fila')).match(/client_ip|client_user_agent|Android 14/), 'IP e UA nunca gravados');
    assert.equal(f2[0].payload.gclid, 'Cj0' + 'g'.repeat(20));
    assert.equal(rede, 0, 'ponte desligada não chama a rede');

    // 3) Eventos de intenção do navegador: sem aceite → nada; com aceite → simulado; mesmo event_id → um só
    const antes = (await db.q1('SELECT count(*)::int AS n FROM ponte_fila')).n;
    assert.equal((await cliente()('POST', '/api/sinal', { n: 'PageView', id: 'pv-00000001', c: '/' })).status, 204);
    assert.equal((await db.q1('SELECT count(*)::int AS n FROM ponte_fila')).n, antes, 'sem aceite não grava');
    assert.equal((await vis('POST', '/api/sinal', { n: 'Inventado', id: 'pv-00000002', c: '/' })).status, 400);
    for (let i = 0; i < 2; i++) assert.equal((await vis('POST', '/api/sinal', { n: 'VisitaEngajada', id: 've-00000001', c: '/', g: 'rolou75' })).status, 204);
    const ve = await db.q("SELECT * FROM ponte_fila WHERE evento_id = 've-00000001'");
    assert.equal(ve.length, 1, 'deduplicado por event_id');
    assert.deepEqual([ve[0].destino, ve[0].payload.custom_data.gatilho, ve[0].payload.event_source_url], ['meta', 'rolou75', `${base}/`]);

    // 4) Ponte LIGADA (mock): envia na hora com IP e UA; guarda sem eles
    Object.assign(process.env, { META_PIXEL_ID: '1234567890', META_CAPI_TOKEN: 'tok-secreto', PONTE_POLITICA_OK: '1' });
    const enviados = [];
    P._usarFetch(async (url, op) => { rede++; enviados.push({ url, corpo: JSON.parse(op.body) }); return { ok: true, status: 200, json: async () => ({ events_received: 1 }) }; });
    assert.equal((await vis('POST', '/api/sinal', { n: 'Contact', id: 'ct-00000001', c: '/' })).status, 204);
    assert.equal(enviados.length, 1);
    assert.equal(enviados[0].corpo.data[0].event_name, 'Contact');
    assert.equal(enviados[0].corpo.data[0].user_data.client_user_agent, NAV);
    assert.ok(enviados[0].corpo.data[0].user_data.client_ip_address, 'IP vai no envio');
    const ct = await db.q1("SELECT status, payload FROM ponte_fila WHERE evento_id = 'ct-00000001'");
    assert.equal(ct.status, 'enviado');
    assert.equal(ct.payload.user_data.client_user_agent, undefined, 'UA sai do payload depois do envio');
    // Falha de rede → fica na fila e o reenvio (VPS) manda depois
    P._usarFetch(async () => { throw new Error('rede caiu'); });
    assert.equal((await vis('POST', '/api/sinal', { n: 'Contact', id: 'ct-00000002', c: '/' })).status, 204);
    assert.equal((await db.q1("SELECT status FROM ponte_fila WHERE evento_id = 'ct-00000002'")).status, 'pendente');
    P._usarFetch(async (url, op) => { enviados.push({ url, corpo: JSON.parse(op.body) }); return { ok: true, status: 200, json: async () => ({ events_received: 1 }) }; });
    await db.q("UPDATE ponte_fila SET proxima_em = now() WHERE evento_id = 'ct-00000002'");
    process.env.INFRA_KEY = 'chave-infra-teste-123';
    assert.equal((await fetch(`${base}/api/infra/ponte`, { method: 'POST', headers: { 'x-infra-key': 'errada' } })).status, 401);
    const re = await fetch(`${base}/api/infra/ponte`, { method: 'POST', headers: { 'x-infra-key': 'chave-infra-teste-123' } }).then((r) => r.json());
    assert.equal(re.enviado, 1);

    // 5) Etapas no painel: qualificado e cliente (com valor), sem duplicar
    const s2 = await db.q1("SELECT id FROM solicitacoes WHERE email = 'bia@gmail.com'");
    assert.equal((await adm('PATCH', `/api/solicitacoes/${s2.id}`, { qualificado: true })).status, 200);
    assert.equal((await adm('PATCH', `/api/solicitacoes/${s2.id}`, { status: 'fechou' })).status, 200);
    assert.equal((await db.q1("SELECT count(*)::int AS n FROM ponte_fila WHERE evento = 'Purchase'")).n, 0, 'cliente sem valor final não sai (valor errado ficaria para sempre)');
    assert.equal((await adm('PATCH', `/api/solicitacoes/${s2.id}`, { preco_final: 197 })).status, 200);
    assert.equal((await adm('PATCH', `/api/solicitacoes/${s2.id}`, { notas: 'pagou' })).status, 200);
    const etapas = await db.q("SELECT destino, evento, status, payload FROM ponte_fila WHERE evento_id IN ($1, $2) ORDER BY evento, destino", [`qualificado-${s2.id}`, `cliente-${s2.id}`]);
    assert.deepEqual(etapas.map((e) => [e.evento, e.destino]), [['LeadQualificado', 'google'], ['LeadQualificado', 'meta'], ['Purchase', 'google'], ['Purchase', 'meta']]);
    const compra = etapas.find((e) => e.evento === 'Purchase' && e.destino === 'meta');
    assert.equal(compra.status, 'enviado');
    assert.deepEqual(compra.payload.custom_data, { value: 197, currency: 'BRL' });
    assert.equal(compra.payload.action_source, 'system_generated');
    const gc = etapas.find((e) => e.evento === 'Purchase' && e.destino === 'google');
    assert.equal(gc.status, 'simulado', 'Google API sem variáveis: simulado');
    assert.equal(gc.payload.consent.adUserData, 'GRANTED', 'aceitou');
    assert.equal(f1[0].payload.consent.adUserData, 'DENIED', 'sem aceite nunca diz GRANTED');
    const sx = await db.q1('SELECT qualificado_em, fechou_em FROM solicitacoes WHERE id = $1', [s2.id]);
    assert.ok(sx.qualificado_em && sx.fechou_em);
    limparVars();

    // 6) CSV do Google e públicos (só quem aceitou)
    const csvG = await adm('GET', '/api/ponte/google.csv');
    assert.equal(csvG.status, 200);
    const lg = csvG.txt.trim().split('\n');
    assert.equal(lg[0], 'Parameters:TimeZone=-0300');
    assert.equal(lg[1], 'Google Click ID,Conversion Name,Conversion Time,Conversion Value,Conversion Currency,Email,Phone Number');
    assert.ok(lg.some((l) => l.startsWith(`Cj0${'g'.repeat(20)},Cliente MeuZapi,`) && l.includes(',197,BRL,')), 'cliente com valor');
    assert.ok(!csvG.txt.includes('bia@gmail.com'), 'só hash');
    assert.ok(lg.every((l) => !l.includes(D.sha('ana@exemplo.com'))), 'lead sem aceite não entra');
    const pubM = await adm('GET', '/api/ponte/publico.csv?lista=clientes&destino=meta');
    assert.deepEqual(pubM.txt.trim().split('\n').map((l) => l.split(',')[0]), ['email', D.sha('bia@gmail.com')]);
    const pubG = await adm('GET', '/api/ponte/publico.csv?lista=exclusao&destino=google');
    assert.equal(pubG.txt.trim().split('\n')[1].split(',')[0], D.sha('bia@gmail.com'));
    assert.equal((await adm('POST', '/api/ponte/publico/clientes')).j.simulado, true);

    // 7) Gymates: cadastro vira CompleteRegistration com origem
    const [ac] = await db.q("INSERT INTO academias (parceiro_id, nome, instancia, webhook_token, handle) VALUES (1, 'Acad Um', 'i1', 't1', 'acadum') RETURNING id");
    assert.equal((await adm('POST', `/api/academias/${ac.id}/xp/ativo`, { ativo: true })).status, 200);
    assert.equal((await vis('POST', '/api/xp/cadastro', { academia: 'acadum', nome: 'Caio', email: 'caio@t.dev', senha: '12345678', peso: 70, aceite: true, sinal: sinal('cad-00000001') })).status, 200);
    const cad = await db.q1("SELECT o.produto, o.academia_id, f.status FROM ponte_fila f JOIN origens o ON o.id = f.origem_id WHERE f.evento = 'CompleteRegistration' AND f.destino = 'meta'");
    assert.deepEqual([cad.produto, cad.academia_id, cad.status], ['gymates', ac.id, 'simulado']);

    // 8) Painel: atribuição, qualidade, status. Só admin geral.
    const pn = (await adm('GET', '/api/ponte/painel?dias=30&modelo=ultimo')).j;
    assert.equal(pn.status.meta, 'aguardando ID');
    assert.equal(pn.status.checklist[0].ok, true, 'migração aplicada');
    const ig = pn.atribuicao.find((a) => a.origem === 'instagram' && a.campanha === 'remarketing');
    assert.deepEqual([ig.leads, ig.qualificados, ig.clientes, ig.receita_mensal], [2, 1, 1, 197]);
    assert.ok((await adm('GET', '/api/ponte/painel?modelo=primeiro')).j.atribuicao.some((a) => a.origem === 'facebook' && a.anuncio === 'video1'));
    assert.deepEqual([pn.qualidade.total, pn.qualidade.email, pn.qualidade.fbc, pn.qualidade.gclid, pn.qualidade.consentiu], [3, 3, 3, 3, 2]);
    await db.q(`INSERT INTO parceiros (nome, email, senha_hash, papel, academia_id) VALUES ('Dono Um', 'dono@t.dev', $1, 'academia', $2)`, [await A.hashSenha('senha-dono-1'), ac.id]);
    const dono = cliente();
    assert.equal((await dono('POST', '/api/login', { email: 'dono@t.dev', senha: 'senha-dono-1' })).status, 200);
    for (const u of ['/api/ponte/painel', '/api/ponte/google.csv', '/api/ponte/publico.csv?lista=leads']) assert.equal((await dono('GET', u)).status, 403, `dono não vê ${u}`);
    assert.equal((await cliente()('GET', '/api/ponte/painel')).status, 401);
    assert.ok(!(await cliente()('GET', '/api/sinal/config')).txt.includes('tok'), 'config pública sem token');
  } finally {
    P._usarFetch((...a) => fetch(...a));
    limparVars(); delete process.env.INFRA_KEY;
    srv.close();
    // Volta o banco de teste ao schema base (as migrações não fazem parte do schema.sql)
    await db.q('DROP TABLE IF EXISTS ponte_fila, origens, eventos');
    await db.q('ALTER TABLE solicitacoes DROP COLUMN IF EXISTS email, DROP COLUMN IF EXISTS qualificado_em, DROP COLUMN IF EXISTS fechou_em');
  }
});
