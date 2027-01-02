// Motor do atendimento: mensagem chega -> IA decide -> regras validam -> responde -> avisa integrações.
// Toda regra de negócio fica aqui e em logica.js (testáveis); a IA nunca tem a palavra final na agenda.
const db = require('./db');
const L = require('./logica');
const ia = require('./ia');
const evo = require('./evolution');
const { conferirUrlExterna } = require('./rede');
const qualificacao = require('./qualificacao');
const controle = require('./controle');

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
  // Rascunho: horário não é reservado antes da aprovação; vira pedido na Agenda (equipe confirma)
  if (dec.rascunho) cfg.agenda = { ...cfg.agenda, confirmar_equipe: true };
  return db.transacao(async (c) => {
    // Mesma ordem de travas em todo lugar (agenda e depois contato): evita impasse com a confirmação pela equipe
    if (dec.acao === 'agendar') await c.query('SELECT pg_advisory_xact_lock($1)', [academia.id]); // 2 pessoas nunca no mesmo horário
    const { rows: [lead] } = await c.query('SELECT * FROM leads WHERE id = $1 AND academia_id = $2 FOR UPDATE', [leadId, academia.id]);
    if (!lead) throw new Error('lead não encontrado');
    // Atendente assumiu enquanto a IA pensava: o robô não fala por cima
    if (!lead.bot_ativo && !dec.forcar) return { lead, pausado: true };
    let texto = dec.resposta;
    let acao = dec.acao;
    let motivo = dec.motivo;
    let agendamento = null;
    let consulta = null;

    if (acao === 'agendar') {
      const livres = L.horariosLivres(await ocupados(academia.id, c), cfg.agenda);
      const pedido = dec.agendamento && L.parseLocal(dec.agendamento.inicio);
      const chave = pedido && L.fmt(pedido);
      if (chave && livres.includes(chave) && cfg.agenda.confirmar_equipe) {
        // A academia quer conferir antes: vira pedido no painel e o cliente recebe "só um minutinho"
        const liberados = (cfg.agenda.tipos || []).filter((t) => L.TIPOS[t]);
        const tipo = liberados.includes(dec.agendamento.tipo) ? dec.agendamento.tipo : (liberados[0] || 'aula_experimental');
        await c.query("UPDATE consultas SET status = 'cancelada' WHERE lead_id = $1 AND status = 'pendente'", [lead.id]);
        const { rows: [cs] } = await c.query('INSERT INTO consultas (academia_id, lead_id, tipo, inicio) VALUES ($1, $2, $3, $4) RETURNING *', [academia.id, lead.id, tipo, pedido]);
        consulta = cs;
        texto = L.textoAguarde(chave, cfg);
        acao = 'consultar';
        motivo = `pediu ${L.rotuloHorario(chave)}; aguardando a equipe confirmar`;
      } else if (chave && livres.includes(chave)) {
        const fim = new Date(pedido.getTime() + (Number(cfg.agenda.duracao) || 60) * 60000);
        // Só tipos que a academia liberou; se a IA pedir outro, usa o primeiro liberado
        const liberados = (cfg.agenda.tipos || []).filter((t) => L.TIPOS[t]);
        const tipo = liberados.includes(dec.agendamento.tipo) ? dec.agendamento.tipo : (liberados[0] || 'aula_experimental');
        const { rows: [ag] } = await c.query(
          'INSERT INTO agendamentos (academia_id, lead_id, tipo, inicio, fim) VALUES ($1, $2, $3, $4, $5) RETURNING *',
          [academia.id, lead.id, tipo, pedido, fim]);
        agendamento = ag;
        // Aluno pediu REMARCAR no lembrete: o horário antigo é liberado
        const { rows: pedidas } = await c.query(`UPDATE agendamentos SET status = 'cancelado' WHERE lead_id = $1 AND status = 'confirmado'
          AND remarcar_pedido_em IS NOT NULL AND id <> $2 RETURNING inicio`, [lead.id, ag.id]);
        if (pedidas.length) motivo = `${motivo || 'agendou'} · remarcou a pedido do aluno`;
        // Academia escolheu "remarcar": a aula anterior do mesmo tipo é cancelada (cliente não fica com duas)
        if (cfg.agenda.remarcar) {
          const { rows: antigas } = await c.query(`UPDATE agendamentos SET status = 'cancelado' WHERE lead_id = $1 AND tipo = $2 AND status = 'confirmado'
            AND inicio > now() AND id <> $3 RETURNING inicio`, [lead.id, tipo, ag.id]);
          if (antigas.length) {
            const antes = antigas.map((x) => L.rotuloHorario(L.fmt(new Date(x.inicio)))).join(', ');
            texto = `${texto}\n\n(Remarcado: o horário anterior, ${antes}, foi liberado.)`;
            motivo = `${motivo || 'agendou'} · remarcou (cancelou ${antes})`;
          }
        }
        // A confirmação sempre cita o horário que foi gravado (a IA pode ter escrito outro)
        const hh = chave.slice(11, 13), hora = chave.slice(11);
        if (!texto.includes(hora) && !new RegExp(`\\b${Number(hh)}\\s?h`).test(texto)) texto = `${texto}\n\n📅 ${L.TIPOS[tipo]}: ${L.rotuloHorario(chave)}`;
      } else {
        const alternativa = L.textoSemVaga(chave, livres, cfg);
        if (alternativa) {
          texto = alternativa;
          acao = 'nenhuma';
          motivo = `horário pedido (${dec.agendamento?.inicio || '?'}) indisponível, ofereci outros`;
        } else {
          texto = 'Poxa, a agenda dos próximos dias está cheia. Vou pedir pra equipe te chamar, tá bom?';
          acao = 'transbordo';
          motivo = 'agenda cheia';
        }
      }
    }

    let resumo = null;
    if (acao === 'transbordo') {
      const { rows: ult } = await c.query("SELECT texto FROM mensagens WHERE lead_id = $1 AND direcao = 'entrada' ORDER BY criado_em DESC, id DESC LIMIT 3", [lead.id]);
      resumo = (dec.resumo && String(dec.resumo).trim())
        || L.resumoPadrao({ nome: lead.nome || dec.nome, objetivo: dec.objetivo || lead.objetivo }, motivo, ult.map((x) => x.texto).reverse());
      await c.query('UPDATE leads SET resumo_equipe = $2, resumo_em = now() WHERE id = $1', [lead.id, resumo.slice(0, 400)]);
    }
    const etapa = L.definirEtapa(lead.etapa, acao, !!agendamento);
    const pausar = acao === 'transbordo';
    await c.query(
      `UPDATE leads SET etapa = $2, bot_ativo = $3, pausado_em = CASE WHEN $4 THEN now() ELSE pausado_em END,
       nome = COALESCE(nome, $5), objetivo = COALESCE($6, objetivo), atualizado_em = now() WHERE id = $1`,
      [lead.id, etapa, pausar ? false : lead.bot_ativo, pausar, dec.nome, dec.objetivo]);
    // Modo rascunho: a resposta fica esperando a equipe aprovar no painel (a sugestão anterior sai de cena)
    if (dec.rascunho) await c.query("UPDATE mensagens SET autor = 'descartado' WHERE lead_id = $1 AND autor = 'rascunho'", [lead.id]);
    await c.query(
      "INSERT INTO mensagens (academia_id, lead_id, direcao, autor, texto, acao, motivo) VALUES ($1, $2, 'saida', $6, $3, $4, $5)",
      [academia.id, lead.id, texto, acao, motivo, dec.rascunho ? 'rascunho' : 'ia']);
    return { lead: { ...lead, etapa }, texto, acao, motivo, etapa, agendamento, consulta, resumo, rascunho: !!dec.rascunho };
  });
}

