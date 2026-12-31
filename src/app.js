// API e painel da MeuZapi (Express). Roda na Vercel (api/index.js) ou local (server.js).
const path = require('path');
const express = require('express');
const fs = require('fs');
const db = require('./db');
const A = require('./auth');
const L = require('./logica');
const evo = require('./evolution');
const motor = require('./motor');
const ia = require('./ia');
const { conferirUrlExterna } = require('./rede');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
// /api/rastro lê o próprio corpo (text/plain, 8 KB); não passa pelo leitor de 1 MB
app.use(express.json({ limit: '1mb', type: (req) => req.path !== '/api/rastro' && !!req.is('application/json') }));
// Endereço próprio do app do aluno (XP_HOST): a raiz vira o app e o resto do painel não aparece por lá.
const XP_HOST = (process.env.XP_HOST || '').trim().toLowerCase();
if (XP_HOST) {
  const LIVRES = /^\/(api\/xp\/|api\/rastro$|rastro\.js$|api\/sinal(\/|$)|sinal\.js$|xp(\/|$)|fontes\/|termos|privacidade|cookies|favicon)/;
  app.use((req, res, next) => {
    if (req.hostname !== XP_HOST) return next();
    const curto = { '/': '/xp', '/inicio': '/xp/inicio', '/entrar': '/xp/entrar', '/criar-conta': '/xp/criar-conta' }[req.path];
    if (curto) { req.url = curto + (req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : ''); return next(); }
    if (LIVRES.test(req.path)) return next();
    if (req.path.startsWith('/api/')) return res.status(404).json({ erro: 'Rota não encontrada' });
    res.redirect(302, '/');
  });
}

class Erro extends Error {
  constructor(status, msg) { super(msg); this.status = status; }
}
const rota = (fn) => (req, res, next) => db.garantirSchema().then(() => fn(req, res, next)).catch(next);
const urlPublica = (req) => (process.env.PUBLIC_URL || `${req.get('x-forwarded-proto') || req.protocol}://${req.get('host')}`).replace(/\/$/, '');
const slug = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'academia';
// Parceiro nunca vê nada técnico (chave da IA, integrações); o admin vê mascarado.
const ehAdmin = (req) => req.parceiro?.papel === 'admin';
// "@" da academia: letras minúsculas, números, ponto, hífen e sublinhado (3 a 30)
const limparHandle = (h) => String(h || '').trim().replace(/^@/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9._-]+/g, '').replace(/^[._-]+|[._-]+$/g, '').slice(0, 30);
async function handleLivre(base, ignorarId = -1) {
  let h = base.length >= 3 ? base : `${base}academia`.slice(0, 30);
  for (let i = 2; await db.q1('SELECT 1 FROM academias WHERE handle = $1 AND id <> $2', [h, ignorarId]); i++) h = `${base.slice(0, 26)}${i}`;
  return h;
}
// Versão da configuração: quem salva a partir de uma versão velha recebe 409 em vez de apagar a mudança do outro
const versaoConfig = (c) => require('crypto').createHash('md5').update(JSON.stringify(c ?? null)).digest('hex').slice(0, 16);
const MSG_CONFLITO = 'Outra pessoa salvou a configuração enquanto você editava. Suas alterações continuam na tela: recarregue a página para ver a versão nova (seu rascunho volta) e salve de novo.';

const semSegredos = (a, req) => {
  if (!a) return a;
  const { webhook_token, ...resto } = a;
  const config = { ...(a.config || {}) };
  if (ehAdmin(req)) {
    if (config.gemini_key) config.gemini_key = '••••' + String(config.gemini_key).slice(-4);
  } else {
    delete config.gemini_key;
    delete config.webhook_url;
  }
  return { ...resto, config };
};

// ---------- Saúde ----------
app.get('/api/saude', rota(async (_req, res) => {
  const evoUrl = await db.ajuste('evolution_url');
  res.json({ ok: true, banco: true, whatsapp_servidor: !!(evoUrl || process.env.EVOLUTION_URL), ia: ia.modoSimulado(process.env.GEMINI_API_KEY) ? 'simulada' : ia.MODELO() });
}));

// ---------- Login ----------
// Freio contra chute de senha: 8 erros em 15 min (por e-mail ou por IP) travam por 15 min.
const LIMITE_FALHAS = 8;
async function travado(chaves, limite = LIMITE_FALHAS) {
  const r = await db.q1(`SELECT max(qtd) AS qtd FROM login_falhas WHERE chave = ANY($1) AND desde > now() - interval '15 minutes'`, [chaves]);
  return (r?.qtd || 0) >= limite;
}
async function registrarFalha(chaves) {
  for (const c of chaves) {
    await db.q(`INSERT INTO login_falhas (chave, qtd, desde) VALUES ($1, 1, now())
      ON CONFLICT (chave) DO UPDATE SET qtd = CASE WHEN login_falhas.desde < now() - interval '15 minutes' THEN 1 ELSE login_falhas.qtd + 1 END,
        desde = CASE WHEN login_falhas.desde < now() - interval '15 minutes' THEN now() ELSE login_falhas.desde END`, [c]);
  }
}

// Catraca: no máximo 10 tentativas de login por minuto por IP, barradas antes de tocar no banco.
const catraca = new Map();
function passaNaCatraca(ip, limite = Number(process.env.LOGIN_POR_MINUTO) || 10) {
  const agora = Date.now();
  const t = catraca.get(ip);
  if (!t || agora - t.inicio > 60000) catraca.set(ip, { inicio: agora, n: 1 });
  else if (++t.n > limite) return false;
  if (catraca.size > 5000) for (const [k, v] of catraca) if (agora - v.inicio > 60000) catraca.delete(k); // memória sob controle
  return true;
}

// O primeiro acesso com ADMIN_EMAIL/ADMIN_SENHA cria a conta de administrador.
app.post('/api/login', rota(async (req, res) => {
  if (!passaNaCatraca(req.ip)) throw new Erro(429, 'Muitas tentativas seguidas. Espere 1 minuto e tente de novo.');
  const email = String(req.body.email || '').trim().toLowerCase().slice(0, 200);
  const senha = String(req.body.senha || '').slice(0, 200);
  const chaves = [`email:${email}`, `ip:${req.ip}`];
  if (await travado(chaves)) throw new Erro(429, 'Muitas tentativas. Espere 15 minutos e tente de novo.');
  let p = await db.q1('SELECT * FROM parceiros WHERE email = $1', [email]);
  const adminEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  if (!p && adminEmail && email === adminEmail && A.chaveIgual(senha, process.env.ADMIN_SENHA)) {
    p = await db.q1(`INSERT INTO parceiros (nome, email, senha_hash, papel) VALUES ('Administrador', $1, $2, 'admin')
      ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email RETURNING *`, [email, await A.hashSenha(senha)]);
  }
  const ok = await A.conferirSenha(senha, p?.senha_hash); // roda mesmo sem conta: tempo igual
  if (!p || !ok) {
    // E-mail que não existe não vira linha no banco (só o IP conta): ninguém enche a tabela inventando e-mails
    await registrarFalha(p ? chaves : [chaves[1]]);
    throw new Erro(401, 'E-mail ou senha incorretos');
  }
  if (!p.ativo) throw new Erro(403, 'Conta desativada. Fale com o administrador da MeuZapi.');
  await db.q('DELETE FROM login_falhas WHERE chave = $1', [chaves[0]]);
  A.criarSessao(res, p, req, req.body.manter === true || req.body.manter === 'on');
  res.json({ id: p.id, nome: p.nome, email: p.email, papel: p.papel });
}));

app.post('/api/logout', (_req, res) => { A.encerrarSessao(res); res.json({ ok: true }); });

// ---------- Entrar com Google ----------
// Desligado até existir GOOGLE_CLIENT_ID na Vercel (só o ID; não precisa de segredo).
// Não cria conta: só entra quem já tem o mesmo e-mail cadastrado (convite, credenciamento ou admin).
app.get('/api/google/config', (_req, res) => res.json({ client_id: process.env.GOOGLE_CLIENT_ID || null }));

