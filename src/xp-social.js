// Gymates: recursos sociais que trocam a rolagem vazia por treino.
// Retrospectiva do ano (cards para o story do Instagram com a marca), notas acima da foto ("Treino 19h, quem vai?"),
// aviso real de "te passou no ranking", desafios da academia, parceiros de treino e destaque do mês.
'use strict';
const db = require('./db');
const HOJE = "(now() AT TIME ZONE 'America/Sao_Paulo')::date";

// Retrospectiva: só dados verdadeiros do próprio aluno no ano.
async function retro(alunoId, ano) {
  const de = `${ano}-01-01`, ate = `${ano}-12-31`;
  const [t, seq, vol, fav, mes, posts, pos, rec] = await Promise.all([
    db.q1('SELECT count(*)::int AS treinos, coalesce(sum(xp), 0)::int AS xp FROM xp_treinos WHERE aluno_id = $1 AND dia BETWEEN $2 AND $3', [alunoId, de, ate]),
    // Maior sequência de dias seguidos no ano (ilhas de datas consecutivas)
    db.q1(`SELECT coalesce(max(n), 0)::int AS maior FROM (SELECT count(*) AS n FROM (SELECT dia, dia - (row_number() OVER (ORDER BY dia))::int AS g
      FROM xp_treinos WHERE aluno_id = $1 AND dia BETWEEN $2 AND $3) s GROUP BY g) x`, [alunoId, de, ate]),
    db.q1(`SELECT coalesce(sum(r.kg * r.reps), 0)::float AS kg, count(r.id)::int AS series,
        (SELECT coalesce(sum(duracao_min), 0)::int FROM xp_sessoes WHERE aluno_id = $1 AND dia BETWEEN $2 AND $3) AS minutos
      FROM xp_sessoes s JOIN xp_series r ON r.sessao_id = s.id WHERE s.aluno_id = $1 AND s.dia BETWEEN $2 AND $3`, [alunoId, de, ate]),
    db.q1(`SELECT e.nome, count(*)::int AS series FROM xp_series r JOIN xp_sessoes s ON s.id = r.sessao_id JOIN xp_exercicios e ON e.id = r.exercicio_id
      WHERE s.aluno_id = $1 AND s.dia BETWEEN $2 AND $3 GROUP BY e.nome ORDER BY count(*) DESC, e.nome LIMIT 1`, [alunoId, de, ate]),
    db.q1(`SELECT extract(month FROM dia)::int AS mes, count(*)::int AS n FROM xp_treinos WHERE aluno_id = $1 AND dia BETWEEN $2 AND $3
      GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 1`, [alunoId, de, ate]),
    db.q1(`SELECT count(DISTINCT p.id)::int AS posts, count(c.post_id)::int AS curtidas FROM xp_posts p LEFT JOIN xp_curtidas c ON c.post_id = p.id AND c.aluno_id <> p.aluno_id
      WHERE p.aluno_id = $1 AND NOT p.oculto AND (p.criado_em AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN $2 AND $3`, [alunoId, de, ate]),
    // Posição na academia por treinos no ano (só alunos ativos)
    db.q1(`WITH r AS (SELECT a.id, count(t.id) AS n FROM xp_alunos a LEFT JOIN xp_treinos t ON t.aluno_id = a.id AND t.dia BETWEEN $2 AND $3
        WHERE a.academia_id = (SELECT academia_id FROM xp_alunos WHERE id = $1) AND a.ativo AND a.papel = 'aluno' GROUP BY a.id)
      SELECT (SELECT count(*) FROM r WHERE n > (SELECT n FROM r WHERE id = $1))::int + 1 AS posicao, (SELECT count(*) FROM r)::int AS total`, [alunoId, de, ate]),
    db.q1("SELECT count(*)::int AS n FROM xp_momentos WHERE aluno_id = $1 AND tipo = 'recorde' AND (criado_em AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN $2 AND $3", [alunoId, de, ate]),
  ]);
  return {
    ano, treinos: t.treinos, xp: t.xp, maior_sequencia: seq.maior,
    kg: Math.round(vol?.kg || 0), series: vol?.series || 0, horas: Math.round((vol?.minutos || 0) / 60),
    favorito: fav ? { nome: fav.nome, series: fav.series } : null,
    mes_forte: mes ? { mes: mes.mes, treinos: mes.n } : null,
    posts: posts.posts, curtidas: posts.curtidas, recordes: rec.n,
    posicao: pos && pos.total > 1 ? { lugar: pos.posicao, de: pos.total } : null,
  };
}

