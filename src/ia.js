// Chamada ao Gemini (com 1 nova tentativa) + modo simulado para testes sem chave.
const L = require('./logica');

const MODELO = () => process.env.GEMINI_MODEL || 'gemini-2.5-flash';

function modoSimulado(chave) {
  return !chave || chave === 'simulado';
}

async function chamarGemini(corpo, chave) {
  if (modoSimulado(chave)) return simular(corpo);
  let ultimo;
  for (let tentativa = 1; tentativa <= 2; tentativa++) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 25000);
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODELO())}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave },
        body: JSON.stringify(corpo),
        signal: ctl.signal,
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok) return j;
      ultimo = { error: { message: `${r.status} ${j?.error?.message || ''}`.trim() } };
      if (![429, 500, 503].includes(r.status)) return ultimo;
    } catch (e) {
      ultimo = { error: { message: e.name === 'AbortError' ? 'tempo esgotado' : e.message } };
    } finally {
      clearTimeout(timer);
    }
    if (tentativa === 1) await new Promise((ok) => setTimeout(ok, 1500));
  }
  return ultimo;
}

// IA de mentirinha, previsível, para testar o fluxo inteiro sem gastar cota.
function simular(corpo) {
  const sistema = corpo.systemInstruction.parts[0].text;
  const ult = [...corpo.contents].reverse().find((c) => c.role === 'user');
  const msg = (ult ? ult.parts[0].text.split('\n').pop() : '').toLowerCase();
  const livres = [...sistema.matchAll(/^- (\d{4}-\d\d-\d\d \d\d:\d\d) \(/gm)].map((m) => m[1]);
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
