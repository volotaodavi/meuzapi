// Gymates: dopamina boa (regras puras sempre) + ligas, dupla, reações, plano e XP em dobro contra Postgres real.
const test = require('node:test');
const assert = require('node:assert/strict');
const URL_BANCO = process.env.TEST_DATABASE_URL;
if (URL_BANCO) process.env.DATABASE_URL = URL_BANCO;
const D = require('../src/xp-dopamina');
const L = require('../src/xp-ligas');

test('dopamina: marcos, meta do clube, sequência em dupla e semanas perfeitas', () => {
  assert.deepEqual(D.marcosDe(6), []);
  assert.deepEqual(D.marcosDe(30).map((m) => m[0]), [7, 30]);
  assert.deepEqual(D.proximoMarco(28), { dias: 30, xp: 100, falta: 2 });
  assert.equal(D.proximoMarco(400), null);
  assert.equal(D.metaClube(1), 5);
  assert.equal(D.metaClube(4), 12);
  assert.equal(D.metaClube(50), 30);
  const hoje = '2026-12-21';
  assert.equal(D.seqDupla(['2026-12-21', '2026-12-20', '2026-12-19'], ['2026-12-21', '2026-12-20', '2026-12-18'], hoje), 2);
  assert.equal(D.seqDupla(['2026-12-20', '2026-12-19'], ['2026-12-20', '2026-12-19'], hoje), 2, 'até ontem ainda vale');
  assert.equal(D.seqDupla(['2026-12-21'], ['2026-12-20'], hoje), 0, 'só conta dia em que os dois treinaram');
  assert.equal(D.semanasSeguidas(['2026-12-14', '2026-12-07', '2026-11-23'], '2026-12-21'), 2);
  assert.equal(D.semanasSeguidas(['2026-12-21', '2026-12-14'], '2026-12-21'), 2);
});

test('ligas: código, pódio, prêmio obrigatório dizer sim ou não e frase do campeão', () => {
  assert.match(L.gerarCodigo(), /^[A-HJ-NP-Z2-9]{6}$/);
  assert.deepEqual(L.podio([{ id: 1, xp: 0 }, { id: 2, xp: 50 }, { id: 3, xp: 90 }, { id: 4, xp: 50 }, { id: 5, xp: 10 }]).map((x) => x.id), [3, 2, 4]);
  assert.equal(L.premiosOk(undefined, []), 'Diga se vai ter prêmio ou não');
  assert.equal(L.premiosOk(false, []), null);
  assert.equal(L.premiosOk(true, ['']), 'Escreva o prêmio do 1º lugar');
  assert.equal(L.premiosOk(true, ['1 mês grátis']), null);
  assert.match(L.fraseVitoria({ tipo: 'academia', nome: 'Verão' }, 1, '1 mês grátis'), /^Parabéns! Você ganhou a competição Verão.*em breve a academia entrará em contato/i);
  assert.match(L.fraseVitoria({ tipo: 'amigos', nome: 'Os Brabos', combinado: 'quem perder paga o açaí' }, 2, null), /2º.*açaí/);
});

