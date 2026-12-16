// App do aluno (integrado à MeuZapi): alimentação. Diário do dia contra a meta, foto do prato analisada pelo assistente,
// refeição anexada ao post. Usa $, api, esc, toast, folha, eu, view, ICO, reduzir, postar do xp.js (só em eventos).
'use strict';
const TIPOS_REF = { cafe: 'Café da manhã', almoco: 'Almoço', lanche: 'Lanche', jantar: 'Jantar', ceia: 'Ceia' };
const MACROS = [['prot', 'Proteína', '#4ADE80'], ['carb', 'Carboidrato', '#F5B83D'], ['gord', 'Gordura', '#60A5FA']];
const g1 = (n) => Number(n || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const tipoDaHora = () => { const h = new Date().getHours(); return h < 10 ? 'cafe' : h < 15 ? 'almoco' : h < 18 ? 'lanche' : h < 22 ? 'jantar' : 'ceia'; };
const somaDia = (d, n) => { const x = new Date(`${d}T12:00`); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const macrosTxt = (r) => `P ${g1(r.prot)}g · C ${g1(r.carb)}g · G ${g1(r.gord)}g`;

// ---------- Diário ----------
let comidaDia = null;
async function telaComida(alunoId, dia) {
  const d = await api(`/api/xp/refeicoes?${new URLSearchParams({ ...(dia ? { dia } : {}), ...(alunoId ? { aluno: alunoId } : {}) })}`);
  comidaDia = { alunoId, dia: d.dia };
  const meu = !alunoId, t = d.totais, m = d.metas, falta = m.kcal - t.kcal;
  const pct = (v, alvo) => Math.min(100, Math.round((v / (alvo || 1)) * 100));
  const ehHoje = d.dia === d.hoje;
  const rotulo = ehHoje ? 'Hoje' : new Date(`${d.dia}T12:00`).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' });
  const porTipo = Object.keys(TIPOS_REF).map((k) => [k, d.refeicoes.filter((r) => r.tipo === k)]).filter(([, rs]) => rs.length);
  const maxK = Math.max(m.kcal, ...d.semana.map((s) => s.kcal)) || 1;
  view.innerHTML = `<div style="display:flex;align-items:center;justify-content:space-between">
      <button class="icone-btn" data-comida-dia="${somaDia(d.dia, -1)}" aria-label="Dia anterior">${ICO.voltar}</button><b>${esc(rotulo)}</b>
      <button class="icone-btn" data-comida-dia="${somaDia(d.dia, 1)}" aria-label="Próximo dia" style="transform:scaleX(-1)" ${ehHoje ? 'disabled' : ''}>${ICO.voltar}</button></div>
    <section class="treino" style="gap:14px">
      <div style="display:flex;align-items:center;gap:16px">${anel(t.kcal, m.kcal)}
        <div style="flex:1"><div style="font-size:30px;font-weight:800;line-height:1">${Math.round(t.kcal)}<span style="font-size:15px;color:var(--suave);font-weight:600"> / ${m.kcal} kcal</span></div>
        <small style="color:var(--suave)">${falta >= 0 ? `faltam ${falta} kcal` : `${-falta} kcal acima da meta`}${m.padrao ? ' · meta padrão' : ''}</small></div></div>
      ${MACROS.map(([k, nome, cor]) => `<div><div style="display:flex;justify-content:space-between;font-size:14px;margin-bottom:6px"><span>${nome}</span><span><b>${g1(t[k])}</b> / ${m[k]} g</span></div>
        <div class="barra"><i style="width:${pct(t[k], m[k])}%;background:${cor}"></i></div></div>`).join('')}
      ${meu ? `<button class="btn sec peq" data-acao="meta">${m.padrao ? 'Definir minha meta' : 'Ajustar meta'}</button>` : ''}</section>
    ${meu && ehHoje ? `<button class="btn" data-acao="refeicao">${ICO.cam} Registrar refeição</button>` : ''}
    ${porTipo.map(([k, rs]) => `<h3 style="margin:4px 0 0">${TIPOS_REF[k]} <small style="color:var(--suave);font-weight:500">${rs.reduce((s, r) => s + r.kcal, 0)} kcal</small></h3>
      <div class="lista">${rs.map((r) => `<button class="item" data-ver-ref="${r.id}">
        ${r.foto_id ? `<img src="/api/xp/fotos/${r.foto_id}" alt="" style="width:48px;height:48px;border-radius:12px;object-fit:cover">` : `<span class="avatar" style="border-radius:12px;background:var(--sup2);color:var(--suave)">${ICO.prato}</span>`}
        <span class="meio"><b>${esc(r.itens.map((i) => i.nome).slice(0, 3).join(', '))}${r.itens.length > 3 ? '…' : ''}</b><small>${macrosTxt(r)}</small></span><span class="dir pontos">${r.kcal}</span></button>`).join('')}</div>`).join('')
    || `<div class="vazio">${meu ? 'Nada registrado nesse dia.<br>Tire uma foto do prato e o assistente calcula os macros.' : 'Nada registrado nesse dia.'}</div>`}
    <h3 style="margin:4px 0 0">Últimos 7 dias</h3>
    <section class="post" style="padding:14px"><div style="display:flex;align-items:flex-end;gap:8px;height:120px;position:relative">
      <span style="position:absolute;left:0;right:0;bottom:${(m.kcal / maxK) * 100}%;border-top:1px dashed var(--ouro)" title="meta"></span>
      ${d.semana.map((s) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;height:100%;justify-content:flex-end">
        <i style="display:block;width:100%;max-width:28px;border-radius:8px 8px 4px 4px;height:${Math.max(3, (s.kcal / maxK) * 100)}%;background:${s.dia === d.dia ? 'var(--verde)' : 'var(--sup2)'}"></i></div>`).join('')}</div>
      <div style="display:flex;gap:8px;margin-top:6px">${d.semana.map((s) => `<small style="flex:1;text-align:center;color:var(--suave);font-size:11px">${new Date(`${s.dia}T12:00`).toLocaleDateString('pt-BR', { weekday: 'narrow' })}</small>`).join('')}</div>
      <small style="color:var(--suave)"><span style="color:var(--ouro)">- - -</span> meta de ${m.kcal} kcal</small></section>
    <p style="margin:0;color:var(--suave);font-size:12px">Valores estimados. Para um plano alimentar, procure um nutricionista.</p>`;
}

function anel(v, alvo) {
  const r = 34, c = 2 * Math.PI * r, p = Math.min(1, v / (alvo || 1));
  return `<svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="${r}" fill="none" stroke="var(--sup2)" stroke-width="9"/>
    <circle cx="42" cy="42" r="${r}" fill="none" stroke="${v > alvo ? 'var(--ouro)' : 'var(--verde)'}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 42 42)"/>
    <text x="42" y="47" text-anchor="middle" font-size="15" font-weight="800" fill="var(--texto)">${Math.round(p * 100)}%</text></svg>`;
}

// ---------- Registrar refeição (foto ou texto, assistente estima, aluno confere) ----------
function registrarRefeicao() {
  let foto = null, itens = [], tipo = tipoDaHora();
  const f = folha(`<h2>Registrar refeição</h2>
    <div class="abas" style="grid-template-columns:repeat(5,1fr)" id="tipos">${Object.entries(TIPOS_REF).map(([k, n]) => `<button data-tipo="${k}" aria-pressed="${k === tipo}" style="font-size:12px;padding:8px 2px">${n.split(' ')[0]}</button>`).join('')}</div>
    <input type="file" accept="image/*" id="arqr" hidden>
    <button class="escolher-foto" id="escolherr">${ICO.cam}<span>Foto do prato</span></button>
    <img class="previa" id="previar" alt="Prévia do prato" hidden>
    <div class="campo"><label for="descr">Ou descreva (ajuda o assistente)</label><textarea id="descr" rows="2" maxlength="300" placeholder="Ex.: 2 ovos mexidos, 1 pão francês e café com leite"></textarea></div>
    <button class="btn sec total" id="analisar">✨ Calcular com o assistente</button>
    <div id="itens"></div>
    <button class="btn total" id="salvarr" hidden>Salvar refeição</button>`);
  const desenhar = () => {
    const t = { kcal: 0, prot: 0, carb: 0, gord: 0 };
    itens.forEach((x) => { for (const k in t) t[k] += Number(x[k]) || 0; });
    const inp = (i, k, w) => `<input class="entrada" style="border-radius:10px;min-height:38px;padding:6px 8px;width:100%;font-size:14px" inputmode="${k === 'nome' ? 'text' : 'decimal'}" data-i="${i}" data-k="${k}" value="${esc(itens[i][k])}" aria-label="${k}">`;
    $('#itens', f).innerHTML = itens.length ? `<div class="lista" style="padding:8px">${itens.map((x, i) => `<div style="display:grid;grid-template-columns:1fr 32px;gap:6px;padding:6px 0;border-bottom:1px solid var(--borda)">
        ${inp(i, 'nome')}<button class="icone-btn" style="width:32px" data-tira="${i}" aria-label="Remover alimento">✕</button>
        <div style="grid-column:1/-1;display:grid;grid-template-columns:repeat(5,1fr);gap:4px;font-size:11px;color:var(--suave)">
          ${[['porcao_g', 'g'], ['kcal', 'kcal'], ['prot', 'P'], ['carb', 'C'], ['gord', 'G']].map(([k, r]) => `<label>${r}${inp(i, k)}</label>`).join('')}</div></div>`).join('')}
      <button class="btn sec peq" data-add-item="1" style="margin-top:8px">+ Alimento</button></div>
      <p style="margin:0"><b>${Math.round(t.kcal)} kcal</b> · P ${g1(t.prot)}g · C ${g1(t.carb)}g · G ${g1(t.gord)}g</p>` : '';
    $('#salvarr', f).hidden = !itens.length;
    if (itens.length) $('#manual', f)?.remove();
  };
  $('#tipos', f).onclick = (e) => { const b = e.target.closest('[data-tipo]'); if (!b) return; tipo = b.dataset.tipo; $('#tipos', f).querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); };
  $('#escolherr', f).onclick = () => $('#arqr', f).click();
  $('#arqr', f).onchange = async (e) => {
    const a = e.target.files[0];
    if (!a) return;
    try { foto = await reduzir(a); $('#previar', f).src = foto; $('#previar', f).hidden = false; $('#escolherr', f).hidden = true; } catch (err) { toast(err.message); }
  };
  $('#analisar', f).onclick = async (e) => {
    const b = e.target.closest('button');
    b.disabled = true; b.textContent = 'Analisando...';
    try {
      const r = await api('/api/xp/refeicoes/analisar', { method: 'POST', body: { foto, descricao: $('#descr', f).value } });
      itens = r.itens.length ? r.itens : itens;
      if (r.observacao) toast(r.observacao);
      desenhar();
    } catch (err) { toast(err.message); }
    b.disabled = false; b.textContent = '✨ Calcular de novo';
  };
  f.addEventListener('input', (e) => { const i = e.target.dataset.i; if (i != null) itens[i][e.target.dataset.k] = e.target.dataset.k === 'nome' ? e.target.value : e.target.value.replace(',', '.'); });
  f.addEventListener('change', (e) => { if (e.target.dataset.i != null && e.target.dataset.k !== 'nome') desenhar(); });
  f.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tira],[data-add-item]');
    if (!b) return;
    if (b.dataset.tira != null) itens.splice(Number(b.dataset.tira), 1);
    else itens.push({ nome: '', porcao_g: '', kcal: '', prot: '', carb: '', gord: '' });
    desenhar();
  });
  // Sem assistente também dá: começa com uma linha para preencher à mão
  $('#itens', f).insertAdjacentHTML('beforebegin', '<button class="btn sec peq" data-add-item="1" id="manual">Preencher à mão</button>');
  $('#manual', f).addEventListener('click', (e) => e.currentTarget.remove());
  $('#salvarr', f).onclick = async (e) => {
    e.target.disabled = true;
    try {
      const r = await api('/api/xp/refeicoes', { method: 'POST', body: { tipo, foto, descricao: $('#descr', f).value, itens } });
      f.remove();
      if (location.hash.startsWith('#comida')) telaComida(comidaDia?.alunoId, comidaDia?.dia).catch(() => {}); // total do dia já atualizado atrás do aviso
      const g = folha(`<h2>Refeição salva · ${r.kcal} kcal</h2><p style="margin:0;color:var(--suave)">${macrosTxt(r)}</p>
        <button class="btn total" data-g="postar">Postar no feed</button><button class="btn sec total" data-g="diario">Ver meu dia</button>`);
      g.addEventListener('click', (ev) => {
        const x = ev.target.closest('[data-g]')?.dataset.g;
        if (!x) return;
        g.remove();
        if (x === 'postar') postar(null, r.id);
        else if (location.hash === '#comida') telaComida(); else location.hash = '#comida';
      });
    } catch (err) { toast(err.message); e.target.disabled = false; }
  };
}

// ---------- Meta ----------
async function folhaMeta() {
  const d = await api('/api/xp/refeicoes');
  const m = d.metas;
  const f = folha(`<h2>Minha meta</h2>
    <div class="campo"><label for="mpeso">Peso (kg)</label><input id="mpeso" inputmode="decimal" value="${esc(m.peso || '')}" placeholder="Ex.: 72"></div>
    <div class="abas" style="grid-template-columns:repeat(3,1fr)" id="objs">${[['perder', 'Perder gordura'], ['manter', 'Manter'], ['ganhar', 'Ganhar massa']].map(([k, n]) => `<button data-obj="${k}" aria-pressed="${(m.objetivo || 'manter') === k}">${n}</button>`).join('')}</div>
    <button class="btn total" id="calc">Calcular minha meta</button>
    <details><summary style="cursor:pointer;color:var(--suave)">Já tenho os números (do nutricionista ou do personal)</summary>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">${[['kcal', 'Calorias'], ['prot', 'Proteína (g)'], ['carb', 'Carboidrato (g)'], ['gord', 'Gordura (g)']].map(([k, n]) => `<div class="campo"><label for="m${k}">${n}</label><input id="m${k}" inputmode="numeric" value="${m[k]}"></div>`).join('')}</div>
      <button class="btn sec total" id="salvarm">Salvar estes números</button></details>`);
  let obj = m.objetivo || 'manter';
  $('#objs', f).onclick = (e) => { const b = e.target.closest('[data-obj]'); if (!b) return; obj = b.dataset.obj; $('#objs', f).querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); };
  const salvar = async (manual) => {
    const body = { peso: $('#mpeso', f).value.replace(',', '.'), objetivo: obj };
    if (manual) for (const k of ['kcal', 'prot', 'carb', 'gord']) body[k] = $(`#m${k}`, f).value;
    try { const r = await api('/api/xp/metas', { method: 'PUT', body }); f.remove(); toast(`Meta: ${r.kcal} kcal e ${r.prot} g de proteína por dia`); telaComida(); } catch (err) { toast(err.message); }
  };
  $('#calc', f).onclick = () => salvar(false);
  $('#salvarm', f).onclick = () => salvar(true);
}