async function confirmarGoogle(credencial, clientId) {
  const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credencial)}`).catch(() => null);
  if (!r || !r.ok) return null;
  const g = await r.json().catch(() => null);
  const emissorOk = ['accounts.google.com', 'https://accounts.google.com'].includes(g?.iss);
  const valido = g && emissorOk && g.aud === clientId && String(g.email_verified) === 'true' && Number(g.exp) * 1000 > Date.now();
  return valido ? String(g.email).trim().toLowerCase() : null;
}

app.post('/api/login/google', rota(async (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw new Erro(404, 'Login com Google desativado');
  if (!passaNaCatraca(req.ip)) throw new Erro(429, 'Muitas tentativas seguidas. Espere 1 minuto e tente de novo.');
  const email = await confirmarGoogle(String(req.body.credential || '').slice(0, 4096), clientId);
  if (!email) throw new Erro(401, 'Não foi possível confirmar sua conta Google. Tente de novo.');
  const p = await db.q1('SELECT * FROM parceiros WHERE email = $1', [email]);
  if (!p) throw new Erro(403, 'Esse e-mail do Google não tem acesso à MeuZapi. Use o e-mail do seu convite ou entre com e-mail e senha.');
  if (!p.ativo) throw new Erro(403, 'Conta desativada. Fale com o administrador da MeuZapi.');
  A.criarSessao(res, p, req, req.body.manter === true);
  res.json({ id: p.id, nome: p.nome, email: p.email, papel: p.papel });
}));

// Exige sessão válida, conta ativa e senha não trocada desde o login.
const logado = rota(async (req, _res, next) => {
  const s = A.lerSessao(req);
  const p = s && await db.q1('SELECT id, nome, email, papel, ativo, academia_id, senha_hash FROM parceiros WHERE id = $1', [s.id]);
  if (!p || !p.ativo || !A.chaveIgual(s.v, A.versaoSenha(p.senha_hash))) throw new Erro(401, 'Faça login novamente');
  delete p.senha_hash;
  req.parceiro = p;
  next();
});
const soAdmin = (req, _res, next) => (req.parceiro.papel === 'admin' ? next() : next(new Erro(403, 'Só o administrador pode fazer isso')));
// Parceiro gerencia academias, mas NUNCA vê conversas, contatos ou agenda (privacidade da academia).
const podeVerConversas = (req) => ['admin', 'academia'].includes(req.parceiro.papel);
const soConversas = (req, _res, next) => (podeVerConversas(req) ? next() : next(new Erro(403, 'As conversas são só da equipe da academia. O parceiro vê o relatório.')));
const soGestor = (req, _res, next) => (['admin', 'parceiro'].includes(req.parceiro.papel) ? next() : next(new Erro(403, 'Só o parceiro responsável pode fazer isso')));

app.get('/api/eu', logado, (req, res) => res.json(req.parceiro));

// Páginas públicas checam se já há sessão sem gerar erro 401 no console
app.get('/api/sessao', rota(async (req, res) => {
  const s = A.lerSessao(req);
  const p = s && await db.q1('SELECT ativo, senha_hash, nome FROM parceiros WHERE id = $1', [s.id]);
  const logado = !!(p && p.ativo && A.chaveIgual(s.v, A.versaoSenha(p.senha_hash)));
  res.json(logado ? { logado, nome: p.nome } : { logado });
}));

// ---------- Pedidos de exclusão (o suporte confirma e exclui pelo painel do admin) ----------
app.post('/api/exclusao', logado, rota(async (req, res) => {
  const eu = req.parceiro;
  if (eu.papel === 'admin') throw new Erro(400, 'O administrador exclui direto pela tela de parceiros');
  const alvo = req.body.alvo === 'academia' ? 'academia' : 'acesso';
  const motivo = String(req.body.motivo || '').trim().slice(0, 500) || null;
  let alvoId = null; let acadId = null; let descricao;
  if (alvo === 'acesso') {
    alvoId = Number(req.body.parceiro_id) || eu.id;
    const p = await db.q1('SELECT id, nome, email, papel, academia_id FROM parceiros WHERE id = $1', [alvoId]);
    if (!p || p.papel === 'admin') throw new Erro(404, 'Conta não encontrada');
    if (p.id !== eu.id) {
      const dono = p.papel === 'academia' && await db.q1('SELECT 1 FROM academias WHERE id = $1 AND parceiro_id = $2', [p.academia_id, eu.id]);
      if (!dono) throw new Erro(403, 'Você só pode pedir a exclusão de quem é da equipe das suas academias');
    }
    acadId = p.academia_id;
    descricao = `Acesso de ${p.nome} (${p.email})`;
  } else {
    acadId = Number(req.body.academia_id) || eu.academia_id;
    const a = await db.q1('SELECT id, nome, parceiro_id FROM academias WHERE id = $1', [acadId]);
    if (!a || !(a.parceiro_id === eu.id || (eu.papel === 'academia' && eu.academia_id === a.id))) throw new Erro(403, 'Academia não encontrada');
    descricao = `Academia ${a.nome} inteira (conversas, contatos e agenda)`;
  }
  const ja = await db.q1("SELECT id FROM pedidos_exclusao WHERE status = 'aberto' AND alvo = $1 AND alvo_parceiro_id IS NOT DISTINCT FROM $2 AND academia_id IS NOT DISTINCT FROM $3",
    [alvo, alvo === 'acesso' ? alvoId : null, alvo === 'academia' ? acadId : null]);
  if (!ja) {
    await db.q(`INSERT INTO pedidos_exclusao (solicitante_id, solicitante, alvo, alvo_parceiro_id, academia_id, descricao, motivo)
      VALUES ($1, $2, $3, $4, $5, $6, $7)`, [eu.id, `${eu.nome} (${eu.email})`, alvo, alvo === 'acesso' ? alvoId : null, acadId, descricao, motivo]);
  }
  res.json({ ok: true, mensagem: 'Pedido enviado. A conta será excluída após o suporte entrar em contato.' });
}));

app.get('/api/exclusao', logado, soAdmin, rota(async (_req, res) => {
  res.json(await db.q("SELECT * FROM pedidos_exclusao ORDER BY (status = 'aberto') DESC, id DESC LIMIT 100"));
}));

app.post('/api/exclusao/:pid/:acao', logado, soAdmin, rota(async (req, res) => {
  const pe = await db.q1("SELECT * FROM pedidos_exclusao WHERE id = $1 AND status = 'aberto'", [req.params.pid]);
  if (!pe) throw new Erro(404, 'Pedido não encontrado ou já resolvido');
  if (req.params.acao === 'recusar') {
    await db.q("UPDATE pedidos_exclusao SET status = 'recusado', resolvido_em = now() WHERE id = $1", [pe.id]);
    return res.json({ ok: true });
  }
  if (req.params.acao !== 'excluir') throw new Erro(400, 'Ação inválida');
  if (pe.alvo === 'academia') {
    const a = pe.academia_id && await db.q1('SELECT id, instancia FROM academias WHERE id = $1', [pe.academia_id]);
    if (a) {
      await evo.apagar(a.instancia).catch(() => {});
      await db.q("DELETE FROM parceiros WHERE academia_id = $1 AND papel = 'academia'", [a.id]);
      await db.q('DELETE FROM academias WHERE id = $1', [a.id]);
    }
  } else if (pe.alvo_parceiro_id) {
    const p = await db.q1('SELECT id, papel FROM parceiros WHERE id = $1', [pe.alvo_parceiro_id]);
    if (p && p.papel === 'admin') throw new Erro(400, 'Conta de administrador não é excluída por aqui');
    if (p) {
      const n = await db.q1('SELECT count(*)::int AS n FROM academias WHERE parceiro_id = $1', [p.id]);
      if (n.n) throw new Erro(400, `Este parceiro ainda tem ${n.n} academia(s). Exclua as academias antes (ou peça a exclusão delas).`);
      await db.q('DELETE FROM parceiros WHERE id = $1', [p.id]);
    }
  }
  await db.q("UPDATE pedidos_exclusao SET status = 'feito', resolvido_em = now() WHERE id = $1", [pe.id]);
  res.json({ ok: true });
}));

app.post('/api/eu/senha', logado, rota(async (req, res) => {
  const { atual, nova } = req.body;
  const p = await db.q1('SELECT senha_hash FROM parceiros WHERE id = $1', [req.parceiro.id]);
  if (!(await A.conferirSenha(String(atual || ''), p.senha_hash))) throw new Erro(400, 'Senha atual incorreta');
  if (String(nova || '').length < 8) throw new Erro(400, 'A nova senha precisa ter pelo menos 8 caracteres');
  const novo = await db.q1('UPDATE parceiros SET senha_hash = $2 WHERE id = $1 RETURNING id, senha_hash', [req.parceiro.id, await A.hashSenha(String(nova))]);
  A.criarSessao(res, novo, req, A.lerSessao(req)?.m !== 0); // esta sessão continua; as outras caem
  res.json({ ok: true });
}));

// ---------- Parceiros (admin) ----------
app.get('/api/parceiros', logado, soAdmin, rota(async (_req, res) => {
  res.json(await db.q(`SELECT p.id, p.nome, p.email, p.papel, p.ativo, p.criado_em,
    (SELECT count(*)::int FROM academias a WHERE a.parceiro_id = p.id) AS academias
    FROM parceiros p WHERE p.papel <> 'academia' ORDER BY p.criado_em`));
}));

app.post('/api/parceiros', logado, soAdmin, rota(async (req, res) => {
  const nome = String(req.body.nome || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!nome || !/^\S+@\S+\.\S+$/.test(email)) throw new Erro(400, 'Informe nome e e-mail válidos');
  const senha = String(req.body.senha || '') || A.token(9);
  if (senha.length < 8) throw new Erro(400, 'A senha precisa ter pelo menos 8 caracteres');
  const p = await db.q1('INSERT INTO parceiros (nome, email, senha_hash) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING RETURNING id, nome, email, papel, ativo',
    [nome, email, await A.hashSenha(senha)]);
  if (!p) throw new Erro(409, 'Já existe um parceiro com esse e-mail');
  res.status(201).json({ ...p, senha_inicial: senha });
}));

app.patch('/api/parceiros/:id', logado, soAdmin, rota(async (req, res) => {
  if (Number(req.params.id) === req.parceiro.id) throw new Erro(400, 'Você não pode desativar a própria conta');
  const p = await db.q1('UPDATE parceiros SET ativo = COALESCE($2, ativo) WHERE id = $1 RETURNING id, nome, email, papel, ativo',
    [req.params.id, typeof req.body.ativo === 'boolean' ? req.body.ativo : null]);
  if (!p) throw new Erro(404, 'Parceiro não encontrado');
  res.json(p);
}));

// ---------- Academias ----------
async function minhaAcademia(req) {
  const a = await db.q1('SELECT * FROM academias WHERE id = $1', [req.params.id]);
  const p = req.parceiro;
  const dono = p.papel === 'admin' || (p.papel === 'parceiro' && a?.parceiro_id === p.id) || (p.papel === 'academia' && a?.id === p.academia_id);
  if (!a || !dono) throw new Erro(404, 'Academia não encontrada');
  return a;
}

app.get('/api/academias', logado, rota(async (req, res) => {
  const admin = req.parceiro.papel === 'admin';
  const rows = await db.q(`SELECT a.*, p.nome AS parceiro_nome,
      (SELECT count(*)::int FROM leads l WHERE l.academia_id = a.id) AS total_leads,
      (SELECT count(*)::int FROM leads l WHERE l.academia_id = a.id AND l.etapa = 'humano') AS precisa_humano,
      (SELECT count(*)::int FROM consultas k WHERE k.academia_id = a.id AND k.status = 'pendente') AS consultas_pendentes,
      (SELECT count(*)::int FROM agendamentos g WHERE g.academia_id = a.id AND g.status = 'confirmado' AND g.inicio > now()) AS proximos_agendamentos
    FROM academias a JOIN parceiros p ON p.id = a.parceiro_id
    WHERE $1 OR a.parceiro_id = $2 OR a.id = $3 ORDER BY a.criado_em DESC`, [admin, req.parceiro.papel === 'parceiro' ? req.parceiro.id : -1, req.parceiro.academia_id || -1]);
  res.json(rows.map((a) => semSegredos(a, req)));
}));

// Pulso: assinatura minúscula do que mudou nas academias do usuário. O painel consulta a cada
// poucos segundos e só recarrega as telas quando a assinatura muda (barato para Vercel e banco).
app.get('/api/pulso', logado, rota(async (req, res) => {
  const p = req.parceiro;
  const r = await db.q1(`WITH ids AS (SELECT id FROM academias WHERE $1 OR parceiro_id = $2 OR id = $3)
    SELECT (SELECT coalesce(max(m.id), 0) FROM mensagens m WHERE m.academia_id IN (SELECT id FROM ids)) AS m,
      (SELECT coalesce(max(extract(epoch FROM l.atualizado_em)), 0)::bigint FROM leads l WHERE l.academia_id IN (SELECT id FROM ids)) AS l,
      (SELECT count(*) FROM consultas k WHERE k.academia_id IN (SELECT id FROM ids) AND k.status = 'pendente') AS k,
      (SELECT coalesce(max(g.id), 0) FROM agendamentos g WHERE g.academia_id IN (SELECT id FROM ids)) AS g,
      (SELECT count(*) FROM academias WHERE id IN (SELECT id FROM ids)) AS a`,
  [p.papel === 'admin', p.papel === 'parceiro' ? p.id : -1, p.academia_id || -1]);
  // Mensagens novas de clientes desde a última olhada (para som e notificação); só quem vê conversas
  const desde = req.query.desde == null ? NaN : Number(req.query.desde);
  let novas = [];
  if (podeVerConversas(req) && Number.isInteger(desde) && desde >= 0) {
    // As 10 mais recentes (a mais nova primeiro); o cliente avança o cursor pelo maior id visto
    novas = await db.q(`SELECT m.id, m.academia_id, m.lead_id, left(m.texto, 140) AS texto, l.nome, l.telefone
      FROM mensagens m JOIN leads l ON l.id = m.lead_id
      WHERE m.id > $4 AND m.direcao = 'entrada' AND m.academia_id IN (SELECT id FROM academias WHERE $1 OR parceiro_id = $2 OR id = $3)
      ORDER BY m.id DESC LIMIT 10`, [p.papel === 'admin', p.papel === 'parceiro' ? p.id : -1, p.academia_id || -1, desde]);
  }
  // Conversas atribuídas a mim desde a última olhada (para avisar quem recebeu)
  let atribuidas = [];
  const atribDesde = req.query.atrib ? new Date(req.query.atrib) : null;
  if (podeVerConversas(req) && atribDesde && !Number.isNaN(atribDesde.getTime())) {
    atribuidas = await db.q(`SELECT id AS lead_id, academia_id, nome, telefone FROM leads
      WHERE atendente_id = $1 AND atribuido_em > $2 ORDER BY atribuido_em DESC LIMIT 5`, [p.id, atribDesde]);
  }
  const agora = (await db.q1('SELECT now() AS t')).t;
  res.set('Cache-Control', 'no-store').json({ v: `${r.m}.${r.l}.${r.k}.${r.g}.${r.a}`, m: Number(r.m), novas, atribuidas, agora });
}));

app.post('/api/academias', logado, soGestor, rota(async (req, res) => {
  const nome = String(req.body.nome || '').trim();
  if (!nome) throw new Erro(400, 'Informe o nome da academia');
  const config = L.normalizarConfig({ dados: { nome } });
  const pedido = limparHandle(req.body.handle);
  if (req.body.handle && pedido.length < 3) throw new Erro(400, 'O @ precisa ter pelo menos 3 letras ou números');
  if (pedido && await db.q1('SELECT 1 FROM academias WHERE handle = $1', [pedido])) throw new Erro(409, `O @${pedido} já está em uso. Escolha outro.`);
  const handle = pedido || await handleLivre(limparHandle(nome) || 'academia');
  const a = await db.q1(`INSERT INTO academias (parceiro_id, nome, instancia, webhook_token, config, handle)
    VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
  [req.parceiro.id, nome, `${slug(nome)}-${A.token(3)}`, A.token(24), config, handle]);
  res.status(201).json(semSegredos(a, req));
}));

