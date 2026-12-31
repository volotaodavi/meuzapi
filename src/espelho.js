// Painel espelho dos Gerenciadores (docs/equipe/estudos/painel-espelho.md): Campanhas, Públicos, Anúncios, Sinais enviados,
// O que fazer e Orgânico. Só admin geral. Nosso funil sai do banco; colunas da Meta/Google só com leitura ligada (src/espelho-api.js).
// Sem dado = null (a tela mostra "-"). Zero só quando a fonte respondeu zero.
const db = require('./db');
const P = require('./ponte');
const API = require('./espelho-api');
const IG = require('./espelho-ig');
const { diagnosticar } = require('./espelho-diag');

const SEM = ['42P01', '42703'];
const NIVEIS = ['campanha', 'conjunto', 'anuncio'];
const PLATS = ['todas', 'meta', 'google', 'organico'];
const PAGO = "('paid', 'cpc', 'ppc', 'paid_social')";
const TZ = "'America/Sao_Paulo'";
const DIA = 864e5;

// ---------- Período (datas de Brasília, inclusivas) ----------
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const hojeBr = () => iso(Date.now() - 3 * 36e5);
const ehData = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(Date.parse(`${s}T00:00:00Z`)) === s;
function periodo(q, Erro) {
  const ate = ehData(q.ate) ? q.ate : hojeBr();
  const desde = ehData(q.desde) ? q.desde : iso(Date.parse(`${ate}T00:00:00Z`) - 6 * DIA);
  const dias = Math.round((Date.parse(ate) - Date.parse(desde)) / DIA) + 1;
  if (dias < 1 || dias > 400) throw new Erro(400, 'Período inválido (até 400 dias)');
  const p = { desde, ate, dias };
  if (q.comparar === '1') { const fim = Date.parse(desde) - DIA; p.anterior = { desde: iso(fim - (dias - 1) * DIA), ate: iso(fim), dias }; }
  return p;
}
const lista = (v) => { const a = (Array.isArray(v) ? v : v === undefined ? [] : [v]).filter((x) => typeof x === 'string' && x.length <= 100).slice(0, 50); return a.length ? a : null; };

// ---------- Nosso funil (origens + solicitações) ----------
const T = { primeiro: 'o.primeiro', ultimo: 'o.ultimo' };
// Pago = utm_medium pago; meio orgânico declarado = orgânico; sem meio: clique do anúncio decide (fbclid → Meta, gclid → Google)
const platOrigem = (t) => `CASE WHEN lower(${t}->>'m') IN ${PAGO} THEN CASE WHEN lower(${t}->>'s') LIKE 'google%' THEN 'google' ELSE 'meta' END
  WHEN coalesce(${t}->>'m', '') <> '' THEN 'organico' WHEN o.gclid IS NOT NULL OR o.gbraid IS NOT NULL OR o.wbraid IS NOT NULL THEN 'google'
  WHEN o.fbc IS NOT NULL THEN 'meta' ELSE 'organico' END`;
const chaves = (t) => `coalesce(nullif(${t}->>'ci', ''), nullif(${t}->>'c', ''), '') AS kc, coalesce(nullif(${t}->>'c', ''), ${t}->>'ci', '') AS nc,
  coalesce(nullif(${t}->>'cj', ''), nullif(${t}->>'tm', ''), '') AS kj, coalesce(nullif(${t}->>'tm', ''), ${t}->>'cj', '') AS nj,
  coalesce(nullif(${t}->>'an', ''), nullif(${t}->>'ct', ''), '') AS ka, coalesce(nullif(${t}->>'ct', ''), ${t}->>'an', '') AS na`;
const K = { campanha: ['kc', 'nc'], conjunto: ['kj', 'nj'], anuncio: ['ka', 'na'] };
const FILTRO = `($3 = 'todas' OR plat = $3) AND ($4::text IS NULL OR meio = $4) AND ($5::text[] IS NULL OR kc = ANY($5)) AND ($6::text[] IS NULL OR kj = ANY($6))`;
const ENTRE = (col) => `${col} >= ($1::date)::timestamp AT TIME ZONE ${TZ} AND ${col} < ($2::date + 1)::timestamp AT TIME ZONE ${TZ}`;

