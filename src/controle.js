// Controle do dono da academia (pedidos do painel Founder, docs/equipe/founder/pitch.md):
// liga/desliga o assistente com registro, aviso no WhatsApp do dono no transbordo, modo rascunho,
// aquecimento de número novo e relatório do piloto de 14 dias. Tudo em academias.config.controle (sem migração).
'use strict';
const express = require('express');
const db = require('./db');
const evo = require('./evolution');

const MOTIVO_AVISO = 'aviso ao dono';
const AVISOS_POR_HORA = 10;
const normal = () => ({ porMinuto: Number(process.env.IA_LIMITE_MINUTO) || 30, porConversa: Number(process.env.IA_LIMITE_CONVERSA_10MIN) || 15 });
const inteiro = (v, min, max, pad) => { const n = Math.round(Number(v)); return v !== '' && v != null && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : pad; };

// Telefone do dono: só dígitos com DDI 55. '' = vazio; null = inválido.
function numeroDono(v) {
  let d = String(v ?? '').replace(/\D/g, '');
  if (!d) return '';
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  return /^55\d{10,11}$/.test(d) ? d : null;
}

function lerControle(config) {
  const c = config?.controle || {};
  const aq = c.aquecimento || {};
  return {
    aviso: { ativo: c.aviso?.ativo === true, numero: numeroDono(c.aviso?.numero) || '' },
    rascunho: { ativo: c.rascunho?.ativo === true },
    aquecimento: {
      desde: aq.desde || null,
      dias: inteiro(aq.dias, 0, 30, 7),
      por_minuto: inteiro(aq.por_minuto, 1, normal().porMinuto, 5),
      por_dia: inteiro(aq.por_dia, 10, 2000, 80),
    },
    historico: Array.isArray(c.historico) ? c.historico.slice(0, 20) : [],
  };
}

// Fim do aquecimento (Date) se o número ainda está nos primeiros dias; senão null.
function emAquecimento(ctl, agora = Date.now()) {
  const { desde, dias } = ctl.aquecimento;
  if (!desde || !dias) return null;
  const fim = new Date(desde).getTime() + dias * 864e5;
  return agora < fim ? new Date(fim) : null;
}

// Celular BR antigo chega do WhatsApp sem o 9 (55 + DDD + 8 dígitos): compara sem ele
const sem9 = (t) => { const d = String(t || ''); return /^55\d{2}9\d{8}$/.test(d) ? d.slice(0, 4) + d.slice(5) : d; };
const mesmoNumero = (a, b) => !!a && !!b && sem9(a) === sem9(b);
const ehDono = (academia, telefone) => mesmoNumero(lerControle(academia.config).aviso.numero, telefone);

// Freio da IA: protege a cota e o chip, corta laço com outro robô. Número novo tem limite menor.
async function freioIA(academia, leadId) {
  const { porMinuto, porConversa } = normal();
  const ctl = lerControle(academia.config);
  const aq = emAquecimento(ctl);
  const r = await db.q1(`SELECT
      count(*) FILTER (WHERE criado_em > now() - interval '1 minute')::int AS minuto,
      count(*) FILTER (WHERE lead_id = $2 AND criado_em > now() - interval '10 minutes')::int AS conversa,
      count(*)::int AS dia
    FROM mensagens WHERE academia_id = $1 AND criado_em > now() - interval '1 day'
      AND ((autor = 'ia' AND coalesce(motivo, '') NOT LIKE 'lembrete%') OR motivo = $3)`, [academia.id, leadId, MOTIVO_AVISO]);
  if (r.minuto >= (aq ? Math.min(porMinuto, ctl.aquecimento.por_minuto) : porMinuto)) return aq ? 'número novo em aquecimento, limite por minuto' : 'muitas conversas no mesmo minuto';
  if (aq && r.dia >= ctl.aquecimento.por_dia) return 'número novo em aquecimento, limite do dia';
  if (r.conversa >= porConversa) return 'conversa longa demais em pouco tempo (pode ser outro robô respondendo)';
  return null;
}

const linha = (s, max) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, max);
function textoAviso(academia, lead, motivo) {
  // LGPD (minimização): só o primeiro nome ou o final do telefone; o resto fica no painel
  const quem = linha(lead.nome, 60).split(' ')[0] || `final ${String(lead.telefone || '').slice(-4)}`;
  return `MeuZapi · ${linha(academia.nome, 60)}\nConversa passou para a equipe.\nAluno: ${quem}\nMotivo: ${linha(motivo, 140) || 'pediu atendimento'}\nResponda pelo painel ou pelo WhatsApp da academia.`;
}

