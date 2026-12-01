// Motor do atendimento: mensagem chega -> IA decide -> regras validam -> responde -> avisa integrações.
// Toda regra de negócio fica aqui e em logica.js (testáveis); a IA nunca tem a palavra final na agenda.
const db = require('./db');
const L = require('./logica');
const ia = require('./ia');
const evo = require('./evolution');
const { conferirUrlExterna } = require('./rede');

// Explica a falha de envio em palavras simples para o atendente.
function motivoFalhaEnvio(e) {
  const m = String(e?.message || '');
  if (e?.status === 404 || /does not exist|not exist|Connection Closed|close/i.test(m)) return 'A resposta não chegou ao cliente: o WhatsApp da academia está desconectado. Reconecte na aba WhatsApp e responda por aqui.';
  if (/não respondeu|não conectado|indispon/i.test(m)) return 'A resposta não chegou ao cliente: o servidor do WhatsApp está fora do ar no momento. Tente responder por aqui em alguns minutos.';
  return 'A resposta não chegou ao cliente. Confira a conexão na aba WhatsApp e responda por aqui.';
}

const chaveIA = (academia) => academia.config?.gemini_key || process.env.GEMINI_API_KEY;

async function ocupados(academiaId, cliente = db) {
  const exec = cliente.query ? (s, p) => cliente.query(s, p).then((r) => r.rows || r) : db.q;
  const rows = await exec("SELECT inicio, fim FROM agendamentos WHERE academia_id = $1 AND status = 'confirmado' AND fim > now()", [academiaId]);
  return rows.map((r) => ({ inicio: new Date(r.inicio), fim: new Date(r.fim) }));
}

// Avisa o n8n (e o webhook próprio da academia, se houver). Nunca derruba o atendimento.
async function emitirEvento(academia, tipo, dados) {
  const destinos = [];
  const n8n = await db.ajuste('n8n_url').catch(() => null);
  // n8n da VPS: leva a INFRA_KEY no cabeçalho para o fluxo poder conferir que veio da MeuZapi
  if (n8n) destinos.push({ url: `${n8n.replace(/\/$/, '')}/n8n/webhook/meuzapi-eventos`, chave: process.env.INFRA_KEY || '' });
  // Webhook próprio da academia: conferido de novo na hora (o DNS pode ter mudado)
  if (academia.config?.webhook_url) {
    const seguro = await conferirUrlExterna(academia.config.webhook_url).catch(() => null);
    if (seguro) destinos.push({ url: seguro });
  }
  const corpo = JSON.stringify({ tipo, academia: { id: academia.id, nome: academia.nome }, ...dados, em: new Date().toISOString() });
  await Promise.allSettled(destinos.map(async ({ url, chave }) => {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 3000);
    try {
      await fetch(url, {
        method: 'POST', redirect: 'manual', signal: ctl.signal, body: corpo,
        headers: { 'Content-Type': 'application/json', ...(chave ? { 'x-meuzapi-chave': chave } : {}) },
      });
    } finally {
      clearTimeout(t);
    }
  }));
}