async function leads(f, per) {
  const t = T[f.modelo] || T.ultimo;
  const [k, nm] = K[f.nivel];
  return db.q(`WITH b AS (SELECT ${platOrigem(t)} AS plat, lower(coalesce(${t}->>'m', '')) AS meio, ${chaves(t)}, s.qualificado_em, s.status, s.preco_final
      FROM origens o JOIN solicitacoes s ON s.id = o.solicitacao_id WHERE o.produto = 'meuzapi' AND ${ENTRE('o.criado_em')})
    SELECT plat, meio, ${k} AS k, max(${nm}) AS nome, count(*)::int AS leads, count(qualificado_em)::int AS qualificados,
      count(*) FILTER (WHERE status = 'fechou')::int AS clientes, coalesce(sum(preco_final) FILTER (WHERE status = 'fechou'), 0)::int AS valor
    FROM b WHERE ${FILTRO} GROUP BY 1, 2, 3`, [per.desde, per.ate, f.plataforma, f.meio, f.campanhas, f.conjuntos]);
}

// Visitas ao site (Rastro). Conjunto e anúncio só com a migração 2026-12-31-espelho.sql; sem ela, traço.
async function visitas(f, per) {
  const plat = `CASE WHEN lower(utm_medium) IN ${PAGO} THEN CASE WHEN lower(utm_source) LIKE 'google%' THEN 'google' ELSE 'meta' END ELSE 'organico' END`;
  const sql = (completo) => `WITH b AS (SELECT ${plat} AS plat, lower(coalesce(utm_medium, '')) AS meio,
      coalesce(${completo ? 'utm_id, ' : ''}utm_campaign, '') AS kc, coalesce(utm_campaign, ${completo ? 'utm_id, ' : ''}'') AS nc,
      ${completo ? "coalesce(mz_cj, utm_term, '') AS kj, coalesce(utm_term, mz_cj, '') AS nj, coalesce(mz_an, utm_content, '') AS ka, coalesce(utm_content, mz_an, '') AS na" : 'NULL::text AS kj, NULL::text AS nj, NULL::text AS ka, NULL::text AS na'}
      FROM eventos WHERE area = 'site' AND tipo = 'visita' AND (utm_source IS NOT NULL OR utm_medium IS NOT NULL OR utm_campaign IS NOT NULL) AND ${ENTRE('criado_em')})
    SELECT plat, meio, ${K[f.nivel][0]} AS k, max(${K[f.nivel][1]}) AS nome, count(*)::int AS visitas FROM b WHERE ${FILTRO} GROUP BY 1, 2, 3`;
  const p = [per.desde, per.ate, f.plataforma, f.meio, f.campanhas, f.conjuntos];
  try { return { porConjunto: true, linhas: await db.q(sql(true), p) }; } catch (e) {
    if (e.code === '42P01') return { porConjunto: false, linhas: [] };
    if (e.code !== '42703') throw e;
  }
  return { porConjunto: false, linhas: f.nivel === 'campanha' && !f.conjuntos ? await db.q(sql(false), p) : [] };
}

// API ligada: junta pelo ID (nome é foto do primeiro publicar); sem ID, casa pelo nome
async function daApi(f, per) {
  const out = { linhas: [], conta: null, meta: API.metaLeitura(), google: API.googleLeitura(), erro: null };
  const pedidos = [];
  if (out.meta && f.plataforma !== 'google' && f.plataforma !== 'organico') pedidos.push(API.lerMeta({ nivel: f.nivel, desde: per.desde, ate: per.ate }));
  if (out.google && f.plataforma !== 'meta' && f.plataforma !== 'organico') pedidos.push(API.lerGoogle({ nivel: f.nivel, desde: per.desde, ate: per.ate }));
  for (const r of await Promise.allSettled(pedidos)) {
    if (r.status === 'rejected') { out.erro = String(r.reason?.message || r.reason).slice(0, 200); continue; }
    if (!r.value) continue;
    out.linhas.push(...r.value.linhas);
    if (r.value.conta) out.conta = r.value.conta;
  }
  const pais = f.nivel === 'conjunto' ? f.campanhas : f.nivel === 'anuncio' ? f.conjuntos : null;
  if (pais) out.linhas = out.linhas.filter((l) => pais.includes(l.pai) || pais.includes(l.pai_nome));
  return out;
}

