// Painel espelho dos Gerenciadores: critérios de aceite da espec (docs/equipe/estudos/painel-espelho.md § 7) que dão para
// automatizar. Unidade: leitores Meta/Google com mock, colunas em traço, regras do Diagnóstico, período e link.
// Integração (TEST_DATABASE_URL): lead nas 3 abas, etapas, totais x count(*), Eventos (dedup e % e-mail), Orgânico por Reel,
// com e sem a migração nova, só admin.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const URL_BANCO = process.env.TEST_DATABASE_URL;
if (URL_BANCO) process.env.DATABASE_URL = URL_BANCO;
global.esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const E = require('../public/espelho');
const H = require('../public/rastreamento-ajuda');
const API = require('../src/espelho-api');
const { diagnosticar } = require('../src/espelho-diag');
const D = require('../src/ponte-dados');
const R = require('../src/rastro');

const VARS = ['META_ADS_TOKEN', 'META_AD_ACCOUNT', 'PONTE_POLITICA_OK', 'PONTE_DESLIGADA', 'META_PIXEL_ID', 'META_CAPI_TOKEN', 'GOOGLE_ADS_CLIENTE_ID', 'GOOGLE_ADS_DEV_TOKEN',
  'GOOGLE_ADS_OAUTH_CLIENT_ID', 'GOOGLE_ADS_OAUTH_SECRET', 'GOOGLE_ADS_OAUTH_REFRESH', 'IG_TOKEN'];
for (const k of VARS) delete process.env[k];
const resp = (j, ok = true) => ({ ok, status: ok ? 200 : 400, json: async () => j });

test('espelho: leitores desligados sem chave; Meta e Google com mock', async () => {
  assert.equal(await API.lerMeta({ nivel: 'campanha', desde: '2026-12-01', ate: '2026-12-07' }), null, 'sem META_ADS_TOKEN: desligado');
  assert.equal(await API.lerGoogle({ nivel: 'campanha', desde: '2026-12-01', ate: '2026-12-07' }), null);
  Object.assign(process.env, { META_ADS_TOKEN: 'tok-teste', META_AD_ACCOUNT: 'act_123456' });
  assert.equal(API.metaLeitura(), false, 'sem PONTE_POLITICA_OK continua desligado');
  process.env.PONTE_POLITICA_OK = '1';
  const urls = [];
  API._usarFetch(async (u) => {
    urls.push(u);
    if (u.includes('/insights') && u.includes('level=account')) return resp({ data: [{ reach: '900', frequency: '1.5' }] });
    if (u.includes('/insights')) return resp({ data: [{ campaign_id: '111', campaign_name: 'TesteA', spend: '100.50', impressions: '2000', reach: '800', frequency: '2.5', cpm: '50.25', inline_link_clicks: '40', inline_link_click_ctr: '2', cost_per_inline_link_click: '2.51',
      actions: [{ action_type: 'lead', value: '4' }, { action_type: 'video_view', value: '500' }], cost_per_action_type: [{ action_type: 'lead', value: '25.125' }], video_thruplay_watched_actions: [{ action_type: 'video_view', value: '100' }] }] });
    return resp({ data: [{ id: '111', effective_status: 'ACTIVE', daily_budget: '3000' }] });
  });
  const m = await API.lerMeta({ nivel: 'campanha', desde: '2026-12-01', ate: '2026-12-07' });
  assert.equal(m.linhas.length, 1);
  const l = m.linhas[0];
  assert.deepEqual([l.id, l.nome, l.gasto, l.impressoes, l.resultados, l.lead_meta, l.orcamento, l.veiculacao], ['111', 'TesteA', 100.5, 2000, 4, 4, 30, 'Ativa']);
  assert.equal(l.video.segurou3s, 500 / 2000, 'Segurou 3 s = video_view ÷ impressions');
  assert.equal(l.video.ate_fim, 100 / 500, 'Assistiu até o fim = ThruPlay ÷ video_view');
  assert.deepEqual(m.conta, { alcance: 900, frequencia: 1.5 });
  assert.ok(urls.every((u) => u.startsWith('https://graph.facebook.com/')), 'só a Graph API');
  // Anúncio de imagem (sem video_view): colunas de vídeo em traço, nunca zero
  assert.equal(API.linhaMeta({ ad_id: '9', ad_name: 'img-x-v1', impressions: '10', actions: [] }, 'anuncio').video, null);
  // Google: GAQL e micros
  assert.match(API.gaql('campanha', '2026-12-01', '2026-12-07'), /FROM campaign WHERE segments\.date BETWEEN '2026-12-01' AND '2026-12-07'$/);
  assert.throws(() => API.gaql('campanha', "2026-12-01' OR 1=1", '2026-12-07'));
  const g = API.linhaGoogle({ campaign: { id: 77, name: 'pesquisa', status: 'ENABLED' }, campaignBudget: { amountMicros: '20000000' }, metrics: { costMicros: '15000000', impressions: '300', clicks: '9', ctr: 0.03, averageCpc: '1666666', conversions: 3 } }, 'campanha');
  assert.deepEqual([g.id, g.gasto, g.orcamento, g.ctr, g.custo_resultado, g.alcance], ['77', 15, 20, 3, 5, null]);
  for (const k of VARS) delete process.env[k];
});

