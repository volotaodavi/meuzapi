// Gymates: jogo do dia. Missões diárias + baú surpresa, bônus de volta e duelos 1x1.
// Base em estudos: bônus por voltar depois de faltar (Milkman et al., Nature 2021: +27% de idas à academia),
// competição entre pares (STEP UP, JAMA 2019) e recompensa variável real (o XP do baú é sorteado, nunca falso).
// Todo XP extra entra no xp_treinos do dia: ranking, nível e clubes já somam sem mudar nada.
const crypto = require('crypto');
const db = require('./db');
const push = require('./xp-push');

const XP_VOLTA = 15, XP_DUELO = 50, BAU = [10, 50];
const TIPOS = { treinos: 'Quem treina mais dias', xp: 'Quem faz mais XP', volume: 'Quem levanta mais peso' };
const DIAS = [3, 7];
const MAX_DUELOS = 5;

// ---------- Regras puras (testadas) ----------
const sortearBau = (rnd = Math.random) => BAU[0] + Math.floor(rnd() * (BAU[1] - BAU[0] + 1));
// Voltou depois de faltar: treinou hoje e o treino anterior foi há 2 dias ou mais (e já tinha treinado antes).
function voltou(dias, hoje) {
  if (dias[0] !== hoje || !dias[1]) return false;
  return (Date.parse(hoje) - Date.parse(dias[1])) / 864e5 >= 2;
}
// Lembrete de sequência em risco (puro, testado). Medo real de perder o que construiu: a sequência existe e acaba à meia-noite.
const lembrete = (nome, seq) => ({ titulo: `🔥 ${seq} dias seguidos`, corpo: `${String(nome).split(' ')[0]}, sua sequência acaba à meia-noite. Marca o treino de hoje pra não perder.`, url: '/xp#feed', tag: 'sequencia' });
// Vencedor do duelo: maior placar; empate não dá prêmio.
const vencedor = (a, b) => (a.placar === b.placar ? null : a.placar > b.placar ? a.id : b.id);

