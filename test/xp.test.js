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
  Object.assign(process.env, { DATABASE_URL: URL_BANCO, SESSION_SECRET: 'x'.repeat(40), ADMIN_EMAIL: 'admin@teste.dev', ADMIN_SENHA: 'senha-admin-123', LOGIN_POR_MINUTO: '1000', GEMINI_API_KEY: 'simulado' });
  const db = require('../src/db');
  await db.garantirSchema();
  await db.q('TRUNCATE parceiros, academias, login_falhas RESTART IDENTITY CASCADE');
  await db.q(require('fs').readFileSync(require('path').join(__dirname, '..', 'db', 'schema.sql'), 'utf8')); // o CASCADE leva o catálogo de exercícios junto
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
    const dono = cliente(), ana = cliente();
    const login = await dono('POST', '/api/login', { email: 'admin@teste.dev', senha: 'senha-admin-123' });
    assert.equal(login.status, 200);
    const ac = await db.q1(`INSERT INTO academias (parceiro_id, nome, instancia, webhook_token, handle) VALUES ($1, 'Academia Teste', 'inst-xp', 'tok-xp', 'acteste') RETURNING id`, [login.j.id]);
    // Sem colocar o app no painel, ninguém se cadastra
    assert.equal((await ana('GET', '/api/xp/academia/acteste')).status, 404, 'academia sem app não aparece');
    assert.equal((await ana('POST', '/api/xp/cadastro', { academia: 'acteste', nome: 'Ana', email: 'ana@teste.dev', senha: '12345678', peso: 70, aceite: true })).status, 403, 'sem app não cria conta');
    const colocar = await dono('POST', `/api/academias/${ac.id}/xp/ativo`, { ativo: true });
    assert.equal(colocar.j.ativo, true);

    const bruno = cliente();
    assert.equal((await ana('GET', '/api/xp/academia/acteste')).j.nome, 'Academia Teste');
    assert.equal((await ana('POST', '/api/xp/cadastro', { academia: 'acteste', nome: 'Ana', email: 'ana@teste.dev', senha: '12345678', peso: 70, aceite: false })).status, 400, 'sem aceite não cria');
    assert.equal((await ana('POST', '/api/xp/cadastro', { academia: 'nao-existe', nome: 'Ana', email: 'ana@teste.dev', senha: '12345678', peso: 70, aceite: true })).status, 404);
    assert.equal((await ana('POST', '/api/xp/cadastro', { academia: 'acteste', nome: 'Ana', email: 'ana@teste.dev', telefone: '(11) 90000-0000', senha: '12345678', peso: 70, aceite: true })).status, 200);
    assert.equal((await bruno('POST', '/api/xp/cadastro', { academia: '@acteste', nome: 'Bruno', email: 'ANA@teste.dev', senha: '12345678', peso: 70, aceite: true })).status, 409, 'e-mail repetido');
    assert.equal((await bruno('POST', '/api/xp/cadastro', { academia: '@acteste', nome: 'Bruno', email: 'bruno@teste.dev', senha: '12345678', peso: 70, aceite: true })).status, 200);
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
    // "Te passou no ranking" depende do dia da semana (ontem pode ser semana passada); fica testado em dopamina.test
    await db.q("DELETE FROM xp_notificacoes WHERE tipo = 'passou'");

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
    assert.deepEqual((await bruno('POST', `/api/xp/posts/${post.id}/curtir`)).j, { curti: true, curtidas: 1, minha_reacao: 'coracao' });
    assert.deepEqual((await bruno('POST', `/api/xp/posts/${post.id}/curtir`)).j, { curti: false, curtidas: 0, minha_reacao: null });
    await bruno('POST', `/api/xp/posts/${post.id}/comentarios`, { texto: 'Boa!' });
    assert.equal((await ana('GET', `/api/xp/posts/${post.id}/comentarios`)).j[0].texto, 'Boa!');
    // Notificações: curtir, descurtir e curtir de novo avisa uma vez só; comentário avisa o dono
    await bruno('POST', `/api/xp/posts/${post.id}/curtir`);
    assert.equal((await ana('GET', '/api/xp/notificacoes/novas')).j.n, 2);
    const ns = (await ana('GET', '/api/xp/notificacoes')).j;
    assert.deepEqual(ns.map((n) => n.tipo), ['comentario', 'curtida']);
    assert.equal(ns[0].texto, 'Boa!');
    assert.equal((await ana('GET', '/api/xp/notificacoes/novas')).j.n, 0, 'abrir a lista marca como lidas');
    assert.equal((await bruno('GET', '/api/xp/notificacoes/novas')).j.n, 0, 'ninguém é avisado da própria ação');
    assert.equal((await bruno('GET', `/api/xp/posts/${post.id}`)).j.id, post.id);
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
    await intruso('POST', '/api/xp/cadastro', { academia: 'acteste', nome: 'Caio', email: 'caio@teste.dev', senha: '12345678', peso: 70, aceite: true });
    assert.equal((await intruso('GET', `/api/xp/conversas/${d.id}/msgs`)).status, 404, 'quem não está na conversa não lê');

    // Musculação: catálogo, treino registrado, recorde, progresso, calendário, post com treino
    const exs = (await ana('GET', '/api/xp/exercicios')).j;
    const supino = exs.find((e) => e.nome === 'Supino reto'), lateral = exs.find((e) => e.nome === 'Elevação lateral');
    assert.ok(supino && lateral && exs.length >= 40);
    const meu = (await ana('POST', '/api/xp/exercicios', { nome: 'Supino na máquina X', grupo: 'Peito' })).j;
    assert.equal((await ana('POST', '/api/xp/exercicios', { nome: 'supino na MÁQUINA x' })).j.id, meu.id, 'não duplica');
    assert.ok(!(await bruno('GET', '/api/xp/exercicios')).j.some((e) => e.id === meu.id), 'exercício próprio é só do dono');
    // Histórico antigo: lateral com 14 kg há 30 dias
    const velha = await db.q1(`INSERT INTO xp_sessoes (aluno_id, academia_id, dia) VALUES ($1, $2, (now() AT TIME ZONE 'America/Sao_Paulo')::date - 30) RETURNING id`, [aId, ac.id]);
    await db.q('INSERT INTO xp_series (sessao_id, exercicio_id, ordem, kg, reps) VALUES ($1, $2, 0, 14, 12)', [velha.id, lateral.id]);
    assert.equal((await ana('POST', '/api/xp/sessoes', { series: [{ exercicio_id: supino.id, kg: 40, reps: 0 }] })).status, 400, 'repetição zero');
    assert.equal((await ana('POST', '/api/xp/sessoes', { series: [{ exercicio_id: meu.id + 999, kg: 40, reps: 8 }] })).status, 400);
    const ses = await ana('POST', '/api/xp/sessoes', { nome: 'Treino A', duracao_min: 44, series: [
      { exercicio_id: supino.id, kg: 40, reps: 10, descanso_seg: 90 }, { exercicio_id: supino.id, kg: 42.5, reps: 8 },
      { exercicio_id: lateral.id, kg: 16, reps: 12 }, { exercicio_id: lateral.id, kg: 22, reps: 8 }] });
    assert.equal(ses.status, 200);
    assert.equal(ses.j.ganho, 10, 'já tinha marcado Treinei hoje: só o bônus de registro');
    assert.equal(ses.j.volume, 400 + 340 + 192 + 176);
    assert.deepEqual(ses.j.recordes.map((x) => [x.nome, x.kg, x.antes]), [['Elevação lateral', 22, 14]], 'supino é a primeira vez: não é recorde');
    assert.equal((await ana('POST', '/api/xp/sessoes', { series: [{ exercicio_id: supino.id, kg: 40, reps: 10 }] })).j.ganho, 0, 'bônus uma vez por dia');
    const cz = await intruso('POST', '/api/xp/sessoes', { series: [{ exercicio_id: supino.id, kg: 20, reps: 10 }] });
    assert.equal(cz.j.ganho, 30, 'quem não marcou Treinei: registro conta como treino (20) + bônus (10)');
    assert.equal(cz.j.treinou_hoje, true);
    const prog = (await ana('GET', `/api/xp/progresso/${lateral.id}`)).j;
    assert.deepEqual(prog.pontos.map((p) => p.kg), [14, 22]);
    assert.deepEqual(prog.ultima.map((x) => x.kg), [16, 22], 'última vez, para repetir');
    const evo = (await ana('GET', '/api/xp/evolucao')).j.find((x) => x.id === lateral.id);
    assert.deepEqual([evo.primeiro, evo.atual, evo.recorde], [14, 22, 22]);
    assert.equal((await bruno('GET', `/api/xp/evolucao?aluno=${aId}`)).status, 403, 'aluno comum não vê evolução de outro');
    const cal = (await ana('GET', '/api/xp/calendario')).j;
    assert.ok(cal.some((d) => d.registrado && d.foto_id), 'hoje: treino registrado e foto do post');
    // Treino fica privado até virar post
    assert.equal((await bruno('GET', `/api/xp/sessoes/${ses.j.sessao_id}`)).status, 404);
    await ana('POST', '/api/xp/posts', { sessao_id: ses.j.sessao_id, texto: 'Treino A pago' });
    const comTreino = (await bruno('GET', '/api/xp/feed')).j.find((p) => p.sessao_id === ses.j.sessao_id);
    assert.equal(comTreino.sessao.exercicios, 2);
    assert.equal((await bruno('GET', `/api/xp/sessoes/${ses.j.sessao_id}`)).j.series.length, 4, 'postou: a academia vê o treino');
    assert.equal((await bruno('POST', '/api/xp/posts', { sessao_id: ses.j.sessao_id })).status, 404, 'não posta treino dos outros');

    // Stories: quem treinou hoje, eu primeiro
    const st = (await bruno('GET', '/api/xp/hoje')).j;
    assert.equal(st[0].id, bId, 'eu primeiro');
    assert.ok(st.some((s) => s.id === aId && s.foto_id && s.sessao), 'Ana: foto e treino do dia');
    assert.ok((await bruno('GET', '/api/xp/feed')).j.every((p) => p.ativo_hoje === true || p.ativo_hoje === false));

    // Alimentação: assistente estima, aluno salva, diário do dia, meta, foto privada até virar post
    assert.equal((await ana('POST', '/api/xp/refeicoes/analisar', {})).status, 400);
    const est = (await ana('POST', '/api/xp/refeicoes/analisar', { foto: png })).j;
    assert.ok(est.simulado && est.itens.length === 4 && est.kcal === 471, 'modo de teste devolve exemplo com totais');
    assert.equal((await ana('POST', '/api/xp/refeicoes', { itens: [] })).status, 400);
    const ref = (await ana('POST', '/api/xp/refeicoes', { tipo: 'almoco', foto: png, itens: [...est.itens, { nome: 'Suco', kcal: 'x', prot: -3 }] })).j;
    assert.equal(ref.kcal, 471, 'valores inválidos viram zero e o total é recalculado no servidor');
    await ana('POST', '/api/xp/refeicoes', { tipo: 'cafe', itens: [{ nome: 'Ovos', porcao_g: 100, kcal: 155, prot: 13, carb: 1, gord: 11 }] });
    let diario = (await ana('GET', '/api/xp/refeicoes')).j;
    assert.equal(diario.totais.kcal, 626);
    assert.ok(!diario.metas.padrao && diario.metas.peso === 70 && diario.semana.length === 7, 'meta já nasce do peso do cadastro');
    const meta = (await ana('PUT', '/api/xp/metas', { peso: 80, objetivo: 'ganhar' })).j;
    assert.deepEqual([meta.kcal, meta.prot, meta.gord, meta.carb], [2800, 160, 72, 378]);
    assert.equal((await ana('PUT', '/api/xp/metas', { peso: 80, objetivo: 'ganhar', prot: 180 })).j.prot, 180, 'ajuste à mão');
    assert.equal((await ana('GET', '/api/xp/refeicoes')).j.metas.prot, 180);
    assert.equal((await bruno('GET', `/api/xp/refeicoes?aluno=${aId}`)).status, 403, 'diário é do aluno e do personal');
    const fotoRef = (await ana('GET', `/api/xp/refeicoes/${ref.id}`)).j.foto_id;
    assert.equal((await bruno('GET', `/api/xp/fotos/${fotoRef}`)).status, 404, 'foto do prato é privada');
    assert.equal((await bruno('GET', `/api/xp/refeicoes/${ref.id}`)).status, 404);
    await ana('POST', '/api/xp/posts', { refeicao_id: ref.id, texto: 'Almoço pós treino' });
    const comRef = (await bruno('GET', '/api/xp/feed')).j.find((p) => p.refeicao_id === ref.id);
    assert.equal(comRef.refeicao.kcal, 471);
    assert.equal((await bruno('GET', `/api/xp/fotos/${fotoRef}`)).status, 200, 'postou: a academia vê');
    assert.equal((await bruno('POST', '/api/xp/posts', { refeicao_id: ref.id })).status, 404, 'não posta refeição dos outros');

    // Clubes: cria, entra, ranking do desafio, feed do clube e conversa em grupo
    assert.equal((await ana('POST', '/api/xp/clubes', { nome: 'x' })).status, 400);
    const clube = (await ana('POST', '/api/xp/clubes', { nome: 'Turma das 6h', desafio: 'volume', dias: 30 })).j;
    await bruno('POST', `/api/xp/clubes/${clube.id}/entrar`);
    await bruno('POST', `/api/xp/clubes/${clube.id}/entrar`);
    const cl = (await bruno('GET', `/api/xp/clubes/${clube.id}`)).j;
    assert.equal(cl.membros.length, 2);
    assert.equal(cl.membros[0].nome, 'Ana', 'Ana levantou mais kg no período');
    assert.ok(cl.fim && cl.sou_membro);
    assert.equal((await bruno('GET', '/api/xp/clubes')).j[0].membros, 2);
    assert.ok((await bruno('GET', '/api/xp/conversas')).j.some((c) => c.id === cl.conversa_id), 'entrou na conversa do clube');
    assert.ok((await bruno('GET', `/api/xp/feed?clube=${clube.id}`)).j.every((p) => [aId, bId].includes(p.autor_id)));
    assert.equal((await bruno('DELETE', `/api/xp/clubes/${clube.id}`)).status, 403, 'só quem criou apaga');
    await bruno('POST', `/api/xp/clubes/${clube.id}/sair`);
    assert.ok(!(await bruno('GET', '/api/xp/conversas')).j.some((c) => c.id === cl.conversa_id), 'saiu da conversa');
    assert.equal((await ana('DELETE', `/api/xp/clubes/${clube.id}`)).status, 200);

    // Denúncia e painel do dono
    await bruno('POST', `/api/xp/posts/${post.id}/denunciar`);
    await bruno('POST', `/api/xp/posts/${post.id}/denunciar`);
    const painel = (await dono('GET', `/api/academias/${ac.id}/xp`)).j;
    assert.equal(painel.alunos, 3);
    assert.equal(painel.treinos_hoje, 3, 'Caio contou ao registrar o treino');
    assert.equal(painel.denunciados[0].denuncias, 1, 'cada aluno denuncia uma vez');
    assert.equal(painel.alunos_lista.find((x) => x.nome === 'Ana').telefone, '5511900000000');
    await dono('POST', `/api/academias/${ac.id}/xp/posts/${post.id}/ocultar`);
    assert.ok(!(await bruno('GET', '/api/xp/feed')).j.some((p) => p.id === post.id), 'post removido some do feed');
    await dono('POST', `/api/academias/${ac.id}/xp/alunos/${bId}/personal`);
    assert.equal((await bruno('GET', '/api/xp/eu')).j.papel, 'personal');
    const lista = (await bruno('GET', '/api/xp/alunos')).j;
    assert.ok(lista.some((x) => x.nome === 'Ana') && lista.every((x) => typeof x.treinos_7d === 'number'), 'personal vê os alunos');
    assert.equal((await ana('GET', '/api/xp/alunos')).status, 403, 'aluno não vê a lista');

    // Mapa de músculos do período, comparado com o período anterior
    const mu = (await ana('GET', '/api/xp/musculos?dias=30')).j;
    const ombro = mu.grupos.find((g) => g.grupo === 'Ombros'), peito = mu.grupos.find((g) => g.grupo === 'Peito');
    assert.deepEqual([ombro.series, ombro.antes, peito.series, peito.antes], [2, 1, 3, 0], 'séries agora x 30 dias antes');
    assert.equal((await bruno('GET', `/api/xp/musculos?aluno=${aId}`)).status, 200, 'personal vê o corpo do aluno');
    assert.equal((await cliente()('GET', '/api/xp/musculos')).status, 401);

    // Aluno escolhe o personal; o personal é avisado e vê o aluno em destaque
    assert.equal((await bruno('GET', `/api/xp/refeicoes?aluno=${aId}`)).status, 403, 'personal não escolhido não vê a alimentação');
    const fotoPrivada = (await ana('POST', '/api/xp/refeicoes', { tipo: 'jantar', foto: png, itens: [{ nome: 'Sopa', kcal: 200 }] })).j;
    const fotoPrivadaId = (await ana('GET', `/api/xp/refeicoes/${fotoPrivada.id}`)).j.foto_id;
    assert.equal((await bruno('GET', `/api/xp/fotos/${fotoPrivadaId}`)).status, 404, 'personal não escolhido não vê foto do prato');
    assert.equal((await bruno('GET', `/api/xp/refeicoes/${ref.id}`)).status, 200, 'refeição postada continua visível pelo post');
    assert.deepEqual((await ana('GET', '/api/xp/personais')).j.map((x) => x.nome), ['Bruno']);
    assert.equal((await ana('PUT', '/api/xp/meu-personal', { personal_id: aId })).status, 404, 'só personal pode ser escolhido');
    assert.equal((await ana('PUT', '/api/xp/meu-personal', { personal_id: bId })).status, 200);
    assert.equal((await ana('GET', '/api/xp/eu')).j.personal.nome, 'Bruno');
    assert.equal((await bruno('GET', `/api/xp/refeicoes?aluno=${aId}`)).j.totais.kcal, 826, 'personal escolhido vê a alimentação');
    assert.equal((await bruno('PUT', `/api/xp/metas?aluno=${aId}`, { peso: 80, objetivo: 'perder' })).status, 200, 'e ajusta a meta');
    assert.equal((await bruno('GET', `/api/xp/fotos/${fotoPrivadaId}`)).status, 200, 'e vê a foto do prato');
    assert.equal((await bruno('GET', '/api/xp/alunos')).j[0].meu, true, 'aluno dele vem primeiro');
    assert.ok((await bruno('GET', '/api/xp/notificacoes')).j.some((n) => n.tipo === 'personal' && n.autor === 'Ana'));
    await ana('PUT', '/api/xp/meu-personal', { personal_id: bId });
    assert.equal((await db.q1("SELECT count(*)::int AS n FROM xp_notificacoes WHERE tipo = 'personal'")).n, 1, 'escolher de novo não repete o aviso');

    // @ do aluno: gerado do nome, editável, único
    assert.equal((await ana('GET', '/api/xp/eu')).j.usuario, 'ana');
    assert.equal((await ana('PUT', '/api/xp/eu', { nome: 'Ana', usuario: '@Ana.Fit' })).status, 200);
    assert.equal((await ana('GET', '/api/xp/eu')).j.usuario, 'ana.fit');
    assert.equal((await bruno('PUT', '/api/xp/eu', { nome: 'Bruno', usuario: 'ana.fit' })).status, 409, '@ é único');
    assert.equal((await bruno('PUT', '/api/xp/eu', { nome: 'Bruno', usuario: 'a!' })).status, 400);
    assert.equal((await bruno('GET', `/api/xp/perfil/${aId}`)).j.usuario, 'ana.fit');

    // Perfil estilo Instagram: foto, link, selo (só admin) e perfil comercial da academia
    assert.equal((await bruno('GET', `/api/xp/avatar/${aId}`)).status, 404, 'sem foto: app mostra iniciais');
    assert.equal((await ana('PUT', '/api/xp/eu/foto', { foto: 'data:text/plain;base64,AAAA' })).status, 400);
    const fp = (await ana('PUT', '/api/xp/eu/foto', { foto: png })).j;
    assert.ok(fp.foto_id);
    assert.equal((await bruno('GET', `/api/xp/avatar/${aId}`)).status, 200, 'foto de perfil é pública no app');
    assert.equal((await ana('PUT', '/api/xp/eu', { nome: 'Ana', link: 'instagram.com/ana' })).status, 200);
    assert.equal((await bruno('GET', `/api/xp/perfil/${aId}`)).j.link, 'https://instagram.com/ana');
    assert.equal((await ana('PUT', '/api/xp/eu', { nome: 'Ana', link: 'não é link' })).status, 400);
    assert.equal((await dono('POST', `/api/academias/${ac.id}/xp/verificar/${aId}`, { verificado: true })).j.verificado, true, 'admin verifica');
    assert.equal((await bruno('GET', `/api/xp/perfil/${aId}`)).j.verificado, true);
    const parc = await db.q1(`INSERT INTO parceiros (nome, email, senha_hash, papel) VALUES ('Parceiro', 'parc@teste.dev', $1, 'parceiro') RETURNING id`, [await require('../src/auth').hashSenha('senha-parc-123')]);
    await db.q('UPDATE academias SET parceiro_id = $1 WHERE id = $2', [parc.id, ac.id]);
    const parceiro = cliente();
    assert.equal((await parceiro('POST', '/api/login', { email: 'parc@teste.dev', senha: 'senha-parc-123' })).status, 200);
    assert.equal((await parceiro('POST', `/api/academias/${ac.id}/xp/verificar/${bId}`, { verificado: true })).status, 403, 'dono da academia não verifica');
    const pa = await dono('POST', `/api/academias/${ac.id}/xp/perfil-academia`, { email: 'contato@acteste.dev', senha: '12345678' });
    assert.equal(pa.status, 200);
    assert.equal((await dono('POST', `/api/academias/${ac.id}/xp/perfil-academia`, { email: 'outro@acteste.dev', senha: '12345678' })).status, 409, 'um perfil por academia');
    const academia = cliente();
    assert.equal((await academia('POST', '/api/xp/entrar', { email: 'contato@acteste.dev', senha: '12345678' })).status, 200);
    const euAc = (await academia('GET', '/api/xp/eu')).j;
    assert.deepEqual([euAc.papel, euAc.usuario], ['academia', 'acteste']);
    assert.equal((await dono('POST', `/api/academias/${ac.id}/xp/alunos/${euAc.id}/personal`)).status, 404, 'perfil da academia não vira personal');

    // Comunidade geral: post público aparece para outra academia; post da academia não
    const ac2 = await db.q1(`INSERT INTO academias (parceiro_id, nome, instancia, webhook_token, handle, xp_ativo) VALUES ($1, 'Outra Academia', 'inst-xp2', 'tok-xp2', 'outra', true) RETURNING id`, [login.j.id]);
    const caio = cliente();
    assert.equal((await caio('POST', '/api/xp/cadastro', { academia: 'outra', nome: 'Duda', email: 'duda@outra.dev', senha: '12345678', peso: 70, aceite: true })).status, 200);
    const pub = (await ana('POST', '/api/xp/posts', { texto: 'Para todo mundo', foto: png, publico: true })).j;
    const geral = (await caio('GET', '/api/xp/feed?escopo=geral')).j;
    assert.ok(geral.some((x) => x.id === pub.id && x.de_fora && x.academia === 'Academia Teste'), 'público aparece no geral');
    assert.ok(!geral.some((x) => x.id === p1.j.id), 'post da academia não vaza');
    assert.ok(!(await caio('GET', '/api/xp/feed')).j.some((x) => x.id === pub.id), 'feed da academia é só da academia');
    assert.equal((await caio('POST', `/api/xp/posts/${pub.id}/curtir`)).status, 200, 'curte post do geral');
    assert.equal((await caio('POST', `/api/xp/posts/${p1.j.id}/curtir`)).status, 404, 'não curte post fechado de outra academia');
    const fotoPub = geral.find((x) => x.id === pub.id).foto_id;
    assert.equal((await caio('GET', `/api/xp/fotos/${fotoPub}`)).status, 200);
    const fotoFechada = (await ana('GET', `/api/xp/posts/${p1.j.id}`)).j.foto_id;
    assert.equal((await caio('GET', `/api/xp/fotos/${fotoFechada}`)).status, 404, 'foto de post fechado não vaza');
    const perfilAna = (await caio('GET', `/api/xp/perfil/${aId}`)).j;
    assert.equal(perfilAna.de_fora, true);
    assert.equal(perfilAna.personal, null, 'personal de outra academia não aparece');
    assert.equal((await caio('GET', `/api/xp/perfil/${bId}`)).status, 404, 'quem não postou no geral fica fechado');
    assert.equal((await caio('GET', `/api/xp/musculos?aluno=${aId}`)).status, 403, 'evolução continua privada');
    assert.equal(ac2.id > 0, true);

    // Cadastro aberto: sem código de academia, entra na comunidade Gymates
    const aberta = await db.q1(`INSERT INTO academias (parceiro_id, nome, instancia, webhook_token, handle, xp_ativo) VALUES ($1, 'Gymates', 'inst-gm', 'tok-gm', 'gymates', true) RETURNING id`, [login.j.id]);
    const livre = cliente();
    assert.equal((await livre('POST', '/api/xp/cadastro', { nome: 'Livre', email: 'livre@teste.dev', senha: '12345678', peso: 70, aceite: true })).status, 200);
    assert.equal((await db.q1("SELECT academia_id FROM xp_alunos WHERE email = 'livre@teste.dev'")).academia_id, aberta.id);
    assert.equal((await livre('GET', '/api/xp/academia/gymates')).j.aberta, true, 'tela de cadastro não mostra "sua academia"');

    // Seguidores e seguindo
    assert.equal((await bruno('POST', `/api/xp/seguir/${aId}`)).j.seguidores, 1, 'Bruno segue Ana');
    assert.equal((await bruno('POST', `/api/xp/seguir/${aId}`)).j.seguidores, 1, 'seguir de novo não duplica');
    assert.equal((await caio('POST', `/api/xp/seguir/${aId}`)).j.eu_sigo, true, 'segue quem postou no geral');
    assert.equal((await caio('POST', `/api/xp/seguir/${bId}`)).status, 404, 'não segue perfil fechado de outra academia');
    assert.equal((await ana('POST', `/api/xp/seguir/${aId}`)).status, 400, 'não segue a si mesma');
    const pAna = (await bruno('GET', `/api/xp/perfil/${aId}`)).j;
    assert.deepEqual([pAna.seguidores, pAna.seguindo, pAna.eu_sigo], [2, 0, true]);
    assert.equal((await bruno('GET', '/api/xp/eu')).j.seguindo, 1);
    const segs = (await ana('GET', `/api/xp/perfil/${aId}/seguidores`)).j;
    assert.equal(segs.length, 2);
    assert.equal((await bruno('GET', `/api/xp/perfil/${bId}/seguindo`)).j[0].id, aId);
    assert.equal((await db.q1("SELECT count(*)::int AS n FROM xp_notificacoes WHERE tipo = 'seguir' AND aluno_id = $1", [aId])).n, 2, 'Ana é avisada');
    assert.equal((await bruno('POST', `/api/xp/seguir/${aId}`, { seguir: false })).j.seguidores, 1, 'deixa de seguir');
    await bruno('POST', `/api/xp/seguir/${aId}`);
    assert.equal((await db.q1("SELECT count(*)::int AS n FROM xp_notificacoes WHERE tipo = 'seguir' AND aluno_id = $1", [aId])).n, 2, 'seguir de novo no mesmo dia não repete o aviso');
    // Wi-Fi da academia: erros de senha de vários alunos no mesmo IP não travam os outros
    for (let i = 0; i < 10; i++) await cliente()('POST', '/api/xp/entrar', { email: `errou${i}@teste.dev`, senha: 'errada123' });
    assert.equal((await cliente()('POST', '/api/xp/entrar', { email: 'ana@teste.dev', senha: '12345678' })).status, 200, 'mesmo IP continua entrando');
    for (let i = 0; i < 8; i++) await cliente()('POST', '/api/xp/entrar', { email: 'caio@teste.dev', senha: 'errada123' });
    assert.equal((await cliente()('POST', '/api/xp/entrar', { email: 'caio@teste.dev', senha: '12345678' })).status, 429, 'conta com 8 erros trava');
    // Esqueci a senha: pede pelo WhatsApp, a academia gera a provisória no painel
    assert.equal((await cliente()('POST', '/api/xp/esqueci', { email: 'caio@teste.dev' })).status, 400, 'sem WhatsApp não pede');
    assert.equal((await cliente()('POST', '/api/xp/esqueci', { email: 'ninguem@teste.dev', whatsapp: '(21) 99999-0000' })).j.ok, true, 'e-mail sem conta responde igual');
    assert.equal((await cliente()('POST', '/api/xp/esqueci', { email: 'caio@teste.dev', whatsapp: '(21) 98888-7777' })).j.ok, true);
    await cliente()('POST', '/api/xp/esqueci', { email: 'caio@teste.dev', whatsapp: '(11) 90000-6666' }); // outra pessoa tenta trocar o destino
    const peds = (await dono('GET', `/api/academias/${ac.id}/xp/pedidos-senha`)).j;
    assert.deepEqual(peds.map((p) => [p.email, p.whatsapp]), [['caio@teste.dev', '5521988887777']], 'um pedido só, WhatsApp do 1º pedido mantido, sem o e-mail que não existe');
    assert.equal((await ana('GET', `/api/academias/${ac.id}/xp/pedidos-senha`)).status, 401, 'aluno não vê pedidos');
    const prov = (await dono('POST', `/api/academias/${ac.id}/xp/pedidos-senha/${peds[0].id}`)).j;
    assert.equal(prov.senha.length, 10);
    assert.equal((await dono('GET', `/api/academias/${ac.id}/xp/pedidos-senha`)).j.length, 0, 'pedido resolvido some');
    const caioV = cliente();
    assert.equal((await caioV('POST', '/api/xp/entrar', { email: 'caio@teste.dev', senha: prov.senha })).status, 200, 'provisória destrava e entra');
    assert.equal((await caioV('PUT', '/api/xp/eu/senha', { atual: 'errada123', nova: 'novasenha1' })).status, 400, 'senha atual errada');
    assert.equal((await caioV('PUT', '/api/xp/eu/senha', { atual: prov.senha, nova: 'curta' })).status, 400, 'senha nova curta');
    assert.equal((await caioV('PUT', '/api/xp/eu/senha', { atual: prov.senha, nova: 'novasenha1' })).status, 200);
    assert.equal((await caioV('GET', '/api/xp/eu')).status, 200, 'continua logado depois de trocar');
    assert.equal((await cliente()('POST', '/api/xp/entrar', { email: 'caio@teste.dev', senha: 'novasenha1' })).status, 200, 'entra com a nova');
    await dono('POST', `/api/academias/${ac.id}/xp/alunos/${bId}/pausar`);
    assert.equal((await bruno('GET', '/api/xp/eu')).status, 401, 'pausado sai do app');
    assert.equal((await cliente()('POST', '/api/xp/entrar', { email: 'bruno@teste.dev', senha: '12345678' })).status, 403);
    assert.equal((await ana('GET', `/api/academias/${ac.id}/xp`)).status, 401, 'aluno não acessa o painel');
  } finally {
    srv.close();
    await db.pool.end();
  }
});

