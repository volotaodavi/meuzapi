// Gymates: notificação no celular (Web Push). Chaves VAPID geradas uma vez e guardadas em ajustes (nada em variável de ambiente).
// Toda notificação gravada em xp_notificacoes vira push; mensagem direta também. Grupos não, para não virar spam.
const webpush = require('web-push');
const db = require('./db');

const FRASE = { curtida: 'curtiu seu post', comentario: 'comentou', clube: 'entrou no seu clube', personal: 'escolheu você como personal', seguir: 'começou a seguir você', desafio: 'aceitou seu desafio' };
const ESPERA_MAX = 3000; // o envio nunca segura a resposta mais que isso

let chavesP = null;
function chaves() {
  return chavesP || (chavesP = (async () => {
    let v = await db.ajuste('xp_vapid');
    if (!v) {
      const k = webpush.generateVAPIDKeys();
      // Duas instâncias podem gerar juntas: vale a primeira gravada.
      await db.q('INSERT INTO ajustes (chave, valor) VALUES ($1, $2) ON CONFLICT (chave) DO NOTHING', ['xp_vapid', JSON.stringify(k)]);
      v = await db.ajuste('xp_vapid');
    }
    return JSON.parse(v);
  })().catch((e) => { chavesP = null; throw e; }));
}

// Texto da notificação (puro, testado)
function mensagem(n) {
  const corpo = n.tipo === 'liga' || n.tipo === 'destaque' ? n.texto : n.tipo === 'duelo' || n.tipo === 'dupla' || n.tipo === 'passou' || n.tipo === 'nota' || (n.tipo === 'personal' && n.texto) ? `${n.autor} ${n.texto}` : n.tipo === 'comentario' && n.texto ? `${n.autor} comentou: ${n.texto}` : n.tipo === 'clube' && n.clube ? `${n.autor} entrou no seu clube ${n.clube}` : n.tipo === 'curtida' && n.outros ? `${n.autor} e mais ${n.outros} ${n.outros === 1 ? 'pessoa curtiram' : 'pessoas curtiram'} seu post 🔥` : `${n.autor} ${FRASE[n.tipo] || 'mexeu no seu perfil'}`;
  const url = n.tipo === 'liga' || n.tipo === 'passou' ? '/xp#ranking' : n.tipo === 'destaque' || n.tipo === 'nota' ? '/xp#feed' : n.tipo === 'duelo' || n.tipo === 'dupla' ? '/xp#feed' : n.tipo === 'clube' ? `/xp#clube/${n.clube_id}` : n.tipo === 'personal' || n.tipo === 'seguir' ? `/xp#perfil/${n.autor_id}` : '/xp#notificacoes';
  return { titulo: 'Gymates', corpo: corpo.slice(0, 180), url, tag: `${n.tipo}-${n.post_id || n.clube_id || n.autor_id}` };
}

async function enviar(alunoIds, msg) {
  if (!alunoIds.length) return;
  const subs = await db.q('SELECT id, endpoint, p256dh, auth FROM xp_push WHERE aluno_id = ANY($1)', [alunoIds]);
  if (!subs.length) return;
  const k = await chaves();
  const opc = { vapidDetails: { subject: 'https://meuzapi.vercel.app', publicKey: k.publicKey, privateKey: k.privateKey }, TTL: 86400, urgency: 'high' };
  await Promise.all(subs.map((s) => webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(msg), opc)
    .catch((e) => (e.statusCode === 404 || e.statusCode === 410 ? db.q('DELETE FROM xp_push WHERE id = $1', [s.id]) : console.error('push', e.statusCode || e.message)))));
}

const comLimite = (p) => Promise.race([p.catch((e) => console.error('push', e.message)), new Promise((r) => setTimeout(r, ESPERA_MAX))]);

