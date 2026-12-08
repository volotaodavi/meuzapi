// Cliente da Evolution API (WhatsApp) que roda na VPS, acessada pelo túnel da Cloudflare.
const db = require('./db');

async function base() {
  const url = (await db.ajuste('evolution_url').catch(() => null)) || process.env.EVOLUTION_URL;
  if (!url) throw new Error('Servidor do WhatsApp ainda não conectado (a VPS não avisou o endereço)');
  return url.replace(/\/$/, '');
}

async function chamar(metodo, caminho, corpo) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 15000);
  try {
    const r = await fetch(`${await base()}${caminho}`, {
      method: metodo,
      headers: { apikey: process.env.EVOLUTION_API_KEY || '', 'Content-Type': 'application/json' },
      body: corpo ? JSON.stringify(corpo) : undefined,
      signal: ctl.signal,
    });
    const txt = await r.text();
    let j;
    try { j = JSON.parse(txt); } catch { j = { texto: txt }; }
    if (!r.ok) {
      const det = j?.response?.message || j?.message || txt;
      const e = new Error(`WhatsApp respondeu ${r.status}: ${Array.isArray(det) ? det.join('; ') : String(det).slice(0, 200)}`);
      e.status = r.status;
      e.incerto = r.status === 504 || r.status === 524; // túnel estourou o tempo: pode ter saído
      throw e;
    }
    return j;
  } catch (e) {
    if (e.name === 'AbortError') {
      const x = new Error('Servidor do WhatsApp não respondeu (VPS desligada ou túnel caído?)');
      x.incerto = true; // o pedido saiu e a resposta não voltou: a mensagem pode ter chegado
      throw x;
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

const enc = encodeURIComponent;

module.exports = {
  base,
  criarInstancia: (nome, webhookUrl) => chamar('POST', '/instance/create', {
    instanceName: nome,
    integration: 'WHATSAPP-BAILEYS',
    qrcode: true,
    webhook: { url: webhookUrl, byEvents: false, base64: false, events: ['MESSAGES_UPSERT'] },
  }),
  atualizarWebhook: (nome, webhookUrl) => chamar('POST', `/webhook/set/${enc(nome)}`, {
    webhook: { enabled: true, url: webhookUrl, byEvents: false, base64: false, events: ['MESSAGES_UPSERT'] },
  }),
  conectar: (nome) => chamar('GET', `/instance/connect/${enc(nome)}`),
  estado: (nome) => chamar('GET', `/instance/connectionState/${enc(nome)}`),
  desconectar: (nome) => chamar('DELETE', `/instance/logout/${enc(nome)}`),
  apagar: (nome) => chamar('DELETE', `/instance/delete/${enc(nome)}`),
  // "digitando…" no WhatsApp do cliente (só visual; falhar aqui nunca atrapalha o atendimento)
  digitando: (nome, numero, ms = 4000) => chamar('POST', `/chat/sendPresence/${enc(nome)}`, { number: numero, presence: 'composing', delay: ms }),
  enviarTexto: (nome, numero, texto) => chamar('POST', `/message/sendText/${enc(nome)}`, { number: numero, text: texto, delay: 1200 }),
};
