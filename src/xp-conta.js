// Gymates: o aluno exclui a própria conta (LGPD art. 18 VI; exigência da Apple para app com cadastro).
const db = require('./db');
const A = require('./auth');

const TENTATIVAS = 5; // senha errada: 5 em 15 min por conta, depois trava

function montar(app, { rota, Erro, aluno, travado, registrarFalha, passaNaCatraca, porMinutoIp, COOKIE }) {
  app.post('/api/xp/eu/excluir', aluno, rota(async (req, res) => {
    if (!passaNaCatraca(`xp:${req.ip}`, porMinutoIp())) throw new Erro(429, 'Muitas tentativas seguidas. Espere 1 minuto.');
    const id = req.aluno.id, chave = `xpdel:${id}`;
    if (await travado([chave], TENTATIVAS)) throw new Erro(429, 'Muitas tentativas. Espere 15 minutos e tente de novo.');
    const { senha_hash: hash } = await db.q1('SELECT senha_hash FROM xp_alunos WHERE id = $1', [id]); // o middleware não expõe o hash
    if (!(await A.conferirSenha(String(req.body.senha || '').slice(0, 200), hash))) {
      await registrarFalha([chave]);
      throw new Erro(400, 'A senha não confere');
    }
    await db.transacao(async (c) => {
      // Fotos ficam no banco (xp_fotos); apaga antes por garantia, sem depender só da cascata
      await c.query('DELETE FROM xp_fotos WHERE aluno_id = $1', [id]);
      // Mensagens de conversa têm ON DELETE SET NULL (texto ficaria sem autor): apaga as do próprio aluno
      await c.query('DELETE FROM xp_msgs WHERE aluno_id = $1', [id]);
      // Push e passkeys caem na cascata; explícito para o teste e para quem ler
      await c.query('DELETE FROM xp_push WHERE aluno_id = $1', [id]);
      await c.query('DELETE FROM login_falhas WHERE chave = ANY($1)', [[chave, `xp:${req.aluno.email}`]]);
      await c.query('DELETE FROM xp_alunos WHERE id = $1', [id]); // o resto apaga em cascata; sem a linha, todo cookie dele dá 401
      // Registro sem dado pessoal. shortcut: alvo 'acesso' porque o CHECK não tem 'aluno'; mudar exige migração (ok do Davi)
      await c.query(`INSERT INTO pedidos_exclusao (solicitante, alvo, academia_id, descricao, status, resolvido_em)
        VALUES ('Gymates (pelo app)', 'acesso', $1, 'Aluno do Gymates excluiu a própria conta pelo app', 'feito', now())`, [req.aluno.academia_id]);
    });
    A.encerrarSessao(res, COOKIE);
    res.json({ ok: true });
  }));
}

module.exports = { montar, TENTATIVAS };
