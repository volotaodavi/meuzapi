// Ponte de sinal (server-side tagging próprio): nosso servidor recebe o evento e repassa para Meta CAPI e Google Ads.
// Desligada até a "tirada da faixa": sem META_PIXEL_ID + META_CAPI_TOKEN (ou GOOGLE_ADS_*) nada sai para a rede;
// o evento fica na fila como "simulado", com o payload exato que sairia. Token nunca vai para o banco nem para o log.
const db = require('./db');
const D = require('./ponte-dados');

const SEM_TABELA = '42P01';
let rede = (...a) => fetch(...a);
const _usarFetch = (f) => { rede = f; }; // testes: troca a rede por mock

// ---------- Configuração (lida do ambiente a cada uso) ----------
const num = (v) => (/^\d{3,20}$/.test(String(v || '').replace(/-/g, '')) ? String(v).replace(/-/g, '') : null);
function config() {
  const e = process.env;
  return {
    // Sem PONTE_POLITICA_OK=1 (política revisada pelo jurídico) nada liga, mesmo com os IDs
    desligada: e.PONTE_DESLIGADA === '1' || e.PONTE_POLITICA_OK !== '1', semPolitica: e.PONTE_POLITICA_OK !== '1' && e.PONTE_DESLIGADA !== '1',
    meta: {
      pixel: num(e.META_PIXEL_ID), token: e.META_CAPI_TOKEN || null, teste: /^TEST\w{1,20}$/.test(e.META_TEST_EVENT_CODE || '') ? e.META_TEST_EVENT_CODE : null,
      versao: /^v\d{2}\.0$/.test(e.META_API_VERSION || '') ? e.META_API_VERSION : 'v24.0', navegador: e.META_PIXEL_NAVEGADOR === '1',
      publicos: { clientes: num(e.META_PUBLICO_CLIENTES), qualificados: num(e.META_PUBLICO_QUALIFICADOS), leads: num(e.META_PUBLICO_LEADS) },
    },
    google: {
      tag: /^AW-\d{6,15}$/.test(e.GOOGLE_ADS_TAG_ID || '') ? e.GOOGLE_ADS_TAG_ID : null, rotuloLead: /^[\w-]{6,40}$/.test(e.GOOGLE_ADS_ROTULO_LEAD || '') ? e.GOOGLE_ADS_ROTULO_LEAD : null,
      cliente: num(e.GOOGLE_ADS_CLIENTE_ID), login: num(e.GOOGLE_ADS_LOGIN_CLIENTE_ID), devToken: e.GOOGLE_ADS_DEV_TOKEN || null,
      oauth: { id: e.GOOGLE_ADS_OAUTH_CLIENT_ID || null, segredo: e.GOOGLE_ADS_OAUTH_SECRET || null, refresh: e.GOOGLE_ADS_OAUTH_REFRESH || null },
      versao: /^v\d{2}$/.test(e.GOOGLE_ADS_API_VERSION || '') ? e.GOOGLE_ADS_API_VERSION : 'v22',
      acoes: { Lead: num(e.GOOGLE_ADS_ACAO_LEAD), CompleteRegistration: num(e.GOOGLE_ADS_ACAO_CADASTRO), LeadQualificado: num(e.GOOGLE_ADS_ACAO_QUALIFICADO), Purchase: num(e.GOOGLE_ADS_ACAO_CLIENTE) },
      nomes: {
        Lead: e.GOOGLE_ADS_NOME_LEAD || 'Lead MeuZapi', CompleteRegistration: e.GOOGLE_ADS_NOME_CADASTRO || 'Cadastro Gymates',
        LeadQualificado: e.GOOGLE_ADS_NOME_QUALIFICADO || 'Lead qualificado MeuZapi', Purchase: e.GOOGLE_ADS_NOME_CLIENTE || 'Cliente MeuZapi',
      },
    },
  };
}
const metaLigada = (c = config()) => !c.desligada && !!(c.meta.pixel && c.meta.token);
const googleLigada = (c = config()) => !c.desligada && !!(c.google.cliente && c.google.devToken && c.google.oauth.id && c.google.oauth.segredo && c.google.oauth.refresh);
const algumaLigada = (c = config()) => metaLigada(c) || googleLigada(c) || (!c.desligada && !!c.google.tag) || (!c.desligada && c.meta.navegador && !!c.meta.pixel);

