// Gymates: o personal no centro da dopamina boa.
// Painel do personal (carteira da semana, momentos pra comemorar, fogo em risco, plano de hoje),
// "toque do personal" (reação a um recorde/marco/semana perfeita, +5 XP pro aluno uma vez) e liga dos meus alunos.
// Nada automático em nome do personal: ele toca, o app avisa. Mensagem pra quem está em risco é manual.
'use strict';
const db = require('./db');
const push = require('./xp-push');
const HOJE = "(now() AT TIME ZONE 'America/Sao_Paulo')::date";

const EMO = { coracao: '❤️', forte: '💪', fogo: '🔥', palmas: '👏' };
const XP_TOQUE = 5;
const MAX_LIGAS_PERSONAL = 3;

// Registra um momento do aluno (uma vez por chave). c = cliente da transação ou nada.
async function momento(c, alunoId, tipo, chave, texto) {
  const q = c ? c.query.bind(c) : (s, p) => db.q(s, p);
  await q('INSERT INTO xp_momentos (aluno_id, tipo, chave, texto) VALUES ($1, $2, $3, $4) ON CONFLICT (chave) DO NOTHING', [alunoId, tipo, chave, texto]);
}

// Risco real: tem sequência de 2+ dias, ainda não treinou hoje. Ordena pela maior sequência.
function emRisco(alunos) {
  return alunos.filter((a) => a.sequencia >= 2 && !a.treinou_hoje).sort((x, y) => y.sequencia - x.sequencia);
}