// Transbordo: mensagem curta só para o número do dono cadastrado no painel. Nunca derruba o atendimento.
async function avisarDono(academia, lead, motivo) {
  const ctl = lerControle(academia.config);
  if (!ctl.aviso.ativo || !ctl.aviso.numero) return 'desligado';
  if (mesmoNumero(ctl.aviso.numero, lead.telefone)) return 'proprio_dono';
  const lim = emAquecimento(ctl) ? Math.min(normal().porMinuto, ctl.aquecimento.por_minuto) : normal().porMinuto;
  const r = await db.q1(`SELECT count(*) FILTER (WHERE motivo = $2)::int AS hora,
      count(*) FILTER (WHERE criado_em > now() - interval '1 minute')::int AS minuto
    FROM mensagens WHERE academia_id = $1 AND criado_em > now() - interval '1 hour'
      AND ((autor = 'ia' AND coalesce(motivo, '') NOT LIKE 'lembrete%') OR motivo = $2)`, [academia.id, MOTIVO_AVISO]);
  if (r.hora >= AVISOS_POR_HORA || r.minuto >= lim) return 'limite';
  try {
    await evo.enviarTexto(academia.instancia, ctl.aviso.numero, textoAviso(academia, lead, motivo));
  } catch (e) {
    console.error(`[aviso dono] academia ${academia.id}:`, e.message);
    return 'falhou';
  }
  await db.q("INSERT INTO mensagens (academia_id, lead_id, direcao, autor, texto, motivo) VALUES ($1, $2, 'saida', 'sistema', $3, $4)",
    [academia.id, lead.id, '🔔 Aviso enviado ao WhatsApp do dono.', MOTIVO_AVISO]);
  return 'enviado';
}

// Registro de quem ligou/desligou (últimos 20).
const entrada = (p, acao) => ({ acao, por_id: p.id, por: linha(p.nome, 80), papel: p.papel, em: new Date().toISOString() });
async function salvarControle(academiaId, mudar) {
  return db.transacao(async (c) => {
    const { rows: [a] } = await c.query('SELECT config FROM academias WHERE id = $1 FOR UPDATE', [academiaId]);
    const atual = a.config?.controle || {};
    const novo = mudar(JSON.parse(JSON.stringify(atual)));
    await c.query("UPDATE academias SET config = jsonb_set(coalesce(config, '{}'::jsonb), '{controle}', $2::jsonb), atualizado_em = now() WHERE id = $1", [academiaId, JSON.stringify(novo)]);
    return novo;
  });
}
const comHistorico = (ctl, p, acao) => ({ ...ctl, historico: [entrada(p, acao), ...(Array.isArray(ctl.historico) ? ctl.historico : [])].slice(0, 20) });

// Liga/desliga o assistente. Dono (papel academia) alterna ativa <-> configurando; suspensa (cobrança) só o gestor tira.
async function mudarStatus(a, p, status, Erro) {
  if (!['ativa', 'suspensa', 'configurando'].includes(status)) throw new Erro(400, 'Status inválido');
  if (p.papel === 'academia') {
    if (status === 'suspensa') throw new Erro(403, 'Só o parceiro responsável pode fazer isso');
    if (a.status === 'suspensa') throw new Erro(403, 'A academia está suspensa. Fale com o suporte da MeuZapi para religar.');
  }
  if (status === a.status) return db.q1('SELECT * FROM academias WHERE id = $1', [a.id]);
  await salvarControle(a.id, (ctl) => comHistorico(ctl, p, status === 'ativa' ? 'ligou' : status === 'suspensa' ? 'suspendeu' : 'desligou'));
  return db.q1('UPDATE academias SET status = $2, atualizado_em = now() WHERE id = $1 RETURNING *', [a.id, status]);
}

// Conectar o WhatsApp começa o aquecimento (só se ainda não começou); desconectar zera.
const marcarConexao = (academiaId) => salvarControle(academiaId, (ctl) => (ctl.aquecimento?.desde ? ctl : { ...ctl, aquecimento: { ...(ctl.aquecimento || {}), desde: new Date().toISOString() } }));
const limparConexao = (academiaId) => salvarControle(academiaId, (ctl) => ({ ...ctl, aquecimento: { ...(ctl.aquecimento || {}), desde: null } }));