function status() {
  const c = config();
  const parada = (temId) => (c.semPolitica && temId ? 'aguardando jurídico' : 'desligada');
  const meta = c.desligada ? (c.meta.pixel || c.meta.token ? parada(true) : c.semPolitica ? 'aguardando ID' : 'desligada') : metaLigada(c) ? (c.meta.teste ? 'ligada (modo teste)' : 'ligada') : c.meta.pixel || c.meta.token ? 'incompleta' : 'aguardando ID';
  const gApi = c.desligada ? (c.google.cliente || c.google.devToken ? parada(true) : c.semPolitica ? 'aguardando ID' : 'desligada') : googleLigada(c) ? 'ligada' : c.google.cliente || c.google.devToken ? 'incompleta' : 'aguardando ID';
  const tem = (v) => !!v;
  const checklist = [
    ['Migração db/migracoes/2026-12-31-rastreamento.sql aplicada', null, 'db'],
    ['Política de Privacidade e de Cookies revisadas pelo jurídico para anúncios', tem(process.env.PONTE_POLITICA_OK === '1'), 'PONTE_POLITICA_OK=1'],
    ['Meta: ID do pixel (conjunto de dados)', tem(c.meta.pixel), 'META_PIXEL_ID'],
    ['Meta: token da Conversions API (Gerenciador de Eventos)', tem(c.meta.token), 'META_CAPI_TOKEN'],
    ['Meta: código de teste (opcional, só na primeira semana)', tem(c.meta.teste), 'META_TEST_EVENT_CODE'],
    ['Meta: pixel também no navegador (opcional)', c.meta.navegador, 'META_PIXEL_NAVEGADOR=1'],
    ['Meta: públicos personalizados (opcional)', tem(c.meta.publicos.clientes || c.meta.publicos.qualificados), 'META_PUBLICO_CLIENTES, META_PUBLICO_QUALIFICADOS'],
    ['Google: tag do Google Ads no navegador (AW-...)', tem(c.google.tag), 'GOOGLE_ADS_TAG_ID'],
    ['Google: rótulo da conversão Lead no navegador', tem(c.google.rotuloLead), 'GOOGLE_ADS_ROTULO_LEAD'],
    ['Google: ID da conta (cliente) e token de desenvolvedor', tem(c.google.cliente && c.google.devToken), 'GOOGLE_ADS_CLIENTE_ID, GOOGLE_ADS_DEV_TOKEN'],
    ['Google: OAuth (client id, segredo, refresh token)', tem(c.google.oauth.id && c.google.oauth.segredo && c.google.oauth.refresh), 'GOOGLE_ADS_OAUTH_CLIENT_ID, GOOGLE_ADS_OAUTH_SECRET, GOOGLE_ADS_OAUTH_REFRESH'],
    ['Google: IDs das ações de conversão (lead, qualificado, cliente)', tem(c.google.acoes.Lead && c.google.acoes.Purchase), 'GOOGLE_ADS_ACAO_LEAD, GOOGLE_ADS_ACAO_QUALIFICADO, GOOGLE_ADS_ACAO_CLIENTE'],
    ['Reenvio automático da fila (VPS chama /api/infra/ponte a cada 10 min)', tem(process.env.INFRA_KEY), 'INFRA_KEY'],
  ].map(([item, ok, onde]) => ({ item, ok, onde }));
  return {
    meta, google_api: gApi, google_tag: c.desligada ? (c.google.tag ? parada(true) : c.semPolitica ? 'aguardando ID' : 'desligada') : c.google.tag ? 'ligada' : 'aguardando ID', google_csv: 'pronta',
    pixel_navegador: c.meta.navegador && c.meta.pixel && !c.desligada, aviso_cookies: algumaLigada(c), checklist,
  };
}
// O que o navegador pode saber (só IDs públicos; token nunca)
function configPublica() {
  const c = config();
  const on = !c.desligada;
  return {
    aviso: algumaLigada(c),
    pixel: on && c.meta.navegador && c.meta.pixel ? c.meta.pixel : null,
    gtag: on && c.google.tag ? c.google.tag : null,
    rotulo_lead: on && c.google.tag && c.google.rotuloLead ? c.google.rotuloLead : null,
  };
}

