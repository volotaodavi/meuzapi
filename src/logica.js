// Regras de negócio puras (sem banco, sem rede) — testáveis isoladamente.
// Tudo em horário de Brasília (UTC-3, sem horário de verão desde 2019),
// independente do fuso do servidor (a Vercel roda em UTC).

const OFFSET_MS = -3 * 60 * 60000; // America/Sao_Paulo
const pad = (n) => String(n).padStart(2, '0');
const DIAS_NOME = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const TIPOS = { aula_experimental: 'aula experimental', avaliacao_fisica: 'avaliação física' };

// "Relógio de parede" de Brasília: um Date cujos getters UTC mostram a hora local.
const parede = (d) => new Date(d.getTime() + OFFSET_MS);

function fmt(d) {
  const p = parede(d);
  return `${p.getUTCFullYear()}-${pad(p.getUTCMonth() + 1)}-${pad(p.getUTCDate())} ${pad(p.getUTCHours())}:${pad(p.getUTCMinutes())}`;
}

// "2026-12-01 09:00" (horário de Brasília) -> Date real
function parseLocal(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(String(s || '').trim());
  if (!m) return null;
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - OFFSET_MS);
}

const CONFIG_PADRAO = {
  dados: { nome: '', endereco: '', funcionamento: '', contato: '' },
  planos: [],
  modalidades: '',
  experimental: 'Aula experimental grátis, 1 por pessoa.',
  avaliacao: 'Avaliação física grátis para novos alunos.',
  faq: [],
  frases: '',
  tom: 'simpatico',
  transbordo: { desconto: true, reclamacao: true, cancelamento: true, pessoa: true, desconhecido: true, extras: [] },
  agenda: { inicio: 6, fim: 21, duracao: 60, dias: [1, 2, 3, 4, 5, 6], tipos: ['aula_experimental', 'avaliacao_fisica'], antecedencia_min: 60 },
  devolver_robo_horas: 0,
};

// Junta a config salva com os padrões (campos faltando não quebram nada).
function normalizarConfig(c = {}) {
  const p = CONFIG_PADRAO;
  return {
    ...p,
    ...c,
    dados: { ...p.dados, ...(c.dados || {}) },
    transbordo: { ...p.transbordo, ...(c.transbordo || {}) },
    agenda: { ...p.agenda, ...(c.agenda || {}) },
    planos: Array.isArray(c.planos) ? c.planos : [],
    faq: Array.isArray(c.faq) ? c.faq : [],
  };
}

// Horários livres dos próximos `dias`, respeitando antecedência mínima.
// ocupados: [{inicio: Date, fim: Date}]
function horariosLivres(ocupados, agenda, agora = new Date(), dias = 7, limite = 40) {
  const a = normalizarConfig({ agenda }).agenda;
  const ini0 = Number(a.inicio), fim0 = Number(a.fim), dur = Number(a.duracao) || 60;
  const diasOk = (a.dias || []).map(Number);
  const minimo = agora.getTime() + (Number(a.antecedencia_min) || 0) * 60000;
  const hoje = parede(agora);
  const livres = [];
  for (let d = 0; d < dias && livres.length < limite; d++) {
    const base = Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth(), hoje.getUTCDate() + d);
    if (!diasOk.includes(new Date(base).getUTCDay())) continue;
    for (let min = ini0 * 60; min + dur <= fim0 * 60; min += dur) {
      const ini = new Date(base + min * 60000 - OFFSET_MS);
      if (ini.getTime() < minimo) continue;
      const fim = new Date(ini.getTime() + dur * 60000);
      if (ocupados.some((o) => ini < o.fim && fim > o.inicio)) continue;
      livres.push(fmt(ini));
      if (livres.length >= limite) break;
    }
  }
  return livres;
}

function rotuloHorario(s) {
  const d = parseLocal(s);
  if (!d) return s;
  const p = parede(d);
  return `${DIAS_NOME[p.getUTCDay()]} ${pad(p.getUTCDate())}/${pad(p.getUTCMonth() + 1)} às ${pad(p.getUTCHours())}:${pad(p.getUTCMinutes())}`;
}

