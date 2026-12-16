// Gymates: foto de perfil, selo de verificado e perfil comercial da academia.
const db = require('./db');
const A = require('./auth');

function montar(app, { rota, Erro, aluno, logado, soConversas, minhaAcademia }) {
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

module.exports = { montar };