// Pega as notificações ainda não empurradas (UPDATE ... RETURNING: duas chamadas juntas nunca mandam a mesma).
// Curtidas reais chegam em rajada (Harvard SITN 2018): juntam até 3 no mesmo post ou 20 min, e vão num push só.
// Nada é inventado nem escondido: a tela de notificações mostra cada curtida na hora.
const RAJADA = 3, ESPERA_RAJADA = "interval '20 minutes'";
function pendentes() {
  return comLimite((async () => {
    const campos = `n.aluno_id, n.autor_id, n.tipo, n.post_id, n.clube_id, n.texto, n.criado_em, a.nome AS autor, (SELECT nome FROM xp_clubes WHERE id = n.clube_id) AS clube`;
    const ns = await db.q(`UPDATE xp_notificacoes n SET push_em = now() FROM xp_alunos a
      WHERE n.push_em IS NULL AND n.tipo <> 'curtida' AND n.criado_em > now() - interval '10 minutes' AND a.id = n.autor_id RETURNING ${campos}`);
    const cs = await db.q(`UPDATE xp_notificacoes n SET push_em = now() FROM xp_alunos a
      WHERE a.id = n.autor_id AND n.id IN (SELECT id FROM xp_notificacoes x WHERE x.tipo = 'curtida' AND x.push_em IS NULL AND x.criado_em > now() - interval '6 hours'
        AND (x.aluno_id, x.post_id) IN (SELECT aluno_id, post_id FROM xp_notificacoes WHERE tipo = 'curtida' AND push_em IS NULL AND criado_em > now() - interval '6 hours'
          GROUP BY 1, 2 HAVING count(*) >= ${RAJADA} OR min(criado_em) < now() - ${ESPERA_RAJADA}))
      RETURNING ${campos}`);
    await Promise.all([...ns, ...rajadas(cs)].map((n) => enviar([n.aluno_id], mensagem(n))));
  })());
}
// Agrupa curtidas por pessoa+post: a mais recente dá o nome, o resto vira "e mais N" (puro, testado)
function rajadas(cs) {
  const g = new Map();
  for (const c of cs) {
    const k = `${c.aluno_id}-${c.post_id}`, x = g.get(k);
    if (!x) g.set(k, { ...c, outros: 0 });
    else { x.outros++; if (new Date(c.criado_em) > new Date(x.criado_em)) Object.assign(x, { autor: c.autor, autor_id: c.autor_id, criado_em: c.criado_em }); }
  }
  return [...g.values()];
}

// Mensagem direta: avisa o outro membro.
function mensagemDireta(conversaId, autor, texto) {
  return comLimite((async () => {
    const c = await db.q1('SELECT tipo FROM xp_conversas WHERE id = $1', [conversaId]);
    if (c?.tipo !== 'direta') return;
    const outros = (await db.q('SELECT aluno_id FROM xp_membros WHERE conversa_id = $1 AND aluno_id <> $2', [conversaId, autor.id])).map((x) => x.aluno_id);
    await enviar(outros, { titulo: autor.nome, corpo: texto.slice(0, 180), url: `/xp#chat/${conversaId}`, tag: `chat-${conversaId}` });
  })());
}

function montar(app, { rota, Erro, aluno }) {
  app.get('/api/xp/push/chave', aluno, rota(async (_req, res) => res.json({ chave: (await chaves()).publicKey })));
  app.post('/api/xp/push', aluno, rota(async (req, res) => {
    const s = req.body || {}, endpoint = String(s.endpoint || ''), p256dh = String(s.keys?.p256dh || ''), auth = String(s.keys?.auth || '');
    if (!/^https:\/\/\S{10,900}$/.test(endpoint) || !p256dh || p256dh.length > 200 || !auth || auth.length > 100) throw new Erro(400, 'Inscrição inválida');
    await db.q(`INSERT INTO xp_push (aluno_id, endpoint, p256dh, auth) VALUES ($1, $2, $3, $4)
      ON CONFLICT (endpoint) DO UPDATE SET aluno_id = EXCLUDED.aluno_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth`, [req.aluno.id, endpoint, p256dh, auth]);
    res.json({ ok: true });
  }));
  app.delete('/api/xp/push', aluno, rota(async (req, res) => {
    await db.q('DELETE FROM xp_push WHERE endpoint = $1 AND aluno_id = $2', [String(req.body?.endpoint || ''), req.aluno.id]);
    res.json({ ok: true });
  }));
  // Teste: manda um push para o próprio celular
  app.post('/api/xp/push/teste', aluno, rota(async (req, res) => {
    await enviar([req.aluno.id], { titulo: 'Gymates', corpo: 'Notificações ligadas. Você vai saber na hora quando curtirem, comentarem ou mandarem mensagem.', url: '/xp#notificacoes', tag: 'teste' });
    res.json({ ok: true });
  }));
}

module.exports = { montar, pendentes, mensagemDireta, mensagem, rajadas, enviar };