// Material da academia para a IA: pouco texto vai inteiro; muito texto, só os trechos que batem com a conversa.
const MATERIAL_INTEIRO = 6000;
async function buscarMaterial(academiaId, historico) {
  try {
    const docs = await db.q('SELECT titulo, conteudo FROM conhecimento WHERE academia_id = $1 ORDER BY id', [academiaId]);
    if (!docs.length) return [];
    if (docs.reduce((n, d) => n + d.conteudo.length, 0) <= MATERIAL_INTEIRO) return docs;
    const pergunta = historico.filter((m) => m.direcao === 'entrada').slice(-3).map((m) => m.texto).join(' ');
    const termos = L.termosBusca(pergunta);
    if (!termos) return [];
    return await db.q(`SELECT titulo, conteudo FROM conhecimento_trechos
      WHERE academia_id = $1 AND busca @@ to_tsquery('portuguese', $2)
      ORDER BY ts_rank(busca, to_tsquery('portuguese', $2)) DESC LIMIT 4`, [academiaId, termos]);
  } catch (e) {
    console.error('[material]', e.message);
    return []; // sem material a IA segue com o que já sabe; nunca derruba o atendimento
  }
}

// Aluno respondeu ao lembrete (SIM / REMARCAR) ou deu nota depois da aula: trata sem gastar IA
async function respostaDaAgenda(lead, texto, cfg) {
  const tipo = L.classificarRespostaAgenda(texto);
  if (!tipo) return null;
  if (tipo === 'sair') {
    await db.q('UPDATE leads SET nao_contatar = true WHERE id = $1', [lead.id]);
    return { dec: { resposta: L.textoSair(), acao: 'nenhuma', motivo: 'pediu para não receber lembretes' } };
  }
  if (tipo === 'sim' || tipo === 'remarcar') {
    const g = await db.q1(`SELECT id, tipo, inicio FROM agendamentos WHERE lead_id = $1 AND status = 'confirmado' AND inicio > now()
      AND lembrete_24h_em > now() - interval '30 hours' ORDER BY inicio LIMIT 1`, [lead.id]);
    if (!g) return null;
    const rotulo = L.rotuloHorario(L.fmt(new Date(g.inicio)));
    if (tipo === 'sim') {
      await db.q('UPDATE agendamentos SET confirmado_cliente_em = now() WHERE id = $1', [g.id]);
      return { dec: { resposta: L.textoPresenca(rotulo, cfg), acao: 'nenhuma', motivo: 'confirmou presença pelo lembrete' } };
    }
    await db.q('UPDATE agendamentos SET remarcar_pedido_em = now() WHERE id = $1', [g.id]);
    return { remarcando: `${L.TIPOS[g.tipo] || 'aula'} de ${rotulo}` };
  }
  const g = await db.q1(`SELECT id FROM agendamentos WHERE lead_id = $1 AND pos_aula_em > now() - interval '3 days' AND nota IS NULL
    ORDER BY pos_aula_em DESC LIMIT 1`, [lead.id]);
  if (!g) return null;
  await db.q('UPDATE agendamentos SET nota = $2 WHERE id = $1', [g.id, tipo]);
  return { dec: { resposta: L.textoNota(tipo, cfg), acao: tipo <= 3 ? 'transbordo' : 'nenhuma', motivo: `nota ${tipo}/5 depois da aula` } };
}

