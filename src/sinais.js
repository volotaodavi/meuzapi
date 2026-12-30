// Sinais para Meta Ads e Google Ads: rotas da ponte (server-side tagging próprio) e ganchos dos formulários.
// Navegador → POST /api/sinal → nosso servidor → Meta CAPI (só com aceite de anúncios e ponte ligada).
// Painel "Rastreamento" é só do admin geral (pedido do Davi, 30/12): dono de academia não vê nada daqui.
const db = require('./db');
const A = require('./auth');
const D = require('./ponte-dados');
const P = require('./ponte');
const { ROBO, visitanteDe } = require('./rastro');

const SEM_TABELA = '42P01';
const POR_MINUTO = 60;
const urlBase = (req) => `${req.protocol}://${req.get('host')}`;
const rede = (req) => ({ ip: req.ip, ua: String(req.get('user-agent') || '').slice(0, 400) }); // só no envio, nunca gravado

// ---------- Origem de quem enviou o formulário (só com aceite dos Termos) ----------
async function gravarOrigem(req, { produto, solicitacaoId = null, alunoId = null, academiaId = null, sinal }) {
  const o = D.lerOrigem(sinal);
  const ck = D.lerCookies(req);
  const consent = D.consentiu(req);
  const fbc = consent && D.FBC.test(ck._fbc || '') ? ck._fbc : o.fbclid ? D.fbcDe(o.fbclid, o.clique_em || Date.now()) : null;
  const fbp = consent && D.FBP.test(ck._fbp || '') ? ck._fbp : null;
  const externalId = (consent && D.externalId(ck.mz_id)) || D.sha(`mz:${produto}:${solicitacaoId || alunoId}`);
  const visita = await visitanteDe(req).catch(() => null);
  const r = await db.q1(`INSERT INTO origens (produto, solicitacao_id, aluno_id, academia_id, evento_id, visita, external_id, primeiro, ultimo, fbc, fbp, gclid, gbraid, wbraid, clique_em, consentimento_ads)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,to_timestamp($15::double precision / 1000),$16) ON CONFLICT DO NOTHING RETURNING *`,
  [produto, solicitacaoId, alunoId, academiaId, o.evento_id, visita, externalId, o.primeiro, o.ultimo, fbc, fbp, o.gclid, o.gbraid, o.wbraid,
    o.clique_em || (o.fbclid || o.gclid || o.gbraid || o.wbraid ? Date.now() : null), consent]);
  return r;
}
const clique = (o) => ({ gclid: o.gclid, gbraid: o.gbraid, wbraid: o.wbraid, em: o.clique_em ? new Date(o.clique_em).getTime() : null });

// Nunca derruba o formulário: erro da ponte vai para o log e o pedido segue
const seguro = (nome, f) => f().catch((e) => { if (e.code !== SEM_TABELA && e.code !== '42703') console.error(`[ponte ${nome}]`, e.message); return null; });

// Pedido do /solicitar (MeuZapi) → evento Lead
const aoLead = (req, s, sinal) => seguro('lead', async () => {
  const o = await gravarOrigem(req, { produto: 'meuzapi', solicitacaoId: s.id, sinal });
  if (!o) return null;
  return P.registrar({
    evento: 'Lead', eventoId: o.evento_id, origemId: o.id, url: `${urlBase(req)}/solicitar`, consentiu: o.consentimento_ads, rede: rede(req),
    userData: D.userDataMeta({ email: s.email, telefone: s.whatsapp, nome: s.responsavel, cidade: s.cidade, externalId: o.external_id, fbc: o.fbc, fbp: o.fbp }),
    email: s.email, telefone: s.whatsapp, clique: clique(o), conteudo: { content_name: 'solicitar' },
  });
});

// Cadastro no Gymates → evento CompleteRegistration
const aoCadastroXp = (req, aluno, sinal) => seguro('cadastro', async () => {
  const o = await gravarOrigem(req, { produto: 'gymates', alunoId: aluno.id, academiaId: aluno.academia_id, sinal });
  if (!o) return null;
  return P.registrar({
    evento: 'CompleteRegistration', eventoId: o.evento_id, origemId: o.id, url: `${urlBase(req)}/xp/criar-conta`, consentiu: o.consentimento_ads, rede: rede(req),
    userData: D.userDataMeta({ email: aluno.email, telefone: aluno.telefone, nome: aluno.nome, externalId: o.external_id, fbc: o.fbc, fbp: o.fbp }),
    email: aluno.email, telefone: aluno.telefone, clique: clique(o), conteudo: { content_name: 'gymates' },
  });
});