test('volume e recordes do treino', () => {
  const { volume, recordes } = require('../src/xp-treino');
  assert.equal(volume([{ kg: 10, reps: 10 }, { kg: '2.5', reps: 4 }]), 110);
  assert.deepEqual(recordes([{ exercicio_id: 1, kg: 20 }, { exercicio_id: 1, kg: 25 }, { exercicio_id: 2, kg: 50 }, { exercicio_id: 3, kg: 10 }], { 1: '22.5', 3: 10 }),
    [{ exercicio_id: 1, kg: 25, antes: 22.5 }]);
});

test('alimentação: itens, totais e meta de partida', () => {
  const { limparItens, totais, metasPadrao } = require('../src/xp-comida');
  const itens = limparItens([{ nome: ' Arroz ', porcao_g: 150, kcal: 192.4, prot: 3.84, carb: 42, gord: 0.3 }, { nome: '', kcal: 999 }, { nome: 'Doce', kcal: 99999, prot: -1 }]);
  assert.deepEqual(itens.map((x) => [x.nome, x.kcal, x.prot]), [['Arroz', 192, 3.8], ['Doce', 5000, 0]]);
  assert.deepEqual(totais(itens), { kcal: 5192, prot: 3.8, carb: 42, gord: 0.3 });
  assert.deepEqual(metasPadrao(60, 'perder'), { kcal: 1560, prot: 132, gord: 54, carb: 137 });
  assert.equal(metasPadrao(undefined, 'xyz').kcal, 2170, 'sem peso usa 70 kg e objetivo manter');
});

