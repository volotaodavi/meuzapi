// Rastro: analytics próprio (ideia do Umami/PostHog, código nosso). Sem cookie, sem IP guardado, sem texto digitado.
// Coleta: POST /api/rastro (público, lote em text/plain via sendBeacon). Leitura: admin (tudo) e dono da academia (Gymates dela).
const crypto = require('crypto');
const express = require('express');
const db = require('./db');
const A = require('./auth');

const AREAS = ['site', 'painel', 'xp'];
const TIPOS = { v: 'visita', c: 'clique', s: 'saida', e: 'envio' };
const MAX_LOTE = 50, MAX_BYTES = 8192, POR_MINUTO = 30, MESES = 13;
const ROBO = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|whatsapp|curl|wget|python|axios|node-fetch|undici|go-http|java\/|okhttp|phantom|selenium|puppeteer|playwright/i;

// Tira o que pode identificar alguém: e-mail e números longos (telefone, CPF, id grande).
const semPessoal = (s) => s.replace(/\S+@\S+/g, '').replace(/\d{3,}/g, '#').replace(/\s+/g, ' ').trim();
// UTM: nome de campanha leva data (202601-leads-donos, padrão da espec) → some e-mail e sequência longa de número (telefone, CPF)
const semPessoalUtm = (s) => s.replace(/\S+@\S+/g, '').replace(/\d[\d\s().-]{6,}\d/g, (m) => (m.replace(/\D/g, '').length >= 8 ? '#' : m)).replace(/\s+/g, ' ').trim();
// Caminho sem query e sem id/token: /convite/<token> → /convite/:x, #/a/12/xp → #/a/:n/xp
const limpaCaminho = (c) => c.split('?')[0].replace(/[A-Za-z0-9_-]{16,}/g, ':x').replace(/\/\d+(?=[/#]|$)/g, '/:n').replace(/\d{3,}/g, ':n').slice(0, 200);
const txt = (v, max) => (v === undefined || v === null || v === '' ? null : typeof v === 'string' && v.length <= max ? v : undefined);
const id40 = (v) => (v === undefined || v === null || v === '' ? null : typeof v === 'string' && /^\d{1,40}$/.test(v) ? v : undefined);
const inteiro = (v, min, max) => (v === undefined || v === null ? null : Number.isInteger(v) && v >= min && v <= max ? v : undefined);

// Valida um lote inteiro; qualquer campo fora do formato → lote recusado (null).
function validarLote(corpo) {
  let j;
  try { j = JSON.parse(corpo); } catch { return null; }
  if (!j || typeof j !== 'object' || !AREAS.includes(j.a) || !Array.isArray(j.e) || !j.e.length || j.e.length > MAX_LOTE) return null;
  const saida = [];
  for (const e of j.e) {
    if (!e || typeof e !== 'object' || !TIPOS[e.t] || typeof e.c !== 'string' || !e.c.startsWith('/') || e.c.length > 300) return null;
    const u = e.u && typeof e.u === 'object' ? e.u : {};
    const v = {
      tipo: TIPOS[e.t], caminho: limpaCaminho(e.c), alvo: txt(e.al, 80), texto: txt(e.tx, 40), ref: txt(e.rf, 100),
      utm_source: txt(u.s, 60), utm_medium: txt(u.m, 60), utm_campaign: txt(u.c, 60), utm_term: txt(u.tm, 100), utm_content: txt(u.ct, 100),
      utm_id: id40(u.ci), mz_cj: id40(u.cj), mz_an: id40(u.an),
      rolagem: inteiro(e.r, 0, 100), tempo_s: inteiro(e.s, 0, 86400), tela: e.w === 'm' ? 'celular' : e.w === 'd' ? 'desktop' : null,
    };
    if (Object.values(v).includes(undefined)) return null;
    if (v.ref && !/^[a-z0-9.-]+$/i.test(v.ref)) return null; // só o domínio de quem mandou, nunca a URL
    if (v.alvo) v.alvo = semPessoal(v.alvo) || null;
    // Texto do botão só no site público (texto fixo). No painel e no app o botão pode ter nome de aluno ou cliente.
    v.texto = j.a === 'site' && v.texto ? semPessoal(v.texto) || null : null;
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']) if (v[k]) v[k] = semPessoalUtm(v[k]) || null;
    saida.push(v);
  }
  return { area: j.a, eventos: saida };
}

// Sal do dia (como o Umami): aleatório, guardado só até a virada do dia (Brasília) e então sobrescrito → hash de ontem
// não dá mais para refazer. Quem troca o sal também apaga o que passou de 13 meses (1 vez por dia no total).
let sal = { dia: '', v: '' };
const diaBrasilia = () => new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
async function salDoDia() {
  const dia = diaBrasilia();
  if (sal.dia === dia) return sal.v;
  const novo = `${dia}:${crypto.randomBytes(16).toString('hex')}`;
  const r = await db.q1(`INSERT INTO ajustes (chave, valor) VALUES ('rastro_sal', $1)
    ON CONFLICT (chave) DO UPDATE SET valor = CASE WHEN left(ajustes.valor, 10) = $2 THEN ajustes.valor ELSE EXCLUDED.valor END, atualizado_em = now()
    RETURNING valor`, [novo, dia]);
  if (r.valor === novo) await limpar();
  sal = { dia, v: r.valor.slice(11) };
  return sal.v;
}
const limpar = () => db.q(`DELETE FROM eventos WHERE criado_em < now() - interval '${MESES} months'`).catch((e) => console.error('[rastro limpeza]', e.message));
const visitante = (s, req) => crypto.createHash('sha256').update(`${s}|${req.ip}|${req.get('user-agent')}`).digest('hex').slice(0, 16);

const SEM_TABELA = '42P01'; // migração ainda não aplicada: coleta some em silêncio, painel avisa

// Colunas utm_term, utm_content e IDs vêm da migração 2026-12-31-espelho.sql; sem ela grava só o básico
const EXTRA = ['utm_term', 'utm_content', 'utm_id', 'mz_cj', 'mz_an'];
async function gravar(lote, req) {
  const vis = visitante(await salDoDia(), req);
  // Aluno logado no Gymates: academia sai da sessão assinada (o navegador não escolhe a academia)
  const s = lote.area === 'xp' ? A.lerSessao(req, 'mzx') : null;
  const insere = (extra) => db.q(`INSERT INTO eventos (area, tipo, caminho, alvo, texto, ref, utm_source, utm_medium, utm_campaign, rolagem, tempo_s, tela, visitante, academia_id${extra.map((k) => `, ${k}`).join('')})
    SELECT $1, x.tipo, x.caminho, x.alvo, x.texto, x.ref, x.utm_source, x.utm_medium, x.utm_campaign, x.rolagem, x.tempo_s, x.tela, $2,
      (SELECT academia_id FROM xp_alunos WHERE id = $4)${extra.map((k) => `, x.${k}`).join('')}
    FROM jsonb_to_recordset($3::jsonb) AS x(tipo text, caminho text, alvo text, texto text, ref text, utm_source text, utm_medium text,
      utm_campaign text, rolagem smallint, tempo_s int, tela text${extra.map((k) => `, ${k} text`).join('')})`, [lote.area, vis, JSON.stringify(lote.eventos), s?.id ?? null]);
  await insere(EXTRA).catch((e) => { if (e.code !== '42703') throw e; return insere([]); });
}

// ---------- Leitura ----------
const DIAS_OK = [7, 30, 90];
async function resumo({ areas, academiaId = null, dias = 30 }) {
  const W = `criado_em >= now() - make_interval(days => $1) AND area = ANY($2) AND ($3::int IS NULL OR academia_id = $3)`;
  const p = [dias, areas, academiaId];
  const DIA = `to_char(criado_em AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD')`;
  const [porDia, paginas, cliques, origens, funil, saidas] = await Promise.all([
    db.q(`SELECT ${DIA} AS dia, count(*)::int AS visitas, count(DISTINCT visitante)::int AS visitantes
      FROM eventos WHERE ${W} AND tipo = 'visita' GROUP BY 1 ORDER BY 1`, p),
    db.q(`SELECT caminho, count(*) FILTER (WHERE tipo = 'visita')::int AS visitas, count(DISTINCT visitante) FILTER (WHERE tipo = 'visita')::int AS visitantes,
        round(avg(rolagem) FILTER (WHERE tipo = 'saida'))::int AS rolagem, round(avg(tempo_s) FILTER (WHERE tipo = 'saida'))::int AS tempo
      FROM eventos WHERE ${W} GROUP BY caminho HAVING count(*) FILTER (WHERE tipo = 'visita') > 0 ORDER BY visitas DESC, caminho LIMIT 15`, p),
    db.q(`SELECT caminho, alvo, texto, count(*)::int AS n FROM eventos WHERE ${W} AND tipo = 'clique'
      GROUP BY caminho, alvo, texto ORDER BY n DESC, alvo LIMIT 15`, p),
    db.q(`SELECT coalesce(utm_source, ref, 'direto') AS origem, count(DISTINCT visitante)::int AS visitantes FROM eventos
      WHERE ${W} AND tipo = 'visita' GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 10`, p),
    // Funil do site: viu a página inicial → viu /solicitar → enviou (mesmo visitante, mesmo dia)
    db.q1(`WITH v AS (SELECT visitante, bool_or(tipo = 'visita' AND caminho = '/') AS a, bool_or(tipo = 'visita' AND caminho = '/solicitar') AS b,
        bool_or(tipo = 'envio') AS c FROM eventos WHERE ${W} GROUP BY visitante)
      SELECT count(*) FILTER (WHERE a)::int AS site, count(*) FILTER (WHERE a AND b)::int AS solicitar, count(*) FILTER (WHERE a AND b AND c)::int AS envio FROM v`, p),
    // Onde param: última página vista de cada visitante
    db.q(`SELECT caminho, count(*)::int AS n FROM (SELECT DISTINCT ON (visitante) caminho FROM eventos
        WHERE ${W} AND tipo IN ('visita', 'saida') ORDER BY visitante, criado_em DESC, id DESC) x GROUP BY caminho ORDER BY n DESC, caminho LIMIT 10`, p),
  ]);
  return { dias, por_dia: porDia, paginas, cliques, origens, funil, saidas };
}
const lerDias = (q) => (DIAS_OK.includes(Number(q.dias)) ? Number(q.dias) : 30);
const vazio = (dias) => ({ dias, sem_tabela: true, por_dia: [], paginas: [], cliques: [], origens: [], funil: { site: 0, solicitar: 0, envio: 0 }, saidas: [] });
const ouVazio = (dias) => (e) => { if (e.code === SEM_TABELA) return vazio(dias); throw e; };

function montar(app, { rota, Erro, logado, soAdmin, soConversas, minhaAcademia, passaNaCatraca }) {
  app.post('/api/rastro', express.text({ limit: MAX_BYTES, type: () => true }), rota(async (req, res) => {
    if (!passaNaCatraca(`rastro:${req.ip}`, POR_MINUTO)) throw new Erro(429, 'Muitos envios');
    if (typeof req.body !== 'string') throw new Erro(415, 'Formato inválido');
    // Robô e quem pediu para não ser rastreado (DNT / GPC): responde ok e não grava nada
    const ua = req.get('user-agent') || '';
    if (!ua || ROBO.test(ua) || req.get('dnt') === '1' || req.get('sec-gpc') === '1') return res.status(204).end();
    const lote = validarLote(req.body);
    if (!lote) throw new Erro(400, 'Lote inválido');
    await gravar(lote, req).catch((e) => { if (e.code !== SEM_TABELA) throw e; });
    res.status(204).end();
  }));

  app.get('/api/rastro/resumo', logado, soAdmin, rota(async (req, res) => {
    const area = AREAS.includes(req.query.area) ? req.query.area : 'site';
    const dias = lerDias(req.query);
    res.set('Cache-Control', 'no-store').json(await resumo({ areas: [area], dias }).catch(ouVazio(dias)));
  }));

  // Dono da academia: só o uso do Gymates da academia dele
  app.get('/api/academias/:id/rastro', logado, soConversas, rota(async (req, res) => {
    const a = await minhaAcademia(req);
    const dias = lerDias(req.query);
    res.set('Cache-Control', 'no-store').json(await resumo({ areas: ['xp'], academiaId: a.id, dias }).catch(ouVazio(dias)));
  }));
}

// Id da visita do dia (o mesmo de eventos.visitante): liga o pedido enviado ao caminho anônimo daquele dia
const visitanteDe = async (req) => visitante(await salDoDia(), req);

module.exports = { montar, validarLote, limpaCaminho, semPessoal, resumo, visitanteDe, ROBO, MAX_LOTE, POR_MINUTO };