const temMaisNova = async (leadId, msgId) =>
  !!(await db.q1("SELECT 1 FROM mensagens WHERE lead_id = $1 AND direcao = 'entrada' AND id > $2 LIMIT 1", [leadId, msgId]));

// Fluxo completo de uma mensagem recebida no WhatsApp.
async function processarEntrada(academia, msg) {
  if (controle.ehDono(academia, msg.telefone)) return { status: 'numero_do_dono' }; // resposta do dono ao aviso não vira conversa
  const lead = await db.q1(
    `INSERT INTO leads (academia_id, telefone, nome) VALUES ($1, $2, $3)
     ON CONFLICT (academia_id, telefone) DO UPDATE SET nome = COALESCE(leads.nome, EXCLUDED.nome), atualizado_em = now()
     RETURNING *`, [academia.id, msg.telefone, msg.nome]);
  const ins = await db.q(
    `INSERT INTO mensagens (academia_id, lead_id, direcao, autor, texto, wa_id) VALUES ($1, $2, 'entrada', 'cliente', $3, $4)
     ON CONFLICT (academia_id, wa_id) DO NOTHING RETURNING id`, [academia.id, lead.id, msg.texto, msg.wa_id]);
  if (!ins.length) return { status: 'duplicada' };
  // WhatsApp de vendas da MeuZapi: a conversa pode qualificar o lead do /solicitar sozinha (src/qualificacao.js)
  await qualificacao.aoMensagem(academia, lead);
  // Aluno voltou a falar: o follow-up recomeça do zero se ele sumir de novo
  if (lead.followup_n) await db.q('UPDATE leads SET followup_n = 0, followup_em = NULL WHERE id = $1', [lead.id]);
  if (academia.status !== 'ativa') return { status: 'academia_inativa', lead };
  // Cliente costuma mandar várias mensagens seguidas ("oi" / "quanto custa?" / "tem horário?").
  // Mostra "digitando…", espera um pouco e só a ÚLTIMA mensagem da sequência gera resposta (que já lê todas).
  const esperaMs = Number(process.env.AGRUPAR_MS ?? 3500);
  if (esperaMs > 0 && lead.bot_ativo) {
    evo.digitando(academia.instancia, lead.telefone, esperaMs + 3000).catch(() => {});
    await new Promise((ok) => setTimeout(ok, esperaMs));
  }
  if (await temMaisNova(lead.id, ins[0].id)) return { status: 'agrupada', lead };
  try {
    return await responder(academia, lead, { ...msg, id: ins[0].id });
  } catch (e) {
    // Falhou antes de responder: a mensagem (e as anteriores agrupadas) ficam no histórico e a conversa
    // vai para a equipe, para ninguém ficar sem resposta.
    await db.q("UPDATE leads SET etapa = CASE WHEN etapa IN ('ganho','perdido') THEN etapa ELSE 'humano' END, bot_ativo = false, pausado_em = now(), atualizado_em = now() WHERE id = $1", [lead.id]).catch(() => {});
    await db.q("INSERT INTO mensagens (academia_id, lead_id, direcao, autor, texto) VALUES ($1, $2, 'saida', 'sistema', $3)",
      [academia.id, lead.id, '⚠️ O robô não conseguiu responder esta mensagem. Responda por aqui.']).catch(() => {});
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
    "SELECT direcao, texto FROM mensagens WHERE lead_id = $1 AND autor IN ('cliente', 'ia', 'humano') ORDER BY criado_em DESC, id DESC LIMIT 20", [lead.id])).reverse();
  const cfg = L.normalizarConfig(academia.config);
  const livres = L.horariosLivres(await ocupados(academia.id), cfg.agenda);
  const pendente = await db.q1("SELECT inicio FROM consultas WHERE lead_id = $1 AND status = 'pendente' ORDER BY id DESC LIMIT 1", [lead.id]);
  const material = await buscarMaterial(academia.id, historico);
  const agendaResp = await respostaDaAgenda(lead, msg.texto, cfg);
  const corpo = L.montarPedidoGemini(L.montarPrompt(cfg, appDoAluno(academia)), { ...lead, material, remarcando: agendaResp?.remarcando, aguardando: pendente && L.rotuloHorario(L.fmt(new Date(pendente.inicio))) }, historico, livres);
  const freio = await controle.freioIA(academia, lead.id);
  const dec = agendaResp?.dec ? agendaResp.dec : freio
    ? L.corrigirDecisao({ resposta: L.FALLBACK, acao: 'transbordo', motivo: `IA pausada: ${freio}` }, msg.texto, cfg)
    : L.revisarAgendamento(L.corrigirDecisao(L.interpretarGemini(await ia.chamarGemini(corpo, chaveIA(academia))), msg.texto, cfg), livres, cfg);
  // Chegou mensagem nova enquanto a IA pensava: descarta esta resposta; a mais nova responde tudo
  if (msg.id && await temMaisNova(lead.id, msg.id)) return { status: 'agrupada', lead };
  if (controle.lerControle(academia.config).rascunho.ativo) dec.rascunho = true;
  const r = await aplicarDecisao(academia, lead.id, dec);
  if (r.pausado) return { status: 'humano_atendendo', lead: r.lead };

  let enviado = !r.rascunho;
  // Rascunho: sai só quando a equipe aprovar no painel
  if (!r.rascunho) try {
    await evo.enviarTexto(academia.instancia, lead.telefone, r.texto);
  } catch (e) {
    enviado = false;
    // O cliente não recebeu: pausa o robô e manda para a equipe (senão a próxima resposta não faria sentido)
    await db.q("UPDATE leads SET bot_ativo = false, pausado_em = now(), etapa = CASE WHEN etapa IN ('ganho','perdido') THEN etapa ELSE 'humano' END, atualizado_em = now() WHERE id = $1", [lead.id]);
    await db.q("INSERT INTO mensagens (academia_id, lead_id, direcao, autor, texto) VALUES ($1, $2, 'saida', 'sistema', $3)",
      [academia.id, lead.id, `⚠️ ${motivoFalhaEnvio(e)}`]);
    console.error(`[envio] academia ${academia.id}:`, e.message); // detalhe técnico só no registro interno
  }

  if (r.agendamento) await emitirEvento(academia, 'agendou', { lead: resumoLead(r.lead), agendamento: { tipo: r.agendamento.tipo, inicio: L.fmt(new Date(r.agendamento.inicio)) } });
  if (r.consulta) await emitirEvento(academia, 'confirmar_horario', { lead: resumoLead(r.lead), consulta: { id: r.consulta.id, tipo: r.consulta.tipo, inicio: L.fmt(new Date(r.consulta.inicio)) } });
  if (r.acao === 'transbordo') {
    await emitirEvento(academia, 'precisa_humano', { lead: resumoLead(r.lead), motivo: r.motivo, resumo: r.resumo, texto: msg.texto });
    r.aviso_dono = await controle.avisarDono(academia, r.lead, r.motivo).catch(() => 'falhou');
  }
  return { status: r.rascunho ? 'rascunho' : 'respondida', enviado, ...r };
}