test('robô do WhatsApp só cita o app quando a academia colocou o app', () => {
  const L = require('../src/logica');
  const { linkCadastro } = require('../src/xp');
  const link = linkCadastro('acteste');
  assert.match(link, /\/criar-conta\?a=acteste$/);
  assert.ok(L.montarPrompt({ dados: { nome: 'X' } }, { app: { nome: 'Gymates', link } }).includes(link));
  assert.ok(!L.montarPrompt({ dados: { nome: 'X' } }).includes('criar-conta'));
});

test('ficha: faixa de reps, sugestão de carga (progressão dupla) e rotação', () => {
  const { faixa, sugestao, proxima } = require('../src/xp-ficha');
  assert.deepEqual(faixa('8-12'), { min: 8, max: 12 });
  assert.deepEqual(faixa('10'), { min: 10, max: 10 });
  assert.equal(faixa('12-8'), null);
  assert.equal(faixa('abc'), null);
  const item = { series: 3, reps: '8-12', kg: 40 };
  assert.deepEqual(sugestao(item, []), { kg: 40, subiu: false });
  assert.deepEqual(sugestao(item, [{ kg: 40, reps: 12 }, { kg: 40, reps: 12 }, { kg: 40, reps: 12 }]), { kg: 42.5, subiu: true });
  assert.deepEqual(sugestao(item, [{ kg: 40, reps: 12 }, { kg: 40, reps: 10 }, { kg: 40, reps: 9 }]), { kg: 40, subiu: false });
  assert.deepEqual(sugestao({ series: 2, reps: '15', kg: 8 }, [{ kg: 8, reps: 15 }, { kg: 8, reps: 15 }]), { kg: 9, subiu: true });
  const fs = [{ id: 5 }, { id: 9 }, { id: 2 }];
  assert.equal(proxima(fs, null), 5);
  assert.equal(proxima(fs, 5), 9);
  assert.equal(proxima(fs, 2), 5);
  assert.equal(proxima([], 1), null);
});