// Grava a decisão da IA (agenda com trava, funil, pausa do robô) numa transação.
async function aplicarDecisao(academia, leadId, dec) {
  const cfg = L.normalizarConfig(academia.config);
  return db.transacao(async (c) => {
    const { rows: [lead] } = await c.query('SELECT * FROM leads WHERE id = $1 AND academia_id = $2 FOR UPDATE', [leadId, academia.id]);
    if (!lead) throw new Error('lead não encontrado');
    let texto = dec.resposta;
    let acao = dec.acao;
    let motivo = dec.motivo;
    let agendamento = null;

    if (acao === 'agendar') {
      await c.query('SELECT pg_advisory_xact_lock($1)', [academia.id]); // 2 pessoas nunca no mesmo horário
      const livres = L.horariosLivres(await ocupados(academia.id, c), cfg.agenda);
      const pedido = dec.agendamento && L.parseLocal(dec.agendamento.inicio);
      const chave = pedido && L.fmt(pedido);
      if (chave && livres.includes(chave)) {
        const fim = new Date(pedido.getTime() + (Number(cfg.agenda.duracao) || 60) * 60000);
        // Só tipos que a academia liberou; se a IA pedir outro, usa o primeiro liberado
        const liberados = (cfg.agenda.tipos || []).filter((t) => L.TIPOS[t]);
        const tipo = liberados.includes(dec.agendamento.tipo) ? dec.agendamento.tipo : (liberados[0] || 'aula_experimental');
        const { rows: [ag] } = await c.query(
          'INSERT INTO agendamentos (academia_id, lead_id, tipo, inicio, fim) VALUES ($1, $2, $3, $4, $5) RETURNING *',
          [academia.id, lead.id, tipo, pedido, fim]);
        agendamento = ag;
      } else {
        const opcoes = livres.slice(0, 3).map(L.rotuloHorario).join(', ');
        if (opcoes) {
          texto = `Poxa, esse horário não está mais disponível. Tenho estes: ${opcoes}. Qual fica melhor?`;
          acao = 'nenhuma';
          motivo = `horário pedido (${dec.agendamento?.inicio || '?'}) indisponível — ofereci outros`;
        } else {
          texto = 'Poxa, a agenda dos próximos dias está cheia. Vou pedir pra equipe te chamar, tá bom?';
          acao = 'transbordo';
          motivo = 'agenda cheia';
        }
      }
    }

    const etapa = L.definirEtapa(lead.etapa, acao, !!agendamento);
    const pausar = acao === 'transbordo';
    await c.query(
      `UPDATE leads SET etapa = $2, bot_ativo = $3, pausado_em = CASE WHEN $4 THEN now() ELSE pausado_em END,
       nome = COALESCE(nome, $5), objetivo = COALESCE($6, objetivo), atualizado_em = now() WHERE id = $1`,
      [lead.id, etapa, pausar ? false : lead.bot_ativo, pausar, dec.nome, dec.objetivo]);
    await c.query(
      "INSERT INTO mensagens (academia_id, lead_id, direcao, autor, texto, acao, motivo) VALUES ($1, $2, 'saida', 'ia', $3, $4, $5)",
      [academia.id, lead.id, texto, acao, motivo]);
    return { lead: { ...lead, etapa }, texto, acao, motivo, etapa, agendamento };
  });
}

// Fluxo completo de uma mensagem recebida no WhatsApp.
async function processarEntrada(academia, msg) {
  const lead = await db.q1(
    `INSERT INTO leads (academia_id, telefone, nome) VALUES ($1, $2, $3)
     ON CONFLICT (academia_id, telefone) DO UPDATE SET nome = COALESCE(leads.nome, EXCLUDED.nome), atualizado_em = now()
     RETURNING *`, [academia.id, msg.telefone, msg.nome]);
  const ins = await db.q(
    `INSERT INTO mensagens (academia_id, lead_id, direcao, autor, texto, wa_id) VALUES ($1, $2, 'entrada', 'cliente', $3, $4)
     ON CONFLICT (academia_id, wa_id) DO NOTHING RETURNING id`, [academia.id, lead.id, msg.texto, msg.wa_id]);
  if (!ins.length) return { status: 'duplicada' };
  if (academia.status !== 'ativa') return { status: 'academia_inativa', lead };
  try {
    return await responder(academia, lead, msg);
  } catch (e) {
    // Falhou antes de responder: apaga o registro para o reenvio do WhatsApp ser processado de novo
    await db.q('DELETE FROM mensagens WHERE id = $1', [ins[0].id]).catch(() => {});
    throw e;
  }
}

