// Telas do Rastro (analytics próprio): admin vê site, painel e Gymates; dono vê o Gymates da academia dele.
// Usa esc, api, $ do app.js. Só números agregados: sem IP, sem nome, sem e-mail.
'use strict';
const RASTRO_AREAS = [['site', 'Site'], ['painel', 'Painel do dono'], ['xp', 'Gymates (todas)']];
const rastroTempo = (s) => (s == null ? '-' : s < 60 ? `${s} s` : `${Math.round(s / 60)} min`);
const rastroPct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '-');

function rastroTabela(cab, linhas, vazio) {
  if (!linhas.length) return `<p class="suave">${vazio}</p>`;
  return `<div style="overflow-x:auto"><table><thead><tr>${cab.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${
    linhas.map((l) => `<tr>${l.map((v) => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function rastroDesenhar(r, comFunil) {
  const visitas = r.por_dia.reduce((s, d) => s + d.visitas, 0);
  const pessoas = r.por_dia.reduce((s, d) => s + d.visitantes, 0);
  const max = Math.max(1, ...r.por_dia.map((d) => d.visitas));
  const barras = r.por_dia.length ? r.por_dia.map((d) => `<div style="display:flex;align-items:center;gap:.6rem;font-size:.85rem">
      <span class="suave" style="width:5.5em;flex:none">${esc(d.dia.slice(8))}/${esc(d.dia.slice(5, 7))}</span>
      <span style="height:.9rem;border-radius:4px;background:var(--verde);width:${Math.max(2, Math.round((d.visitas / max) * 100))}%" aria-hidden="true"></span>
      <span style="flex:none">${d.visitas} visitas · ${d.visitantes} pessoas</span></div>`).join('') : '<p class="suave">Ainda sem visitas neste período.</p>';
  const f = r.funil;
  return `${r.sem_tabela ? '<div class="aviso-caixa">A tabela de eventos ainda não foi criada no banco (migração db/migracoes/2026-12-30-eventos.sql). Nada está sendo medido.</div>' : ''}
    <div class="numeros">
      <div class="numero"><b>${visitas}</b><span>páginas vistas em ${r.dias} dias</span></div>
      <div class="numero"><b>${pessoas}</b><span>pessoas por dia, somadas</span></div>
      <div class="numero"><b>${r.cliques.reduce((s, c) => s + c.n, 0)}</b><span>cliques nos mais usados</span></div>
    </div>
    <div class="folha" style="max-width:none"><h3 style="margin-top:0">Visitas por dia</h3><div style="display:grid;gap:.35rem">${barras}</div></div>
    ${comFunil ? `<div class="folha" style="max-width:none"><h3 style="margin-top:0">Funil do site</h3>${rastroTabela(['Etapa', 'Pessoas', 'Do passo anterior'], [
      ['Viu a página inicial', f.site, '-'], ['Abriu /solicitar', f.solicitar, rastroPct(f.solicitar, f.site)], ['Enviou o pedido', f.envio, rastroPct(f.envio, f.solicitar)]], '')}</div>` : ''}
    <div class="folha" style="max-width:none"><h3 style="margin-top:0">Páginas mais vistas</h3>${rastroTabela(['Página', 'Visitas', 'Pessoas', 'Rolou em média', 'Tempo médio'],
      r.paginas.map((p) => [esc(p.caminho), p.visitas, p.visitantes, p.rolagem == null ? '-' : `${p.rolagem}%`, rastroTempo(p.tempo)]), 'Sem dados.')}</div>
    <div class="folha" style="max-width:none"><h3 style="margin-top:0">Botões e links mais clicados</h3>${rastroTabela(['Onde', 'Botão', 'Cliques'],
      r.cliques.map((c) => [esc(c.caminho), esc(c.texto ? `${c.texto} (${c.alvo || ''})` : c.alvo || '-'), c.n]), 'Sem cliques.')}</div>
    <div class="folha" style="max-width:none"><h3 style="margin-top:0">Onde as pessoas param</h3><p class="suave peq-txt" style="margin-top:0">Última página vista de cada pessoa no dia.</p>${rastroTabela(['Página', 'Pararam aqui'],
      r.saidas.map((s) => [esc(s.caminho), s.n]), 'Sem dados.')}</div>
    <div class="folha" style="max-width:none"><h3 style="margin-top:0">De onde vieram</h3>${rastroTabela(['Origem', 'Pessoas'],
      r.origens.map((o) => [esc(o.origem), o.visitantes]), 'Sem dados.')}</div>
    <p class="suave peq-txt">Sem cookie e sem guardar IP, nome, e-mail, telefone ou o que é digitado. Quem pede para não ser rastreado (Do Not Track) não entra na conta. Dados com mais de 13 meses são apagados.</p>`;
}

const rastroFiltro = (sel, opcoes) => `<select id="${sel}" style="width:auto" aria-label="${sel === 'rs-area' ? 'Área' : 'Período'}">${opcoes.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>`;
const RASTRO_DIAS = [['30', 'Últimos 30 dias'], ['7', 'Últimos 7 dias'], ['90', 'Últimos 90 dias']];

// Admin MeuZapi: site, painel e Gymates
async function telaRastro(C) {
  C.innerHTML = `<div class="largo"><div class="botoes" style="margin-bottom:1rem">${rastroFiltro('rs-area', RASTRO_AREAS)}${rastroFiltro('rs-dias', RASTRO_DIAS)}</div><div id="rs-corpo"><p class="suave">Carregando...</p></div></div>`;
  const carregar = async () => {
    const area = $('#rs-area', C).value, dias = $('#rs-dias', C).value;
    try { $('#rs-corpo', C).innerHTML = rastroDesenhar(await api('GET', `/api/rastro/resumo?area=${area}&dias=${dias}`), area === 'site'); }
    catch (e) { $('#rs-corpo', C).innerHTML = `<div class="aviso-caixa erro">${esc(e.message)}</div>`; }
  };
  $('#rs-area', C).onchange = carregar; $('#rs-dias', C).onchange = carregar;
  await carregar();
}

// Dono da academia: uso do Gymates só dos alunos dele
async function telaRastroAcademia(a, C) {
  C.innerHTML = `<div class="largo"><div class="botoes" style="margin-bottom:1rem">${rastroFiltro('rs-dias', RASTRO_DIAS)}</div><div id="rs-corpo"><p class="suave">Carregando...</p></div></div>`;
  const carregar = async () => {
    try { $('#rs-corpo', C).innerHTML = rastroDesenhar(await api('GET', `/api/academias/${a.id}/rastro?dias=${$('#rs-dias', C).value}`), false); }
    catch (e) { $('#rs-corpo', C).innerHTML = `<div class="aviso-caixa erro">${esc(e.message)}</div>`; }
  };
  $('#rs-dias', C).onchange = carregar;
  await carregar();
}