const TONS = {
  simpatico: 'Seja simpática, acolhedora e direta, como uma recepcionista animada. Frases curtas. No máximo 1 emoji por mensagem.',
  formal: 'Seja educada e profissional, sem gírias e sem emojis. Frases curtas.',
  descontraido: 'Seja descontraída e bem-humorada, use linguagem leve do dia a dia. Frases curtas. Até 2 emojis por mensagem.',
};

// Monta as instruções da IA a partir do que o parceiro preencheu no painel.
function montarPrompt(configBruta) {
  const c = normalizarConfig(configBruta);
  const d = c.dados;
  const linhas = [];
  linhas.push(`Você é a atendente virtual da academia "${d.nome || 'Academia'}" no WhatsApp. ${TONS[c.tom] || TONS.simpatico}`);
  linhas.push('', 'INFORMAÇÕES DA ACADEMIA:');
  if (d.endereco) linhas.push(`- Endereço: ${d.endereco}`);
  if (d.funcionamento) linhas.push(`- Funcionamento: ${d.funcionamento}`);
  if (c.planos.length) linhas.push(`- Planos: ${c.planos.filter((p) => p && p.nome).map((p) => `${p.nome}${p.preco ? ` R$ ${p.preco}` : ''}${p.detalhe ? ` (${p.detalhe})` : ''}`).join(' | ')}`);
  if (c.modalidades) linhas.push(`- Modalidades: ${c.modalidades}`);
  const tipos = (c.agenda.tipos || []).filter((t) => TIPOS[t]);
  if (tipos.includes('aula_experimental') && c.experimental) linhas.push(`- Aula experimental: ${c.experimental}`);
  if (tipos.includes('avaliacao_fisica') && c.avaliacao) linhas.push(`- Avaliação física: ${c.avaliacao}`);
  const faq = c.faq.filter((f) => f && f.pergunta && f.resposta);
  if (faq.length) {
    linhas.push('', 'PERGUNTAS FREQUENTES (responda exatamente com estas informações):');
    for (const f of faq) linhas.push(`- P: ${f.pergunta}\n  R: ${f.resposta}`);
  }
  if (c.frases) linhas.push('', `FRASES E JEITO DE FALAR QUE A ACADEMIA GOSTA:\n${c.frases}`);

  linhas.push('', 'SEU OBJETIVO:',
    '1. Tirar dúvidas usando SOMENTE as informações acima.',
    '2. Descobrir o nome e o objetivo da pessoa (emagrecer, ganhar massa, condicionamento, saúde...).');
  if (tipos.length) {
    linhas.push(`3. Convidar para ${tipos.map((t) => TIPOS[t].toUpperCase()).join(' ou ')} e agendar.`,
      '   - Só ofereça horários da lista HORÁRIOS LIVRES (ofereça 2 ou 3 opções por vez).',
      '   - Só marque (acao "agendar") depois que a pessoa confirmar um horário específico da lista.');
  }
  const t = c.transbordo;
  const regras = [];
  if (t.desconto) regras.push('pedir desconto, negociar preço ou condição especial');
  if (t.reclamacao) regras.push('reclamar de algo');
  if (t.cancelamento) regras.push('falar de cancelamento, cobrança, boleto ou assunto financeiro');
  if (t.pessoa) regras.push('pedir para falar com uma pessoa/atendente');
  if (t.desconhecido) regras.push('perguntar algo que NÃO está nas informações acima');
  for (const e of t.extras || []) if (String(e).trim()) regras.push(String(e).trim());
  if (regras.length) {
    linhas.push('', 'CHAME UM ATENDENTE HUMANO (acao "transbordo") quando a pessoa:', ...regras.map((r) => `- ${r}`),
      'Nesse caso, diga com gentileza que vai chamar alguém da equipe e não tente resolver sozinha.');
  }
  linhas.push('', 'Nunca invente preços, promoções, horários ou informações. Nunca prometa resultados físicos.',
    '', 'RESPONDA SEMPRE neste JSON, sem nada fora dele:',
    '{',
    '  "resposta": "texto que será enviado ao cliente",',
    '  "acao": "nenhuma" | "agendar" | "transbordo",',
    '  "motivo": "em poucas palavras, por que escolheu essa ação (ex.: pediu desconto; confirmou horário; dúvida respondida)",',
    '  "nome": "nome do cliente se ele disse, senão null",',
    '  "objetivo": "objetivo do cliente se ele disse, senão null",',
    '  "agendamento": { "tipo": "aula_experimental" | "avaliacao_fisica", "inicio": "AAAA-MM-DD HH:mm" } ou null',
    '}');
  return linhas.join('\n');
}