const resumoLead = (l) => ({ id: l.id, telefone: l.telefone, nome: l.nome, etapa: l.etapa });

// App dos alunos: o robô só fala dele se a academia colocou o app no painel
function appDoAluno(academia) {
  if (!academia.xp_ativo || !academia.handle) return {};
  const xp = require('./xp');
  return { app: { nome: xp.APP.nome, link: xp.linkCadastro(academia.handle) } };
}

// "Testar o robô": mesma IA e mesmas regras, sem gravar nada e sem WhatsApp.
async function simularConversa(academia, configRascunho, historico) {
  const cfg = L.normalizarConfig(configRascunho || academia.config);
  const livres = L.horariosLivres(await ocupados(academia.id), cfg.agenda);
  const material = await buscarMaterial(academia.id, historico);
  const corpo = L.montarPedidoGemini(L.montarPrompt(cfg, appDoAluno(academia)), { nome: null, material }, historico.slice(-20), livres);
  const chave = cfg.gemini_key || process.env.GEMINI_API_KEY;
  const bruto = await ia.chamarGemini(corpo, chave);
  const ultima = [...historico].reverse().find((m) => m.direcao === 'entrada');
  const dec = L.revisarAgendamento(L.corrigirDecisao(L.interpretarGemini(bruto), ultima?.texto, cfg), livres, cfg);
  let observacao = null;
  if (dec.acao === 'agendar') {
    const pedido = dec.agendamento && L.parseLocal(dec.agendamento.inicio);
    observacao = pedido && livres.includes(L.fmt(pedido)) && cfg.agenda.confirmar_equipe
      ? `Na vida real, o cliente receberia "${L.textoAguarde(L.fmt(pedido), cfg)}" e a equipe confirmaria no painel (com ou sem personal).`
      : pedido && livres.includes(L.fmt(pedido))
      ? `Na vida real, agendaria ${L.TIPOS[dec.agendamento.tipo] || 'aula experimental'} para ${L.rotuloHorario(L.fmt(pedido))}.`
      : 'Na vida real, esse horário seria recusado e o robô ofereceria outros.';
  }
  if (dec.acao === 'transbordo') observacao = 'Na vida real, a conversa iria para "Precisa de humano" e o robô pausaria.';
  return { ...dec, observacao, simulado: ia.modoSimulado(chave) };
}

