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
  if (v.startsWith('::ffff:')) return ipPrivado(v.slice(7));
  return v === '::1' || v === '::' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe80');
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
