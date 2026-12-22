// Senhas com scrypt (assíncrono) e sessão em cookie assinado (HMAC) — sem dependências extras.
const crypto = require('crypto');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);
const SEGREDO = () => {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET ausente ou curto (mínimo 32 caracteres)');
  return s;
};
const DIAS = 30; // "Manter conectado": 30 dias. Sem marcar: sessão até fechar o navegador (máx. 12 h)

async function hashSenha(senha) {
  const sal = crypto.randomBytes(16).toString('hex');
  const h = (await scrypt(String(senha), sal, 64)).toString('hex');
  return `${sal}:${h}`;
}

// Hash falso usado quando o e-mail não existe: o tempo de resposta fica igual.
const HASH_FALSO = `${'0'.repeat(32)}:${'0'.repeat(128)}`;

async function conferirSenha(senha, guardado) {
  const [sal, h] = String(guardado || HASH_FALSO).split(':');
  if (!sal || !h) return false;
  const calc = await scrypt(String(senha), sal, 64);
  const esperado = Buffer.from(h, 'hex');
  return esperado.length === calc.length && crypto.timingSafeEqual(calc, esperado) && guardado !== undefined && guardado !== null;
}

const assinar = (txt) => crypto.createHmac('sha256', SEGREDO()).update(txt).digest('base64url');

// "Versão" da senha dentro do cookie: trocar a senha derruba as sessões antigas.
const versaoSenha = (senhaHash) => crypto.createHash('sha256').update(String(senhaHash)).digest('base64url').slice(0, 12);

function criarSessao(res, parceiro, req, manter = true, nome = 'mz') {
  const dur = manter ? DIAS * 864e5 : 12 * 36e5;
  const dados = Buffer.from(JSON.stringify({ id: parceiro.id, v: versaoSenha(parceiro.senha_hash), exp: Date.now() + dur, m: manter ? 1 : 0 })).toString('base64url');
  const seguro = req.secure || req.get('x-forwarded-proto') === 'https';
  res.setHeader('Set-Cookie', `${nome}=${dados}.${assinar(dados)}; Path=/; HttpOnly; SameSite=Lax${manter ? `; Max-Age=${DIAS * 86400}` : ''}${seguro ? '; Secure' : ''}`);
}

function encerrarSessao(res, nome = 'mz') {
  res.setHeader('Set-Cookie', `${nome}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

// Comparação de segredos sem vazar tempo (e sem quebrar com textos de tamanhos diferentes).
function chaveIgual(a, b) {
  const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
  return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y);
}

// Devolve {id, v} da sessão, ou null.
function lerSessao(req, nome = 'mz') {
  const m = new RegExp(`(?:^|;\\s*)${nome}=([^;]+)`).exec(req.get('cookie') || '');
  if (!m) return null;
  const [dados, ass] = m[1].split('.');
  if (!dados || !ass || !chaveIgual(ass, assinar(dados))) return null;
  try {
    const s = JSON.parse(Buffer.from(dados, 'base64url').toString());
    return s.exp > Date.now() && s.id ? { id: s.id, v: s.v, m: s.m, exp: s.exp } : null;
  } catch {
    return null;
  }
}

const token = (n = 24) => crypto.randomBytes(n).toString('hex');

module.exports = { hashSenha, conferirSenha, criarSessao, encerrarSessao, lerSessao, chaveIgual, token, versaoSenha };