app.get('/api/academias/:id', logado, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  res.json(semSegredos({ ...a, config: L.normalizarConfig(a.config), config_versao: versaoConfig(a.config) }, req));
}));

// Salva a configuração do assistente (o robô usa a partir da próxima mensagem).
app.put('/api/academias/:id', logado, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  const nova = L.normalizarConfig(req.body.config || {});
  // Chave do Gemini: "••••xxxx" significa "manter a atual"; vazio remove. Parceiro não mexe nisso.
  if (!ehAdmin(req) || String(nova.gemini_key || '').startsWith('••••')) nova.gemini_key = a.config?.gemini_key || '';
  if (!ehAdmin(req)) nova.webhook_url = a.config?.webhook_url || '';
  nova.respostas_rapidas = nova.respostas_rapidas
    .filter((r) => r && String(r.texto || '').trim())
    .slice(0, 60)
    .map((r) => ({ atalho: slug(r.atalho || r.texto).slice(0, 20), texto: String(r.texto).trim().slice(0, 1000) }));
  const ag = nova.agenda;
  ag.inicio = Math.min(23, Math.max(0, Number(ag.inicio) || 0));
  ag.fim = Math.min(24, Math.max(ag.inicio + 1, Number(ag.fim) || 0));
  ag.duracao = Math.min(240, Math.max(15, Number(ag.duracao) || 60));
  ag.dias = (ag.dias || []).map(Number).filter((d) => d >= 0 && d <= 6);
  ag.tipos = (ag.tipos || []).filter((t) => L.TIPOS[t]);
  nova.webhook_url = String(nova.webhook_url || '').trim();
  if (nova.webhook_url && ehAdmin(req) && nova.webhook_url !== a.config?.webhook_url) {
    try { nova.webhook_url = await conferirUrlExterna(nova.webhook_url); } catch (e) { throw new Erro(400, `Webhook de integração: ${e.message}`); }
  }
  const nome = String(req.body.nome || nova.dados.nome || a.nome).trim();
  if (req.body.versao && req.body.versao !== versaoConfig(a.config)) throw new Erro(409, MSG_CONFLITO);
  const r = await db.q1('UPDATE academias SET nome = $2, config = $3, atualizado_em = now() WHERE id = $1 AND config IS NOT DISTINCT FROM $4::jsonb RETURNING *',
    [a.id, nome, nova, a.config == null ? null : JSON.stringify(a.config)]);
  if (!r) throw new Erro(409, MSG_CONFLITO);
  res.json(semSegredos({ ...r, config_versao: versaoConfig(r.config) }, req));
}));

// Ativar / suspender (ex.: academia não pagou) — dados ficam guardados.
app.post('/api/academias/:id/status', logado, soGestor, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  const status = req.body.status;
  if (!['ativa', 'suspensa', 'configurando'].includes(status)) throw new Erro(400, 'Status inválido');
  const r = await db.q1('UPDATE academias SET status = $2, atualizado_em = now() WHERE id = $1 RETURNING *', [a.id, status]);
  res.json(semSegredos(r, req));
}));

// Excluir de vez (pede o nome da academia como confirmação).
app.delete('/api/academias/:id', logado, soGestor, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  if (String(req.body.confirmacao || '').trim() !== a.nome) throw new Erro(400, 'Digite o nome exato da academia para confirmar');
  await evo.apagar(a.instancia).catch(() => {});
  await db.q('DELETE FROM academias WHERE id = $1', [a.id]);
  res.json({ ok: true });
}));

// ---------- Nota fiscal da mensalidade (só admin) ----------
const nfse = require('./nfse');
const so = (s) => String(s || '').replace(/\D/g, '');

app.get('/api/academias/:id/notas', logado, soAdmin, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  const notas = await db.q('SELECT * FROM notas_fiscais WHERE academia_id = $1 ORDER BY criado_em DESC LIMIT 24', [a.id]);
  res.json({ ligado: nfse.ligado(), cobranca: a.cobranca || {}, notas });
}));

// Emite a nota do mês. O id mz-<academia>-<mês> garante uma nota por mês, mesmo clicando duas vezes.
app.post('/api/academias/:id/notas', logado, soAdmin, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  const t = req.body.tomador || {};
  const tomador = { documento: so(t.documento), nome: String(t.nome || '').trim().slice(0, 150), email: String(t.email || '').trim().slice(0, 80) };
  if (![11, 14].includes(tomador.documento.length)) throw new Erro(400, 'CPF ou CNPJ do cliente inválido');
  if (!tomador.nome) throw new Erro(400, 'Falta o nome ou razão social do cliente');
  const valorCentavos = Math.round(Number(String(req.body.valor || '').replace(',', '.')) * 100);
  if (!(valorCentavos > 0)) throw new Erro(400, 'Valor inválido');
  const mes = String(req.body.mes || '');
  let comp;
  try { comp = nfse.competencia(mes); } catch (e) { throw new Erro(400, e.message); }
  // Guarda os dados de cobrança para a próxima nota, mesmo com o emissor ainda desligado.
  await db.q('UPDATE academias SET cobranca = $2 WHERE id = $1', [a.id, { tomador, valor: valorCentavos / 100 }]);
  if (!nfse.ligado()) throw new Erro(503, 'Dados de cobrança salvos. O emissor de notas ainda não está ligado (falta a Cloudflare e o certificado A1).');

  const idEmissor = `mz-${a.id}-${mes}`;
  const ja = await db.q1('SELECT * FROM notas_fiscais WHERE id_emissor = $1', [idEmissor]);
  if (ja?.status === 'issued') return res.json(ja);
  if (ja && ja.valor_centavos !== valorCentavos) throw new Erro(409, 'Já existe uma nota deste mês com outro valor. Para corrigir, cancele no emissor e emita de novo.');
  const [ano, m] = mes.split('-');
  const { http, nota } = await nfse.emitir({
    id: idEmissor, competencia: comp, tomador, valorCentavos,
    descricao: `MeuZapi: assistente de atendimento no WhatsApp para academia, mensalidade de ${m}/${ano}.`,
  });
  if (http === 400 || http === 401 || http >= 500 || !nota.status) throw new Erro(502, `Emissor recusou o pedido: ${nota.error || `HTTP ${http}`}`);
  const r = await db.q1(`INSERT INTO notas_fiscais (academia_id, id_emissor, competencia, valor_centavos, status, numero, chave, links, erros)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      ON CONFLICT (id_emissor) DO UPDATE SET status = EXCLUDED.status, numero = EXCLUDED.numero, chave = EXCLUDED.chave,
        links = EXCLUDED.links, erros = EXCLUDED.erros, atualizado_em = now()
      RETURNING *`,
  [a.id, idEmissor, comp, valorCentavos, nota.status, nota.nfseNumber || null, nota.accessKey || null, nota.links || null, nota.errors ? JSON.stringify(nota.errors) : null]);
  res.status(http === 422 ? 422 : 200).json(r);
}));