// ---------- Catálogo de eventos ----------
// Navegador → servidor: intenção. Servidor: conversão. Padrão da Meta quando existe; personalizado quando não.
const NAVEGADOR = ['PageView', 'VisitaEngajada', 'Contact', 'ViewContent', 'IniciouFormulario'];
const CONVERSAO = ['Lead', 'CompleteRegistration', 'LeadQualificado', 'Purchase'];
const GOOGLE = new Set(CONVERSAO); // Google Ads só recebe conversão (lead, cadastro, qualificado, cliente)

// ---------- Montagem dos payloads ----------
const seg = (ms) => Math.floor(ms / 1000);
function payloadMeta({ evento, eventoId, quando = Date.now(), url, userData, valor, conteudo, ua }) {
  const p = {
    event_name: evento, event_time: seg(quando), event_id: eventoId,
    action_source: NAVEGADOR.includes(evento) || evento === 'Lead' || evento === 'CompleteRegistration' ? 'website' : 'system_generated',
    user_data: { ...userData },
  };
  if (p.action_source === 'website') { p.event_source_url = url || undefined; if (ua) p.user_data.client_user_agent = ua; }
  const cd = {};
  if (valor != null) Object.assign(cd, { value: valor, currency: 'BRL' });
  if (conteudo) Object.assign(cd, conteudo);
  if (Object.keys(cd).length) p.custom_data = cd;
  if (!p.event_source_url) delete p.event_source_url;
  return p;
}

// Data no formato do Google: "aaaa-mm-dd hh:mm:ss-03:00" (Brasília)
const dataGoogle = (ms) => `${new Date(ms - 3 * 36e5).toISOString().slice(0, 19).replace('T', ' ')}-03:00`;
const NOVENTA_DIAS = 90 * 864e5;
function payloadGoogle({ evento, eventoId, quando = Date.now(), clique = {}, email, telefone, valor, consentiu }, c = config()) {
  const ids = D.identificadoresGoogle({ email, telefone });
  const fresco = clique.em ? quando - clique.em <= NOVENTA_DIAS : true; // clique com mais de 90 dias o Google não aceita
  const p = { conversionAction: `customers/${c.google.cliente || 'CLIENTE'}/conversionActions/${c.google.acoes[evento] || 'ACAO'}`, conversionDateTime: dataGoogle(quando), orderId: eventoId };
  if (fresco && clique.gclid) p.gclid = clique.gclid;
  else if (fresco && clique.wbraid) p.wbraid = clique.wbraid;
  else if (fresco && clique.gbraid) p.gbraid = clique.gbraid;
  // Doc Google: com gbraid/wbraid e sem gclid, os identificadores são ignorados → não manda
  if (ids.length && !p.gbraid && !p.wbraid) p.userIdentifiers = ids;
  if (!p.gclid && !p.gbraid && !p.wbraid && !p.userIdentifiers) return null; // nada para casar
  if (valor != null) Object.assign(p, { conversionValue: valor, currencyCode: 'BRL' });
  p.consent = { adUserData: consentiu ? 'GRANTED' : 'DENIED' }; // nunca afirma aceite que não houve
  return p;
}

// ---------- Envio ----------
const COM_PRAZO = (ms) => AbortSignal.timeout(ms);
const resumo = (s) => String(s || '').replace(/access_token=[^&\s"]+/g, 'access_token=***').slice(0, 300);

async function enviarMeta(payload, extra, c = config()) {
  const ev = structuredClone(payload);
  if (extra?.ip) ev.user_data.client_ip_address = extra.ip;
  if (extra?.ua && ev.action_source === 'website') ev.user_data.client_user_agent = extra.ua;
  if (ev.action_source === 'website' && !ev.user_data.client_user_agent) return { ok: false, final: true, resposta: 'sem user agent (evento do site precisa)' };
  if (Date.now() / 1000 - ev.event_time > 7 * 86400) return { ok: false, final: true, resposta: 'mais de 7 dias: a Meta recusa' };
  const corpo = { data: [ev], access_token: c.meta.token };
  if (c.meta.teste) corpo.test_event_code = c.meta.teste;
  const r = await rede(`https://graph.facebook.com/${c.meta.versao}/${c.meta.pixel}/events`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), signal: COM_PRAZO(3000),
  });
  const j = await r.json().catch(() => ({}));
  if (r.ok && j.events_received >= 1) return { ok: true, resposta: `recebido ${j.events_received}` };
  return { ok: false, final: r.status >= 400 && r.status < 500 && r.status !== 429, resposta: resumo(`${r.status} ${j.error?.message || ''}`) };
}

