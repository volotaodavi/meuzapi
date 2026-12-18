// MeuZapi XP: clubes. Grupos de desafio dentro da academia (ex.: "Turma das 6h", "Projeto verão"),
// cada um com ranking próprio no período do desafio e uma conversa em grupo.
const db = require('./db');

const DESAFIOS = { treinos: 'Mais treinos', xp: 'Mais XP', volume: 'Mais kg levantados' };

function montar(app, { rota, Erro, aluno, limpar, HOJE }) {
  async function clubeDaAcademia(id, academia) {
    const c = await db.q1('SELECT * FROM xp_clubes WHERE id = $1 AND academia_id = $2', [Number(id) || 0, academia]);
    if (!c) throw new Erro(404, 'Clube não encontrado');
    return c;
  }

  app.get('/api/xp/clubes', aluno, rota(async (req, res) => {
    res.json(await db.q(`SELECT c.id, c.nome, c.descricao, c.desafio, to_char(c.fim, 'YYYY-MM-DD') AS fim, c.criador_id,
        (SELECT count(*)::int FROM xp_clube_membros m WHERE m.clube_id = c.id) AS membros,
        EXISTS (SELECT 1 FROM xp_clube_membros m WHERE m.clube_id = c.id AND m.aluno_id = $2) AS sou_membro,
        (c.fim IS NOT NULL AND c.fim < ${HOJE}) AS encerrado
      FROM xp_clubes c WHERE c.academia_id = $1 ORDER BY sou_membro DESC, encerrado, membros DESC, c.id DESC LIMIT 100`, [req.aluno.academia_id, req.aluno.id]));
  }));

  app.post('/api/xp/clubes', aluno, rota(async (req, res) => {
    const nome = limpar(req.body.nome, 40);
    if (nome.length < 3) throw new Erro(400, 'Dê um nome ao clube');
    const desafio = DESAFIOS[req.body.desafio] ? req.body.desafio : 'treinos';
    const dias = [7, 14, 30, 60, 90].includes(Number(req.body.dias)) ? Number(req.body.dias) : null;
    const meus = await db.q1('SELECT count(*)::int AS n FROM xp_clubes WHERE criador_id = $1 AND (fim IS NULL OR fim >= current_date)', [req.aluno.id]);
    if (meus.n >= 5) throw new Erro(400, 'Você já criou 5 clubes ativos');
    const r = await db.transacao(async (c) => {
      const conv = (await c.query("INSERT INTO xp_conversas (academia_id, tipo, nome) VALUES ($1, 'grupo', $2) RETURNING id", [req.aluno.academia_id, nome])).rows[0];
      const cl = (await c.query(`INSERT INTO xp_clubes (academia_id, nome, descricao, desafio, fim, criador_id, conversa_id)
        VALUES ($1, $2, $3, $4, CASE WHEN $5::int IS NULL THEN NULL ELSE ${HOJE} + $5::int END, $6, $7) RETURNING id`,
      [req.aluno.academia_id, nome, limpar(req.body.descricao, 200) || null, desafio, dias, req.aluno.id, conv.id])).rows[0];
      await c.query('INSERT INTO xp_clube_membros (clube_id, aluno_id) VALUES ($1, $2)', [cl.id, req.aluno.id]);
      await c.query('INSERT INTO xp_membros (conversa_id, aluno_id) VALUES ($1, $2)', [conv.id, req.aluno.id]);
      return cl;
    });
    res.json({ id: r.id });
  }));

  app.post('/api/xp/clubes/:id/entrar', aluno, rota(async (req, res) => {
    const c = await clubeDaAcademia(req.params.id, req.aluno.academia_id);
    const novo = await db.q1('INSERT INTO xp_clube_membros (clube_id, aluno_id) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING 1', [c.id, req.aluno.id]);
    if (novo) await db.q(`INSERT INTO xp_notificacoes (aluno_id, autor_id, tipo, clube_id) SELECT criador_id, $2, 'clube', id FROM xp_clubes
      WHERE id = $1 AND criador_id IS NOT NULL AND criador_id <> $2`, [c.id, req.aluno.id]);
    if (novo) await require('./xp-push').pendentes();
    if (c.conversa_id) await db.q('INSERT INTO xp_membros (conversa_id, aluno_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [c.conversa_id, req.aluno.id]);
    res.json({ ok: true });
  }));

  app.post('/api/xp/clubes/:id/sair', aluno, rota(async (req, res) => {
    const c = await clubeDaAcademia(req.params.id, req.aluno.academia_id);
    await db.q('DELETE FROM xp_clube_membros WHERE clube_id = $1 AND aluno_id = $2', [c.id, req.aluno.id]);
    if (c.conversa_id) await db.q('DELETE FROM xp_membros WHERE conversa_id = $1 AND aluno_id = $2', [c.conversa_id, req.aluno.id]);
    res.json({ ok: true });
  }));

  app.delete('/api/xp/clubes/:id', aluno, rota(async (req, res) => {
    const c = await clubeDaAcademia(req.params.id, req.aluno.academia_id);
    if (c.criador_id !== req.aluno.id) throw new Erro(403, 'Só quem criou pode apagar o clube');
    await db.q('DELETE FROM xp_clubes WHERE id = $1', [c.id]);
    if (c.conversa_id) await db.q('DELETE FROM xp_conversas WHERE id = $1', [c.conversa_id]);
    res.json({ ok: true });
  }));

  // Clube aberto: membros ordenados pelo desafio, contando só o período do clube
  app.get('/api/xp/clubes/:id', aluno, rota(async (req, res) => {
    const c = await clubeDaAcademia(req.params.id, req.aluno.academia_id);
    const ordem = { treinos: 'treinos DESC, xp DESC', xp: 'xp DESC, treinos DESC', volume: 'volume DESC, treinos DESC' }[c.desafio];
    const membros = await db.q(`SELECT x.id, x.nome, x.papel,
        (SELECT count(*)::int FROM xp_treinos t WHERE t.aluno_id = x.id AND t.dia >= c.criado_em::date AND (c.fim IS NULL OR t.dia <= c.fim)) AS treinos,
        (SELECT coalesce(sum(t.xp), 0)::int FROM xp_treinos t WHERE t.aluno_id = x.id AND t.dia >= c.criado_em::date AND (c.fim IS NULL OR t.dia <= c.fim)) AS xp,
        (SELECT coalesce(sum(se.kg * se.reps), 0)::int FROM xp_sessoes s JOIN xp_series se ON se.sessao_id = s.id
          WHERE s.aluno_id = x.id AND s.dia >= c.criado_em::date AND (c.fim IS NULL OR s.dia <= c.fim)) AS volume
      FROM xp_clube_membros m JOIN xp_alunos x ON x.id = m.aluno_id JOIN xp_clubes c ON c.id = m.clube_id
      WHERE m.clube_id = $1 AND x.ativo ORDER BY ${ordem}, x.id LIMIT 200`, [c.id]);
    res.json({
      id: c.id, nome: c.nome, descricao: c.descricao, desafio: c.desafio, desafio_nome: DESAFIOS[c.desafio], criador_id: c.criador_id,
      conversa_id: c.conversa_id, inicio: c.criado_em, fim: c.fim, sou_membro: membros.some((m) => m.id === req.aluno.id), membros,
    });
  }));
}

module.exports = { montar, DESAFIOS };
