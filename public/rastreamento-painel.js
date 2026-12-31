// Tela "Rastreamento" (só admin geral): ponte para Meta Ads e Google Ads, simulação, qualidade do sinal, origem dos leads.
// Usa esc, api, $, toast do app.js. API em src/sinais.js.
'use strict';
const RT_COR = (st) => (/^ligada/.test(st) || st === 'pronta' ? 'ativa' : st === 'incompleta' ? 'configurando' : '');
const rtPct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '-');
const rtTabela = (cab, linhas, vazio) => (linhas.length ? `<div style="overflow-x:auto" tabindex="0"><table><thead><tr>${cab.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${
  linhas.map((l) => `<tr>${l.map((v) => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<p class="suave">${vazio}</p>`);
const RT_STATUS = { simulado: 'simulado (não saiu)', sem_consentimento: 'não sairia: sem aceite', pendente: 'na fila', enviado: 'enviado', erro: 'erro', descartado: 'descartado' };

function rtDesenhar(r) {
  const s = r.status, q = r.qualidade;
  const cartao = (nome, st, dica) => `<div class="numero"><b><span class="pilula ${RT_COR(st)}">${esc(st)}</span></b><span>${nome}${dica ? `<br><small class="suave">${dica}</small>` : ''}</span></div>`;
  const ev = r.eventos.map((e) => [esc(new Date(e.criado_em).toLocaleString('pt-BR')), esc(e.destino), esc(e.evento), esc(RT_STATUS[e.status] || e.status),
    esc(e.resposta || ''), `<details><summary>ver payload</summary><pre style="white-space:pre-wrap;max-width:560px;font-size:.75rem">${esc(JSON.stringify(e.payload, null, 1))}</pre></details>`]);
  const at = r.atribuicao.map((a) => [esc(a.produto), esc(a.origem), esc(a.meio || '-'), esc(a.campanha || '-'), esc(a.publico || '-'), esc(a.anuncio || '-'), a.leads, a.qualificados, a.clientes,
    rtPct(a.clientes, a.leads), a.receita_mensal ? reais(a.receita_mensal) : '-']);
  const lista = (k, t) => `<tr><td>${t}</td><td><a href="/api/ponte/publico.csv?lista=${k}&destino=meta">Meta CSV</a></td><td><a href="/api/ponte/publico.csv?lista=${k}&destino=google">Google CSV</a></td>
    <td><button class="btn neutro peq" data-publico="${k}">Enviar para a Meta</button></td></tr>`;
  return `${r.sem_tabela ? '<div class="aviso-caixa">Migração db/migracoes/2026-12-31-rastreamento.sql ainda não aplicada: origem e fila não são gravadas.</div>' : ''}
    <div class="numeros">
      ${cartao('Meta Conversions API (servidor)', s.meta, 'META_PIXEL_ID + META_CAPI_TOKEN')}
      ${cartao('Google Ads API (offline)', s.google_api, 'GOOGLE_ADS_*')}
      ${cartao('Google CSV (upload manual)', s.google_csv)}
      ${cartao('Tag no navegador', s.pixel_navegador || s.google_tag === 'ligada' ? 'ligada' : 'aguardando ID', 'só com aceite no aviso')}
    </div>
    <div class="folha" style="max-width:none"><h3 style="margin-top:0">Para tirar a faixa</h3>
      ${rtTabela(['Item', 'Pronto?', 'Onde colocar (variável na Vercel)'], s.checklist.map((c) => [esc(c.item), c.ok ? 'sim' : 'não', `<code>${esc(c.onde)}</code>`]), '')}
      <p class="suave peq-txt">Aviso de cookies: ${s.aviso_cookies ? 'aparece para os visitantes' : 'escondido (nenhum ID configurado)'}. Envio: cookie de anúncios aceito → só fbc/fbp/id; caixa opcional do pedido → e-mail, WhatsApp, nome e cidade em hash; nenhum → nada (payload vazio).
      Para testar a simulação agora: abra <a href="/solicitar?mz_teste=1&utm_source=teste&utm_campaign=simulacao&fbclid=TesteFbclid1234567890" target="_blank">/solicitar em modo teste</a>, aceite o aviso e envie.</p></div>
    <div class="folha" style="max-width:none"><h3 style="margin-top:0">Qualidade do sinal (correspondência)</h3>
      ${q ? rtTabela(['Dado', 'Leads com o dado', '%'], [['E-mail', q.email], ['Telefone', q.telefone], ['Nome', q.nome], ['Cidade', q.cidade], ['Clique da Meta (fbc)', q.fbc], ['Cookie da Meta (fbp)', q.fbp],
        ['Clique do Google (gclid/gbraid/wbraid)', q.gclid], ['Aceitou anúncios', q.consentiu]].map(([n, v]) => [n, v, rtPct(v, q.total)]), '') : ''}
      <p class="suave peq-txt">${q ? `${q.total} leads em ${r.dias} dias. ` : ''}Quanto mais dados por lead, mais a Meta e o Google acham a pessoa certa (Event Match Quality). IP e navegador entram só no envio e nunca são gravados.</p></div>
    <div class="folha" style="max-width:none"><h3 style="margin-top:0">Origem dos leads</h3>${rtTabela(['Produto', 'Origem', 'Meio', 'Campanha', 'Público (utm_term)', 'Anúncio (utm_content)', 'Leads', 'Qualificados', 'Clientes', 'Lead → cliente', 'Receita/mês'], at, 'Nenhum lead com origem ainda.')}</div>
    <div class="folha" style="max-width:none"><h3 style="margin-top:0">Últimos eventos (o que sairia)</h3>${rtTabela(['Quando', 'Destino', 'Evento', 'Situação', 'Resposta', 'Payload'], ev, 'Nenhum evento ainda.')}</div>
    <div class="folha" style="max-width:none"><h3 style="margin-top:0">Exportar</h3>
      <p><a class="btn neutro peq" href="/api/ponte/google.csv">Conversões offline para o Google Ads (CSV)</a></p>
      <div style="overflow-x:auto"><table><thead><tr><th>Lista para público</th><th></th><th></th><th></th></tr></thead><tbody>
      ${lista('clientes', 'Clientes (base do público semelhante)')}${lista('qualificados', 'Leads qualificados')}${lista('leads', 'Todos os leads')}${lista('exclusao', 'Exclusão: quem já é cliente')}</tbody></table></div>
      <p class="suave peq-txt">Tudo em SHA-256, no formato de cada plataforma. Só entra quem aceitou anúncios (enquanto a regra de aceite estiver ligada).</p></div>`;
}

// Abas iguais ao Gerenciador (painel espelho, docs/equipe/estudos/painel-espelho.md). "Ponte e listas" = painel antigo.
const RT_ABAS = [['campanha', 'Campanhas'], ['conjunto', 'Públicos'], ['anuncio', 'Anúncios'], ['eventos', 'Sinais enviados'], ['diag', 'O que fazer'], ['ponte', 'Ponte e listas'], ['ajuda', 'Como funciona']];
async function telaRastreamento(C) {
  C.innerHTML = `<div class="largo" style="max-width:none"><div class="es-abas" role="tablist">${RT_ABAS.map(([k, t], i) => `<button class="btn peq${i ? ' neutro' : ''}" data-rt-aba="${k}" role="tab" aria-selected="${!i}">${t}</button>`).join('')}</div>
    <div id="rt-aba"></div></div>`;
  const abrir = async (k) => {
    $$('[data-rt-aba]', C).forEach((x) => { x.classList.toggle('neutro', x.dataset.rtAba !== k); x.setAttribute('aria-selected', String(x.dataset.rtAba === k)); });
    const A = $('#rt-aba', C);
    if (ES_NIVEL[k]) { ES.nivel = k; ES.migalha = []; ES.sel.clear(); return esTela(A); } // public/espelho.js
    if (k === 'eventos') return esEventos(A); // public/espelho-abas.js
    if (k === 'diag') return esDiagnostico(A);
    if (k === 'ajuda') { A.innerHTML = rtAjuda(); rtLigarAjuda(A); return null; } // public/rastreamento-ajuda.js
    return rtPonte(A);
  };
  $$('[data-rt-aba]', C).forEach((b) => { b.onclick = () => abrir(b.dataset.rtAba); });
  await abrir('campanha');
}

// Aba "Ponte e listas": status da ponte, checklist, qualidade do sinal, origem, últimos eventos, exportar
async function rtPonte(A) {
  A.innerHTML = `<div class="botoes" style="margin-bottom:1rem">
    <select id="rt-modelo" style="width:auto" aria-label="Modelo de atribuição"><option value="ultimo">Último toque</option><option value="primeiro">Primeiro toque</option></select>
    <select id="rt-dias" style="width:auto" aria-label="Período"><option value="30">Últimos 30 dias</option><option value="7">Últimos 7 dias</option><option value="90">Últimos 90 dias</option></select>
    </div><div id="rt-corpo"><p class="suave">Carregando...</p></div>`;
  const C = A;
  const carregar = async () => {
    try {
      $('#rt-corpo', C).innerHTML = rtDesenhar(await api('GET', `/api/ponte/painel?dias=${$('#rt-dias', C).value}&modelo=${$('#rt-modelo', C).value}`));
      $$('[data-publico]', C).forEach((b) => { b.onclick = async () => {
        try { const r = await api('POST', `/api/ponte/publico/${b.dataset.publico}`); toast(r.simulado ? `Simulação: ${r.linhas} pessoas sairiam (aguardando ID)` : `Enviado: ${r.linhas} pessoas`); }
        catch (e) { toast(e.message, 'erro'); }
      }; });
    } catch (e) { $('#rt-corpo', C).innerHTML = `<div class="aviso-caixa erro">${esc(e.message)}</div>`; }
  };
  $('#rt-modelo', C).onchange = carregar; $('#rt-dias', C).onchange = carregar;
  await carregar();
}
