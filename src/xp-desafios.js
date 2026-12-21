// Gymates: desafios com hashtag criados pela academia, "Aceito o desafio" (post-resposta ligado ao original),
// parceiros de treino (lista curta, até 10, para posts só para parceiros) e métrica de uso (aberturas do app por dia).
'use strict';
const db = require('./db');
const HOJE = "(now() AT TIME ZONE 'America/Sao_Paulo')::date";
const MAX_PARCEIROS = 10;

// Post "só para parceiros": vê o autor e quem o autor marcou. v = parâmetro com o id de quem está vendo.
// Ninguém fica sabendo se foi ou não incluído: post invisível some como se não existisse.
const PODE_VER = (p = 'p', v = '$2') => `(NOT ${p}.so_parceiros OR ${p}.aluno_id = ${v} OR EXISTS (SELECT 1 FROM xp_parceiros pp WHERE pp.aluno_id = ${p}.aluno_id AND pp.parceiro_id = ${v}))`;

// Campos extras do feed ($1 = academia de quem vê, $2 = quem vê). O original da resposta só vem se a pessoa puder vê-lo.
const CAMPOS_FEED = `p.desafio_id, (SELECT d.hashtag FROM xp_desafios d WHERE d.id = p.desafio_id) AS hashtag,
      (p.so_parceiros AND p.aluno_id = $2) AS so_parceiros, p.resposta_de,
      (SELECT json_build_object('id', o.id, 'autor_id', ox.id, 'autor', ox.nome, 'foto_id', o.foto_id, 'texto', left(o.texto, 90),
          'sessao', (SELECT s.nome FROM xp_sessoes s WHERE s.id = o.sessao_id))
        FROM xp_posts o JOIN xp_alunos ox ON ox.id = o.aluno_id JOIN academias oa ON oa.id = o.academia_id
        WHERE o.id = p.resposta_de AND NOT o.oculto AND ox.ativo AND (o.academia_id = $1 OR (o.publico AND oa.xp_ativo)) AND ${PODE_VER('o', '$2')}) AS resposta`;

