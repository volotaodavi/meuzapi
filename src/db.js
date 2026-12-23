const fs = require('fs');
const crypto = require('crypto');
const path = require('path');
const { Pool } = require('pg');

const url = process.env.DATABASE_URL;

// TLS do banco. Ordem: local → sem TLS; DB_CA → verifica com o CA dado; DB_CA_SUPABASE=1 e host Supabase →
// verifica com db/supabase-ca.crt (Supabase Root 2021 CA, público, válido até 2031); senão criptografa sem checar
// certificado (aceita MITM). DB_CA_SUPABASE fica atrás de flag até ser testado contra o pooler de produção.
const CA_SUPABASE = path.join(__dirname, '..', 'db', 'supabase-ca.crt');
function sslConfig(u = '', env = process.env, lerCa = () => fs.readFileSync(CA_SUPABASE, 'utf8')) {
  if (/localhost|127\.0\.0\.1|@postgres:|@mzt-pg:/.test(u)) return false;
  if (env.DB_CA) return { ca: env.DB_CA.replace(/\\n/g, '\n'), rejectUnauthorized: true };
  let host = '';
  try { host = new URL(u).hostname; } catch { /* url inválida: cai no aviso abaixo */ }
  if (env.DB_CA_SUPABASE === '1' && /(^|\.)(supabase\.co|supabase\.com)$/.test(host)) {
    return { ca: lerCa(), rejectUnauthorized: true };
  }
  return { rejectUnauthorized: false };
}
// No pg, sslmode/sslrootcert/etc. na URL substituem o objeto ssl inteiro e desligariam a verificação sem aviso.
// Só quando há CA para verificar: tira esses parâmetros, senão a URL passa intacta.
function urlParaPg(u, conf) {
  if (!u || !conf || !conf.ca) return u;
  const i = u.indexOf('?');
  if (i < 0) return u;
  const resto = u.slice(i + 1).split('&').filter((p) => !/^(ssl|sslmode|sslrootcert|sslcert|sslkey|uselibpqcompat)=/i.test(p));
  return u.slice(0, i) + (resto.length ? `?${resto.join('&')}` : '');
}
const ssl = sslConfig(url);
if (url && ssl && !ssl.ca) console.warn('[banco] TLS sem verificar certificado: defina DB_CA ou DB_CA_SUPABASE=1');

// Poucas conexões: na Vercel cada função é uma instância separada.
const pool = new Pool({
  connectionString: urlParaPg(url, ssl),
  max: Number(process.env.DB_MAX_CONEXOES || 3),
  ssl,
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 5000, // banco ocupado: falha rápido em vez de esperar até o limite da Vercel
});
// Conexão ociosa derrubada pelo pooler (comum em serverless) não pode derrubar a função
pool.on('error', (e) => console.error('[banco ocioso]', e.message));

const q = (sql, params) => pool.query(sql, params).then((r) => r.rows);
const q1 = (sql, params) => q(sql, params).then((r) => r[0] || null);

// Cria/atualiza as tabelas só quando o schema.sql mudou (marca = resumo do arquivo).
// Caminho rápido: 1 SELECT. Caminho lento: uma instância por vez, com limite de espera por travas.
let pronto;
function garantirSchema() {
  if (!pronto) pronto = aplicarSchema().catch((e) => { pronto = null; throw e; });
  return pronto;
}
async function aplicarSchema() {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
  const marca = crypto.createHash('sha256').update(sql).digest('hex').slice(0, 16);
  // Banco novo: a tabela ajustes ainda não existe. Checar antes, porque um erro aqui abortaria a transação.
  const atual = async (c) => {
    if (!(await c.query("SELECT to_regclass('ajustes') AS t")).rows[0].t) return undefined;
    return (await c.query("SELECT valor FROM ajustes WHERE chave = 'schema_marca'")).rows[0]?.valor;
  };
  if (await atual(pool) === marca) return;
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    await c.query("SET LOCAL lock_timeout = '5s'");
    await c.query("SET LOCAL statement_timeout = '60s'");
    await c.query('SELECT pg_advisory_xact_lock(727001)'); // outra instância já está aplicando? espera ela
    if (await atual(c) !== marca) {
      await c.query(sql);
      await c.query(`INSERT INTO ajustes (chave, valor) VALUES ('schema_marca', $1)
        ON CONFLICT (chave) DO UPDATE SET valor = EXCLUDED.valor, atualizado_em = now()`, [marca]);
    }
    await c.query('COMMIT');
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

async function transacao(fn) {
  const c = await pool.connect();
  let r;
  try {
    await c.query('BEGIN');
    r = await fn(c);
    await c.query('COMMIT');
  } catch (e) {
    let quebrada = false;
    await c.query('ROLLBACK').catch(() => { quebrada = true; });
    c.release(quebrada); // conexão com defeito não volta para o pool
    throw e;
  }
  c.release();
  return r;
}

async function ajuste(chave) {
  const r = await q1('SELECT valor FROM ajustes WHERE chave = $1', [chave]);
  return r ? r.valor : null;
}
async function salvarAjuste(chave, valor) {
  await q(`INSERT INTO ajustes (chave, valor) VALUES ($1, $2)
           ON CONFLICT (chave) DO UPDATE SET valor = EXCLUDED.valor, atualizado_em = now()`, [chave, valor]);
}

module.exports = { sslConfig, urlParaPg, pool, q, q1, transacao, garantirSchema, ajuste, salvarAjuste };
