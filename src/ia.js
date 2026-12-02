// Chamada à IA de conversa (Gemini) com novas tentativas, troca automática de modelo aposentado
// e modo simulado para testes sem chave.

function modoSimulado(chave) {
  return !chave || chave === 'simulado';
}
const L = require('./logica');

const API = 'https://generativelanguage.googleapis.com/v1beta';
// Fila de modelos (testada em 01/12/2026 no plano grátis): os "Lite" respondem em ~1 s;
// os Flash cheios vivem lotados (503). Se um falhar, passa na hora para o próximo.
const FILA_PADRAO = ['gemini-flash-lite-latest', 'gemini-3.1-flash-lite', 'gemini-flash-latest', 'gemini-3.8-flash', 'gemini-3.7-flash'];
const APOSENTADOS = /^gemini-(1\.|2\.0|2\.5)/; // não existem mais para contas novas
let modeloQueFuncionou = null; // lembra o último que respondeu (por instância)

function fila() {
  const env = process.env.GEMINI_MODEL;
  const lista = [modeloQueFuncionou, env && !APOSENTADOS.test(env) ? env : null, ...FILA_PADRAO].filter(Boolean);
  return [...new Set(lista)];
}
const MODELO = () => fila()[0];

// Último recurso: pergunta à própria chave quais modelos existem e escolhe um Flash utilizável.
async function descobrirModelo(chave, jaTentados) {
  const r = await fetch(`${API}/models?pageSize=200`, { headers: { 'x-goog-api-key': chave }, signal: AbortSignal.timeout(5000) });
  const j = await r.json().catch(() => ({}));
  const nomes = (j.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map((m) => m.name.replace(/^models\//, ''))
    .filter((n) => /flash/.test(n) && !/(image|tts|live|audio|embedding|vision|exp|thinking|omni)/.test(n) && !APOSENTADOS.test(n) && !jaTentados.has(n));
  const versao = (n) => Number((n.match(/(\d+(?:\.\d+)?)/) || [0, 0])[1]);
  const nota = (n) => (/lite/.test(n) ? 100 : 0) + versao(n) - (/preview/.test(n) ? 5 : 0);
  return nomes.sort((a, b) => nota(b) - nota(a))[0] || null;
}

async function tentar(modelo, corpo, chave, ms) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(`${API}/models/${encodeURIComponent(modelo)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave },
      body: JSON.stringify(corpo),
      signal: ctl.signal,
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok) return { ok: true, j };
    return { ok: false, status: r.status, msg: j?.error?.message || '' };
  } catch (e) {
    return { ok: false, status: 0, msg: e.name === 'AbortError' ? 'tempo esgotado' : e.message };
  } finally {
    clearTimeout(timer);
  }
}

async function chamarGemini(corpo, chave) {
  if (modoSimulado(chave)) return simular(corpo);
  const inicio = Date.now();
  const LIMITE_TOTAL = 30000; // espera de agrupar + IA + envio cabem nos 60 s da Vercel
  const tentados = new Set();
  let ultimo = { status: 0, msg: 'IA não respondeu' };
  const candidatos = fila();
  for (let i = 0; i < candidatos.length + 1; i++) {
    let modelo = candidatos[i];
    if (!modelo) modelo = await descobrirModelo(chave, tentados).catch(() => null); // último recurso
    if (!modelo || tentados.has(modelo)) break;
    const resta = LIMITE_TOTAL - (Date.now() - inicio);
    if (resta < 3000) break;
    tentados.add(modelo);
    const r = await tentar(modelo, corpo, chave, Math.min(12000, resta));
    if (r.ok) { modeloQueFuncionou = modelo; return r.j; }
    ultimo = r;
    console.error(`[ia] ${modelo} falhou (${r.status} ${String(r.msg).slice(0, 80)}); tentando o próximo`);
    if ([400, 401, 403].includes(r.status) && !/model|not found|no longer/i.test(r.msg)) break; // chave ou pedido inválido: trocar de modelo não resolve
  }
  return { error: { message: `${ultimo.status || ''} ${ultimo.msg}`.trim(), status: ultimo.status } };
}

// IA de mentirinha, previsível, para testar o fluxo inteiro sem gastar cota.
function simular(corpo) {
  const sistema = corpo.systemInstruction.parts[0].text;
  const ult = [...corpo.contents].reverse().find((c) => c.role === 'user');
  const msg = (ult ? ult.parts[0].text.split('\n').pop() : '').toLowerCase();
  const livres = [...sistema.matchAll(/^- (\d{4}-\d\d-\d\d) \([^)]*\): (.+)$/gm)].flatMap((m) => m[2].split(', ').map((h) => `${m[1]} ${h}`));
  const nome = /"([^"]+)" no WhatsApp/.exec(sistema)?.[1] || 'academia';
  let r;
  if (/desconto|negoci|mais barato|reclam|cancel|atendente|falar com (uma )?pessoa|humano/.test(msg)) {
    r = { resposta: 'Vou chamar alguém da equipe pra te ajudar com isso, só um instante! 😊', acao: 'transbordo', motivo: 'pediu negociação/atendente (simulado)' };
  } else {
    const hora = /(\d{1,2})\s*(?:h|:00|horas)/.exec(msg);
    const escolhido = hora && livres.find((l) => Number(l.slice(11, 13)) === Number(hora[1]));
    if (escolhido) {
      r = { resposta: `Prontinho! Agendei pra ${L.rotuloHorario(escolhido)}. Te esperamos! 💪`, acao: 'agendar', motivo: 'confirmou horário (simulado)', agendamento: { tipo: /avalia/.test(msg) ? 'avaliacao_fisica' : 'aula_experimental', inicio: escolhido } };
    } else if (/agend|marcar|experimental|avalia|hor[aá]rio|visita/.test(msg)) {
      const op = livres.slice(0, 3).map(L.rotuloHorario);
      r = op.length
        ? { resposta: `Claro! Tenho estes horários: ${op.join(', ')}. Qual fica melhor? (é só responder com a hora, ex.: ${livres[0].slice(11, 13)}h)`, acao: 'nenhuma', motivo: 'ofereceu horários (simulado)' }
        : { resposta: 'A agenda está cheia nos próximos dias, vou pedir pra equipe te chamar!', acao: 'transbordo', motivo: 'sem horários livres (simulado)' };
    } else {
      r = { resposta: `Oi! Aqui é a atendente virtual da ${nome} 😊 Quer conhecer a academia com uma aula experimental grátis?`, acao: 'nenhuma', motivo: 'saudação (simulado)' };
    }
  }
  return { candidates: [{ content: { parts: [{ text: JSON.stringify({ nome: null, objetivo: null, agendamento: null, ...r }) }] } }], simulado: true };
}

module.exports = { chamarGemini, modoSimulado, MODELO };