function montar(app, { rota, Erro, aluno, HOJE }) {
  // Credita XP uma vez por chave, no treino mais recente do aluno.
  async function creditar(c, alunoId, chave, xp, tipo) {
    const novo = (await c.query('INSERT INTO xp_bonus (aluno_id, chave, tipo, xp) VALUES ($1, $2, $3, $4) ON CONFLICT (chave) DO NOTHING RETURNING id', [alunoId, chave, tipo, xp])).rows[0];
    if (!novo) return 0;
    const r = await c.query('UPDATE xp_treinos SET xp = xp + $2 WHERE id = (SELECT id FROM xp_treinos WHERE aluno_id = $1 ORDER BY dia DESC LIMIT 1) RETURNING id', [alunoId, xp]);
    if (!r.rowCount) { await c.query('DELETE FROM xp_bonus WHERE id = $1', [novo.id]); return 0; }
    return xp;
  }

  async function missoes(id) {
    const r = await db.q1(`SELECT
      EXISTS (SELECT 1 FROM xp_treinos WHERE aluno_id = $1 AND dia = ${HOJE}) AS treino,
      EXISTS (SELECT 1 FROM xp_posts WHERE aluno_id = $1 AND (criado_em AT TIME ZONE 'America/Sao_Paulo')::date = ${HOJE}) AS post,
      ((SELECT count(*) FROM xp_curtidas k JOIN xp_posts p ON p.id = k.post_id WHERE k.aluno_id = $1 AND p.aluno_id <> $1 AND (k.criado_em AT TIME ZONE 'America/Sao_Paulo')::date = ${HOJE})
       + (SELECT count(*) FROM xp_comentarios k JOIN xp_posts p ON p.id = k.post_id WHERE k.aluno_id = $1 AND p.aluno_id <> $1 AND (k.criado_em AT TIME ZONE 'America/Sao_Paulo')::date = ${HOJE}))::int AS galera,
      to_char(${HOJE}, 'YYYY-MM-DD') AS hoje`, [id]);
    return { hoje: r.hoje, lista: [
      { id: 'treino', nome: 'Marcar o treino de hoje', feita: r.treino },
      { id: 'post', nome: 'Postar a foto do treino', feita: r.post },
      { id: 'galera', nome: 'Curtir ou comentar 3 posts da galera', feita: r.galera >= 3, progresso: Math.min(r.galera, 3), meta: 3 },
    ] };
  }

  // Placar ao vivo e encerramento dos duelos vencidos (prêmio uma vez só, pela chave)
  async function duelos(id) {
    const ds = await db.q(`SELECT d.id, d.tipo, d.dias, d.status, d.desafiante_id, d.desafiado_id, d.vencedor_id,
        to_char(d.inicio, 'YYYY-MM-DD') AS inicio, to_char(d.fim, 'YYYY-MM-DD') AS fim, (d.fim - ${HOJE})::int AS faltam,
        a.nome AS desafiante, b.nome AS desafiado
      FROM xp_duelos d JOIN xp_alunos a ON a.id = d.desafiante_id JOIN xp_alunos b ON b.id = d.desafiado_id
      WHERE (d.desafiante_id = $1 OR d.desafiado_id = $1) AND (d.status IN ('pendente','ativo') OR d.criado_em > now() - interval '3 days')
      ORDER BY d.status = 'pendente' DESC, d.id DESC LIMIT 20`, [id]);
    for (const d of ds) {
      if (d.status === 'pendente' || d.status === 'recusado') continue;
      const placar = async (aid) => {
        const sql = { treinos: 'SELECT count(*)::int AS v FROM xp_treinos WHERE aluno_id = $1 AND dia BETWEEN $2 AND $3',
          xp: 'SELECT coalesce(sum(xp), 0)::int AS v FROM xp_treinos WHERE aluno_id = $1 AND dia BETWEEN $2 AND $3',
          volume: 'SELECT coalesce(round(sum(se.kg * se.reps)), 0)::int AS v FROM xp_series se JOIN xp_sessoes s ON s.id = se.sessao_id WHERE s.aluno_id = $1 AND s.dia BETWEEN $2 AND $3' }[d.tipo];
        return (await db.q1(sql, [aid, d.inicio, d.fim])).v;
      };
      d.placar = [await placar(d.desafiante_id), await placar(d.desafiado_id)];
      if (d.status === 'ativo' && d.faltam < 0) {
        const v = vencedor({ id: d.desafiante_id, placar: d.placar[0] }, { id: d.desafiado_id, placar: d.placar[1] });
        const frase = (eu) => (v ? (v === eu ? 'perdeu o duelo pra você. +50 XP!' : 'venceu o duelo. Bora revanche?') : 'empatou o duelo com você. Bora revanche?');
        const fechou = await db.transacao(async (c) => {
          const ok = (await c.query("UPDATE xp_duelos SET status = 'fim', vencedor_id = $2 WHERE id = $1 AND status = 'ativo' RETURNING id", [d.id, v])).rowCount;
          if (ok && v) await creditar(c, v, `duelo:${d.id}`, XP_DUELO, 'duelo');
          if (ok) await c.query(`INSERT INTO xp_notificacoes (aluno_id, autor_id, tipo, texto) VALUES ($1, $2, 'duelo', $3), ($2, $1, 'duelo', $4)`,
            [d.desafiante_id, d.desafiado_id, frase(d.desafiante_id), frase(d.desafiado_id)]);
          return ok;
        });
        if (fechou) { d.status = 'fim'; d.vencedor_id = v; await push.pendentes(); }
      }
    }
    return ds.map((d) => ({ ...d, titulo: TIPOS[d.tipo], eu_desafiante: d.desafiante_id === id }));
  }

  // Lembrete diário (cron da Vercel, 19h): sequência real em risco. Uma vez por dia, só para quem treinou ontem e não hoje.
  app.get('/api/xp/cron/lembretes', rota(async (req, res) => {
    const seg = process.env.CRON_SECRET;
    if (seg ? req.get('authorization') !== `Bearer ${seg}` : !/vercel-cron/i.test(req.get('user-agent') || '')) throw new Erro(403, 'Só o agendador');
    const hoje = (await db.q1(`SELECT to_char(${HOJE}, 'YYYY-MM-DD') AS d`)).d;
    const vez = await db.q1("INSERT INTO ajustes (chave, valor) VALUES ($1, 'ok') ON CONFLICT (chave) DO NOTHING RETURNING chave", [`xp_lembrete:${hoje}`]);
    if (!vez) return res.json({ ja: true });
    const xs = await db.q(`SELECT a.id, a.nome FROM xp_alunos a WHERE a.ativo AND EXISTS (SELECT 1 FROM xp_push p WHERE p.aluno_id = a.id)
      AND EXISTS (SELECT 1 FROM xp_treinos t WHERE t.aluno_id = a.id AND t.dia = ${HOJE} - 1)
      AND NOT EXISTS (SELECT 1 FROM xp_treinos t WHERE t.aluno_id = a.id AND t.dia = ${HOJE})`);
    let n = 0;
    for (const x of xs) {
      const dias = (await db.q("SELECT to_char(dia, 'YYYY-MM-DD') AS d FROM xp_treinos WHERE aluno_id = $1 ORDER BY dia DESC LIMIT 400", [x.id])).map((r) => r.d);
      const seq = require('./xp').sequencia(dias, hoje);
      if (seq < 2) continue;
      await push.enviar([x.id], lembrete(x.nome, seq));
      n++;
    }
    res.json({ enviados: n });
  }));

  app.get('/api/xp/jogo', aluno, rota(async (req, res) => {
    push.pendentes();
    const id = req.aluno.id;
    const m = await missoes(id);
    // Bônus de volta: credita na primeira abertura depois de treinar
    const dias = (await db.q("SELECT to_char(dia, 'YYYY-MM-DD') AS d FROM xp_treinos WHERE aluno_id = $1 ORDER BY dia DESC LIMIT 2", [id])).map((x) => x.d);
    let volta = 0;
    if (voltou(dias, m.hoje)) volta = await db.transacao((c) => creditar(c, id, `volta:${id}:${m.hoje}`, XP_VOLTA, 'volta'));
    const bau = await db.q1('SELECT xp FROM xp_bonus WHERE chave = $1', [`bau:${id}:${m.hoje}`]);
    res.json({ missoes: m.lista, bau: { pronto: m.lista.every((x) => x.feita), aberto: !!bau, xp: bau?.xp || null }, volta, xp_volta: XP_VOLTA, duelos: await duelos(id), tipos: TIPOS, dias: DIAS });
  }));

  app.post('/api/xp/jogo/bau', aluno, rota(async (req, res) => {
    const m = await missoes(req.aluno.id);
    if (!m.lista.every((x) => x.feita)) throw new Erro(400, 'Complete as 3 missões para abrir o baú');
    const xp = await db.transacao((c) => creditar(c, req.aluno.id, `bau:${req.aluno.id}:${m.hoje}`, sortearBau(() => crypto.randomInt(1e6) / 1e6), 'bau'));
    if (!xp) throw new Erro(400, 'O baú de hoje já foi aberto');
    res.json({ xp });
  }));

  app.post('/api/xp/duelos', aluno, rota(async (req, res) => {
    const alvo = Number(req.body.alvo_id), tipo = TIPOS[req.body.tipo] ? req.body.tipo : 'treinos', dias = DIAS.includes(Number(req.body.dias)) ? Number(req.body.dias) : 7;
    if (!alvo || alvo === req.aluno.id) throw new Erro(400, 'Escolha quem desafiar');
    const x = await db.q1("SELECT id FROM xp_alunos WHERE id = $1 AND academia_id = $2 AND ativo AND papel <> 'academia'", [alvo, req.aluno.academia_id]);
    if (!x) throw new Erro(404, 'Essa pessoa não está na sua academia');
    const n = await db.q1(`SELECT count(*)::int AS n, count(*) FILTER (WHERE $2 IN (desafiante_id, desafiado_id))::int AS par FROM xp_duelos
      WHERE status IN ('pendente','ativo') AND $1 IN (desafiante_id, desafiado_id)`, [req.aluno.id, alvo]);
    if (n.par) throw new Erro(400, 'Vocês já têm um duelo rolando');
    if (n.n >= MAX_DUELOS) throw new Erro(400, `No máximo ${MAX_DUELOS} duelos ao mesmo tempo`);
    const d = await db.q1('INSERT INTO xp_duelos (academia_id, desafiante_id, desafiado_id, tipo, dias) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      [req.aluno.academia_id, req.aluno.id, alvo, tipo, dias]);
    await db.q("INSERT INTO xp_notificacoes (aluno_id, autor_id, tipo, texto) VALUES ($1, $2, 'duelo', $3)", [alvo, req.aluno.id, `te desafiou: ${TIPOS[tipo].toLowerCase()} em ${dias} dias`]);
    await push.pendentes();
    res.json(d);
  }));

  app.post('/api/xp/duelos/:id/:acao(aceitar|recusar)', aluno, rota(async (req, res) => {
    const aceitar = req.params.acao === 'aceitar';
    const d = await db.q1(`UPDATE xp_duelos SET status = $3::text, inicio = CASE WHEN $3::text = 'ativo' THEN ${HOJE} END, fim = CASE WHEN $3::text = 'ativo' THEN ${HOJE} + dias - 1 END
      WHERE id = $1 AND desafiado_id = $2 AND status = 'pendente' RETURNING desafiante_id`, [Number(req.params.id) || 0, req.aluno.id, aceitar ? 'ativo' : 'recusado']);
    if (!d) throw new Erro(404, 'Duelo não encontrado');
    if (aceitar) {
      await db.q("INSERT INTO xp_notificacoes (aluno_id, autor_id, tipo, texto) VALUES ($1, $2, 'duelo', 'aceitou seu desafio. Começou hoje!')", [d.desafiante_id, req.aluno.id]);
      await push.pendentes();
    }
    res.json({ ok: true });
  }));
}

module.exports = { montar, sortearBau, voltou, vencedor, lembrete };
