// Gymates: foto de perfil, selo de verificado e perfil comercial da academia.
const db = require('./db');
const A = require('./auth');

// Quem eu posso ver (e seguir): da minha academia, de outra com post na comunidade geral, ou quem já me segue / eu sigo.
// $1 = perfil, $2 = minha academia, $3 = eu
const VISIVEL = `x.ativo AND (x.academia_id = $2 OR (ac.xp_ativo AND (EXISTS (SELECT 1 FROM xp_posts p WHERE p.aluno_id = x.id AND p.publico AND NOT p.oculto)
  OR EXISTS (SELECT 1 FROM xp_seguir sg WHERE (sg.seguidor_id = x.id AND sg.seguido_id = $3) OR (sg.seguidor_id = $3 AND sg.seguido_id = x.id)))))`;

// Contadores do perfil e se eu já sigo essa pessoa
async function rede(id, euId) {
  return db.q1(`SELECT (SELECT count(*)::int FROM xp_seguir s JOIN xp_alunos x ON x.id = s.seguidor_id WHERE s.seguido_id = $1 AND x.ativo) AS seguidores,
      (SELECT count(*)::int FROM xp_seguir s JOIN xp_alunos x ON x.id = s.seguido_id WHERE s.seguidor_id = $1 AND x.ativo) AS seguindo,
      EXISTS (SELECT 1 FROM xp_seguir WHERE seguidor_id = $2 AND seguido_id = $1) AS eu_sigo`, [id, euId]);
}

// Senha provisória fácil de ditar/digitar (sem 0/O, 1/l/I)
function senhaProvisoria() {
  const alfa = 'abcdefghjkmnpqrstuvwxyz23456789';
  return Array.from(require('crypto').randomBytes(10), (b) => alfa[b % alfa.length]).join('');
}