// Etapa marcada no painel: lead qualificado ou virou cliente (com valor). Sinal offline, o mais forte para o algoritmo.
const aoEtapa = (s, evento, valor = null) => seguro('etapa', async () => {
  const o = await db.q1('SELECT * FROM origens WHERE solicitacao_id = $1', [s.id]).catch((e) => { if (e.code === SEM_TABELA) return null; throw e; });
  return P.registrar({
    evento, eventoId: `${evento === 'Purchase' ? 'cliente' : 'qualificado'}-${s.id}`, origemId: o?.id, consentiu: !!o?.consentimento_ads,
    userData: D.userDataMeta({ email: s.email, telefone: s.whatsapp, nome: s.responsavel, cidade: s.cidade, externalId: o?.external_id || D.sha(`mz:meuzapi:${s.id}`), fbc: o?.fbc, fbp: o?.fbp }),
    email: s.email, telefone: s.whatsapp, clique: o ? clique(o) : {}, valor,
  });
});

// ---------- Listas para público personalizado / semelhante / exclusão ----------
const LISTAS = {
  leads: 'true',
  qualificados: "(s.qualificado_em IS NOT NULL OR s.status IN ('proposta_enviada', 'fechou'))",
  clientes: "s.status = 'fechou'",
  exclusao: "s.status = 'fechou'", // quem já é cliente: excluir das campanhas de aquisição
};
async function lista(nome) {
  const exige = P.config().exigeConsentimento;
  return db.q(`SELECT s.email, s.whatsapp, s.responsavel, s.cidade FROM solicitacoes s LEFT JOIN origens o ON o.solicitacao_id = s.id
    WHERE ${LISTAS[nome]} AND ($1::boolean = false OR o.consentimento_ads) ORDER BY s.id LIMIT 10000`, [exige]);
}
function linhaPublico(s) {
  const { fn, ln } = D.partesNome(s.responsavel);
  const { ct, st } = D.cidadeUf(s.cidade);
  const h = (v) => (v ? D.sha(v) : '');
  return { em: h(D.emailMeta(s.email)), emG: h(D.emailGoogle(s.email)), ph: h(D.telefone(s.whatsapp)), phG: h(D.telefoneE164(s.whatsapp)), fn: h(fn), ln: h(ln), ct: h(ct), st: h(st) };
}
const csv = (linhas) => linhas.map((l) => l.map((v) => { const t = String(v ?? ''); return /^[=+\-@]/.test(t) ? `'${t}` : /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; }).join(',')).join('\n') + '\n';
function csvPublico(destino, rows) {
  const ls = rows.map(linhaPublico).filter((l) => l.em || l.ph);
  if (destino === 'google') return csv([['Email', 'Phone', 'First Name', 'Last Name', 'Country', 'Zip'], ...ls.map((l) => [l.emG, l.phG, l.fn, l.ln, 'BR', ''])]);
  return csv([['email', 'phone', 'fn', 'ln', 'ct', 'st', 'country'], ...ls.map((l) => [l.em, l.ph, l.fn, l.ln, l.ct, l.st, D.sha('br')])]);
}
// Payload da API de públicos da Meta (POST /<id_do_publico>/users), multi-chave já em hash
function payloadPublicoMeta(rows) {
  const ls = rows.map(linhaPublico).filter((l) => l.em || l.ph);
  return { schema: ['EMAIL', 'PHONE', 'FN', 'LN', 'CT', 'ST', 'COUNTRY'], data: ls.map((l) => [l.em, l.ph, l.fn, l.ln, l.ct, l.st, D.sha('br')]) };
}

// CSV de conversão offline do Google Ads (upload manual: Metas > Conversões > Importar), a partir da fila
async function csvGoogle() {
  const c = P.config();
  // Só o que NÃO foi enviado pela API (senão o Google conta duas vezes)
  const rows = await db.q(`SELECT evento, payload FROM ponte_fila WHERE destino = 'google' AND status IN ('simulado', 'erro', 'descartado')
    AND criado_em >= now() - interval '90 days' ORDER BY id`);
  const linhas = rows.filter((r) => r.payload.gclid || r.payload.userIdentifiers).map(({ evento, payload: p }) => [
    p.gclid || '', c.google.nomes[evento] || evento, p.conversionDateTime.slice(0, 19), p.conversionValue ?? '', p.conversionValue != null ? 'BRL' : '',
    p.userIdentifiers?.find((u) => u.hashedEmail)?.hashedEmail || '', p.userIdentifiers?.find((u) => u.hashedPhoneNumber)?.hashedPhoneNumber || '',
  ]);
  return `Parameters:TimeZone=-0300\n${csv([['Google Click ID', 'Conversion Name', 'Conversion Time', 'Conversion Value', 'Conversion Currency', 'Email', 'Phone Number'], ...linhas])}`;
}

