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

function montar(app, { rota, Erro, aluno }) {
  // Retrospectiva aparece de 1/dez a 31/jan (em janeiro, mostra o ano que passou)
  app.get('/api/xp/retro', aluno, rota(async (req, res) => {
    const h = await db.q1(`SELECT extract(year FROM ${HOJE})::int AS ano, extract(month FROM ${HOJE})::int AS mes`);
    const ano = Number(req.query.ano) || (h.mes === 1 ? h.ano - 1 : h.ano);
    if (ano < 2024 || ano > h.ano) throw new Erro(400, 'Ano inválido');
    res.json({ ...(await retro(req.aluno.id, ano)), nome: req.aluno.nome, usuario: req.aluno.usuario || null, temporada: h.mes === 12 || h.mes === 1 });
  }));
}

module.exports = { montar, retro };
