const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { sslConfig } = require('../src/db');

const POOLER = 'postgresql://postgres.ref:x@aws-0-sa-east-1.pooler.supabase.com:6543/postgres';

test('db TLS: local sem TLS; sem flag mantém comportamento antigo', () => {
  assert.equal(sslConfig('postgresql://u:s@localhost:5432/t', {}), false);
  assert.deepEqual(sslConfig(POOLER, {}), { rejectUnauthorized: false });
  assert.deepEqual(sslConfig('postgresql://u:s@outro.host:5432/t', { DB_CA_SUPABASE: '1' }), { rejectUnauthorized: false });
});

test('db TLS: DB_CA verifica certificado', () => {
  assert.deepEqual(sslConfig(POOLER, { DB_CA: 'a\\nb' }), { ca: 'a\nb', rejectUnauthorized: true });
});

test('db TLS: DB_CA_SUPABASE=1 usa CA raiz da Supabase do repo', () => {
  const c = sslConfig(POOLER, { DB_CA_SUPABASE: '1' });
  assert.equal(c.rejectUnauthorized, true);
  const x = new crypto.X509Certificate(c.ca);
  assert.match(x.subject, /CN=Supabase Root 2021 CA/);
  assert.equal(x.fingerprint256, '80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA');
  assert.ok(new Date(x.validTo) > new Date('2030-01-01'));
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'db', 'supabase-ca.crt')));
  assert.equal(sslConfig('postgresql://u:s@db.trtrxkkanlmdtwlancbt.supabase.co:5432/p', { DB_CA_SUPABASE: '1' }).rejectUnauthorized, true);
});