test('push: texto e destino de cada notificação', () => {
  const { mensagem } = require('../src/xp-push');
  assert.equal(mensagem({ tipo: 'curtida', autor: 'Ana', post_id: 4 }).corpo, 'Ana curtiu seu post');
  assert.equal(mensagem({ tipo: 'comentario', autor: 'Ana', texto: 'Monstro!', post_id: 4 }).corpo, 'Ana comentou: Monstro!');
  assert.equal(mensagem({ tipo: 'seguir', autor: 'Caio', autor_id: 9 }).url, '/xp#perfil/9');
  assert.equal(mensagem({ tipo: 'clube', autor: 'Caio', clube: 'Supino 100', clube_id: 3 }).url, '/xp#clube/3');
});

test('jogo: baú de 10 a 50, bônus de volta e vencedor do duelo', () => {
  const { sortearBau, voltou, vencedor } = require('../src/xp-jogo');
  assert.equal(sortearBau(() => 0), 10);
  assert.equal(sortearBau(() => 0.999999), 50);
  assert.equal(voltou(['2026-12-18', '2026-12-16'], '2026-12-18'), true);
  assert.equal(voltou(['2026-12-18', '2026-12-17'], '2026-12-18'), false);
  assert.equal(voltou(['2026-12-18'], '2026-12-18'), false); // primeiro treino não é "volta"
  assert.equal(voltou(['2026-12-16', '2026-12-10'], '2026-12-18'), false); // ainda não voltou hoje
  assert.equal(vencedor({ id: 1, placar: 3 }, { id: 2, placar: 2 }), 1);
  assert.equal(vencedor({ id: 1, placar: 2 }, { id: 2, placar: 2 }), null);
});