// ---------- WhatsApp da academia ----------
app.get('/api/academias/:id/whatsapp', logado, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  try {
    const e = await evo.estado(a.instancia);
    res.json({ estado: e?.instance?.state || 'desconhecido' });
  } catch (e) {
    res.json({ estado: e.status === 404 ? 'nao_criada' : 'servidor_indisponivel', ...(ehAdmin(req) ? { erro: e.message } : {}) });
  }
}));

// Cria a instância (se preciso) e devolve o QR Code para a academia ler.
app.post('/api/academias/:id/whatsapp/conectar', logado, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  const webhook = `${urlPublica(req)}/api/whatsapp/webhook/${a.webhook_token}`;
  let estado;
  try {
    estado = (await evo.estado(a.instancia))?.instance?.state;
    await evo.atualizarWebhook(a.instancia, webhook).catch(() => {});
  } catch (e) {
    if (e.status !== 404) { console.error('[whatsapp conectar]', e.message); throw new Erro(502, ehAdmin(req) ? e.message : 'O servidor do WhatsApp não respondeu. Tente de novo em alguns minutos.'); }
    await evo.criarInstancia(a.instancia, webhook);
  }
  if (estado === 'open') return res.json({ estado: 'open' });
  const c = await evo.conectar(a.instancia);
  res.json({ estado: c?.base64 ? 'qrcode' : 'gerando', qrcode: c?.base64 || null, codigo_pareamento: c?.pairingCode || null });
}));

app.post('/api/academias/:id/whatsapp/desconectar', logado, soAdmin, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  await evo.desconectar(a.instancia).catch((e) => { console.error('[whatsapp desconectar]', e.message); throw new Erro(502, ehAdmin(req) ? e.message : 'O servidor do WhatsApp não respondeu. Tente de novo em alguns minutos.'); });
  res.json({ ok: true });
}));

// ---------- Testar o robô (não grava nada) ----------
// Limite simples por parceiro para não queimar a cota da IA (30 mensagens por minuto).
const usoTeste = new Map();
function limitarTeste(id) {
  const agora = Date.now();
  const u = (usoTeste.get(id) || []).filter((t) => agora - t < 60000);
  if (u.length >= 30) throw new Erro(429, 'Calma! Muitas mensagens de teste em 1 minuto. Espere um pouco.');
  u.push(agora);
  usoTeste.set(id, u);
}

app.post('/api/academias/:id/testar', logado, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  limitarTeste(req.parceiro.id);
  const historico = (Array.isArray(req.body.historico) ? req.body.historico : [])
    .filter((m) => m && typeof m.texto === 'string' && ['entrada', 'saida'].includes(m.direcao))
    .map((m) => ({ direcao: m.direcao, texto: m.texto.slice(0, 1000) }));
  if (!historico.length) throw new Erro(400, 'Escreva uma mensagem para testar');
  let rascunho = req.body.config;
  if (rascunho && (!ehAdmin(req) || String(rascunho.gemini_key || '').startsWith('••••'))) rascunho = { ...rascunho, gemini_key: a.config?.gemini_key };
  const r = await motor.simularConversa(a, rascunho, historico);
  if (!ehAdmin(req)) delete r.simulado;
  res.json(r);
}));

// ---------- Material da academia (base de conhecimento da IA) ----------
const LIMITE_DOCS = 20, LIMITE_TEXTO = 30000;
function lerDoc(body) {
  const titulo = String(body.titulo || '').trim().slice(0, 120);
  const conteudo = String(body.conteudo || '').trim();
  if (!titulo) throw new Erro(400, 'Dê um título ao material');
  if (!conteudo) throw new Erro(400, 'Cole o texto do material');
  if (conteudo.length > LIMITE_TEXTO) throw new Erro(400, `Texto muito grande: até ${LIMITE_TEXTO.toLocaleString('pt-BR')} caracteres por material. Divida em partes.`);
  return { titulo, conteudo };
}
async function gravarTrechos(c, academiaId, doc) {
  await c.query('DELETE FROM conhecimento_trechos WHERE doc_id = $1', [doc.id]);
  await c.query('INSERT INTO conhecimento_trechos (academia_id, doc_id, titulo, conteudo) SELECT $1, $2, $3, unnest($4::text[])',
    [academiaId, doc.id, doc.titulo, L.fatiar(doc.conteudo)]);
}
app.get('/api/academias/:id/conhecimento', logado, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  res.json(await db.q('SELECT id, titulo, conteudo, atualizado_em FROM conhecimento WHERE academia_id = $1 ORDER BY id', [a.id]));
}));
app.post('/api/academias/:id/conhecimento', logado, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  const d = lerDoc(req.body);
  const doc = await db.transacao(async (c) => {
    const { rows: [n] } = await c.query('SELECT count(*)::int AS n FROM conhecimento WHERE academia_id = $1', [a.id]);
    if (n.n >= LIMITE_DOCS) throw new Erro(400, `Limite de ${LIMITE_DOCS} materiais por academia`);
    const { rows: [doc] } = await c.query('INSERT INTO conhecimento (academia_id, titulo, conteudo) VALUES ($1, $2, $3) RETURNING *', [a.id, d.titulo, d.conteudo]);
    await gravarTrechos(c, a.id, doc);
    return doc;
  });
  res.status(201).json(doc);
}));
app.put('/api/academias/:id/conhecimento/:did', logado, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  const d = lerDoc(req.body);
  const doc = await db.transacao(async (c) => {
    const { rows: [doc] } = await c.query('UPDATE conhecimento SET titulo = $3, conteudo = $4, atualizado_em = now() WHERE id = $1 AND academia_id = $2 RETURNING *', [req.params.did, a.id, d.titulo, d.conteudo]);
    if (!doc) throw new Erro(404, 'Material não encontrado');
    await gravarTrechos(c, a.id, doc);
    return doc;
  });
  res.json(doc);
}));
app.delete('/api/academias/:id/conhecimento/:did', logado, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  const r = await db.q('DELETE FROM conhecimento WHERE id = $1 AND academia_id = $2 RETURNING id', [req.params.did, a.id]);
  if (!r.length) throw new Erro(404, 'Material não encontrado');
  res.json({ ok: true });
}));

// ---------- CRM ----------
app.get('/api/academias/:id/leads', logado, soConversas, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  res.json(await db.q(`SELECT l.*,
      (SELECT texto FROM mensagens m WHERE m.lead_id = l.id AND m.autor <> 'sistema' ORDER BY criado_em DESC, id DESC LIMIT 1) AS ultima_mensagem,
      (SELECT min(inicio) FROM agendamentos g WHERE g.lead_id = l.id AND g.status = 'confirmado' AND g.inicio > now()) AS proximo_agendamento,
      (SELECT nome FROM parceiros p WHERE p.id = l.atendente_id) AS atendente_nome
    FROM leads l WHERE l.academia_id = $1 ORDER BY l.atualizado_em DESC LIMIT 500`, [a.id]));
}));

async function meuLead(req, a) {
  const l = await db.q1('SELECT * FROM leads WHERE id = $1 AND academia_id = $2', [req.params.lid, a.id]);
  if (!l) throw new Erro(404, 'Contato não encontrado');
  return l;
}

app.get('/api/academias/:id/leads/:lid', logado, soConversas, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  const l = await meuLead(req, a);
  l.mensagens = await db.q(`SELECT * FROM (SELECT * FROM mensagens WHERE lead_id = $1 ORDER BY criado_em DESC, id DESC LIMIT 300) x
    ORDER BY criado_em, id`, [l.id]);
  l.agendamentos = await db.q('SELECT * FROM agendamentos WHERE lead_id = $1 ORDER BY inicio DESC', [l.id]);
  l.consultas = await db.q("SELECT * FROM consultas WHERE lead_id = $1 AND status = 'pendente' ORDER BY id DESC", [l.id]);
  res.json(l);
}));

// Exportar tudo de um contato (pedido do titular, LGPD art. 18)
app.get('/api/academias/:id/leads/:lid/exportar', logado, soConversas, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  const l = await meuLead(req, a);
  l.mensagens = await db.q('SELECT direcao, autor, texto, criado_em FROM mensagens WHERE lead_id = $1 ORDER BY criado_em, id', [l.id]);
  l.agendamentos = await db.q('SELECT * FROM agendamentos WHERE lead_id = $1 ORDER BY inicio', [l.id]);
  l.consultas = await db.q('SELECT * FROM consultas WHERE lead_id = $1 ORDER BY id', [l.id]);
  res.setHeader('Content-Disposition', `attachment; filename="contato-${l.id}.json"`);
  res.json({ academia: a.nome, exportado_em: new Date().toISOString(), contato: l });
}));

// Apagar um contato e tudo dele (mensagens, agendamentos e consultas saem em cascata)
app.delete('/api/academias/:id/leads/:lid', logado, soConversas, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  const l = await meuLead(req, a);
  await db.q('DELETE FROM leads WHERE id = $1 AND academia_id = $2', [l.id, a.id]);
  res.json({ ok: true });
}));