function montar(app, { rota, Erro, aluno, logado, soConversas, minhaAcademia, travado, registrarFalha, passaNaCatraca, porMinutoIp, COOKIE, linkApp, limpar, emailOk }) {
  const A = require('./auth');
  const X = () => require('./xp');
  const soPersonal = (req) => { if (req.aluno.papel !== 'personal') throw new Erro(403, 'Só o personal vê isso'); };

  app.get('/api/xp/personal/painel', aluno, rota(async (req, res) => {
    soPersonal(req);
    const eu = req.aluno.id;
    const hoje = (await db.q1(`SELECT to_char(${HOJE}, 'YYYY-MM-DD') AS d`)).d;
    const base = await db.q(`SELECT x.id, x.nome, x.meta_semana, x.plano_hora, to_char(x.plano_dia, 'YYYY-MM-DD') AS plano_dia,
        EXISTS (SELECT 1 FROM xp_treinos t WHERE t.aluno_id = x.id AND t.dia = ${HOJE}) AS treinou_hoje,
        (SELECT count(*)::int FROM xp_treinos t WHERE t.aluno_id = x.id AND t.dia >= date_trunc('week', ${HOJE})) AS semana,
        (SELECT count(*)::int FROM xp_treinos t WHERE t.aluno_id = x.id AND t.dia >= ${HOJE} - 6) AS treinos_7d,
        (SELECT to_char(max(t.dia), 'YYYY-MM-DD') FROM xp_treinos t WHERE t.aluno_id = x.id) AS ultimo_treino
      FROM xp_alunos x WHERE x.personal_id = $1 AND x.academia_id = $2 AND x.ativo AND x.papel = 'aluno' ORDER BY x.nome LIMIT 200`, [eu, req.aluno.academia_id]);
    const alunos = await Promise.all(base.map(async (a) => ({ ...a, sequencia: X().sequencia(await X().diasSeq(a.id), hoje) })));
    const ids = alunos.map((a) => a.id);
    const momentos = ids.length ? await db.q(`SELECT m.id, m.aluno_id, a.nome, m.tipo, m.texto, m.criado_em, m.reacao, m.reconhecido_em
        FROM xp_momentos m JOIN xp_alunos a ON a.id = m.aluno_id WHERE m.aluno_id = ANY($1) AND m.criado_em > now() - interval '7 days'
        ORDER BY (m.reconhecido_em IS NULL) DESC, m.criado_em DESC LIMIT 30`, [ids]) : [];
    const sem = ids.length ? await db.q1(`SELECT
        (SELECT count(*)::int FROM xp_treinos WHERE aluno_id = ANY($1) AND dia >= date_trunc('week', ${HOJE})) AS treinos,
        (SELECT count(*)::int FROM xp_momentos WHERE aluno_id = ANY($1) AND tipo = 'recorde' AND criado_em >= date_trunc('week', ${HOJE})) AS recordes,
        (SELECT count(*)::int FROM xp_momentos WHERE personal_id = $2 AND reconhecido_em >= date_trunc('week', ${HOJE})) AS toques`, [ids, eu])
      : { treinos: 0, recordes: 0, toques: 0 };
    res.json({
      hoje,
      carteira: { total: alunos.length, ativos_7d: alunos.filter((a) => a.treinos_7d > 0).length, hoje: alunos.filter((a) => a.treinou_hoje).length, ...sem },
      momentos,
      risco: emRisco(alunos).slice(0, 10).map(({ id, nome, sequencia }) => ({ id, nome, sequencia })),
      plano_hoje: alunos.filter((a) => a.plano_dia === hoje && a.plano_hora).sort((x, y) => x.plano_hora.localeCompare(y.plano_hora))
        .map(({ id, nome, plano_hora, treinou_hoje }) => ({ id, nome, hora: plano_hora, treinou_hoje })),
      semana: alunos.filter((a) => a.meta_semana).map(({ id, nome, meta_semana, semana }) => ({ id, nome, meta: meta_semana, feitos: semana }))
        .sort((x, y) => (y.feitos / y.meta) - (x.feitos / x.meta)),
    });
  }));

  // Toque do personal: reage a um momento do próprio aluno. Uma vez por momento.
  app.post('/api/xp/personal/momentos/:id(\\d+)/reagir', aluno, rota(async (req, res) => {
    soPersonal(req);
    const reacao = String(req.body.reacao || '');
    if (!EMO[reacao]) throw new Erro(400, 'Reação inválida');
    const r = await db.transacao(async (c) => {
      const m = (await c.query(`UPDATE xp_momentos m SET personal_id = $2, reacao = $3, reconhecido_em = now()
          FROM xp_alunos a WHERE m.id = $1 AND a.id = m.aluno_id AND a.personal_id = $2 AND a.academia_id = $4 AND m.reconhecido_em IS NULL
          RETURNING m.id, m.aluno_id, m.texto`, [Number(req.params.id), req.aluno.id, reacao, req.aluno.academia_id])).rows[0];
      if (!m) return null;
      const xp = await require('./xp-dopamina').creditar(c, m.aluno_id, `toque:${m.id}`, XP_TOQUE, 'personal');
      await c.query("INSERT INTO xp_notificacoes (aluno_id, autor_id, tipo, texto) VALUES ($1, $2, 'personal', $3)",
        [m.aluno_id, req.aluno.id, `mandou ${EMO[reacao]} pelo seu momento: ${m.texto}${xp ? ` (+${xp} XP)` : ''}`]);
      return { ok: true, xp };
    });
    if (!r) throw new Erro(409, 'Esse momento já foi comemorado ou não é de um aluno seu');
    await push.pendentes();
    res.json(r);
  }));

  // O aluno viu o toque do personal (a cena aparece uma vez)
  app.post('/api/xp/personal/toques/visto', aluno, rota(async (req, res) => {
    await db.q('UPDATE xp_momentos SET visto = TRUE WHERE aluno_id = $1 AND id = $2', [req.aluno.id, Number(req.body.id) || 0]);
    res.json({ ok: true });
  }));

  // Liga dos meus alunos: liga de amigos já com todos os alunos do personal dentro
  app.post('/api/xp/personal/liga', aluno, rota(async (req, res) => {
    soPersonal(req);
    const L = require('./xp-ligas');
    const nome = String(req.body.nome || '').replace(/\s+/g, ' ').trim().slice(0, 40), combinado = String(req.body.combinado || '').trim().slice(0, 140) || null;
    if (nome.length < 3) throw new Erro(400, 'Dê um nome pra liga');
    if (!(req.body.duracao in L.DURACOES)) throw new Erro(400, 'Escolha a duração');
    if (/r\$|\bpix\b|reais|dinheiro/i.test(combinado || '')) throw new Erro(400, 'O combinado não pode envolver dinheiro');
    const n = await db.q1("SELECT count(*)::int AS n FROM xp_ligas WHERE criador_id = $1 AND tipo = 'amigos' AND encerrada_em IS NULL", [req.aluno.id]);
    if (n.n >= MAX_LIGAS_PERSONAL) throw new Erro(400, `No máximo ${MAX_LIGAS_PERSONAL} ligas abertas por personal`);
    const dias = L.DURACOES[req.body.duracao];
    const l = await db.transacao(async (c) => {
      for (let i = 0; i < 5; i++) {
        const r = (await c.query(`INSERT INTO xp_ligas (tipo, academia_id, criador_id, nome, codigo, inicio, fim, combinado)
          VALUES ('amigos', $1, $2, $3, $4, ${HOJE}, CASE WHEN $5::int IS NULL THEN NULL ELSE ${HOJE} + $5::int - 1 END, $6) ON CONFLICT (codigo) DO NOTHING RETURNING id, codigo`,
        [req.aluno.academia_id, req.aluno.id, nome, L.gerarCodigo(), dias, combinado])).rows[0];
        if (!r) continue;
        const m = (await c.query(`INSERT INTO xp_liga_membros (liga_id, aluno_id) SELECT $1, x.id FROM xp_alunos x
          WHERE x.personal_id = $2 AND x.academia_id = $3 AND x.ativo AND x.papel = 'aluno' LIMIT 49 RETURNING aluno_id`, [r.id, req.aluno.id, req.aluno.academia_id])).rows;
        await c.query('INSERT INTO xp_liga_membros (liga_id, aluno_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [r.id, req.aluno.id]);
        for (const x of m) {
          await c.query("INSERT INTO xp_notificacoes (aluno_id, autor_id, tipo, texto) VALUES ($1, $1, 'liga', $2)",
            [x.aluno_id, `${req.aluno.nome.split(' ')[0]} (seu personal) te colocou na liga ${nome}. Cada treino conta!`]);
        }
        return { ...r, membros: m.length };
      }
      throw new Erro(500, 'Tente de novo');
    });
    await push.pendentes();
    res.json(l);
  }));

  // ---------- Convite de personal: a academia cadastra pelo e-mail ----------
  if (!logado) return; // testes de unidade montam só a parte do aluno
  const crypto = require('crypto');
  const MAX_TENTATIVAS = 10; // 10 códigos errados: o convite cai e a academia gera outro
  const hash = (c) => crypto.createHash('sha256').update(String(c)).digest('hex');
  const mesmo = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

  // Convite válido para o e-mail (sem conta criada ainda).
  convitePara = (email) => db.q1(`SELECT c.*, ac.nome AS academia FROM xp_convites_personal c JOIN academias ac ON ac.id = c.academia_id
    WHERE c.email = $1 AND c.expira_em > now() AND ac.xp_ativo AND ac.status <> 'suspensa'
      AND NOT EXISTS (SELECT 1 FROM xp_alunos x WHERE x.email = c.email)`, [email]);

  app.get('/api/academias/:id/xp/personais', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    res.json(await db.q(`SELECT id, nome, email, telefone, criado_em, expira_em, expira_em < now() AS vencido FROM xp_convites_personal
      WHERE academia_id = $1 AND NOT EXISTS (SELECT 1 FROM xp_alunos x WHERE x.email = xp_convites_personal.email) ORDER BY id DESC`, [a.id]));
  }));

  // Cadastra (ou gera código novo). Se o e-mail já é aluno desta academia, vira personal na hora.
  app.post('/api/academias/:id/xp/personais', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    const nome = limpar(req.body.nome, 60), email = limpar(req.body.email, 200).toLowerCase();
    let tel = String(req.body.telefone || '').replace(/\D/g, '').slice(0, 15);
    if (tel && tel.length <= 11) tel = `55${tel}`;
    if (tel && tel.length < 12) throw new Erro(400, 'WhatsApp inválido. Use DDD + número.');
    if (!emailOk(email)) throw new Erro(400, 'E-mail inválido');
    const ja = await db.q1('SELECT id, academia_id, papel, nome FROM xp_alunos WHERE email = $1', [email]);
    if (ja) {
      if (ja.academia_id !== a.id) throw new Erro(409, 'Esse e-mail já tem conta em outra academia no app');
      if (ja.papel === 'academia') throw new Erro(409, 'Esse e-mail é o perfil da academia');
      await db.q("UPDATE xp_alunos SET papel = 'personal' WHERE id = $1", [ja.id]);
      return res.json({ promovido: true, nome: ja.nome });
    }
    if (nome.length < 2) throw new Erro(400, 'Digite o nome do personal');
    const codigo = String(crypto.randomInt(0, 1e6)).padStart(6, '0');
    const r = await db.q1(`INSERT INTO xp_convites_personal (academia_id, email, nome, telefone, codigo_hash) VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (email) DO UPDATE SET nome = EXCLUDED.nome, telefone = EXCLUDED.telefone, codigo_hash = EXCLUDED.codigo_hash,
        tentativas = 0, criado_em = now(), expira_em = now() + interval '7 days'
      WHERE xp_convites_personal.academia_id = EXCLUDED.academia_id RETURNING id`, [a.id, email, nome, tel || null, hash(codigo)]);
    if (!r) throw new Erro(409, 'Outra academia já convidou esse e-mail');
    const link = `${linkApp(req)}/entrar?convite=1&email=${encodeURIComponent(email)}&c=${codigo}`;
    res.status(201).json({ id: r.id, nome, email, telefone: tel || null, codigo, link, academia: a.nome });
  }));

  app.delete('/api/academias/:id/xp/personais/:cid', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    await db.q('DELETE FROM xp_convites_personal WHERE id = $1 AND academia_id = $2', [Number(req.params.cid) || 0, a.id]);
    res.json({ ok: true });
  }));

  // O personal cria a senha com o código. Conta nasce como personal da academia que convidou.
  app.post('/api/xp/convite/aceitar', rota(async (req, res) => {
    if (!passaNaCatraca(`xp:${req.ip}`, porMinutoIp())) throw new Erro(429, 'Muitas tentativas seguidas. Espere 1 minuto.');
    const email = limpar(req.body.email, 200).toLowerCase(), codigo = String(req.body.codigo || '').replace(/\D/g, '').slice(0, 6);
    const senha = String(req.body.senha || '');
    if (await travado([`xpconv:${email}`])) throw new Erro(429, 'Muitas tentativas. Espere 15 minutos e tente de novo.');
    if (senha.length < 8 || senha.length > 200) throw new Erro(400, 'A senha precisa ter pelo menos 8 caracteres');
    if (req.body.aceite !== true) throw new Erro(400, 'Aceite os Termos e a Política de Privacidade para continuar');
    const c = await convitePara(email);
    if (!c) throw new Erro(404, 'Convite não encontrado ou vencido. Peça um novo para a academia.');
    if (!mesmo(hash(codigo), c.codigo_hash)) {
      await registrarFalha([`xpconv:${email}`]);
      const t = await db.q1('UPDATE xp_convites_personal SET tentativas = tentativas + 1 WHERE id = $1 RETURNING tentativas', [c.id]);
      if (t.tentativas >= MAX_TENTATIVAS) {
        await db.q('DELETE FROM xp_convites_personal WHERE id = $1', [c.id]);
        throw new Erro(400, 'Código errado muitas vezes. Peça um código novo para a academia.');
      }
      throw new Erro(400, 'Código incorreto. Confira a mensagem da academia.');
    }
    const novo = await db.transacao(async (t) => {
      const x = (await t.query(`INSERT INTO xp_alunos (academia_id, nome, email, senha_hash, telefone, papel) VALUES ($1, $2, $3, $4, $5, 'personal')
        ON CONFLICT (email) DO NOTHING RETURNING id, senha_hash`, [c.academia_id, c.nome, email, await A.hashSenha(senha), c.telefone])).rows[0];
      await t.query('DELETE FROM xp_convites_personal WHERE id = $1', [c.id]);
      return x;
    });
    if (!novo) throw new Erro(409, 'Esse e-mail já tem conta. Entre com sua senha.');
    A.criarSessao(res, novo, req, true, COOKIE);
    res.json({ ok: true, academia: c.academia });
  }));
}

// Preenchido no montar; usado pelo /entrar para mostrar a aba "Criar senha".
let convitePara = async () => null;

module.exports = { montar, momento, emRisco, XP_TOQUE, EMO, convite: (email) => convitePara(email) };
