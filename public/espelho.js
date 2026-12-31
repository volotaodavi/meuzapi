// Painel espelho dos Gerenciadores (só admin geral): abas Campanhas, Públicos e Anúncios com clique para descer,
// período com comparar, bloco do Gerenciador (Meta/Google, traço até a leitura ligar), Criativo e "Nosso funil".
// Rótulos leigos na tela; nome do Gerenciador e cálculo no title (seção 6.5). API: src/espelho.js. Usa esc, api, $, $$ do app.js.
'use strict';
const ES_DIA = 864e5;
const esIso = (ms) => new Date(ms).toISOString().slice(0, 10);
const esHoje = () => esIso(Date.now() - 3 * 36e5); // Brasília

// Período do seletor (igual ao Gerenciador). Devolve { desde, ate } em datas inclusivas.
function esPeriodo(p, hoje = esHoje(), perso = {}) {
  const h = Date.parse(`${hoje}T00:00:00Z`);
  const menos = (n) => esIso(h - n * ES_DIA);
  const [a, m] = hoje.split('-').map(Number);
  const inicioMes = (ano, mes) => esIso(Date.UTC(ano, mes - 1, 1));
  if (p === 'hoje') return { desde: hoje, ate: hoje };
  if (p === 'ontem') return { desde: menos(1), ate: menos(1) };
  if (p === 'mes') return { desde: inicioMes(a, m), ate: hoje };
  if (p === 'mes_passado') return { desde: inicioMes(m === 1 ? a - 1 : a, m === 1 ? 12 : m - 1), ate: esIso(Date.UTC(a, m - 1, 1) - ES_DIA) };
  if (p === 'perso' && perso.desde && perso.ate) return { desde: perso.desde, ate: perso.ate };
  const n = Number(p) || 7;
  return { desde: menos(n - 1), ate: hoje };
}