// Equipe respondeu o pedido de horário no painel: marca (com/sem personal) ou oferece outros.
async function responderConsulta(academia, consultaId, { vaga, personal }, quem) {
  const cfg = L.normalizarConfig(academia.config);
  const r = await db.transacao(async (c) => {
    await c.query('SELECT pg_advisory_xact_lock($1)', [academia.id]);
    const { rows: [cs] } = await c.query('SELECT * FROM consultas WHERE id = $1 AND academia_id = $2 FOR UPDATE', [consultaId, academia.id]);
    if (!cs) { const e = new Error('Pedido não encontrado'); e.status = 404; throw e; }
    if (cs.status !== 'pendente') { const e = new Error('Este pedido já foi respondido'); e.status = 409; throw e; }
    const { rows: [lead] } = await c.query('SELECT * FROM leads WHERE id = $1', [cs.lead_id]);
    const chave = L.fmt(new Date(cs.inicio));
    const livres = L.horariosLivres(await ocupados(academia.id, c), cfg.agenda);
    let texto, agendamento = null, status;
    const fimPedido = new Date(new Date(cs.inicio).getTime() + (Number(cfg.agenda.duracao) || 60) * 60000);
    const conflito = (await ocupados(academia.id, c)).some((o) => new Date(cs.inicio) < o.fim && fimPedido > o.inicio);
    if (vaga && new Date(cs.inicio) <= new Date()) { const e = new Error('Esse horário já passou. Combine outro com o cliente pela conversa.'); e.status = 409; throw e; }
    if (vaga && !conflito) {
      const fim = new Date(new Date(cs.inicio).getTime() + (Number(cfg.agenda.duracao) || 60) * 60000);
      const p = typeof personal === 'boolean' ? personal : null;
      ({ rows: [agendamento] } = await c.query('INSERT INTO agendamentos (academia_id, lead_id, tipo, inicio, fim, personal) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
        [academia.id, lead.id, cs.tipo, cs.inicio, fim, p]));
      texto = L.textoConfirmado(cs.tipo, chave, p, cfg);
      status = 'aprovada';
      await c.query("UPDATE leads SET etapa = CASE WHEN etapa IN ('ganho','perdido') THEN etapa ELSE 'agendado' END, atualizado_em = now() WHERE id = $1", [lead.id]);
    } else {
      // Sem vaga (ou o horário foi ocupado nesse meio tempo): oferece os mais próximos, sem o recusado
      const outros = livres.filter((h) => h !== chave);
      texto = L.textoSemVaga(chave, outros, cfg)?.replace('já não tenho vaga', 'não vai ter vaga, conferi aqui') || 'Poxa, conferi aqui e esse horário não vai ter vaga. Vou pedir pra equipe te chamar pra achar outro, tá bom?';
      status = 'recusada';
    }
    await c.query('UPDATE consultas SET status = $2, personal = $3, respondido_por = $4, respondido_em = now() WHERE id = $1',
      [cs.id, status, typeof personal === 'boolean' ? personal : null, quem]);
    await c.query("INSERT INTO mensagens (academia_id, lead_id, direcao, autor, texto, acao, motivo) VALUES ($1, $2, 'saida', 'ia', $3, $4, $5)",
      [academia.id, lead.id, texto, status === 'aprovada' ? 'agendar' : 'nenhuma', `${quem} respondeu: ${status === 'aprovada' ? `tem vaga${personal === true ? ', com personal' : personal === false ? ', sem personal' : ''}` : 'sem vaga'}`]);
    return { lead, texto, agendamento, status };
  });
  let enviado = true;
  try { await evo.enviarTexto(academia.instancia, r.lead.telefone, r.texto); } catch (e) {
    enviado = false;
    await db.q("INSERT INTO mensagens (academia_id, lead_id, direcao, autor, texto) VALUES ($1, $2, 'saida', 'sistema', $3)", [academia.id, r.lead.id, `⚠️ ${motivoFalhaEnvio(e)}`]);
  }
  if (r.agendamento) await emitirEvento(academia, 'agendou', { lead: resumoLead(r.lead), agendamento: { tipo: r.agendamento.tipo, inicio: L.fmt(new Date(r.agendamento.inicio)), personal: r.agendamento.personal } });
  return { status: r.status, texto: r.texto, enviado };
}