test('push: curtidas reais em rajada e lembrete de sequência', () => {
  const { rajadas, mensagem } = require('../src/xp-push');
  const { lembrete } = require('../src/xp-jogo');
  const r = rajadas([
    { aluno_id: 1, post_id: 7, autor: 'Ana', autor_id: 2, tipo: 'curtida', criado_em: '2026-12-18T10:00:00Z' },
    { aluno_id: 1, post_id: 7, autor: 'Caio', autor_id: 3, tipo: 'curtida', criado_em: '2026-12-18T10:05:00Z' },
    { aluno_id: 1, post_id: 7, autor: 'Bia', autor_id: 4, tipo: 'curtida', criado_em: '2026-12-18T10:01:00Z' },
    { aluno_id: 1, post_id: 8, autor: 'Ana', autor_id: 2, tipo: 'curtida', criado_em: '2026-12-18T10:00:00Z' },
  ]);
  assert.equal(r.length, 2);
  assert.equal(mensagem(r[0]).corpo, 'Caio e mais 2 pessoas curtiram seu post 🔥');
  assert.equal(mensagem(r[1]).corpo, 'Ana curtiu seu post');
  assert.match(lembrete('Davi Volotão', 12).corpo, /^Davi, sua sequência acaba à meia-noite/);
});