// ---------- Formatação (sem dado = "-", nunca zero inventado) ----------
const ES_F = {
  int: (v) => Math.round(v).toLocaleString('pt-BR'),
  rs: (v) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
  pct: (v) => `${v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`,
  pct100: (v) => `${(v * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`,
  dec: (v) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  x: (v) => `${v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}x`,
  s: (v) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} s`,
  txt: (v) => esc(v),
};
const esVazio = (v) => v === null || v === undefined || v === '' || (typeof v === 'number' && !Number.isFinite(v));
const esFmt = (v, f) => (esVazio(v) ? '-' : ES_F[f](v));

// Gancho = parte do meio do nome no padrão formato-gancho-v1 (reel-turma15h-v1 → turma15h)
function esGancho(nome) {
  const p = String(nome || '').split('-');
  return p.length >= 3 && /^v\d+$/.test(p[p.length - 1]) ? p.slice(1, -1).join('-') : null;
}

// Colunas na ordem fixa da espec. bloco g = Gerenciador (API), c = Criativo (só Anúncios), n = Nosso funil.
// custo: subir é piorar (vermelho). title: nome no Gerenciador + cálculo + fonte.
const ES_COLS = [
  { k: 'miniatura', b: 'c', r: 'Miniatura', t: 'creative{thumbnail_url} · Meta API (abre em outra aba)', f: 'link', v: (l) => l.miniatura },
  { k: 'gancho', b: 'c', r: 'Gancho', t: 'Parte do meio do nome do anúncio (formato-gancho-v1) · nome no link', f: 'txt', v: (l) => esGancho(l.nome) },
  { k: 'segurou3s', b: 'c', r: 'Segurou 3 s', t: 'Hook rate = video_view ÷ impressions · Meta API', f: 'pct100', v: (l) => l.video?.segurou3s },
  { k: 'ate_fim', b: 'c', r: 'Assistiu até o fim', t: 'Hold rate = ThruPlay ÷ video_view · Meta API', f: 'pct100', v: (l) => l.video?.ate_fim },
  { k: 'thruplay', b: 'c', r: 'Assistiu 15 s', t: 'ThruPlay (15 s ou o vídeo todo se menor) · Meta API', f: 'int', v: (l) => l.video?.thruplay },
  { k: 'custo_thruplay', b: 'c', r: 'Custo por 15 s', t: 'cost_per_thruplay · Meta API', f: 'rs', custo: 1, v: (l) => l.video?.custo_thruplay },
  { k: 'tempo', b: 'c', r: 'Tempo médio', t: 'video_avg_time_watched_actions · Meta API. Curva no title: Viu 25% · 50% · 75% · tudo', f: 's', v: (l) => l.video?.tempo },
  { k: 'ranking', b: 'c', r: 'Qualidade vs concorrentes', t: 'quality_ranking · engagement_rate_ranking · conversion_rate_ranking · Meta API', f: 'txt', v: (l) => l.ranking?.[0] },
  { k: 'veiculacao', b: 'g', r: 'Situação', t: 'Veiculação (effective_status + aprendizado) · Meta/Google API', f: 'pilula', v: (l) => l.veiculacao },
  { k: 'orcamento', b: 'g', r: 'Orçamento', t: 'Orçamento diário ou total · Meta/Google API', f: 'rs', v: (l) => l.orcamento },
  { k: 'resultados', b: 'g', r: 'Resultados (conta da Meta)', t: 'Resultados = evento de otimização (actions) · Meta API; Google: conversions', f: 'int', v: (l) => l.resultados },
  { k: 'alcance', b: 'g', r: 'Pessoas alcançadas', t: 'Alcance (reach, estimado) · Meta API. Total só do nível da conta', f: 'int', v: (l) => l.alcance },
  { k: 'frequencia', b: 'g', r: 'Vezes por pessoa', t: 'Frequência (estimada) · Meta API', f: 'dec', custo: 1, v: (l) => l.frequencia },
  { k: 'impressoes', b: 'g', r: 'Exibições', t: 'Impressões · Meta/Google API', f: 'int', v: (l) => l.impressoes },
  { k: 'custo_resultado', b: 'g', r: 'Custo por resultado (Meta)', t: 'cost_per_action_type do evento de otimização · Meta API', f: 'rs', custo: 1, v: (l) => l.custo_resultado },
  { k: 'gasto', b: 'g', r: 'Gasto', t: 'Valor gasto (spend; Google cost_micros ÷ 1.000.000) · API', f: 'rs', neutro: 1, v: (l) => l.gasto },
  { k: 'cpm', b: 'g', r: 'Custo por mil exibições', t: 'CPM · API', f: 'rs', custo: 1, v: (l) => l.cpm },
  { k: 'cliques', b: 'g', r: 'Cliques no link', t: 'inline_link_clicks · Meta API; Google clicks', f: 'int', v: (l) => l.cliques },
  { k: 'ctr', b: 'g', r: '% que clicou', t: 'CTR (link) = inline_link_click_ctr · API', f: 'pct', v: (l) => l.ctr },
  { k: 'cpc', b: 'g', r: 'Custo por clique', t: 'CPC (link) = cost_per_inline_link_click · API', f: 'rs', custo: 1, v: (l) => l.cpc },
  { k: 'valor_conv', b: 'g', r: 'Valor (conta da Meta)', t: 'Valor de conversão (action_values do Purchase) · API', f: 'rs', v: (l) => l.valor_conv },
  { k: 'roas', b: 'g', r: 'Retorno (conta da Meta)', t: 'ROAS (purchase_roas) · API', f: 'x', v: (l) => l.roas },
  { k: 'visitas', b: 'n', r: 'Visitas ao site', t: 'Visitas (Rastro) com UTM · nosso banco. Conjunto e anúncio só depois da migração 2026-12-31-espelho.sql', f: 'int', v: (l) => l.visitas },
  { k: 'leads', b: 'n', r: 'Pedidos recebidos', t: 'Leads reais: pedidos do /solicitar no período · nosso banco', f: 'int', v: (l) => l.leads },
  { k: 'qualificados', b: 'n', r: 'Pedidos bons', t: 'Lead qualificado: marcado como qualificado por você ou pelo assistente · nosso banco', f: 'int', v: (l) => l.qualificados },
  { k: 'clientes', b: 'n', r: 'Viraram cliente', t: 'Cliente: situação "Fechou" · nosso banco', f: 'int', v: (l) => l.clientes },
  { k: 'valor', b: 'n', r: 'Mensalidade fechada (R$/mês)', t: 'Valor fechado = soma do valor final dos que fecharam · nosso banco', f: 'rs', v: (l) => l.valor },
  { k: 'custo_pedido', b: 'n', r: 'Custo por pedido', t: 'Custo por lead real = Gasto ÷ Pedidos recebidos', f: 'rs', custo: 1, v: (l) => l.custo_pedido },
  { k: 'custo_bom', b: 'n', r: 'Custo por pedido bom', t: 'Custo por qualificado = Gasto ÷ Pedidos bons', f: 'rs', custo: 1, v: (l) => l.custo_bom },
  { k: 'custo_cliente', b: 'n', r: 'Custo por cliente', t: 'Gasto ÷ Viraram cliente', f: 'rs', custo: 1, v: (l) => l.custo_cliente },
  { k: 'roas_real', b: 'n', r: 'Retorno real (x)', t: 'ROAS real = Mensalidade fechada × MESES ÷ Gasto', f: 'x', v: (l) => l.roas_real },
  { k: 'divergencia', b: 'n', r: 'Diferença Meta x nosso', t: 'Divergência = (Resultados de Lead da Meta − Pedidos recebidos) ÷ Pedidos recebidos. Acima de 20%: defeito de tag ou UTM', f: 'pct', neutro: 1, v: (l) => l.divergencia },
];
const ES_NIVEL = { campanha: 'Campanhas', conjunto: 'Públicos', anuncio: 'Anúncios' };
const ES_PROX = { campanha: 'conjunto', conjunto: 'anuncio' };
const ES_PLAT = { meta: 'Meta', google: 'Google', organico: 'Orgânico' };

const ES = { gerAberto: null, nivel: 'campanha', preset: '7', perso: {}, comparar: false, plataforma: 'todas', modelo: 'ultimo', busca: '', migalha: [], sel: new Set(), dados: null };

// Variação % (Comparar): verde melhorou, vermelho piorou; para custo, subir = vermelho
function esVar(c, a, b) {
  if (esVazio(a) || esVazio(b) || !b || c.f === 'txt' || c.f === 'pilula' || c.f === 'link') return '';
  const p = ((a - b) / Math.abs(b)) * 100;
  if (!Number.isFinite(p)) return '';
  const cls = c.neutro || !p ? '' : (p > 0) !== !!c.custo ? 'es-melhor' : 'es-pior';
  return `<span class="es-var ${cls}">${p > 0 ? '+' : ''}${p.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</span>`;
}
function esCelula(c, l, meses) {
  const v = c.v(l);
  let html;
  if (esVazio(v)) html = '<span class="es-traco">-</span>';
  else if (c.f === 'pilula') html = `<span class="pilula ${/^Ativa/.test(v) ? 'ativa' : /Aprendizado|análise/.test(v) ? 'configurando' : /Reprovada|problema/.test(v) ? 'suspensa' : ''}">${esc(v)}</span>`;
  else if (c.f === 'link') html = /^https:\/\//.test(v) ? `<a href="${esc(v)}" target="_blank" rel="noopener noreferrer">ver</a>` : '<span class="es-traco">-</span>';
  else html = ES_F[c.f](v);
  const fora = c.k === 'divergencia' && !esVazio(v) && Math.abs(v) > 20 ? ' es-fora' : '';
  const curva = c.k === 'tempo' && l.video ? ` title="Viu 25%: ${esFmt(l.video.p25, 'int')} · 50%: ${esFmt(l.video.p50, 'int')} · 75%: ${esFmt(l.video.p75, 'int')} · tudo: ${esFmt(l.video.p100, 'int')}"` : '';
  const varia = ES.comparar && l.anterior !== undefined ? esVar(c, v, l.anterior ? c.v(l.anterior) : null) : '';
  return `<td class="${c.f === 'txt' || c.f === 'pilula' || c.f === 'link' ? '' : 'es-n'}${c.b === 'n' && c.k === 'visitas' ? ' es-borda' : ''}${c.k === 'veiculacao' || c.k === '_ger' ? ' es-borda' : ''}${fora}${varia ? ' es-cmp' : ''}"${curva}>${html}${varia}</td>`;
}

function esNome(l) {
  if (l.plat === 'organico') return !l.meio && !l.k ? 'Direto (sem UTM)' : `${l.meio || 'sem meio'} · ${l.nome || l.k || '(sem nome)'}`;
  return l.nome || l.k || '(sem UTM)';
}
const esColunas = (nivel) => ES_COLS.filter((c) => c.b !== 'c' || nivel === 'anuncio');

// Sem leitura da API o bloco Gerenciador nasce recolhido numa coluna (14 traços empurrariam "Nosso funil" para fora da tela)
const ES_GER = { k: '_ger', b: 'g', r: 'Gerenciador', t: 'Miniatura e vídeo do Criativo; Situação, Orçamento, Resultados, Alcance, Frequência, Exibições, Custo por resultado, Gasto, CPM, Cliques, % que clicou, CPC, Valor e Retorno da Meta/Google: traço até a leitura ligar (ads_read)', f: 'txt', v: () => null };
function esTabelaHtml(r) {
  const aberto = ES.gerAberto ?? !!(r.api.meta || r.api.google);
  // Recolhido: Criativo fica só com o Gancho (vem do nome); o resto do Criativo é da API
  const cols = esColunas(r.nivel).flatMap((c) => (aberto || c.b === 'n' || c.k === 'gancho' ? [c] : c.k === 'veiculacao' ? [ES_GER] : []));
  const busca = ES.busca.toLowerCase();
  const ls = r.linhas.filter((l) => !busca || esNome(l).toLowerCase().includes(busca));
  const meses = r.meses_roas;
  const tit = (c) => esc(c.t.replace('MESES', meses));
  const grupo = (b) => cols.filter((c) => c.b === b).length;
  const desce = ES_PROX[r.nivel];
  const linha = (l) => `<tr data-chave="${esc(l.chave)}"><td class="es-fixa"><div class="es-nm"><input type="checkbox" data-es-sel="${esc(l.chave)}" ${ES.sel.has(l.chave) ? 'checked' : ''} aria-label="Selecionar ${esc(esNome(l))}">${
    desce ? `<button class="es-desce" data-es-desce="${esc(l.chave)}" title="${esc(esNome(l))}: ver ${ES_NIVEL[desce].toLowerCase()}">${esc(esNome(l))}</button>` : `<b title="${esc(esNome(l))}">${esc(esNome(l))}</b>`}<span class="es-plat">${ES_PLAT[l.plat]}</span>${
    l.pouco_dado ? '<span class="pilula" title="Menos de 5 pedidos no período: fora de comparação e do O que fazer">pouco dado</span>' : ''}</div></td>${cols.map((c) => esCelula(c, l, meses)).join('')}</tr>`;
  const tot = r.totais;
  const totAnt = r.totais_anterior;
  const rodape = `<tr><td class="es-fixa">Total (${ls.length === r.linhas.length ? r.linhas.length : `${ls.length} de ${r.linhas.length}`} linhas)</td>${cols.map((c) => {
    if (c.b === 'c' || c.k === 'veiculacao' || c.k === 'orcamento') return `<td${c.k === 'veiculacao' ? ' class="es-borda"' : ''}></td>`;
    return esCelula(c, { ...tot, video: null, anterior: ES.comparar ? totAnt : undefined }, meses);
  }).join('')}</tr>`;
  return `<div class="es-rolar" tabindex="0" role="region" aria-label="Tabela de ${ES_NIVEL[r.nivel]}"><table class="es-tab"><thead>
    <tr class="es-grupo"><th class="es-fixa"></th>${grupo('c') ? `<th colspan="${grupo('c')}">Criativo</th>` : ''}<th colspan="${grupo('g')}" class="es-borda">Gerenciador${r.api.meta || r.api.google ? '' : ' (liga com a ponte)'} <button class="es-ger" data-es-ger>${aberto ? 'recolher' : 'mostrar colunas da Meta'}</button></th><th colspan="${grupo('n')}" class="es-borda">Nosso funil</th></tr>
    <tr class="es-cols"><th class="es-fixa" title="Nome da ${r.nivel} no link (utm_campaign, utm_term, utm_content) ou na API">Nome</th>${cols.map((c) => `<th class="${c.f === 'txt' || c.f === 'pilula' || c.f === 'link' ? '' : 'es-n'}${c.k === 'veiculacao' || c.k === '_ger' || c.k === 'visitas' ? ' es-borda' : ''}" title="${tit(c)}">${c.r}</th>`).join('')}</tr>
    </thead><tbody>${ls.map(linha).join('') || `<tr><td class="es-fixa suave" colspan="${cols.length + 1}">Nenhum pedido nem visita com UTM neste período.</td></tr>`}</tbody><tfoot>${rodape}</tfoot></table></div>
    <p class="es-rodape">Cadastros Gymates no período: <b>${esFmt(r.gymates, 'int')}</b> (orgânico, fora da ponte; só contagem).${r.api.erro ? ` Leitura da API falhou: ${esc(r.api.erro)}.` : ''}</p>`;
}

function esFiltrosHtml() {
  const op = (v, t, a) => `<option value="${v}"${a === v ? ' selected' : ''}>${t}</option>`;
  const P = [['hoje', 'Hoje'], ['ontem', 'Ontem'], ['7', 'Últimos 7 dias'], ['14', 'Últimos 14 dias'], ['30', 'Últimos 30 dias'], ['mes', 'Este mês'], ['mes_passado', 'Mês passado'], ['perso', 'Personalizado']];
  return `<div class="es-filtros">
    <select id="es-periodo" aria-label="Período">${P.map(([v, t]) => op(v, t, ES.preset)).join('')}</select>
    <span id="es-perso" ${ES.preset === 'perso' ? '' : 'hidden'}><input type="date" id="es-desde" aria-label="De" value="${esc(ES.perso.desde || '')}"> <input type="date" id="es-ate" aria-label="Até" value="${esc(ES.perso.ate || '')}"></span>
    <label class="es-chave"><input type="checkbox" id="es-comparar" ${ES.comparar ? 'checked' : ''}> Comparar</label>
    <select id="es-plataforma" aria-label="Plataforma">${op('todas', 'Todas as plataformas', ES.plataforma)}${op('meta', 'Meta', ES.plataforma)}${op('google', 'Google', ES.plataforma)}${op('organico', 'Orgânico/Direto', ES.plataforma)}</select>
    <select id="es-modelo" aria-label="Atribuição" title="Atribuição: qual toque leva o pedido">${op('ultimo', 'Último toque', ES.modelo)}${op('primeiro', 'Primeiro toque', ES.modelo)}</select>
    <input type="search" id="es-busca" placeholder="Buscar por nome" aria-label="Buscar por nome" value="${esc(ES.busca)}">
    <button class="btn neutro peq" id="es-ver-sel" ${ES.sel.size && ES_PROX[ES.nivel] ? '' : 'disabled'}>Ver selecionados</button>
    <button class="btn neutro peq" id="es-detalhe" disabled title="Detalhamento (por tempo, por veiculação) liga com a leitura da API (ads_read)">Detalhamento</button>
  </div>`;
}

function esMigalhaHtml() {
  if (!ES.migalha.length) return '';
  return `<p class="es-migalha"><button data-es-volta="0">Campanhas</button>${ES.migalha.map((m, i) => ` &gt; ${i < ES.migalha.length - 1 ? `<button data-es-volta="${i + 1}">${esc(m.nome)}</button>` : esc(m.nome)}`).join('')}</p>`;
}

// Filtros da rota a partir da migalha ou da seleção
function esQuery() {
  const per = esPeriodo(ES.preset, esHoje(), ES.perso);
  const q = new URLSearchParams({ nivel: ES.nivel, desde: per.desde, ate: per.ate, plataforma: ES.plataforma, modelo: ES.modelo });
  if (ES.comparar) q.set('comparar', '1');
  for (const m of ES.migalha) for (const k of m.chaves) q.append(m.nivel === 'campanha' ? 'campanha' : 'conjunto', k);
  const ult = ES.migalha[ES.migalha.length - 1];
  if (ult?.meio !== null && ult?.meio !== undefined) q.set('meio', ult.meio);
  return q;
}

async function esCarregar(C) {
  const corpo = $('#es-corpo', C);
  corpo.innerHTML = '<p class="suave">Carregando...</p>';
  try {
    const r = await api('GET', `/api/espelho/tabela?${esQuery()}`);
    ES.dados = r;
    const org = ES.plataforma === 'organico' && ES.nivel === 'campanha' && !ES.migalha.length;
    corpo.innerHTML = `${esMigalhaHtml()}${org ? '<div id="es-reels"><p class="suave">Carregando Reels...</p></div>' : ''}${esTabelaHtml(r)}`;
    esLigarTabela(C);
    if (org) esReels($('#es-reels', C), esQuery()); // public/espelho-abas.js
  } catch (e) { corpo.innerHTML = `<div class="aviso-caixa erro">${esc(e.message)}</div>`; }
}

function esDescer(C, chaves) {
  const ls = ES.dados.linhas.filter((l) => chaves.includes(l.chave));
  if (!ls.length || !ES_PROX[ES.nivel]) return;
  const plats = [...new Set(ls.map((l) => l.plat))], meios = [...new Set(ls.map((l) => l.meio))];
  ES.migalha.push({ nivel: ES.nivel, nome: ls.length === 1 ? esNome(ls[0]) : `${ls.length} selecionados`, chaves: ls.map((l) => l.k), meio: meios.length === 1 ? meios[0] : null });
  if (plats.length === 1) ES.plataforma = plats[0];
  ES.nivel = ES_PROX[ES.nivel];
  ES.sel.clear();
  esTela(C);
}

function esLigarTabela(C) {
  $$('[data-es-desce]', C).forEach((b) => { b.onclick = () => esDescer(C, [b.dataset.esDesce]); });
  $$('[data-es-ger]', C).forEach((b) => { b.onclick = () => { ES.gerAberto = !(ES.gerAberto ?? !!(ES.dados.api.meta || ES.dados.api.google)); const cx = $('#es-corpo', C); const reels = cx.querySelector('#es-reels'); cx.innerHTML = `${esMigalhaHtml()}${esTabelaHtml(ES.dados)}`; if (reels) cx.prepend(reels); esLigarTabela(C); }; });
  $$('[data-es-sel]', C).forEach((b) => { b.onchange = () => { b.checked ? ES.sel.add(b.dataset.esSel) : ES.sel.delete(b.dataset.esSel); $('#es-ver-sel', C).disabled = !ES.sel.size || !ES_PROX[ES.nivel]; }; });
  $$('[data-es-volta]', C).forEach((b) => { b.onclick = () => {
    const i = Number(b.dataset.esVolta);
    ES.nivel = i === 0 ? 'campanha' : ES_PROX[ES.migalha[i - 1].nivel];
    ES.migalha = ES.migalha.slice(0, i);
    if (!i) ES.plataforma = 'todas';
    esTela(C);
  }; });
}

// Desenha filtros + tabela do nível atual dentro de C (aba Campanhas/Públicos/Anúncios)
function esTela(C) {
  $$('[data-rt-aba]').forEach((x) => { const on = x.dataset.rtAba === ES.nivel; x.classList.toggle('neutro', !on); x.setAttribute('aria-selected', String(on)); });
  C.innerHTML = `${esFiltrosHtml()}<p class="es-aviso">Meta conta pela janela de atribuição dela (padrão 7 dias clique, 1 dia visualização); nosso funil conta por último ou primeiro toque. Diferença pequena é normal; acima de 20% tem defeito de tag ou de UTM.</p><div id="es-corpo"></div>`;
  const recarregar = () => esCarregar(C);
  $('#es-periodo', C).onchange = (e) => { ES.preset = e.target.value; $('#es-perso', C).hidden = ES.preset !== 'perso'; if (ES.preset !== 'perso' || (ES.perso.desde && ES.perso.ate)) recarregar(); };
  const perso = () => { ES.perso = { desde: $('#es-desde', C).value, ate: $('#es-ate', C).value }; if (ES.perso.desde && ES.perso.ate) recarregar(); };
  $('#es-desde', C).onchange = perso; $('#es-ate', C).onchange = perso;
  $('#es-comparar', C).onchange = (e) => { ES.comparar = e.target.checked; recarregar(); };
  $('#es-plataforma', C).onchange = (e) => { ES.plataforma = e.target.value; ES.migalha = []; recarregar(); };
  $('#es-modelo', C).onchange = (e) => { ES.modelo = e.target.value; recarregar(); };
  $('#es-busca', C).oninput = (e) => { ES.busca = e.target.value; if (ES.dados) { const cx = $('#es-corpo', C); const reels = cx.querySelector('#es-reels'); cx.innerHTML = `${esMigalhaHtml()}${esTabelaHtml(ES.dados)}`; if (reels) cx.prepend(reels); esLigarTabela(C); } };
  $('#es-ver-sel', C).onclick = () => esDescer(C, [...ES.sel]);
  return recarregar();
}

if (typeof module !== 'undefined') module.exports = { esPeriodo, esGancho, esFmt, esNome, ES_COLS, esTabelaHtml, ES }; // testes (node)
