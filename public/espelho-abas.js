// Abas do painel espelho fora da tabela do Gerenciador: Orgânico por Reel (6.3), Sinais enviados (Eventos, seção 3)
// e O que fazer (Diagnóstico, seção 4). Só admin geral. API em src/espelho.js. Usa esc, api, $, $$, toast do app.js e esFmt, esPeriodo de espelho.js.
'use strict';
const ESA_T = (cab, linhas, attrs = []) => `<div class="es-rolar" tabindex="0" role="region" aria-label="Tabela"><table class="es-tab"><thead><tr class="es-cols" style="top:0">${
  cab.map(([r, t, n], i) => `<th class="${i === 0 ? 'es-fixa' : ''}${n ? ' es-n' : ''}" style="top:0"${t ? ` title="${esc(t)}"` : ''}>${r}</th>`).join('')}</tr></thead><tbody>${
  linhas.map((l, j) => `<tr${attrs[j] || ''}>${l.map((v, i) => `<td class="${i === 0 ? 'es-fixa' : ''}${cab[i]?.[2] ? ' es-n' : ''}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const esaPct = (a, b) => (b ? esFmt((a / b) * 100, 'pct') : '-');

// ---------- Orgânico x pago por Reel ----------
async function esReels(el, q) {
  try {
    const r = await api('GET', `/api/espelho/organico?${new URLSearchParams({ desde: q.get('desde'), ate: q.get('ate'), modelo: q.get('modelo') })}`);
    const linhas = [], attrs = [];
    for (const x of r.reels) {
      linhas.push([
        `<a href="${/^https:\/\//.test(x.link || '') ? esc(x.link) : '#'}" target="_blank" rel="noopener noreferrer" title="${esc(x.legenda)}">${esc(x.legenda || x.codigo)}</a>`,
        `<input class="es-reel-nome" data-es-reel="${esc(x.codigo)}" value="${esc(x.nome)}" aria-label="Nome do Reel no link" title="utm_content do link da DM, bio ou story">`,
        x.quando ? esc(new Date(x.quando).toLocaleDateString('pt-BR')) : '-',
        esFmt(x.alcance, 'int'), esFmt(x.views, 'int'),
        x.pulou3s === null ? '-' : `<span class="${x.pulou3s >= 40 ? 'es-fora' : ''}">${esFmt(x.pulou3s, 'pct')}</span>`,
        esFmt(x.tempo_s, 's'),
        x.envios100 === null ? '-' : `<span class="${x.envios100 < 1 ? 'es-fora' : ''}">${esFmt(x.envios100, 'dec')}</span>`,
        esFmt(x.salvos, 'int'), esFmt(x.comentarios, 'int'),
        esFmt(x.leads, 'int'), esFmt(x.qualificados, 'int'), esFmt(x.clientes, 'int'), esFmt(x.valor, 'rs'),
      ]);
      attrs.push('');
      for (const p of x.pago) {
        linhas.push([`<span class="es-plat">pago</span> ${esc(p.nome)}`, '', '', '-', esFmt(p.impressoes, 'int'), '-', esFmt(p.video?.tempo, 's'), '-', '-', '-', '-', '-', '-', `gasto ${esFmt(p.gasto, 'rs')}`]);
        attrs.push(' class="suave"');
      }
    }
    const cab = [['Reel'], ['Nome no link', 'utm_content do link da DM, bio ou story (minúsculo, hífen, até 40)'], ['Publicado'], ['Pessoas alcançadas', 'reach · Graph API', 1], ['Visualizações', 'views · Graph API', 1],
      ['Pulou nos 3 s', 'reels_skip_rate · Graph API. Meta: abaixo de 40%', 1], ['Tempo médio', 'ig_reels_avg_watch_time (ms → s) · Graph API', 1], ['Envios por 100 pessoas', 'shares ÷ reach × 100 · Graph API. Meta: 1 ou mais', 1],
      ['Salvos', 'saved · Graph API', 1], ['Comentários', 'comments · Graph API', 1], ['Pedidos recebidos', 'nosso banco, casado por utm_content = nome do Reel', 1], ['Pedidos bons', 'nosso banco', 1], ['Viraram cliente', 'nosso banco', 1], ['Mensalidade fechada (R$/mês)', 'nosso banco', 1]];
    const outros = r.outros.length ? `<h4 style="margin:.8rem 0 .3rem">Orgânico sem Reel casado (por meio e conteúdo)</h4>${ESA_T([['Meio · conteúdo'], ['Pedidos recebidos', '', 1], ['Pedidos bons', '', 1], ['Viraram cliente', '', 1], ['Mensalidade fechada', '', 1]],
      r.outros.map((o) => [esc(`${o.meio || 'direto'} · ${o.conteudo || '(sem utm_content)'}`), esFmt(o.leads, 'int'), esFmt(o.qualificados, 'int'), esFmt(o.clientes, 'int'), esFmt(o.valor, 'rs')]))}` : '';
    el.innerHTML = `<h3 style="margin:.2rem 0 .3rem">Reels do @meuzapi</h3>
      <p class="es-aviso">${r.fonte ? `Graph API, ${esc(r.fonte)}${r.lido_em ? ` de ${esc(new Date(r.lido_em).toLocaleString('pt-BR'))}` : ''}.` : esc(r.aviso || '')} Métricas do Reel são da vida toda; pedidos são do período. Vermelho = fora da meta (DIAGNOSTICO-2026-12-11).</p>
      ${r.reels.length ? ESA_T(cab, linhas, attrs) : ''}${outros}<h3 style="margin:1rem 0 .3rem">Por canal</h3>`;
    $$('[data-es-reel]', el).forEach((i) => { i.onchange = async () => {
      try { await api('PUT', '/api/espelho/reel-nome', { codigo: i.dataset.esReel, nome: i.value.trim() }); toast('Nome do Reel salvo'); esReels(el, q); } catch (e) { toast(e.message, 'erro'); }
    }; });
  } catch (e) { el.innerHTML = `<div class="aviso-caixa erro">${esc(e.message)}</div>`; }
}

// ---------- Sinais enviados (Eventos) ----------
const ESA_EVENTOS = ['PageView', 'ViewContent', 'IniciouFormulario', 'Contact', 'Lead', 'LeadQualificado', 'Purchase'];
const ESA_COR = { enviado: 'var(--verde)', simulado: 'var(--suave)', pendente: 'var(--aviso)', erro: 'var(--alerta)', descartado: '#6b4b4b', sem_consentimento: 'var(--linha)' };
const ESA_ST = { enviado: 'Enviado', simulado: 'Simulado', pendente: 'Na fila', erro: 'Erro', descartado: 'Descartado', sem_consentimento: 'Sem aceite' };
async function esEventos(C) {
  C.innerHTML = `<div class="es-filtros"><select id="esa-periodo" aria-label="Período"><option value="7">Últimos 7 dias</option><option value="14">Últimos 14 dias</option><option value="30">Últimos 30 dias</option><option value="hoje">Hoje</option></select>
    <select id="esa-destino" aria-label="Destino"><option value="meta">Meta</option><option value="google">Google</option></select><span id="esa-geral"></span></div><div id="esa-corpo"><p class="suave">Carregando...</p></div><div id="esa-lista"></div>`;
  const carregar = async () => {
    const per = esPeriodo($('#esa-periodo', C).value);
    const destino = $('#esa-destino', C).value;
    try {
      const r = await api('GET', `/api/espelho/eventos?${new URLSearchParams({ ...per, destino })}`);
      $('#esa-geral', C).innerHTML = `<span class="pilula ${r.geral === 'enviando' ? 'ativa' : r.geral === 'com erro' ? 'erro' : ''}" title="Erros nas últimas 24 h: ${r.erros_24h}">${esc(r.geral)}${r.erros_24h ? ` (${r.erros_24h} erros em 24 h)` : ''}</span>`;
      const dias = [...new Set(r.por_dia.map((x) => x.dia))];
      const max = Math.max(1, ...dias.map((d) => r.por_dia.filter((x) => x.dia === d).reduce((a, x) => a + x.n, 0)));
      const barras = dias.map((d) => `<div class="es-dia" title="${esc(d)}: ${r.por_dia.filter((x) => x.dia === d).map((x) => `${ESA_ST[x.status]} ${x.n}`).join(', ')}">${
        r.por_dia.filter((x) => x.dia === d).map((x) => `<i style="height:${(x.n / max) * 100}%;background:${ESA_COR[x.status]}"></i>`).join('')}</div>`).join('');
      const por = new Map(r.por_evento.map((e) => [e.evento, e]));
      const nomes = [...ESA_EVENTOS, ...r.por_evento.map((e) => e.evento).filter((n) => !ESA_EVENTOS.includes(n) && n !== 'CompleteRegistration')];
      const linhas = nomes.map((n) => {
        const e = por.get(n) || { recebidos: 0 };
        const t = e.recebidos;
        return [`<button class="es-desce" data-esa-ev="${esc(n)}" title="Ver os últimos 30">${esc(n)}</button>`, esFmt(t, 'int'), e.ultimo ? esc(new Date(e.ultimo).toLocaleString('pt-BR')) : '-',
          ...['simulado', 'pendente', 'enviado', 'erro', 'descartado', 'sem_consentimento'].map((s) => (t ? esFmt(e[s], 'int') : '-')),
          ...['email', 'telefone', 'fbc', 'gclid', 'external_id'].map((k) => esaPct(e[`com_${k}`], t)), '-', '-'];
      });
      const cab = [['Evento'], ['Recebidos', 'Eventos no período (a fila já deduplica: mesmo destino + evento + event_id conta 1)', 1], ['Último recebido'], ['Simulado', '', 1], ['Na fila', '', 1], ['Enviado', '', 1], ['Erro', '', 1], ['Descartado', '', 1],
        ['Sem aceite', 'Sem cookie de anúncios e sem a caixa do pedido: nada sai', 1], ['% com e-mail', 'Hash presente no payload (match_key_feedback)', 1], ['% com telefone', '', 1], ['% com fbc', '', 1], ['% com gclid', 'gclid, gbraid ou wbraid', 1], ['% com external_id', '', 1],
        ['Qualidade (EMQ) Meta', `composite_score da Dataset Quality API: ${r.emq_dica}`, 1], ['Cobertura', `event_coverage.percentage: ${r.emq_dica}`, 1]];
      $('#esa-corpo', C).innerHTML = `<div class="es-barras" aria-label="Eventos por dia">${barras || '<span class="suave peq-txt">Nenhum evento no período.</span>'}</div>
        <div class="es-legenda">${Object.entries(ESA_ST).map(([k, v]) => `<span><b style="background:${ESA_COR[k]}"></b>${v}</span>`).join('')}</div>
        <p class="es-aviso" style="margin-top:.5rem">Linha = evento. Clique no nome para ver os últimos 30 com o payload. Cadastro do Gymates não entra (fora da ponte).</p>${ESA_T(cab, linhas)}`;
      $$('[data-esa-ev]', C).forEach((b) => { b.onclick = async () => {
        const l = await api('GET', `/api/espelho/eventos?${new URLSearchParams({ evento: b.dataset.esaEv, destino })}`);
        $('#esa-lista', C).innerHTML = `<h3 style="margin:1rem 0 .3rem">Últimos ${l.eventos.length} de ${esc(b.dataset.esaEv)}</h3>${ESA_T([['Quando'], ['Situação'], ['Tentativas', '', 1], ['Resposta'], ['Payload']], l.eventos.map((e) => [
          esc(new Date(e.criado_em).toLocaleString('pt-BR')), esc(ESA_ST[e.status] || e.status), esFmt(e.tentativas, 'int'), esc(e.resposta || ''),
          `<details><summary>ver payload</summary><pre style="white-space:pre-wrap;max-width:560px;font-size:.75rem">${esc(JSON.stringify(e.payload, null, 1))}</pre></details>`]))}`;
      }; });
    } catch (e) { $('#esa-corpo', C).innerHTML = `<div class="aviso-caixa erro">${esc(e.message)}</div>`; }
  };
  $('#esa-periodo', C).onchange = carregar; $('#esa-destino', C).onchange = carregar;
  await carregar();
}

// ---------- O que fazer (Diagnóstico) ----------
const ESA_EST = { disparou: 'configurando', ok: 'ativa', 'pouco dado': '', 'precisa da API': '', 'aguardando número do Davi': 'suspensa' };
async function esDiagnostico(C) {
  C.innerHTML = '<p class="suave">Carregando...</p>';
  try {
    const r = await api('GET', '/api/espelho/diagnostico');
    const ord = ['disparou', 'aguardando número do Davi', 'pouco dado', 'precisa da API', 'ok'];
    const ls = [...r.linhas].sort((a, b) => ord.indexOf(a.estado) - ord.indexOf(b.estado));
    C.innerHTML = `${r.simulado ? '<div class="es-simulado">Simulação: nada foi executado. Regras que usam só o nosso banco rodam de verdade; as que precisam de gasto mostram "precisa da API".</div>' : ''}
      <p class="es-aviso">Últimos 7 dias (${esc(r.periodo.desde)} a ${esc(r.periodo.ate)}). Regras do gestor de tráfego, por conjunto. Nada muda na Meta nem no Google por esta tela.</p>
      <div class="es-numeros"><label>Custo máximo por pedido (R$)<input id="esa-cpl" inputmode="decimal" value="${esc(r.ajustes.trafego_cpl_limite || '')}" placeholder="aguardando"></label>
        <label>Custo alvo por pedido bom (R$)<input id="esa-alvo" inputmode="decimal" value="${esc(r.ajustes.trafego_custo_qualificado_alvo || '')}" placeholder="aguardando"></label>
        <button class="btn peq" id="esa-salvar">Salvar números</button>${r.faltam.length ? `<span class="suave peq-txt">Falta: ${r.faltam.map(esc).join(', ')}</span>` : ''}</div>
      ${ESA_T([['Regra'], ['Situação'], ['Nível'], ['Nome'], ['Número'], ['Fonte'], ['Ação sugerida'], ['Faixa']], ls.map((l) => [esc(l.regra), `<span class="pilula ${ESA_EST[l.estado]}">${esc(l.estado)}</span>`,
        esc(l.nivel), esc(l.nome), esc(l.numero), esc(l.fonte), esc(l.acao || '-'), esc(l.faixa)]))}`;
    $('#esa-salvar', C).onclick = async () => {
      try { await api('PUT', '/api/espelho/ajustes', { trafego_cpl_limite: $('#esa-cpl', C).value.trim(), trafego_custo_qualificado_alvo: $('#esa-alvo', C).value.trim() }); toast('Números salvos'); esDiagnostico(C); }
      catch (e) { toast(e.message, 'erro'); }
    };
  } catch (e) { C.innerHTML = `<div class="aviso-caixa erro">${esc(e.message)}</div>`; }
}