async function responder(academia, lead, msg) {

  // Devolve o robô sozinho depois de X horas pausado, se a academia quiser.
  const horas = Number(academia.config?.devolver_robo_horas) || 0;
  if (!lead.bot_ativo && horas > 0 && lead.pausado_em && Date.now() - new Date(lead.pausado_em) > horas * 3600e3) {
    await db.q('UPDATE leads SET bot_ativo = true, pausado_em = NULL WHERE id = $1', [lead.id]);
    lead.bot_ativo = true;
  }
  if (!lead.bot_ativo) {
    await emitirEvento(academia, 'mensagem_para_humano', { lead: resumoLead(lead), texto: msg.texto });
    return { status: 'humano_atendendo', lead };
  }

  const historico = (await db.q(
    'SELECT direcao, texto FROM mensagens WHERE lead_id = $1 ORDER BY criado_em DESC, id DESC LIMIT 20', [lead.id])).reverse();
  const cfg = L.normalizarConfig(academia.config);
  const livres = L.horariosLivres(await ocupados(academia.id), cfg.agenda);
  const corpo = L.montarPedidoGemini(L.montarPrompt(cfg), lead, historico, livres);
  const dec = L.corrigirDecisao(L.interpretarGemini(await ia.chamarGemini(corpo, chaveIA(academia))), msg.texto, cfg);
  const r = await aplicarDecisao(academia, lead.id, dec);

  let enviado = true;
  try {
    await evo.enviarTexto(academia.instancia, lead.telefone, r.texto);
  } catch (e) {
    enviado = false;
    await db.q("INSERT INTO mensagens (academia_id, lead_id, direcao, autor, texto) VALUES ($1, $2, 'saida', 'sistema', $3)",
      [academia.id, lead.id, `⚠️ ${motivoFalhaEnvio(e)}`]);
    console.error(`[envio] academia ${academia.id}:`, e.message); // detalhe técnico só no registro interno
  }

  if (r.agendamento) await emitirEvento(academia, 'agendou', { lead: resumoLead(r.lead), agendamento: { tipo: r.agendamento.tipo, inicio: L.fmt(new Date(r.agendamento.inicio)) } });
  if (r.acao === 'transbordo') await emitirEvento(academia, 'precisa_humano', { lead: resumoLead(r.lead), motivo: r.motivo, texto: msg.texto });
  return { status: 'respondida', enviado, ...r };
}

const resumoLead = (l) => ({ id: l.id, telefone: l.telefone, nome: l.nome, etapa: l.etapa });

// "Testar o robô": mesma IA e mesmas regras, sem gravar nada e sem WhatsApp.
async function simularConversa(academia, configRascunho, historico) {
  const cfg = L.normalizarConfig(configRascunho || academia.config);
  const livres = L.horariosLivres(await ocupados(academia.id), cfg.agenda);
  const corpo = L.montarPedidoGemini(L.montarPrompt(cfg), { nome: null }, historico.slice(-20), livres);
  const chave = cfg.gemini_key || process.env.GEMINI_API_KEY;
  const bruto = await ia.chamarGemini(corpo, chave);
  const ultima = [...historico].reverse().find((m) => m.direcao === 'entrada');
  const dec = L.corrigirDecisao(L.interpretarGemini(bruto), ultima?.texto, cfg);
  let observacao = null;
  if (dec.acao === 'agendar') {
    const pedido = dec.agendamento && L.parseLocal(dec.agendamento.inicio);
    observacao = pedido && livres.includes(L.fmt(pedido))
      ? `Na vida real, agendaria ${L.TIPOS[dec.agendamento.tipo] || 'aula experimental'} para ${L.rotuloHorario(L.fmt(pedido))}.`
      : 'Na vida real, esse horário seria recusado e o robô ofereceria outros.';
  }
  if (dec.acao === 'transbordo') observacao = 'Na vida real, a conversa iria para "Precisa de humano" e o robô pausaria.';
  return { ...dec, observacao, simulado: ia.modoSimulado(chave) };
}

module.exports = { motivoFalhaEnvio, processarEntrada, simularConversa, aplicarDecisao, emitirEvento, ocupados };