// ---------- Regras puras (testadas) ----------
// Hashtag: tira # e acento; só letras e números, 2 a 30.
function hashtagOk(t) {
  const h = String(t ?? '').trim().replace(/^#+/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return /^[A-Za-z0-9]{2,30}$/.test(h) ? h : null;
}
const dataOk = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
// Período: fim >= início, no máximo 120 dias, e o fim não pode já ter passado.
function periodoOk(inicio, fim, hoje) {
  if (!dataOk(inicio) || !dataOk(fim)) return 'Escolha as datas de início e fim';
  if (fim < inicio) return 'O fim precisa ser depois do início';
  if ((Date.parse(fim) - Date.parse(inicio)) / 864e5 > 120) return 'O desafio pode durar no máximo 120 dias';
  if (fim < hoje) return 'O fim já passou';
  return null;
}
// Aberturas por aluno por dia (2 casas). Sem aluno, 0.
const mediaUso = (aberturas, alunos, dias) => (alunos > 0 && dias > 0 ? Math.round((aberturas / alunos / dias) * 100) / 100 : 0);

// Conta mais uma abertura do app hoje (1 query, upsert).
const contarAbertura = (alunoId) => db.q(`INSERT INTO xp_aberturas (aluno_id, dia) VALUES ($1, ${HOJE})
  ON CONFLICT (aluno_id, dia) DO UPDATE SET n = xp_aberturas.n + 1`, [alunoId]);

// Antes de gravar um post: confere desafio marcado, resposta e "só parceiros". Lança Erro se algo não vale.
async function validarPost(req, Erro) {
  const so = req.body.parceiros === true;
  const desafioId = Number(req.body.desafio_id) || null, respostaDe = Number(req.body.resposta_de) || null;
  if (desafioId && !(await db.q1(`SELECT 1 FROM xp_desafios WHERE id = $1 AND academia_id = $2 AND ${HOJE} BETWEEN inicio AND fim`, [desafioId, req.aluno.academia_id]))) {
    throw new Erro(400, 'Esse desafio não está valendo agora');
  }
  let original = null;
  if (respostaDe) {
    original = await db.q1(`SELECT p.id, p.aluno_id, p.academia_id FROM xp_posts p JOIN xp_alunos x ON x.id = p.aluno_id JOIN academias ac ON ac.id = p.academia_id
      WHERE p.id = $3 AND NOT p.oculto AND x.ativo AND (p.academia_id = $1 OR (p.publico AND ac.xp_ativo)) AND ${PODE_VER('p', '$2')}
        AND (p.treino_id IS NOT NULL OR p.sessao_id IS NOT NULL)`, [req.aluno.academia_id, req.aluno.id, respostaDe]);
    if (!original) throw new Erro(404, 'Esse desafio não está mais disponível');
    if (original.aluno_id === req.aluno.id) throw new Erro(400, 'Esse treino é seu');
  }
  return { so_parceiros: so, desafio_id: desafioId, resposta_de: respostaDe, original };
}

// Depois de gravar: avisa o autor do original, mas só se ele consegue ver a resposta (nada de aviso que leva a post invisível).
async function depoisDoPost(req, postId, ex, publico) {
  const o = ex.original;
  if (!o) return;
  const ve = (o.academia_id === req.aluno.academia_id || publico)
    && (!ex.so_parceiros || await db.q1('SELECT 1 FROM xp_parceiros WHERE aluno_id = $1 AND parceiro_id = $2', [req.aluno.id, o.aluno_id]));
  if (!ve) return;
  await db.q(`INSERT INTO xp_notificacoes (aluno_id, autor_id, tipo, post_id, texto) VALUES ($1, $2, 'desafio', $3, 'aceitou seu desafio')`, [o.aluno_id, req.aluno.id, postId]);
  await require('./xp-push').pendentes();
}

// Desafio com números: posts marcados, quem participa, meus posts e dias que faltam.
const DESAFIO_SQL = `SELECT d.id, d.nome, d.hashtag, d.descricao, to_char(d.inicio, 'YYYY-MM-DD') AS inicio, to_char(d.fim, 'YYYY-MM-DD') AS fim,
    (d.fim - ${HOJE})::int AS faltam, ${HOJE} BETWEEN d.inicio AND d.fim AS ativo, d.inicio > ${HOJE} AS em_breve,
    (SELECT count(*)::int FROM xp_posts p WHERE p.desafio_id = d.id AND NOT p.oculto) AS posts,
    (SELECT count(DISTINCT p.aluno_id)::int FROM xp_posts p WHERE p.desafio_id = d.id AND NOT p.oculto) AS participantes
  FROM xp_desafios d`;

// Ranking do desafio: dias com post marcado (no máximo 1 por dia, sem vantagem pra quem posta 10 vezes), desempate pelos treinos no período.
const RANKING_SQL = `SELECT x.id, x.nome, x.foto_id IS NOT NULL AS tem_foto,
    count(DISTINCT (p.criado_em AT TIME ZONE 'America/Sao_Paulo')::date)::int AS dias,
    (SELECT count(*)::int FROM xp_treinos t WHERE t.aluno_id = x.id AND t.dia BETWEEN d.inicio AND d.fim) AS treinos
  FROM xp_posts p JOIN xp_alunos x ON x.id = p.aluno_id JOIN xp_desafios d ON d.id = p.desafio_id
  WHERE p.desafio_id = $1 AND NOT p.oculto AND x.ativo GROUP BY x.id, d.inicio, d.fim ORDER BY dias DESC, treinos DESC, x.id LIMIT 30`;

function montar(app, { rota, Erro, aluno, logado, soConversas, minhaAcademia, limpar }) {
  // ---------- Desafios (aluno) ----------
  app.get('/api/xp/desafios', aluno, rota(async (req, res) => {
    res.json(await db.q(`${DESAFIO_SQL} WHERE d.academia_id = $1 AND d.fim >= ${HOJE} AND d.inicio <= ${HOJE} + 7 ORDER BY d.inicio, d.id LIMIT 10`, [req.aluno.academia_id]));
  }));

  app.get('/api/xp/desafios/:id', aluno, rota(async (req, res) => {
    const d = await db.q1(`${DESAFIO_SQL} WHERE d.id = $1 AND d.academia_id = $2`, [Number(req.params.id) || 0, req.aluno.academia_id]);
    if (!d) throw new Erro(404, 'Desafio não encontrado');
    res.json({ ...d, ranking: await db.q(RANKING_SQL, [d.id]) });
  }));

  // ---------- Parceiros de treino (só o dono da lista vê) ----------
  app.get('/api/xp/parceiros', aluno, rota(async (req, res) => {
    res.json(await db.q(`SELECT x.id, x.nome, x.usuario FROM xp_parceiros pp JOIN xp_alunos x ON x.id = pp.parceiro_id
      WHERE pp.aluno_id = $1 AND x.ativo ORDER BY pp.criado_em`, [req.aluno.id]));
  }));

  app.post('/api/xp/parceiros/:id', aluno, rota(async (req, res) => {
    const id = Number(req.params.id) || 0;
    if (req.body.parceiro === false) {
      await db.q('DELETE FROM xp_parceiros WHERE aluno_id = $1 AND parceiro_id = $2', [req.aluno.id, id]);
    } else {
      const outro = await db.q1("SELECT id FROM xp_alunos WHERE id = $1 AND academia_id = $2 AND ativo AND papel <> 'academia'", [id, req.aluno.academia_id]);
      if (!outro || outro.id === req.aluno.id) throw new Erro(404, 'Pessoa não encontrada');
      // Sem aviso para o outro lado: ninguém sabe se entrou ou não na lista
      const r = await db.transacao(async (c) => {
        await c.query('SELECT id FROM xp_alunos WHERE id = $1 FOR UPDATE', [req.aluno.id]); // dois toques juntos não passam de 10
        const ja = (await c.query('SELECT 1 FROM xp_parceiros WHERE aluno_id = $1 AND parceiro_id = $2', [req.aluno.id, id])).rows[0];
        if (ja) return true;
        const n = (await c.query('SELECT count(*)::int AS n FROM xp_parceiros WHERE aluno_id = $1', [req.aluno.id])).rows[0].n;
        if (n >= MAX_PARCEIROS) return false;
        await c.query('INSERT INTO xp_parceiros (aluno_id, parceiro_id) VALUES ($1, $2)', [req.aluno.id, id]);
        return true;
      });
      if (!r) throw new Erro(400, `Você já tem ${MAX_PARCEIROS} parceiros. Tire alguém para incluir outra pessoa.`);
    }
    const t = await db.q1('SELECT count(*)::int AS n FROM xp_parceiros WHERE aluno_id = $1', [req.aluno.id]);
    res.json({ parceiro: req.body.parceiro !== false, total: t.n, max: MAX_PARCEIROS });
  }));

  if (!logado) return;
  // ---------- Painel: desafios da academia ----------
  app.get('/api/academias/:id/xp/desafios', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    const ds = await db.q(`${DESAFIO_SQL} WHERE d.academia_id = $1 ORDER BY d.fim < ${HOJE}, d.inicio DESC, d.id DESC LIMIT 30`, [a.id]);
    for (const d of ds) d.top = (await db.q(RANKING_SQL, [d.id])).slice(0, 3).map((x) => ({ nome: x.nome, dias: x.dias, treinos: x.treinos }));
    res.json(ds);
  }));

  app.post('/api/academias/:id/xp/desafios', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    const nome = limpar(req.body.nome, 60), descricao = limpar(req.body.descricao, 300) || null;
    const hashtag = hashtagOk(req.body.hashtag);
    if (nome.length < 3) throw new Erro(400, 'Dê um nome ao desafio');
    if (!hashtag) throw new Erro(400, 'A hashtag precisa ter de 2 a 30 letras ou números, sem espaço. Ex.: #30DiasDePerna');
    const hoje = (await db.q1(`SELECT to_char(${HOJE}, 'YYYY-MM-DD') AS d`)).d;
    const erro = periodoOk(req.body.inicio, req.body.fim, hoje);
    if (erro) throw new Erro(400, erro);
    if (await db.q1('SELECT 1 FROM xp_desafios WHERE academia_id = $1 AND lower(hashtag) = lower($2) AND fim >= $3 AND inicio <= $4', [a.id, hashtag, req.body.inicio, req.body.fim])) {
      throw new Erro(409, 'Já tem um desafio com essa hashtag nessas datas');
    }
    const d = await db.q1('INSERT INTO xp_desafios (academia_id, nome, hashtag, descricao, inicio, fim) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, hashtag',
      [a.id, nome, hashtag, descricao, req.body.inicio, req.body.fim]);
    res.json(d);
  }));

  app.delete('/api/academias/:id/xp/desafios/:did', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    const r = await db.q1('DELETE FROM xp_desafios WHERE id = $1 AND academia_id = $2 RETURNING id', [Number(req.params.did) || 0, a.id]);
    if (!r) throw new Erro(404, 'Desafio não encontrado');
    res.json({ ok: true }); // os posts ficam; só perdem a marca do desafio
  }));

  // ---------- Painel: uso do app (aberturas por aluno por dia, últimos 28 dias, em 4 semanas) ----------
  app.get('/api/academias/:id/xp/uso', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    const DE_AQUI = "JOIN xp_alunos x ON x.id = b.aluno_id AND x.academia_id = $1 AND x.ativo AND x.papel <> 'academia'";
    const [sem, tot] = await Promise.all([
      db.q(`SELECT s.k, to_char(${HOJE} - 27 + 7 * s.k, 'YYYY-MM-DD') AS inicio, coalesce(sum(b.n), 0)::int AS aberturas, count(DISTINCT b.aluno_id)::int AS alunos
        FROM generate_series(0, 3) s(k) LEFT JOIN (xp_aberturas b ${DE_AQUI}) ON b.dia BETWEEN ${HOJE} - 27 + 7 * s.k AND ${HOJE} - 21 + 7 * s.k
        GROUP BY s.k ORDER BY s.k`, [a.id]),
      db.q1(`SELECT coalesce(sum(b.n), 0)::int AS aberturas, count(DISTINCT b.aluno_id)::int AS alunos FROM xp_aberturas b ${DE_AQUI} WHERE b.dia >= ${HOJE} - 27`, [a.id]),
    ]);
    res.json({
      dias: 28, aberturas: tot.aberturas, alunos_ativos: tot.alunos, media: mediaUso(tot.aberturas, tot.alunos, 28),
      semanas: sem.map((s) => ({ inicio: s.inicio, aberturas: s.aberturas, alunos: s.alunos, media: mediaUso(s.aberturas, s.alunos, 7) })),
    });
  }));
}

module.exports = { montar, PODE_VER, CAMPOS_FEED, validarPost, depoisDoPost, contarAbertura, hashtagOk, periodoOk, mediaUso, MAX_PARCEIROS };