// Monta o corpo da chamada ao Gemini (generateContent).
function montarPedidoGemini(prompt, lead, historico, livres, agora = new Date()) {
  const p = parede(agora);
  const contexto = [
    `HOJE: ${fmt(agora)} (${DIAS_NOME[p.getUTCDay()]})`,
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

// Lê a resposta do Gemini. Se vier vazia/erro, manda para um humano.
function interpretarGemini(resp) {
  const texto = (resp?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
  if (!texto) {
    const erro = resp?.error?.message || resp?.erro;
    return { resposta: FALLBACK, acao: 'transbordo', motivo: erro ? `IA indisponível (${String(erro).slice(0, 80)})` : 'IA não respondeu' };
  }
  try {
    const j = JSON.parse(texto.replace(/^```(json)?/i, '').replace(/```$/, '').trim());
    return {
      resposta: String(j.resposta || FALLBACK),
      acao: ['agendar', 'transbordo'].includes(j.acao) ? j.acao : 'nenhuma',
      motivo: j.motivo ? String(j.motivo).slice(0, 200) : null,
      nome: j.nome || null,
      objetivo: j.objetivo || null,
      agendamento: j.agendamento && j.agendamento.inicio ? j.agendamento : null,
    };
  } catch {
    return { resposta: texto, acao: 'nenhuma', motivo: 'resposta fora do formato' };
  }
}

// Etapas do funil: novo -> em_atendimento -> agendado -> humano -> ganho | perdido
function definirEtapa(etapaAtual, acao, agendou) {
  if (['ganho', 'perdido'].includes(etapaAtual)) return etapaAtual; // fechados só mudam à mão
  if (acao === 'transbordo') return 'humano';
  if (agendou) return 'agendado';
  if (etapaAtual === 'novo') return 'em_atendimento';
  return etapaAtual;
}

// Extrai a mensagem útil de um webhook messages.upsert do Evolution (ou null para ignorar).
function extrairMensagemEvolution(b) {
  if (!b || String(b.event || '').toLowerCase().replace('_', '.') !== 'messages.upsert') return null;
  const d = Array.isArray(b.data) ? b.data[0] : b.data;
  if (!d || !d.key || d.key.fromMe) return null;
  let jid = d.key.remoteJid || '';
  if (jid.endsWith('@g.us') || jid === 'status@broadcast' || jid.endsWith('@newsletter')) return null;
  // Contas com "LID" (identificador sem telefone): usa o telefone real se vier; senão responde pelo próprio LID.
  if (jid.endsWith('@lid')) jid = d.key.senderPn || d.key.remoteJidAlt || jid;
  const m = d.message || {};
  const texto = m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption || m.videoMessage?.caption || '';
  if (!texto.trim()) return null;
  const telefone = jid.endsWith('@lid') ? jid : jid.split('@')[0];
  return { telefone, nome: d.pushName || null, texto: texto.trim(), wa_id: d.key.id || null };
}

module.exports = {
  CONFIG_PADRAO, TIPOS, fmt, parseLocal, normalizarConfig, horariosLivres, rotuloHorario,
  montarPrompt, montarPedidoGemini, interpretarGemini, definirEtapa, extrairMensagemEvolution, FALLBACK,
};
