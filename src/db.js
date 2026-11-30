const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const url = process.env.DATABASE_URL;
const local = /localhost|127\.0\.0\.1|@postgres:|@mzt-pg:/.test(url || '');

// Poucas conexões: na Vercel cada função é uma instância separada.
const pool = new Pool({
  connectionString: url,
  max: Number(process.env.DB_MAX_CONEXOES || 3),
  // Com DB_CA (certificado do Supabase, em Settings > Database) a conexão é verificada por completo;
  // sem ele, a conexão continua criptografada, mas sem checar o certificado.
  ssl: local ? false : process.env.DB_CA ? { ca: process.env.DB_CA.replace(/\\n/g, '\n') } : { rejectUnauthorized: false },
  idleTimeoutMillis: 10000,
});

const q = (sql, params) => pool.query(sql, params).then((r) => r.rows);
const q1 = (sql, params) => q(sql, params).then((r) => r[0] || null);

// Cria/atualiza as tabelas uma vez por instância (idempotente).
let pronto;
function garantirSchema() {
  if (!pronto) {
    const sql = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
    pronto = pool.query(sql).catch((e) => { pronto = null; throw e; });
  }
  return pronto;
}

async function transacao(fn) {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const r = await fn(c);
    await c.query('COMMIT');
    return r;
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

async function ajuste(chave) {
  const r = await q1('SELECT valor FROM ajustes WHERE chave = $1', [chave]);
  return r ? r.valor : null;
}
async function salvarAjuste(chave, valor) {
  await q(`INSERT INTO ajustes (chave, valor) VALUES ($1, $2)
           ON CONFLICT (chave) DO UPDATE SET valor = EXCLUDED.valor, atualizado_em = now()`, [chave, valor]);
}

module.exports = { pool, q, q1, transacao, garantirSchema, ajuste, salvarAjuste };