test('fluxo: plano, meta, dupla, reações, dobro, ligas de academia/amigos e temporada oficial', { skip: !URL_BANCO && 'defina TEST_DATABASE_URL' }, async () => {
  Object.assign(process.env, { DATABASE_URL: URL_BANCO, SESSION_SECRET: 'x'.repeat(40), ADMIN_EMAIL: 'admin@teste.dev', ADMIN_SENHA: 'senha-admin-123', LOGIN_POR_MINUTO: '1000', GEMINI_API_KEY: 'simulado' });
  const db = require('../src/db');
  await db.garantirSchema();
  await db.q('TRUNCATE parceiros, academias, login_falhas, xp_temporadas RESTART IDENTITY CASCADE');
  await db.q(require('fs').readFileSync(require('path').join(__dirname, '..', 'db', 'schema.sql'), 'utf8'));
  const app = require('../src/app');
  const srv = app.listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  const cliente = () => {
    let cookie = '';
    return async (metodo, url, corpo, h = {}) => {
      const r = await fetch(base + url, { method: metodo, headers: { 'Content-Type': 'application/json', cookie, ...h }, body: corpo ? JSON.stringify(corpo) : undefined });
      const sc = r.headers.get('set-cookie');
      if (sc) cookie = sc.split(';')[0];
      return { status: r.status, j: (r.headers.get('content-type') || '').includes('json') ? await r.json() : null };
    };
  };
  const HOJE = "(now() AT TIME ZONE 'America/Sao_Paulo')::date";
  try {
    const dono = cliente(), ana = cliente(), bia = cliente(), caio = cliente();
    const login = await dono('POST', '/api/login', { email: 'admin@teste.dev', senha: 'senha-admin-123' });
    const ac = await db.q1("INSERT INTO academias (parceiro_id, nome, instancia, webhook_token, handle) VALUES ($1, 'Academia D', 'inst-d', 'tok-d', 'acd') RETURNING id", [login.j.id]);
    await dono('POST', `/api/academias/${ac.id}/xp/ativo`, { ativo: true });
    for (const [c, n] of [[ana, 'ana'], [bia, 'bia'], [caio, 'caio']]) {
      assert.equal((await c('POST', '/api/xp/cadastro', { academia: 'acd', nome: n, email: `${n}@d.dev`, senha: '12345678', peso: 70, aceite: true })).status, 200);
    }
    const id = async (n) => (await db.q1('SELECT id FROM xp_alunos WHERE email = $1', [`${n}@d.dev`])).id;
    const [aId, bId] = [await id('ana'), await id('bia')];

    // Onboarding já começa em 2 de 5 (conta + peso)
    let ex = await ana('GET', '/api/xp/extra');
    assert.equal(ex.status, 200);
    assert.equal(ex.j.onboarding.feitos, 2);
    assert.equal(ex.j.semana.meta, null);

    // Plano: hora válida, vale amanhã; cron só com a chave
    assert.equal((await ana('POST', '/api/xp/plano', { hora: '25:00' })).status, 400);
    assert.equal((await ana('POST', '/api/xp/plano', { hora: '06:30' })).status, 200);
    assert.equal((await ana('GET', '/api/xp/extra')).j.plano.eh_hoje, false);
    assert.equal((await cliente()('POST', '/api/xp/cron/plano')).status, 403);
    await db.q("INSERT INTO ajustes (chave, valor) VALUES ('xp_cron_chave', 'segredo-teste') ON CONFLICT (chave) DO UPDATE SET valor = 'segredo-teste'");
    await db.q(`UPDATE xp_alunos SET plano_dia = ${HOJE}, plano_hora = '00:00' WHERE id = $1`, [aId]);
    assert.equal((await cliente()('POST', '/api/xp/cron/plano', null, { 'x-cron-chave': 'segredo-teste' })).j.enviados, 1);
    assert.equal((await cliente()('POST', '/api/xp/cron/plano', null, { 'x-cron-chave': 'segredo-teste' })).j.enviados, 0, 'um aviso por dia');

    // Meta da semana 1 dia: treinar fecha a semana perfeita (+30 uma vez)
    assert.equal((await ana('PUT', '/api/xp/meta-semana', { meta: 9 })).status, 400);
    await ana('PUT', '/api/xp/meta-semana', { meta: 1 });
    await ana('POST', '/api/xp/treinei');
    assert.equal((await ana('GET', '/api/xp/extra')).j.semana.perfeita_nova, 30);
    assert.equal((await ana('GET', '/api/xp/extra')).j.semana.perfeita_nova, 0);

    // Marco de 7 dias: sequência de 7 dá selo e +25
    await db.q(`INSERT INTO xp_treinos (aluno_id, academia_id, dia, xp) SELECT $1, $2, ${HOJE} - g, 20 FROM generate_series(1, 6) g`, [aId, ac.id]);
    ex = await ana('GET', '/api/xp/extra');
    assert.deepEqual(ex.j.marco_novo, { dias: 7, xp: 25 });
    assert.equal(ex.j.marcos[0].tem, true);
    assert.deepEqual((await bia('GET', `/api/xp/selos/${aId}`)).j, [7]);

    // Dupla: convite, aceite, sequência conjunta
    assert.equal((await ana('POST', '/api/xp/duplas', { alvo_id: aId })).status, 400);
    const du = await ana('POST', '/api/xp/duplas', { alvo_id: bId });
    assert.equal(du.status, 200);
    assert.equal((await bia('POST', '/api/xp/duplas', { alvo_id: aId })).status, 400, 'par repetido');
    assert.equal((await bia('POST', `/api/xp/duplas/${du.j.id}/aceitar`)).status, 200);
    await bia('POST', '/api/xp/treinei');
    const dupla = (await ana('GET', '/api/xp/extra')).j.duplas[0];
    assert.equal(dupla.status, 'ativa');
    assert.equal(dupla.sequencia, 1);
    assert.equal(dupla.outro_hoje, true);

    // Reações: toque curte, segurar troca a reação sem descurtir
    const post = (await bia('POST', '/api/xp/posts', { texto: 'perna' })).j.id;
    assert.equal((await ana('POST', `/api/xp/posts/${post}/curtir`)).j.minha_reacao, 'coracao');
    const fogo = await ana('POST', `/api/xp/posts/${post}/curtir`, { reacao: 'fogo' });
    assert.equal(fogo.j.minha_reacao, 'fogo');
    assert.equal(fogo.j.curtidas, 1);
    assert.deepEqual((await bia('GET', '/api/xp/feed')).j.find((p) => p.id === post).reacoes, ['fogo']);
    assert.equal((await ana('POST', `/api/xp/posts/${post}/curtir`)).j.curti, false, 'toque rápido descurte');

    // XP em dobro: janela aberta dobra o post com foto
    await db.q("UPDATE xp_alunos SET dobro_ate = now() + interval '15 minutes' WHERE id = $1", [aId]);
    const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const pf = await ana('POST', '/api/xp/posts', { foto: png });
    assert.equal(pf.j.bonus, 20);
    assert.equal(pf.j.dobro, 10);

    // Liga da academia: precisa dizer se tem prêmio; só uma aberta; campeão recebe o card
    const lig = (b) => dono('POST', `/api/academias/${ac.id}/xp/ligas`, b);
    assert.equal((await lig({ nome: 'Verão', inicio: '2026-01-01', fim: '2099-01-31' })).status, 400, 'sem dizer se tem prêmio');
    const hoje = (await db.q1(`SELECT to_char(${HOJE}, 'YYYY-MM-DD') AS d`)).d;
    const nova = await lig({ nome: 'Verão', inicio: hoje, fim: hoje, tem_premio: true, premios: ['1 mês grátis', 'Camiseta', ''] });
    assert.equal(nova.status, 200);
    assert.equal((await lig({ nome: 'Outra', inicio: hoje, fim: hoje, tem_premio: false })).status, 409);
    let ls = await ana('GET', '/api/xp/ligas');
    assert.equal(ls.j.academia.nome, 'Verão');
    assert.equal(ls.j.academia.minha_pos, 1);
    assert.equal(ls.j.academia.tem_premio, true);
    assert.equal((await dono('POST', `/api/academias/${ac.id}/xp/ligas/${nova.j.id}/encerrar`)).status, 200);
    ls = await ana('GET', '/api/xp/ligas');
    assert.equal(ls.j.academia, null);
    assert.equal(ls.j.campeao_academia.vencedores[0].nome, 'ana');
    assert.equal(ls.j.vitorias[0].premio, '1 mês grátis');
    const notif = await db.q1("SELECT texto FROM xp_notificacoes WHERE aluno_id = $1 AND tipo = 'liga' ORDER BY id DESC LIMIT 1", [aId]);
    assert.match(notif.texto, /^Parabéns! Você ganhou a competição Verão/);
    await ana('POST', '/api/xp/ligas/vitorias/visto', { liga_id: nova.j.id });
    assert.equal((await ana('GET', '/api/xp/ligas')).j.vitorias.length, 0);
    const pn = await dono('GET', `/api/academias/${ac.id}/xp/ligas`);
    assert.equal(pn.j.encerradas[0].vencedores[0].nome, 'ana');
    assert.equal((await dono('POST', `/api/academias/${ac.id}/xp/ligas/${nova.j.id}/vencedores/1/entregue`)).j.entregue, true);

    // Liga de amigos: código, combinado sem dinheiro, entrar, encerrar
    assert.equal((await caio('POST', '/api/xp/ligas', { nome: 'Brabos', duracao: 'semana', combinado: 'quem perder paga R$ 50' })).status, 400);
    const am = await caio('POST', '/api/xp/ligas', { nome: 'Brabos', duracao: 'aberta', combinado: 'quem perder paga o açaí' });
    assert.equal(am.status, 200);
    assert.equal((await bia('POST', '/api/xp/ligas/entrar', { codigo: 'ZZZZZZ' })).status, 404);
    assert.equal((await bia('POST', '/api/xp/ligas/entrar', { codigo: am.j.codigo.toLowerCase() })).status, 200);
    assert.equal((await bia('GET', `/api/xp/ligas/${am.j.id}`)).j.participantes, 2);
    assert.equal((await ana('GET', `/api/xp/ligas/${am.j.id}`)).status, 404, 'não é membro');
    assert.equal((await bia('POST', `/api/xp/ligas/${am.j.id}/encerrar`)).status, 404, 'só quem criou encerra');
    assert.equal((await caio('POST', `/api/xp/ligas/${am.j.id}/encerrar`)).j.vencedores[0].nome, 'bia');

    // Temporada oficial: só admin encerra, com confirmação; nova começa amanhã
    const tp = await dono('GET', '/api/admin/gymates/temporada');
    assert.equal(tp.status, 200);
    assert.equal(tp.j.temporada.numero, 1);
    assert.equal((await ana('POST', '/api/admin/gymates/temporada/encerrar', { confirmar: 'ENCERRAR' })).status, 401, 'aluno não encerra');
    assert.equal((await dono('POST', '/api/admin/gymates/temporada/encerrar', {})).status, 400);
    const enc = await dono('POST', '/api/admin/gymates/temporada/encerrar', { confirmar: 'ENCERRAR' });
    assert.equal(enc.status, 200);
    assert.equal(enc.j.nova, 2);
    assert.ok(enc.j.subiram >= 1);
    const li = await ana('GET', '/api/xp/liga');
    assert.equal(li.j.temporada.numero, 2);
    assert.equal(li.j.divisao, 1, 'ana subiu pro Bronze');

    // Personal no centro: momentos do aluno, toque do personal (+5 XP, uma vez), painel e liga dos alunos
    const P = require('../src/xp-personal');
    assert.deepEqual(P.emRisco([{ id: 1, sequencia: 5, treinou_hoje: false }, { id: 2, sequencia: 9, treinou_hoje: true }, { id: 3, sequencia: 1, treinou_hoje: false }]).map((x) => x.id), [1]);
    const cId = await id('caio');
    await dono('POST', `/api/academias/${ac.id}/xp/alunos/${cId}/personal`);
    assert.equal((await ana('PUT', '/api/xp/meu-personal', { personal_id: cId })).status, 200);
    assert.equal((await bia('PUT', '/api/xp/meu-personal', { personal_id: cId })).status, 200);
    assert.equal((await ana('GET', '/api/xp/personal/painel')).status, 403, 'só personal');
    await P.momento(null, aId, 'recorde', 'rec:teste:1', 'recorde no Supino: 60 kg');
    await P.momento(null, aId, 'recorde', 'rec:teste:1', 'duplicado não entra');
    const ptp = await caio('GET', '/api/xp/personal/painel');
    assert.equal(ptp.status, 200);
    assert.equal(ptp.j.carteira.total, 2);
    const mom = ptp.j.momentos.find((m) => m.texto === 'recorde no Supino: 60 kg');
    assert.ok(mom && !mom.reconhecido_em);
    assert.equal(ptp.j.momentos.filter((m) => m.aluno_id === aId && m.tipo === 'recorde').length, 1);
    assert.equal((await caio('POST', `/api/xp/personal/momentos/${mom.id}/reagir`, { reacao: 'banana' })).status, 400);
    const xpAntes = (await ana('GET', '/api/xp/eu')).j.xp;
    const rg = await caio('POST', `/api/xp/personal/momentos/${mom.id}/reagir`, { reacao: 'forte' });
    assert.equal(rg.status, 200);
    assert.equal(rg.j.xp, P.XP_TOQUE);
    assert.equal((await caio('POST', `/api/xp/personal/momentos/${mom.id}/reagir`, { reacao: 'fogo' })).status, 409, 'uma vez por momento');
    assert.equal((await ana('GET', '/api/xp/eu')).j.xp, xpAntes + P.XP_TOQUE);
    const nt = await db.q1("SELECT texto FROM xp_notificacoes WHERE aluno_id = $1 AND tipo = 'personal' AND texto IS NOT NULL ORDER BY id DESC LIMIT 1", [aId]);
    assert.match(nt.texto, /💪.*Supino/);
    ex = await ana('GET', '/api/xp/extra');
    assert.equal(ex.j.toques.length, 1);
    assert.equal(ex.j.toques[0].reacao, 'forte');
    await ana('POST', '/api/xp/personal/toques/visto', { id: ex.j.toques[0].id });
    assert.equal((await ana('GET', '/api/xp/extra')).j.toques.length, 0);
    assert.equal((await caio('GET', '/api/xp/personal/painel')).j.carteira.toques, 1);
    assert.equal((await caio('POST', '/api/xp/personal/liga', { nome: 'Grana', duracao: 'semana', combinado: '20 reais' })).status, 400);
    const lp = await caio('POST', '/api/xp/personal/liga', { nome: 'Time do Caio', duracao: 'semana' });
    assert.equal(lp.status, 200);
    assert.equal(lp.j.membros, 2);
    assert.ok((await ana('GET', '/api/xp/ligas')).j.amigos.some((l) => l.nome === 'Time do Caio'));

    // Convite de personal: a academia cadastra pelo e-mail; ele cria a senha com o código
    const cv = await dono('POST', `/api/academias/${ac.id}/xp/personais`, { nome: 'Rita Personal', email: 'Rita@D.dev', telefone: '11999990000' });
    assert.equal(cv.status, 201);
    assert.match(cv.j.codigo, /^\d{6}$/);
    assert.ok(cv.j.link.includes('convite=1') && cv.j.link.includes(cv.j.codigo));
    assert.equal((await dono('GET', `/api/academias/${ac.id}/xp/personais`)).j.length, 1);
    const rita = cliente();
    const e1 = await rita('POST', '/api/xp/entrar', { email: 'rita@d.dev', senha: '' });
    assert.equal(e1.j.criar_senha, true, 'senha em branco abre "criar senha"');
    assert.equal(e1.j.academia, 'Academia D');
    assert.equal((await rita('POST', '/api/xp/entrar', { email: 'ninguem@d.dev', senha: '' })).status, 400);
    const errado = cv.j.codigo === '000000' ? '111111' : '000000';
    assert.equal((await rita('POST', '/api/xp/convite/aceitar', { email: 'rita@d.dev', codigo: errado, senha: '12345678', aceite: true })).status, 400, 'sem o código certo não cria');
    assert.equal((await rita('POST', '/api/xp/convite/aceitar', { email: 'rita@d.dev', codigo: cv.j.codigo, senha: '12345678', aceite: true })).status, 200);
    const eu = await rita('GET', '/api/xp/eu');
    assert.equal(eu.j.papel, 'personal');
    assert.equal(eu.j.academia_id, ac.id);
    assert.equal((await dono('GET', `/api/academias/${ac.id}/xp/personais`)).j.length, 0, 'convite some depois de aceito');
    assert.equal((await rita('POST', '/api/xp/convite/aceitar', { email: 'rita@d.dev', codigo: cv.j.codigo, senha: '12345678', aceite: true })).status, 404, 'código não serve duas vezes');
    assert.equal((await cliente()('POST', '/api/xp/entrar', { email: 'rita@d.dev', senha: '12345678' })).status, 200, 'entra normal depois');
    // E-mail que já é aluno daqui: vira personal na hora
    assert.equal((await dono('POST', `/api/academias/${ac.id}/xp/personais`, { email: 'bia@d.dev' })).j.promovido, true);

    // Retrospectiva do ano: só números do próprio aluno
    const rt = await ana('GET', '/api/xp/retro');
    assert.equal(rt.status, 200);
    assert.ok(rt.j.treinos >= 1 && rt.j.maior_sequencia >= 1, 'ana treinou no ano');
    assert.equal(typeof rt.j.kg, 'number');
    assert.equal((await ana('GET', '/api/xp/retro?ano=1999')).status, 400);

    // Notas acima da foto + Eu vou
    assert.equal((await ana('PUT', '/api/xp/nota', { texto: 'Perna hoje 19h, quem vem?' })).status, 200);
    const nts = (await caio('GET', '/api/xp/notas')).j;
    const nAna = nts.find((n) => n.texto === 'Perna hoje 19h, quem vem?');
    assert.ok(nAna, 'caio vê a nota da ana');
    assert.equal((await caio('POST', `/api/xp/notas/${nAna.id}/vou`, {})).j.eu_vou, true);
    assert.equal((await caio('POST', `/api/xp/notas/${nAna.id}/vou`, {})).status, 200, 'repetir não duplica');
    assert.equal((await ana('GET', '/api/xp/notas')).j[0].vao, 1, 'a dona vê 1 indo e a nota dela vem primeiro');
    assert.equal((await ana('POST', `/api/xp/notas/${nAna.id}/vou`, {})).status, 400, 'não dá Eu vou na própria');
    const nf = await db.q("SELECT count(*)::int AS n FROM xp_notificacoes WHERE tipo = 'nota' AND aluno_id = $1", [nAna.id]);
    assert.equal(nf[0].n, 1, 'um aviso só');
    await ana('PUT', '/api/xp/nota', { texto: '' });
    assert.ok(!(await caio('GET', '/api/xp/notas')).j.some((n) => n.id === nAna.id), 'nota apagada some');

    // Destaque do mês (escolhido no painel)
    assert.equal((await ana('GET', '/api/xp/destaque')).j, null);
    const dz = await dono('POST', `/api/academias/${ac.id}/xp/destaque`, { aluno_id: nAna.id, motivo: '22 treinos no mês' });
    assert.equal(dz.status, 200);
    const dst = (await caio('GET', '/api/xp/destaque')).j;
    assert.equal(dst.id, nAna.id);
    assert.equal(dst.motivo, '22 treinos no mês');
    assert.equal((await ana('POST', `/api/academias/${ac.id}/xp/destaque`, { aluno_id: nAna.id })).status === 200, false, 'aluno não escolhe destaque');

    // Ultrapassagem no ranking: roda sem quebrar
    const soc = require('../src/xp-social');
    assert.equal(typeof await soc.semanaXP(nAna.id), 'number');
    assert.equal(typeof await soc.avisarUltrapassados(nAna.id, ac.id, 0), 'number');
  } finally {
    srv.close();
  }
});
