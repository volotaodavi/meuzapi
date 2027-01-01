// Teste de ponta a ponta da API contra um Postgres real e um "Evolution" falso.
// Rodar: TEST_DATABASE_URL=postgresql://... npm test   (pula se a variável não existir)
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const URL_BANCO = process.env.TEST_DATABASE_URL;

test('fluxo completo da MeuZapi', { skip: !URL_BANCO && 'defina TEST_DATABASE_URL' }, async (t) => {
  // Evolution falso: guarda o que foi enviado
  const enviados = [];
  const instancias = new Set();
  const fakeEvo = http.createServer((req, res) => {
    let corpo = '';
    req.on('data', (c) => (corpo += c));
    req.on('end', () => {
      const j = corpo ? JSON.parse(corpo) : {};
      const nome = decodeURIComponent(req.url.split('/').pop());
      res.setHeader('Content-Type', 'application/json');
      if (req.headers.apikey !== 'evo-teste') return res.writeHead(401).end('{}');
      if (req.url === '/instance/create') { instancias.add(j.instanceName); return res.end(JSON.stringify({ instance: { instanceName: j.instanceName } })); }
      if (req.url.startsWith('/instance/connectionState/')) {
        return instancias.has(nome) ? res.end(JSON.stringify({ instance: { state: 'connecting' } })) : res.writeHead(404).end('{"response":{"message":["not exists"]}}');
      }
      if (req.url.startsWith('/instance/connect/')) return res.end(JSON.stringify({ base64: 'data:image/png;base64,QR', pairingCode: 'ABC', count: 1 }));
      if (req.url.startsWith('/webhook/set/')) return res.end('{}');
      if (req.url.startsWith('/message/sendText/') && String(j.text).includes('TUNEL-524')) { enviados.push({ instancia: nome, ...j }); return res.writeHead(524).end('{}'); }
      if (req.url.startsWith('/message/sendText/')) { enviados.push({ instancia: nome, ...j }); return res.end('{"key":{"id":"OUT"}}'); }
      res.writeHead(404).end('{}');
    });
  });
  await new Promise((ok) => fakeEvo.listen(0, ok));

  Object.assign(process.env, {
    DATABASE_URL: URL_BANCO, SESSION_SECRET: 'x'.repeat(40), ADMIN_EMAIL: 'admin@meuzapi.test', ADMIN_SENHA: 'senha-admin-123',
    EVOLUTION_URL: `http://127.0.0.1:${fakeEvo.address().port}`, EVOLUTION_API_KEY: 'evo-teste', INFRA_KEY: 'infra-teste', GEMINI_API_KEY: 'simulado', AGRUPAR_MS: '0', LOGIN_POR_MINUTO: '1000',
  });
  const db = require('../src/db');
  await db.garantirSchema();
  await db.q('TRUNCATE parceiros, academias, leads, mensagens, agendamentos, ajustes, login_falhas, credenciamentos RESTART IDENTITY CASCADE');
  const app = require('../src/app');
  const srv = app.listen(0);
  const B = `http://127.0.0.1:${srv.address().port}`;
  t.after(async () => { srv.close(); fakeEvo.close(); await db.pool.end(); });

  const chamar = async (metodo, caminho, corpo, cookie) => {
    const r = await fetch(B + caminho, { method: metodo, headers: { 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined });
    const j = await r.json().catch(() => null);
    return { s: r.status, j, cookie: (r.headers.get('set-cookie') || '').split(';')[0] };
  };

  // Login
  assert.equal((await chamar('POST', '/api/login', { email: 'admin@meuzapi.test', senha: 'errada' })).s, 401);
  const adm = await chamar('POST', '/api/login', { email: 'admin@meuzapi.test', senha: 'senha-admin-123' });
  assert.equal(adm.j.papel, 'admin');
  assert.equal((await chamar('GET', '/api/academias')).s, 401);

  // Admin cria parceiro; parceiro entra
  const novo = await chamar('POST', '/api/parceiros', { nome: 'Carlos Parceiro', email: 'carlos@x.com', senha: 'parceiro123' }, adm.cookie);
  assert.equal(novo.s, 201);
  const par = await chamar('POST', '/api/login', { email: 'carlos@x.com', senha: 'parceiro123' });
  assert.equal(par.j.papel, 'parceiro');
  assert.equal((await chamar('GET', '/api/parceiros', null, par.cookie)).s, 403);

  // Parceiro cadastra e configura academia
  const ac = await chamar('POST', '/api/academias', { nome: 'Academia Força Total' }, par.cookie);
  assert.equal(ac.s, 201);
  assert.equal(ac.j.webhook_token, undefined, 'token não vaza pro painel');
  const id = ac.j.id;
  const config = {
    dados: { nome: 'Academia Força Total', endereco: 'Rua das Flores, 10', funcionamento: 'seg a sex 6h-22h' },
    planos: [{ nome: 'Mensal', preco: '99,90' }],
    faq: [{ pergunta: 'Tem estacionamento?', resposta: 'Sim, gratuito' }],
    agenda: { inicio: 0, fim: 24, duracao: 60, dias: [0, 1, 2, 3, 4, 5, 6], tipos: ['aula_experimental'], antecedencia_min: 0 },
    gemini_key: 'simulado',
  };
  const salvo = await chamar('PUT', `/api/academias/${id}`, { config }, par.cookie);
  assert.equal(salvo.s, 200);
  assert.equal(salvo.j.config.gemini_key, undefined, 'parceiro não vê a chave');

  // Outro parceiro não enxerga
  await chamar('POST', '/api/parceiros', { nome: 'Outro', email: 'outro@x.com', senha: 'outro12345' }, adm.cookie);
  const outro = await chamar('POST', '/api/login', { email: 'outro@x.com', senha: 'outro12345' });
  assert.equal((await chamar('GET', `/api/academias/${id}`, null, outro.cookie)).s, 404);
  assert.equal((await chamar('GET', '/api/academias', null, outro.cookie)).j.length, 0);

  // Testar o robô (sem gravar)
  const sim = await chamar('POST', `/api/academias/${id}/testar`, { historico: [{ direcao: 'entrada', texto: 'quero agendar uma aula' }] }, par.cookie);
  assert.equal(sim.s, 200);
  assert.ok(sim.j.resposta.includes('horários'));
  assert.equal(sim.j.simulado, undefined, 'parceiro não vê detalhes técnicos da IA');

  // Conectar WhatsApp -> cria instância e devolve QR
  const qr = await chamar('POST', `/api/academias/${id}/whatsapp/conectar`, null, par.cookie);
  assert.equal(qr.j.estado, 'qrcode');
  assert.ok(qr.j.qrcode.startsWith('data:image'));
  // Conectar liga o aquecimento do número novo (test/controle.test.js); aqui o fluxo é de número já aquecido
  assert.ok((await chamar('GET', `/api/academias/${id}/controle`, null, par.cookie)).j.aquecimento.ate);
  await chamar('PUT', `/api/academias/${id}/controle`, { aquecimento: { dias: 0 } }, par.cookie);

  // Webhook: academia ainda "configurando" -> grava mas não responde
  const { webhook_token: tok, instancia } = await db.q1('SELECT webhook_token, instancia FROM academias WHERE id = $1', [id]);
  const zap = (wa, texto, tel = '5521990000001') => chamar('POST', `/api/whatsapp/webhook/${tok}`,
    { event: 'messages.upsert', instance: instancia, data: { key: { remoteJid: `${tel}@s.whatsapp.net`, fromMe: false, id: wa }, pushName: 'Ana', message: { conversation: texto } } });
  assert.equal((await zap('m0', 'oi')).j.status, 'academia_inativa');
  assert.equal((await chamar('POST', '/api/whatsapp/webhook/token-falso', {})).s, 404);

  // Ativa e conversa
  await chamar('POST', `/api/academias/${id}/status`, { status: 'ativa' }, par.cookie);
  const r1 = await zap('m1', 'quero agendar uma aula experimental');
  assert.equal(r1.j.status, 'respondida');
  assert.equal(enviados.at(-1).number, '5521990000001');
  assert.ok(enviados.at(-1).text.includes('horários'));
  assert.equal((await zap('m1', 'quero agendar uma aula experimental')).j.status, 'duplicada');

  // Escolhe horário -> agenda
  const hora = /(\d\d)h\)/.exec(enviados.at(-1).text)[1];
  const r2 = await zap('m2', `pode ser às ${hora}h`);
  assert.equal(r2.j.acao, 'agendar');
  let ags = await chamar('GET', `/api/academias/${id}/agendamentos`, null, adm.cookie);
  assert.equal(ags.j.length, 1);

  // A IA "insiste" num horário já ocupado -> servidor recusa e oferece outros
  const motor = require('../src/motor');
  const L = require('../src/logica');
  const academia = await db.q1('SELECT * FROM academias WHERE id = $1', [id]);
  const ocupado = L.fmt(new Date(ags.j[0].inicio));
  await zap('m3', 'oi', '5521990000002');
  const lead2 = await db.q1("SELECT id FROM leads WHERE telefone = '5521990000002'");
  const pedir = (inicio) => motor.aplicarDecisao(academia, lead2.id, { resposta: 'Agendado!', acao: 'agendar', motivo: 't', agendamento: { tipo: 'aula_experimental', inicio } });
  const rec = await pedir(ocupado);
  assert.equal(rec.agendamento, null);
  assert.ok(rec.texto.includes('já não tenho vaga'));
  // Duas pessoas pedindo o MESMO horário livre ao mesmo tempo -> só uma consegue
  const lead1 = await db.q1("SELECT id FROM leads WHERE telefone = '5521990000001'");
  const livre = L.horariosLivres(await motor.ocupados(id), academia.config.agenda)[5];
  const [x, y] = await Promise.all([pedir(livre), motor.aplicarDecisao(academia, lead1.id, { resposta: 'ok', acao: 'agendar', agendamento: { tipo: 'aula_experimental', inicio: livre } })]);
  assert.equal([x.agendamento, y.agendamento].filter(Boolean).length, 1, 'nunca 2 pessoas no mesmo horário');
  ags = await chamar('GET', `/api/academias/${id}/agendamentos`, null, adm.cookie);
  assert.equal(ags.j.length, 2);

  // Desconto -> humano + robô pausado + motivo registrado
  const pulso1 = (await chamar('GET', '/api/pulso', null, adm.cookie)).j.v;
  assert.equal((await chamar('GET', '/api/pulso', null, adm.cookie)).j.v, pulso1, 'sem novidade, mesma assinatura');
  const r4 = await zap('m4', 'tem desconto à vista?', '5521990000003');
  const pulso2 = (await chamar('GET', '/api/pulso', null, adm.cookie)).j;
  assert.notEqual(pulso2.v, pulso1, 'mensagem nova muda o pulso');
  const comNovas = (await chamar('GET', `/api/pulso?desde=${pulso2.m - 3}`, null, adm.cookie)).j;
  assert.ok(comNovas.novas.some((x) => x.texto === 'tem desconto à vista?' && x.lead_id), 'pulso traz a mensagem nova do cliente');
  assert.ok(comNovas.novas.every((x) => x.id > pulso2.m - 3));
  assert.equal((await chamar('GET', '/api/pulso')).s, 401);
  assert.equal(r4.j.acao, 'transbordo');
  assert.equal((await zap('m5', 'alô?', '5521990000003')).j.status, 'humano_atendendo');
  const leads = (await chamar('GET', `/api/academias/${id}/leads`, null, adm.cookie)).j;
  const l3 = leads.find((l) => l.telefone === '5521990000003');
  assert.equal(l3.etapa, 'humano');
  assert.equal(l3.bot_ativo, false);
  const conversa = (await chamar('GET', `/api/academias/${id}/leads/${l3.id}`, null, adm.cookie)).j;
  assert.ok(conversa.mensagens.some((m) => m.acao === 'transbordo' && m.motivo));
  assert.ok(conversa.resumo_equipe && conversa.resumo_equipe.includes('tem desconto à vista?'), 'resumo para a equipe montado');

  // Atendente responde pelo painel -> vai pro WhatsApp; depois devolve ao robô
  const n = enviados.length;
  assert.equal((await chamar('POST', `/api/academias/${id}/leads/${l3.id}/enviar`, { texto: 'Oi! Aqui é o Pedro, temos 10% no anual.' }, adm.cookie)).s, 200);
  assert.equal(enviados.length, n + 1);
  await chamar('PATCH', `/api/academias/${id}/leads/${l3.id}`, { bot_ativo: true }, adm.cookie);
  assert.equal((await zap('m6', 'e o horário de funcionamento?', '5521990000003')).j.status, 'respondida');
  // Cliente escreve com o robô pausado; ao devolver, o robô responde na hora o que ficou pendente
  await chamar('PATCH', `/api/academias/${id}/leads/${l3.id}`, { bot_ativo: false }, adm.cookie);
  await db.q("UPDATE leads SET etapa = 'humano' WHERE id = $1", [l3.id]);
  assert.equal((await zap('m6b', 'vocês abrem sábado?', '5521990000003')).j.status, 'humano_atendendo');
  const n3 = enviados.length;
  const volta = await chamar('PATCH', `/api/academias/${id}/leads/${l3.id}`, { bot_ativo: true }, adm.cookie);
  assert.equal(volta.j.respondeu, true);
  assert.equal(volta.j.etapa, 'em_atendimento', 'sai de Precisa de humano');
  assert.equal(enviados.length, n3 + 1);
  // devolver de novo sem mensagem nova não responde duas vezes
  await chamar('PATCH', `/api/academias/${id}/leads/${l3.id}`, { bot_ativo: false }, adm.cookie);
  assert.equal((await chamar('PATCH', `/api/academias/${id}/leads/${l3.id}`, { bot_ativo: true }, adm.cookie)).j.respondeu, false);

  // Academia liga "confirmar com a equipe": IA pede um minuto, painel mostra botões, equipe responde
  const acCfg = (await db.q1('SELECT config FROM academias WHERE id = $1', [id])).config;
  await db.q('UPDATE academias SET config = $2 WHERE id = $1', [id, { ...acCfg, agenda: { ...acCfg.agenda, confirmar_equipe: true } }]);
  const acEq = await db.q1('SELECT * FROM academias WHERE id = $1', [id]);
  const livresEq = L.horariosLivres(await motor.ocupados(id), acEq.config.agenda);
  const pedirEq = (inicio) => motor.aplicarDecisao(acEq, l3.id, { resposta: 'ok', acao: 'agendar', agendamento: { tipo: 'aula_experimental', inicio } });
  const espera = await pedirEq(livresEq[10]);
  assert.equal(espera.acao, 'consultar');
  assert.equal(espera.agendamento, null);
  assert.ok(espera.texto.startsWith('Só um minutinho!'));
  let pend = (await chamar('GET', `/api/academias/${id}/consultas`, null, adm.cookie)).j;
  assert.equal(pend.length, 1);
  assert.equal((await chamar('GET', '/api/academias', null, adm.cookie)).j.find((x) => x.id === id).consultas_pendentes, 1);
  const n2 = enviados.length;
  const ok = await chamar('POST', `/api/academias/${id}/consultas/${pend[0].id}/responder`, { vaga: true, personal: true }, adm.cookie);
  assert.equal(ok.j.status, 'aprovada');
  assert.ok(enviados.at(-1).text.includes('Vai ter personal') && enviados.length === n2 + 1);
  assert.equal((await chamar('POST', `/api/academias/${id}/consultas/${pend[0].id}/responder`, { vaga: true }, adm.cookie)).s, 409, 'não responde duas vezes');
  const agEq = (await chamar('GET', `/api/academias/${id}/agendamentos`, null, adm.cookie)).j.find((g) => g.lead_id === l3.id);
  assert.equal(agEq.personal, true);
  // Sem vaga: cliente recebe outras opções e nada é marcado
  await pedirEq(livresEq[12]);
  pend = (await chamar('GET', `/api/academias/${id}/consultas`, null, adm.cookie)).j;
  const nao = await chamar('POST', `/api/academias/${id}/consultas/${pend[0].id}/responder`, { vaga: false }, adm.cookie);
  assert.equal(nao.j.status, 'recusada');
  assert.ok(enviados.at(-1).text.includes('não vai ter vaga, conferi aqui') && enviados.at(-1).text.includes('Mas consigo'));
  await db.q('UPDATE academias SET config = $2 WHERE id = $1', [id, acCfg]);

  // Freio: mesmo contato recebendo respostas demais em 10 min -> humano (corta laço com outro robô)
  process.env.IA_LIMITE_CONVERSA_10MIN = '2';
  await zap('f1', 'oi', '5521990000088');
  await zap('f2', 'quanto custa?', '5521990000088');
  const freada = await zap('f3', 'e o horário?', '5521990000088');
  delete process.env.IA_LIMITE_CONVERSA_10MIN;
  assert.equal(freada.j.acao, 'transbordo');
  const lf = await db.q1("SELECT bot_ativo, etapa FROM leads WHERE telefone = '5521990000088'");
  assert.deepEqual([lf.bot_ativo, lf.etapa], [false, 'humano']);
  // Atendente assumiu enquanto a IA pensava: decisão da IA é descartada, nada é gravado nem enviado
  const lPaus = await db.q1("SELECT id FROM leads WHERE telefone = '5521990000088'");
  const acPaus = await db.q1('SELECT * FROM academias WHERE id = $1', [id]);
  assert.equal((await require('../src/motor').aplicarDecisao(acPaus, lPaus.id, { resposta: 'oi', acao: 'nenhuma' })).pausado, true);
  assert.ok(await db.q1("SELECT 1 FROM mensagens m JOIN leads l ON l.id = m.lead_id WHERE l.telefone = '5521990000088' AND m.motivo LIKE 'IA pausada:%'"));

  // Etiquetas e atribuição: só membros da equipe; registro na conversa; aviso no pulso para quem recebeu
  const lEt = await db.q1("SELECT id FROM leads WHERE telefone = '5521990000088'");
  const et = await chamar('PATCH', `/api/academias/${id}/leads/${lEt.id}`, { etiquetas: ['musculação', ' musculação ', 'indicação', ''] }, adm.cookie);
  assert.deepEqual(et.j.etiquetas, ['musculação', 'indicação']);
  const atend = (await chamar('GET', `/api/academias/${id}/atendentes`, null, adm.cookie)).j;
  assert.ok(atend.length >= 1);
  assert.equal((await chamar('PATCH', `/api/academias/${id}/leads/${lEt.id}`, { atendente_id: 999999 }, adm.cookie)).s, 400);
  const marco = (await chamar('GET', '/api/pulso', null, adm.cookie)).j.agora;
  const at = await chamar('PATCH', `/api/academias/${id}/leads/${lEt.id}`, { atendente_id: atend[0].id }, adm.cookie);
  assert.equal(at.j.atendente_id, atend[0].id);
  const pulsoAt = (await chamar('GET', `/api/pulso?atrib=${encodeURIComponent(marco)}`, null, adm.cookie)).j;
  if (atend[0].nome === 'Administrador') assert.ok(pulsoAt.atribuidas.some((x) => x.lead_id === lEt.id), 'quem recebeu é avisado');
  const convAt = (await chamar('GET', `/api/academias/${id}/leads/${lEt.id}`, null, adm.cookie)).j;
  assert.ok(convAt.mensagens.some((m) => m.autor === 'sistema' && m.texto.startsWith('📌 Conversa atribuída a')));
  assert.equal((await chamar('GET', `/api/academias/${id}/leads`, null, adm.cookie)).j.find((x) => x.id === lEt.id).atendente_nome, atend[0].nome);

  // Métricas: robô e equipe com tempo de resposta; quem espera a equipe aparece
  const resumoM = (await chamar('GET', `/api/academias/${id}/resumo`, null, adm.cookie)).j.atendimento;
  assert.ok(resumoM.robo && resumoM.robo.n > 0 && resumoM.robo.mediana_s >= 0);
  assert.ok(resumoM.equipe && resumoM.equipe.n > 0, 'equipe respondeu o Pedro');
  assert.ok(resumoM.esperando.some((x) => x.telefone === '5521990000088'), 'freado espera a equipe');

  // Lembretes: desligados por padrão; ligados, cada um sai uma vez só; só a VPS (com a chave) dispara
  assert.equal((await chamar('POST', '/api/infra/lembretes', {})).s, 401);
  const lLem = await db.q1("SELECT id FROM leads WHERE telefone = '5521990000088'");
  await db.q(`INSERT INTO agendamentos (academia_id, lead_id, tipo, inicio, fim, criado_em) VALUES
    ($1, $2, 'aula_experimental', now() + interval '20 hours', now() + interval '21 hours', now() - interval '3 days'),
    ($1, $2, 'avaliacao_fisica', now() - interval '3 hours', now() - interval '2 hours', now() - interval '3 days')`, [id, lLem.id]);
  const lembrar = () => fetch(`${B}/api/infra/lembretes`, { method: 'POST', headers: { 'x-infra-key': 'infra-teste' } }).then((r) => r.json());
  assert.equal((await lembrar()).enviados, 0, 'academia não ligou');
  const cfgL = (await db.q1('SELECT config FROM academias WHERE id = $1', [id])).config;
  await db.q('UPDATE academias SET config = $2 WHERE id = $1', [id, { ...cfgL, lembretes: { ativo: true } }]);
  const nL = enviados.length;
  assert.equal((await lembrar()).enviados, 2, '24h antes + depois da aula');
  assert.ok(enviados.slice(nL).some((e) => /Passando para lembrar/.test(e.text)) && enviados.slice(nL).some((e) => /Como foi sua avaliação física/.test(e.text)));
  assert.equal((await lembrar()).enviados, 0, 'nunca repete');
  const freioDepois = await db.q1("SELECT count(*)::int AS n FROM mensagens WHERE motivo LIKE 'lembrete%'");
  assert.equal(freioDepois.n, 2, 'lembretes ficam registrados (e não contam no freio da IA)');
  await db.q('UPDATE academias SET config = $2 WHERE id = $1', [id, { ...cfgL, lembretes: { ativo: 'x' } }]);
  assert.equal((await lembrar()).enviados, 0, 'config estranha não derruba os lembretes');
  await db.q('UPDATE academias SET config = $2 WHERE id = $1', [id, cfgL]);

  // Follow-up de quem sumiu: desligado por padrão; 24h, depois +48h; só de dia; zera quando o aluno volta; SAIR para tudo
  const meioDia = new Date('2026-12-11T15:00:00Z'), madrugada = new Date('2026-12-11T06:00:00Z');
  const seguir = (agora = meioDia) => motor.enviarFollowups({ agora });
  await zap('fu0', 'quanto custa o plano?', '5521990000077');
  const lFu = await db.q1("SELECT id FROM leads WHERE telefone = '5521990000077'");
  const envelhecer = (h) => db.q(`UPDATE mensagens SET criado_em = criado_em - interval '${h} hours' WHERE lead_id = $1`, [lFu.id]);
  await envelhecer(25);
  assert.equal((await seguir()).enviados, 0, 'academia não ligou');
  await db.q('UPDATE academias SET config = $2 WHERE id = $1', [id, { ...cfgL, followup: { ativo: true } }]);
  assert.equal((await seguir(madrugada)).enviados, 0, 'de madrugada não manda');
  const nF = enviados.length;
  assert.equal((await seguir()).enviados, 1);
  assert.match(enviados[nF].text, /Ficou alguma dúvida/);
  assert.equal((await seguir()).enviados, 0, 'nunca repete');
  await db.q("UPDATE leads SET followup_em = now() - interval '49 hours' WHERE id = $1", [lFu.id]);
  assert.equal((await seguir()).enviados, 1);
  assert.match(enviados.at(-1).text, /manhã ou à noite/);
  await zap('fu1', 'de noite', '5521990000077');
  assert.equal((await db.q1('SELECT followup_n FROM leads WHERE id = $1', [lFu.id])).followup_n, 0, 'aluno voltou: zera');
  await envelhecer(30);
  await db.q('UPDATE leads SET nao_contatar = true WHERE id = $1', [lFu.id]);
  assert.equal((await seguir()).enviados, 0, 'pediu SAIR: nunca mais');
  await db.q("UPDATE mensagens SET criado_em = criado_em - interval '200 hours' WHERE lead_id = $1", [lFu.id]);
  await db.q('UPDATE leads SET nao_contatar = false WHERE id = $1', [lFu.id]);
  assert.equal((await seguir()).enviados, 0, 'conversa antiga (mais de 72h) não é ressuscitada');
  await db.q('UPDATE academias SET config = $2 WHERE id = $1', [id, cfgL]);

  // Dono responde pelo app do WhatsApp: entra na conversa como atendente e pausa o robô; eco do sistema e conversa pessoal são ignorados
  const doCel = (id2, texto, tel) => fetch(`${B}/api/whatsapp/webhook/${(await_token)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event: 'messages.upsert', data: { key: { remoteJid: `${tel}@s.whatsapp.net`, fromMe: true, id: id2 }, message: { conversation: texto } } }) }).then((r) => r.json());
  const await_token = (await db.q1('SELECT webhook_token FROM academias WHERE id = $1', [id])).webhook_token;
  await zap('cel0', 'oi, quero conhecer a academia', '5521990000066');
  assert.equal((await doCel('cel1', 'Oi! Aqui é o Marcos, dono da academia.', '5521990000066')).status, 'registrada');
  const lCel = await db.q1("SELECT id, bot_ativo FROM leads WHERE telefone = '5521990000066'");
  assert.equal(lCel.bot_ativo, false, 'robô pausa');
  const ultimaCel = await db.q1("SELECT autor, motivo FROM mensagens WHERE lead_id = $1 ORDER BY id DESC LIMIT 1", [lCel.id]);
  assert.deepEqual([ultimaCel.autor, ultimaCel.motivo], ['humano', 'enviada pelo celular da academia']);
  assert.equal((await doCel('cel2', 'Oi! Aqui é o Marcos, dono da academia.', '5521990000066')).status, 'eco', 'mesmo texto não duplica');
  assert.equal((await doCel('cel3', 'Oi mãe, chego tarde', '5521000000000')).status, 'ignorada', 'conversa pessoal não entra');

  // Remarcar (opção da academia): nova aula do mesmo tipo libera a anterior
  const cfgR = (await db.q1('SELECT config FROM academias WHERE id = $1', [id])).config;
  const acRem = { ...(await db.q1('SELECT * FROM academias WHERE id = $1', [id])), config: { ...cfgR, agenda: { ...cfgR.agenda, remarcar: true, confirmar_equipe: false } } };
  await db.q("UPDATE leads SET bot_ativo = true WHERE id = $1", [lCel.id]);
  const lvR = L.horariosLivres(await motor.ocupados(id), acRem.config.agenda);
  const marcar = (inicio) => motor.aplicarDecisao(acRem, lCel.id, { resposta: 'Marcado!', acao: 'agendar', agendamento: { tipo: 'aula_experimental', inicio } });
  assert.ok((await marcar(lvR[20])).agendamento);
  const rem = await marcar(lvR[25]);
  assert.ok(rem.agendamento && rem.texto.includes('Remarcado'));
  assert.equal((await db.q1("SELECT count(*)::int AS n FROM agendamentos WHERE lead_id = $1 AND status = 'confirmado' AND tipo = 'aula_experimental'", [lCel.id])).n, 1);

  // Aluno responde ao lembrete: SIM confirma presença; depois da aula, nota 5 fica registrada
  const agR = await db.q1("SELECT id FROM agendamentos WHERE lead_id = $1 AND status = 'confirmado' ORDER BY id DESC LIMIT 1", [lCel.id]);
  await db.q("UPDATE agendamentos SET lembrete_24h_em = now() WHERE id = $1", [agR.id]);
  assert.equal((await zap('lem1', 'SIM', '5521990000066')).j.status, 'respondida');
  assert.ok((await db.q1('SELECT confirmado_cliente_em FROM agendamentos WHERE id = $1', [agR.id])).confirmado_cliente_em);
  await db.q("UPDATE agendamentos SET pos_aula_em = now() WHERE id = $1", [agR.id]);
  await zap('lem2', '5', '5521990000066');
  assert.equal((await db.q1('SELECT nota FROM agendamentos WHERE id = $1', [agR.id])).nota, 5);

  // Login com Google fica desligado até existir GOOGLE_CLIENT_ID
  delete process.env.GOOGLE_CLIENT_ID;
  assert.equal((await chamar('GET', '/api/google/config')).j.client_id, null);
  assert.equal((await chamar('POST', '/api/login/google', { credential: 'x' })).s, 404);

  // Catraca: login em rajada é barrado antes do banco
  process.env.LOGIN_POR_MINUTO = '2';
  const tentar = () => chamar('POST', '/api/login', { email: 'ninguem@x.test', senha: 'x' });
  const rajada2 = [await tentar(), await tentar(), await tentar()].map((r) => r.s);
  process.env.LOGIN_POR_MINUTO = '1000';
  assert.equal(rajada2[2], 429);
  assert.equal(await db.q1("SELECT 1 FROM login_falhas WHERE chave = 'email:ninguem@x.test'"), null, 'e-mail inexistente não vira linha');

  // Material da IA: salva, fatia, busca e só a própria academia vê
  const doc = await chamar('POST', `/api/academias/${id}/conhecimento`, { titulo: 'Regulamento', conteudo: 'Toalha é obrigatória na musculação.\n\nA piscina abre às 7h.' }, adm.cookie);
  assert.equal(doc.s, 201);
  assert.equal((await chamar('POST', `/api/academias/${id}/conhecimento`, { titulo: 'x', conteudo: '' }, adm.cookie)).s, 400);
  const motorM = require('../src/motor');
  assert.equal((await motorM.buscarMaterial(id, [{ direcao: 'entrada', texto: 'oi' }]))[0].titulo, 'Regulamento', 'pouco material vai inteiro');
  await chamar('PUT', `/api/academias/${id}/conhecimento/${doc.j.id}`, { titulo: 'Regulamento', conteudo: `Toalha é obrigatória.\n\n${'Regra geral de convivência. '.repeat(300)}\n\nA piscina aquecida abre às 7h.` }, adm.cookie);
  const achou = await motorM.buscarMaterial(id, [{ direcao: 'entrada', texto: 'que horas abre a piscina?' }]);
  assert.ok(achou.length && achou[0].conteudo.includes('piscina'), 'muito material: busca o trecho certo');
  assert.equal((await chamar('GET', `/api/academias/${id}/conhecimento`, null, adm.cookie)).j.length, 1);

  // Cliente manda 3 mensagens seguidas: robô responde UMA vez só, lendo todas
  process.env.AGRUPAR_MS = '400';
  const nAg = enviados.length;
  const rajada = await Promise.all([
    zap('g1', 'oi', '5521990000077'),
    new Promise((ok) => setTimeout(ok, 60)).then(() => zap('g2', 'quanto custa?', '5521990000077')),
    new Promise((ok) => setTimeout(ok, 120)).then(() => zap('g3', 'tem horário amanhã?', '5521990000077')),
  ]);
  process.env.AGRUPAR_MS = '0';
  assert.deepEqual(rajada.map((r) => r.j.status), ['agrupada', 'agrupada', 'respondida']);
  assert.equal(enviados.filter((e, i) => i >= nAg && !e.presence).length, 1, 'uma resposta só');

  // CSV
  const csv = await fetch(`${B}/api/academias/${id}/exportar.csv`, { headers: { cookie: adm.cookie } });
  assert.ok((await csv.text()).includes('5521990000001'));

  // VPS avisa endereço do túnel
  assert.equal((await chamar('POST', '/api/infra/endereco', { url: 'https://abc.trycloudflare.com' })).s, 401);
  const inf = await fetch(`${B}/api/infra/endereco`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-infra-key': 'infra-teste' }, body: JSON.stringify({ url: 'https://abc.trycloudflare.com' }) });
  assert.equal(inf.status, 200);
  assert.equal(await db.ajuste('evolution_url'), 'https://abc.trycloudflare.com');
  await db.q("DELETE FROM ajustes"); // volta a usar EVOLUTION_URL do teste

  // Suspender: para de responder; excluir exige nome
  await chamar('POST', `/api/academias/${id}/status`, { status: 'suspensa' }, par.cookie);
  assert.equal((await zap('m7', 'oi', '5521990000009')).j.status, 'academia_inativa');
  // Resiliência: envio pelo painel não duplica, envio sem confirmação fica marcado, config não sobrescreve em silêncio
  const antes = enviados.length, idEnvio = 'teste-idem-0001';
  const e1 = await chamar('POST', `/api/academias/${id}/leads/${l3.id}/enviar`, { texto: 'Mensagem única', id_envio: idEnvio }, adm.cookie);
  const e2 = await chamar('POST', `/api/academias/${id}/leads/${l3.id}/enviar`, { texto: 'Mensagem única', id_envio: idEnvio }, adm.cookie);
  assert.equal(e1.s, 200); assert.equal(e2.j.repetido, true, 'segundo pedido igual não envia');
  assert.equal(enviados.length, antes + 1, 'WhatsApp recebeu uma vez só');
  assert.equal((await db.q1("SELECT count(*)::int AS n FROM mensagens WHERE id_envio = $1", [idEnvio])).n, 1);
  const inc = await chamar('POST', `/api/academias/${id}/leads/${l3.id}/enviar`, { texto: 'TUNEL-524 lenta', id_envio: 'teste-incerto-01' }, adm.cookie);
  assert.equal(inc.s, 504, 'túnel estourou: não afirma falha');
  assert.equal((await db.q1("SELECT incerto FROM mensagens WHERE id_envio = 'teste-incerto-01'")).incerto, true, 'fica marcada como não confirmada');
  const cfgA = (await chamar('GET', `/api/academias/${id}`, null, par.cookie)).j;
  const cfgB = (await chamar('GET', `/api/academias/${id}`, null, adm.cookie)).j;
  assert.ok(cfgA.config_versao, 'config tem versão');
  assert.equal((await chamar('PUT', `/api/academias/${id}`, { config: { ...cfgA.config, gemini_key: undefined, dados: { ...cfgA.config.dados, contato: '(21) 0000-0000' } }, versao: cfgA.config_versao }, par.cookie)).s, 200);
  const conflito = await chamar('PUT', `/api/academias/${id}`, { config: { ...cfgB.config, gemini_key: undefined }, versao: cfgB.config_versao }, adm.cookie);
  assert.equal(conflito.s, 409, 'versão velha não sobrescreve');
  assert.match(conflito.j.erro, /Outra pessoa salvou/);

  assert.equal((await chamar('DELETE', `/api/academias/${id}`, { confirmacao: 'errado' }, par.cookie)).s, 400);
  assert.equal((await chamar('DELETE', `/api/academias/${id}`, { confirmacao: 'Academia Força Total' }, par.cookie)).s, 200);
  assert.equal((await chamar('GET', '/api/academias', null, par.cookie)).j.length, 0);

  // Parceiro não vê nem altera nada técnico
  const ac2pre = await chamar('POST', '/api/academias', { nome: 'Academia Pré' }, par.cookie);
  const vista = (await chamar('GET', `/api/academias/${ac2pre.j.id}`, null, par.cookie)).j;
  assert.equal(vista.config.gemini_key, undefined);
  assert.equal(vista.config.webhook_url, undefined);
  await chamar('PUT', `/api/academias/${ac2pre.j.id}`, { config: { webhook_url: 'https://exemplo.com/x', gemini_key: 'roubada', respostas_rapidas: [{ atalho: 'Preço', texto: 'O mensal é R$ 99,90' }] } }, par.cookie);
  const salvo2 = await db.q1('SELECT config FROM academias WHERE id = $1', [ac2pre.j.id]);
  assert.equal(salvo2.config.webhook_url, '');
  assert.notEqual(salvo2.config.gemini_key, 'roubada');
  assert.deepEqual(salvo2.config.respostas_rapidas, [{ atalho: 'preco', texto: 'O mensal é R$ 99,90' }]);
  const resumo = (await chamar('GET', `/api/academias/${ac2pre.j.id}/resumo`, null, par.cookie)).j;
  assert.equal(typeof resumo.numeros.contatos, 'number');
  assert.equal(resumo.passos.precos, false);

  // Credenciamento: pedido público -> admin aprova -> parceiro entra
  assert.equal((await chamar('POST', '/api/credenciamento', { nome: 'Rita', email: 'x' })).s, 400);
  assert.equal((await chamar('POST', '/api/credenciamento', { nome: 'Sem Aceite', email: 'sa@x.com', telefone: '21999990000' })).s, 400, 'exige aceite');
  assert.equal((await chamar('POST', '/api/credenciamento', { nome: 'Rita Souza', email: 'rita@parceira.com', telefone: '(21) 99999-0000', empresa: 'Rita Marketing', carteira: '3 a 10', aceite: 'sim' })).s, 201);
  assert.equal((await chamar('GET', '/api/credenciamentos', null, par.cookie)).s, 403, 'parceiro não vê pedidos');
  const pedidos = (await chamar('GET', '/api/credenciamentos', null, adm.cookie)).j;
  const pedido = pedidos.find((p) => p.email === 'rita@parceira.com');
  assert.equal(pedido.status, 'pendente');
  const aprov = await chamar('POST', `/api/credenciamentos/${pedido.id}/aprovar`, null, adm.cookie);
  assert.equal(aprov.s, 200);
  assert.equal((await chamar('POST', '/api/login', { email: 'rita@parceira.com', senha: aprov.j.senha_inicial })).j.papel, 'parceiro');
  assert.equal((await chamar('POST', `/api/credenciamentos/${pedido.id}/aprovar`, null, adm.cookie)).s, 409);

  // Segurança: webhook interno recusado (SSRF)
  const ac2 = await chamar('POST', '/api/academias', { nome: 'Academia Dois' }, par.cookie);
  for (const ruim of ['https://localhost/x', 'https://127.0.0.1/x', 'https://10.0.0.5/x', 'http://exemplo.com', 'https://user:pw@exemplo.com']) {
    assert.equal((await chamar('PUT', `/api/academias/${ac2.j.id}`, { config: { webhook_url: ruim } }, adm.cookie)).s, 400, ruim); // só o admin mexe em integrações
  }
  // Túnel: só aceita trycloudflare
  const infra = (url) => fetch(`${B}/api/infra/endereco`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-infra-key': 'infra-teste' }, body: JSON.stringify({ url }) });
  assert.equal((await infra('https://atacante.com')).status, 400);
  await db.q('DELETE FROM ajustes');

  // CSV não vira fórmula
  const tokAc2 = (await db.q1('SELECT webhook_token FROM academias WHERE id = $1', [ac2.j.id])).webhook_token;
  await chamar('POST', `/api/academias/${ac2.j.id}/status`, { status: 'ativa' }, par.cookie);
  await chamar('POST', `/api/whatsapp/webhook/${tokAc2}`, { event: 'messages.upsert', data: { key: { remoteJid: '5521900000077@s.whatsapp.net', id: 'f1' }, pushName: '=HYPERLINK("http://x")', message: { conversation: 'oi' } } });
  const csv2 = await (await fetch(`${B}/api/academias/${ac2.j.id}/exportar.csv`, { headers: { cookie: adm.cookie } })).text();
  assert.ok(csv2.includes(`"'=HYPERLINK`), 'nome com fórmula foi neutralizado');

  // Trocar a senha derruba as outras sessões, mas mantém a atual
  const outraSessao = (await chamar('POST', '/api/login', { email: 'carlos@x.com', senha: 'parceiro123' })).cookie;
  const troca = await chamar('POST', '/api/eu/senha', { atual: 'parceiro123', nova: 'novaSenha456' }, par.cookie);
  assert.equal(troca.s, 200);
  assert.equal((await chamar('GET', '/api/eu', null, outraSessao)).s, 401, 'sessão antiga caiu');
  assert.equal((await chamar('GET', '/api/eu', null, troca.cookie)).s, 200, 'sessão atual continua');

  // Chute de senha trava depois de 8 erros
  for (let i = 0; i < 8; i++) await chamar('POST', '/api/login', { email: 'outro@x.com', senha: 'errada' + i });
  assert.equal((await chamar('POST', '/api/login', { email: 'outro@x.com', senha: 'outro12345' })).s, 429);

  await db.q('DELETE FROM login_falhas'); // o teste anterior travou este IP de propósito
  // Papéis: parceiro NÃO vê conversas; equipe da academia entra por convite e vê só a própria
  const ac3 = await chamar('POST', '/api/academias', { nome: 'Academia Três' }, adm.cookie);
  const parNovo = (await chamar('POST', '/api/login', { email: 'rita@parceira.com', senha: aprov.j.senha_inicial })).cookie;
  const acR = await chamar('POST', '/api/academias', { nome: 'Academia da Rita' }, parNovo);
  for (const rota of ['leads', 'agendamentos', 'exportar.csv']) {
    assert.equal((await chamar('GET', `/api/academias/${acR.j.id}/${rota}`, null, parNovo)).s, 403, `parceiro não vê ${rota}`);
  }
  const rel = await chamar('GET', '/api/relatorio', null, parNovo);
  assert.equal(rel.j.totais.academias, 1);
  assert.ok(rel.j.academias[0].problemas.some((p) => p.texto.includes('equipe')));
  const conv = await chamar('POST', `/api/academias/${acR.j.id}/convites`, { nome: 'Camila', email: 'camila@academia.com' }, parNovo);
  assert.equal(conv.s, 201);
  const tokConv = conv.j.link.split('/').pop();
  assert.equal((await chamar('GET', `/api/convites/${tokConv}`)).j.academia, 'Academia da Rita');
  assert.equal((await chamar('POST', `/api/convites/${tokConv}`, { senha: '123' })).s, 400);
  assert.equal((await chamar('POST', `/api/convites/${tokConv}`, { senha: 'camila12345' })).s, 400, 'exige aceite dos termos');
  const aceito = await chamar('POST', `/api/convites/${tokConv}`, { senha: 'camila12345', aceite: true });
  assert.equal(aceito.s, 201);
  assert.equal((await chamar('POST', `/api/convites/${tokConv}`, { senha: 'camila12345', aceite: true })).s, 404, 'convite só funciona uma vez');
  const eq = aceito.cookie;
  assert.equal((await chamar('GET', '/api/eu', null, eq)).j.papel, 'academia');
  assert.equal((await chamar('GET', `/api/academias/${acR.j.id}/leads`, null, eq)).s, 200, 'equipe vê as conversas');
  assert.equal((await chamar('GET', `/api/academias/${ac3.j.id}`, null, eq)).s, 404, 'equipe não vê outra academia');
  assert.equal((await chamar('GET', '/api/academias', null, eq)).j.length, 1);
  assert.equal((await chamar('POST', '/api/academias', { nome: 'X' }, eq)).s, 403, 'equipe não cria academia');
  assert.equal((await chamar('POST', `/api/academias/${acR.j.id}/status`, { status: 'suspensa' }, eq)).s, 403, 'equipe não suspende');
  assert.equal((await chamar('GET', '/api/relatorio', null, eq)).s, 403);
  assert.equal((await chamar('GET', `/api/academias/${acR.j.id}/equipe`, null, parNovo)).j.membros.length, 1);
  const parceiros = (await chamar('GET', '/api/parceiros', null, adm.cookie)).j;
  assert.ok(!parceiros.some((p) => p.email === 'camila@academia.com'), 'equipe não aparece como parceiro');

  // "@" da academia: endereço próprio
  const acH = await chamar('POST', '/api/academias', { nome: 'Força Total', handle: '@Força.Total' }, parNovo);
  assert.equal(acH.j.handle, 'forca.total');
  assert.equal((await chamar('POST', '/api/academias', { nome: 'Outra', handle: 'forca.total' }, parNovo)).s, 409);
  assert.equal((await chamar('GET', '/api/publico/academia/forca.total')).j.nome, 'Força Total');
  assert.equal((await fetch(`${B}/@forca.total`)).status, 200);
  assert.equal((await chamar('PATCH', `/api/academias/${acR.j.id}/handle`, { handle: 'nova' }, eq)).s, 403, 'equipe não troca o @');
  assert.equal((await chamar('PATCH', `/api/academias/${acH.j.id}/handle`, { handle: 'ft' }, parNovo)).s, 400);
  assert.equal((await chamar('PATCH', `/api/academias/${acH.j.id}/handle`, { handle: 'forcatotal' }, parNovo)).j.handle, 'forcatotal');
  assert.ok((await chamar('POST', '/api/academias', { nome: 'Academia Sem Arroba' }, parNovo)).j.handle.length >= 3, '@ automático');

  // Páginas legais
  for (const pg of ['/privacidade', '/termos', '/seguranca', '/cookies', '/robots.txt', '/sitemap.xml', '/empresa.js']) assert.equal((await fetch(`${B}${pg}`)).status, 200, pg);
  assert.ok((await db.q1("SELECT aceite_em FROM credenciamentos WHERE email = 'rita@parceira.com'")).aceite_em, 'aceite registrado');

  // Painel estático
  assert.equal((await fetch(`${B}/`)).status, 200);
});
