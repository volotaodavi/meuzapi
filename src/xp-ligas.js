// Gymates: ligas. Três tipos, um só placar (o XP que o aluno já ganha treinando).
// - Oficial Gymates: temporadas abertas e fechadas só pelo admin geral da MeuZapi. Divisões Ferro→Diamante mudam no fechamento.
// - Da academia: só alunos dela; a academia escolhe datas e diz no painel se tem prêmio ou não. Ela mesma entra em contato com o campeão.
// - De amigos: qualquer aluno cria, entra por código. "O que vale" é só um combinado escrito: o app nunca mexe com dinheiro.
const crypto = require('crypto');
const db = require('./db');
const push = require('./xp-push');
const { moverLiga, LIGAS } = require('./xp-jogo');
const { creditar } = require('./xp-dopamina');

const HOJE = "(now() AT TIME ZONE 'America/Sao_Paulo')::date";
const XP_SUBIU = 50;
const DURACOES = { semana: 7, mes: 30, aberta: null };
const MAX_CRIADAS = 5;
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem 0/O/1/I para não confundir

// ---------- Regras puras (testadas) ----------
const gerarCodigo = (rnd = (n) => crypto.randomInt(n)) => Array.from({ length: 6 }, () => LETRAS[rnd(LETRAS.length)]).join('');
// Pódio: até 3 com XP > 0, em ordem (empate desempata por quem entrou antes: menor id)
const podio = (lista) => [...lista].filter((x) => x.xp > 0).sort((a, b) => b.xp - a.xp || a.id - b.id).slice(0, 3);
// Prêmios da academia: exatamente 3 textos (vazio = sem prêmio naquela posição)
function premiosOk(temPremio, premios) {
  if (typeof temPremio !== 'boolean') return 'Diga se vai ter prêmio ou não';
  if (!temPremio) return null;
  const p = Array.isArray(premios) ? premios.map((x) => String(x || '').trim().slice(0, 120)) : [];
  if (!p[0]) return 'Escreva o prêmio do 1º lugar';
  return null;
}
const fraseVitoria = (liga, pos, premio) => (liga.tipo === 'academia'
  ? (premio ? `Parabéns! Você ganhou a competição ${liga.nome} (${pos}º lugar). Em breve a academia entrará em contato para tratar do seu prêmio.`
    : `Você terminou em ${pos}º na ${liga.nome}. Essa competição não tinha prêmio, mas o pódio é seu.`)
  : `Você terminou em ${pos}º na liga ${liga.nome}.${liga.combinado ? ` Combinado: ${liga.combinado}` : ''}`);

