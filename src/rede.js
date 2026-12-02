// Garante que um endereço digitado pelo parceiro (webhook de integração) aponta para a internet pública,
// e não para a rede interna do servidor (proteção contra SSRF).
const dns = require('dns').promises;
const net = require('net');

function ipPrivado(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31)
      || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  const v = ip.toLowerCase();
  // IPv4 embutido em IPv6 (::ffff:1.2.3.4 ou ::ffff:7f00:1, NAT64 64:ff9b::, 6to4 2002:): confere o IPv4 de dentro
  const emb = /^(?:::ffff:(?:0:)?|64:ff9b::|::)([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(v);
  if (emb) { const a = parseInt(emb[1], 16), b = parseInt(emb[2], 16); return ipPrivado(`${a >> 8}.${a & 255}.${b >> 8}.${b & 255}`); }
  const pont = /^(?:::ffff:(?:0:)?|64:ff9b::|::)(\d+\.\d+\.\d+\.\d+)$/.exec(v);
  if (pont) return ipPrivado(pont[1]);
  if (v.startsWith('64:ff9b:') || v.startsWith('2002:') || v.startsWith('::ffff:')) return true; // formas raras: bloqueia
  // Só aceita endereço público global (2000::/3); bloqueia loopback, local, link-local, multicast e documentação
  if (!/^[23][0-9a-f]{0,3}:/.test(v) || v.startsWith('2001:db8') || v.startsWith('2001:0db8')) return true;
  return false;
}

// Lança erro com mensagem amigável se o endereço não for seguro.
async function conferirUrlExterna(texto) {
  let u;
  try { u = new URL(texto); } catch { throw new Error('Endereço inválido'); }
  if (u.protocol !== 'https:') throw new Error('O endereço precisa começar com https://');
  if (u.username || u.password) throw new Error('O endereço não pode ter usuário e senha');
  const host = u.hostname.replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) throw new Error('Endereço interno não é permitido');
  const ips = net.isIP(host) ? [host] : (await dns.lookup(host, { all: true }).catch(() => [])).map((r) => r.address);
  if (!ips.length) throw new Error('Não encontrei esse endereço na internet');
  if (ips.some(ipPrivado)) throw new Error('Endereço interno não é permitido');
  return u.toString();
}

module.exports = { conferirUrlExterna, ipPrivado };