// ---------- Refeição no post ----------
function blocoRefeicao(p) {
  if (!p.refeicao) return '';
  const r = p.refeicao;
  return `<div style="margin:8px 14px 0;padding:12px 14px;border-radius:12px;background:var(--sup2);display:flex;align-items:center;gap:10px">
    <span class="avatar" style="background:var(--sup);color:var(--ouro)">${ICO.prato}</span><div style="flex:1;min-width:0"><b>${TIPOS_REF[r.tipo] || 'Refeição'} · ${r.kcal} kcal</b><small style="display:block;color:var(--suave)">${macrosTxt(r)}</small></div>
    <button class="btn sec peq" data-ver-ref="${p.refeicao_id}">Ver refeição</button></div>`;
}
async function verRefeicao(id) {
  const r = await api(`/api/xp/refeicoes/${id}`);
  const minha = r.aluno_id === eu.id;
  const f = folha(`<h2>${TIPOS_REF[r.tipo]} · ${r.kcal} kcal</h2>
    ${r.foto_id ? `<img src="/api/xp/fotos/${r.foto_id}" alt="Foto do prato" style="width:100%;border-radius:14px;max-height:280px;object-fit:cover">` : ''}
    <p style="margin:0;color:var(--suave)">${esc(r.aluno)} · ${macrosTxt(r)}</p>
    <div class="lista">${r.itens.map((x) => `<div class="item"><span class="meio"><b>${esc(x.nome)}</b><small>${x.porcao_g ? `${g1(x.porcao_g)} g · ` : ''}P ${g1(x.prot)} · C ${g1(x.carb)} · G ${g1(x.gord)}</small></span><span class="dir pontos">${x.kcal}</span></div>`).join('')}</div>
    ${r.descricao ? `<p style="margin:0">${esc(r.descricao)}</p>` : ''}
    ${minha ? '<button class="btn sec total" data-r="postar">Postar no feed</button><button class="btn sec total" data-r="apagar">Apagar refeição</button>' : ''}`);
  f.addEventListener('click', async (e) => {
    const x = e.target.closest('[data-r]')?.dataset.r;
    if (!x) return;
    if (x === 'postar') { f.remove(); postar(null, r.id); }
    if (x === 'apagar' && confirm('Apagar esta refeição?')) {
      try { await api(`/api/xp/refeicoes/${r.id}`, { method: 'DELETE' }); f.remove(); toast('Refeição apagada'); if (location.hash.startsWith('#comida')) telaComida(comidaDia?.alunoId, comidaDia?.dia); } catch (err) { toast(err.message); }
    }
  });
}