function montar(app, { rota, Erro, aluno, logado, soConversas, minhaAcademia, passaNaCatraca, porMinutoIp, COOKIE }) {
  // ---------- Esqueci minha senha (sem e-mail): o pedido vai para o painel ----------
  app.post('/api/xp/esqueci', rota(async (req, res) => {
    if (!passaNaCatraca(`xp:${req.ip}`, porMinutoIp())) throw new Erro(429, 'Muitas tentativas seguidas. Espere 1 minuto.');
    const email = String(req.body.email || '').trim().toLowerCase().slice(0, 200);
    let tel = String(req.body.whatsapp || '').replace(/\D/g, '').slice(0, 15);
    if (tel && tel.length <= 11) tel = `55${tel}`;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Erro(400, 'Digite o e-mail da sua conta');
    if (tel.length < 12) throw new Erro(400, 'Coloque seu WhatsApp com DDD para receber a senha nova');
    const a = await db.q1('SELECT id FROM xp_alunos WHERE email = $1 AND ativo', [email]);
    // Um pedido aberto por conta; a resposta é sempre a mesma (não revela se o e-mail existe).
    // O WhatsApp do pedido aberto não muda: quem só sabe o e-mail não troca o destino da senha (descartar libera novo pedido).
    if (a) {
      await db.q(`INSERT INTO xp_pedidos_senha (aluno_id, whatsapp) SELECT $1, $2
        WHERE NOT EXISTS (SELECT 1 FROM xp_pedidos_senha WHERE aluno_id = $1 AND resolvido_em IS NULL)`, [a.id, tel]);
    }
    res.json({ ok: true });
  }));

  // Trocar a senha dentro do app (ex.: depois de receber a provisória)
  app.put('/api/xp/eu/senha', aluno, rota(async (req, res) => {
    const nova = String(req.body.nova || '');
    const { senha_hash: atual } = await db.q1('SELECT senha_hash FROM xp_alunos WHERE id = $1', [req.aluno.id]); // o middleware não expõe o hash
    if (!(await A.conferirSenha(String(req.body.atual || ''), atual))) throw new Erro(400, 'A senha atual não confere');
    if (nova.length < 8 || nova.length > 200) throw new Erro(400, 'A senha nova precisa ter pelo menos 8 caracteres');
    const hash = await A.hashSenha(nova);
    await db.q('UPDATE xp_alunos SET senha_hash = $2 WHERE id = $1', [req.aluno.id, hash]);
    A.criarSessao(res, { id: req.aluno.id, senha_hash: hash }, req, true, COOKIE); // outras sessões caem, esta continua
    res.json({ ok: true });
  }));

  // Painel: pedidos abertos e geração da senha provisória
  app.get('/api/academias/:id/xp/pedidos-senha', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    res.json(await db.q(`SELECT p.id, x.nome, x.email, p.whatsapp, x.telefone, p.criado_em FROM xp_pedidos_senha p JOIN xp_alunos x ON x.id = p.aluno_id
      WHERE x.academia_id = $1 AND p.resolvido_em IS NULL ORDER BY p.id`, [a.id]));
  }));
  app.post('/api/academias/:id/xp/pedidos-senha/:pid', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    const p = await db.q1(`SELECT p.id, p.aluno_id, p.whatsapp, x.nome FROM xp_pedidos_senha p JOIN xp_alunos x ON x.id = p.aluno_id
      WHERE p.id = $1 AND x.academia_id = $2 AND p.resolvido_em IS NULL`, [Number(req.params.pid) || 0, a.id]);
    if (!p) throw new Erro(404, 'Pedido não encontrado');
    if (req.body.descartar === true) {
      await db.q('UPDATE xp_pedidos_senha SET resolvido_em = now() WHERE id = $1', [p.id]);
      return res.json({ ok: true });
    }
    const senha = senhaProvisoria();
    await db.q('UPDATE xp_alunos SET senha_hash = $2 WHERE id = $1', [p.aluno_id, await A.hashSenha(senha)]);
    await db.q('UPDATE xp_pedidos_senha SET resolvido_em = now() WHERE id = $1', [p.id]);
    await db.q("DELETE FROM login_falhas WHERE chave = (SELECT 'xp:' || email FROM xp_alunos WHERE id = $1)", [p.aluno_id]);
    res.json({ senha, whatsapp: p.whatsapp, nome: p.nome });
  }));

  // Foto de perfil: o aluno troca ou remove a própria (até 450 KB, já reduzida no celular)
  app.put('/api/xp/eu/foto', aluno, rota(async (req, res) => {
    const antiga = (await db.q1('SELECT foto_id FROM xp_alunos WHERE id = $1', [req.aluno.id])).foto_id;
    let nova = null;
    if (req.body.foto) {
      const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(req.body.foto));
      if (!m) throw new Erro(400, 'Foto inválida');
      const buf = Buffer.from(m[2], 'base64');
      if (buf.length > 450 * 1024) throw new Erro(413, 'Foto grande demais. Tente outra.');
      nova = (await db.q1('INSERT INTO xp_fotos (aluno_id, mime, dados) VALUES ($1, $2, $3) RETURNING id', [req.aluno.id, m[1], buf])).id;
    }
    await db.q('UPDATE xp_alunos SET foto_id = $2 WHERE id = $1', [req.aluno.id, nova]);
    if (antiga) await db.q('DELETE FROM xp_fotos WHERE id = $1', [antiga]);
    res.json({ foto_id: nova });
  }));

  // Foto de perfil é pública dentro do app (como no Instagram); sem foto, 404 e o app mostra as iniciais
  app.get('/api/xp/avatar/:id', aluno, rota(async (req, res) => {
    const f = await db.q1(`SELECT f.mime, f.dados FROM xp_alunos x JOIN xp_fotos f ON f.id = x.foto_id JOIN academias ac ON ac.id = x.academia_id
      WHERE x.id = $1 AND x.ativo AND ac.xp_ativo`, [Number(req.params.id) || 0]);
    if (!f) { res.set('Cache-Control', 'private, max-age=300'); throw new Erro(404, 'Sem foto'); }
    res.set({ 'Content-Type': f.mime, 'Cache-Control': 'private, max-age=300' }).send(f.dados);
  }));

  // Seguir / deixar de seguir (só perfis que a pessoa consegue ver)
  app.post('/api/xp/seguir/:id', aluno, rota(async (req, res) => {
    const id = Number(req.params.id) || 0;
    if (id === req.aluno.id) throw new Erro(400, 'Você não pode seguir você mesmo');
    if (!(await db.q1(`SELECT 1 FROM xp_alunos x JOIN academias ac ON ac.id = x.academia_id WHERE x.id = $1 AND ${VISIVEL}`, [id, req.aluno.academia_id, req.aluno.id]))) {
      throw new Erro(404, 'Perfil não encontrado');
    }
    if (req.body.seguir === false) {
      await db.q('DELETE FROM xp_seguir WHERE seguidor_id = $1 AND seguido_id = $2', [req.aluno.id, id]);
    } else {
      const novo = await db.q1('INSERT INTO xp_seguir (seguidor_id, seguido_id) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING 1', [req.aluno.id, id]);
      // Avisa uma vez por dia no máximo (seguir e desseguir não vira spam)
      if (novo) {
        await db.q(`INSERT INTO xp_notificacoes (aluno_id, autor_id, tipo) SELECT $1, $2, 'seguir'
          WHERE NOT EXISTS (SELECT 1 FROM xp_notificacoes WHERE aluno_id = $1 AND autor_id = $2 AND tipo = 'seguir' AND criado_em > now() - interval '1 day')`, [id, req.aluno.id]);
        await require('./xp-push').pendentes();
      }
    }
    res.json(await rede(id, req.aluno.id));
  }));

  // Lista de seguidores ou seguindo de um perfil (mostra só quem eu consigo abrir)
  app.get('/api/xp/perfil/:id/:lista(seguidores|seguindo)', aluno, rota(async (req, res) => {
    const id = Number(req.params.id) || 0;
    if (id !== req.aluno.id && !(await db.q1(`SELECT 1 FROM xp_alunos x JOIN academias ac ON ac.id = x.academia_id WHERE x.id = $1 AND ${VISIVEL}`, [id, req.aluno.academia_id, req.aluno.id]))) {
      throw new Erro(404, 'Perfil não encontrado');
    }
    const [meu, outro] = req.params.lista === 'seguidores' ? ['seguido_id', 'seguidor_id'] : ['seguidor_id', 'seguido_id'];
    res.json(await db.q(`SELECT x.id, x.nome, x.usuario, x.papel, x.verificado, x.foto_id IS NOT NULL AS tem_foto,
        EXISTS (SELECT 1 FROM xp_seguir e WHERE e.seguidor_id = $2 AND e.seguido_id = x.id) AS eu_sigo
      FROM xp_seguir s JOIN xp_alunos x ON x.id = s.${outro} JOIN academias ac ON ac.id = x.academia_id
      WHERE s.${meu} = $1 AND x.ativo AND ac.xp_ativo ORDER BY s.criado_em DESC LIMIT 500`, [id, req.aluno.id]));
  }));

  // Selo de verificado: só o administrador da MeuZapi dá ou tira
  app.post('/api/academias/:id/xp/verificar/:aid', logado, soConversas, rota(async (req, res) => {
    if (req.parceiro.papel !== 'admin') throw new Erro(403, 'Só o administrador da MeuZapi verifica perfis');
    const a = await minhaAcademia(req);
    const r = await db.q1('UPDATE xp_alunos SET verificado = $3 WHERE id = $1 AND academia_id = $2 RETURNING id, verificado',
      [Number(req.params.aid) || 0, a.id, req.body.verificado === true]);
    if (!r) throw new Erro(404, 'Perfil não encontrado');
    res.json(r);
  }));

  // Perfil comercial: a própria academia ganha uma conta no app para postar (uma por academia)
  app.post('/api/academias/:id/xp/perfil-academia', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    const email = String(req.body.email || '').trim().toLowerCase().slice(0, 200), senha = String(req.body.senha || '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Erro(400, 'E-mail inválido');
    if (senha.length < 8 || senha.length > 200) throw new Erro(400, 'A senha precisa ter pelo menos 8 caracteres');
    if (await db.q1("SELECT 1 FROM xp_alunos WHERE academia_id = $1 AND papel = 'academia'", [a.id])) throw new Erro(409, 'Essa academia já tem perfil no app');
    const usuario = String(a.handle || '').toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 20);
    const livre = usuario.length >= 3 && !(await db.q1('SELECT 1 FROM xp_alunos WHERE usuario = $1', [usuario]));
    const r = await db.q1(`INSERT INTO xp_alunos (academia_id, nome, email, senha_hash, papel, usuario) VALUES ($1, $2, $3, $4, 'academia', $5)
      ON CONFLICT (email) DO NOTHING RETURNING id`, [a.id, String(a.nome).slice(0, 60), email, await A.hashSenha(senha), livre ? usuario : null]);
    if (!r) throw new Erro(409, 'Esse e-mail já tem conta no app');
    res.json({ id: r.id, email });
  }));
}

module.exports = { montar, rede, VISIVEL };