const COLS_API = ['veiculacao', 'orcamento', 'resultados', 'alcance', 'frequencia', 'impressoes', 'custo_resultado', 'gasto', 'cpm', 'cliques', 'ctr', 'cpc', 'valor_conv', 'roas', 'lead_meta'];
const vazioApi = () => Object.fromEntries([...COLS_API, 'video', 'ranking', 'miniatura', 'texto', 'ig_media', 'id', 'aprendizado'].map((k) => [k, null]));
const d = (a, b) => (a === null || a === undefined || !b ? null : a / b);

// Custos nossos e retorno real (sem gasto → null)
function custos(l, meses) {
  l.custo_pedido = d(l.gasto, l.leads); l.custo_bom = d(l.gasto, l.qualificados); l.custo_cliente = d(l.gasto, l.clientes);
  l.roas_real = d(l.gasto === null ? null : l.valor * meses, l.gasto);
  l.divergencia = l.lead_meta === null || !l.leads ? null : ((l.lead_meta - l.leads) / l.leads) * 100;
  l.pouco_dado = l.leads < 5;
  return l;
}
const ordem = (a, b) => (a.plat === 'organico') - (b.plat === 'organico') || b.qualificados - a.qualificados
  || (a.custo_bom ?? Infinity) - (b.custo_bom ?? Infinity) || b.leads - a.leads || String(a.nome).localeCompare(String(b.nome));

async function linhasDoPeriodo(f, per, meses) {
  const [ls, vs, api] = await Promise.all([leads(f, per), visitas(f, per), daApi(f, per)]);
  const m = new Map();
  const chave = (plat, meio, k) => `${plat}|${meio}|${k}`;
  for (const l of ls) m.set(chave(l.plat, l.meio, l.k), { chave: chave(l.plat, l.meio, l.k), plat: l.plat, meio: l.meio, k: l.k, nome: l.nome, visitas: null, leads: l.leads, qualificados: l.qualificados, clientes: l.clientes, valor: l.valor, ...vazioApi() });
  const novo = (plat, meio, k, nome) => ({ chave: chave(plat, meio, k), plat, meio, k, nome, visitas: null, leads: 0, qualificados: 0, clientes: 0, valor: 0, ...vazioApi() });
  // Visita casa pela chave (ID) ou, sem ID gravado na visita, pelo nome
  for (const v of vs.linhas) {
    const c = chave(v.plat, v.meio, v.k);
    const l = m.get(c) || [...m.values()].find((x) => x.plat === v.plat && x.meio === v.meio && v.nome && (x.nome === v.nome || x.k === v.nome));
    if (l) l.visitas = (l.visitas || 0) + v.visitas; else m.set(c, { ...novo(v.plat, v.meio, v.k, v.nome || v.k), visitas: v.visitas });
  }
  // Com a migração, linha sem visita no período respondeu zero; sem ela, conjunto/anúncio ficam null
  if (vs.porConjunto || f.nivel === 'campanha') for (const l of m.values()) if (l.visitas === null && (l.meio || l.k)) l.visitas = 0;
  for (const a of api.linhas) {
    const alvo = [...m.values()].find((l) => l.plat === a.plat && (l.k === a.id || l.k.toLowerCase() === String(a.nome).toLowerCase()));
    const l = alvo || (m.set(chave(a.plat, a.plat === 'google' ? 'cpc' : 'paid', a.id), novo(a.plat, a.plat === 'google' ? 'cpc' : 'paid', a.id, a.nome)), m.get(chave(a.plat, a.plat === 'google' ? 'cpc' : 'paid', a.id)));
    for (const k of [...COLS_API, 'video', 'ranking', 'miniatura', 'texto', 'ig_media', 'id', 'aprendizado', 'pai']) l[k] = a[k] ?? null;
    if (a.nome) l.nome = a.nome;
  }
  return { linhas: [...m.values()].map((l) => custos(l, meses)).sort(ordem), api, visitasPorConjunto: vs.porConjunto };
}