// Robô devolvido pelo atendente: se o cliente escreveu durante a pausa e ninguém respondeu, responde agora.
async function retomarConversa(academia, leadId) {
  const lead = await db.q1('SELECT * FROM leads WHERE id = $1 AND academia_id = $2', [leadId, academia.id]);
  if (!lead || !lead.bot_ativo || academia.status !== 'ativa') return { status: 'nada' };
  const ult = await db.q1("SELECT direcao, texto FROM mensagens WHERE lead_id = $1 AND autor IN ('cliente', 'ia', 'humano') ORDER BY criado_em DESC, id DESC LIMIT 1", [lead.id]);
  if (!ult || ult.direcao !== 'entrada') return { status: 'nada' };
  return responder(academia, lead, { texto: ult.texto });
}

// Lembretes da aula (chamado pela VPS a cada 10 min). Cada lembrete é "reservado" com um UPDATE
// condicional antes do envio: duas execuções ao mesmo tempo nunca mandam o mesmo lembrete duas vezes.
const LEMBRETES = [
  // 24h antes, só se marcou com mais de 26h de antecedência (quem marcou ontem à noite não recebe "amanhã" na hora)
  { qual: 'h24', col: 'lembrete_24h_em', quando: "g.inicio BETWEEN now() + interval '3 hours' AND now() + interval '24 hours' AND g.inicio - g.criado_em > interval '26 hours'" },
  { qual: 'h2', col: 'lembrete_2h_em', quando: "g.inicio BETWEEN now() + interval '10 minutes' AND now() + interval '2 hours' AND g.inicio - g.criado_em > interval '3 hours'" },
  { qual: 'pos', col: 'pos_aula_em', quando: "g.fim + interval '1 hour' <= now() AND g.fim > now() - interval '20 hours'", status: "('confirmado', 'compareceu')" },
];
async function enviarLembretes() {
  // Cabe nos 60 s da Vercel: no máximo 20 envios ou ~40 s por execução; o resto sai nas próximas (a cada 10 min).
  // Ordem aleatória das academias para nenhuma ficar sempre por último.
  const academias = await db.q("SELECT * FROM academias WHERE status = 'ativa' AND config->'lembretes'->'ativo' = 'true'::jsonb ORDER BY random()");
  const feito = { enviados: 0, falhas: 0, pendentes: false };
  await db.q("DELETE FROM login_falhas WHERE desde < now() - interval '1 day'").catch(() => {});
  const inicio = Date.now(), MAX_ENVIOS = Number(process.env.LEMBRETES_POR_VEZ) || 20;
  const cheio = () => feito.enviados + feito.falhas >= MAX_ENVIOS || Date.now() - inicio > 40000;
  for (const a of academias) {
    if (cheio()) { feito.pendentes = true; break; }
    const cfg = L.normalizarConfig(a.config);
    for (const t of LEMBRETES) {
      if (cfg.lembretes[t.qual] === false) continue;
      const lista = await db.q(`SELECT g.id, g.tipo, g.inicio, l.id AS lead_id, l.nome, l.telefone FROM agendamentos g JOIN leads l ON l.id = g.lead_id
        WHERE g.academia_id = $1 AND g.${t.col} IS NULL AND g.status IN ${t.status || "('confirmado')"} AND l.etapa <> 'perdido' AND NOT l.nao_contatar AND ${t.quando}
        ORDER BY g.inicio LIMIT 50`, [a.id]);
      for (const g of lista) {
        if (cheio()) { feito.pendentes = true; break; }
        const reservado = await db.q(`UPDATE agendamentos SET ${t.col} = now() WHERE id = $1 AND ${t.col} IS NULL RETURNING id`, [g.id]);
        if (!reservado.length) continue; // outra execução já pegou
        const texto = L.textoLembrete(t.qual, g, cfg);
        try {
          await evo.enviarTexto(a.instancia, g.telefone, texto);
          await db.q("INSERT INTO mensagens (academia_id, lead_id, direcao, autor, texto, acao, motivo) VALUES ($1, $2, 'saida', 'ia', $3, 'nenhuma', $4)",
            [a.id, g.lead_id, texto, `lembrete automático (${t.qual === 'h24' ? '24h antes' : t.qual === 'h2' ? '2h antes' : 'depois da aula'})`]);
          feito.enviados++;
        } catch (e) {
          feito.falhas++;
          console.error(`[lembrete] academia ${a.id}:`, e.message);
          // Servidor do WhatsApp fora do ar (certeza de que não saiu): volta para a próxima rodada. Erro ambíguo: não repete.
          if (/não respondeu|não conectado|ECONNREFUSED|ENOTFOUND|desligada/i.test(e.message)) await db.q(`UPDATE agendamentos SET ${t.col} = NULL WHERE id = $1`, [g.id]);
        }
      }
    }
  }
  if (!cheio()) await enviarFollowups({ feito, cheio });
  return feito;
}