test('espelho: ponte desligada → colunas 2 a 15 do Gerenciador em "-" (payload sem spend)', () => {
  const linha = { chave: 'meta|paid|111', plat: 'meta', meio: 'paid', k: '111', nome: 'TesteA', visitas: 3, leads: 1, qualificados: 0, clientes: 0, valor: 0, pouco_dado: true };
  for (const c of E.ES_COLS) if (c.b !== 'n' && !(c.k in linha)) linha[c.k] = null;
  const fechado = E.esTabelaHtml({ nivel: 'campanha', meses_roas: 12, linhas: [], totais: {}, totais_anterior: null, api: { meta: false, google: false }, gymates: 0 });
  assert.match(fechado, /mostrar colunas da Meta/, 'sem API o bloco nasce recolhido');
  E.ES.gerAberto = true;
  const html = E.esTabelaHtml({ nivel: 'campanha', meses_roas: 12, linhas: [linha], totais: { ...linha }, totais_anterior: null, api: { meta: false, google: false }, gymates: 2 });
  const tr = /<tbody><tr[^>]*>([\s\S]*?)<\/tr>/.exec(html)[1];
  const tds = tr.split('</td>').slice(0, -1);
  const g = E.ES_COLS.filter((c) => c.b !== 'c');
  assert.equal(tds.length, g.length + 1);
  const ger = g.map((c, i) => [c, tds[i + 1]]).filter(([c]) => c.b === 'g');
  assert.equal(ger.length, 14, 'colunas 2 a 15');
  for (const [c, td] of ger) assert.match(td, /<span class="es-traco">-<\/span>$/, `${c.r} em traço`);
  assert.match(tds[g.findIndex((c) => c.k === 'leads') + 1], />1$/, 'Pedidos recebidos = 1');
  assert.match(html, /pouco dado/);
  assert.match(html, /Cadastros Gymates no período: <b>2<\/b>/);
  for (const r of ['Pessoas alcançadas', 'Vezes por pessoa', 'Exibições', 'Pedidos bons', 'Custo por pedido bom', 'Retorno real (x)', 'Diferença Meta x nosso']) assert.ok(html.includes(`>${r}</th>`), r);
});

