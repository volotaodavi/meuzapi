// Controle do dono (src/controle.js): liga/desliga com registro, aviso ao dono, rascunho, aquecimento, piloto.
// Rodar: TEST_DATABASE_URL=postgresql://... npm test   (pula se a variável não existir)
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const URL_BANCO = process.env.TEST_DATABASE_URL;
if (URL_BANCO) process.env.DATABASE_URL = URL_BANCO; // o pool nasce no 1º require de src/db

test('unidade: número do dono e aquecimento', () => {
  const c = require('../src/controle');
  assert.equal(c.numeroDono('(11) 91234-5678'), '5511912345678');
  assert.equal(c.numeroDono('5511912345678'), '5511912345678');
  assert.equal(c.numeroDono(''), '');
  assert.equal(c.numeroDono('123'), null);
  assert.equal(c.numeroDono('+1 415 555 0100 99'), null, 'só número do Brasil');
  const desde = new Date('2027-01-01T12:00:00Z').toISOString();
  const ctl = c.lerControle({ controle: { aquecimento: { desde, dias: 7 } } });
  assert.ok(c.emAquecimento(ctl, Date.parse('2027-01-07T12:00:00Z')));
  assert.equal(c.emAquecimento(ctl, Date.parse('2027-01-08T12:00:01Z')), null, 'volta ao normal depois de 7 dias');
  assert.equal(c.lerControle({ controle: { aquecimento: { por_minuto: 999 } } }).aquecimento.por_minuto, 30, 'nunca acima do limite normal');
  const t = c.textoAviso({ nome: 'Academia X' }, { nome: 'Ana\nSilva', telefone: '5521900000001' }, 'pediu desconto');
  assert.match(t, /Aluno: Ana\n/, 'só o primeiro nome');
  assert.match(c.textoAviso({ nome: 'X' }, { telefone: '5521900001234' }, ''), /Aluno: final 1234/);
  assert.ok(c.ehDono({ config: { controle: { aviso: { numero: '5511912345678' } } } }, '551112345678'), 'celular sem o 9 é o dono');
  assert.ok(!c.ehDono({ config: { controle: { aviso: { numero: '5511912345678' } } } }, '551112345679'));
  assert.match(t, /Motivo: pediu desconto/);
});

