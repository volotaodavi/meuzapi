// Ponte de sinal: normalização e hash (regras oficiais Meta e Google), cookies primários, validação da origem.
// Fonte: developers.facebook.com/docs/marketing-api/conversions-api/parameters/customer-information-parameters
//        developers.google.com/google-ads/api/docs/conversions/enhanced-conversions/leads (normalize and hash)
const crypto = require('crypto');

const sha = (s) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');
const ouNada = (s) => (s ? sha(s) : null);
const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// ---------- Normalização Meta ----------
const emailMeta = (v) => String(v || '').trim().toLowerCase() || null;
// Só dígitos, sem zeros à esquerda, com código do país. Número brasileiro (10 ou 11 dígitos) ganha 55.
function telefone(v, ddi = '55') {
  let d = String(v || '').replace(/\D/g, '').replace(/^0+/, '');
  if (!d) return null;
  if (ddi === '55' ? d.length === 10 || d.length === 11 : !d.startsWith(ddi)) d = ddi + d;
  return d.length >= 11 && d.length <= 15 ? d : null;
}
// Nome: minúsculo, sem pontuação; acento fica (UTF-8), como no exemplo "Valéry" → "valéry" do doc Meta
const nomeMeta = (v) => String(v || '').toLowerCase().replace(/[^\p{L}\s]/gu, '').replace(/\s+/g, ' ').trim() || null;
function partesNome(nome) {
  const p = (nomeMeta(nome) || '').split(' ').filter(Boolean);
  return { fn: p[0] || null, ln: p.length > 1 ? p[p.length - 1] : null };
}
// Cidade: "Maricá, RJ" → ct "marica", st "rj" (sem espaço, sem pontuação, alfabeto romano)
function cidadeUf(v) {
  const [c, uf] = String(v || '').split(/[,/-]/).map((x) => semAcento(x || '').toLowerCase().replace(/[^a-z]/g, ''));
  return { ct: c || null, st: uf && uf.length === 2 ? uf : null };
}

// user_data da Meta em SHA-256. IP e user agent NÃO entram aqui: vêm do pedido na hora do envio e nunca são gravados.
function userDataMeta({ email, telefone: tel, nome, cidade, externalId, fbc, fbp }) {
  const { fn, ln } = partesNome(nome);
  const { ct, st } = cidadeUf(cidade);
  const u = {
    em: ouNada(emailMeta(email)), ph: ouNada(telefone(tel)), fn: ouNada(fn), ln: ouNada(ln), ct: ouNada(ct), st: ouNada(st),
    country: (email || tel) ? sha('br') : null, external_id: externalId || null, fbc: fbc || null, fbp: fbp || null,
  };
  for (const k of Object.keys(u)) if (!u[k]) delete u[k];
  for (const k of ['em', 'ph', 'fn', 'ln', 'ct', 'st', 'country', 'external_id']) if (u[k]) u[k] = [u[k]];
  return u;
}

// ---------- Normalização Google (Enhanced Conversions for Leads) ----------
function emailGoogle(v) {
  const e = String(v || '').trim().toLowerCase();
  const m = /^([^@]+)@(gmail\.com|googlemail\.com)$/.exec(e);
  return m ? `${m[1].split('+')[0].replace(/\./g, '')}@${m[2]}` : e || null;
}
const telefoneE164 = (v) => { const d = telefone(v); return d ? `+${d}` : null; };
function identificadoresGoogle({ email, telefone: tel }) {
  const ids = [];
  const e = emailGoogle(email), t = telefoneE164(tel);
  if (e) ids.push({ hashedEmail: sha(e), userIdentifierSource: 'FIRST_PARTY' });
  if (t) ids.push({ hashedPhoneNumber: sha(t), userIdentifierSource: 'FIRST_PARTY' });
  return ids;
}

// ---------- Cookies primários (nosso domínio, setados pelo servidor: Safari não corta para 7 dias) ----------
const COOKIE_DIAS = 90;
function lerCookies(req) {
  const out = {};
  for (const p of String(req.get('cookie') || '').split(';')) {
    const i = p.indexOf('=');
    if (i > 0) { try { out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); } catch { /* cookie malformado: ignora */ } }
  }
  return out;
}
const FBP = /^fb\.[0-2]\.\d{10,13}\.\d{6,20}$/;
const FBC = /^fb\.[0-2]\.\d{10,13}\.[A-Za-z0-9_-]{10,250}$/;
const ID_NAV = /^[a-f0-9]{32}$/;
const CLID = /^[A-Za-z0-9_-]{10,200}$/;
// fbc = fb.1.<ms em que vimos o clique>.<fbclid> (formato do doc fbp-and-fbc)
const fbcDe = (fbclid, ms = Date.now()) => (CLID.test(fbclid || '') ? `fb.1.${ms}.${fbclid}` : null);
const novoFbp = () => `fb.1.${Date.now()}.${crypto.randomInt(1e9, 1e10)}`;
const externalId = (idNav) => (ID_NAV.test(idNav || '') ? sha(idNav) : null);