test('espelho: período, gancho, link com UTM e captura de IDs', () => {
  assert.deepEqual(E.esPeriodo('7', '2026-12-31'), { desde: '2026-12-25', ate: '2026-12-31' });
  assert.deepEqual(E.esPeriodo('ontem', '2026-12-31'), { desde: '2026-12-30', ate: '2026-12-30' });
  assert.deepEqual(E.esPeriodo('mes_passado', '2026-01-15'), { desde: '2025-12-01', ate: '2025-12-31' });
  assert.deepEqual(E.esPeriodo('mes', '2026-12-31'), { desde: '2026-12-01', ate: '2026-12-31' });
  assert.equal(E.esGancho('reel-turma15h-v1'), 'turma15h');
  assert.equal(E.esGancho('TesteA'), null);
  assert.equal(H.ajMontarLink({ base: 'https://x.dev', pagina: '/solicitar', origem: 'instagram', meio: 'dm', campanha: 'organico-202601', termo: '', conteudo: 'Reel Turma 15h' }),
    'https://x.dev/solicitar?utm_source=instagram&utm_medium=dm&utm_campaign=organico-202601&utm_content=reel-turma-15h');
  assert.ok(H.AJ_UTMS[0][1].includes('utm_term={{adset.name}}&utm_content={{ad.name}}&utm_id={{campaign.id}}&mz_cj={{adset.id}}&mz_an={{ad.id}}'));
  assert.ok(H.AJ_UTMS[1][1].includes('utm_id={campaignid}&utm_term={adgroupid}&utm_content={creative}&mz_kw={keyword}&mz_rede={network}'));
  const o = D.lerOrigem({ id: 'abcdefgh-1', o: { u: { s: 'facebook', ci: '111', cj: '222', an: '333', kw: 'sistema academia', rd: 'g' }, p: { ci: '12a' } } });
  assert.deepEqual([o.ultimo.ci, o.ultimo.cj, o.ultimo.an, o.ultimo.kw, o.ultimo.rd], ['111', '222', '333', 'sistema academia', 'g']);
  assert.equal(o.primeiro.ci, undefined, 'ID só com dígitos');
  const lote = R.validarLote(JSON.stringify({ a: 'site', e: [{ t: 'v', c: '/', u: { s: 'facebook', m: 'paid', c: 'TesteA', tm: 'ConjA', ct: 'AnuncioA', ci: '111', cj: '222', an: '333' } }] }));
  assert.deepEqual([lote.eventos[0].utm_term, lote.eventos[0].utm_content, lote.eventos[0].utm_id, lote.eventos[0].mz_an], ['ConjA', 'AnuncioA', '111', '333']);
  assert.equal(R.validarLote(JSON.stringify({ a: 'site', e: [{ t: 'v', c: '/', u: { ci: 'abc' } }] })), null, 'ID não numérico recusa o lote');
  const datas = R.validarLote(JSON.stringify({ a: 'site', e: [{ t: 'v', c: '/', u: { c: '202601-leads-donos', ct: 'zap 21 99999-8888' } }] })).eventos[0];
  assert.deepEqual([datas.utm_campaign, datas.utm_content], ['202601-leads-donos', 'zap #'], 'data no nome fica; telefone some');
});

test('espelho: Diagnóstico mostra o número do Davi que falta; pouco dado não gera linha', () => {
  const sem = diagnosticar({ conjuntos: [], sinal: { total: 0, email: 0, telefone: 0 } });
  assert.equal(sem.simulado, true);
  assert.deepEqual(sem.faltam, ['trafego_cpl_limite', 'trafego_custo_qualificado_alvo']);
  const p = sem.linhas.find((l) => l.regra === 'Pausar anúncio');
  assert.equal(p.estado, 'aguardando número do Davi');
  assert.match(p.numero, /trafego_cpl_limite/);
  assert.ok(sem.linhas.every((l) => l.numero && l.fonte), 'toda linha tem número e fonte');
  // Sinal fraco roda com nosso banco: 2 de 10 com e-mail
  const fraco = diagnosticar({ sinal: { total: 10, email: 2, telefone: 9 } }).linhas.find((l) => l.regra === 'Sinal fraco');
  assert.deepEqual([fraco.estado, fraco.numero], ['disparou', 'e-mail 20%, telefone 90% de 10 Leads']);
  // Criativo: 3 anúncios de vídeo; o fraco tem 4 pedidos (pouco dado) → nenhuma linha de Gancho fraco
  const ad = (nome, h, ctr, leads) => ({ nome, impressoes: 5000, ctr, leads, gasto: 10, video: { segurou3s: h, ate_fim: 0.3 } });
  const base = { api: true, ajustes: { trafego_cpl_limite: '1000' }, sinal: null };
  const r1 = diagnosticar({ ...base, anuncios: [ad('a', 0.1, 0.5, 4), ad('b', 0.3, 2, 9), ad('c', 0.5, 3, 9)] });
  assert.equal(r1.linhas.filter((l) => l.regra === 'Gancho fraco' && l.estado === 'disparou').length, 0);
  const r2 = diagnosticar({ ...base, anuncios: [ad('a', 0.1, 0.5, 6), ad('b', 0.3, 2, 9), ad('c', 0.5, 3, 9)] });
  assert.equal(r2.linhas.filter((l) => l.regra === 'Gancho fraco' && l.estado === 'disparou').map((l) => l.nome).join(), 'a');
});