// XP da semana (mesma conta do ranking semanal)
const semanaXP = async (id) => (await db.q1(`SELECT coalesce(sum(xp), 0)::int AS xp FROM xp_treinos WHERE aluno_id = $1 AND dia >= date_trunc('week', ${HOJE})`, [id])).xp;

// "Fulano te passou no ranking": só quem estava à frente antes e ficou atrás agora. Uma vez por semana por par.
async function avisarUltrapassados(id, academiaId, antes) {
  const depois = await semanaXP(id);
  if (depois <= antes) return 0;
  const xs = await db.q(`SELECT x.id, coalesce(sum(t.xp), 0)::int AS xp FROM xp_alunos x
      JOIN xp_treinos t ON t.aluno_id = x.id AND t.dia >= date_trunc('week', ${HOJE})
    WHERE x.academia_id = $1 AND x.ativo AND x.id <> $2 GROUP BY x.id HAVING sum(t.xp) > $3 AND sum(t.xp) < $4`, [academiaId, id, antes, depois]);
  let n = 0;
  for (const x of xs.slice(0, 5)) {
    const novo = await db.q1(`INSERT INTO xp_passou (aluno_id, por_id, semana) VALUES ($1, $2, date_trunc('week', ${HOJE})::date)
      ON CONFLICT DO NOTHING RETURNING aluno_id`, [x.id, id]);
    if (!novo) continue;
    const falta = depois - x.xp + 1;
    await db.q("INSERT INTO xp_notificacoes (aluno_id, autor_id, tipo, texto) VALUES ($1, $2, 'passou', $3)",
      [x.id, id, `te passou no ranking da semana. Faltam ${falta} XP pra você retomar.`]);
    n++;
  }
  if (n) await require('./xp-push').pendentes();
  return n;
}