// Follow-up de quem parou de responder: 24h, 3 dias e 7 dias depois da última mensagem da academia.
// Só conversa com o robô ligado, sem aula marcada, sem SAIR, e só das 9h às 20h (Brasília).
// O 1º só vale para conversas paradas há 24 a 72h: ligar a opção não dispara para conversas antigas.
const FOLLOWUP = [
  "l.followup_n = 0 AND u.criado_em <= now() - interval '24 hours' AND u.criado_em > now() - interval '72 hours'",
  "l.followup_n = 1 AND l.followup_em <= now() - interval '48 hours'",
  "l.followup_n = 2 AND l.followup_em <= now() - interval '96 hours'",
];
function horaBrasilia(d = new Date()) {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hourCycle: 'h23' }).format(d));
}
async function enviarFollowups({ feito = { enviados: 0, falhas: 0, pendentes: false }, cheio = () => false, agora = new Date() } = {}) {
  const h = horaBrasilia(agora);
  if (h < 9 || h >= 20) return feito;
  const academias = await db.q("SELECT * FROM academias WHERE status = 'ativa' AND config->'followup'->'ativo' = 'true'::jsonb ORDER BY random()");
  for (const a of academias) {
    if (cheio()) { feito.pendentes = true; break; }
    if (controle.emAquecimento(controle.lerControle(a.config))) continue; // número novo: nada de envio ativo
    const lista = await db.q(`SELECT l.id, l.nome, l.telefone, l.followup_n FROM leads l
      JOIN LATERAL (SELECT direcao, criado_em FROM mensagens m WHERE m.lead_id = l.id AND m.autor IN ('cliente', 'ia', 'humano') ORDER BY m.criado_em DESC, m.id DESC LIMIT 1) u ON true
      WHERE l.academia_id = $1 AND l.bot_ativo AND NOT l.nao_contatar AND l.etapa IN ('novo', 'em_atendimento') AND u.direcao = 'saida'
        AND NOT EXISTS (SELECT 1 FROM agendamentos g WHERE g.lead_id = l.id AND g.status = 'confirmado' AND g.inicio > now())
        AND ((${FOLLOWUP.join(') OR (')}))
      ORDER BY l.id LIMIT 50`, [a.id]);
    for (const l of lista) {
      if (cheio()) { feito.pendentes = true; break; }
      const n = l.followup_n + 1;
      const reservado = await db.q('UPDATE leads SET followup_n = $2, followup_em = now() WHERE id = $1 AND followup_n = $3 RETURNING id', [l.id, n, l.followup_n]);
      if (!reservado.length) continue; // outra execução já pegou
      const texto = L.textoFollowup(n, l, a.config);
      try {
        await evo.enviarTexto(a.instancia, l.telefone, texto);
        await db.q("INSERT INTO mensagens (academia_id, lead_id, direcao, autor, texto, acao, motivo) VALUES ($1, $2, 'saida', 'ia', $3, 'nenhuma', $4)",
          [a.id, l.id, texto, `lembrete automático (follow-up ${['24h', '3 dias', '7 dias'][n - 1]})`]);
        feito.enviados++;
      } catch (e) {
        feito.falhas++;
        console.error(`[followup] academia ${a.id}:`, e.message);
        if (/não respondeu|não conectado|ECONNREFUSED|ENOTFOUND|desligada/i.test(e.message)) await db.q('UPDATE leads SET followup_n = $2, followup_em = NULL WHERE id = $1', [l.id, l.followup_n]);
      }
    }
  }
  return feito;
}