// Garante os cookies de quem aceitou anúncios. fbc só muda quando chega fbclid novo (guarda a hora do primeiro clique).
function cookiesAds(req, res, fbclid) {
  const c = lerCookies(req);
  const opt = `; Max-Age=${COOKIE_DIAS * 86400}; Path=/; SameSite=Lax${req.secure ? '; Secure' : ''}`;
  const out = { fbp: FBP.test(c._fbp || '') ? c._fbp : novoFbp(), idNav: ID_NAV.test(c.mz_id || '') ? c.mz_id : crypto.randomBytes(16).toString('hex') };
  const atual = FBC.test(c._fbc || '') ? c._fbc : null;
  out.fbc = fbclid && CLID.test(fbclid) && (!atual || !atual.endsWith(`.${fbclid}`)) ? fbcDe(fbclid) : atual;
  const set = [`_fbp=${out.fbp}${opt}`, `mz_id=${out.idNav}${opt}; HttpOnly`];
  if (out.fbc) set.push(`_fbc=${out.fbc}${opt}`);
  res.append('Set-Cookie', set);
  return out;
}
const consentiu = (req) => lerCookies(req).mz_ads === '1';

// ---------- Origem que o navegador manda junto do formulário ----------
const curto = (v, max) => (typeof v === 'string' && v.length <= 300 ? v.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max) || null : null);
const digitos = (v) => (typeof v === 'string' && /^\d{1,40}$/.test(v) ? v : null);
function toque(t) {
  if (!t || typeof t !== 'object') return {};
  const o = {
    s: curto(t.s, 60), m: curto(t.m, 60), c: curto(t.c, 100), ct: curto(t.ct, 100), tm: curto(t.tm, 100),
    // IDs da Meta/Google (utm_id, mz_cj, mz_an): só dígitos; palavra-chave e rede do Google (mz_kw, mz_rede): texto curto
    ci: digitos(t.ci), cj: digitos(t.cj), an: digitos(t.an), kw: curto(t.kw, 40), rd: typeof t.rd === 'string' && /^[a-z]{1,4}$/i.test(t.rd) ? t.rd.toLowerCase() : null,
    rf: typeof t.rf === 'string' && /^[a-z0-9.-]{1,100}$/i.test(t.rf) ? t.rf.toLowerCase() : null,
    e: typeof t.e === 'string' && t.e.startsWith('/') ? t.e.split('?')[0].slice(0, 120) : null,
    t: Number.isInteger(t.t) && t.t > 1.6e12 && t.t <= Date.now() + 864e5 ? t.t : null,
  };
  for (const k of Object.keys(o)) if (o[k] === null) delete o[k];
  return o;
}
const ID_EVENTO = /^[a-z0-9-]{8,64}$/;
function lerOrigem(s) {
  const b = s && typeof s === 'object' ? s : {};
  const o = b.o && typeof b.o === 'object' ? b.o : {};
  const clid = (k) => (CLID.test(o[k] || '') ? o[k] : null);
  const tClique = Number.isInteger(o.tc) && o.tc > 1.6e12 && o.tc <= Date.now() + 864e5 ? o.tc : null;
  return {
    evento_id: ID_EVENTO.test(b.id || '') ? b.id : crypto.randomUUID(),
    primeiro: toque(o.p), ultimo: toque(o.u),
    fbclid: clid('fbclid'), gclid: clid('gclid'), gbraid: clid('gbraid'), wbraid: clid('wbraid'), clique_em: tClique,
  };
}

module.exports = {
  sha, telefone, emailMeta, nomeMeta, partesNome, cidadeUf, userDataMeta, emailGoogle, telefoneE164, identificadoresGoogle,
  lerCookies, cookiesAds, consentiu, fbcDe, externalId, lerOrigem, ID_EVENTO, FBC, FBP,
};