function montar(app, { rota, Erro, aluno, logado, soConversas, minhaAcademia, limpar }) {
  // ---------- Notas acima da foto (24h) ----------
  app.put('/api/xp/nota', aluno, rota(async (req, res) => {
    const texto = limpar(req.body.texto, 60);
    await db.q('DELETE FROM xp_nota_vou WHERE autor_id = $1', [req.aluno.id]);
    await db.q('UPDATE xp_alunos SET nota = $2, nota_em = CASE WHEN $2::text IS NULL THEN NULL ELSE now() END WHERE id = $1', [req.aluno.id, texto || null]);
    res.json({ ok: true, nota: texto || null });
  }));

  app.get('/api/xp/notas', aluno, rota(async (req, res) => {
    res.json(await db.q(`SELECT x.id, x.nome, x.foto_id IS NOT NULL AS tem_foto, x.foto_id, x.nota AS texto, x.nota_em,
        (SELECT count(*)::int FROM xp_nota_vou v WHERE v.autor_id = x.id) AS vao,
        EXISTS (SELECT 1 FROM xp_nota_vou v WHERE v.autor_id = x.id AND v.aluno_id = $2) AS eu_vou
      FROM xp_alunos x WHERE x.academia_id = $1 AND x.ativo AND x.nota IS NOT NULL AND x.nota_em > now() - interval '24 hours'
      ORDER BY (x.id = $2) DESC, x.nota_em DESC LIMIT 30`, [req.aluno.academia_id, req.aluno.id]));
  }));

  app.post('/api/xp/notas/:id/vou', aluno, rota(async (req, res) => {
    const autor = await db.q1(`SELECT id, nota FROM xp_alunos WHERE id = $1 AND academia_id = $2 AND ativo AND nota IS NOT NULL
      AND nota_em > now() - interval '24 hours'`, [Number(req.params.id) || 0, req.aluno.academia_id]);
    if (!autor) throw new Erro(404, 'Essa nota já saiu do ar');
    if (autor.id === req.aluno.id) throw new Erro(400, 'Essa nota é sua');
    if (req.body.sair === true) {
      await db.q('DELETE FROM xp_nota_vou WHERE autor_id = $1 AND aluno_id = $2', [autor.id, req.aluno.id]);
      return res.json({ ok: true, eu_vou: false });
    }
    const novo = await db.q1('INSERT INTO xp_nota_vou (autor_id, aluno_id) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING autor_id', [autor.id, req.aluno.id]);
    if (novo) {
      await db.q("INSERT INTO xp_notificacoes (aluno_id, autor_id, tipo, texto) VALUES ($1, $2, 'nota', $3)", [autor.id, req.aluno.id, `vai com você: ${autor.nota}`]);
      await require('./xp-push').pendentes();
    }
    res.json({ ok: true, eu_vou: true });
  }));

  // ---------- Destaque do mês (a academia escolhe) ----------
  const MES = `to_char(${HOJE}, 'YYYY-MM')`;
  app.get('/api/xp/destaque', aluno, rota(async (req, res) => {
    res.json(await db.q1(`SELECT d.mes, d.motivo, x.id, x.nome, x.foto_id FROM xp_destaques d JOIN xp_alunos x ON x.id = d.aluno_id
      WHERE d.academia_id = $1 AND d.mes = ${MES} AND x.ativo`, [req.aluno.academia_id]) || null);
  }));
  if (logado) {
    app.post('/api/academias/:id/xp/destaque', logado, soConversas, rota(async (req, res) => {
      const a = await minhaAcademia(req);
      const al = await db.q1("SELECT id, nome FROM xp_alunos WHERE id = $1 AND academia_id = $2 AND ativo AND papel <> 'academia'", [Number(req.body.aluno_id) || 0, a.id]);
      if (!al) throw new Erro(404, 'Aluno não encontrado');
      const motivo = limpar(req.body.motivo, 120) || null;
      const r = await db.q1(`INSERT INTO xp_destaques (academia_id, mes, aluno_id, motivo) VALUES ($1, ${MES}, $2, $3)
        ON CONFLICT (academia_id, mes) DO UPDATE SET aluno_id = EXCLUDED.aluno_id, motivo = EXCLUDED.motivo, criado_em = now() RETURNING mes`, [a.id, al.id, motivo]);
      const perfilAc = await db.q1("SELECT id FROM xp_alunos WHERE academia_id = $1 AND papel = 'academia' AND ativo LIMIT 1", [a.id]);
      await db.q("INSERT INTO xp_notificacoes (aluno_id, autor_id, tipo, texto) VALUES ($1, $2, 'destaque', $3)",
        [al.id, perfilAc?.id || al.id, `Você é o destaque do mês na ${a.nome}!${motivo ? ` ${motivo}` : ''}`]);
      await require('./xp-push').pendentes();
      res.json({ ok: true, mes: r.mes, nome: al.nome });
    }));
  }

  // Retrospectiva aparece de 1/dez a 31/jan (em janeiro, mostra o ano que passou)
  app.get('/api/xp/retro', aluno, rota(async (req, res) => {
    const h = await db.q1(`SELECT extract(year FROM ${HOJE})::int AS ano, extract(month FROM ${HOJE})::int AS mes`);
    const ano = Number(req.query.ano) || (h.mes === 1 ? h.ano - 1 : h.ano);
    if (ano < 2024 || ano > h.ano) throw new Erro(400, 'Ano inválido');
    res.json({ ...(await retro(req.aluno.id, ano)), nome: req.aluno.nome, usuario: req.aluno.usuario || null, temporada: h.mes === 12 || h.mes === 1 });
  }));
}

module.exports = { montar, retro, semanaXP, avisarUltrapassados };
