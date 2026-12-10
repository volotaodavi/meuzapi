// Cliente do emissor de NFS-e (nfse/README.md), que roda na Cloudflare e fala com o Sistema Nacional NFS-e.
// Fica desligado até existirem NFSE_URL e NFSE_TOKEN (o "fio": nfse/ligar.sh).
const ligado = () => Boolean(process.env.NFSE_URL && process.env.NFSE_TOKEN);
// Código de tributação nacional (lista oficial da LC 116 no gov.br/nfse): 01.03.01, processamento de dados,
// aplicativos e sistemas de informação. Assinatura de software na nuvem (SaaS). Trocável por NFSE_CODIGO_SERVICO.
const codigoServico = () => process.env.NFSE_CODIGO_SERVICO || '010301';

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
    serviceCode: codigoServico(),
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

module.exports = { ligado, codigoServico, competencia, emitir, hojeBrasilia };