let tokenGoogle = { v: null, ate: 0 };
async function acessoGoogle(c) {
  if (tokenGoogle.v && Date.now() < tokenGoogle.ate) return tokenGoogle.v;
  const r = await rede('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: COM_PRAZO(3000),
    body: new URLSearchParams({ client_id: c.google.oauth.id, client_secret: c.google.oauth.segredo, refresh_token: c.google.oauth.refresh, grant_type: 'refresh_token' }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw Object.assign(new Error(`oauth ${r.status}`), { final: r.status === 400 || r.status === 401 });
  tokenGoogle = { v: j.access_token, ate: Date.now() + (Math.max(60, (j.expires_in || 3600) - 120) * 1000) };
  return tokenGoogle.v;
}
async function enviarGoogle(payload, _extra, c = config()) {
  if (/ACAO|CLIENTE/.test(payload.conversionAction)) return { ok: false, final: true, resposta: 'ação de conversão não configurada' };
  let acesso;
  try { acesso = await acessoGoogle(c); } catch (e) { return { ok: false, final: !!e.final, resposta: resumo(e.message) }; }
  const h = { 'Content-Type': 'application/json', Authorization: `Bearer ${acesso}`, 'developer-token': c.google.devToken };
  if (c.google.login) h['login-customer-id'] = c.google.login;
  const r = await rede(`https://googleads.googleapis.com/${c.google.versao}/customers/${c.google.cliente}:uploadClickConversions`, {
    method: 'POST', headers: h, body: JSON.stringify({ conversions: [payload], partialFailure: true }), signal: COM_PRAZO(4000),
  });
  const j = await r.json().catch(() => ({}));
  if (r.ok && !j.partialFailureError) return { ok: true, resposta: 'recebido 1' };
  return { ok: false, final: r.status >= 400 && r.status < 500 && r.status !== 429 || !!j.partialFailureError, resposta: resumo(`${r.status} ${j.partialFailureError?.message || j.error?.message || ''}`) };
}
const ENVIO = { meta: enviarMeta, google: enviarGoogle };
const ligado = { meta: metaLigada, google: googleLigada };

async function tentar(linha, extra) {
  let r;
  try { r = await ENVIO[linha.destino](linha.payload, extra); } catch (e) { r = { ok: false, final: false, resposta: resumo(e.name === 'TimeoutError' ? 'tempo esgotado' : e.message) }; }
  const n = (linha.tentativas || 0) + 1;
  const final = r.ok ? 'enviado' : r.final || n >= 5 ? (r.final ? 'erro' : 'descartado') : 'pendente';
  // Depois do envio, tira o user agent do payload guardado (IP nunca foi gravado)
  await db.q(`UPDATE ponte_fila SET status = $2, tentativas = $3, resposta = $4, enviado_em = CASE WHEN $2 = 'enviado' THEN now() END,
      proxima_em = CASE WHEN $2 = 'pendente' THEN now() + make_interval(mins => $5) END,
      payload = CASE WHEN $2 = 'pendente' THEN payload ELSE payload #- '{user_data,client_user_agent}' END WHERE id = $1`,
  [linha.id, final, n, r.resposta || null, 4 ** n]);
  return final;
}

// Registra um evento para cada destino que se aplica. Deduplica por (destino, evento, evento_id).
// ctx: { evento, eventoId, origemId, quando, url, consentiu, rede: {ip, ua}, userData, email, telefone, clique, valor, conteudo }
async function registrar(ctx) {
  const c = config();
  const saida = {};
  const destinos = [['meta', () => payloadMeta({ ...ctx, ua: ctx.rede?.ua })]];
  if (GOOGLE.has(ctx.evento)) destinos.push(['google', () => payloadGoogle(ctx, c)]);
  await Promise.all(destinos.map(async ([destino, montar]) => {
    // Sem consentimento (sem cookie de anúncios e sem a caixa do pedido): só o registro, payload null, nada montado
    const st = !ctx.consentiu ? 'sem_consentimento' : ligado[destino](c) ? 'pendente' : 'simulado';
    const payload = st === 'sem_consentimento' ? null : montar();
    if (!payload && st !== 'sem_consentimento') return;
    // Simulação: payload sem user agent (só o que entra no envio real fica até sair)
    if (st === 'simulado' && payload.user_data) delete payload.user_data.client_user_agent;
    // Envio na hora: a linha fica "reservada" 2 min para o reenvio da VPS não mandar junto
    const linha = await db.q1(`INSERT INTO ponte_fila (destino, evento, evento_id, origem_id, status, payload, proxima_em) VALUES ($1,$2,$3,$4,$5,$6,now() + interval '2 minutes')
      ON CONFLICT (destino, evento, evento_id) DO NOTHING RETURNING id, destino, payload, tentativas`, [destino, ctx.evento, ctx.eventoId, ctx.origemId || null, st, payload]);
    if (!linha) { saida[destino] = 'duplicado'; return; }
    saida[destino] = st === 'pendente' ? await tentar(linha, ctx.rede) : st;
  })).catch((e) => { if (e.code === SEM_TABELA) saida.sem_tabela = true; else throw e; });
  return saida;
}

// Revogação: tira a pessoa de todos os públicos da Meta (DELETE /<id_publico>/users). Ponte desligada → só simula.
async function tirarDosPublicos(payload, c = config()) {
  const ids = [...new Set(Object.values(c.meta.publicos).filter(Boolean))];
  if (!metaLigada(c) || !ids.length || !payload.data.length) return { simulado: true, publicos: ids.length, linhas: payload.data.length };
  const saida = {};
  for (const id of ids) {
    try {
      const r = await rede(`https://graph.facebook.com/${c.meta.versao}/${id}/users`, {
        method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ payload, access_token: c.meta.token }), signal: COM_PRAZO(15000),
      });
      const j = await r.json().catch(() => ({}));
      saida[id] = r.ok ? `removido ${j.num_received ?? payload.data.length}` : resumo(`${r.status} ${j.error?.message || ''}`);
    } catch (e) { saida[id] = resumo(e.message); }
  }
  return { removido: saida };
}