function montar(app, { rota, Erro, aluno, logado, soConversas, soAdmin, minhaAcademia, limpar }) {
  // ---------- Liga oficial: temporada ----------
  async function temporada() {
    let t = await db.q1("SELECT id, numero, to_char(inicio, 'YYYY-MM-DD') AS inicio, to_char(fim, 'YYYY-MM-DD') AS fim FROM xp_temporadas WHERE encerrada_em IS NULL ORDER BY numero DESC LIMIT 1");
    if (t) return t;
    // Primeira temporada começa na segunda desta semana (quem já treinou não perde o XP da semana)
    await db.q(`INSERT INTO xp_temporadas (numero, inicio) SELECT coalesce(max(numero), 0) + 1, CASE WHEN count(*) = 0 THEN date_trunc('week', ${HOJE})::date ELSE ${HOJE} END
      FROM xp_temporadas HAVING NOT EXISTS (SELECT 1 FROM xp_temporadas WHERE encerrada_em IS NULL) ON CONFLICT (numero) DO NOTHING`);
    t = await db.q1("SELECT id, numero, to_char(inicio, 'YYYY-MM-DD') AS inicio, to_char(fim, 'YYYY-MM-DD') AS fim FROM xp_temporadas WHERE encerrada_em IS NULL ORDER BY numero DESC LIMIT 1");
    return t;
  }

  // Minha divisão, quem está nela e o XP da temporada. Faixa de subida no topo.
  app.get('/api/xp/liga', aluno, rota(async (req, res) => {
    const t = await temporada();
    const minha = (await db.q1('SELECT divisao FROM xp_liga WHERE aluno_id = $1', [req.aluno.id]))?.divisao || 0;
    const xs = await db.q(`SELECT a.id, a.nome, a.foto_id IS NOT NULL AS tem_foto, a.verificado,
        coalesce((SELECT sum(t.xp) FROM xp_treinos t WHERE t.aluno_id = a.id AND t.dia >= $4::date), 0)::int AS xp
      FROM xp_alunos a LEFT JOIN xp_liga l ON l.aluno_id = a.id
      WHERE a.academia_id = $1 AND a.ativo AND a.papel <> 'academia' AND coalesce(l.divisao, 0) = $2
        AND (a.id = $3 OR EXISTS (SELECT 1 FROM xp_treinos t WHERE t.aluno_id = a.id))
      ORDER BY xp DESC, a.id LIMIT 60`, [req.aluno.academia_id, minha, req.aluno.id, t.inicio]);
    const fim = t.fim ? await db.q1(`SELECT extract(epoch FROM ($1::date + 1) - (now() AT TIME ZONE 'America/Sao_Paulo'))::int AS s`, [t.fim]) : null;
    res.json({ divisao: minha, nome: LIGAS[minha], ligas: LIGAS, sobe: minha < LIGAS.length - 1 ? Math.max(1, Math.floor(xs.length / 3)) : 0, premio: XP_SUBIU,
      temporada: t, fim_seg: fim && fim.s > 0 ? fim.s : null, lista: xs });
  }));

  // ---------- Admin geral: encerrar e zerar ----------
  app.get('/api/admin/gymates/temporada', logado, soAdmin, rota(async (_req, res) => {
    const t = await temporada();
    const top = await db.q(`SELECT a.id, a.nome, ac.nome AS academia, coalesce(l.divisao, 0) AS divisao, sum(t.xp)::int AS xp
      FROM xp_treinos t JOIN xp_alunos a ON a.id = t.aluno_id JOIN academias ac ON ac.id = a.academia_id LEFT JOIN xp_liga l ON l.aluno_id = a.id
      WHERE t.dia >= $1::date AND a.ativo GROUP BY a.id, ac.nome, l.divisao ORDER BY xp DESC, a.id LIMIT 10`, [t.inicio]);
    const n = await db.q1('SELECT count(DISTINCT aluno_id)::int AS n FROM xp_treinos WHERE dia >= $1::date', [t.inicio]);
    const div = await db.q("SELECT coalesce(l.divisao, 0) AS divisao, count(*)::int AS n FROM xp_alunos a LEFT JOIN xp_liga l ON l.aluno_id = a.id WHERE a.ativo AND a.papel <> 'academia' GROUP BY 1 ORDER BY 1");
    const dias = (await db.q1(`SELECT (${HOJE} - $1::date + 1)::int AS d`, [t.inicio])).d;
    const passadas = await db.q("SELECT numero, to_char(inicio, 'YYYY-MM-DD') AS inicio, to_char(fim, 'YYYY-MM-DD') AS fim, encerrada_em FROM xp_temporadas WHERE encerrada_em IS NOT NULL ORDER BY numero DESC LIMIT 5");
    res.json({ temporada: { ...t, dias }, participantes: n.n, divisoes: LIGAS.map((nome, i) => ({ nome, n: div.find((d) => d.divisao === i)?.n || 0 })), top, passadas });
  }));

  // Data prevista de fim (só aviso para os alunos; quem fecha continua sendo o admin)
  app.put('/api/admin/gymates/temporada', logado, soAdmin, rota(async (req, res) => {
    const fim = req.body.fim ? String(req.body.fim) : null;
    if (fim && !/^\d{4}-\d{2}-\d{2}$/.test(fim)) throw new Erro(400, 'Data inválida');
    const t = await temporada();
    await db.q('UPDATE xp_temporadas SET fim = $2 WHERE id = $1', [t.id, fim]);
    res.json({ ok: true });
  }));

  app.post('/api/admin/gymates/temporada/encerrar', logado, soAdmin, rota(async (req, res) => {
    if (req.body.confirmar !== 'ENCERRAR') throw new Erro(400, 'Digite ENCERRAR para confirmar');
    const t = await temporada();
    const r = await db.transacao(async (c) => {
      const ok = (await c.query(`UPDATE xp_temporadas SET encerrada_em = now(), fim = ${HOJE} WHERE id = $1 AND encerrada_em IS NULL RETURNING id`, [t.id])).rowCount;
      if (!ok) return null;
      // Só entra quem treinou alguma vez. XP da temporada inteira, até hoje.
      const xs = (await c.query(`SELECT a.id, a.academia_id, coalesce(l.divisao, 0) AS divisao,
          coalesce((SELECT sum(t.xp) FROM xp_treinos t WHERE t.aluno_id = a.id AND t.dia >= $1::date), 0)::int AS xp
        FROM xp_alunos a LEFT JOIN xp_liga l ON l.aluno_id = a.id
        WHERE a.ativo AND a.papel <> 'academia' AND EXISTS (SELECT 1 FROM xp_treinos t WHERE t.aluno_id = a.id)`, [t.inicio])).rows;
      const grupos = {};
      for (const x of xs) (grupos[`${x.academia_id}:${x.divisao}`] ||= []).push(x);
      const mov = Object.values(grupos).flatMap((g) => moverLiga(g, g[0].divisao)).filter((m) => m.de !== m.para);
      for (const m of mov) {
        await c.query('INSERT INTO xp_liga (aluno_id, divisao) VALUES ($1, $2) ON CONFLICT (aluno_id) DO UPDATE SET divisao = $2', [m.id, m.para]);
        const subiu = m.para > m.de;
        if (subiu) await creditar(c, m.id, `liga:t${t.numero}:${m.id}`, XP_SUBIU, 'liga');
        await c.query("INSERT INTO xp_notificacoes (aluno_id, autor_id, tipo, texto) VALUES ($1, $1, 'liga', $2)",
          [m.id, subiu ? `Temporada ${t.numero} encerrada: você subiu pra Liga ${LIGAS[m.para]}! +${XP_SUBIU} XP` : `Temporada ${t.numero} encerrada sem treino: você voltou pra Liga ${LIGAS[m.para]}. A nova temporada já começou.`]);
      }
      const nova = (await c.query(`INSERT INTO xp_temporadas (numero, inicio) VALUES ($1, ${HOJE} + 1) RETURNING numero`, [t.numero + 1])).rows[0];
      return { movidos: mov.length, subiram: mov.filter((m) => m.para > m.de).length, desceram: mov.filter((m) => m.para < m.de).length, nova: nova.numero };
    });
    if (!r) throw new Erro(409, 'Essa temporada já foi encerrada');
    await push.pendentes();
    res.json(r);
  }));

  // ---------- Ligas da academia e de amigos ----------
  const CAMPOS = `l.id, l.tipo, l.academia_id, l.criador_id, l.nome, l.codigo, to_char(l.inicio, 'YYYY-MM-DD') AS inicio, to_char(l.fim, 'YYYY-MM-DD') AS fim,
    l.combinado, l.tem_premio, l.premios, l.encerrada_em, (l.fim - ${HOJE})::int AS faltam`;

  // Placar: XP de cada participante entre início e fim (ou hoje)
  async function placar(l, c = null) {
    const q = c ? (s, p) => c.query(s, p).then((r) => r.rows) : db.q;
    const quem = l.tipo === 'academia'
      ? "SELECT a.id FROM xp_alunos a WHERE a.academia_id = $1 AND a.ativo AND a.papel = 'aluno' AND $4::int > 0"
      : 'SELECT m.aluno_id AS id FROM xp_liga_membros m JOIN xp_alunos a ON a.id = m.aluno_id WHERE m.liga_id = $4 AND a.ativo AND $1::int > 0';
    return q(`SELECT a.id, a.nome, a.foto_id IS NOT NULL AS tem_foto, a.verificado,
        coalesce((SELECT sum(t.xp) FROM xp_treinos t WHERE t.aluno_id = a.id AND t.dia >= $2::date AND t.dia <= coalesce($3::date, ${HOJE})), 0)::int AS xp
      FROM xp_alunos a WHERE a.id IN (${quem}) ORDER BY xp DESC, a.id LIMIT 200`, [l.academia_id, l.inicio, l.fim, l.id]);
  }

  // Fecha uma liga: pódio vira vencedores, cada um recebe o aviso. Uma vez só (trava na linha).
  async function fechar(ligaId) {
    const ok = await db.transacao(async (c) => {
      const l = (await c.query(`SELECT ${CAMPOS} FROM xp_ligas l WHERE l.id = $1 AND l.encerrada_em IS NULL FOR UPDATE`, [ligaId])).rows[0];
      if (!l) return false;
      if (!l.fim || l.faltam >= 0) l.fim = (await c.query(`SELECT to_char(least(coalesce($1::date, ${HOJE}), ${HOJE}), 'YYYY-MM-DD') AS d`, [l.fim])).rows[0].d;
      const top = podio(await placar(l, c));
      for (const [i, x] of top.entries()) {
        const premio = l.tipo === 'academia' && l.tem_premio ? (l.premios[i] || null) : null;
        await c.query('INSERT INTO xp_liga_vencedores (liga_id, posicao, aluno_id, xp, premio) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING', [l.id, i + 1, x.id, x.xp, premio]);
        await c.query("INSERT INTO xp_notificacoes (aluno_id, autor_id, tipo, texto) VALUES ($1, $1, 'liga', $2)", [x.id, fraseVitoria(l, i + 1, premio)]);
      }
      await c.query('UPDATE xp_ligas SET encerrada_em = now(), fim = $2 WHERE id = $1', [l.id, l.fim]);
      return true;
    });
    if (ok) await push.pendentes();
    return ok;
  }
  // Fecha as que já passaram do fim (preguiçoso: no primeiro acesso depois do último dia)
  async function fecharVencidas(onde, p) {
    const xs = await db.q(`SELECT l.id FROM xp_ligas l WHERE l.encerrada_em IS NULL AND l.fim < ${HOJE} AND ${onde}`, p);
    for (const x of xs) await fechar(x.id);
  }

  const vencedores = (ligaId) => db.q(`SELECT v.posicao, v.aluno_id, v.xp, v.premio, v.entregue_em IS NOT NULL AS entregue, a.nome, a.foto_id IS NOT NULL AS tem_foto
    FROM xp_liga_vencedores v JOIN xp_alunos a ON a.id = v.aluno_id WHERE v.liga_id = $1 ORDER BY v.posicao`, [ligaId]);
  const resumoLiga = async (l, eu) => {
    const lista = l.encerrada_em ? [] : await placar(l);
    const pos = lista.findIndex((x) => x.id === eu);
    return { ...l, codigo: l.tipo === 'amigos' ? l.codigo : undefined, participantes: lista.length, minha_pos: pos >= 0 ? pos + 1 : null, meu_xp: pos >= 0 ? lista[pos].xp : 0, top: lista.slice(0, 3),
      vencedores: l.encerrada_em ? await vencedores(l.id) : [], sou_criador: l.criador_id === eu };
  };

  app.get('/api/xp/ligas', aluno, rota(async (req, res) => {
    const eu = req.aluno.id, ac = req.aluno.academia_id;
    await fecharVencidas(`((l.tipo = 'academia' AND l.academia_id = $1) OR l.id IN (SELECT liga_id FROM xp_liga_membros WHERE aluno_id = $2))`, [ac, eu]);
    const t = await temporada();
    const div = (await db.q1('SELECT divisao FROM xp_liga WHERE aluno_id = $1', [eu]))?.divisao || 0;
    const da = await db.q1(`SELECT ${CAMPOS} FROM xp_ligas l WHERE l.tipo = 'academia' AND l.academia_id = $1 AND l.encerrada_em IS NULL`, [ac]);
    const ultima = await db.q1(`SELECT ${CAMPOS} FROM xp_ligas l WHERE l.tipo = 'academia' AND l.academia_id = $1 AND l.encerrada_em IS NOT NULL ORDER BY l.encerrada_em DESC LIMIT 1`, [ac]);
    const amigos = await db.q(`SELECT ${CAMPOS} FROM xp_ligas l JOIN xp_liga_membros m ON m.liga_id = l.id AND m.aluno_id = $1
      WHERE l.tipo = 'amigos' AND (l.encerrada_em IS NULL OR l.encerrada_em > now() - interval '14 days') ORDER BY l.encerrada_em IS NULL DESC, l.id DESC LIMIT 10`, [eu]);
    const vitorias = await db.q(`SELECT v.liga_id, v.posicao, v.xp, v.premio, l.nome, l.tipo, l.combinado, l.tem_premio, ac.nome AS academia
      FROM xp_liga_vencedores v JOIN xp_ligas l ON l.id = v.liga_id JOIN academias ac ON ac.id = l.academia_id WHERE v.aluno_id = $1 AND NOT v.visto ORDER BY v.liga_id`, [eu]);
    res.json({
      oficial: { temporada: t.numero, inicio: t.inicio, fim: t.fim, divisao: div, nome: LIGAS[div] },
      academia: da ? await resumoLiga(da, eu) : null,
      campeao_academia: ultima ? { liga: ultima.nome, vencedores: await vencedores(ultima.id), fim: ultima.fim } : null,
      amigos: await Promise.all(amigos.map((l) => resumoLiga(l, eu))),
      vitorias,
    });
  }));

  // Detalhe com placar completo
  app.get('/api/xp/ligas/:id(\\d+)', aluno, rota(async (req, res) => {
    const buscar = () => db.q1(`SELECT ${CAMPOS} FROM xp_ligas l WHERE l.id = $1 AND ((l.tipo = 'academia' AND l.academia_id = $2)
      OR EXISTS (SELECT 1 FROM xp_liga_membros m WHERE m.liga_id = l.id AND m.aluno_id = $3))`, [Number(req.params.id), req.aluno.academia_id, req.aluno.id]);
    let l = await buscar();
    if (!l) throw new Erro(404, 'Liga não encontrada');
    if (!l.encerrada_em && l.fim && l.faltam < 0) { await fechar(l.id); l = await buscar(); }
    res.json({ ...(await resumoLiga(l, req.aluno.id)), lista: l.encerrada_em ? [] : (await placar(l)).slice(0, 100) });
  }));

  app.post('/api/xp/ligas', aluno, rota(async (req, res) => {
    const nome = limpar(req.body.nome, 40), combinado = limpar(req.body.combinado, 140) || null;
    if (!nome || nome.length < 3) throw new Erro(400, 'Dê um nome pra liga');
    if (!(req.body.duracao in DURACOES)) throw new Erro(400, 'Escolha a duração');
    if (/r\$|\bpix\b|reais|dinheiro/i.test(combinado || '')) throw new Erro(400, 'O combinado não pode envolver dinheiro. Vale pizza, açaí, pagar o pré-treino...');
    const n = await db.q1("SELECT count(*)::int AS n FROM xp_ligas WHERE criador_id = $1 AND tipo = 'amigos' AND encerrada_em IS NULL", [req.aluno.id]);
    if (n.n >= MAX_CRIADAS) throw new Erro(400, `No máximo ${MAX_CRIADAS} ligas abertas criadas por você`);
    const dias = DURACOES[req.body.duracao];
    const l = await db.transacao(async (c) => {
      for (let i = 0; i < 5; i++) {
        const r = (await c.query(`INSERT INTO xp_ligas (tipo, academia_id, criador_id, nome, codigo, inicio, fim, combinado)
          VALUES ('amigos', $1, $2, $3, $4, ${HOJE}, CASE WHEN $5::int IS NULL THEN NULL ELSE ${HOJE} + $5::int - 1 END, $6) ON CONFLICT (codigo) DO NOTHING RETURNING id, codigo`,
        [req.aluno.academia_id, req.aluno.id, nome, gerarCodigo(), dias, combinado])).rows[0];
        if (r) { await c.query('INSERT INTO xp_liga_membros (liga_id, aluno_id) VALUES ($1, $2)', [r.id, req.aluno.id]); return r; }
      }
      throw new Erro(500, 'Tente de novo');
    });
    res.json(l);
  }));

  app.post('/api/xp/ligas/entrar', aluno, rota(async (req, res) => {
    const codigo = String(req.body.codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const l = await db.q1("SELECT id, nome FROM xp_ligas WHERE codigo = $1 AND tipo = 'amigos' AND encerrada_em IS NULL", [codigo]);
    if (!l) throw new Erro(404, 'Código não encontrado ou liga já encerrada');
    const n = await db.q1('SELECT count(*)::int AS n FROM xp_liga_membros WHERE liga_id = $1', [l.id]);
    if (n.n >= 50) throw new Erro(400, 'Essa liga já está cheia (50 pessoas)');
    await db.q('INSERT INTO xp_liga_membros (liga_id, aluno_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [l.id, req.aluno.id]);
    res.json(l);
  }));

  app.post('/api/xp/ligas/:id(\\d+)/sair', aluno, rota(async (req, res) => {
    const r = await db.q1(`DELETE FROM xp_liga_membros m USING xp_ligas l WHERE m.liga_id = l.id AND l.id = $1 AND m.aluno_id = $2 AND l.criador_id IS DISTINCT FROM $2 AND l.encerrada_em IS NULL RETURNING m.liga_id`,
      [Number(req.params.id), req.aluno.id]);
    if (!r) throw new Erro(400, 'Quem criou a liga encerra, não sai');
    res.json({ ok: true });
  }));

  app.post('/api/xp/ligas/:id(\\d+)/encerrar', aluno, rota(async (req, res) => {
    const l = await db.q1("SELECT id FROM xp_ligas WHERE id = $1 AND criador_id = $2 AND tipo = 'amigos' AND encerrada_em IS NULL", [Number(req.params.id), req.aluno.id]);
    if (!l) throw new Erro(404, 'Liga não encontrada');
    await fechar(l.id);
    res.json({ ok: true, vencedores: await vencedores(l.id) });
  }));

  app.post('/api/xp/ligas/vitorias/visto', aluno, rota(async (req, res) => {
    await db.q('UPDATE xp_liga_vencedores SET visto = TRUE WHERE aluno_id = $1 AND liga_id = $2', [req.aluno.id, Number(req.body.liga_id) || 0]);
    res.json({ ok: true });
  }));

  // ---------- Painel da academia ----------
  function validarLiga(b) {
    const nome = limpar(b.nome, 60);
    if (!nome || nome.length < 3) throw new Erro(400, 'Dê um nome pra competição');
    const erro = premiosOk(b.tem_premio, b.premios);
    if (erro) throw new Erro(400, erro);
    const premios = b.tem_premio ? [0, 1, 2].map((i) => String(b.premios[i] || '').trim().slice(0, 120)) : [];
    return { nome, premios };
  }
  app.get('/api/academias/:id/xp/ligas', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    await fecharVencidas("l.tipo = 'academia' AND l.academia_id = $1", [a.id]);
    const ativa = await db.q1(`SELECT ${CAMPOS} FROM xp_ligas l WHERE l.tipo = 'academia' AND l.academia_id = $1 AND l.encerrada_em IS NULL`, [a.id]);
    const fechadas = await db.q(`SELECT ${CAMPOS} FROM xp_ligas l WHERE l.tipo = 'academia' AND l.academia_id = $1 AND l.encerrada_em IS NOT NULL ORDER BY l.encerrada_em DESC LIMIT 10`, [a.id]);
    const comContato = (ligaId) => db.q(`SELECT v.posicao, v.aluno_id, v.xp, v.premio, v.entregue_em, a.nome, a.telefone, a.email
      FROM xp_liga_vencedores v JOIN xp_alunos a ON a.id = v.aluno_id WHERE v.liga_id = $1 ORDER BY v.posicao`, [ligaId]);
    res.json({
      ativa: ativa ? { ...ativa, top: (await placar(ativa)).slice(0, 10) } : null,
      encerradas: await Promise.all(fechadas.map(async (l) => ({ ...l, vencedores: await comContato(l.id) }))),
    });
  }));
  app.post('/api/academias/:id/xp/ligas', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    const { nome, premios } = validarLiga(req.body);
    const inicio = String(req.body.inicio || ''), fim = String(req.body.fim || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(inicio) || !/^\d{4}-\d{2}-\d{2}$/.test(fim)) throw new Erro(400, 'Escolha as datas de início e fim');
    const ok = await db.q1(`SELECT $1::date <= $2::date AND $2::date >= ${HOJE} AND $2::date - $1::date <= 180 AS ok`, [inicio, fim]);
    if (!ok.ok) throw new Erro(400, 'O fim precisa ser depois do início, ainda não ter passado, e durar até 6 meses');
    const l = await db.q1(`INSERT INTO xp_ligas (tipo, academia_id, nome, inicio, fim, tem_premio, premios) VALUES ('academia', $1, $2, $3, $4, $5, $6)
      ON CONFLICT DO NOTHING RETURNING id`, [a.id, nome, inicio, fim, req.body.tem_premio, JSON.stringify(premios)]);
    if (!l) throw new Erro(409, 'Já existe uma competição aberta. Encerre a atual antes.');
    await db.q(`INSERT INTO xp_notificacoes (aluno_id, autor_id, tipo, texto) SELECT x.id, x.id, 'liga', $2 FROM xp_alunos x WHERE x.academia_id = $1 AND x.ativo AND x.papel = 'aluno'`,
      [a.id, `Começou a competição ${nome}${req.body.tem_premio ? ` com prêmio: ${premios[0]}` : ''}. Cada treino conta.`]);
    await push.pendentes();
    res.json(l);
  }));
  app.put('/api/academias/:id/xp/ligas/:lid', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    const { nome, premios } = validarLiga(req.body);
    const fim = String(req.body.fim || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fim)) throw new Erro(400, 'Escolha a data de fim');
    const r = await db.q1(`UPDATE xp_ligas SET nome = $3, fim = $4, tem_premio = $5, premios = $6 WHERE id = $1 AND academia_id = $2 AND tipo = 'academia' AND encerrada_em IS NULL
      AND $4::date >= inicio AND $4::date >= ${HOJE} RETURNING id`, [Number(req.params.lid) || 0, a.id, nome, fim, req.body.tem_premio, JSON.stringify(premios)]);
    if (!r) throw new Erro(400, 'Não deu para salvar: confira a data de fim');
    res.json({ ok: true });
  }));
  app.post('/api/academias/:id/xp/ligas/:lid/encerrar', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    const l = await db.q1("SELECT id FROM xp_ligas WHERE id = $1 AND academia_id = $2 AND tipo = 'academia' AND encerrada_em IS NULL", [Number(req.params.lid) || 0, a.id]);
    if (!l) throw new Erro(404, 'Competição não encontrada');
    await fechar(l.id);
    res.json({ ok: true });
  }));
  app.post('/api/academias/:id/xp/ligas/:lid/vencedores/:pos/entregue', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    const r = await db.q1(`UPDATE xp_liga_vencedores v SET entregue_em = CASE WHEN v.entregue_em IS NULL THEN now() END FROM xp_ligas l
      WHERE v.liga_id = l.id AND l.id = $1 AND l.academia_id = $2 AND v.posicao = $3 RETURNING v.entregue_em`, [Number(req.params.lid) || 0, a.id, Number(req.params.pos) || 0]);
    if (!r) throw new Erro(404, 'Vencedor não encontrado');
    res.json({ entregue: !!r.entregue_em });
  }));
}

module.exports = { montar, gerarCodigo, podio, premiosOk, fraseVitoria, DURACOES };
