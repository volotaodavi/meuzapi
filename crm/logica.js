// Regras de negócio puras (sem banco), para poder testar isoladamente.

function cfg() {
  return {
    inicio: Number(process.env.HORA_INICIO || 6),
    fim: Number(process.env.HORA_FIM || 21),
    dur: Number(process.env.DURACAO_MIN || 60),
    dias: String(process.env.DIAS_SEMANA || '1,2,3,4,5,6').split(',').map(Number),
  };
}

const pad = (n) => String(n).padStart(2, '0');
const DIAS_NOME = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

function fmt(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// "2026-12-01 09:00" -> Date no fuso local (TZ=America/Sao_Paulo no container)
function parseLocal(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(String(s || '').trim());
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
}

// Lista horários livres dos próximos `dias`, com 1h de antecedência mínima.
// ocupados: [{inicio: Date, fim: Date}]
function horariosLivres(ocupados, agora = new Date(), dias = 7, limite = 40) {
  const c = cfg();
  const minimo = new Date(agora.getTime() + 60 * 60000);
  const livres = [];
  for (let d = 0; d < dias && livres.length < limite; d++) {
    const base = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + d);
    if (!c.dias.includes(base.getDay())) continue;
    for (let min = c.inicio * 60; min + c.dur <= c.fim * 60; min += c.dur) {
      const ini = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 0, min);
      if (ini < minimo) continue;
      const fim = new Date(ini.getTime() + c.dur * 60000);
      if (ocupados.some((o) => ini < o.fim && fim > o.inicio)) continue;
      livres.push(fmt(ini));
      if (livres.length >= limite) break;
    }
  }
  return livres;
}

function rotuloHorario(s) {
  const d = parseLocal(s);
  return d ? `${DIAS_NOME[d.getDay()]} ${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}` : s;
}

// Monta o corpo da chamada ao Gemini (generateContent).
function montarPedidoGemini(prompt, lead, historico, livres, agora = new Date()) {
  const contexto = [
    `HOJE: ${fmt(agora)} (${DIAS_NOME[agora.getDay()]})`,
    `CLIENTE: nome=${lead.nome || 'desconhecido'}; objetivo=${lead.objetivo || 'desconhecido'}`,
    'HORÁRIOS LIVRES (formato AAAA-MM-DD HH:mm):',
    ...(livres.length ? livres.map((h) => `- ${h} (${rotuloHorario(h)})`) : ['- nenhum horário livre nos próximos dias']),
  ].join('\n');

  // Gemini exige alternância user/model: junta mensagens seguidas do mesmo lado.
  const contents = [];
  for (const m of historico) {
    const role = m.direcao === 'entrada' ? 'user' : 'model';
    const ult = contents[contents.length - 1];
    if (ult && ult.role === role) ult.parts[0].text += `\n${m.texto}`;
    else contents.push({ role, parts: [{ text: m.texto }] });
  }
  while (contents.length && contents[0].role !== 'user') contents.shift();

  return {
    systemInstruction: { parts: [{ text: `${prompt}\n\n${contexto}` }] },
    contents,
    generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
  };
}

const FALLBACK = 'Só um instante que já vou te responder 😊';

// Lê a resposta do Gemini. Se vier quebrada, manda para um humano.
function interpretarGemini(resp) {
  const texto = (resp?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
  if (!texto) return { resposta: FALLBACK, acao: 'transbordo' };
  try {
    const j = JSON.parse(texto.replace(/^```(json)?/i, '').replace(/```$/, '').trim());
    return {
      resposta: String(j.resposta || FALLBACK),
      acao: ['agendar', 'transbordo'].includes(j.acao) ? j.acao : 'nenhuma',
      nome: j.nome || null,
      objetivo: j.objetivo || null,
      agendamento: j.agendamento && j.agendamento.inicio ? j.agendamento : null,
    };
  } catch {
    return { resposta: texto, acao: 'nenhuma' };
  }
}

// Etapas do funil: novo -> em_atendimento -> agendado -> humano -> ganho | perdido
// REGRA DE NEGÓCIO — ajuste aqui conforme a academia trabalha.
function definirEtapa(etapaAtual, acao, agendou) {
  if (['ganho', 'perdido'].includes(etapaAtual)) return etapaAtual; // fechados só mudam à mão
  if (acao === 'transbordo') return 'humano';
  if (agendou) return 'agendado';
  if (etapaAtual === 'novo') return 'em_atendimento';
  return etapaAtual;
}

module.exports = { cfg, fmt, parseLocal, horariosLivres, rotuloHorario, montarPedidoGemini, interpretarGemini, definirEtapa };