// O dono/atendente respondeu pelo app do WhatsApp no celular da academia: a conversa registra (a IA passa
// a enxergar) e o robô pausa, igual a responder pelo painel. Só vale para contatos que já estão no MeuZapi.
async function registrarDoCelular(academia, msg) {
  if (controle.ehDono(academia, msg.telefone)) return { status: 'ignorada' }; // aviso ao dono não pausa nada
  const lead = await db.q1('SELECT * FROM leads WHERE academia_id = $1 AND telefone = $2', [academia.id, msg.telefone]);
  if (!lead) return { status: 'ignorada' }; // conversa pessoal do dono: não entra
  // Eco do que o próprio MeuZapi enviou (robô, painel, lembrete): mesmo texto há pouco tempo -> ignora
  const eco = await db.q1(`SELECT 1 FROM mensagens WHERE lead_id = $1 AND direcao = 'saida' AND texto = $2 AND criado_em > now() - interval '5 minutes' LIMIT 1`, [lead.id, msg.texto]);
  if (eco) return { status: 'eco' };
  const ins = await db.q(`INSERT INTO mensagens (academia_id, lead_id, direcao, autor, texto, wa_id, motivo) VALUES ($1, $2, 'saida', 'humano', $3, $4, 'enviada pelo celular da academia')
    ON CONFLICT (academia_id, wa_id) DO NOTHING RETURNING id`, [academia.id, lead.id, msg.texto, msg.wa_id]);
  if (!ins.length) return { status: 'duplicada' };
  await db.q("UPDATE leads SET bot_ativo = false, pausado_em = now(), etapa = CASE WHEN etapa IN ('novo','em_atendimento') THEN 'humano' ELSE etapa END, atualizado_em = now() WHERE id = $1", [lead.id]);
  return { status: 'registrada' };
}

module.exports = { registrarDoCelular, enviarLembretes, enviarFollowups, horaBrasilia, buscarMaterial, retomarConversa, responderConsulta, motivoFalhaEnvio, processarEntrada, simularConversa, aplicarDecisao, emitirEvento, ocupados };