function totais(ls, conta, meses) {
  const soma = (k) => { const v = ls.map((l) => l[k]).filter((x) => x !== null && x !== undefined); return v.length ? v.reduce((a, b) => a + b, 0) : null; };
  const t = { leads: soma('leads') || 0, qualificados: soma('qualificados') || 0, clientes: soma('clientes') || 0, valor: soma('valor') || 0, visitas: soma('visitas'),
    gasto: soma('gasto'), impressoes: soma('impressoes'), cliques: soma('cliques'), resultados: soma('resultados'), valor_conv: soma('valor_conv'), lead_meta: soma('lead_meta') };
  // Alcance e frequência: só do nível da conta (pessoa única, estimado). Custos recalculados do total, nunca média.
  Object.assign(t, { alcance: conta?.alcance ?? null, frequencia: conta?.frequencia ?? null, cpm: t.gasto !== null && t.impressoes ? (t.gasto / t.impressoes) * 1000 : null,
    ctr: t.cliques !== null && t.impressoes ? (t.cliques / t.impressoes) * 100 : null, cpc: d(t.gasto, t.cliques), custo_resultado: d(t.gasto, t.resultados), roas: d(t.valor_conv, t.gasto) });
  return custos(t, meses);
}

async function mesesRoas() { const v = Number(await db.ajuste('trafego_roas_meses').catch(() => null)); return v >= 1 && v <= 60 ? v : 12; }
const gymates = (per) => db.q1(`SELECT count(*)::int AS n FROM xp_alunos WHERE ${ENTRE('criado_em')}`, [per.desde, per.ate]).then((r) => r.n);

async function tabela(f, per) {
  const meses = await mesesRoas();
  const [atual, ant, gm] = await Promise.all([linhasDoPeriodo(f, per, meses), per.anterior ? linhasDoPeriodo(f, per.anterior, meses) : null, gymates(per)]);
  if (ant) { const idx = new Map(ant.linhas.map((l) => [l.chave, l])); for (const l of atual.linhas) l.anterior = idx.get(l.chave) || null; }
  return {
    nivel: f.nivel, periodo: per, meses_roas: meses, linhas: atual.linhas, totais: totais(atual.linhas, atual.api.conta, meses), totais_anterior: ant ? totais(ant.linhas, ant.api.conta, meses) : null,
    api: { meta: atual.api.meta, google: atual.api.google, erro: atual.api.erro }, visitas_por_conjunto: atual.visitasPorConjunto, gymates: gm,
  };
}

// ---------- Sinais enviados (ponte_fila) ----------
const TEM = {
  email: "(payload #> '{user_data,em}') IS NOT NULL OR jsonb_path_exists(coalesce(payload, '{}'), '$.userIdentifiers[*].hashedEmail')",
  telefone: "(payload #> '{user_data,ph}') IS NOT NULL OR jsonb_path_exists(coalesce(payload, '{}'), '$.userIdentifiers[*].hashedPhoneNumber')",
  fbc: "(payload #> '{user_data,fbc}') IS NOT NULL", gclid: "payload ?| array['gclid', 'gbraid', 'wbraid']", external_id: "(payload #> '{user_data,external_id}') IS NOT NULL",
};
const STATUS = ['simulado', 'pendente', 'enviado', 'erro', 'descartado', 'sem_consentimento'];
async function eventos(per, destino) {
  const W = `${ENTRE('criado_em')} AND destino = $3`;
  const [por, dia, err] = await Promise.all([
    db.q(`SELECT evento, count(*)::int AS recebidos, max(criado_em) AS ultimo, ${STATUS.map((s) => `count(*) FILTER (WHERE status = '${s}')::int AS ${s}`).join(', ')},
        ${Object.entries(TEM).map(([k, c]) => `count(*) FILTER (WHERE ${c})::int AS com_${k}`).join(', ')}
      FROM ponte_fila WHERE ${W} GROUP BY evento ORDER BY recebidos DESC`, [per.desde, per.ate, destino]),
    db.q(`SELECT to_char(criado_em AT TIME ZONE ${TZ}, 'YYYY-MM-DD') AS dia, status, count(*)::int AS n FROM ponte_fila WHERE ${W} GROUP BY 1, 2 ORDER BY 1`, [per.desde, per.ate, destino]),
    db.q1(`SELECT count(*)::int AS n FROM ponte_fila WHERE status = 'erro' AND destino = $1 AND criado_em >= now() - interval '24 hours'`, [destino]),
  ]);
  const ligada = destino === 'meta' ? P.metaLigada() : P.googleLigada();
  return { periodo: per, destino, geral: err.n ? 'com erro' : ligada ? 'enviando' : 'simulado', erros_24h: err.n, por_evento: por, por_dia: dia, emq: null, emq_dica: 'liga com ads_read (Dataset Quality API)' };
}
const ultimosDoEvento = (evento, destino) => db.q(`SELECT id, criado_em, destino, evento, status, tentativas, resposta, payload FROM ponte_fila
  WHERE evento = $1 AND destino = $2 ORDER BY id DESC LIMIT 30`, [evento, destino]);