// ---------- Painel do admin ----------
const MODELOS = { primeiro: 'o.primeiro', ultimo: 'o.ultimo' };
async function painel(dias, modelo) {
  const T = MODELOS[modelo] || MODELOS.ultimo;
  const W = 'o.criado_em >= now() - make_interval(days => $1)';
  const [atrib, q, eventos] = await Promise.all([
    db.q(`SELECT o.produto, coalesce(${T}->>'s', ${T}->>'rf', CASE WHEN o.fbc IS NOT NULL THEN 'meta (fbclid)' WHEN o.gclid IS NOT NULL OR o.gbraid IS NOT NULL OR o.wbraid IS NOT NULL THEN 'google (gclid)' END, 'direto') AS origem,
        coalesce(${T}->>'m', '') AS meio, coalesce(${T}->>'c', '') AS campanha, coalesce(${T}->>'ct', '') AS anuncio,
        count(*)::int AS leads, count(s.qualificado_em)::int AS qualificados, count(*) FILTER (WHERE s.status = 'fechou')::int AS clientes,
        coalesce(sum(s.preco_final) FILTER (WHERE s.status = 'fechou'), 0)::int AS receita_mensal
      FROM origens o LEFT JOIN solicitacoes s ON s.id = o.solicitacao_id WHERE ${W} GROUP BY 1, 2, 3, 4, 5 ORDER BY leads DESC, origem LIMIT 60`, [dias]),
    db.q1(`SELECT count(*)::int AS total, count(*) FILTER (WHERE coalesce(s.email, x.email) IS NOT NULL)::int AS email,
        count(*) FILTER (WHERE coalesce(s.whatsapp, x.telefone) IS NOT NULL)::int AS telefone, count(*) FILTER (WHERE coalesce(s.responsavel, x.nome) <> '')::int AS nome,
        count(*) FILTER (WHERE s.cidade <> '')::int AS cidade, count(o.fbc)::int AS fbc, count(o.fbp)::int AS fbp,
        count(*) FILTER (WHERE o.gclid IS NOT NULL OR o.gbraid IS NOT NULL OR o.wbraid IS NOT NULL)::int AS gclid, count(*) FILTER (WHERE o.consentimento_ads)::int AS consentiu
      FROM origens o LEFT JOIN solicitacoes s ON s.id = o.solicitacao_id LEFT JOIN xp_alunos x ON x.id = o.aluno_id WHERE ${W}`, [dias]),
    db.q(`SELECT id, criado_em, destino, evento, evento_id, status, tentativas, resposta, payload FROM ponte_fila ORDER BY id DESC LIMIT 30`),
  ]);
  return { dias, modelo: MODELOS[modelo] ? modelo : 'ultimo', atribuicao: atrib, qualidade: q, eventos };
}

