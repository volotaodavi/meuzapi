// Gymates: dopamina boa. Tudo que dá vontade de voltar amanhã, com base em estudo e sem truque.
// - Plano com hora marcada (Gollwitzer, NYU: intenção de implementação "quando e onde" dobra a chance de fazer).
// - Onboarding que já começa andando (Nunes & Drèze: 34% vs 19% de conclusão com 2 de 10 carimbos dados).
// - Falta pouco (Kivetz, Columbia: esforço acelera perto da meta).
// - Sequência em dupla e missão do clube (Aral & Nicolaides, MIT 2017: exercício é contagioso entre amigos).
// - Semana perfeita pela meta que a pessoa escolhe (Deci & Ryan: autonomia). Descanso planejado não quebra nada.
// - Marcos 7/30/100/365 (Lally, UCL: hábito leva ~66 dias). XP em dobro 15 min depois do baú, uma vez por dia, sem push.
// Nada de notificação falsa, punição ou XP com valor em dinheiro.
const db = require('./db');
const push = require('./xp-push');

const MARCOS = [[7, 25], [30, 100], [100, 300], [365, 1000]];
const XP_SEMANA = 30, XP_MISSAO_CLUBE = 40, DOBRO_MIN = 15, MAX_DUPLAS = 3;
// Comparação em tempo constante (chave do agendador)
const igual = (a, b) => { if (!a || !b) return false; const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && require('crypto').timingSafeEqual(x, y); };
const HORA = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

// ---------- Regras puras (testadas) ----------
// Marcos alcançados pela sequência atual: [[dias, xp], ...]
const marcosDe = (seq) => MARCOS.filter(([n]) => seq >= n);
// Próximo marco e quanto falta
const proximoMarco = (seq) => { const m = MARCOS.find(([n]) => seq < n); return m ? { dias: m[0], xp: m[1], falta: m[0] - seq } : null; };
// Meta semanal do clube: 3 treinos por membro, entre 5 e 30
const metaClube = (membros) => Math.min(30, Math.max(5, membros * 3));
// Sequência conjunta: dias em que os dois treinaram (decrescente), terminando hoje ou ontem
function seqDupla(a, b, hoje) {
  const sb = new Set(b), um = 864e5, t = (d) => Date.parse(`${d}T00:00:00Z`);
  const ambos = a.filter((d) => sb.has(d));
  let ref = t(hoje), n = 0;
  if (ambos[0] !== hoje) ref -= um;
  for (const d of ambos) { if (t(d) === ref) { n++; ref -= um; } else if (t(d) < ref) break; }
  return n;
}
// Semanas perfeitas seguidas a partir das segundas creditadas ('AAAA-MM-DD'), contando da semana atual ou da passada
function semanasSeguidas(segundas, segAtual) {
  const s = new Set(segundas), sem = 7 * 864e5;
  let ref = Date.parse(`${segAtual}T00:00:00Z`), n = 0;
  if (!s.has(segAtual)) ref -= sem;
  while (s.has(new Date(ref).toISOString().slice(0, 10))) { n++; ref -= sem; }
  return n;
}

// Credita XP uma vez por chave no treino mais recente do aluno (ranking, nível e clubes já somam).
async function creditar(c, alunoId, chave, xp, tipo) {
  const novo = (await c.query('INSERT INTO xp_bonus (aluno_id, chave, tipo, xp) VALUES ($1, $2, $3, $4) ON CONFLICT (chave) DO NOTHING RETURNING id', [alunoId, chave, tipo, xp])).rows[0];
  if (!novo) return 0;
  const r = await c.query('UPDATE xp_treinos SET xp = xp + $2 WHERE id = (SELECT id FROM xp_treinos WHERE aluno_id = $1 ORDER BY dia DESC LIMIT 1) RETURNING id', [alunoId, xp]);
  if (!r.rowCount) { await c.query('DELETE FROM xp_bonus WHERE id = $1', [novo.id]); return 0; }
  return xp;
}

const HOJE = "(now() AT TIME ZONE 'America/Sao_Paulo')::date";
// XP em dobro: se a janela de 15 min está aberta, credita de novo o que acabou de ganhar (uma vez por tipo e dia).
async function dobrar(alunoId, tipo, xp) {
  if (!xp || xp <= 0) return 0;
  const a = await db.q1(`SELECT dobro_ate > now() AS aberto, to_char(${HOJE}, 'YYYY-MM-DD') AS d FROM xp_alunos WHERE id = $1`, [alunoId]);
  if (!a?.aberto) return 0;
  return db.transacao((c) => creditar(c, alunoId, `dobro:${alunoId}:${a.d}:${tipo}`, xp, 'dobro'));
}