// ---------- O que fazer (Diagnóstico), sempre nos últimos 7 dias ----------
async function diagnostico() {
  const per = periodo({}, Error);
  const base = { plataforma: 'todas', meio: null, campanhas: null, conjuntos: null, modelo: 'ultimo' };
  const meses = await mesesRoas();
  const [cj, an, ca, sinal, cpl, alvo] = await Promise.all([
    linhasDoPeriodo({ ...base, nivel: 'conjunto' }, per, meses), linhasDoPeriodo({ ...base, nivel: 'anuncio' }, per, meses), linhasDoPeriodo({ ...base, nivel: 'campanha' }, per, meses),
    db.q1(`SELECT count(*)::int AS total, count(*) FILTER (WHERE ${TEM.email})::int AS email, count(*) FILTER (WHERE ${TEM.telefone})::int AS telefone
      FROM ponte_fila WHERE evento = 'Lead' AND destino = 'meta' AND ${ENTRE('criado_em')}`, [per.desde, per.ate]),
    db.ajuste('trafego_cpl_limite'), db.ajuste('trafego_custo_qualificado_alvo'),
  ]);
  const api = cj.api.meta || cj.api.google;
  const pago = (ls) => ls.linhas.filter((l) => l.plat !== 'organico');
  const r = diagnosticar({ conjuntos: pago(cj), anuncios: pago(an), campanhas: pago(ca), sinal, api, ponteLigada: P.metaLigada() || P.googleLigada(),
    ajustes: { trafego_cpl_limite: cpl, trafego_custo_qualificado_alvo: alvo } });
  // Histórico para o relatório do gestor (1 linha por regra por dia); sem a migração, só não grava
  for (const l of r.linhas.filter((x) => x.estado === 'disparou')) {
    await db.q(`INSERT INTO espelho_diagnostico (regra, nivel, nome, numero, fonte, acao, faixa, simulado) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING`,
      [l.regra, l.nivel, String(l.nome).slice(0, 120), l.numero.slice(0, 200), l.fonte.slice(0, 80), l.acao.slice(0, 200), l.faixa, r.simulado]).catch((e) => { if (!SEM.includes(e.code)) throw e; });
  }
  await db.salvarAjuste('espelho_diag_aberto_em', new Date().toISOString()).catch(() => null);
  return { ...r, periodo: per, ajustes: { trafego_cpl_limite: cpl, trafego_custo_qualificado_alvo: alvo } };
}

// ---------- Orgânico x pago por Reel ----------
async function organico(f, per) {
  const [ig, ls, an] = await Promise.all([IG.reels(),
    leads({ ...f, nivel: 'anuncio', plataforma: 'organico', meio: null, campanhas: null, conjuntos: null }, per),
    API.metaLeitura() ? daApi({ ...f, nivel: 'anuncio', plataforma: 'meta', campanhas: null, conjuntos: null }, per).catch(() => ({ linhas: [] })) : { linhas: [] }]);
  const usados = new Set();
  const reels = ig.reels.map((r) => {
    const nomes = [r.nome, (r.codigo || '').toLowerCase()].filter(Boolean);
    const meus = ls.filter((l) => nomes.includes(String(l.k).toLowerCase()));
    meus.forEach((l) => usados.add(l));
    const s = (k) => meus.reduce((a, l) => a + l[k], 0);
    return { ...r, leads: s('leads'), qualificados: s('qualificados'), clientes: s('clientes'), valor: s('valor'), meios: [...new Set(meus.map((l) => l.meio).filter(Boolean))],
      pago: an.linhas.filter((a) => a.ig_media && a.ig_media === r.id).map((a) => ({ nome: a.nome, gasto: a.gasto, impressoes: a.impressoes, ctr: a.ctr, video: a.video })) };
  });
  const outros = ls.filter((l) => !usados.has(l)).map((l) => ({ meio: l.meio, conteudo: l.k, leads: l.leads, qualificados: l.qualificados, clientes: l.clientes, valor: l.valor }));
  return { periodo: per, lido_em: ig.lido_em, fonte: ig.fonte, aviso: ig.aviso || null, reels, outros };
}