test('controle do dono ponta a ponta', { skip: !URL_BANCO && 'defina TEST_DATABASE_URL' }, async (t) => {
  const enviados = [];
  const fakeEvo = http.createServer((req, res) => {
    let corpo = '';
    req.on('data', (c) => (corpo += c));
    req.on('end', () => {
      const j = corpo ? JSON.parse(corpo) : {};
      res.setHeader('Content-Type', 'application/json');
      if (req.url.startsWith('/instance/connectionState/')) return res.end(JSON.stringify({ instance: { state: 'connecting' } }));
      if (req.url.startsWith('/instance/connect/')) return res.end(JSON.stringify({ base64: 'data:image/png;base64,QR' }));
      if (req.url.startsWith('/webhook/set/')) return res.end('{}');
      if (req.url.startsWith('/message/sendText/')) { enviados.push(j); return res.end('{"key":{"id":"OUT"}}'); }
      if (req.url.startsWith('/chat/')) return res.end('{}');
      res.writeHead(404).end('{}');
    });
  });
  await new Promise((ok) => fakeEvo.listen(0, ok));
  Object.assign(process.env, {
    DATABASE_URL: URL_BANCO, SESSION_SECRET: 'x'.repeat(40), ADMIN_EMAIL: 'admin@meuzapi.test', ADMIN_SENHA: 'senha-admin-123',
    EVOLUTION_URL: `http://127.0.0.1:${fakeEvo.address().port}`, EVOLUTION_API_KEY: 'evo-teste', GEMINI_API_KEY: 'simulado', AGRUPAR_MS: '0', LOGIN_POR_MINUTO: '1000',
  });
  const db = require('../src/db');
  const A = require('../src/auth');
  await db.garantirSchema();
  await db.q('TRUNCATE parceiros, academias, leads, mensagens, agendamentos, ajustes, login_falhas RESTART IDENTITY CASCADE');
  const app = require('../src/app');
  const motor = require('../src/motor');
  const srv = app.listen(0);
  const B = `http://127.0.0.1:${srv.address().port}`;
  t.after(async () => { srv.close(); fakeEvo.close(); await db.pool.end(); });
  const chamar = async (metodo, caminho, corpo, cookie) => {
    const r = await fetch(B + caminho, { method: metodo, headers: { 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined });
    return { s: r.status, j: await r.json().catch(() => null), cookie: (r.headers.get('set-cookie') || '').split(';')[0] };
  };
  const login = async (email, senha) => (await chamar('POST', '/api/login', { email, senha })).cookie;

  const adm = await login('admin@meuzapi.test', 'senha-admin-123');
  await chamar('POST', '/api/parceiros', { nome: 'Carlos Parceiro', email: 'carlos@x.com', senha: 'parceiro123' }, adm);
  const par = await login('carlos@x.com', 'parceiro123');
  const config = { dados: { nome: 'A', endereco: 'Rua 1', funcionamento: '6h-22h' }, agenda: { inicio: 0, fim: 24, duracao: 60, dias: [0, 1, 2, 3, 4, 5, 6], tipos: ['aula_experimental'], antecedencia_min: 0 } };
  const idA = (await chamar('POST', '/api/academias', { nome: 'Academia Alfa' }, par)).j.id;
  const idB = (await chamar('POST', '/api/academias', { nome: 'Academia Beta' }, par)).j.id;
  for (const id of [idA, idB]) await chamar('PUT', `/api/academias/${id}`, { config }, par);
  const hash = await A.hashSenha('dono12345');
  await db.q("INSERT INTO parceiros (nome, email, senha_hash, papel, academia_id) VALUES ('Dona Alfa', 'alfa@x.com', $1, 'academia', $2), ('Dono Beta', 'beta@x.com', $1, 'academia', $3)", [hash, idA, idB]);
  const donoA = await login('alfa@x.com', 'dono12345');
  const donoB = await login('beta@x.com', 'dono12345');
  const tok = (await db.q1('SELECT webhook_token FROM academias WHERE id = $1', [idA])).webhook_token;
  let n = 0;
  const zap = (texto, tel = '5521900000001') => chamar('POST', `/api/whatsapp/webhook/${tok}`,
    { event: 'messages.upsert', data: { key: { remoteJid: `${tel}@s.whatsapp.net`, fromMe: false, id: `w${++n}` }, pushName: 'Ana Aluna', message: { conversation: texto } } });

  // 1) Dono liga e desliga; fica registrado quem fez. Suspensa (cobrança) só o gestor tira.
  assert.equal((await chamar('POST', `/api/academias/${idA}/status`, { status: 'ativa' }, donoA)).s, 200);
  assert.equal((await chamar('POST', `/api/academias/${idA}/status`, { status: 'configurando' }, donoA)).j.status, 'configurando');
  let ctl = (await chamar('GET', `/api/academias/${idA}/controle`, null, donoA)).j;
  assert.deepEqual(ctl.historico.map((h) => [h.acao, h.por]), [['desligou', 'Dona Alfa'], ['ligou', 'Dona Alfa']]);
  assert.equal((await zap('oi')).j.status, 'academia_inativa', 'desligado: não responde');
  assert.equal((await chamar('POST', `/api/academias/${idA}/status`, { status: 'suspensa' }, donoA)).s, 403);
  await chamar('POST', `/api/academias/${idA}/status`, { status: 'suspensa' }, par);
  assert.equal((await chamar('POST', `/api/academias/${idA}/status`, { status: 'ativa' }, donoA)).s, 403, 'suspensa só o parceiro religa');
  await chamar('POST', `/api/academias/${idA}/status`, { status: 'ativa' }, par);

  // 2) Dono não enxerga nem mexe na academia de outro
  for (const [m, c, b] of [['GET', 'controle'], ['PUT', 'controle', { rascunho: { ativo: true } }], ['GET', 'piloto'], ['GET', 'rascunhos'], ['POST', 'status', { status: 'configurando' }], ['POST', 'rascunhos/1', { acao: 'enviar' }]]) {
    assert.equal((await chamar(m, `/api/academias/${idA}/${c}`, b, donoB)).s, 404, `${m} ${c} de outra academia`);
  }

  // 3) Aviso ao dono no transbordo: só para o número cadastrado pela academia
  assert.equal((await chamar('PUT', `/api/academias/${idA}/controle`, { aviso: { numero: '11912345678' } }, par)).s, 403, 'parceiro não aponta número');
  assert.equal((await chamar('PUT', `/api/academias/${idA}/controle`, { aviso: { ativo: true } }, donoA)).s, 400, 'sem número não liga');
  assert.equal((await chamar('PUT', `/api/academias/${idA}/controle`, { aviso: { numero: '12' } }, donoA)).s, 400);
  ctl = (await chamar('PUT', `/api/academias/${idA}/controle`, { aviso: { ativo: true, numero: '(11) 91234-5678' } }, donoA)).j;
  assert.equal(ctl.aviso.numero, '5511912345678');
  enviados.length = 0;
  const r1 = await zap('quero desconto');
  assert.equal(r1.j.acao, 'transbordo');
  const aviso = enviados.filter((e) => e.number === '5511912345678');
  assert.equal(aviso.length, 1);
  assert.match(aviso[0].text, /Aluno: Ana\n/); assert.doesNotMatch(aviso[0].text, /Aluna/, 'sobrenome fica no painel');
  assert.equal(enviados.length, 2, 'só aluno e dono, ninguém mais');
  assert.equal((await zap('ok, vi', '5511912345678')).j.status, 'numero_do_dono');
  assert.equal(await db.q1("SELECT 1 FROM leads WHERE telefone = '5511912345678'"), null, 'dono não vira conversa');
  // Teto de 10 avisos por hora
  const lead1 = await db.q1("SELECT id FROM leads WHERE telefone = '5521900000001'");
  await db.q("INSERT INTO mensagens (academia_id, lead_id, direcao, autor, texto, motivo) SELECT $1, $2, 'saida', 'sistema', 'x', 'aviso ao dono' FROM generate_series(1, 9)", [idA, lead1.id]);
  enviados.length = 0;
  assert.equal((await zap('quero falar com atendente', '5521900000002')).j.acao, 'transbordo');
  assert.equal(enviados.filter((e) => e.number === '5511912345678').length, 0, 'limite de avisos');
  await db.q("UPDATE mensagens SET criado_em = now() - interval '2 hours' WHERE motivo = 'aviso ao dono'");
  await chamar('PUT', `/api/academias/${idA}/controle`, { aviso: { ativo: false } }, donoA);
  enviados.length = 0;
  await zap('quero desconto', '5521900000003');
  assert.equal(enviados.filter((e) => e.number === '5511912345678').length, 0, 'aviso desligado');

  // 4) Modo rascunho: nada sai até a equipe aprovar
  await chamar('PUT', `/api/academias/${idA}/controle`, { rascunho: { ativo: true } }, donoA);
  enviados.length = 0;
  assert.equal((await zap('oi', '5521900000004')).j.status, 'rascunho');
  assert.equal(enviados.length, 0, 'rascunho não vai para o aluno');
  let rs = (await chamar('GET', `/api/academias/${idA}/rascunhos`, null, donoA)).j;
  assert.equal(rs.length, 1);
  assert.equal(rs[0].pergunta, 'oi');
  assert.equal((await chamar('GET', `/api/academias/${idB}/rascunhos`, null, donoB)).j.length, 0, 'B não vê rascunho de A');
  assert.equal((await chamar('GET', `/api/academias/${idA}/rascunhos`, null, par)).s, 403, 'parceiro não vê conversa');
  const ok = await chamar('POST', `/api/academias/${idA}/rascunhos/${rs[0].id}`, { acao: 'enviar', texto: 'Oi! Aqui é a Alfa, quer marcar uma aula?' }, donoA);
  assert.equal(ok.j.editado, true);
  assert.deepEqual(enviados.map((e) => [e.number, e.text]), [['5521900000004', 'Oi! Aqui é a Alfa, quer marcar uma aula?']]);
  assert.equal((await chamar('POST', `/api/academias/${idA}/rascunhos/${rs[0].id}`, { acao: 'enviar' }, donoA)).s, 409, 'não manda duas vezes');
  await zap('tem estacionamento?', '5521900000004');
  await zap('e horário?', '5521900000004');
  rs = (await chamar('GET', `/api/academias/${idA}/rascunhos`, null, donoA)).j;
  assert.equal(rs.length, 1, 'só a sugestão mais nova fica');
  enviados.length = 0;
  assert.equal((await chamar('POST', `/api/academias/${idA}/rascunhos/${rs[0].id}`, { acao: 'descartar' }, donoA)).s, 200);
  assert.equal(enviados.length, 0);
  const hist = await db.q("SELECT autor FROM mensagens WHERE lead_id = (SELECT id FROM leads WHERE telefone = '5521900000004') AND direcao = 'saida' ORDER BY id");
  assert.deepEqual(hist.map((h) => h.autor), ['ia', 'descartado', 'descartado']);
  // Rascunho com pedido de horário: nada reservado antes da aprovação; vira pedido na Agenda
  enviados.length = 0;
  await zap('pode ser 15h', '5521900000005');
  const l5 = await db.q1("SELECT id FROM leads WHERE telefone = '5521900000005'");
  assert.equal((await db.q1('SELECT count(*)::int AS n FROM agendamentos WHERE lead_id = $1', [l5.id])).n, 0, 'vaga não reservada no rascunho');
  assert.equal((await db.q1("SELECT count(*)::int AS n FROM consultas WHERE lead_id = $1 AND status = 'pendente'", [l5.id])).n, 1);
  assert.equal((await db.q1("SELECT acao FROM mensagens WHERE lead_id = $1 AND autor = 'rascunho'", [l5.id])).acao, 'consultar');
  assert.equal(enviados.length, 0);
  // Troca do número do aviso fica registrada
  ctl = (await chamar('PUT', `/api/academias/${idA}/controle`, { aviso: { numero: '11987654321' } }, donoA)).j;
  assert.match(ctl.historico[0].acao, /trocou o número do aviso \(final 4321\)/);
  await chamar('PUT', `/api/academias/${idA}/controle`, { rascunho: { ativo: false } }, donoA);

  // 5) Aquecimento: conectar número novo = limite menor; follow-up (envio ativo) parado
  await chamar('POST', `/api/academias/${idA}/whatsapp/conectar`, null, donoA);
  ctl = (await chamar('PUT', `/api/academias/${idA}/controle`, { aquecimento: { por_minuto: 1, por_dia: 50 } }, donoA)).j;
  assert.ok(ctl.aquecimento.ate, 'em aquecimento');
  assert.equal(ctl.aquecimento.por_minuto, 1);
  await db.q("UPDATE mensagens SET criado_em = criado_em - interval '5 minutes'"); // zera a janela do minuto
  enviados.length = 0;
  assert.equal((await zap('oi', '5521900000005')).j.acao, 'nenhuma');
  const freado = await zap('oi', '5521900000006');
  assert.equal(freado.j.acao, 'transbordo');
  assert.match((await db.q1("SELECT motivo FROM mensagens WHERE autor = 'ia' ORDER BY id DESC LIMIT 1")).motivo, /aquecimento/);
  // follow-up: conversa parada há 30 h, academia com follow-up ligado
  const a = await db.q1('SELECT config FROM academias WHERE id = $1', [idA]);
  await db.q("UPDATE academias SET config = jsonb_set(config, '{followup}', '{\"ativo\": true}') WHERE id = $1", [idA]);
  await db.q("UPDATE mensagens SET criado_em = now() - interval '30 hours' WHERE lead_id = (SELECT id FROM leads WHERE telefone = '5521900000005')");
  const meioDia = new Date(); meioDia.setUTCHours(15, 0, 0, 0);
  enviados.length = 0;
  assert.equal((await motor.enviarFollowups({ agora: meioDia })).enviados, 0, 'aquecimento: sem follow-up');
  await db.q("UPDATE academias SET config = jsonb_set(config, '{controle,aquecimento,desde}', to_jsonb((now() - interval '8 days')::text)) WHERE id = $1", [idA]);
  const fu = await motor.enviarFollowups({ agora: meioDia });
  assert.equal(fu.enviados, 1, 'depois de 7 dias volta ao normal');
  assert.ok(a.config.controle, 'controle guardado no config');

  // 6) Salvar a configuração não apaga o controle
  const antes = (await chamar('GET', `/api/academias/${idA}/controle`, null, donoA)).j;
  const cfg = (await chamar('GET', `/api/academias/${idA}`, null, donoA)).j;
  assert.equal((await chamar('PUT', `/api/academias/${idA}`, { config: { ...cfg.config, controle: { aviso: { ativo: true, numero: '5599999999999' } } }, versao: cfg.config_versao }, donoA)).s, 200);
  assert.deepEqual((await chamar('GET', `/api/academias/${idA}/controle`, null, donoA)).j.aviso, antes.aviso, 'config não troca o número do dono');

  // 7) Relatório do piloto: números batem com o banco
  assert.equal((await chamar('GET', `/api/academias/${idB}/piloto`, null, donoB)).j.comecou, false);
  const p = (await chamar('GET', `/api/academias/${idA}/piloto`, null, par)).j;
  const real = await db.q1(`SELECT count(DISTINCT lead_id) FILTER (WHERE autor = 'ia')::int AS conversas, count(*) FILTER (WHERE acao = 'transbordo')::int AS transbordos
    FROM mensagens WHERE academia_id = $1 AND direcao = 'saida' AND coalesce(motivo, '') NOT LIKE 'lembrete%'`, [idA]);
  assert.equal(p.comecou, true);
  assert.ok([2, 3].includes(p.dia), '1ª resposta foi há 30 h (conversa envelhecida acima); dia conta da 0h de Brasília');
  assert.equal(p.conversas, real.conversas);
  assert.equal(p.transbordos, real.transbordos);
  assert.equal(p.agendamentos, (await db.q1('SELECT count(*)::int AS n FROM agendamentos WHERE academia_id = $1', [idA])).n);
  assert.equal(p.contatos_novos, (await db.q1('SELECT count(*)::int AS n FROM leads WHERE academia_id = $1', [idA])).n);
  assert.ok(p.tempo_n >= 1 && p.tempo_medio_s >= 0);
});