// Tempo de resposta (mediana, 7 dias) contado da 1ª mensagem de cada sequência do cliente,
// separado por quem respondeu primeiro (robô ou equipe), e quem está esperando a equipe agora.
async function metricasAtendimento(academiaId, comNomes) {
  const tempos = await db.q(`WITH m AS (
      SELECT id, lead_id, direcao, criado_em, lag(direcao) OVER (PARTITION BY lead_id ORDER BY criado_em, id) AS ant
      FROM mensagens WHERE academia_id = $1 AND autor IN ('cliente', 'ia', 'humano') AND criado_em > now() - interval '7 days'),
    ini AS (
      SELECT id, lead_id, criado_em, lead(criado_em) OVER (PARTITION BY lead_id ORDER BY criado_em, id) AS proxima
      FROM m WHERE direcao = 'entrada' AND ant IS DISTINCT FROM 'entrada')
    SELECT q.autor, count(*)::int AS n,
      percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM r.criado_em - i.criado_em)) AS mediana_s
    FROM ini i CROSS JOIN (VALUES ('ia'), ('humano')) q(autor) CROSS JOIN LATERAL (
      SELECT criado_em FROM mensagens x WHERE x.lead_id = i.lead_id AND x.direcao = 'saida' AND x.autor = q.autor AND coalesce(x.motivo, '') NOT LIKE 'lembrete%'
        AND (x.criado_em, x.id) > (i.criado_em, i.id) AND (i.proxima IS NULL OR x.criado_em < i.proxima)
      ORDER BY x.criado_em, x.id LIMIT 1) r
    GROUP BY q.autor`, [academiaId]);
  const de = (autor) => tempos.find((t) => t.autor === autor);
  // Esperando a equipe: robô pausado e nenhum humano respondeu depois da última mensagem do cliente
  const esperando = await db.q(`SELECT l.id, l.nome, l.telefone, e.criado_em AS desde
    FROM leads l CROSS JOIN LATERAL (
      SELECT id, criado_em FROM mensagens x WHERE x.lead_id = l.id AND x.direcao = 'entrada' ORDER BY x.criado_em DESC, x.id DESC LIMIT 1) e
    WHERE l.academia_id = $1 AND NOT l.bot_ativo AND l.etapa NOT IN ('ganho', 'perdido')
      AND NOT EXISTS (SELECT 1 FROM mensagens h WHERE h.lead_id = l.id AND h.autor = 'humano' AND (h.criado_em, h.id) > (e.criado_em, e.id))
    ORDER BY e.criado_em LIMIT 6`, [academiaId]);
  return {
    robo: de('ia') ? { mediana_s: Math.round(de('ia').mediana_s), n: de('ia').n } : null,
    equipe: de('humano') ? { mediana_s: Math.round(de('humano').mediana_s), n: de('humano').n } : null,
    esperando_total: esperando.length,
    esperando: comNomes ? esperando : [],
  };
}