function montar(app, { rota, Erro, aluno }) {
  const X = () => require('./xp');

  async function duplas(id, hoje) {
    const ds = await db.q(`SELECT d.id, d.status, d.a_id, to_char(d.desde, 'YYYY-MM-DD') AS desde, o.id AS outro_id, o.nome AS outro, o.foto_id IS NOT NULL AS tem_foto
      FROM xp_duplas d JOIN xp_alunos o ON o.id = CASE WHEN d.a_id = $1 THEN d.b_id ELSE d.a_id END
      WHERE $1 IN (d.a_id, d.b_id) AND o.ativo ORDER BY d.status = 'pendente' DESC, d.id`, [id]);
    const meus = await X().diasSeq(id, true);
    return Promise.all(ds.map(async (d) => {
      if (d.status !== 'ativa') return { id: d.id, status: d.status, convidei: d.a_id === id, outro_id: d.outro_id, outro: d.outro, tem_foto: d.tem_foto };
      const dele = await X().diasSeq(d.outro_id, true);
      const desde = (xs) => xs.filter((x) => x >= d.desde);
      return { id: d.id, status: d.status, outro_id: d.outro_id, outro: d.outro, tem_foto: d.tem_foto,
        sequencia: seqDupla(desde(meus), desde(dele), hoje), eu_hoje: meus[0] === hoje, outro_hoje: dele[0] === hoje };
    }));
  }

  // Missão do clube: meta da semana somando os treinos de todos. Bateu, todo mundo ganha (uma vez por semana).
  async function missoesClube(id, seg) {
    const cs = await db.q(`SELECT c.id, c.nome, (SELECT count(*)::int FROM xp_clube_membros m JOIN xp_alunos x ON x.id = m.aluno_id WHERE m.clube_id = c.id AND x.ativo) AS membros,
        (SELECT count(*)::int FROM xp_treinos t JOIN xp_clube_membros m ON m.aluno_id = t.aluno_id WHERE m.clube_id = c.id AND t.dia >= $2::date) AS feitos
      FROM xp_clubes c JOIN xp_clube_membros me ON me.clube_id = c.id AND me.aluno_id = $1 ORDER BY c.id LIMIT 5`, [id, seg]);
    const out = [];
    for (const c of cs) {
      const meta = metaClube(c.membros);
      let ganhei = 0;
      if (c.feitos >= meta) {
        ganhei = await db.transacao(async (t) => {
          const ms = (await t.query('SELECT m.aluno_id FROM xp_clube_membros m JOIN xp_alunos x ON x.id = m.aluno_id WHERE m.clube_id = $1 AND x.ativo', [c.id])).rows;
          let meu = 0;
          for (const m of ms) { const g = await creditar(t, m.aluno_id, `clubemissao:${c.id}:${seg}:${m.aluno_id}`, XP_MISSAO_CLUBE, 'clube'); if (m.aluno_id === id) meu = g; }
          return meu;
        });
      }
      out.push({ id: c.id, nome: c.nome, membros: c.membros, meta, feitos: Math.min(c.feitos, meta), completa: c.feitos >= meta, bau_novo: ganhei, xp: XP_MISSAO_CLUBE });
    }
    return out;
  }

  // Tudo que a tela inicial precisa para a dopamina boa, numa chamada só
  app.get('/api/xp/extra', aluno, rota(async (req, res) => {
    const id = req.aluno.id;
    const b = await db.q1(`SELECT to_char(${HOJE}, 'YYYY-MM-DD') AS hoje, to_char(date_trunc('week', ${HOJE}), 'YYYY-MM-DD') AS seg,
        extract(isodow FROM ${HOJE})::int AS dow, extract(day FROM ${HOJE})::int AS dia_mes,
        a.plano_hora, to_char(a.plano_dia, 'YYYY-MM-DD') AS plano_dia, a.meta_semana, a.dobro_ate, a.dobro_ate > now() AS dobro_aberto,
        EXISTS (SELECT 1 FROM xp_metas WHERE aluno_id = a.id AND peso IS NOT NULL) AS peso,
        EXISTS (SELECT 1 FROM xp_treinos WHERE aluno_id = a.id) AS treino,
        (SELECT count(*)::int FROM xp_seguir WHERE seguidor_id = a.id) AS seguindo,
        EXISTS (SELECT 1 FROM xp_posts WHERE aluno_id = a.id) AS post,
        (SELECT count(*)::int FROM xp_treinos WHERE aluno_id = a.id AND dia >= date_trunc('week', ${HOJE})) AS semana,
        (SELECT coalesce(array_agg(extract(isodow FROM dia)::int ORDER BY dia), '{}') FROM xp_treinos WHERE aluno_id = a.id AND dia >= date_trunc('week', ${HOJE})) AS dias_semana,
        (SELECT count(*)::int FROM xp_treinos WHERE aluno_id = a.id AND dia >= date_trunc('week', ${HOJE}) - interval '7 days' AND dia < date_trunc('week', ${HOJE})) AS semana_passada,
        (SELECT coalesce(sum(xp), 0)::int FROM xp_treinos WHERE aluno_id = a.id) AS xp,
        EXISTS (SELECT 1 FROM xp_bonus WHERE chave = 'bau:' || a.id || ':' || to_char(${HOJE}, 'YYYY-MM-DD')) AS bau_hoje
      FROM xp_alunos a WHERE a.id = $1`, [id]);
    const seq = X().sequencia(await X().diasSeq(id), b.hoje);

    // Semana perfeita: bateu a meta que a própria pessoa escolheu
    let perfeita_nova = 0;
    if (b.meta_semana && b.semana >= b.meta_semana) perfeita_nova = await db.transacao((c) => creditar(c, id, `semana:${id}:${b.seg}`, XP_SEMANA, 'semana'));
    if (perfeita_nova) await require('./xp-personal').momento(null, id, 'semana', `semana:${id}:${b.seg}`, `semana perfeita: ${b.meta_semana} de ${b.meta_semana} treinos`);
    const segundas = (await db.q("SELECT split_part(chave, ':', 3) AS s FROM xp_bonus WHERE aluno_id = $1 AND tipo = 'semana'", [id])).map((x) => x.s);

    // Marcos de sequência: credita todos os alcançados, mostra o maior novo
    let marco_novo = null;
    for (const [n, xp] of marcosDe(seq)) {
      const g = await db.transacao((c) => creditar(c, id, `marco:${id}:${n}`, xp, 'marco'));
      if (g) { marco_novo = { dias: n, xp }; await require('./xp-personal').momento(null, id, 'marco', `marco:${id}:${n}`, `${n} dias seguidos de treino`); }
    }
    const selos = (await db.q("SELECT split_part(chave, ':', 3)::int AS dias FROM xp_bonus WHERE aluno_id = $1 AND tipo = 'marco' ORDER BY 1", [id])).map((x) => x.dias);

    // Onboarding: já começa com 2 de 5 (conta criada e peso informado no cadastro)
    const passos = [
      { id: 'conta', nome: 'Criar sua conta', feito: true },
      { id: 'peso', nome: 'Informar seu peso', feito: b.peso, ir: 'evolucao' },
      { id: 'treino', nome: 'Marcar o primeiro treino', feito: b.treino, ir: 'treinei' },
      { id: 'seguir', nome: 'Seguir 3 pessoas da academia', feito: b.seguindo >= 3, ir: 'ranking', progresso: Math.min(b.seguindo, 3), meta: 3 },
      { id: 'post', nome: 'Postar sua primeira foto', feito: b.post, ir: 'postar' },
    ];

    // Falta pouco: só o que está realmente perto (nada inventado)
    const nv = X().nivel(b.xp), falta = [];
    const faltaNivel = nv.proximo - nv.xp;
    if (faltaNivel <= Math.max(30, (nv.proximo - nv.inicio) * 0.2)) falta.push({ id: 'nivel', texto: `Faltam ${faltaNivel} XP pro nível ${nv.nivel + 1}`, pct: Math.round(((nv.xp - nv.inicio) / (nv.proximo - nv.inicio)) * 100), ir: 'evolucao' });
    if (b.meta_semana && b.semana < b.meta_semana && b.meta_semana - b.semana === 1) falta.push({ id: 'semana', texto: 'Falta 1 treino pra semana perfeita', pct: Math.round((b.semana / b.meta_semana) * 100), ir: 'treinei' });
    const pm = proximoMarco(seq);
    if (pm && seq > 0 && pm.falta <= 2) falta.push({ id: 'marco', texto: `${pm.falta === 1 ? 'Falta 1 dia' : `Faltam ${pm.falta} dias`} pro selo de ${pm.dias} dias`, pct: Math.round((seq / pm.dias) * 100), ir: 'treinei' });

    res.json({
      hoje: b.hoje, segunda: b.dow === 1, dia1: b.dia_mes === 1, sequencia: seq,
      onboarding: { passos, feitos: passos.filter((p) => p.feito).length, total: passos.length },
      plano: b.plano_hora ? { hora: b.plano_hora, dia: b.plano_dia, eh_hoje: b.plano_dia === b.hoje } : null,
      semana: { meta: b.meta_semana, feitos: b.semana, dias: b.dias_semana, dow: b.dow, perfeita: !!b.meta_semana && b.semana >= b.meta_semana, perfeita_nova, xp: XP_SEMANA, seguidas: semanasSeguidas(segundas, b.seg) },
      semana_passada: b.semana_passada,
      marcos: MARCOS.map(([dias, xp]) => ({ dias, xp, tem: selos.includes(dias) })), marco_novo, proximo_marco: pm,
      falta_pouco: falta,
      toques: await db.q(`SELECT m.id, m.texto, m.reacao, m.personal_id, p.nome AS personal FROM xp_momentos m JOIN xp_alunos p ON p.id = m.personal_id
        WHERE m.aluno_id = $1 AND m.reconhecido_em IS NOT NULL AND NOT m.visto ORDER BY m.reconhecido_em LIMIT 3`, [id]),
      duplas: await duplas(id, b.hoje),
      clubes: await missoesClube(id, b.seg),
      dobro: { ate: b.dobro_aberto ? b.dobro_ate : null, usado_hoje: b.bau_hoje },
    });
  }));

  // Selos de outra pessoa (perfil)
  app.get('/api/xp/selos/:id', aluno, rota(async (req, res) => {
    const r = await db.q("SELECT split_part(chave, ':', 3)::int AS dias FROM xp_bonus WHERE aluno_id = $1 AND tipo = 'marco' ORDER BY 1", [Number(req.params.id) || 0]);
    res.json(r.map((x) => x.dias));
  }));

  // "Amanhã você treina que horas?" O lembrete chega nessa hora.
  app.post('/api/xp/plano', aluno, rota(async (req, res) => {
    const hora = String(req.body.hora || '');
    if (!HORA.test(hora)) throw new Erro(400, 'Escolha um horário');
    const hojeTreinou = await db.q1(`SELECT EXISTS (SELECT 1 FROM xp_treinos WHERE aluno_id = $1 AND dia = ${HOJE}) AS t`, [req.aluno.id]);
    // Se ainda não treinou e a hora não passou, o plano pode ser para hoje
    const paraHoje = req.body.dia === 'hoje' && !hojeTreinou.t;
    const r = await db.q1(`UPDATE xp_alunos SET plano_hora = $2, plano_dia = ${HOJE} + $3::int, plano_avisado = NULL WHERE id = $1 RETURNING to_char(plano_dia, 'YYYY-MM-DD') AS dia`, [req.aluno.id, hora, paraHoje ? 0 : 1]);
    res.json({ hora, dia: r.dia });
  }));
  app.delete('/api/xp/plano', aluno, rota(async (req, res) => {
    await db.q('UPDATE xp_alunos SET plano_hora = NULL, plano_dia = NULL WHERE id = $1', [req.aluno.id]);
    res.json({ ok: true });
  }));

  app.put('/api/xp/meta-semana', aluno, rota(async (req, res) => {
    const n = Number(req.body.meta);
    if (!Number.isInteger(n) || n < 1 || n > 7) throw new Erro(400, 'Escolha de 1 a 7 dias');
    await db.q('UPDATE xp_alunos SET meta_semana = $2 WHERE id = $1', [req.aluno.id, n]);
    res.json({ meta: n });
  }));

  // ---------- Sequência em dupla ----------
  app.post('/api/xp/duplas', aluno, rota(async (req, res) => {
    const alvo = Number(req.body.alvo_id);
    if (!alvo || alvo === req.aluno.id) throw new Erro(400, 'Escolha com quem fazer dupla');
    const x = await db.q1("SELECT id FROM xp_alunos WHERE id = $1 AND academia_id = $2 AND ativo AND papel <> 'academia'", [alvo, req.aluno.academia_id]);
    if (!x) throw new Erro(404, 'Essa pessoa não está na sua academia');
    const n = await db.q1('SELECT count(*)::int AS n FROM xp_duplas WHERE $1 IN (a_id, b_id)', [req.aluno.id]);
    if (n.n >= MAX_DUPLAS) throw new Erro(400, `No máximo ${MAX_DUPLAS} duplas`);
    const d = await db.q1('INSERT INTO xp_duplas (a_id, b_id) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING id', [req.aluno.id, alvo]);
    if (!d) throw new Erro(400, 'Vocês já são dupla (ou o convite está esperando)');
    await db.q("INSERT INTO xp_notificacoes (aluno_id, autor_id, tipo, texto) VALUES ($1, $2, 'dupla', 'quer fazer sequência em dupla com você. Treinem no mesmo dia pra manter o fogo dos dois.')", [alvo, req.aluno.id]);
    await push.pendentes();
    res.json(d);
  }));
  app.post('/api/xp/duplas/:id/:acao(aceitar|recusar)', aluno, rota(async (req, res) => {
    const id = Number(req.params.id) || 0;
    if (req.params.acao === 'recusar') {
      const r = await db.q1("DELETE FROM xp_duplas WHERE id = $1 AND b_id = $2 AND status = 'pendente' RETURNING id", [id, req.aluno.id]);
      if (!r) throw new Erro(404, 'Convite não encontrado');
      return res.json({ ok: true });
    }
    const r = await db.q1(`UPDATE xp_duplas SET status = 'ativa', desde = ${HOJE} WHERE id = $1 AND b_id = $2 AND status = 'pendente' RETURNING a_id`, [id, req.aluno.id]);
    if (!r) throw new Erro(404, 'Convite não encontrado');
    await db.q("INSERT INTO xp_notificacoes (aluno_id, autor_id, tipo, texto) VALUES ($1, $2, 'dupla', 'topou a sequência em dupla. Começa hoje!')", [r.a_id, req.aluno.id]);
    await push.pendentes();
    res.json({ ok: true });
  }));
  app.delete('/api/xp/duplas/:id', aluno, rota(async (req, res) => {
    const r = await db.q1('DELETE FROM xp_duplas WHERE id = $1 AND $2 IN (a_id, b_id) RETURNING id', [Number(req.params.id) || 0, req.aluno.id]);
    if (!r) throw new Erro(404, 'Dupla não encontrada');
    res.json({ ok: true });
  }));

  // Lembrete na hora que a pessoa escolheu. Chamado a cada 15 min pelo agendador do banco (pg_cron) ou pela Vercel.
  app.all('/api/xp/cron/plano', rota(async (req, res) => {
    const chave = await db.ajuste('xp_cron_chave');
    const seg = process.env.CRON_SECRET;
    const ok = igual(req.get('x-cron-chave'), chave) || (seg ? igual(req.get('authorization'), `Bearer ${seg}`) : /vercel-cron/i.test(req.get('user-agent') || ''));
    if (!ok) throw new Erro(403, 'Só o agendador');
    const xs = await db.q(`UPDATE xp_alunos a SET plano_avisado = ${HOJE}
      WHERE a.ativo AND a.plano_dia = ${HOJE} AND a.plano_avisado IS DISTINCT FROM ${HOJE}
        AND a.plano_hora <= to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'HH24:MI')
        AND NOT EXISTS (SELECT 1 FROM xp_treinos t WHERE t.aluno_id = a.id AND t.dia = ${HOJE})
      RETURNING a.id, a.nome, a.plano_hora`);
    for (const x of xs) {
      await push.enviar([x.id], { titulo: `⏰ ${x.plano_hora}, hora do treino`, corpo: `${String(x.nome).split(' ')[0]}, você combinou com você mesmo. Bora?`, url: '/xp#feed', tag: 'plano' });
    }
    res.json({ enviados: xs.length });
  }));
}

module.exports = { montar, creditar, dobrar, marcosDe, proximoMarco, metaClube, seqDupla, semanasSeguidas, MARCOS, DOBRO_MIN, XP_SEMANA, XP_MISSAO_CLUBE };
