// Cliente do emissor de NFS-e (nfse/README.md), que roda na Cloudflare e fala com o Sistema Nacional NFS-e.
// Fica desligado até existirem NFSE_URL, NFSE_TOKEN e NFSE_CODIGO_SERVICO (código de tributação, 6 dígitos).
const ligado = () => Boolean(process.env.NFSE_URL && process.env.NFSE_TOKEN && process.env.NFSE_CODIGO_SERVICO);

// Data de hoje em Brasília (AAAA-MM-DD)
const hojeBrasilia = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });

// Competência da mensalidade: mês passado = último dia do mês; mês atual = hoje (o governo não aceita data futura).
function competencia(mes) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(mes))) throw new Error('Mês inválido (use AAAA-MM)');
  const hoje = hojeBrasilia();
  if (mes > hoje.slice(0, 7)) throw new Error('Não dá para emitir nota de um mês que ainda não começou');
  if (mes === hoje.slice(0, 7)) return hoje;
  const [a, m] = mes.split('-').map(Number);
  return new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10);
}

// Emite (ou consulta, se o id já existir). Devolve { http, nota } com a resposta do emissor.
async function emitir({ id, competencia: comp, tomador, descricao, valorCentavos }) {
  const corpo = {
    id,
    competence: comp,
    serviceCode: process.env.NFSE_CODIGO_SERVICO,
    ...(process.env.NFSE_CODIGO_NBS ? { nbsCode: process.env.NFSE_CODIGO_NBS } : {}),
    description: descricao,
    valueCents: valorCentavos,
    taker: { taxId: tomador.documento, name: tomador.nome, ...(tomador.email ? { email: tomador.email } : {}) },
  };
  const r = await fetch(`${process.env.NFSE_URL.replace(/\/$/, '')}/v1/notas`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.NFSE_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify(corpo),
    signal: AbortSignal.timeout(25000),
  });
  return { http: r.status, nota: await r.json().catch(() => ({})) };
}

module.exports = { ligado, competencia, emitir, hojeBrasilia };
