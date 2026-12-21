// MeuZapi XP: alimentação. Foto do prato (ou texto) vira estimativa de macros pelo assistente,
// o aluno confere e salva a refeição, acompanha o dia contra a sua meta e pode anexar a refeição num post.
const db = require('./db');
const ia = require('./ia');

const LIMITE_IA_DIA = 15; // análises por aluno por dia (protege a cota da academia)
const TIPOS = ['cafe', 'almoco', 'lanche', 'jantar', 'ceia'];
const OBJETIVOS = { perder: { kcal: 26, prot: 2.2 }, manter: { kcal: 31, prot: 1.8 }, ganhar: { kcal: 35, prot: 2.0 } };

// ---------- Regras puras (testadas) ----------
const num = (v, max) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.min(Math.round(n * 10) / 10, max) : 0; };
function limparItens(itens) {
  if (!Array.isArray(itens)) return [];
  return itens.slice(0, 20).map((x) => ({
    nome: String(x?.nome || '').trim().slice(0, 80),
    porcao_g: num(x?.porcao_g, 3000), kcal: Math.round(num(x?.kcal, 5000)),
    prot: num(x?.prot, 1000), carb: num(x?.carb, 1000), gord: num(x?.gord, 1000),
  })).filter((x) => x.nome);
}
function totais(itens) {
  const t = { kcal: 0, prot: 0, carb: 0, gord: 0 };
  for (const x of itens) for (const k of Object.keys(t)) t[k] += Number(x[k]) || 0;
  for (const k of Object.keys(t)) t[k] = Math.round(t[k] * 10) / 10;
  t.kcal = Math.round(t.kcal);
  return t;
}
// Meta de partida (estimativa simples por peso e objetivo; o aluno ou o personal podem ajustar à mão).
function metasPadrao(peso, objetivo) {
  const p = Math.min(Math.max(Number(peso) || 70, 30), 250), o = OBJETIVOS[objetivo] || OBJETIVOS.manter;
  const kcal = Math.round(p * o.kcal), prot = Math.round(p * o.prot), gord = Math.round(p * 0.9);
  return { kcal, prot, gord, carb: Math.max(0, Math.round((kcal - prot * 4 - gord * 9) / 4)) };
}

const PROMPT = `Você é um nutricionista que estima refeições. Identifique cada alimento (use nomes comuns no Brasil),
estime a porção em gramas e os macros de cada item. Se houver texto do aluno, use-o para ajustar.
Responda só JSON: {"itens":[{"nome":"","porcao_g":0,"kcal":0,"prot":0,"carb":0,"gord":0}],"observacao":"uma frase curta"}.
Se não houver comida, responda {"itens":[],"observacao":"Não encontrei comida na foto."}`;

const EXEMPLO = { // resposta do modo sem chave (testes e academias sem assistente)
  itens: [
    { nome: 'Arroz branco', porcao_g: 150, kcal: 192, prot: 3.8, carb: 42, gord: 0.3 },
    { nome: 'Feijão carioca', porcao_g: 100, kcal: 76, prot: 4.8, carb: 13.6, gord: 0.5 },
    { nome: 'Frango grelhado', porcao_g: 120, kcal: 191, prot: 38, carb: 0, gord: 3.8 },
    { nome: 'Salada de folhas', porcao_g: 60, kcal: 12, prot: 0.8, carb: 2, gord: 0.1 },
  ],
  observacao: 'Estimativa de exemplo: o assistente desta academia está em modo de teste.',
};