// Prazo da Política: pedido que não virou cliente sai 12 meses depois do último contato (origem e fila vão em cascata).
// Só roda com a migração aplicada (coluna ultimo_contato_em): sem ela não apaga nada.
async function limparContatos() {
  try {
    const r = await db.q(`DELETE FROM solicitacoes WHERE status <> 'fechou' AND coalesce(ultimo_contato_em, criado_em) < now() - interval '12 months' RETURNING id`);
    return { apagados: r.length };
  } catch (e) { if (e.code === '42703' || e.code === SEM_TABELA) return { sem_migracao: true }; throw e; }
}

// Reenvio (VPS a cada 10 min) + limpeza: simulação 30 dias, resto 90 dias
async function processarFila(limite = 50) {
  try {
    const c = config();
    // Reserva antes de enviar (SKIP LOCKED): duas execuções nunca pegam a mesma linha
    const linhas = await db.q(`UPDATE ponte_fila SET proxima_em = now() + interval '10 minutes' WHERE id IN (
        SELECT id FROM ponte_fila WHERE status = 'pendente' AND proxima_em <= now() ORDER BY id LIMIT $1 FOR UPDATE SKIP LOCKED)
      RETURNING id, destino, payload, tentativas`, [limite]);
    const res = { enviado: 0, pendente: 0, erro: 0, descartado: 0 };
    for (const l of linhas) {
      if (!ligado[l.destino](c)) continue;
      res[await tentar(l, null)]++;
    }
    await db.q(`DELETE FROM ponte_fila WHERE (status IN ('simulado','sem_consentimento') AND criado_em < now() - interval '30 days') OR criado_em < now() - interval '90 days'`);
    return res;
  } catch (e) { if (e.code === SEM_TABELA) return { sem_tabela: true }; throw e; }
}

module.exports = {
  config, status, configPublica, registrar, processarFila, tirarDosPublicos, limparContatos, payloadMeta, payloadGoogle, enviarMeta, enviarGoogle, dataGoogle,
  metaLigada, googleLigada, acessoGoogle, NAVEGADOR, CONVERSAO, _usarFetch, _zerarToken: () => { tokenGoogle = { v: null, ate: 0 }; },
};