const ETAPAS = ['novo', 'em_atendimento', 'agendado', 'humano', 'ganho', 'perdido'];
app.patch('/api/academias/:id/leads/:lid', logado, soConversas, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  const l = await meuLead(req, a);
  const { etapa, bot_ativo, nome, objetivo, notas } = req.body;
  if (etapa != null && !ETAPAS.includes(etapa)) throw new Erro(400, 'Etapa inválida');
  if (Array.isArray(req.body.etiquetas)) {
    const etiquetas = [...new Set(req.body.etiquetas.map((e) => String(e).trim().replace(/\s+/g, ' ').slice(0, 24)).filter(Boolean))].slice(0, 10);
    await db.q('UPDATE leads SET etiquetas = $2, atualizado_em = now() WHERE id = $1', [l.id, etiquetas]);
  }
  if ('atendente_id' in req.body) {
    const novo = req.body.atendente_id == null ? null : Number(req.body.atendente_id);
    if (novo !== null && !(await atendentesDa(a, req.parceiro)).some((x) => x.id === novo)) throw new Erro(400, 'Essa pessoa não faz parte da equipe desta academia');
    if (novo !== (l.atendente_id ?? null)) {
      await db.q('UPDATE leads SET atendente_id = $2, atribuido_em = CASE WHEN $2::int IS NULL THEN NULL ELSE now() END, atualizado_em = now() WHERE id = $1', [l.id, novo]);
      const quem = novo ? (await db.q1('SELECT nome FROM parceiros WHERE id = $1', [novo])).nome : null;
      await db.q("INSERT INTO mensagens (academia_id, lead_id, direcao, autor, texto) VALUES ($1, $2, 'saida', 'sistema', $3)",
        [a.id, l.id, quem ? `📌 Conversa atribuída a ${quem} por ${req.parceiro.nome}` : `📌 Atribuição removida por ${req.parceiro.nome}`]);
    }
  }
  const r = await db.q1(`UPDATE leads SET etapa = COALESCE($2, etapa), bot_ativo = COALESCE($3, bot_ativo),
     pausado_em = CASE WHEN $3 IS NULL THEN pausado_em WHEN $3 THEN NULL ELSE now() END,
     nome = COALESCE($4, nome), objetivo = COALESCE($5, objetivo), notas = COALESCE($6, notas), atualizado_em = now() WHERE id = $1 RETURNING *`,
  [l.id, etapa ?? null, typeof bot_ativo === 'boolean' ? bot_ativo : null, nome ?? null, objetivo ?? null, typeof notas === 'string' ? notas.slice(0, 5000) : null]);
  if (bot_ativo === true && !l.bot_ativo) {
    await db.q('UPDATE leads SET resumo_equipe = NULL WHERE id = $1', [l.id]); // robô de volta: resumo antigo sai de cena
    r.resumo_equipe = null;
    await db.q("INSERT INTO mensagens (academia_id, lead_id, direcao, autor, texto) VALUES ($1, $2, 'saida', 'sistema', $3)",
      [a.id, l.id, `🤖 Robô reativado por ${req.parceiro.nome}`]);
    // Sai de "Precisa de humano" (se ninguém escolheu outra etapa) e responde o que ficou sem resposta
    if (etapa == null && r.etapa === 'humano') Object.assign(r, await db.q1("UPDATE leads SET etapa = 'em_atendimento' WHERE id = $1 RETURNING *", [l.id]));
    try {
      const ret = await motor.retomarConversa(a, l.id);
      r.respondeu = ret.status === 'respondida';
    } catch (e) {
      console.error('[retomar]', e.message);
      r.respondeu = false;
    }
  }
  if (etapa === 'ganho' && l.etapa !== 'ganho') await motor.emitirEvento(a, 'matriculou', { lead: { id: r.id, telefone: r.telefone, nome: r.nome } });
  res.json(r);
}));

// Quem pode receber conversas: só a equipe da própria academia (e o admin que está usando o painel)
async function atendentesDa(a, eu) {
  return db.q(`SELECT id, nome FROM parceiros WHERE ativo IS NOT FALSE AND (
      (papel = 'academia' AND academia_id = $1) OR (id = $2 AND papel = 'admin')) ORDER BY nome`, [a.id, eu?.id ?? -1]);
}
app.get('/api/academias/:id/atendentes', logado, soConversas, rota(async (req, res) => {
  res.json(await atendentesDa(await minhaAcademia(req), req.parceiro));
}));

// Atendente responde pelo painel -> chega no WhatsApp e o robô pausa nessa conversa.
app.post('/api/academias/:id/leads/:lid/enviar', logado, soConversas, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  const l = await meuLead(req, a);
  const texto = String(req.body.texto || '').trim();
  if (!texto) throw new Erro(400, 'Mensagem vazia');
  // id gerado no navegador: o mesmo envio repetido (clique duplo, rede que reenvia) não sai duas vezes
  const idEnvio = /^[A-Za-z0-9-]{8,64}$/.test(String(req.body.id_envio || '')) ? String(req.body.id_envio) : null;
  const [m] = await db.q(`INSERT INTO mensagens (academia_id, lead_id, direcao, autor, texto, id_envio) VALUES ($1, $2, 'saida', 'humano', $3, $4)
    ON CONFLICT (academia_id, id_envio) WHERE id_envio IS NOT NULL DO NOTHING RETURNING id`, [a.id, l.id, texto, idEnvio]);
  if (!m) return res.json({ ok: true, repetido: true });
  const pausar = () => db.q("UPDATE leads SET bot_ativo = false, pausado_em = now(), etapa = CASE WHEN etapa IN ('novo','em_atendimento') THEN 'humano' ELSE etapa END, atualizado_em = now() WHERE id = $1", [l.id]);
  try {
    await evo.enviarTexto(a.instancia, l.telefone, texto);
  } catch (e) {
    console.error('[envio painel]', e.message);
    if (e.incerto) {
      await db.q('UPDATE mensagens SET incerto = true WHERE id = $1', [m.id]);
      await pausar();
      throw new Erro(504, 'Não deu para confirmar se a mensagem chegou ao cliente. Confira no WhatsApp do celular antes de reenviar.');
    }
    await db.q('DELETE FROM mensagens WHERE id = $1', [m.id]);
    throw new Erro(502, motor.motivoFalhaEnvio(e));
  }
  await pausar();
  res.json({ ok: true });
}));

// Pedidos de horário esperando a equipe confirmar
app.get('/api/academias/:id/consultas', logado, soConversas, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  res.json(await db.q(`SELECT k.*, l.nome, l.telefone FROM consultas k JOIN leads l ON l.id = k.lead_id
    WHERE k.academia_id = $1 AND k.status = 'pendente' ORDER BY k.inicio`, [a.id]));
}));

app.post('/api/academias/:id/consultas/:cid/responder', logado, soConversas, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  const vaga = req.body.vaga === true;
  const personal = typeof req.body.personal === 'boolean' ? req.body.personal : null;
  try {
    res.json(await motor.responderConsulta(a, Number(req.params.cid), { vaga, personal }, req.parceiro.nome || 'Equipe'));
  } catch (e) {
    if (e.status) throw new Erro(e.status, e.message);
    throw e;
  }
}));

app.get('/api/academias/:id/agendamentos', logado, soConversas, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  res.json(await db.q(`SELECT g.*, l.nome, l.telefone FROM agendamentos g JOIN leads l ON l.id = g.lead_id
    WHERE g.academia_id = $1 AND g.inicio > now() - interval '7 days' ORDER BY g.inicio`, [a.id]));
}));

app.patch('/api/academias/:id/agendamentos/:gid', logado, soConversas, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  const status = req.body.status;
  if (!['confirmado', 'compareceu', 'faltou', 'cancelado'].includes(status)) throw new Erro(400, 'Status inválido');
  const g = await db.transacao(async (c) => {
    // Reconfirmar um horário usa a mesma trava do robô: nunca 2 pessoas no mesmo horário.
    await c.query('SELECT pg_advisory_xact_lock($1)', [a.id]);
    if (status === 'confirmado') {
      const { rows: [conflito] } = await c.query(`SELECT 1 FROM agendamentos o, agendamentos g
        WHERE g.id = $1 AND g.academia_id = $2 AND o.academia_id = g.academia_id AND o.id <> g.id
          AND o.status = 'confirmado' AND o.inicio < g.fim AND o.fim > g.inicio`, [req.params.gid, a.id]);
      if (conflito) throw new Erro(409, 'Esse horário já foi ocupado por outra pessoa');
    }
    const { rows: [r] } = await c.query('UPDATE agendamentos SET status = $3 WHERE id = $1 AND academia_id = $2 RETURNING *', [req.params.gid, a.id, status]);
    return r;
  });
  if (!g) throw new Erro(404, 'Agendamento não encontrado');
  res.json(g);
}));

// Exporta contatos em CSV (abre no Excel / Google Planilhas).
app.get('/api/academias/:id/exportar.csv', logado, soConversas, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  const rows = await db.q(`SELECT l.nome, l.telefone, l.objetivo, l.etapa, l.criado_em,
      (SELECT min(inicio) FROM agendamentos g WHERE g.lead_id = l.id AND g.status = 'confirmado') AS agendamento
    FROM leads l WHERE l.academia_id = $1 ORDER BY l.criado_em`, [a.id]);
  // Aspas + apóstrofo antes de = + - @ evitam que um nome vire fórmula no Excel
  const cel = (v) => `"${String(v ?? '').replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""')}"`;
  const linhas = [['Nome', 'Telefone', 'Objetivo', 'Etapa', 'Primeiro contato', 'Agendamento'].join(';'),
    ...rows.map((r) => [r.nome, r.telefone, r.objetivo, r.etapa, r.criado_em && L.fmt(new Date(r.criado_em)), r.agendamento && L.fmt(new Date(r.agendamento))].map(cel).join(';'))];
  res.set('Content-Type', 'text/csv; charset=utf-8').set('Content-Disposition', `attachment; filename="contatos-${slug(a.nome)}.csv"`);
  res.send('﻿' + linhas.join('\r\n'));
}));

// ---------- Entrada do WhatsApp (Evolution -> MeuZapi) ----------
app.post('/api/whatsapp/webhook/:token', rota(async (req, res) => {
  const a = await db.q1('SELECT * FROM academias WHERE webhook_token = $1', [req.params.token]);
  if (!a) return res.status(404).json({ erro: 'desconhecido' });
  const doCelular = L.extrairMensagemEvolution(req.body, true);
  if (doCelular) return res.json(await motor.registrarDoCelular(a, doCelular));
  const msg = L.extrairMensagemEvolution(req.body);
  if (!msg) return res.json({ ignorada: true });
  const r = await motor.processarEntrada(a, msg);
  res.json({ status: r.status, acao: r.acao, enviado: r.enviado });
}));