// ---------- Rotas (só admin geral) ----------
function montar(app, { rota, Erro, logado, soAdmin }) {
  const semTabela = (res) => (e) => { if (SEM.includes(e.code)) return res.status(409).json({ erro: 'Aplique a migração db/migracoes/2026-12-31-rastreamento.sql', sem_tabela: true }); throw e; };
  const filtros = (q) => ({
    nivel: NIVEIS.includes(q.nivel) ? q.nivel : 'campanha', plataforma: PLATS.includes(q.plataforma) ? q.plataforma : 'todas',
    meio: typeof q.meio === 'string' && q.meio.length <= 60 ? q.meio.toLowerCase() : null, modelo: T[q.modelo] ? q.modelo : 'ultimo',
    campanhas: lista(q.campanha), conjuntos: lista(q.conjunto),
  });
  app.get('/api/espelho/tabela', logado, soAdmin, rota(async (req, res) => {
    const per = periodo(req.query, Erro);
    res.set('Cache-Control', 'no-store');
    await tabela(filtros(req.query), per).then((r) => res.json(r), semTabela(res));
  }));
  app.get('/api/espelho/eventos', logado, soAdmin, rota(async (req, res) => {
    const destino = req.query.destino === 'google' ? 'google' : 'meta';
    res.set('Cache-Control', 'no-store');
    if (req.query.evento !== undefined) {
      if (!/^[A-Za-z]{2,40}$/.test(String(req.query.evento))) throw new Erro(400, 'Evento inválido');
      return ultimosDoEvento(req.query.evento, destino).then((r) => res.json({ eventos: r }), semTabela(res));
    }
    await eventos(periodo(req.query, Erro), destino).then((r) => res.json(r), semTabela(res));
  }));
  app.get('/api/espelho/diagnostico', logado, soAdmin, rota(async (_req, res) => {
    res.set('Cache-Control', 'no-store');
    await diagnostico().then((r) => res.json(r), semTabela(res));
  }));
  // Números do Davi para o Diagnóstico (R$, até 2 casas). Vazio apaga.
  app.put('/api/espelho/ajustes', logado, soAdmin, rota(async (req, res) => {
    const b = req.body || {};
    for (const k of ['trafego_cpl_limite', 'trafego_custo_qualificado_alvo']) {
      if (b[k] === undefined) continue;
      const v = b[k] === '' || b[k] === null ? '' : String(b[k]).replace(',', '.');
      if (v !== '' && !(/^\d{1,6}(\.\d{1,2})?$/.test(v) && Number(v) > 0)) throw new Erro(400, 'Valor inválido (R$ maior que zero)');
      await db.salvarAjuste(k, v);
    }
    res.json({ ok: true });
  }));
  app.get('/api/espelho/organico', logado, soAdmin, rota(async (req, res) => {
    res.set('Cache-Control', 'no-store');
    await organico(filtros(req.query), periodo(req.query, Erro)).then((r) => res.json(r), semTabela(res));
  }));
  app.put('/api/espelho/reel-nome', logado, soAdmin, rota(async (req, res) => {
    const b = req.body || {};
    if (!(await IG.salvarNome(b.codigo, typeof b.nome === 'string' ? b.nome.trim() : null))) throw new Erro(400, 'Nome inválido: minúsculo, sem acento, hífen, até 40');
    res.json({ ok: true });
  }));
}

module.exports = { montar, periodo, tabela, eventos, diagnostico, organico, totais };