function montar(app, { rota, Erro, logado, soAdmin, passaNaCatraca }) {
  // Público: só IDs públicos (pixel e tag), nunca token. Sem ID → aviso de cookies nem aparece.
  app.get('/api/sinal/config', (_req, res) => res.set('Cache-Control', 'public, max-age=300').json(P.configPublica()));

  // Escolha do aviso de cookies. Aceitou → cookies primários (_fbp, _fbc, mz_id) setados pelo NOSSO servidor.
  app.post('/api/sinal/consentimento', rota(async (req, res) => {
    if (!passaNaCatraca(`sinalc:${req.ip}`, 20)) throw new Erro(429, 'Muitos envios');
    const b = req.body || {};
    if (typeof b.ads !== 'boolean') throw new Erro(400, 'Escolha inválida');
    const opt = `; Max-Age=${180 * 86400}; Path=/; SameSite=Lax${req.secure ? '; Secure' : ''}`;
    if (b.ads) {
      res.append('Set-Cookie', `mz_ads=1${opt}`);
      D.cookiesAds(req, res, typeof b.fbclid === 'string' ? b.fbclid : null);
    } else {
      res.append('Set-Cookie', [`mz_ads=0${opt}`, ...['_fbp', '_fbc', 'mz_id'].map((k) => `${k}=; Max-Age=0; Path=/`)]);
    }
    res.status(204).end();
  }));

  // Evento de intenção vindo do navegador. Sem aceite de anúncios: responde 204 e não faz nada.
  app.post('/api/sinal', rota(async (req, res) => {
    if (!passaNaCatraca(`sinal:${req.ip}`, POR_MINUTO)) throw new Erro(429, 'Muitos envios');
    const ua = req.get('user-agent') || '';
    if (!ua || ROBO.test(ua) || !D.consentiu(req)) return res.status(204).end();
    const b = req.body || {};
    if (!P.NAVEGADOR.includes(b.n) || !D.ID_EVENTO.test(b.id || '') || typeof b.c !== 'string' || !b.c.startsWith('/') || b.c.length > 200) throw new Erro(400, 'Evento inválido');
    const gatilho = ['rolou50', 'rolou75', 'tempo30', 'tempo90'].includes(b.g) ? b.g : null;
    const ck = D.cookiesAds(req, res, typeof b.fbclid === 'string' ? b.fbclid : null);
    await P.registrar({
      evento: b.n, eventoId: b.id, url: `${urlBase(req)}${b.c.split('?')[0]}`, consentiu: true, rede: rede(req),
      userData: D.userDataMeta({ externalId: D.externalId(ck.idNav), fbc: ck.fbc, fbp: ck.fbp }),
      conteudo: { content_name: b.c.split('?')[0].slice(0, 60), ...(gatilho ? { gatilho } : {}) },
    }).catch((e) => { if (e.code !== SEM_TABELA) throw e; });
    res.status(204).end();
  }));

  // ---------- Admin ----------
  app.get('/api/ponte/painel', logado, soAdmin, rota(async (req, res) => {
    const dias = [7, 30, 90].includes(Number(req.query.dias)) ? Number(req.query.dias) : 30;
    const st = P.status();
    let dados;
    try { dados = await painel(dias, req.query.modelo); st.checklist[0].ok = true; }
    catch (e) { if (e.code !== SEM_TABELA && e.code !== '42703') throw e; st.checklist[0].ok = false; dados = { dias, sem_tabela: true, atribuicao: [], qualidade: null, eventos: [] }; }
    res.set('Cache-Control', 'no-store').json({ status: st, ...dados });
  }));

  app.get('/api/ponte/google.csv', logado, soAdmin, rota(async (_req, res) => {
    res.set('Content-Type', 'text/csv; charset=utf-8').set('Content-Disposition', 'attachment; filename="google-ads-conversoes.csv"').set('Cache-Control', 'no-store')
      .send(await csvGoogle());
  }));

  app.get('/api/ponte/publico.csv', logado, soAdmin, rota(async (req, res) => {
    const nome = LISTAS[req.query.lista] ? req.query.lista : null;
    const destino = req.query.destino === 'google' ? 'google' : 'meta';
    if (!nome) throw new Erro(400, 'Lista inválida');
    res.set('Content-Type', 'text/csv; charset=utf-8').set('Content-Disposition', `attachment; filename="publico-${nome}-${destino}.csv"`).set('Cache-Control', 'no-store')
      .send(csvPublico(destino, await lista(nome)));
  }));

  // Envia a lista para o público personalizado da Meta (só com token e ID do público configurados)
  app.post('/api/ponte/publico/:lista', logado, soAdmin, rota(async (req, res) => {
    const c = P.config();
    const id = c.meta.publicos[req.params.lista === 'exclusao' ? 'clientes' : req.params.lista];
    if (!LISTAS[req.params.lista]) throw new Erro(400, 'Lista inválida');
    const payload = payloadPublicoMeta(await lista(req.params.lista));
    if (!P.metaLigada(c) || !id) return res.json({ simulado: true, aguardando: 'META_CAPI_TOKEN e META_PUBLICO_* ', linhas: payload.data.length, schema: payload.schema });
    const r = await fetch(`https://graph.facebook.com/${c.meta.versao}/${id}/users`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ payload, access_token: c.meta.token }), signal: AbortSignal.timeout(15000),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Erro(502, `Meta recusou: ${String(j.error?.message || r.status).slice(0, 200)}`);
    res.json({ ok: true, linhas: payload.data.length, recebidas: j.num_received ?? null });
  }));

  // Reenvio da fila (VPS a cada 10 min, mesma chave dos lembretes)
  app.post('/api/infra/ponte', rota(async (req, res) => {
    if (!A.chaveIgual(req.get('x-infra-key'), process.env.INFRA_KEY)) throw new Erro(401, 'chave inválida');
    res.json(await P.processarFila());
  }));
}

module.exports = { montar, aoLead, aoCadastroXp, aoEtapa, csvGoogle, csvPublico, payloadPublicoMeta, lista };