// ---------- Visão geral da academia (números + passos para ficar pronta) ----------
// Tempo de resposta (mediana, 7 dias) contado da 1ª mensagem de cada sequência do cliente,
// separado por quem respondeu primeiro (robô ou equipe), e quem está esperando a equipe agora.
async function metricasAtendimento(academiaId, comNomes) {
  const tempos = await db.q(`WITH m AS (
      SELECT id, lead_id, direcao, criado_em, lag(direcao) OVER (PARTITION BY lead_id ORDER BY criado_em, id) AS ant
      FROM mensagens WHERE academia_id = $1 AND autor <> 'sistema' AND criado_em > now() - interval '7 days'),
    ini AS (
      SELECT id, lead_id, criado_em, lead(criado_em) OVER (PARTITION BY lead_id ORDER BY criado_em, id) AS proxima
      FROM m WHERE direcao = 'entrada' AND ant IS DISTINCT FROM 'entrada')
    SELECT q.autor, count(*)::int AS n,
      percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM r.criado_em - i.criado_em)) AS mediana_s
    FROM ini i CROSS JOIN (VALUES ('ia'), ('humano')) q(autor) CROSS JOIN LATERAL (
      SELECT criado_em FROM mensagens x WHERE x.lead_id = i.lead_id AND x.direcao = 'saida' AND x.autor = q.autor AND coalesce(x.motivo, '') NOT LIKE 'lembrete%'
        AND (x.criado_em, x.id) > (i.criado_em, i.id) AND (i.proxima IS NULL OR x.criado_em < i.proxima)
      ORDER BY x.criado_em, x.id LIMIT 1) r
    GROUP BY q.autor`, [academiaId]);
  const de = (autor) => tempos.find((t) => t.autor === autor);
  // Esperando a equipe: robô pausado e nenhum humano respondeu depois da última mensagem do cliente
  const esperando = await db.q(`SELECT l.id, l.nome, l.telefone, e.criado_em AS desde
    FROM leads l CROSS JOIN LATERAL (
      SELECT id, criado_em FROM mensagens x WHERE x.lead_id = l.id AND x.direcao = 'entrada' ORDER BY x.criado_em DESC, x.id DESC LIMIT 1) e
    WHERE l.academia_id = $1 AND NOT l.bot_ativo AND l.etapa NOT IN ('ganho', 'perdido')
      AND NOT EXISTS (SELECT 1 FROM mensagens h WHERE h.lead_id = l.id AND h.autor = 'humano' AND (h.criado_em, h.id) > (e.criado_em, e.id))
    ORDER BY e.criado_em LIMIT 6`, [academiaId]);
  return {
    robo: de('ia') ? { mediana_s: Math.round(de('ia').mediana_s), n: de('ia').n } : null,
    equipe: de('humano') ? { mediana_s: Math.round(de('humano').mediana_s), n: de('humano').n } : null,
    esperando_total: esperando.length,
    esperando: comNomes ? esperando : [],
  };
}

app.get('/api/academias/:id/resumo', logado, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  const n = await db.q1(`SELECT
      (SELECT count(*)::int FROM leads WHERE academia_id = $1) AS contatos,
      (SELECT count(*)::int FROM leads WHERE academia_id = $1 AND criado_em > now() - interval '7 days') AS contatos_7d,
      (SELECT count(DISTINCT lead_id)::int FROM mensagens WHERE academia_id = $1 AND direcao = 'entrada' AND criado_em > date_trunc('day', now() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo') AS conversas_hoje,
      (SELECT count(*)::int FROM leads WHERE academia_id = $1 AND etapa = 'humano') AS precisa_humano,
      (SELECT count(*)::int FROM consultas WHERE academia_id = $1 AND status = 'pendente') AS consultas_pendentes,
      (SELECT count(*)::int FROM agendamentos WHERE academia_id = $1 AND status = 'confirmado' AND inicio > now()) AS agendados,
      (SELECT count(*)::int FROM agendamentos WHERE academia_id = $1 AND status = 'compareceu' AND inicio > now() - interval '30 days') AS compareceram_30d,
      (SELECT count(*)::int FROM leads WHERE academia_id = $1 AND etapa = 'ganho' AND atualizado_em > now() - interval '30 days') AS matriculas_30d,
      (SELECT count(*)::int FROM mensagens WHERE academia_id = $1 AND autor = 'ia' AND criado_em > now() - interval '7 days') AS respostas_ia_7d`, [a.id]);
  const c = L.normalizarConfig(a.config);
  let whatsapp = 'desconhecido';
  try { whatsapp = (await evo.estado(a.instancia))?.instance?.state || 'desconhecido'; } catch (e) { whatsapp = e.status === 404 ? 'nao_criada' : 'servidor_indisponivel'; }
  res.json({
    numeros: n,
    passos: {
      dados: !!(c.dados.endereco && c.dados.funcionamento),
      precos: c.planos.some((p) => p && p.nome),
      perguntas: c.faq.filter((f) => f && f.pergunta && f.resposta).length >= 3,
      whatsapp: whatsapp === 'open',
      robo: a.status === 'ativa',
      equipe: !!(await db.q1("SELECT 1 FROM parceiros WHERE academia_id = $1 AND papel = 'academia' AND ativo", [a.id])),
    },
    whatsapp,
    atendimento: await metricasAtendimento(a.id, podeVerConversas(req)),
  });
}));

// ---------- Credenciamento de parceiros (portal público) ----------
app.post('/api/credenciamento', rota(async (req, res) => {
  const b = req.body || {};
  const txt = (v, max = 200) => String(v || '').trim().slice(0, max);
  const pedido = { nome: txt(b.nome), email: txt(b.email).toLowerCase(), telefone: txt(b.telefone, 30), empresa: txt(b.empresa), cidade: txt(b.cidade), carteira: txt(b.carteira, 50), mensagem: txt(b.mensagem, 2000) };
  if (b.aceite !== 'sim' && b.aceite !== true) throw new Erro(400, 'Para enviar, aceite os Termos de Uso e a Política de Privacidade');
  if (txt(b.site)) return res.json({ ok: true }); // campo-isca: robôs de spam preenchem, pessoas não veem
  if (!pedido.nome || !/^\S+@\S+\.\S+$/.test(pedido.email) || pedido.telefone.replace(/\D/g, '').length < 10) throw new Erro(400, 'Preencha nome, e-mail e WhatsApp com DDD');
  const chave = [`cred:${req.ip}`];
  if (await travado(chave)) throw new Erro(429, 'Recebemos vários pedidos deste local. Tente de novo mais tarde.');
  await registrarFalha(chave); // conta como uso (máx. 8 pedidos a cada 15 min por IP)
  const ja = await db.q1("SELECT id FROM credenciamentos WHERE email = $1 AND status = 'pendente'", [pedido.email]);
  if (!ja) {
    await db.q(`INSERT INTO credenciamentos (nome, email, telefone, empresa, cidade, carteira, mensagem, aceite_em) VALUES ($1,$2,$3,$4,$5,$6,$7,now())`,
      [pedido.nome, pedido.email, pedido.telefone, pedido.empresa, pedido.cidade, pedido.carteira, pedido.mensagem]);
  }
  res.status(201).json({ ok: true });
}));

app.get('/api/credenciamentos', logado, soAdmin, rota(async (_req, res) => {
  res.json(await db.q("SELECT * FROM credenciamentos ORDER BY (status = 'pendente') DESC, criado_em DESC LIMIT 200"));
}));

app.post('/api/credenciamentos/:cid/:acao', logado, soAdmin, rota(async (req, res) => {
  const c = await db.q1('SELECT * FROM credenciamentos WHERE id = $1', [req.params.cid]);
  if (!c) throw new Erro(404, 'Pedido não encontrado');
  if (c.status !== 'pendente') throw new Erro(409, 'Esse pedido já foi respondido');
  if (req.params.acao === 'recusar') {
    await db.q("UPDATE credenciamentos SET status = 'recusado' WHERE id = $1", [c.id]);
    return res.json({ ok: true });
  }
  if (req.params.acao !== 'aprovar') throw new Erro(400, 'Ação inválida');
  const senha = A.token(9);
  const p = await db.q1('INSERT INTO parceiros (nome, email, senha_hash, termos_aceitos_em) VALUES ($1, $2, $3, $4) ON CONFLICT (email) DO NOTHING RETURNING id, nome, email',
    [c.nome, c.email, await A.hashSenha(senha), c.aceite_em]);
  if (!p) throw new Erro(409, 'Já existe um parceiro com esse e-mail');
  await db.q("UPDATE credenciamentos SET status = 'aprovado', parceiro_id = $2 WHERE id = $1", [c.id, p.id]);
  res.json({ ...p, senha_inicial: senha, telefone: c.telefone });
}));

// ---------- Academias que pedem a MeuZapi pelo site (/solicitar) ----------
const { proporPreco, FAIXAS_MSG } = require('./proposta');
const STATUS_SOLIC = ['nova', 'em_contato', 'proposta_enviada', 'fechou', 'perdida'];
const sinais = require('./sinais'); // ponte para Meta Ads e Google Ads (desligada até ter os IDs)

app.post('/api/solicitacao', rota(async (req, res) => {
  const b = req.body || {};
  const txt = (v, max = 200) => String(v || '').trim().slice(0, max);
  const num = (v, min, max) => Math.min(max, Math.max(min, parseInt(v, 10) || min));
  if (b.aceite !== 'sim' && b.aceite !== true) throw new Erro(400, 'Para enviar, aceite os Termos de Uso e a Política de Privacidade');
  if (txt(b.site)) return res.json({ ok: true }); // campo-isca
  const s = {
    academia: txt(b.academia, 120), responsavel: txt(b.responsavel, 120), email: txt(b.email, 200).toLowerCase(), whatsapp: txt(b.whatsapp, 30), cidade: txt(b.cidade, 80),
    instagram: limparHandle(b.instagram), alunos: num(b.alunos, 0, 100000), atendentes: num(b.atendentes, 1, 500), unidades: num(b.unidades, 1, 200),
    mensagens_dia: FAIXAS_MSG[b.mensagens_dia] ? b.mensagens_dia : null, mensagem: txt(b.mensagem, 2000),
  };
  if (!s.academia || s.whatsapp.replace(/\D/g, '').length < 10) throw new Erro(400, 'Preencha o nome da academia e o WhatsApp com DDD');
  if (s.responsavel.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.email)) throw new Erro(400, 'Preencha seu nome e um e-mail válido');
  const chave = [`solic:${req.ip}`];
  if (await travado(chave)) throw new Erro(429, 'Recebemos vários pedidos deste local. Tente de novo mais tarde.');
  await registrarFalha(chave);
  const ja = await db.q1("SELECT id FROM solicitacoes WHERE regexp_replace(whatsapp, '\\D', '', 'g') = $1 AND status = 'nova'", [s.whatsapp.replace(/\D/g, '')]);
  if (!ja) {
    const campos = [s.academia, s.responsavel, s.whatsapp, s.cidade, s.instagram, s.alunos, s.atendentes, s.unidades, s.mensagens_dia, s.mensagem];
    const COLS = 'academia, responsavel, whatsapp, cidade, instagram, alunos, atendentes, unidades, mensagens_dia, mensagem';
    // Coluna email vem da migração 2026-12-31: sem ela, grava como antes (o e-mail fica fora até aplicar)
    const novo = await db.q1(`INSERT INTO solicitacoes (${COLS}, email, aceite_em) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,now()) RETURNING *`, [...campos, s.email])
      .catch((e) => { if (e.code !== '42703') throw e; return db.q1(`INSERT INTO solicitacoes (${COLS}, aceite_em) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,now()) RETURNING *`, campos); });
    // Origem do lead + evento Lead (ponte desligada = simulação). Caixa opcional, separada dos Termos: sem ela, contato não sai nem em hash.
    await sinais.aoLead(req, { ...novo, email: s.email }, b.sinal, b.contato_anuncios === 'sim' || b.contato_anuncios === true);
  }
  res.status(201).json({ ok: true });
}));

