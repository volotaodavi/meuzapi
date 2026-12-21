// MeuZapi XP: musculação. Treino registrado (exercício, kg, repetições, descanso), progresso por exercício,
// recordes pessoais e calendário de treinos. A evolução é do aluno; o personal da academia também vê.
const db = require('./db');
const { PODE_VER } = require('./xp-desafios');

const XP_REGISTRO = 10; // registrar o treino completo, uma vez por dia

// ---------- Regras puras (testadas) ----------
const volume = (series) => Math.round(series.reduce((s, x) => s + Number(x.kg) * Number(x.reps), 0));
// Recordes: exercício cujo maior peso desta sessão passou o maior peso de antes (só conta se já havia histórico).
function recordes(series, antes) {
  const max = new Map();
  for (const x of series) max.set(x.exercicio_id, Math.max(max.get(x.exercicio_id) ?? 0, Number(x.kg)));
  return [...max].filter(([id, kg]) => antes[id] != null && kg > Number(antes[id])).map(([id, kg]) => ({ exercicio_id: id, kg, antes: Number(antes[id]) }));
}

function montar(app, { rota, Erro, aluno, resumo, limpar, HOJE }) {
  const { xpDoTreino } = require('./xp'); // aqui o xp.js já terminou de carregar

  // Quem pode ver a evolução de outro aluno: ele mesmo ou um personal da mesma academia.
  async function alvo(req) {
    const id = Number(req.query.aluno) || req.aluno.id;
    if (id === req.aluno.id) return id;
    if (req.aluno.papel !== 'personal') throw new Erro(403, 'A evolução é só do aluno e do personal');
    const x = await db.q1('SELECT id FROM xp_alunos WHERE id = $1 AND academia_id = $2', [id, req.aluno.academia_id]);
    if (!x) throw new Erro(404, 'Aluno não encontrado');
    return id;
  }

  app.get('/api/xp/exercicios', aluno, rota(async (req, res) => {
    res.json(await db.q(`SELECT e.id, e.nome, e.grupo, e.aluno_id IS NOT NULL AS proprio,
        (SELECT to_char(max(s.dia), 'YYYY-MM-DD') FROM xp_series se JOIN xp_sessoes s ON s.id = se.sessao_id WHERE se.exercicio_id = e.id AND s.aluno_id = $1) AS ultimo
      FROM xp_exercicios e WHERE e.aluno_id IS NULL OR e.aluno_id = $1 ORDER BY ultimo DESC NULLS LAST, e.grupo, e.nome`, [req.aluno.id]));
  }));

  app.post('/api/xp/exercicios', aluno, rota(async (req, res) => {
    const nome = limpar(req.body.nome, 60), grupo = limpar(req.body.grupo, 30) || 'Outros';
    if (nome.length < 2) throw new Erro(400, 'Digite o nome do exercício');
    const ja = await db.q1('SELECT id, nome, grupo FROM xp_exercicios WHERE lower(nome) = lower($1) AND (aluno_id IS NULL OR aluno_id = $2)', [nome, req.aluno.id]);
    res.json(ja || await db.q1('INSERT INTO xp_exercicios (nome, grupo, aluno_id) VALUES ($1, $2, $3) RETURNING id, nome, grupo', [nome, grupo, req.aluno.id]));
  }));

  app.post('/api/xp/sessoes', aluno, rota(async (req, res) => {
    const lista = Array.isArray(req.body.series) ? req.body.series : [];
    if (!lista.length) throw new Erro(400, 'Adicione pelo menos uma série');
    if (lista.length > 150) throw new Erro(400, 'Treino grande demais');
    const series = lista.map((x, i) => {
      const kg = Math.round(Number(x.kg || 0) * 100) / 100, reps = Math.round(Number(x.reps));
      const desc = x.descanso_seg == null || x.descanso_seg === '' ? null : Math.round(Number(x.descanso_seg));
      if (!Number.isFinite(kg) || kg < 0 || kg > 1000) throw new Erro(400, `Série ${i + 1}: peso inválido`);
      if (!Number.isInteger(reps) || reps < 1 || reps > 1000) throw new Erro(400, `Série ${i + 1}: repetições inválidas`);
      if (desc != null && (!Number.isInteger(desc) || desc < 0 || desc > 3600)) throw new Erro(400, `Série ${i + 1}: descanso inválido`);
      return { exercicio_id: Number(x.exercicio_id) || 0, kg, reps, descanso_seg: desc };
    });
    const ids = [...new Set(series.map((x) => x.exercicio_id))];
    const ok = await db.q('SELECT id, nome FROM xp_exercicios WHERE id = ANY($1) AND (aluno_id IS NULL OR aluno_id = $2)', [ids, req.aluno.id]);
    if (ok.length !== ids.length) throw new Erro(400, 'Exercício inválido');
    const nomes = Object.fromEntries(ok.map((e) => [e.id, e.nome]));
    const duracao = Math.min(Math.max(Math.round(Number(req.body.duracao_min) || 0), 0), 600) || null;
    const antesResumo = await resumo(req.aluno.id);
    // Treino que veio da ficha: só aceita ficha do próprio aluno.
    const fichaId = Number(req.body.ficha_id) || null;
    if (fichaId && !(await db.q1('SELECT 1 FROM xp_fichas WHERE id = $1 AND aluno_id = $2', [fichaId, req.aluno.id]))) throw new Erro(400, 'Ficha inválida');

    const semAntes = await require('./xp-social').semanaXP(req.aluno.id);
    const r = await db.transacao(async (c) => {
      const antes = Object.fromEntries((await c.query(`SELECT se.exercicio_id, max(se.kg) AS kg FROM xp_series se JOIN xp_sessoes s ON s.id = se.sessao_id
        WHERE s.aluno_id = $1 AND se.exercicio_id = ANY($2) GROUP BY se.exercicio_id`, [req.aluno.id, ids])).rows.map((x) => [x.exercicio_id, x.kg]));
      const s = (await c.query(`INSERT INTO xp_sessoes (aluno_id, academia_id, dia, nome, duracao_min, ficha_id) VALUES ($1, $2, ${HOJE}, $3, $4, $5) RETURNING id`,
        [req.aluno.id, req.aluno.academia_id, limpar(req.body.nome, 60) || null, duracao, fichaId])).rows[0];
      for (const [i, x] of series.entries()) {
        await c.query('INSERT INTO xp_series (sessao_id, exercicio_id, ordem, kg, reps, descanso_seg) VALUES ($1, $2, $3, $4, $5, $6)', [s.id, x.exercicio_id, i, x.kg, x.reps, x.descanso_seg]);
      }
      // Registrar o treino já conta como "Treinei" (se ainda não marcou hoje) e dá +10 uma vez no dia.
      let ganho = 0;
      let t = (await c.query(`SELECT id, bonus_registro FROM xp_treinos WHERE aluno_id = $1 AND dia = ${HOJE} FOR UPDATE`, [req.aluno.id])).rows[0];
      if (!t) {
        const xp = xpDoTreino(antesResumo.sequencia);
        t = (await c.query(`INSERT INTO xp_treinos (aluno_id, academia_id, dia, xp) VALUES ($1, $2, ${HOJE}, $3)
          ON CONFLICT (aluno_id, dia) DO UPDATE SET xp = xp_treinos.xp RETURNING id, bonus_registro`, [req.aluno.id, req.aluno.academia_id, xp])).rows[0];
        ganho += xp;
      }
      if (!t.bonus_registro) { await c.query('UPDATE xp_treinos SET xp = xp + $2, bonus_registro = TRUE WHERE id = $1', [t.id, XP_REGISTRO]); ganho += XP_REGISTRO; }
      return { sessao_id: s.id, ganho, recordes: recordes(series, antes).map((x) => ({ ...x, nome: nomes[x.exercicio_id] })) };
    });
    for (const x of r.recordes.filter((y) => Number(y.antes) > 0)) {
      await require('./xp-personal').momento(null, req.aluno.id, 'recorde', `rec:${r.sessao_id}:${x.exercicio_id}`, `recorde no ${x.nome}: ${String(Number(x.kg)).replace('.', ',')} kg`);
    }
    const depois = await resumo(req.aluno.id);
    const escudo = await require('./xp').ganharEscudo(req.aluno.id, depois);
    const dobro = await require('./xp-dopamina').dobrar(req.aluno.id, 'treino', r.ganho);
    await require('./xp-social').avisarUltrapassados(req.aluno.id, req.aluno.academia_id, semAntes).catch(() => 0);
    r.ganho += dobro;
    res.json({ ...r, dobro, volume: volume(series), series: series.length, exercicios: ids.length, ...depois, escudo_novo: escudo, escudos: depois.escudos + (escudo ? 1 : 0) });
  }));

  app.get('/api/xp/sessoes/:id', aluno, rota(async (req, res) => {
    const s = await db.q1(`SELECT s.id, s.nome, s.duracao_min, to_char(s.dia, 'YYYY-MM-DD') AS dia, s.aluno_id, x.nome AS aluno FROM xp_sessoes s JOIN xp_alunos x ON x.id = s.aluno_id
      WHERE s.id = $1 AND ((s.academia_id = $2 AND (s.aluno_id = $3 OR $4 = 'personal'
        OR EXISTS (SELECT 1 FROM xp_posts p WHERE p.sessao_id = s.id AND NOT p.oculto AND ${PODE_VER('p', '$3')})))
        OR EXISTS (SELECT 1 FROM xp_posts p JOIN academias ac ON ac.id = p.academia_id WHERE p.sessao_id = s.id AND p.publico AND NOT p.oculto AND ac.xp_ativo))`, [Number(req.params.id) || 0, req.aluno.academia_id, req.aluno.id, req.aluno.papel]);
    if (!s) throw new Erro(404, 'Treino não encontrado');
    const series = await db.q(`SELECT se.exercicio_id, e.nome, e.grupo, se.kg::float AS kg, se.reps, se.descanso_seg FROM xp_series se
      JOIN xp_exercicios e ON e.id = se.exercicio_id WHERE se.sessao_id = $1 ORDER BY se.ordem`, [s.id]);
    res.json({ ...s, series, volume: volume(series) });
  }));

  // Exercícios que o aluno já fez: peso da primeira vez, atual e recorde
  app.get('/api/xp/evolucao', aluno, rota(async (req, res) => {
    const id = await alvo(req);
    res.json(await db.q(`WITH por_dia AS (
        SELECT se.exercicio_id, s.dia, max(se.kg)::float AS kg FROM xp_series se JOIN xp_sessoes s ON s.id = se.sessao_id
        WHERE s.aluno_id = $1 GROUP BY se.exercicio_id, s.dia)
      SELECT e.id, e.nome, e.grupo, count(*)::int AS sessoes, to_char(max(p.dia), 'YYYY-MM-DD') AS ultimo, max(p.kg) AS recorde,
        (array_agg(p.kg ORDER BY p.dia))[1] AS primeiro, (array_agg(p.kg ORDER BY p.dia DESC))[1] AS atual
      FROM por_dia p JOIN xp_exercicios e ON e.id = p.exercicio_id GROUP BY e.id ORDER BY max(p.dia) DESC, e.nome LIMIT 200`, [id]));
  }));

  // Gráfico de um exercício: maior peso e volume por dia, mais as séries da última vez (para repetir)
  app.get('/api/xp/progresso/:ex', aluno, rota(async (req, res) => {
    const id = await alvo(req), ex = Number(req.params.ex) || 0;
    const e = await db.q1('SELECT id, nome, grupo FROM xp_exercicios WHERE id = $1 AND (aluno_id IS NULL OR aluno_id = $2)', [ex, id]);
    if (!e) throw new Erro(404, 'Exercício não encontrado');
    const dias = Math.min(Math.max(Number(req.query.dias) || 3650, 1), 3650);
    const pontos = await db.q(`SELECT to_char(s.dia, 'YYYY-MM-DD') AS dia, max(se.kg)::float AS kg, max(se.reps) AS reps, sum(se.kg * se.reps)::int AS volume
      FROM xp_series se JOIN xp_sessoes s ON s.id = se.sessao_id WHERE s.aluno_id = $1 AND se.exercicio_id = $2 AND s.dia > ${HOJE} - $3::int
      GROUP BY s.dia ORDER BY s.dia`, [id, ex, dias]);
    const ultima = await db.q(`SELECT se.kg::float AS kg, se.reps, se.descanso_seg FROM xp_series se WHERE se.exercicio_id = $2 AND se.sessao_id =
      (SELECT s.id FROM xp_sessoes s JOIN xp_series x ON x.sessao_id = s.id WHERE s.aluno_id = $1 AND x.exercicio_id = $2 ORDER BY s.dia DESC, s.id DESC LIMIT 1) ORDER BY se.ordem`, [id, ex]);
    res.json({ ...e, pontos, ultima });
  }));

  // Mapa de músculos do período: séries e volume por grupo, comparado com o período anterior de mesmo tamanho
  app.get('/api/xp/musculos', aluno, rota(async (req, res) => {
    const id = await alvo(req);
    const dias = [7, 30, 90].includes(Number(req.query.dias)) ? Number(req.query.dias) : 30;
    const agora = `s.dia > ${HOJE} - $2::int`;
    const [grupos, t] = await Promise.all([
      db.q(`SELECT e.grupo, count(*) FILTER (WHERE ${agora})::int AS series, count(*) FILTER (WHERE NOT ${agora})::int AS antes,
          coalesce(sum(se.kg * se.reps) FILTER (WHERE ${agora}), 0)::int AS volume, coalesce(sum(se.kg * se.reps) FILTER (WHERE NOT ${agora}), 0)::int AS volume_antes
        FROM xp_series se JOIN xp_sessoes s ON s.id = se.sessao_id JOIN xp_exercicios e ON e.id = se.exercicio_id
        WHERE s.aluno_id = $1 AND s.dia > ${HOJE} - 2 * $2::int GROUP BY e.grupo ORDER BY 2 DESC, 1`, [id, dias]),
      db.q1(`SELECT count(*)::int AS sessoes, coalesce(sum(s.duracao_min), 0)::int AS minutos,
          (SELECT count(DISTINCT se.exercicio_id)::int FROM xp_series se JOIN xp_sessoes s ON s.id = se.sessao_id WHERE s.aluno_id = $1 AND ${agora}) AS exercicios,
          (SELECT peso::float FROM xp_metas WHERE aluno_id = $1) AS peso
        FROM xp_sessoes s WHERE s.aluno_id = $1 AND ${agora}`, [id, dias]),
    ]);
    res.json({ dias, sessoes: t.sessoes, minutos: t.minutos, exercicios: t.exercicios, peso: t.peso, grupos });
  }));

  // Calendário do mês: dias com treino e a foto do dia (se postou). Público dentro da academia, como o perfil.
  app.get('/api/xp/calendario', aluno, rota(async (req, res) => {
    const id = Number(req.query.aluno) || req.aluno.id;
    const x = await db.q1('SELECT id FROM xp_alunos WHERE id = $1 AND academia_id = $2', [id, req.aluno.academia_id]);
    if (!x) throw new Erro(404, 'Aluno não encontrado');
    const mes = /^\d{4}-(0[1-9]|1[0-2])$/.test(req.query.mes || '') ? req.query.mes : null;
    res.json(await db.q(`SELECT to_char(t.dia, 'YYYY-MM-DD') AS dia, t.xp,
        (SELECT p.foto_id FROM xp_posts p WHERE p.aluno_id = t.aluno_id AND NOT p.oculto AND p.foto_id IS NOT NULL AND ${PODE_VER('p', '$3')}
          AND (p.criado_em AT TIME ZONE 'America/Sao_Paulo')::date = t.dia ORDER BY p.id LIMIT 1) AS foto_id,
        EXISTS (SELECT 1 FROM xp_sessoes s WHERE s.aluno_id = t.aluno_id AND s.dia = t.dia) AS registrado
      FROM xp_treinos t WHERE t.aluno_id = $1
        AND t.dia >= coalesce(to_date($2, 'YYYY-MM'), date_trunc('month', ${HOJE})::date)
        AND t.dia < coalesce(to_date($2, 'YYYY-MM'), date_trunc('month', ${HOJE})::date) + interval '1 month'
      ORDER BY t.dia`, [id, mes, req.aluno.id]));
  }));
  return { alvo };
}

module.exports = { montar, volume, recordes };