// Relatório do piloto: 14 dias desde a 0h (Brasília) do dia da 1ª resposta do assistente (ou rascunho). Só número do banco.
async function relatorioPiloto(academiaId, agora = new Date()) {
  const ini = (await db.q1(`SELECT date_trunc('day', min(criado_em) AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo' AS t
    FROM mensagens WHERE academia_id = $1 AND autor IN ('ia', 'rascunho', 'descartado', 'enviando') AND coalesce(motivo, '') NOT LIKE 'lembrete%'`, [academiaId]))?.t;
  if (!ini) return { comecou: false };
  const fim = new Date(new Date(ini).getTime() + 14 * 864e5);
  const p = [academiaId, ini, fim];
  const ia = "autor = 'ia' AND coalesce(motivo, '') NOT LIKE 'lembrete%'";
  const n = await db.q1(`SELECT
      (SELECT count(DISTINCT lead_id) FROM mensagens WHERE academia_id = $1 AND ${ia} AND criado_em >= $2 AND criado_em < $3)::int AS conversas,
      (SELECT count(*) FROM mensagens WHERE academia_id = $1 AND ${ia} AND criado_em >= $2 AND criado_em < $3)::int AS respostas,
      (SELECT count(*) FROM mensagens WHERE academia_id = $1 AND ${ia} AND criado_em >= $2 AND criado_em < $3
        AND (extract(isodow FROM criado_em AT TIME ZONE 'America/Sao_Paulo') >= 6 OR extract(hour FROM criado_em AT TIME ZONE 'America/Sao_Paulo') NOT BETWEEN 8 AND 17))::int AS fora_horario,
      (SELECT count(*) FROM leads WHERE academia_id = $1 AND criado_em >= $2 AND criado_em < $3)::int AS contatos_novos,
      (SELECT count(*) FROM agendamentos WHERE academia_id = $1 AND criado_em >= $2 AND criado_em < $3)::int AS agendamentos,
      (SELECT count(*) FROM agendamentos WHERE academia_id = $1 AND criado_em >= $2 AND criado_em < $3 AND status = 'compareceu')::int AS compareceram,
      (SELECT count(*) FROM mensagens WHERE academia_id = $1 AND direcao = 'saida' AND acao = 'transbordo' AND criado_em >= $2 AND criado_em < $3)::int AS transbordos`, p);
  const t = await db.q1(`WITH m AS (
      SELECT id, lead_id, direcao, criado_em, lag(direcao) OVER (PARTITION BY lead_id ORDER BY criado_em, id) AS ant
      FROM mensagens WHERE academia_id = $1 AND autor IN ('cliente', 'ia', 'humano') AND criado_em >= $2 AND criado_em < $3),
    ini AS (
      SELECT id, lead_id, criado_em, lead(criado_em) OVER (PARTITION BY lead_id ORDER BY criado_em, id) AS proxima
      FROM m WHERE direcao = 'entrada' AND ant IS DISTINCT FROM 'entrada')
    SELECT count(*)::int AS n, avg(extract(epoch FROM r.criado_em - i.criado_em)) AS media_s
    FROM ini i CROSS JOIN LATERAL (
      SELECT criado_em FROM mensagens x WHERE x.lead_id = i.lead_id AND x.direcao = 'saida' AND x.autor = 'ia' AND coalesce(x.motivo, '') NOT LIKE 'lembrete%'
        AND (x.criado_em, x.id) > (i.criado_em, i.id) AND (i.proxima IS NULL OR x.criado_em < i.proxima)
      ORDER BY x.criado_em, x.id LIMIT 1) r`, p);
  const dia = Math.min(14, Math.floor((agora - new Date(ini)) / 864e5) + 1);
  return { comecou: true, inicio: ini, fim, dia, terminou: agora >= fim, ...n, tempo_medio_s: t.n ? Math.round(t.media_s) : null, tempo_n: t.n };
}