app.get('/api/solicitacoes', logado, soAdmin, rota(async (_req, res) => {
  const ss = await db.q("SELECT * FROM solicitacoes ORDER BY (status IN ('nova','em_contato','proposta_enviada')) DESC, criado_em DESC LIMIT 300");
  res.json(ss.map((s) => ({ ...s, proposta: proporPreco(s) })));
}));

app.patch('/api/solicitacoes/:sid', logado, soAdmin, rota(async (req, res) => {
  const b = req.body || {};
  if (!/^\d+$/.test(req.params.sid)) throw new Erro(404, 'Pedido não encontrado');
  if (b.status !== undefined && !STATUS_SOLIC.includes(b.status)) throw new Erro(400, 'Situação inválida');
  const preco = b.preco_final === undefined ? undefined : b.preco_final === null || b.preco_final === '' ? null : parseInt(b.preco_final, 10);
  if (preco !== undefined && preco !== null && !(preco >= 97)) throw new Erro(400, 'O valor mínimo é R$ 97 por mês');
  const s = await db.q1(`UPDATE solicitacoes SET status = COALESCE($2, status),
      preco_final = CASE WHEN $3::boolean THEN $4::int ELSE preco_final END,
      notas = CASE WHEN $5::boolean THEN $6 ELSE notas END WHERE id = $1 RETURNING *`,
    [req.params.sid, b.status ?? null, preco !== undefined, preco ?? null, b.notas !== undefined, String(b.notas ?? '').slice(0, 4000)]);
  if (!s) throw new Erro(404, 'Pedido não encontrado');
  // Etapas que viram sinal offline para o anúncio (lead qualificado; cliente com valor). Colunas da migração 2026-12-31.
  const qualif = b.qualificado === true || b.status === 'proposta_enviada' || s.status === 'fechou';
  // Toda mudança do admin conta como contato (prazo de 12 meses da Política, src/ponte.js limparContatos)
  const datas = await db.q1(`UPDATE solicitacoes SET ultimo_contato_em = now(), qualificado_em = CASE WHEN $2 THEN coalesce(qualificado_em, now()) WHEN $3 THEN NULL ELSE qualificado_em END,
      fechou_em = CASE WHEN status = 'fechou' THEN coalesce(fechou_em, now()) ELSE fechou_em END WHERE id = $1 RETURNING email, qualificado_em, fechou_em`, [s.id, qualif, b.qualificado === false])
    .catch((e) => { if (e.code === '42703') return {}; throw e; });
  Object.assign(s, datas);
  if (qualif) await sinais.aoEtapa(s, 'LeadQualificado');
  // Cliente só sai com o valor final digitado: o mesmo evento não sai duas vezes, então valor sugerido ficaria para sempre
  if (s.status === 'fechou' && s.preco_final) await sinais.aoEtapa(s, 'Purchase', s.preco_final);
  res.json({ ...s, proposta: proporPreco(s) });
}));

// Trocar o @ da academia (só parceiro responsável ou admin)
app.patch('/api/academias/:id/handle', logado, soGestor, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  const h = limparHandle(req.body.handle);
  if (h.length < 3) throw new Erro(400, 'O @ precisa ter pelo menos 3 letras ou números');
  if (await db.q1('SELECT 1 FROM academias WHERE handle = $1 AND id <> $2', [h, a.id])) throw new Erro(409, `O @${h} já está em uso. Escolha outro.`);
  const r = await db.q1('UPDATE academias SET handle = $2, atualizado_em = now() WHERE id = $1 RETURNING *', [a.id, h]);
  res.json(semSegredos(r, req));
}));

// Público: página da academia em /@handle (só nome, nada sensível)
app.get('/api/publico/academia/:handle', rota(async (req, res) => {
  const a = await db.q1('SELECT nome, handle, status FROM academias WHERE handle = $1', [limparHandle(req.params.handle)]);
  if (!a) throw new Erro(404, 'Academia não encontrada');
  res.json({ nome: a.nome, handle: a.handle, ativa: a.status === 'ativa' });
}));

// ---------- Equipe da academia (link de convite próprio) ----------
app.get('/api/academias/:id/equipe', logado, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  const membros = await db.q("SELECT id, nome, email, ativo, criado_em FROM parceiros WHERE academia_id = $1 AND papel = 'academia' ORDER BY criado_em", [a.id]);
  const convites = await db.q('SELECT token, nome, email, criado_em, expira_em FROM convites WHERE academia_id = $1 AND usado_em IS NULL AND expira_em > now() ORDER BY criado_em DESC', [a.id]);
  res.json({ membros, convites: convites.map((c) => ({ ...c, link: `${urlPublica(req)}/convite/${c.token}` })) });
}));

app.post('/api/academias/:id/convites', logado, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  const nome = String(req.body.nome || '').trim().slice(0, 120);
  const email = String(req.body.email || '').trim().toLowerCase().slice(0, 200);
  if (!nome || !/^\S+@\S+\.\S+$/.test(email)) throw new Erro(400, 'Informe nome e e-mail de quem vai atender');
  if (await db.q1('SELECT 1 FROM parceiros WHERE email = $1', [email])) throw new Erro(409, 'Esse e-mail já tem acesso à MeuZapi');
  const token = A.token(24);
  await db.q('INSERT INTO convites (token, academia_id, nome, email, criado_por) VALUES ($1, $2, $3, $4, $5)', [token, a.id, nome, email, req.parceiro.id]);
  res.status(201).json({ link: `${urlPublica(req)}/convite/${token}`, nome, email, academia: a.nome });
}));

app.delete('/api/academias/:id/convites/:token', logado, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  await db.q('DELETE FROM convites WHERE token = $1 AND academia_id = $2', [req.params.token, a.id]);
  res.json({ ok: true });
}));

app.patch('/api/academias/:id/equipe/:uid', logado, soAdmin, rota(async (req, res) => {
  const a = await minhaAcademia(req);
  if (Number(req.params.uid) === req.parceiro.id) throw new Erro(400, 'Você não pode tirar o próprio acesso');
  const m = await db.q1("UPDATE parceiros SET ativo = $3 WHERE id = $1 AND academia_id = $2 AND papel = 'academia' RETURNING id, nome, ativo", [req.params.uid, a.id, !!req.body.ativo]);
  if (!m) throw new Erro(404, 'Pessoa não encontrada');
  res.json(m);
}));

// Público: quem recebeu o link vê de qual academia é e cria a senha
async function conviteValido(token) {
  const c = await db.q1(`SELECT c.*, a.nome AS academia FROM convites c JOIN academias a ON a.id = c.academia_id
    WHERE c.token = $1 AND c.usado_em IS NULL AND c.expira_em > now()`, [String(token || '')]);
  if (!c) throw new Erro(404, 'Este convite não vale mais. Peça um link novo para quem te convidou.');
  return c;
}
app.get('/api/convites/:token', rota(async (req, res) => {
  const c = await conviteValido(req.params.token);
  res.json({ nome: c.nome, email: c.email, academia: c.academia });
}));
app.post('/api/convites/:token', rota(async (req, res) => {
  const c = await conviteValido(req.params.token);
  const senha = String(req.body.senha || '');
  if (senha.length < 8) throw new Erro(400, 'A senha precisa ter pelo menos 8 caracteres');
  if (req.body.aceite !== true) throw new Erro(400, 'Para criar o acesso, aceite os Termos de Uso e a Política de Privacidade');
  const nome = String(req.body.nome || c.nome).trim().slice(0, 120) || c.nome;
  const p = await db.transacao(async (cx) => {
    const { rows: [usado] } = await cx.query('UPDATE convites SET usado_em = now() WHERE token = $1 AND usado_em IS NULL RETURNING token', [c.token]);
    if (!usado) throw new Erro(409, 'Este convite já foi usado');
    const { rows: [novo] } = await cx.query(`INSERT INTO parceiros (nome, email, senha_hash, papel, academia_id, termos_aceitos_em) VALUES ($1, $2, $3, 'academia', $4, now())
      ON CONFLICT (email) DO NOTHING RETURNING id, nome, email, papel, senha_hash`, [nome, c.email, await A.hashSenha(senha), c.academia_id]);
    if (!novo) throw new Erro(409, 'Esse e-mail já tem acesso à MeuZapi. Use o login normal.');
    return novo;
  });
  A.criarSessao(res, p, req);
  res.status(201).json({ ok: true });
}));