test('escudo, aposta, liga e aulas: regras puras', () => {
  const { usaEscudo, ganhaEscudo, sequencia } = require('../src/xp');
  const { apostaOk, moverLiga } = require('../src/xp-jogo');
  const { proximas } = require('../src/xp-aulas');
  // Escudo: só quando faltou exatamente ontem
  assert.equal(usaEscudo(['2026-12-19'], '2026-12-21'), true);
  assert.equal(usaEscudo(['2026-12-20'], '2026-12-21'), false);
  assert.equal(usaEscudo(['2026-12-18'], '2026-12-21'), false);
  assert.equal(sequencia(['2026-12-21', '2026-12-20', '2026-12-19'], '2026-12-21'), 3); // dia 20 protegido conta
  assert.equal(ganhaEscudo(7, 0), true);
  assert.equal(ganhaEscudo(14, 2), false);
  assert.equal(ganhaEscudo(6, 0), false);
  // Aposta: valor da lista e dentro do saldo
  assert.equal(apostaOk(25, 30), true);
  assert.equal(apostaOk(25, 20), false);
  assert.equal(apostaOk(30, 500), false);
  assert.equal(apostaOk(0, 0), true);
  // Liga: terço de cima sobe, quem fez 0 desce (menos na primeira divisão)
  const m = moverLiga([{ id: 1, xp: 300 }, { id: 2, xp: 100 }, { id: 3, xp: 0 }], 2);
  assert.deepEqual(m.map((x) => x.para), [3, 2, 1]);
  assert.equal(moverLiga([{ id: 1, xp: 0 }], 0)[0].para, 0);
  assert.equal(moverLiga([{ id: 1, xp: 999 }], 4)[0].para, 4);
  // Aulas: segunda 19h e quarta 7h a partir de uma segunda (2026-12-21)
  const p = proximas([{ id: 1, dia_semana: 1, hora: '19:00' }, { id: 2, dia_semana: 3, hora: '07:00' }], '2026-12-21', 1);
  assert.deepEqual(p.map((x) => [x.id, x.data, x.hoje]), [[1, '2026-12-21', true], [2, '2026-12-23', false]]);
});