function rotas({ logado, Erro, minhaAcademia, soConversas, rota }) {
  const r = express.Router();
  const podeNumero = (req) => ['admin', 'academia'].includes(req.parceiro.papel); // parceiro não aponta o aviso para outro número
  const resposta = async (a) => {
    const ctl = lerControle(a.config);
    return { status: a.status, ...ctl, aquecimento: { ...ctl.aquecimento, ate: emAquecimento(ctl) }, limite_normal: normal().porMinuto };
  };

  r.get('/api/academias/:id/controle', logado, rota(async (req, res) => res.json(await resposta(await minhaAcademia(req)))));

  r.put('/api/academias/:id/controle', logado, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    const b = req.body || {};
    const antes = lerControle(a.config);
    const aviso = { ...antes.aviso };
    if (b.aviso && typeof b.aviso === 'object') {
      if (typeof b.aviso.ativo === 'boolean') aviso.ativo = b.aviso.ativo;
      if ('numero' in b.aviso) {
        if (!podeNumero(req)) throw new Erro(403, 'Só a academia cadastra o número do dono');
        const n = numeroDono(b.aviso.numero);
        if (n === null) throw new Erro(400, 'Número do dono inválido. Use DDD + número, ex.: 11 91234-5678');
        aviso.numero = n;
      }
    }
    if (aviso.ativo && !aviso.numero) throw new Erro(400, 'Cadastre o número do dono para ligar o aviso');
    const rascunho = typeof b.rascunho?.ativo === 'boolean' ? { ativo: b.rascunho.ativo } : antes.rascunho;
    const aq = b.aquecimento && typeof b.aquecimento === 'object' ? b.aquecimento : {};
    const aquecimento = { desde: antes.aquecimento.desde, dias: inteiro(aq.dias, 0, 30, antes.aquecimento.dias),
      por_minuto: inteiro(aq.por_minuto, 1, normal().porMinuto, antes.aquecimento.por_minuto), por_dia: inteiro(aq.por_dia, 10, 2000, antes.aquecimento.por_dia) };
    await salvarControle(a.id, (ctl) => {
      let novo = { ...ctl, aviso, rascunho, aquecimento };
      if (aviso.numero !== antes.aviso.numero) novo = comHistorico(novo, req.parceiro, `trocou o número do aviso (final ${aviso.numero.slice(-4) || 'vazio'})`);
      if (aviso.ativo !== antes.aviso.ativo) novo = comHistorico(novo, req.parceiro, aviso.ativo ? 'ligou o aviso ao dono' : 'desligou o aviso ao dono');
      if (rascunho.ativo !== antes.rascunho.ativo) novo = comHistorico(novo, req.parceiro, rascunho.ativo ? 'ligou o modo rascunho' : 'desligou o modo rascunho');
      return novo;
    });
    res.json(await resposta(await minhaAcademia(req)));
  }));

  r.get('/api/academias/:id/piloto', logado, rota(async (req, res) => res.json(await relatorioPiloto((await minhaAcademia(req)).id))));

  // Rascunhos: o assistente sugeriu, a equipe aprova (ou edita) antes de sair.
  r.get('/api/academias/:id/rascunhos', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    res.json(await db.q(`SELECT m.id, m.lead_id, m.texto, m.acao, m.motivo, m.criado_em, l.nome, l.telefone,
        (SELECT texto FROM mensagens e WHERE e.lead_id = m.lead_id AND e.direcao = 'entrada' ORDER BY e.criado_em DESC, e.id DESC LIMIT 1) AS pergunta
      FROM mensagens m JOIN leads l ON l.id = m.lead_id WHERE m.academia_id = $1 AND m.autor = 'rascunho' ORDER BY m.criado_em LIMIT 30`, [a.id]));
  }));

  r.post('/api/academias/:id/rascunhos/:mid', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    const acao = req.body?.acao;
    if (!['enviar', 'descartar'].includes(acao) || !/^\d{1,10}$/.test(req.params.mid)) throw new Erro(400, 'Ação inválida');
    const novoTexto = typeof req.body.texto === 'string' ? req.body.texto.trim().slice(0, 4000) : null;
    if (acao === 'enviar' && novoTexto === '') throw new Erro(400, 'Mensagem vazia');
    // Reserva o rascunho: dois cliques (ou duas pessoas) nunca mandam duas vezes
    const m = await db.q1(`UPDATE mensagens SET autor = $3 WHERE id = $1 AND academia_id = $2 AND autor = 'rascunho'
      RETURNING id, lead_id, texto, motivo`, [req.params.mid, a.id, acao === 'enviar' ? 'enviando' : 'descartado']);
    if (!m) throw new Erro(409, 'Este rascunho já foi enviado ou descartado');
    if (acao === 'descartar') return res.json({ ok: true });
    const lead = await db.q1('SELECT telefone FROM leads WHERE id = $1 AND academia_id = $2', [m.lead_id, a.id]);
    const texto = novoTexto || m.texto;
    try {
      await evo.enviarTexto(a.instancia, lead.telefone, texto);
    } catch (e) {
      await db.q("UPDATE mensagens SET autor = 'rascunho' WHERE id = $1", [m.id]);
      console.error('[rascunho envio]', e.message);
      throw new Erro(502, 'A mensagem não saiu. Confira a conexão na aba WhatsApp e tente de novo.');
    }
    const editado = texto !== m.texto;
    // Continua resposta do assistente (conta no freio e no relatório), com quem aprovou no motivo
    await db.q("UPDATE mensagens SET autor = 'ia', texto = $2, motivo = $3, criado_em = now() WHERE id = $1",
      [m.id, texto, `${m.motivo ? `${m.motivo} · ` : ''}rascunho ${editado ? 'editado' : 'aprovado'} por ${linha(req.parceiro.nome, 60)}`]);
    res.json({ ok: true, editado });
  }));
  return r;
}

module.exports = { lerControle, emAquecimento, ehDono, freioIA, avisarDono, textoAviso, numeroDono, mudarStatus, marcarConexao, limparConexao, relatorioPiloto, metricasAtendimento, rotas, MOTIVO_AVISO };