// ---------- Relatório do parceiro: quantas academias, quais e qual está com problema ----------
app.get('/api/relatorio', logado, soGestor, rota(async (req, res) => {
  const admin = req.parceiro.papel === 'admin';
  const rows = await db.q(`SELECT a.id, a.nome, a.handle, a.status, a.config, a.instancia, p.nome AS parceiro_nome,
      (SELECT count(*)::int FROM parceiros u WHERE u.academia_id = a.id AND u.papel = 'academia' AND u.ativo) AS equipe,
      (SELECT count(*)::int FROM mensagens m WHERE m.academia_id = a.id AND m.direcao = 'entrada' AND m.criado_em > now() - interval '7 days') AS mensagens_7d,
      (SELECT count(*)::int FROM leads l WHERE l.academia_id = a.id AND l.criado_em > now() - interval '30 days') AS contatos_30d,
      (SELECT count(*)::int FROM agendamentos g WHERE g.academia_id = a.id AND g.criado_em > now() - interval '30 days') AS agendamentos_30d,
      (SELECT count(*)::int FROM leads l WHERE l.academia_id = a.id AND l.etapa = 'humano') AS esperando,
      (SELECT count(*)::int FROM mensagens m WHERE m.academia_id = a.id AND m.autor = 'sistema' AND m.texto LIKE '⚠️%' AND m.criado_em > now() - interval '24 hours') AS falhas_envio_24h,
      (SELECT count(*)::int FROM mensagens m WHERE m.academia_id = a.id AND m.autor = 'ia' AND m.motivo LIKE 'IA %' AND m.criado_em > now() - interval '24 hours') AS falhas_ia_24h,
      (SELECT max(criado_em) FROM mensagens m WHERE m.academia_id = a.id) AS ultima_atividade
    FROM academias a JOIN parceiros p ON p.id = a.parceiro_id
    WHERE $1 OR a.parceiro_id = $2 ORDER BY a.nome`, [admin, req.parceiro.id]);
  // Estado do WhatsApp de cada academia (em paralelo, sem travar se a VPS estiver fora)
  const estados = await Promise.all(rows.map((a) => evo.estado(a.instancia).then((e) => e?.instance?.state || 'desconhecido', (e) => (e.status === 404 ? 'nao_criada' : 'servidor_indisponivel'))));
  const academias = rows.map((a, i) => {
    const c = L.normalizarConfig(a.config);
    const problemas = [];
    const w = estados[i];
    if (a.status === 'suspensa') problemas.push({ nivel: 'info', texto: 'Academia suspensa' });
    else {
      if (w === 'servidor_indisponivel') problemas.push({ nivel: 'erro', texto: 'Servidor do WhatsApp fora do ar' });
      else if (w !== 'open') problemas.push({ nivel: 'erro', texto: 'WhatsApp desconectado' });
      if (a.status !== 'ativa') problemas.push({ nivel: 'aviso', texto: 'Robô desligado' });
      if (a.falhas_envio_24h) problemas.push({ nivel: 'erro', texto: `${a.falhas_envio_24h} resposta(s) não entregue(s) em 24h` });
      if (a.falhas_ia_24h) problemas.push({ nivel: 'aviso', texto: `IA indisponível ${a.falhas_ia_24h} vez(es) em 24h` });
      if (!c.planos.some((p) => p && p.nome) || !c.dados.endereco) problemas.push({ nivel: 'aviso', texto: 'Configuração incompleta' });
      if (!a.equipe) problemas.push({ nivel: 'aviso', texto: 'Nenhuma pessoa da equipe com acesso' });
    }
    const { config, instancia, ...resto } = a;
    return { ...resto, whatsapp: w, problemas, situacao: a.status === 'suspensa' ? 'suspensa' : problemas.some((p) => p.nivel === 'erro') ? 'erro' : problemas.some((p) => p.nivel === 'aviso') ? 'atencao' : 'ok' };
  });
  res.json({
    totais: {
      academias: academias.length,
      ok: academias.filter((a) => a.situacao === 'ok').length,
      atencao: academias.filter((a) => a.situacao === 'atencao').length,
      erro: academias.filter((a) => a.situacao === 'erro').length,
      mensagens_7d: academias.reduce((s, a) => s + a.mensagens_7d, 0),
      agendamentos_30d: academias.reduce((s, a) => s + a.agendamentos_30d, 0),
    },
    academias,
  });
}));

// ---------- VPS avisa o endereço atual do túnel ----------
app.post('/api/infra/endereco', rota(async (req, res) => {
  if (!A.chaveIgual(req.get('x-infra-key'), process.env.INFRA_KEY)) throw new Erro(401, 'chave inválida');
  const url = String(req.body.url || '').toLowerCase();
  // Só aceita o túnel da Cloudflare (ou hosts listados em INFRA_HOSTS, para túnel com domínio próprio)
  const permitidos = String(process.env.INFRA_HOSTS || '').split(',').map((h) => h.trim().toLowerCase()).filter(Boolean);
  const m = /^https:\/\/([a-z0-9.-]+)$/.exec(url);
  if (!m || !(m[1].endsWith('.trycloudflare.com') || permitidos.includes(m[1]))) throw new Erro(400, 'url inválida');
  await db.salvarAjuste('evolution_url', url);
  await db.salvarAjuste('n8n_url', url); // o mesmo túnel encaminha /n8n/webhook/* para o n8n
  res.json({ ok: true });
}));

// ---------- VPS dispara os lembretes da aula (a cada 10 min) ----------
app.post('/api/infra/lembretes', rota(async (req, res) => {
  if (!A.chaveIgual(req.get('x-infra-key'), process.env.INFRA_KEY)) throw new Erro(401, 'chave inválida');
  res.json(await motor.enviarLembretes());
}));

// ---------- Painel (arquivos estáticos) ----------
// ---------- MeuZapi XP (app web do aluno) ----------
const xp = require('./xp');
xp.montar(app, { rota, Erro, travado, registrarFalha, passaNaCatraca, logado, soConversas, soAdmin, minhaAcademia });
require('./rastro').montar(app, { rota, Erro, logado, soAdmin, soConversas, minhaAcademia, passaNaCatraca });
sinais.montar(app, { rota, Erro, logado, soAdmin, passaNaCatraca });
require('./espelho').montar(app, { rota, Erro, logado, soAdmin }); // painel espelho dos Gerenciadores (só admin)
require('./qualificacao').montar(app, { rota, Erro, logado, soAdmin }); // desfazer a qualificação automática (só admin)
// Páginas do app do aluno com o nome do app (XP_NOME) já aplicado
const paginasXP = {};
const nomeHtml = xp.APP.nome.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// Logo "gymates": dois anéis entrelaçados (você e seu parceiro de treino, ou as anilhas vistas de lado)
const marcaHtml = /^gymates$/i.test(xp.APP.nome)
  ? '<span class="marca-txt" aria-label="Gymates"><svg viewBox="88 138 336 236" aria-hidden="true"><defs><linearGradient id="mg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#22C55E"/><stop offset="1" stop-color="#A3E635"/></linearGradient><clipPath id="mcima"><rect x="0" y="0" width="512" height="256"/></clipPath><clipPath id="mbaixo"><rect x="0" y="256" width="512" height="256"/></clipPath><mask id="mmD" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512"><rect width="512" height="512" fill="#fff"/><circle cx="206" cy="256" r="92" fill="none" stroke="#000" stroke-width="64" clip-path="url(#mcima)"/></mask><mask id="mmE" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512"><rect width="512" height="512" fill="#fff"/><circle cx="306" cy="256" r="92" fill="none" stroke="#000" stroke-width="64" clip-path="url(#mbaixo)"/></mask></defs><circle cx="206" cy="256" r="92" fill="none" stroke="url(#mg)" stroke-width="44" mask="url(#mmE)"/><circle cx="306" cy="256" r="92" fill="none" stroke="#F5B83D" stroke-width="44" mask="url(#mmD)"/></svg>gymates</span>'
  : nomeHtml;
// ?v= vira o hash do conteúdo de cada arquivo: com isso /xp/*.js|css pode ter cache de 1 ano (vercel.json)
// e qualquer mudança no arquivo muda o endereço sozinha. Se o arquivo não for achado, mantém o ?v= do HTML.
const hashXP = {};
function versaoXP(arquivo) {
  if (!(arquivo in hashXP)) {
    try { hashXP[arquivo] = require('crypto').createHash('sha1').update(fs.readFileSync(path.join(__dirname, '..', 'public', arquivo))).digest('hex').slice(0, 10); }
    catch { hashXP[arquivo] = null; }
  }
  return hashXP[arquivo];
}
function paginaXP(nome) {
  if (!paginasXP[nome]) {
    paginasXP[nome] = fs.readFileSync(path.join(__dirname, 'xp-paginas', `${nome}.html`), 'utf8').replaceAll('{{MARCA}}', marcaHtml).replaceAll('{{APP}}', nomeHtml)
      .replace(/(\/xp\/[\w-]+\.(?:js|css))\?v=\w+/g, (tudo, arq) => (versaoXP(arq) ? `${arq}?v=${versaoXP(arq)}` : tudo))
      .replace('</body>', '<script src="/rastro.js" data-area="xp" defer></script>\n</body>'); // analytics próprio (src/rastro.js). Gymates fora da ponte de anúncios (jurídico 31/12)
  }
  return paginasXP[nome];
}
app.get(/^\/xp(\/[a-z-]*)?\/?$/, (req, res) => {
  const pagina = { '/xp/inicio': 'inicio', '/xp/entrar': 'entrar', '/xp/criar-conta': 'criar-conta' }[req.path.replace(/\/$/, '')] || 'index';
  res.type('html').set('Cache-Control', 'no-cache').send(paginaXP(pagina));
});
app.get('/xp/app.webmanifest', (_req, res) => {
  res.type('application/manifest+json').set('Cache-Control', 'public, max-age=3600').json({
    id: '/xp', name: xp.APP.nome, short_name: xp.APP.nome.slice(0, 12), description: 'Feed, treino, ranking e desafios da sua academia.',
    start_url: '/xp', scope: '/xp', display: 'standalone', display_override: ['standalone', 'minimal-ui'], orientation: 'portrait',
    background_color: '#000000', theme_color: '#000000', lang: 'pt-BR', dir: 'ltr', categories: ['health', 'fitness', 'social'],
    icons: [
      { src: '/xp/icone-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/xp/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/xp/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Treino de hoje', short_name: 'Treino', url: '/xp#treino', icons: [{ src: '/xp/icone-192.png', sizes: '192x192' }] },
      { name: 'Ranking', url: '/xp#ranking', icons: [{ src: '/xp/icone-192.png', sizes: '192x192' }] },
    ],
  });
});
app.get('/favicon.ico', (_req, res) => res.redirect(301, '/logo.svg'));
app.get(/^\/@[A-Za-z0-9._-]+\/?$/, (_req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'academia.html')));
app.get('/convite/:token', (_req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'convite.html')));
app.use(require('./equipe')(logado, Erro));
app.use(express.static(path.join(__dirname, '..', 'public'), { extensions: ['html'] }));

// Erros
app.use('/api', (_req, _res, next) => next(new Erro(404, 'Rota não encontrada')));
app.use((err, _req, res, _next) => {
  const status = err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
  if (status >= 500) console.error(err);
  res.status(status).json({ erro: status >= 500 && !err.status ? 'Erro interno. Tente de novo em instantes' : err.message });
});

module.exports = app;