test('espelho: rotas com banco (lead nas 3 abas, totais, eventos, orgânico, migração, só admin)', { skip: !URL_BANCO && 'defina TEST_DATABASE_URL' }, async () => {
  Object.assign(process.env, { DATABASE_URL: URL_BANCO, SESSION_SECRET: 'x'.repeat(40), ADMIN_EMAIL: 'admin@teste.dev', ADMIN_SENHA: 'senha-admin-123', LOGIN_POR_MINUTO: '1000', GEMINI_API_KEY: 'simulado' });
  const db = require('../src/db');
  const A = require('../src/auth');
  const P = require('../src/ponte');
  const IG = require('../src/espelho-ig');
  await db.garantirSchema();
  await db.q('DROP TABLE IF EXISTS espelho_diagnostico, ponte_fila, origens, eventos');
  await db.q('TRUNCATE parceiros, academias, login_falhas, solicitacoes RESTART IDENTITY CASCADE');
  await db.q("DELETE FROM ajustes WHERE chave IN ('reel_nomes', 'espelho_ig', 'trafego_cpl_limite', 'trafego_custo_qualificado_alvo')");
  const mig = (m) => db.q(fs.readFileSync(path.join(__dirname, '..', 'db', 'migracoes', m), 'utf8'));
  for (const m of ['2026-12-30-eventos.sql', '2026-12-31-rastreamento.sql', '2026-12-31-qualificacao.sql']) await mig(m);
  P._usarFetch(async () => resp({}));
  const app = require('../src/app');
  const srv = app.listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  const NAV = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36';
  const cliente = () => {
    let cookie = '';
    return async (metodo, url, corpo, tipo = 'application/json') => {
      const r = await fetch(base + url, { method: metodo, headers: { 'Content-Type': tipo, 'User-Agent': NAV, cookie }, body: corpo === undefined ? undefined : typeof corpo === 'string' ? corpo : JSON.stringify(corpo) });
      for (const sc of r.headers.getSetCookie()) { const [kv] = sc.split(';'); const k = kv.split('=')[0]; cookie = [...cookie.split('; ').filter((x) => x && !x.startsWith(`${k}=`)), kv].join('; '); }
      const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch { /* vazio */ }
      return { status: r.status, j };
    };
  };
  let n = 0;
  const pedido = (u, extra = {}) => ({ academia: 'Acad', responsavel: 'Ana Souza', email: `t${++n}@x.com`, whatsapp: `2199999${String(1000 + n)}`, cidade: 'Maricá, RJ', alunos: 200, atendentes: 2, aceite: 'sim',
    sinal: { id: `esp-teste-${n}-abc`, o: { p: u, u } }, ...extra });
  const linha = (r, nome) => r.j.linhas.find((l) => l.nome === nome);
  try {
    const adm = cliente();
    assert.equal((await adm('POST', '/api/login', { email: 'admin@teste.dev', senha: 'senha-admin-123' })).status, 200);

    // Critério 1: lead de teste com o link do anúncio (o que public/sinal.js grava de ?utm_...&utm_id=111&mz_cj=222&mz_an=333)
    const U = { s: 'facebook', m: 'paid', c: 'TesteA', tm: 'ConjA', ct: 'AnuncioA', ci: '111', cj: '222', an: '333', e: '/solicitar', t: Date.now() };
    assert.equal((await cliente()('POST', '/api/solicitacao', pedido(U))).status, 201);
    const sid = (await db.q1("SELECT solicitacao_id AS id FROM origens WHERE ultimo->>'c' = 'TesteA'")).id;
    const camp = await adm('GET', '/api/espelho/tabela?nivel=campanha');
    assert.equal(camp.status, 200);
    const a = linha(camp, 'TesteA');
    assert.deepEqual([a.k, a.plat, a.leads, a.qualificados, a.clientes, a.valor], ['111', 'meta', 1, 0, 0, 0]);
    for (const k of ['veiculacao', 'orcamento', 'resultados', 'alcance', 'frequencia', 'impressoes', 'custo_resultado', 'gasto', 'cpm', 'cliques', 'ctr', 'cpc', 'valor_conv', 'roas']) assert.equal(a[k], null, `${k} sem API = null`);
    const cj = await adm('GET', '/api/espelho/tabela?nivel=conjunto&plataforma=meta&meio=paid&campanha=111');
    assert.deepEqual(cj.j.linhas.map((l) => [l.k, l.nome, l.leads]), [['222', 'ConjA', 1]]);
    assert.equal(cj.j.linhas[0].visitas, null, 'sem a migração nova: visita por conjunto em traço');
    const an = await adm('GET', '/api/espelho/tabela?nivel=anuncio&plataforma=meta&meio=paid&campanha=111&conjunto=222');
    assert.deepEqual(an.j.linhas.map((l) => [l.k, l.nome, l.leads]), [['333', 'AnuncioA', 1]]);
    // Marcar qualificado e "Fechou" com valor muda Pedidos bons, Viraram cliente e Mensalidade na hora
    assert.equal((await adm('PATCH', `/api/solicitacoes/${sid}`, { qualificado: true })).status, 200);
    assert.equal((await adm('PATCH', `/api/solicitacoes/${sid}`, { status: 'fechou', preco_final: 197 })).status, 200);
    const a2 = linha(await adm('GET', '/api/espelho/tabela?nivel=anuncio'), 'AnuncioA');
    assert.deepEqual([a2.qualificados, a2.clientes, a2.valor], [1, 1, 197]);

    // Sem a migração nova: Rastro grava o básico e a tabela segue
    const visita = (u) => cliente()('POST', '/api/rastro', JSON.stringify({ a: 'site', e: [{ t: 'v', c: '/solicitar', u }] }), 'text/plain');
    assert.equal((await visita({ s: 'facebook', m: 'paid', c: 'TesteA', tm: 'ConjA', ct: 'AnuncioA', ci: '111', cj: '222', an: '333' })).status, 204);
    assert.equal(linha(await adm('GET', '/api/espelho/tabela?nivel=campanha'), 'TesteA').visitas, 1, 'visita por campanha (utm_campaign)');
    await mig('2026-12-31-espelho.sql');
    assert.equal((await visita({ s: 'facebook', m: 'paid', c: 'TesteA', tm: 'ConjA', ct: 'AnuncioA', ci: '111', cj: '222', an: '333' })).status, 204);
    const ev = await db.q1('SELECT utm_term, utm_content, utm_id, mz_cj, mz_an FROM eventos WHERE utm_id IS NOT NULL');
    assert.deepEqual(ev, { utm_term: 'ConjA', utm_content: 'AnuncioA', utm_id: '111', mz_cj: '222', mz_an: '333' });
    const cj2 = await adm('GET', '/api/espelho/tabela?nivel=conjunto&plataforma=meta&meio=paid&campanha=111');
    assert.equal(cj2.j.linhas[0].visitas, 1, 'com a migração: visita por conjunto');

    // Orgânico e outros pedidos para os totais
    for (const u of [{ s: 'instagram', m: 'dm', c: 'organico-202601', ct: 'reel-teste' }, { s: 'instagram', m: 'bio', c: 'perfil' }, {}, { s: 'google', m: 'cpc', c: 'busca', ci: '77', tm: '55', ct: '99' }]) {
      assert.equal((await cliente()('POST', '/api/solicitacao', pedido({ ...u, e: '/solicitar', t: Date.now() }))).status, 201);
    }
    // Critério 3: rodapé = soma das linhas = count(*) no banco, mesmo período
    const tudo = await adm('GET', '/api/espelho/tabela?nivel=campanha');
    const soma = (k) => tudo.j.linhas.reduce((s, l) => s + l[k], 0);
    const banco = await db.q1(`SELECT count(*)::int AS leads, count(s.qualificado_em)::int AS q, count(*) FILTER (WHERE s.status = 'fechou')::int AS c, coalesce(sum(s.preco_final) FILTER (WHERE s.status = 'fechou'), 0)::int AS v
      FROM origens o JOIN solicitacoes s ON s.id = o.solicitacao_id WHERE o.produto = 'meuzapi' AND o.criado_em >= now() - interval '6 days'`);
    assert.deepEqual([tudo.j.totais.leads, tudo.j.totais.qualificados, tudo.j.totais.clientes, tudo.j.totais.valor], [soma('leads'), soma('qualificados'), soma('clientes'), soma('valor')]);
    assert.deepEqual([tudo.j.totais.leads, tudo.j.totais.qualificados, tudo.j.totais.clientes, tudo.j.totais.valor], [banco.leads, banco.q, banco.c, banco.v]);
    assert.equal(banco.leads, 5);
    assert.equal(tudo.j.linhas[tudo.j.linhas.length - 1].plat, 'organico', 'orgânico no fim');
    assert.ok(tudo.j.linhas.some((l) => l.plat === 'organico' && l.meio === '' && l.k === ''), 'linha Direto (sem UTM)');
    assert.equal(tudo.j.linhas.find((l) => l.k === '77').plat, 'google');
    assert.equal(tudo.j.totais.gasto, null, 'sem API: gasto total em traço');
    const cmp = await adm('GET', '/api/espelho/tabela?nivel=campanha&comparar=1');
    assert.ok(cmp.j.periodo.anterior && cmp.j.totais_anterior.leads === 0, 'Comparar: período anterior de mesmo tamanho');
    assert.equal((await adm('GET', '/api/espelho/tabela?desde=2026-02-30')).status, 200, 'data inválida cai no padrão');
    assert.equal((await adm('GET', '/api/espelho/tabela?desde=2020-01-01&ate=2026-01-01')).status, 400, 'mais de 400 dias');

    // Critério 4: mesmo event_id duas vezes conta 1; % com e-mail = conta à mão em 10 payloads
    await db.q('DELETE FROM ponte_fila');
    const reg = (id, em) => P.registrar({ evento: 'Lead', eventoId: id, consentiu: true, userData: em ? { em: ['h'], ph: ['p'] } : { fbp: 'fb.1.1700000000000.123456789' }, url: 'https://x/solicitar' });
    for (let i = 0; i < 10; i++) await reg(`ev-lead-${i}`, i < 3);
    await reg('ev-lead-0', true);
    const eventos = await adm('GET', '/api/espelho/eventos?destino=meta');
    const lead = eventos.j.por_evento.find((e) => e.evento === 'Lead');
    assert.equal(lead.recebidos, 10, 'duplicado conta 1');
    assert.equal(lead.com_email, 3);
    assert.equal(Math.round((lead.com_email / lead.recebidos) * 1000) / 10, 30, '% com e-mail = 3 de 10');
    assert.equal(eventos.j.geral, 'simulado');
    assert.equal((await adm('GET', '/api/espelho/eventos?evento=Lead&destino=meta')).j.eventos.length, 10);
    assert.equal((await adm('GET', '/api/espelho/eventos?evento=<x>')).status, 400);

    // Critério 5: Diagnóstico com número e fonte, ou o número do Davi que falta; histórico gravado
    const dg = await adm('GET', '/api/espelho/diagnostico');
    assert.equal(dg.j.simulado, true);
    assert.ok(dg.j.linhas.some((l) => l.estado === 'aguardando número do Davi' && /trafego_cpl_limite/.test(l.numero)));
    const fraco = dg.j.linhas.find((l) => l.regra === 'Sinal fraco');
    assert.equal(fraco.estado, 'disparou', '3 de 10 com e-mail < 50%');
    assert.equal((await db.q1("SELECT count(*)::int AS n FROM espelho_diagnostico WHERE regra = 'Sinal fraco'")).n, 1);
    assert.equal((await adm('PUT', '/api/espelho/ajustes', { trafego_cpl_limite: '50,00' })).status, 200);
    assert.equal((await adm('PUT', '/api/espelho/ajustes', { trafego_cpl_limite: '-3' })).status, 400);
    assert.equal((await adm('GET', '/api/espelho/diagnostico')).j.linhas.find((l) => l.regra === 'Pausar anúncio').estado, 'precisa da API');

    // Critério 6: Orgânico por Reel com as métricas da Graph API; lead utm_medium=dm&utm_content=reel-teste na linha do Reel
    IG._usarFetch(async (u) => {
      assert.ok(u.startsWith('https://graph.facebook.com/v23.0/'));
      if (u.includes('/media?')) return resp({ data: [{ id: '1801', media_product_type: 'REELS', timestamp: '2026-12-29T22:02:06+0000', permalink: 'https://www.instagram.com/reel/ABCDE12345/', caption: 'Teste\nresto' }, { id: '1802', media_product_type: 'FEED', permalink: 'https://www.instagram.com/p/XYZXYZ123/' }] });
      return resp({ data: [['reach', 50], ['views', 120], ['reels_skip_rate', 62.5], ['ig_reels_avg_watch_time', 3400], ['shares', 1], ['saved', 2], ['comments', 0]].map(([name, value]) => ({ name, values: [{ value }] })) });
    });
    assert.equal((await adm('PUT', '/api/espelho/reel-nome', { codigo: 'ABCDE12345', nome: 'Reel Teste' })).status, 400, 'nome fora do padrão');
    assert.equal((await adm('PUT', '/api/espelho/reel-nome', { codigo: 'ABCDE12345', nome: 'reel-teste' })).status, 200);
    const org = await adm('GET', '/api/espelho/organico');
    assert.equal(org.j.reels.length, 1, 'só Reels');
    const re = org.j.reels[0];
    assert.deepEqual([re.alcance, re.views, re.pulou3s, re.tempo_s, re.envios100, re.salvos, re.leads], [50, 120, 62.5, 3.4, 2, 2, 1]);
    assert.ok(org.j.outros.some((o) => o.meio === 'bio'), 'orgânico sem Reel por meio');

    // Só admin: dono de academia leva 403 em tudo
    const ac = await db.q1("INSERT INTO academias (parceiro_id, nome, instancia, webhook_token, handle) VALUES ((SELECT min(id) FROM parceiros), 'Acad Dono', 'i-esp', 't-esp', 'acadesp') RETURNING id");
    await db.q(`INSERT INTO parceiros (nome, email, senha_hash, papel, academia_id) VALUES ('Dono', 'dono@t.dev', $1, 'academia', $2)`, [await A.hashSenha('senha-dono-1'), ac.id]);
    const dono = cliente();
    assert.equal((await dono('POST', '/api/login', { email: 'dono@t.dev', senha: 'senha-dono-1' })).status, 200);
    for (const u of ['/api/espelho/tabela', '/api/espelho/eventos', '/api/espelho/diagnostico', '/api/espelho/organico']) assert.equal((await dono('GET', u)).status, 403, u);
    assert.equal((await dono('PUT', '/api/espelho/ajustes', { trafego_cpl_limite: '1' })).status, 403);
    assert.equal((await dono('PUT', '/api/espelho/reel-nome', { codigo: 'ABCDE12345', nome: 'x' })).status, 403);
    assert.equal((await cliente()('GET', '/api/espelho/tabela')).status, 401);

    // API ligada (mock): junta pelo ID e calcula custos nossos
    Object.assign(process.env, { META_ADS_TOKEN: 'tok', META_AD_ACCOUNT: '123456', PONTE_POLITICA_OK: '1' });
    API._usarFetch(async (u) => (u.includes('/insights') ? resp({ data: u.includes('level=account') ? [{ reach: '10' }] : [{ campaign_id: '111', campaign_name: 'TesteA', spend: '50', impressions: '1000', actions: [{ action_type: 'lead', value: '2' }] }, { campaign_id: '888', campaign_name: 'SemLead', spend: '20', impressions: '400' }] }) : resp({ data: [] })));
    const on = await adm('GET', '/api/espelho/tabela?nivel=campanha');
    const t = linha(on, 'TesteA');
    assert.deepEqual([t.gasto, t.leads, t.custo_pedido, t.custo_bom, t.divergencia, t.roas_real], [50, 1, 50, 50, 100, (197 * 12) / 50]);
    assert.deepEqual([linha(on, 'SemLead').gasto, linha(on, 'SemLead').leads], [20, 0], 'gasto sem pedido aparece');
    assert.equal(on.j.totais.gasto, 70);
    assert.equal(on.j.totais.alcance, 10, 'alcance do total = nível da conta');
  } finally {
    for (const k of VARS) delete process.env[k];
    await db.q('DROP TABLE IF EXISTS espelho_diagnostico, eventos'); // volta ao banco sem migração do Rastro (outros testes partem dele)
    srv.close();
  }
});
