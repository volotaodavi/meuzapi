// Gymates: login rápido com digital/Face ID (passkey, padrão WebAuthn da Apple/Google).
// O celular guarda a chave privada; aqui fica só a pública. Sem senha trafegando, sem senha salva no app.
'use strict';
const crypto = require('crypto');
const W = require('@simplewebauthn/server');
const db = require('./db');
const A = require('./auth');

const VALE_MIN = 5; // desafio expira em 5 min
const COOKIE_DESAFIO = 'mzpk';

// RP ID = domínio onde o app roda (meuzapi.vercel.app, localhost nos testes). XP_ORIGEM fixa, se definida.
function origem(req) {
  if (process.env.XP_ORIGEM) { const u = new URL(process.env.XP_ORIGEM); return { rpID: u.hostname, origin: u.origin }; }
  const host = String(req.get('host') || '').toLowerCase();
  const https = req.secure || req.get('x-forwarded-proto') === 'https';
  return { rpID: host.split(':')[0], origin: `${https ? 'https' : 'http'}://${host}` };
}
const aparelho = (ua = '') => (/iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Mac OS/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Este aparelho');

async function guardarDesafio(res, req, desafio, alunoId = null) {
  const id = crypto.randomBytes(18).toString('base64url');
  await db.q(`DELETE FROM xp_passkey_desafios WHERE criado_em < now() - interval '${VALE_MIN} minutes'`);
  await db.q('INSERT INTO xp_passkey_desafios (id, desafio, aluno_id) VALUES ($1, $2, $3)', [id, desafio, alunoId]);
  const seguro = req.secure || req.get('x-forwarded-proto') === 'https';
  res.append('Set-Cookie', `${COOKIE_DESAFIO}=${id}; Path=/api/xp/passkey; HttpOnly; SameSite=Strict; Max-Age=${VALE_MIN * 60}${seguro ? '; Secure' : ''}`);
}
// Uso único: lê e apaga na mesma consulta
async function pegarDesafio(req, alunoId = null) {
  const id = (/(?:^|;\s*)mzpk=([\w-]+)/.exec(req.get('cookie') || '') || [])[1];
  if (!id) return null;
  const d = await db.q1(`DELETE FROM xp_passkey_desafios WHERE id = $1 AND criado_em > now() - interval '${VALE_MIN} minutes' RETURNING desafio, aluno_id`, [id]);
  if (!d || (alunoId && d.aluno_id !== alunoId)) return null;
  return d.desafio;
}

function montar(app, { rota, Erro, aluno, passaNaCatraca, porMinutoIp, COOKIE, SEM_APP }) {
  // ---------- Cadastrar a digital/Face ID deste aparelho (já logado) ----------
  app.post('/api/xp/passkey/opcoes-cadastro', aluno, rota(async (req, res) => {
    const { rpID } = origem(req);
    const ja = await db.q('SELECT cred_id, transportes FROM xp_passkeys WHERE aluno_id = $1', [req.aluno.id]);
    const op = await W.generateRegistrationOptions({
      rpName: 'Gymates', rpID, userName: req.aluno.email, userDisplayName: req.aluno.nome,
      userID: new TextEncoder().encode(String(req.aluno.id)), attestationType: 'none',
      excludeCredentials: ja.map((c) => ({ id: c.cred_id, transports: c.transportes })),
      authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
    });
    await guardarDesafio(res, req, op.challenge, req.aluno.id);
    res.json(op);
  }));

  app.post('/api/xp/passkey/cadastrar', aluno, rota(async (req, res) => {
    const desafio = await pegarDesafio(req, req.aluno.id);
    if (!desafio) throw new Erro(400, 'O tempo acabou. Tente de novo.');
    const { rpID, origin } = origem(req);
    let v;
    try { v = await W.verifyRegistrationResponse({ response: req.body, expectedChallenge: desafio, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true }); }
    catch { throw new Erro(400, 'Não deu para confirmar a digital/Face ID. Tente de novo.'); }
    if (!v.verified) throw new Erro(400, 'Não deu para confirmar a digital/Face ID. Tente de novo.');
    const c = v.registrationInfo.credential;
    await db.q(`INSERT INTO xp_passkeys (aluno_id, cred_id, chave, contador, transportes, aparelho) VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (cred_id) DO NOTHING`, [req.aluno.id, c.id, Buffer.from(c.publicKey), c.counter || 0, c.transports || [], aparelho(req.get('user-agent'))]);
    res.json({ ok: true });
  }));

  // Lista e remove (Configurações)
  app.get('/api/xp/passkey', aluno, rota(async (req, res) => {
    res.json(await db.q('SELECT id, aparelho, criado_em, usado_em FROM xp_passkeys WHERE aluno_id = $1 ORDER BY id DESC', [req.aluno.id]));
  }));
  app.delete('/api/xp/passkey/:id', aluno, rota(async (req, res) => {
    await db.q('DELETE FROM xp_passkeys WHERE id = $1 AND aluno_id = $2', [Number(req.params.id) || 0, req.aluno.id]);
    res.json({ ok: true });
  }));

  // ---------- Entrar com a digital/Face ID (sem e-mail nem senha) ----------
  app.post('/api/xp/passkey/opcoes-entrar', rota(async (req, res) => {
    if (!passaNaCatraca(`xpk:${req.ip}`, porMinutoIp())) throw new Erro(429, 'Muitas tentativas seguidas. Espere 1 minuto.');
    const { rpID } = origem(req);
    const op = await W.generateAuthenticationOptions({ rpID, userVerification: 'required', allowCredentials: [] });
    await guardarDesafio(res, req, op.challenge);
    res.json(op);
  }));

  app.post('/api/xp/passkey/entrar', rota(async (req, res) => {
    if (!passaNaCatraca(`xpk:${req.ip}`, porMinutoIp())) throw new Erro(429, 'Muitas tentativas seguidas. Espere 1 minuto.');
    const desafio = await pegarDesafio(req);
    if (!desafio) throw new Erro(400, 'O tempo acabou. Toque de novo em entrar.');
    const credId = String(req.body?.id || '').slice(0, 512);
    const k = await db.q1(`SELECT k.id, k.cred_id, k.chave, k.contador, k.transportes, x.id AS aluno_id, x.senha_hash, x.ativo, ac.xp_ativo
      FROM xp_passkeys k JOIN xp_alunos x ON x.id = k.aluno_id JOIN academias ac ON ac.id = x.academia_id WHERE k.cred_id = $1`, [credId]);
    if (!k) throw new Erro(401, 'Essa digital/Face ID não está ligada a nenhuma conta. Entre com e-mail e senha e ative de novo.');
    const { rpID, origin } = origem(req);
    let v;
    try {
      v = await W.verifyAuthenticationResponse({ response: req.body, expectedChallenge: desafio, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true,
        credential: { id: k.cred_id, publicKey: new Uint8Array(k.chave), counter: Number(k.contador), transports: k.transportes } });
    } catch { v = null; }
    if (!v?.verified) throw new Erro(401, 'Não deu para confirmar. Tente de novo ou use sua senha.');
    if (!k.ativo) throw new Erro(403, 'Sua conta foi pausada pela academia. Fale com a recepção.');
    if (!k.xp_ativo) throw new Erro(403, SEM_APP);
    await db.q('UPDATE xp_passkeys SET contador = $2, usado_em = now() WHERE id = $1', [k.id, v.authenticationInfo.newCounter]);
    A.criarSessao(res, { id: k.aluno_id, senha_hash: k.senha_hash }, req, true, COOKIE);
    res.json({ ok: true });
  }));
}

module.exports = { montar };
