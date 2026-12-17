// Gymates: ficha de treino (Treino A, B, C...). O personal escolhido pelo aluno monta; o aluno também pode montar a própria.
// O "treino de hoje" é a próxima ficha da rotação, depois da última que o aluno fez.
const db = require('./db');

const MAX_FICHAS = 7, MAX_ITENS = 20;

// ---------- Regras puras (testadas) ----------
// Faixa de repetições: "8-12" -> {min:8, max:12}; "10" -> {min:10, max:10}
function faixa(reps) {
  const m = String(reps || '').match(/^\s*(\d{1,3})\s*(?:[-a]\s*(\d{1,3}))?\s*$/);
  if (!m) return null;
  const min = Number(m[1]), max = Number(m[2] || m[1]);
  return min >= 1 && max >= min && max <= 100 ? { min, max } : null;
}
// Progressão dupla: bateu o topo da faixa em todas as séries da última vez -> sobe a carga.
function sugestao(item, ultima) {
  const f = faixa(item.reps), base = Number(item.kg) || 0;
  if (!ultima?.length || !f) return { kg: base, subiu: false };
  const kg = Math.max(...ultima.map((s) => Number(s.kg) || 0));
  const bateu = ultima.length >= item.series && ultima.every((s) => Number(s.reps) >= f.max);
  if (!bateu) return { kg: Math.max(kg, base), subiu: false };
  const passo = kg >= 20 ? 2.5 : 1;
  return { kg: Math.round((kg + passo) * 2) / 2, subiu: true };
}
// A próxima ficha: a seguinte à última feita (pela ordem); sem histórico, a primeira.
function proxima(fichas, ultimaFichaId) {
  if (!fichas.length) return null;
  const i = fichas.findIndex((f) => f.id === ultimaFichaId);
  return fichas[i < 0 ? 0 : (i + 1) % fichas.length].id;
}

