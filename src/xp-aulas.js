// Gymates: agenda de aulas coletivas (funcional, jiu, spinning...). A academia ou o personal cria a aula fixa da semana;
// o aluno toca "Vou" (todo mundo vê quem vai) e, depois do horário, "Fui" (+10 XP, uma vez por aula no dia).
const db = require('./db');

const XP_AULA = 10;
const DIAS_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

// Próximas ocorrências (puro, testado): aulas fixas -> datas dos próximos 7 dias a partir de hoje (AAAA-MM-DD, dia da semana 0-6).
function proximas(aulas, hoje, diaSemanaHoje) {
  const out = [];
  for (let k = 0; k < 7; k++) {
    const ds = (diaSemanaHoje + k) % 7, data = new Date(Date.parse(`${hoje}T12:00:00Z`) + k * 864e5).toISOString().slice(0, 10);
    for (const a of aulas) if (a.dia_semana === ds) out.push({ ...a, data, hoje: k === 0 });
  }
  return out.sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
}

function montar(app, { rota, Erro, aluno, HOJE, limpar }) {
  const podeCriar = (a) => a.papel === 'academia' || a.papel === 'personal';

  app.get('/api/xp/aulas', aluno, rota(async (req, res) => {
    const h = await db.q1(`SELECT to_char(${HOJE}, 'YYYY-MM-DD') AS d, extract(dow FROM ${HOJE})::int AS ds, to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'HH24:MI') AS agora`);
    const aulas = await db.q(`SELECT a.id, a.titulo, a.dia_semana, a.hora, a.criador_id, x.nome AS professor FROM xp_aulas a LEFT JOIN xp_alunos x ON x.id = a.criador_id
      WHERE a.academia_id = $1 AND a.ativa ORDER BY a.hora`, [req.aluno.academia_id]);
    const lista = proximas(aulas, h.d, h.ds);
    const vou = lista.length ? await db.q(`SELECT v.aula_id, to_char(v.dia, 'YYYY-MM-DD') AS dia, v.aluno_id, v.fui, x.nome FROM xp_aula_vou v JOIN xp_alunos x ON x.id = v.aluno_id
      WHERE v.aula_id = ANY($1) AND v.dia BETWEEN ${HOJE} AND ${HOJE} + 6`, [aulas.map((a) => a.id)]) : [];
    res.json({ pode_criar: podeCriar(req.aluno), agora: h.agora, dias: DIAS_SEMANA, xp: XP_AULA, aulas: lista.map((a) => {
      const vs = vou.filter((v) => v.aula_id === a.id && v.dia === a.data), meu = vs.find((v) => v.aluno_id === req.aluno.id);
      return { ...a, vao: vs.length, nomes: vs.slice(0, 6).map((v) => ({ id: v.aluno_id, nome: v.nome })), eu_vou: !!meu, fui: !!meu?.fui,
        passou: a.hoje && a.hora <= h.agora, minha: a.criador_id === req.aluno.id || req.aluno.papel === 'academia' };
    }) });
  }));

  app.post('/api/xp/aulas', aluno, rota(async (req, res) => {
    if (!podeCriar(req.aluno)) throw new Erro(403, 'Só a academia ou o personal cria aulas');
    const titulo = limpar(req.body.titulo, 40), ds = Number(req.body.dia_semana), hora = String(req.body.hora || '');
    if (titulo.length < 2) throw new Erro(400, 'Dê um nome pra aula');
    if (!(ds >= 0 && ds <= 6)) throw new Erro(400, 'Escolha o dia da semana');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) throw new Erro(400, 'Horário inválido');
    const n = await db.q1('SELECT count(*)::int AS n FROM xp_aulas WHERE academia_id = $1 AND ativa', [req.aluno.academia_id]);
    if (n.n >= 80) throw new Erro(400, 'Limite de 80 aulas na agenda');
    res.json(await db.q1('INSERT INTO xp_aulas (academia_id, criador_id, titulo, dia_semana, hora) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      [req.aluno.academia_id, req.aluno.id, titulo, ds, hora]));
  }));

  app.delete('/api/xp/aulas/:id', aluno, rota(async (req, res) => {
    const r = await db.q1(`UPDATE xp_aulas SET ativa = FALSE WHERE id = $1 AND academia_id = $2 AND (criador_id = $3 OR $4 = 'academia') RETURNING id`,
      [Number(req.params.id) || 0, req.aluno.academia_id, req.aluno.id, req.aluno.papel]);
    if (!r) throw new Erro(404, 'Aula não encontrada');
    res.json({ ok: true });
  }));

  // Vou / não vou numa data dos próximos 7 dias que caia no dia da aula
  app.post('/api/xp/aulas/:id/vou', aluno, rota(async (req, res) => {
    const id = Number(req.params.id) || 0, data = /^\d{4}-\d{2}-\d{2}$/.test(req.body.data) ? req.body.data : '1900-01-01';
    const a = await db.q1(`SELECT id FROM xp_aulas WHERE id = $1 AND academia_id = $2 AND ativa AND $3::date BETWEEN ${HOJE} AND ${HOJE} + 6
      AND extract(dow FROM $3::date)::int = dia_semana`, [id, req.aluno.academia_id, data]);
    if (!a) throw new Erro(404, 'Aula não encontrada nessa data');
    const tirou = await db.q1('DELETE FROM xp_aula_vou WHERE aula_id = $1 AND aluno_id = $2 AND dia = $3 AND NOT fui RETURNING aula_id', [id, req.aluno.id, data]);
    if (!tirou) await db.q('INSERT INTO xp_aula_vou (aula_id, aluno_id, dia) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [id, req.aluno.id, data]);
    res.json({ vou: !tirou });
  }));

  // Fui: hoje, depois do horário. +10 XP no treino de hoje (o app marca o treino antes, se faltar).
  app.post('/api/xp/aulas/:id/fui', aluno, rota(async (req, res) => {
    const id = Number(req.params.id) || 0;
    const a = await db.q1(`SELECT id FROM xp_aulas WHERE id = $1 AND academia_id = $2 AND ativa AND dia_semana = extract(dow FROM ${HOJE})::int
      AND hora <= to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'HH24:MI')`, [id, req.aluno.academia_id]);
    if (!a) throw new Erro(400, 'Dá pra confirmar só depois do horário da aula, no dia');
    const xp = await db.transacao(async (c) => {
      const t = (await c.query(`SELECT id FROM xp_treinos WHERE aluno_id = $1 AND dia = ${HOJE}`, [req.aluno.id])).rows[0];
      if (!t) throw new Erro(400, 'Marque o treino de hoje primeiro');
      const v = (await c.query(`INSERT INTO xp_aula_vou (aula_id, aluno_id, dia, fui) VALUES ($1, $2, ${HOJE}, TRUE)
        ON CONFLICT (aula_id, aluno_id, dia) DO UPDATE SET fui = TRUE WHERE NOT xp_aula_vou.fui RETURNING aula_id`, [id, req.aluno.id])).rows[0];
      if (!v) return 0;
      await c.query('UPDATE xp_treinos SET xp = xp + $2 WHERE id = $1', [t.id, XP_AULA]);
      return XP_AULA;
    });
    res.json({ xp });
  }));
}

module.exports = { montar, proximas, XP_AULA };
