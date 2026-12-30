// MeuZapi XP: app web do aluno (feed estilo Instagram, conversas estilo WhatsApp, treino vale XP).
// Conta própria do aluno (cookie "mzx"), separada do painel. O dono vê tudo pelo painel da MeuZapi.
const db = require('./db');
const push = require('./xp-push');
const A = require('./auth');
const { rede, VISIVEL: PERFIL_VISIVEL } = require('./xp-perfil');
const dsf = require('./xp-desafios');

const COOKIE = 'mzx';
const HOJE = "(now() AT TIME ZONE 'America/Sao_Paulo')::date";
const XP_TREINO = 20;
const XP_FOTO = 10; // post com foto no dia do treino, uma vez por dia
// Marca do app do aluno: nome e endereço próprios (definidos na Vercel). Sem XP_URL, fica em /xp no mesmo domínio.
const APP = {
  nome: (process.env.XP_NOME || 'Gymates').trim(),
  host: (process.env.XP_HOST || '').trim().toLowerCase(),
};
const linkApp = (req) => (APP.host ? `https://${APP.host}`
  : `${(process.env.PUBLIC_URL || `${req.get('x-forwarded-proto') || req.protocol}://${req.get('host')}`).replace(/\/$/, '')}/xp`);
// Link de cadastro sem requisição (usado pelo robô do WhatsApp)
const linkCadastro = (handle) => `${APP.host ? `https://${APP.host}` : `${(process.env.PUBLIC_URL || 'https://meuzapi.vercel.app').replace(/\/$/, '')}/xp`}/criar-conta?a=${encodeURIComponent(handle || '')}`;
// No app do aluno, muita gente entra pelo mesmo Wi-Fi da academia
const FALHAS_POR_IP = 40;
// Comunidade aberta: quem se cadastra sem código de academia
const ABERTA = (process.env.XP_COMUNIDADE || 'gymates').toLowerCase();
const porMinutoIp = () => Math.max(30, Number(process.env.LOGIN_POR_MINUTO) || 0);
const SEM_APP = 'Essa academia ainda não colocou o app. Fale com a recepção.';

// ---------- Regras de pontos (puras, testadas) ----------
// Nível n precisa de 100 * n * (n - 1) / 2 XP: 0, 100, 300, 600, 1000...
function nivel(xp) {
  const n = Math.floor((1 + Math.sqrt(1 + (8 * Math.max(0, xp)) / 100)) / 2);
  const base = (100 * n * (n - 1)) / 2, prox = (100 * (n + 1) * n) / 2;
  const faixa = n >= 15 ? 'Diamante' : n >= 10 ? 'Ouro' : n >= 5 ? 'Prata' : 'Bronze';
  return { nivel: n, faixa, xp, inicio: base, proximo: prox };
}
// Sequência: +5 XP por dia seguido, até +30 (dia 7 em diante).
const xpDoTreino = (sequenciaAntes) => XP_TREINO + Math.min(sequenciaAntes, 6) * 5;

// Dias seguidos até "hoje" (ou até ontem, se ainda não treinou hoje). dias: 'AAAA-MM-DD' em ordem decrescente.
function sequencia(dias, hoje) {
  const um = 864e5, t = (d) => Date.parse(`${d}T00:00:00Z`);
  let ref = t(hoje), n = 0;
  if (dias[0] !== hoje) ref -= um;
  for (const d of dias) {
    if (t(d) === ref) { n++; ref -= um; } else if (t(d) < ref) break;
  }
  return n;
}

// Escudo de sequência (puro, testado): usa quando o último dia é anteontem (faltou só ontem).
const usaEscudo = (dias, hoje) => !!dias[0] && Date.parse(`${hoje}T00:00:00Z`) - Date.parse(`${dias[0]}T00:00:00Z`) === 2 * 864e5;
// Ganha 1 escudo a cada 7 dias seguidos, guardando no máximo 2.
const ganhaEscudo = (seq, guardados) => seq > 0 && seq % 7 === 0 && guardados < MAX_ESCUDOS;
const MAX_ESCUDOS = 2;
// Dias que contam na sequência: treinos + dias protegidos por escudo (decrescente). soTreino: só treinos.
async function diasSeq(id, soTreino = false) {
  const r = await db.q(`SELECT to_char(dia, 'YYYY-MM-DD') AS d FROM (SELECT dia FROM xp_treinos WHERE aluno_id = $1
    ${soTreino ? '' : 'UNION SELECT dia FROM xp_escudos WHERE aluno_id = $1'}) z ORDER BY dia DESC LIMIT 400`, [id]);
  return r.map((x) => x.d);
}
async function ganharEscudo(id, r) {
  if (!r.treinou_hoje || !ganhaEscudo(r.sequencia, r.escudos)) return false;
  return !!(await db.q1(`INSERT INTO xp_bonus (aluno_id, chave, tipo, xp) VALUES ($1, $2, 'escudo', 0) ON CONFLICT (chave) DO NOTHING RETURNING id`,
    [id, `escudo:${id}:${r.sequencia}:${Date.now() - (Date.now() % 864e5)}`]));
}

const limpar = (s, max) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
const emailOk = (e) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(e);

function montar(app, { rota, Erro, travado, registrarFalha, passaNaCatraca, logado, soConversas, soAdmin, minhaAcademia }) {
  // ---------- Sessão do aluno ----------
  const aluno = rota(async (req, res, next) => {
    const s = A.lerSessao(req, COOKIE);
    const a = s && await db.q1(`SELECT x.id, x.nome, x.email, x.papel, x.ativo, x.senha_hash, x.academia_id, x.bio, x.personal_id, x.usuario, x.foto_id, x.link, x.verificado, ac.nome AS academia, ac.handle, ac.xp_ativo
      FROM xp_alunos x JOIN academias ac ON ac.id = x.academia_id WHERE x.id = $1`, [s.id]);
    if (a && !a.xp_ativo) throw new Erro(401, SEM_APP);
    if (!a || !a.ativo || !A.chaveIgual(s.v, A.versaoSenha(a.senha_hash))) throw new Erro(401, 'Entre de novo na sua conta');
    // Salvar login: quem marcou "manter conectado" e usa o app nunca é deslogado (renova 30 dias a cada uso, no máximo 1x por dia)
    if (s.m && s.exp - Date.now() < 29 * 864e5) A.criarSessao(res, a, req, true, COOKIE);
    delete a.senha_hash;
    req.aluno = a;
    next();
  });

  app.get('/api/xp/academia/:handle', rota(async (req, res) => {
    const a = await db.q1("SELECT nome, handle FROM academias WHERE handle = $1 AND status <> 'suspensa' AND xp_ativo", [limpar(req.params.handle, 30).toLowerCase()]);
    if (!a) throw new Erro(404, 'Academia não encontrada. Confira o código com a recepção.');
    res.json({ ...a, aberta: a.handle === ABERTA });
  }));

  app.post('/api/xp/cadastro', rota(async (req, res) => {
    if (!passaNaCatraca(`xp:${req.ip}`, porMinutoIp())) throw new Erro(429, 'Muitas tentativas seguidas. Espere 1 minuto.');
    const nome = limpar(req.body.nome, 60), email = limpar(req.body.email, 200).toLowerCase(), senha = String(req.body.senha || '');
    // Sem código de academia: entra na comunidade aberta do Gymates (fase de testes; depois cada um é direcionado à sua academia)
    const handle = limpar(req.body.academia, 30).replace(/^@/, '').toLowerCase() || ABERTA;
    let tel = String(req.body.telefone || '').replace(/\D/g, '').slice(0, 15);
    if (tel && tel.length <= 11) tel = `55${tel}`; // DDD + número: põe o código do Brasil
    if (tel && tel.length < 12) throw new Erro(400, 'WhatsApp inválido. Use DDD + número.');
    if (nome.length < 2) throw new Erro(400, 'Digite seu nome');
    if (!emailOk(email)) throw new Erro(400, 'E-mail inválido');
    if (senha.length < 8 || senha.length > 200) throw new Erro(400, 'A senha precisa ter pelo menos 8 caracteres');
    const peso = Number(String(req.body.peso ?? '').replace(',', '.'));
    if (!(peso >= 30 && peso <= 250)) throw new Erro(400, 'Informe seu peso em kg (entre 30 e 250)');
    if (req.body.aceite !== true) throw new Erro(400, 'Aceite os Termos e a Política de Privacidade para continuar');
    const ac = await db.q1("SELECT id, xp_ativo FROM academias WHERE handle = $1 AND status <> 'suspensa'", [handle]);
    if (!ac) throw new Erro(404, 'Academia não encontrada. Confira o código com a recepção.');
    if (!ac.xp_ativo) throw new Erro(403, SEM_APP);
    const novo = await db.q1(`INSERT INTO xp_alunos (academia_id, nome, email, senha_hash, telefone) VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (email) DO NOTHING RETURNING id, senha_hash`, [ac.id, nome, email, await A.hashSenha(senha), tel || null]);
    if (!novo) throw new Erro(409, 'Esse e-mail já tem conta. Entre com sua senha.');
    const m = require('./xp-comida').metasPadrao(peso, 'manter');
    await db.q('INSERT INTO xp_metas (aluno_id, peso, objetivo, kcal, prot, carb, gord) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (aluno_id) DO NOTHING',
      [novo.id, Math.round(peso * 10) / 10, 'manter', m.kcal, m.prot, m.carb, m.gord]);
    // Origem do cadastro + evento CompleteRegistration para Meta/Google (ponte desligada = simulação; src/sinais.js)
    await require('./sinais').aoCadastroXp(req, { id: novo.id, academia_id: ac.id, nome, email, telefone: tel || null }, req.body.sinal);
    A.criarSessao(res, novo, req, true, COOKIE);
    res.json({ ok: true });
  }));

  app.post('/api/xp/entrar', rota(async (req, res) => {
    if (!passaNaCatraca(`xp:${req.ip}`, porMinutoIp())) throw new Erro(429, 'Muitas tentativas seguidas. Espere 1 minuto.');
    const email = limpar(req.body.email, 200).toLowerCase(), senha = String(req.body.senha || '').slice(0, 200);
    // Personal convidado pela academia: e-mail sem senha abre a aba "Criar senha"
    if (!senha) {
      const c = emailOk(email) && await require('./xp-personal').convite(email);
      if (c) return res.json({ criar_senha: true, academia: c.academia, nome: c.nome });
      throw new Erro(400, 'Digite sua senha');
    }
    // Trava por e-mail (8 erros) e por IP com folga maior: o Wi-Fi da academia é o mesmo IP para todos os alunos
    const chaves = [`xp:${email}`, `xpip:${req.ip}`];
    if (await travado([chaves[0]]) || await travado([chaves[1]], FALHAS_POR_IP)) throw new Erro(429, 'Muitas tentativas. Espere 15 minutos e tente de novo.');
    const a = await db.q1('SELECT x.id, x.senha_hash, x.ativo, ac.xp_ativo FROM xp_alunos x JOIN academias ac ON ac.id = x.academia_id WHERE x.email = $1', [email]);
    const ok = await A.conferirSenha(senha, a?.senha_hash);
    if (!a || !ok) { await registrarFalha(a ? chaves : [chaves[1]]); throw new Erro(401, 'E-mail ou senha incorretos'); }
    if (!a.ativo) throw new Erro(403, 'Sua conta foi pausada pela academia. Fale com a recepção.');
    if (!a.xp_ativo) throw new Erro(403, SEM_APP);
    await db.q('DELETE FROM login_falhas WHERE chave = $1', [chaves[0]]);
    A.criarSessao(res, a, req, req.body.manter !== false, COOKIE);
    res.json({ ok: true });
  }));

  app.post('/api/xp/sair', (_req, res) => { A.encerrarSessao(res, COOKIE); res.json({ ok: true }); });

  // ---------- Pontos ----------
  async function resumo(id) {
    const [t, hoje] = await Promise.all([
      db.q1('SELECT coalesce(sum(xp), 0)::int AS xp, count(*)::int AS treinos FROM xp_treinos WHERE aluno_id = $1', [id]),
      db.q1(`SELECT to_char(${HOJE}, 'YYYY-MM-DD') AS d`),
    ]);
    let lista = await diasSeq(id);
    // Escudo: faltou só ontem e tem escudo guardado -> ontem fica protegido e a sequência continua
    let esc = await escudos(id);
    if (esc > 0 && lista[0] && usaEscudo(lista, hoje.d)) {
      await db.q(`INSERT INTO xp_escudos (aluno_id, dia) VALUES ($1, ${HOJE} - 1) ON CONFLICT DO NOTHING`, [id]);
      lista = await diasSeq(id); esc = await escudos(id);
    }
    return { ...nivel(t.xp), treinos: t.treinos, sequencia: sequencia(lista, hoje.d), treinou_hoje: (await diasSeq(id, true))[0] === hoje.d, escudos: esc };
  }
  const escudos = async (id) => (await db.q1(`SELECT greatest(0, (SELECT count(*) FROM xp_bonus WHERE aluno_id = $1 AND tipo = 'escudo') - (SELECT count(*) FROM xp_escudos WHERE aluno_id = $1))::int AS n`, [id])).n;

  // @ padrão a partir do nome (sem acento, minúsculo); se já existir, acrescenta o id
  const slugUsuario = (nome) => (String(nome).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 16) || 'aluno').padEnd(3, '0');
  async function garantirUsuario(a) {
    if (a.usuario) return a.usuario;
    const base = slugUsuario(a.nome);
    for (const u of [base, `${base}${a.id}`]) {
      const r = await db.q1('UPDATE xp_alunos SET usuario = $2 WHERE id = $1 AND usuario IS NULL AND NOT EXISTS (SELECT 1 FROM xp_alunos WHERE usuario = $2) RETURNING usuario', [a.id, u]);
      if (r) return r.usuario;
    }
    return (await db.q1('SELECT usuario FROM xp_alunos WHERE id = $1', [a.id])).usuario;
  }

  app.get('/api/xp/eu', aluno, rota(async (req, res) => {
    // Métrica de uso: só a abertura do app conta (?abriu=1), não as recargas depois de postar ou treinar
    const abriu = req.query.abriu === '1' ? dsf.contarAbertura(req.aluno.id).catch(() => null) : null;
    req.aluno.usuario = await garantirUsuario(req.aluno);
    const r = await resumo(req.aluno.id);
    await abriu;
    const pos = await db.q1(`SELECT count(*)::int + 1 AS pos FROM (SELECT aluno_id, sum(xp) s FROM xp_treinos
      WHERE academia_id = $1 AND dia >= date_trunc('week', ${HOJE}) GROUP BY aluno_id) r
      WHERE r.s > (SELECT coalesce(sum(xp), 0) FROM xp_treinos WHERE aluno_id = $2 AND dia >= date_trunc('week', ${HOJE}))`, [req.aluno.academia_id, req.aluno.id]);
    const personal = req.aluno.personal_id ? await db.q1("SELECT id, nome FROM xp_alunos WHERE id = $1 AND ativo AND papel = 'personal'", [req.aluno.personal_id]) : null;
    const meta = await db.q1('SELECT peso::float FROM xp_metas WHERE aluno_id = $1', [req.aluno.id]);
    res.json({ ...req.aluno, ...r, ...(await rede(req.aluno.id, req.aluno.id)), posicao_semana: pos.pos, personal, peso: meta?.peso || null });
  }));

  app.post('/api/xp/treinei', aluno, rota(async (req, res) => {
    const antes = await resumo(req.aluno.id);
    if (antes.treinou_hoje) throw new Erro(409, 'Treino de hoje já está marcado. Volta amanhã!');
    const ganho = xpDoTreino(antes.sequencia);
    const semAntes = await require('./xp-social').semanaXP(req.aluno.id);
    const t = await db.q1(`INSERT INTO xp_treinos (aluno_id, academia_id, dia, xp) VALUES ($1, $2, ${HOJE}, $3)
      ON CONFLICT (aluno_id, dia) DO NOTHING RETURNING id`, [req.aluno.id, req.aluno.academia_id, ganho]);
    if (!t) throw new Erro(409, 'Treino de hoje já está marcado. Volta amanhã!');
    const depois = await resumo(req.aluno.id);
    const escudo = await ganharEscudo(req.aluno.id, depois);
    const dobro = await require('./xp-dopamina').dobrar(req.aluno.id, 'treino', ganho);
    await require('./xp-social').avisarUltrapassados(req.aluno.id, req.aluno.academia_id, semAntes).catch(() => 0);
    res.json({ ganho: ganho + dobro, dobro, treino_id: t.id, ...depois, escudo_novo: escudo, escudos: depois.escudos + (escudo ? 1 : 0) });
  }));

  app.get('/api/xp/ranking', aluno, rota(async (req, res) => {
    const desde = req.query.periodo === 'mes' ? `date_trunc('month', ${HOJE})` : `date_trunc('week', ${HOJE})`;
    res.json(await db.q(`SELECT x.id, x.nome, x.papel, sum(t.xp)::int AS xp, count(*)::int AS treinos
      FROM xp_treinos t JOIN xp_alunos x ON x.id = t.aluno_id
      WHERE t.academia_id = $1 AND t.dia >= ${desde} AND x.ativo GROUP BY x.id ORDER BY xp DESC, treinos DESC, x.id LIMIT 50`, [req.aluno.academia_id]));
  }));

  // ---------- Feed estilo Instagram ----------
  // Onde o post aparece: na academia dele, ou na comunidade geral (post público de academia com o app ativo)
  const DA_ACADEMIA = 'p.academia_id = $1', GERAL = 'p.publico AND ac.xp_ativo', VISIVEL = `(${DA_ACADEMIA} OR (${GERAL}))`;
  const FEED_SQL = (onde) => `SELECT p.id, p.texto, p.publico, ac.nome AS academia, p.academia_id <> $1 AS de_fora, p.foto_id, p.treino_id IS NOT NULL AS treino, p.sessao_id, p.refeicao_id, p.criado_em,
      (SELECT json_build_object('tipo', r.tipo, 'kcal', r.kcal, 'prot', r.prot, 'carb', r.carb, 'gord', r.gord, 'foto_id', r.foto_id, 'itens', jsonb_array_length(r.itens))
        FROM xp_refeicoes r WHERE r.id = p.refeicao_id) AS refeicao,
      (SELECT json_build_object('nome', ss.nome, 'duracao_min', ss.duracao_min, 'exercicios', count(DISTINCT se.exercicio_id), 'series', count(se.id), 'volume', coalesce(sum(se.kg * se.reps), 0)::int)
        FROM xp_sessoes ss LEFT JOIN xp_series se ON se.sessao_id = ss.id WHERE ss.id = p.sessao_id GROUP BY ss.id) AS sessao, x.id AS autor_id, x.nome AS autor, x.papel, x.verificado, x.foto_id IS NOT NULL AS tem_foto,
      EXISTS (SELECT 1 FROM xp_treinos tt WHERE tt.aluno_id = x.id AND tt.dia = ${HOJE}) AS ativo_hoje,
      (SELECT count(*)::int FROM xp_curtidas c WHERE c.post_id = p.id) AS curtidas,
      EXISTS (SELECT 1 FROM xp_curtidas c WHERE c.post_id = p.id AND c.aluno_id = $2) AS curti,
      (SELECT c.reacao FROM xp_curtidas c WHERE c.post_id = p.id AND c.aluno_id = $2) AS minha_reacao,
      (SELECT array_agg(r ORDER BY n DESC) FROM (SELECT reacao AS r, count(*) AS n FROM xp_curtidas c WHERE c.post_id = p.id GROUP BY reacao) z) AS reacoes,
      (SELECT count(*)::int FROM xp_comentarios c WHERE c.post_id = p.id) AS comentarios, ${dsf.CAMPOS_FEED}
    FROM xp_posts p JOIN xp_alunos x ON x.id = p.aluno_id JOIN academias ac ON ac.id = p.academia_id
    WHERE NOT p.oculto AND x.ativo AND ${dsf.PODE_VER()} AND ${onde}`;

  app.get('/api/xp/feed', aluno, rota(async (req, res) => {
    const antes = Number(req.query.antes) || 2147483647, autor = Number(req.query.autor) || null, clube = Number(req.query.clube) || null;
    const desafio = Number(req.query.desafio) || null; // feed do desafio: só posts marcados (da própria academia)
    const geral = req.query.escopo === 'geral' && !clube && !desafio;
    res.json(await db.q(`${FEED_SQL(geral ? GERAL : DA_ACADEMIA)} AND p.id < $3 AND ($4::int IS NULL OR p.aluno_id = $4)
      AND ($5::int IS NULL OR p.aluno_id IN (SELECT aluno_id FROM xp_clube_membros WHERE clube_id = $5)) AND ($6::int IS NULL OR p.desafio_id = $6) ORDER BY p.id DESC LIMIT 20`,
      [req.aluno.academia_id, req.aluno.id, antes, autor, clube, desafio]));
  }));

  app.get('/api/xp/posts/:id', aluno, rota(async (req, res) => {
    const p = await db.q1(`${FEED_SQL(VISIVEL)} AND p.id = $3`, [req.aluno.academia_id, req.aluno.id, Number(req.params.id) || 0]);
    if (!p) throw new Erro(404, 'Esse post não está mais disponível');
    res.json(p);
  }));

  app.post('/api/xp/posts', aluno, rota(async (req, res) => {
    const texto = limpar(req.body.texto, 1000);
    const sessao = Number(req.body.sessao_id) || null;
    if (sessao && !(await db.q1('SELECT 1 FROM xp_sessoes WHERE id = $1 AND aluno_id = $2', [sessao, req.aluno.id]))) throw new Erro(404, 'Treino não encontrado');
    const refeicao = Number(req.body.refeicao_id) || null;
    if (refeicao && !(await db.q1('SELECT 1 FROM xp_refeicoes WHERE id = $1 AND aluno_id = $2', [refeicao, req.aluno.id]))) throw new Erro(404, 'Refeição não encontrada');
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(req.body.foto || ''));
    if (!texto && !m && !sessao && !refeicao) throw new Erro(400, 'Escreva algo ou escolha uma foto');
    const buf = m ? Buffer.from(m[2], 'base64') : null;
    if (buf && buf.length > 450 * 1024) throw new Erro(413, 'Foto grande demais. Tente outra.');
    const ex = await dsf.validarPost(req, Erro), publico = req.body.publico === true && !ex.so_parceiros;
    const r = await db.transacao(async (c) => {
      const foto = buf ? (await c.query('INSERT INTO xp_fotos (aluno_id, mime, dados) VALUES ($1, $2, $3) RETURNING id', [req.aluno.id, m[1], buf])).rows[0].id : null;
      const tr = (await c.query(`SELECT id, bonus_foto FROM xp_treinos WHERE aluno_id = $1 AND dia = ${HOJE} FOR UPDATE`, [req.aluno.id])).rows[0];
      let bonus = 0;
      if (foto && tr && !tr.bonus_foto) { await c.query('UPDATE xp_treinos SET xp = xp + $2, bonus_foto = TRUE WHERE id = $1', [tr.id, XP_FOTO]); bonus = XP_FOTO; }
      const p = (await c.query(`INSERT INTO xp_posts (academia_id, aluno_id, texto, foto_id, treino_id, sessao_id, refeicao_id, publico, so_parceiros, desafio_id, resposta_de)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`,
        [req.aluno.academia_id, req.aluno.id, texto || null, foto, tr ? tr.id : null, sessao, refeicao, publico, ex.so_parceiros, ex.desafio_id, ex.resposta_de])).rows[0];
      return { id: p.id, bonus };
    });
    await dsf.depoisDoPost(req, r.id, ex, publico);
    const dobro = await require('./xp-dopamina').dobrar(req.aluno.id, 'post', r.bonus);
    res.json({ ...r, bonus: r.bonus + dobro, dobro });
  }));

  app.delete('/api/xp/posts/:id', aluno, rota(async (req, res) => {
    const r = await db.q1('DELETE FROM xp_posts WHERE id = $1 AND aluno_id = $2 RETURNING foto_id', [Number(req.params.id) || 0, req.aluno.id]);
    if (!r) throw new Erro(404, 'Post não encontrado');
    if (r.foto_id) await db.q('DELETE FROM xp_fotos WHERE id = $1', [r.foto_id]);
    res.json({ ok: true });
  }));

  // Post visível para este aluno (da academia dele ou da comunidade geral, não oculto)?
  async function postDaAcademia(req) {
    const p = await db.q1(`SELECT p.id FROM xp_posts p JOIN academias ac ON ac.id = p.academia_id WHERE p.id = $2 AND NOT p.oculto AND ${VISIVEL} AND ${dsf.PODE_VER('p', '$3')}`,
      [req.aluno.academia_id, Number(req.params.id) || 0, req.aluno.id]);
    if (!p) throw new Erro(404, 'Post não encontrado');
    return p.id;
  }

  app.post('/api/xp/posts/:id/curtir', aluno, rota(async (req, res) => {
    const id = await postDaAcademia(req);
    // Toque rápido: curte/descurte (coração). Segurar: escolhe a reação 💪🔥👏❤️ (troca sem descurtir).
    const reacao = ['coracao', 'forte', 'fogo', 'palmas'].includes(req.body?.reacao) ? req.body.reacao : null;
    const tirou = reacao ? null : await db.q1('DELETE FROM xp_curtidas WHERE post_id = $1 AND aluno_id = $2 RETURNING 1', [id, req.aluno.id]);
    if (!tirou) {
      await db.q('INSERT INTO xp_curtidas (post_id, aluno_id, reacao) VALUES ($1, $2, $3) ON CONFLICT (post_id, aluno_id) DO UPDATE SET reacao = EXCLUDED.reacao', [id, req.aluno.id, reacao || 'coracao']);
      // Um aviso por pessoa e post: curtir, descurtir e curtir de novo não repete
      await db.q(`INSERT INTO xp_notificacoes (aluno_id, autor_id, tipo, post_id)
        SELECT p.aluno_id, $2, 'curtida', p.id FROM xp_posts p WHERE p.id = $1 AND p.aluno_id <> $2
          AND NOT EXISTS (SELECT 1 FROM xp_notificacoes n WHERE n.post_id = p.id AND n.autor_id = $2 AND n.tipo = 'curtida')`, [id, req.aluno.id]);
      await push.pendentes();
    }
    const n = await db.q1('SELECT count(*)::int AS n FROM xp_curtidas WHERE post_id = $1', [id]);
    res.json({ curti: !tirou, curtidas: n.n, minha_reacao: tirou ? null : reacao || 'coracao' });
  }));

  app.get('/api/xp/posts/:id/comentarios', aluno, rota(async (req, res) => {
    const id = await postDaAcademia(req);
    res.json(await db.q(`SELECT c.id, c.texto, c.criado_em, x.id AS autor_id, x.nome AS autor, x.papel FROM xp_comentarios c
      JOIN xp_alunos x ON x.id = c.aluno_id WHERE c.post_id = $1 AND x.ativo ORDER BY c.id LIMIT 200`, [id]));
  }));

  app.post('/api/xp/posts/:id/comentarios', aluno, rota(async (req, res) => {
    const id = await postDaAcademia(req);
    const texto = limpar(req.body.texto, 500);
    if (!texto) throw new Erro(400, 'Escreva o comentário');
    const c = await db.q1('INSERT INTO xp_comentarios (post_id, aluno_id, texto) VALUES ($1, $2, $3) RETURNING id', [id, req.aluno.id, texto]);
    // Avisa o dono do post e quem já comentou nele (menos quem acabou de comentar)
    await db.q(`INSERT INTO xp_notificacoes (aluno_id, autor_id, tipo, post_id, texto)
      SELECT d.aluno_id, $2, 'comentario', $1, $3 FROM (SELECT aluno_id FROM xp_posts WHERE id = $1 UNION SELECT aluno_id FROM xp_comentarios WHERE post_id = $1) d
      WHERE d.aluno_id <> $2`, [id, req.aluno.id, texto.slice(0, 120)]);
    await push.pendentes();
    res.json(c);
  }));

  app.post('/api/xp/posts/:id/denunciar', aluno, rota(async (req, res) => {
    const id = await postDaAcademia(req);
    const novo = await db.q1('INSERT INTO xp_denuncias (post_id, aluno_id) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING 1', [id, req.aluno.id]);
    if (novo) await db.q('UPDATE xp_posts SET denuncias = denuncias + 1 WHERE id = $1', [id]);
    res.json({ ok: true });
  }));

  app.get('/api/xp/fotos/:id', aluno, rota(async (req, res) => {
    const f = await db.q1(`SELECT f.mime, f.dados FROM xp_fotos f JOIN xp_alunos x ON x.id = f.aluno_id
      WHERE f.id = $1 AND ((x.academia_id = $2 AND (f.aluno_id = $3 OR x.personal_id = $3
        OR NOT EXISTS (SELECT 1 FROM xp_refeicoes r WHERE r.foto_id = f.id)
        OR EXISTS (SELECT 1 FROM xp_refeicoes r JOIN xp_posts p ON p.refeicao_id = r.id WHERE r.foto_id = f.id AND NOT p.oculto)))
        OR EXISTS (SELECT 1 FROM xp_posts p JOIN academias ac ON ac.id = p.academia_id LEFT JOIN xp_refeicoes r ON r.id = p.refeicao_id
          WHERE (p.foto_id = f.id OR r.foto_id = f.id) AND p.publico AND NOT p.oculto AND ac.xp_ativo))
        AND NOT EXISTS (SELECT 1 FROM xp_posts q WHERE q.foto_id = f.id AND NOT ${dsf.PODE_VER('q', '$3')})`,
    [Number(req.params.id) || 0, req.aluno.academia_id, req.aluno.id]);
    if (!f) throw new Erro(404, 'Foto não encontrada');
    res.set({ 'Content-Type': f.mime, 'Cache-Control': 'private, max-age=604800, immutable' }).send(f.dados);
  }));

  // ---------- Stories: quem treinou hoje (com a foto e o treino do dia, se houver) ----------
  app.get('/api/xp/hoje', aluno, rota(async (req, res) => {
    const r = await db.q(`SELECT x.id, x.nome, x.papel, t.xp, t.criado_em,
        (SELECT p.foto_id FROM xp_posts p WHERE p.aluno_id = x.id AND p.foto_id IS NOT NULL AND NOT p.oculto AND ${dsf.PODE_VER()}
          AND (p.criado_em AT TIME ZONE 'America/Sao_Paulo')::date = t.dia ORDER BY p.id DESC LIMIT 1) AS foto_id,
        (SELECT json_build_object('id', s.id, 'nome', s.nome, 'volume', coalesce((SELECT sum(se.kg * se.reps) FROM xp_series se WHERE se.sessao_id = s.id), 0)::int,
            'series', (SELECT count(*) FROM xp_series se WHERE se.sessao_id = s.id))
          FROM xp_sessoes s WHERE s.aluno_id = x.id AND s.dia = t.dia ORDER BY s.id DESC LIMIT 1) AS sessao,
        to_char(t.dia, 'YYYY-MM-DD') AS dia
      FROM xp_treinos t JOIN xp_alunos x ON x.id = t.aluno_id
      WHERE t.academia_id = $1 AND t.dia = ${HOJE} AND x.ativo
      ORDER BY (x.id = $2) DESC, t.criado_em DESC LIMIT 60`, [req.aluno.academia_id, req.aluno.id]);
    // Chave do story: dia + foto. Foto nova acende o anel de novo.
    const chave = (x) => `${x.dia}:${x.foto_id || 0}`;
    const vistos = new Set((await db.q('SELECT autor_id, chave FROM xp_story_vistos WHERE aluno_id = $1 AND criado_em > now() - interval \'2 days\'', [req.aluno.id])).map((v) => `${v.autor_id}|${v.chave}`));
    const meu = r.find((x) => x.id === req.aluno.id);
    const views = meu ? (await db.q1('SELECT count(*)::int AS n FROM xp_story_vistos WHERE autor_id = $1 AND chave = $2', [meu.id, chave(meu)])).n : 0;
    // Não vistos primeiro (como no Instagram); o seu fica sempre na frente
    const lista = r.map((x) => ({ ...x, chave: chave(x), visto: x.id !== req.aluno.id && vistos.has(`${x.id}|${chave(x)}`), views: x.id === req.aluno.id ? views : undefined }));
    lista.sort((a, b) => (b.id === req.aluno.id) - (a.id === req.aluno.id) || a.visto - b.visto);
    res.json(lista);
  }));

  app.post('/api/xp/hoje/:autor/visto', aluno, rota(async (req, res) => {
    const autor = Number(req.params.autor) || 0, chave = limpar(req.body.chave, 40);
    if (autor && autor !== req.aluno.id && /^\d{4}-\d{2}-\d{2}:\d+$/.test(chave)) {
      await db.q(`INSERT INTO xp_story_vistos (aluno_id, autor_id, chave) SELECT $1, id, $3 FROM xp_alunos WHERE id = $2 AND academia_id = $4 ON CONFLICT DO NOTHING`,
        [req.aluno.id, autor, chave, req.aluno.academia_id]);
    }
    res.json({ ok: true });
  }));

  // ---------- Notificações ----------
  app.get('/api/xp/notificacoes', aluno, rota(async (req, res) => {
    const ns = await db.q(`SELECT n.id, n.tipo, n.post_id, n.clube_id, n.texto, n.lida, n.criado_em, x.id AS autor_id, x.nome AS autor, x.papel,
        p.foto_id, cl.nome AS clube
      FROM xp_notificacoes n JOIN xp_alunos x ON x.id = n.autor_id LEFT JOIN xp_posts p ON p.id = n.post_id LEFT JOIN xp_clubes cl ON cl.id = n.clube_id
      WHERE n.aluno_id = $1 AND x.ativo AND (p.id IS NULL OR NOT p.oculto) ORDER BY n.id DESC LIMIT 60`, [req.aluno.id]);
    await db.q('UPDATE xp_notificacoes SET lida = true WHERE aluno_id = $1 AND NOT lida', [req.aluno.id]);
    res.json(ns);
  }));
  app.get('/api/xp/notificacoes/novas', aluno, rota(async (req, res) => {
    push.pendentes(); // quem está com o app aberto solta as rajadas de curtidas que já venceram (não segura a resposta)
    res.json(await db.q1('SELECT count(*)::int AS n FROM xp_notificacoes WHERE aluno_id = $1 AND NOT lida', [req.aluno.id]));
  }));

  // Personal: os alunos da academia, de quem sumiu para quem treinou hoje
  app.get('/api/xp/alunos', aluno, rota(async (req, res) => {
    if (req.aluno.papel !== 'personal') throw new Erro(403, 'Só o personal vê essa lista');
    res.json(await db.q(`SELECT x.id, x.nome, x.personal_id = $2 AS meu, to_char(max(t.dia), 'YYYY-MM-DD') AS ultimo_treino,
        count(t.id) FILTER (WHERE t.dia >= ${HOJE} - 6)::int AS treinos_7d,
        (SELECT coalesce(sum(r.kcal), 0)::int FROM xp_refeicoes r WHERE r.aluno_id = x.id AND r.dia = ${HOJE}) AS kcal_hoje,
        (SELECT s.nome FROM xp_sessoes s WHERE s.aluno_id = x.id ORDER BY s.dia DESC, s.id DESC LIMIT 1) AS ultima_sessao
      FROM xp_alunos x LEFT JOIN xp_treinos t ON t.aluno_id = x.id
      WHERE x.academia_id = $1 AND x.ativo AND x.papel = 'aluno'
      GROUP BY x.id ORDER BY (x.personal_id = $2) DESC NULLS LAST, max(t.dia) ASC NULLS FIRST, x.nome LIMIT 500`, [req.aluno.academia_id, req.aluno.id]));
  }));

  // ---------- Meu personal: o aluno escolhe entre os personais da academia ----------
  app.get('/api/xp/personais', aluno, rota(async (req, res) => {
    res.json(await db.q(`SELECT x.id, x.nome, x.bio, (SELECT count(*)::int FROM xp_alunos a WHERE a.personal_id = x.id AND a.ativo) AS alunos
      FROM xp_alunos x WHERE x.academia_id = $1 AND x.ativo AND x.papel = 'personal' AND x.id <> $2 ORDER BY x.nome`, [req.aluno.academia_id, req.aluno.id]));
  }));
  app.put('/api/xp/meu-personal', aluno, rota(async (req, res) => {
    const id = Number(req.body.personal_id) || null;
    if (id && (id === req.aluno.id || !(await db.q1("SELECT 1 FROM xp_alunos WHERE id = $1 AND academia_id = $2 AND ativo AND papel = 'personal'", [id, req.aluno.academia_id])))) {
      throw new Erro(404, 'Personal não encontrado nesta academia');
    }
    await db.q('UPDATE xp_alunos SET personal_id = $2 WHERE id = $1', [req.aluno.id, id]);
    if (id && id !== req.aluno.personal_id) {
      await db.q("INSERT INTO xp_notificacoes (aluno_id, autor_id, tipo) VALUES ($1, $2, 'personal')", [id, req.aluno.id]);
      await push.pendentes();
    }
    res.json({ ok: true });
  }));

  // ---------- Pessoas e perfil público ----------
  app.get('/api/xp/pessoas', aluno, rota(async (req, res) => {
    res.json(await db.q('SELECT id, nome, papel FROM xp_alunos WHERE academia_id = $1 AND ativo AND id <> $2 ORDER BY papel DESC, nome LIMIT 500',
      [req.aluno.academia_id, req.aluno.id]));
  }));

  app.get('/api/xp/perfil/:id', aluno, rota(async (req, res) => {
    // Da mesma academia, de outra com post na comunidade geral, ou quem me segue / eu sigo
    const p = await db.q1(`SELECT x.id, x.nome, x.usuario, x.papel, x.bio, x.link, x.verificado, x.foto_id IS NOT NULL AS tem_foto, x.criado_em, ac.nome AS academia, x.academia_id <> $2 AS de_fora,
        (SELECT json_build_object('id', pe.id, 'nome', pe.nome) FROM xp_alunos pe WHERE pe.id = x.personal_id AND pe.ativo AND x.academia_id = $2) AS personal,
        EXISTS (SELECT 1 FROM xp_parceiros pp WHERE pp.aluno_id = $3 AND pp.parceiro_id = x.id) AS meu_parceiro
      FROM xp_alunos x JOIN academias ac ON ac.id = x.academia_id WHERE x.id = $1
        AND ${PERFIL_VISIVEL}`, [Number(req.params.id) || 0, req.aluno.academia_id, req.aluno.id]);
    if (!p) throw new Erro(404, 'Perfil não encontrado');
    res.json({ ...p, ...(await resumo(p.id)), ...(await rede(p.id, req.aluno.id)) });
  }));

  app.put('/api/xp/eu', aluno, rota(async (req, res) => {
    const nome = limpar(req.body.nome, 60), bio = limpar(req.body.bio, 160);
    if (nome.length < 2) throw new Erro(400, 'Digite seu nome');
    const usuario = req.body.usuario === undefined ? req.aluno.usuario : String(req.body.usuario).trim().replace(/^@/, '').toLowerCase();
    if (usuario !== null && !/^[a-z0-9._]{3,20}$/.test(usuario || '')) throw new Erro(400, 'O @ precisa ter de 3 a 20 letras, números, ponto ou _');
    if (usuario && await db.q1('SELECT 1 FROM xp_alunos WHERE usuario = $1 AND id <> $2', [usuario, req.aluno.id])) throw new Erro(409, 'Esse @ já é de outra pessoa');
    let link = req.body.link === undefined ? req.aluno.link : String(req.body.link || '').trim().slice(0, 200);
    if (link && !/^https?:\/\//i.test(link)) link = `https://${link}`;
    if (link && !/^https?:\/\/[^\s/$.?#][^\s]*\.[^\s]{2,}$/i.test(link)) throw new Erro(400, 'Link inválido');
    await db.q('UPDATE xp_alunos SET nome = $2, bio = $3, usuario = $4, link = $5 WHERE id = $1', [req.aluno.id, nome, bio || null, usuario, link || null]);
    res.json({ ok: true });
  }));

  // ---------- Conversas estilo WhatsApp ----------
  async function grupoGeral(a) {
    const g = await db.q1(`INSERT INTO xp_conversas (academia_id, tipo, nome, chave) VALUES ($1, 'grupo', $2, $3)
      ON CONFLICT (chave) DO UPDATE SET chave = EXCLUDED.chave RETURNING id`, [a.academia_id, `Galera da ${a.academia}`, `geral-${a.academia_id}`]);
    await db.q('INSERT INTO xp_membros (conversa_id, aluno_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [g.id, a.id]);
  }

  app.get('/api/xp/conversas', aluno, rota(async (req, res) => {
    await grupoGeral(req.aluno);
    res.json(await db.q(`SELECT c.id, c.tipo,
        CASE WHEN c.tipo = 'grupo' THEN c.nome ELSE o.nome END AS nome, o.id AS outro_id, o.papel AS outro_papel,
        u.texto AS ultima, u.criado_em AS ultima_em, u.autor AS ultima_autor,
        (SELECT count(*)::int FROM xp_msgs m WHERE m.conversa_id = c.id AND m.id > me.lido_ate AND m.aluno_id IS DISTINCT FROM $1 AND NOT m.oculto) AS nao_lidas
      FROM xp_membros me JOIN xp_conversas c ON c.id = me.conversa_id
      LEFT JOIN LATERAL (SELECT x.id, x.nome, x.papel FROM xp_membros mm JOIN xp_alunos x ON x.id = mm.aluno_id
        WHERE mm.conversa_id = c.id AND mm.aluno_id <> $1 AND c.tipo = 'direta' LIMIT 1) o ON TRUE
      LEFT JOIN LATERAL (SELECT m.texto, m.criado_em, x.nome AS autor FROM xp_msgs m LEFT JOIN xp_alunos x ON x.id = m.aluno_id
        WHERE m.conversa_id = c.id AND NOT m.oculto ORDER BY m.id DESC LIMIT 1) u ON TRUE
      WHERE me.aluno_id = $1 ORDER BY c.tipo = 'grupo' DESC, u.criado_em DESC NULLS LAST`, [req.aluno.id]));
  }));

  app.post('/api/xp/conversas/direta', aluno, rota(async (req, res) => {
    const outro = await db.q1('SELECT id FROM xp_alunos WHERE id = $1 AND academia_id = $2 AND ativo', [Number(req.body.aluno_id) || 0, req.aluno.academia_id]);
    if (!outro || outro.id === req.aluno.id) throw new Erro(404, 'Pessoa não encontrada');
    const chave = [req.aluno.id, outro.id].sort((x, y) => x - y).join('-');
    const c = await db.q1(`INSERT INTO xp_conversas (academia_id, tipo, chave) VALUES ($1, 'direta', $2)
      ON CONFLICT (chave) DO UPDATE SET chave = EXCLUDED.chave RETURNING id`, [req.aluno.academia_id, `d-${chave}`]);
    await db.q('INSERT INTO xp_membros (conversa_id, aluno_id) VALUES ($1, $2), ($1, $3) ON CONFLICT DO NOTHING', [c.id, req.aluno.id, outro.id]);
    res.json({ id: c.id });
  }));

  async function membro(req) {
    const m = await db.q1('SELECT conversa_id FROM xp_membros WHERE conversa_id = $1 AND aluno_id = $2', [Number(req.params.id) || 0, req.aluno.id]);
    if (!m) throw new Erro(404, 'Conversa não encontrada');
    return m.conversa_id;
  }

  app.get('/api/xp/conversas/:id/msgs', aluno, rota(async (req, res) => {
    const id = await membro(req), depois = Number(req.query.depois) || 0;
    const msgs = await db.q(`SELECT * FROM (SELECT m.id, m.texto, m.criado_em, m.aluno_id AS autor_id, x.nome AS autor, x.papel
      FROM xp_msgs m LEFT JOIN xp_alunos x ON x.id = m.aluno_id WHERE m.conversa_id = $1 AND m.id > $2 AND NOT m.oculto
      ORDER BY m.id DESC LIMIT 100) t ORDER BY id`, [id, depois]);
    if (msgs.length) await db.q('UPDATE xp_membros SET lido_ate = GREATEST(lido_ate, $3) WHERE conversa_id = $1 AND aluno_id = $2', [id, req.aluno.id, msgs[msgs.length - 1].id]);
    res.json(msgs);
  }));

  app.post('/api/xp/conversas/:id/msgs', aluno, rota(async (req, res) => {
    const id = await membro(req), texto = limpar(req.body.texto, 2000);
    if (!texto) throw new Erro(400, 'Mensagem vazia');
    const m = await db.q1('INSERT INTO xp_msgs (conversa_id, aluno_id, texto) VALUES ($1, $2, $3) RETURNING id, criado_em', [id, req.aluno.id, texto]);
    await push.mensagemDireta(id, req.aluno, texto);
    res.json(m);
  }));

  // ---------- Administração no painel da MeuZapi (equipe da academia e admin) ----------
  app.get('/api/academias/:id/xp', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    const [kpi, alunos, denunciados] = await Promise.all([
      db.q1(`SELECT (SELECT count(*)::int FROM xp_alunos WHERE academia_id = $1 AND ativo) AS alunos,
          (SELECT count(*)::int FROM xp_treinos WHERE academia_id = $1 AND dia = ${HOJE}) AS treinos_hoje,
          (SELECT count(*)::int FROM xp_treinos WHERE academia_id = $1 AND dia >= ${HOJE} - 6) AS treinos_7d,
          (SELECT count(*)::int FROM xp_posts WHERE academia_id = $1 AND denuncias > 0 AND NOT oculto) AS denuncias`, [a.id]),
      db.q(`SELECT x.id, x.nome, x.email, x.telefone, x.papel, x.ativo, x.verificado, x.criado_em, to_char(max(t.dia), 'YYYY-MM-DD') AS ultimo_treino,
          (SELECT pe.nome FROM xp_alunos pe WHERE pe.id = x.personal_id) AS personal,
          (SELECT count(*)::int FROM xp_alunos al WHERE al.personal_id = x.id AND al.ativo) AS meus_alunos,
          coalesce(sum(t.xp), 0)::int AS xp, count(t.id)::int AS treinos
        FROM xp_alunos x LEFT JOIN xp_treinos t ON t.aluno_id = x.id WHERE x.academia_id = $1
        GROUP BY x.id ORDER BY max(t.dia) ASC NULLS FIRST, x.nome LIMIT 1000`, [a.id]),
      db.q(`SELECT p.id, p.texto, p.foto_id, p.denuncias, p.criado_em, x.nome AS autor FROM xp_posts p JOIN xp_alunos x ON x.id = p.aluno_id
        WHERE p.academia_id = $1 AND p.denuncias > 0 AND NOT p.oculto ORDER BY p.denuncias DESC, p.id DESC LIMIT 50`, [a.id]),
    ]);
    res.json({ handle: a.handle, nome: a.nome, ativo: !!a.xp_ativo, app: APP.nome, link: `${linkApp(req)}/criar-conta?a=${encodeURIComponent(a.handle || '')}`, ...kpi, alunos_lista: alunos.map((x) => ({ ...x, ...nivel(x.xp) })), denunciados });
  }));

  // Colocar ou pausar o app do aluno nesta academia
  app.post('/api/academias/:id/xp/ativo', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    const ativo = req.body.ativo === true;
    await db.q('UPDATE academias SET xp_ativo = $1, atualizado_em = now() WHERE id = $2', [ativo, a.id]);
    res.json({ ativo });
  }));

  app.post('/api/academias/:id/xp/posts/:pid/:acao', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    const sql = { ocultar: 'UPDATE xp_posts SET oculto = TRUE', manter: 'UPDATE xp_posts SET denuncias = 0' }[req.params.acao];
    if (!sql) throw new Erro(400, 'Ação inválida');
    const r = await db.q1(`${sql} WHERE id = $1 AND academia_id = $2 RETURNING id`, [Number(req.params.pid) || 0, a.id]);
    if (!r) throw new Erro(404, 'Post não encontrado');
    if (req.params.acao === 'manter') await db.q('DELETE FROM xp_denuncias WHERE post_id = $1', [r.id]);
    res.json({ ok: true });
  }));

  app.post('/api/academias/:id/xp/alunos/:aid/:acao', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    const sql = { pausar: 'ativo = FALSE', ativar: 'ativo = TRUE', personal: "papel = 'personal'", aluno: "papel = 'aluno'" }[req.params.acao];
    if (!sql) throw new Erro(400, 'Ação inválida');
    const r = await db.q1(`UPDATE xp_alunos SET ${sql} WHERE id = $1 AND academia_id = $2 AND (papel <> 'academia' OR ${['pausar', 'ativar'].includes(req.params.acao)}) RETURNING id`, [Number(req.params.aid) || 0, a.id]);
    if (!r) throw new Erro(404, 'Aluno não encontrado');
    res.json({ ok: true });
  }));

  // Fotos de posts denunciados, para o dono decidir
  app.get('/api/academias/:id/xp/fotos/:fid', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    const f = await db.q1('SELECT f.mime, f.dados FROM xp_fotos f JOIN xp_alunos x ON x.id = f.aluno_id WHERE f.id = $1 AND x.academia_id = $2', [Number(req.params.fid) || 0, a.id]);
    if (!f) throw new Erro(404, 'Foto não encontrada');
    res.set({ 'Content-Type': f.mime, 'Cache-Control': 'private, max-age=3600' }).send(f.dados);
  }));

  // Musculação: treino registrado, progresso por exercício, recordes e calendário
  const { alvo } = require('./xp-treino').montar(app, { rota, Erro, aluno, resumo, limpar, HOJE });
  require('./xp-comida').montar(app, { rota, Erro, aluno, limpar, HOJE, alvo });
  require('./xp-ficha').montar(app, { rota, Erro, aluno, limpar });
  push.montar(app, { rota, Erro, aluno });
  require('./xp-passkey').montar(app, { rota, Erro, aluno, passaNaCatraca, porMinutoIp, COOKIE, SEM_APP });
  require('./xp-jogo').montar(app, { rota, Erro, aluno, HOJE });
  require('./xp-aulas').montar(app, { rota, Erro, aluno, HOJE, limpar });
  require('./xp-clubes').montar(app, { rota, Erro, aluno, limpar, HOJE });
  require('./xp-perfil').montar(app, { rota, Erro, aluno, logado, soConversas, minhaAcademia, passaNaCatraca, porMinutoIp, COOKIE });
  require('./xp-dopamina').montar(app, { rota, Erro, aluno });
  require('./xp-conta').montar(app, { rota, Erro, aluno, travado, registrarFalha, passaNaCatraca, porMinutoIp, COOKIE });
  require('./xp-personal').montar(app, { rota, Erro, aluno, logado, soConversas, minhaAcademia, travado, registrarFalha, passaNaCatraca, porMinutoIp, COOKIE, linkApp, limpar, emailOk });
  require('./xp-social').montar(app, { rota, Erro, aluno, logado, soConversas, minhaAcademia, limpar });
  dsf.montar(app, { rota, Erro, aluno, logado, soConversas, minhaAcademia, limpar });
  require('./xp-ligas').montar(app, { rota, Erro, aluno, logado, soConversas, soAdmin, minhaAcademia, limpar });
}

module.exports = { montar, nivel, sequencia, xpDoTreino, APP, linkCadastro, usaEscudo, ganhaEscudo, ganharEscudo, diasSeq, MAX_ESCUDOS };