function montar(app, { rota, Erro, aluno, limpar }) {
  // Quem mexe na ficha de um aluno: ele mesmo, o personal que ele escolheu, ou a conta da academia.
  async function dono(req, alunoId) {
    const id = Number(alunoId) || req.aluno.id;
    if (id === req.aluno.id) return id;
    const x = await db.q1('SELECT id, personal_id FROM xp_alunos WHERE id = $1 AND academia_id = $2 AND ativo', [id, req.aluno.academia_id]);
    if (!x) throw new Erro(404, 'Aluno não encontrado');
    if (x.personal_id !== req.aluno.id && req.aluno.papel !== 'academia') throw new Erro(403, 'Só o personal escolhido pelo aluno monta a ficha dele');
    return id;
  }

  async function validarItens(itens, alunoId) {
    if (!Array.isArray(itens) || !itens.length) throw new Erro(400, 'Adicione pelo menos um exercício');
    if (itens.length > MAX_ITENS) throw new Erro(400, `No máximo ${MAX_ITENS} exercícios por ficha`);
    const limpos = itens.map((x, i) => {
      const series = Math.round(Number(x.series)), kg = Math.round(Number(x.kg || 0) * 100) / 100;
      const desc = x.descanso_seg === '' || x.descanso_seg == null ? null : Math.round(Number(x.descanso_seg));
      if (!Number.isInteger(series) || series < 1 || series > 10) throw new Erro(400, `Exercício ${i + 1}: de 1 a 10 séries`);
      if (!faixa(x.reps)) throw new Erro(400, `Exercício ${i + 1}: repetições como 10 ou 8-12`);
      if (!Number.isFinite(kg) || kg < 0 || kg > 1000) throw new Erro(400, `Exercício ${i + 1}: carga inválida`);
      if (desc != null && (!Number.isInteger(desc) || desc < 0 || desc > 600)) throw new Erro(400, `Exercício ${i + 1}: descanso de 0 a 600 s`);
      return { exercicio_id: Number(x.exercicio_id) || 0, series, reps: String(x.reps).replace(/\s/g, '').replace('a', '-'), kg, descanso_seg: desc, obs: limpar(x.obs, 120) || null };
    });
    const ids = [...new Set(limpos.map((x) => x.exercicio_id))];
    const ok = await db.q('SELECT id FROM xp_exercicios WHERE id = ANY($1) AND (aluno_id IS NULL OR aluno_id = $2)', [ids, alunoId]);
    if (ok.length !== ids.length) throw new Erro(400, 'Exercício inválido');
    return limpos;
  }

  // Lista as fichas com nome dos exercícios, a última vez de cada um e a sugestão de carga.
  app.get('/api/xp/fichas', aluno, rota(async (req, res) => {
    const id = await dono(req, req.query.aluno);
    const fichas = await db.q(`SELECT f.id, f.nome, f.ordem, f.itens, f.atualizado_em, a.nome AS autor FROM xp_fichas f LEFT JOIN xp_alunos a ON a.id = f.autor_id
      WHERE f.aluno_id = $1 ORDER BY f.ordem, f.id`, [id]);
    const ids = [...new Set(fichas.flatMap((f) => f.itens.map((x) => x.exercicio_id)))];
    const nomes = ids.length ? Object.fromEntries((await db.q('SELECT id, nome, grupo FROM xp_exercicios WHERE id = ANY($1)', [ids])).map((e) => [e.id, e])) : {};
    // Última sessão de cada exercício: as séries daquele dia
    const ult = ids.length ? await db.q(`SELECT se.exercicio_id, se.kg, se.reps FROM xp_series se
      JOIN (SELECT x2.exercicio_id, max(s2.id) AS sid FROM xp_sessoes s2 JOIN xp_series x2 ON x2.sessao_id = s2.id
            WHERE s2.aluno_id = $1 AND x2.exercicio_id = ANY($2) GROUP BY x2.exercicio_id) u ON u.sid = se.sessao_id AND u.exercicio_id = se.exercicio_id
      ORDER BY se.exercicio_id, se.ordem`, [id, ids]) : [];
    const porEx = {};
    for (const s of ult) (porEx[s.exercicio_id] ||= []).push({ kg: Number(s.kg), reps: s.reps });
    const ultFicha = (await db.q1('SELECT ficha_id FROM xp_sessoes WHERE aluno_id = $1 AND ficha_id IS NOT NULL ORDER BY id DESC LIMIT 1', [id]))?.ficha_id;
    const lista = fichas.map((f) => ({ ...f, itens: f.itens.map((x) => ({ ...x, nome: nomes[x.exercicio_id]?.nome, grupo: nomes[x.exercicio_id]?.grupo, ultima: porEx[x.exercicio_id] || [], sugestao: sugestao(x, porEx[x.exercicio_id]) })) }));
    const pode = id === req.aluno.id || req.aluno.papel === 'academia' || !!(await db.q1('SELECT 1 FROM xp_alunos WHERE id = $1 AND personal_id = $2', [id, req.aluno.id]));
    res.json({ aluno_id: id, fichas: lista, proxima: proxima(fichas, ultFicha), pode_editar: pode });
  }));

  app.post('/api/xp/fichas', aluno, rota(async (req, res) => {
    const id = await dono(req, req.body.aluno_id);
    const n = (await db.q1('SELECT count(*)::int AS n FROM xp_fichas WHERE aluno_id = $1', [id])).n;
    if (n >= MAX_FICHAS) throw new Erro(400, `No máximo ${MAX_FICHAS} fichas por aluno`);
    const itens = await validarItens(req.body.itens, id);
    const nome = limpar(req.body.nome, 40) || `Treino ${String.fromCharCode(65 + n)}`;
    res.json(await db.q1('INSERT INTO xp_fichas (aluno_id, academia_id, autor_id, nome, ordem, itens) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
      [id, req.aluno.academia_id, req.aluno.id, nome, n, JSON.stringify(itens)]));
  }));

  async function fichaDaAcademia(req) {
    const f = await db.q1('SELECT id, aluno_id FROM xp_fichas WHERE id = $1 AND academia_id = $2', [Number(req.params.id) || 0, req.aluno.academia_id]);
    if (!f) throw new Erro(404, 'Ficha não encontrada');
    await dono(req, f.aluno_id);
    return f;
  }

  app.put('/api/xp/fichas/:id', aluno, rota(async (req, res) => {
    const f = await fichaDaAcademia(req);
    const itens = await validarItens(req.body.itens, f.aluno_id);
    await db.q('UPDATE xp_fichas SET nome = COALESCE($2, nome), itens = $3, autor_id = $4, atualizado_em = now() WHERE id = $1',
      [f.id, limpar(req.body.nome, 40) || null, JSON.stringify(itens), req.aluno.id]);
    res.json({ ok: true });
  }));

  app.delete('/api/xp/fichas/:id', aluno, rota(async (req, res) => {
    const f = await fichaDaAcademia(req);
    await db.q('DELETE FROM xp_fichas WHERE id = $1', [f.id]);
    res.json({ ok: true });
  }));
}

module.exports = { montar, faixa, sugestao, proxima };