function montar(app, { rota, Erro, aluno, limpar, HOJE, alvo }) {
  const foto = (v) => {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(v || ''));
    if (!m) return null;
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > 450 * 1024) throw new Erro(413, 'Foto grande demais. Tente outra.');
    return { mime: m[1], base64: m[2], buf };
  };
  const diaOk = (d) => (/^\d{4}-\d\d-\d\d$/.test(String(d || '')) ? d : null);

  app.post('/api/xp/refeicoes/analisar', aluno, rota(async (req, res) => {
    const f = foto(req.body.foto), texto = limpar(req.body.descricao, 300);
    if (!f && !texto) throw new Erro(400, 'Mande a foto do prato ou descreva o que comeu');
    const uso = await db.q1(`INSERT INTO xp_uso_ia (aluno_id, dia, n) VALUES ($1, ${HOJE}, 1)
      ON CONFLICT (aluno_id, dia) DO UPDATE SET n = xp_uso_ia.n + 1 RETURNING n`, [req.aluno.id]);
    if (uso.n > LIMITE_IA_DIA) throw new Erro(429, `Limite de ${LIMITE_IA_DIA} análises por dia. Preencha à mão ou tente amanhã.`);
    const ac = await db.q1('SELECT config FROM academias WHERE id = $1', [req.aluno.academia_id]);
    const chave = ac?.config?.gemini_key || process.env.GEMINI_API_KEY;
    if (ia.modoSimulado(chave)) return res.json({ ...EXEMPLO, simulado: true, ...totais(EXEMPLO.itens) });
    const parts = [];
    if (f) parts.push({ inlineData: { mimeType: f.mime, data: f.base64 } });
    parts.push({ text: texto ? `O aluno escreveu: "${texto}"` : 'Analise o prato da foto.' });
    const r = await ia.chamarGemini({
      systemInstruction: { parts: [{ text: PROMPT }] }, contents: [{ role: 'user', parts }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
    }, chave);
    let j = null;
    try { j = JSON.parse(r?.candidates?.[0]?.content?.parts?.[0]?.text || ''); } catch { /* resposta fora do formato */ }
    if (!j) throw new Erro(502, 'O assistente não conseguiu analisar agora. Tente de novo ou preencha à mão.');
    const itens = limparItens(j.itens);
    res.json({ itens, observacao: limpar(j.observacao, 200), ...totais(itens) });
  }));

  app.post('/api/xp/refeicoes', aluno, rota(async (req, res) => {
    const itens = limparItens(req.body.itens);
    if (!itens.length) throw new Erro(400, 'Adicione pelo menos um alimento');
    const tipo = TIPOS.includes(req.body.tipo) ? req.body.tipo : 'lanche';
    const f = foto(req.body.foto), t = totais(itens);
    const r = await db.transacao(async (c) => {
      const fid = f ? (await c.query('INSERT INTO xp_fotos (aluno_id, mime, dados) VALUES ($1, $2, $3) RETURNING id', [req.aluno.id, f.mime, f.buf])).rows[0].id : null;
      return (await c.query(`INSERT INTO xp_refeicoes (aluno_id, academia_id, dia, tipo, descricao, foto_id, itens, kcal, prot, carb, gord)
        VALUES ($1, $2, ${HOJE}, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
      [req.aluno.id, req.aluno.academia_id, tipo, limpar(req.body.descricao, 300) || null, fid, JSON.stringify(itens), t.kcal, t.prot, t.carb, t.gord])).rows[0];
    });
    res.json({ id: r.id, ...t });
  }));

  // Alimentação é mais íntima que o treino: além do próprio aluno, só o personal que ELE escolheu
  async function alvoComida(req) {
    const id = Number(req.query.aluno) || req.aluno.id;
    if (id === req.aluno.id) return id;
    const x = await db.q1('SELECT id FROM xp_alunos WHERE id = $1 AND academia_id = $2 AND personal_id = $3', [id, req.aluno.academia_id, req.aluno.id]);
    if (!x) throw new Erro(403, 'A alimentação é só do aluno e do personal que ele escolheu');
    return id;
  }

  // Diário do dia: refeições, total, meta e os últimos 7 dias (para o mini gráfico)
  app.get('/api/xp/refeicoes', aluno, rota(async (req, res) => {
    const id = await alvoComida(req), dia = diaOk(req.query.dia);
    const refeicoes = await db.q(`SELECT id, tipo, descricao, foto_id, itens, kcal, prot::float, carb::float, gord::float, to_char(dia, 'YYYY-MM-DD') AS dia, criado_em
      FROM xp_refeicoes WHERE aluno_id = $1 AND dia = coalesce($2::date, ${HOJE}) ORDER BY criado_em`, [id, dia]);
    const semana = await db.q(`SELECT to_char(d, 'YYYY-MM-DD') AS dia, coalesce(sum(r.kcal), 0)::int AS kcal, coalesce(sum(r.prot), 0)::float AS prot
      FROM generate_series(coalesce($2::date, ${HOJE}) - 6, coalesce($2::date, ${HOJE}), '1 day') d
      LEFT JOIN xp_refeicoes r ON r.aluno_id = $1 AND r.dia = d::date GROUP BY d ORDER BY d`, [id, dia]);
    const m = await db.q1('SELECT kcal, prot, carb, gord, peso::float, objetivo FROM xp_metas WHERE aluno_id = $1', [id]);
    const hoje = (await db.q1(`SELECT to_char(${HOJE}, 'YYYY-MM-DD') AS d`)).d;
    res.json({ dia: dia || hoje, hoje, refeicoes, totais: totais(refeicoes), metas: m || { ...metasPadrao(70, 'manter'), padrao: true }, semana });
  }));

  // Uma refeição: do dono, do personal escolhido, ou de qualquer um se estiver num post visível
  app.get('/api/xp/refeicoes/:id', aluno, rota(async (req, res) => {
    const r = await db.q1(`SELECT r.id, r.tipo, r.descricao, r.foto_id, r.itens, r.kcal, r.prot::float, r.carb::float, r.gord::float, to_char(r.dia, 'YYYY-MM-DD') AS dia, x.nome AS aluno, r.aluno_id
      FROM xp_refeicoes r JOIN xp_alunos x ON x.id = r.aluno_id
      WHERE r.id = $1 AND ((r.academia_id = $2 AND (r.aluno_id = $3 OR x.personal_id = $3
        OR EXISTS (SELECT 1 FROM xp_posts p WHERE p.refeicao_id = r.id AND NOT p.oculto AND ${require('./xp-desafios').PODE_VER('p', '$3')})))
        OR EXISTS (SELECT 1 FROM xp_posts p JOIN academias ac ON ac.id = p.academia_id WHERE p.refeicao_id = r.id AND p.publico AND NOT p.oculto AND ac.xp_ativo))`, [Number(req.params.id) || 0, req.aluno.academia_id, req.aluno.id]);
    if (!r) throw new Erro(404, 'Refeição não encontrada');
    res.json(r);
  }));

  app.delete('/api/xp/refeicoes/:id', aluno, rota(async (req, res) => {
    const r = await db.q1('DELETE FROM xp_refeicoes WHERE id = $1 AND aluno_id = $2 RETURNING foto_id', [Number(req.params.id) || 0, req.aluno.id]);
    if (!r) throw new Erro(404, 'Refeição não encontrada');
    if (r.foto_id) await db.q('DELETE FROM xp_fotos WHERE id = $1', [r.foto_id]);
    res.json({ ok: true });
  }));

  // Meta: o aluno informa peso e objetivo (e pode ajustar os números); o personal escolhido também pode definir
  app.put('/api/xp/metas', aluno, rota(async (req, res) => {
    const id = await alvoComida(req);
    const objetivo = OBJETIVOS[req.body.objetivo] ? req.body.objetivo : 'manter';
    const peso = Number(req.body.peso) > 0 ? Math.min(Math.max(Number(req.body.peso), 30), 250) : null;
    const base = metasPadrao(peso, objetivo);
    const m = {};
    for (const [k, max] of [['kcal', 8000], ['prot', 500], ['carb', 1000], ['gord', 400]]) m[k] = Number(req.body[k]) > 0 ? Math.min(Math.round(Number(req.body[k])), max) : base[k];
    await db.q(`INSERT INTO xp_metas (aluno_id, peso, objetivo, kcal, prot, carb, gord) VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (aluno_id) DO UPDATE SET peso = $2, objetivo = $3, kcal = $4, prot = $5, carb = $6, gord = $7, atualizado_em = now()`,
    [id, peso, objetivo, m.kcal, m.prot, m.carb, m.gord]);
    res.json({ ...m, peso, objetivo });
  }));
}

module.exports = { montar, limparItens, totais, metasPadrao };
