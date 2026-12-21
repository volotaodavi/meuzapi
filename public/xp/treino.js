// App do aluno (integrado à MeuZapi): musculação. Registrar treino, progresso por exercício, calendário, card para compartilhar.
// Usa $, api, esc, toast, folha, eu, view, ICO, carregarEu, telaFeed, postar, treinei do xp.js (carregado depois; só roda em eventos).
'use strict';
const fmt = (n, d = 0) => Number(n || 0).toLocaleString('pt-BR', { maximumFractionDigits: d });
const kgTxt = (kg) => `${fmt(kg, 1)} kg`;
const RASCUNHO = 'mzx-treino';
const guardar = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch {} };
const ler = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };

// ---------- Escolha do "+" ----------
function menuMais() {
  const f = folha(`<h2>O que vai fazer?</h2>
    <button class="btn total" data-m="registrar">${ICO.halter} Registrar treino de musculação</button>
    <button class="btn sec total" data-m="refeicao">${ICO.prato} Registrar refeição (foto do prato)</button>
    <button class="btn sec total" data-m="postar">${ICO.cam} Postar foto</button>
    <button class="btn sec total" data-m="clube">${ICO.clube} Criar clube com a turma</button>
    ${eu.treinou_hoje ? '' : '<button class="btn sec total" data-m="treinei">✓ Só marcar que treinei hoje</button>'}`);
  f.addEventListener('click', async (e) => {
    const m = e.target.closest('[data-m]')?.dataset.m;
    if (!m) return;
    f.remove();
    if (m === 'registrar') abrirRegistro();
    if (m === 'postar') postar();
    if (m === 'refeicao') registrarRefeicao();
    if (m === 'clube') criarClube();
    if (m === 'treinei') await treinei().catch((err) => toast(err.message));
  });
}

// ---------- Registrar treino ----------
let catalogo = null;
async function exercicios() { return catalogo || (catalogo = await api('/api/xp/exercicios')); }

// pre: treino montado a partir da ficha (Treino A, B...). Sem pre, continua o rascunho deste celular.
// Bip curto no fim do descanso (Web Audio; sem arquivo)
function bip() {
  try { const c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(), g = c.createGain();
    o.frequency.value = 880; g.gain.setValueAtTime(0.25, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.5);
    o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 0.5); } catch {}
}
function abrirRegistro(pre) {
  const antes = ler(RASCUNHO);
  const r = pre && (!antes?.blocos?.length || confirm('Trocar o treino em andamento por este?')) ? pre : antes || { nome: '', inicio: Date.now(), blocos: [] };
  guardar(RASCUNHO, r);
  const el = document.createElement('div');
  el.className = 'chat';
  el.innerHTML = `<header class="topo"><button class="icone-btn" data-x="fechar" aria-label="Fechar">${ICO.voltar}</button><h1 style="font-size:17px;flex:1">Registrar treino</h1><span class="xp-chip" id="relogio">0:00</span></header>
    <div class="msgs" style="gap:14px;padding:16px"><div class="campo"><label for="tnome">Nome do treino</label><input id="tnome" maxlength="60" placeholder="Ex.: Treino A · Peito e tríceps" value="${esc(r.nome)}"></div>
      <div id="blocos" style="display:flex;flex-direction:column;gap:14px"></div>
      <button class="btn sec" data-x="add-ex">${ICO.novo} Adicionar exercício</button></div>
    <div class="descanso" id="descanso" hidden><span class="meio"><small>Descanso</small><b id="desc-t">1:30</b></span><button class="btn sec peq" data-x="desc-menos">−15</button><button class="btn sec peq" data-x="desc-mais">+15</button><button class="btn peq" data-x="desc-pular">Pular</button><i id="desc-barra"></i></div>
    <div class="compor"><button class="btn total" data-x="finalizar">Finalizar treino</button></div>`;
  document.body.append(el);
  const relogio = setInterval(() => {
    const s = Math.floor((Date.now() - r.inicio) / 1000);
    $('#relogio', el).textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }, 1000);
  const salvar = () => guardar(RASCUNHO, r);
  const campo = (bi, si, k, v, rotulo, modo, dica = '') => `<input class="entrada" style="border-radius:10px;min-height:42px;padding:8px;width:100%" inputmode="${modo}" aria-label="${rotulo} série ${si + 1}" data-b="${bi}" data-s="${si}" data-k="${k}" value="${esc(v)}" placeholder="${esc(dica)}">`;
  const desenhar = () => {
    $('#blocos', el).innerHTML = r.blocos.map((b, bi) => `<section class="post" style="padding:14px;display:flex;flex-direction:column;gap:10px">
      <div style="display:flex;align-items:center;gap:8px"><div style="flex:1;min-width:0"><b>${esc(b.nome)}</b><small style="display:block;color:var(--suave);font-size:12px">${esc(b.grupo)}${b.anterior ? ` · última vez: ${esc(b.anterior)}` : ''}</small>${b.meta ? `<small style="display:block;color:var(--verde2);font-size:12px">${esc(b.meta)}</small>` : ''}</div>
        <button class="icone-btn" data-x="tira-ex" data-b="${bi}" aria-label="Remover exercício">✕</button></div>
      <div style="display:grid;grid-template-columns:24px 1fr 1fr 44px 32px;gap:6px;font-size:12px;color:var(--suave)"><span>#</span><span>kg</span><span>reps</span><span>feita</span><span></span></div>
      ${b.series.map((s, si) => `<div class="serie ${s.ok ? 'ok' : ''}" style="display:grid;grid-template-columns:24px 1fr 1fr 44px 32px;gap:6px;align-items:center"><span class="pontos">${si + 1}</span>
        ${campo(bi, si, 'kg', s.kg, 'Peso', 'decimal')}${campo(bi, si, 'reps', s.reps, 'Repetições', 'numeric', b.alvo || '')}
        <button class="feita" data-x="ok" data-b="${bi}" data-s="${si}" aria-pressed="${!!s.ok}" aria-label="Série ${si + 1} feita, começar descanso">${ICO.check}</button>
        <button class="icone-btn" style="width:32px" data-x="tira-serie" data-b="${bi}" data-s="${si}" aria-label="Remover série">−</button></div>`).join('')}
      <button class="btn sec peq" data-x="add-serie" data-b="${bi}">+ Série</button></section>`).join('') || '<div class="vazio">Adicione o primeiro exercício do treino.</div>';
  };
  desenhar();
  el.addEventListener('input', (e) => {
    const i = e.target;
    if (i.id === 'tnome') r.nome = i.value;
    else if (i.dataset.k) r.blocos[i.dataset.b].series[i.dataset.s][i.dataset.k] = i.value.replace(',', '.');
    salvar();
  });
  // Cronômetro de descanso: começa ao marcar a série como feita. Duração = descanso da ficha/última vez, ou 90s.
  const desc = { t: null, fim: 0, total: 0, ini: 0, serie: null };
  const pararDescanso = (acabou) => {
    clearInterval(desc.t); desc.t = null; $('#descanso', el).hidden = true;
    if (desc.serie && !desc.serie.descanso_seg) { desc.serie.descanso_seg = String(Math.round((Date.now() - desc.ini) / 1000)); salvar(); }
    if (acabou) { try { navigator.vibrate?.([200, 80, 200]); } catch {} bip(); toast('Bora, próxima série! 💪'); }
  };
  const tick = () => {
    const falta = Math.max(0, Math.ceil((desc.fim - Date.now()) / 1000));
    $('#desc-t', el).textContent = `${Math.floor(falta / 60)}:${String(falta % 60).padStart(2, '0')}`;
    $('#desc-barra', el).style.width = `${100 - (falta / desc.total) * 100}%`;
    if (!falta) pararDescanso(true);
  };
  const comecarDescanso = (serie, seg) => {
    clearInterval(desc.t);
    Object.assign(desc, { serie, ini: Date.now(), total: seg, fim: Date.now() + seg * 1000 });
    $('#descanso', el).hidden = false; tick(); desc.t = setInterval(tick, 250);
  };
  const fechar = () => { clearInterval(relogio); clearInterval(desc.t); el.remove(); };
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-x]');
    if (!b) return;
    const x = b.dataset.x, bi = Number(b.dataset.b), si = Number(b.dataset.s);
    if (x === 'ok') {
      const se = r.blocos[bi].series[si];
      se.ok = !se.ok; salvar(); desenhar();
      if (se.ok) comecarDescanso(se, Number(se.descanso_seg) || Number(r.blocos[bi].series.find((y) => Number(y.descanso_seg))?.descanso_seg) || 90);
      return;
    }
    if (x === 'desc-mais' || x === 'desc-menos') { desc.fim += (x === 'desc-mais' ? 15 : -15) * 1000; desc.total = Math.max(15, desc.total + (x === 'desc-mais' ? 15 : -15)); tick(); return; }
    if (x === 'desc-pular') { pararDescanso(false); return; }
    if (x === 'fechar') { if (!r.blocos.length || confirm('Sair? O treino fica salvo como rascunho neste celular.')) fechar(); }
    else if (x === 'add-serie') { const s = r.blocos[bi].series; s.push({ ...(s[s.length - 1] || { kg: '', reps: '' }), ok: false, descanso_seg: '' }); salvar(); desenhar(); }
    else if (x === 'tira-serie') { r.blocos[bi].series.splice(si, 1); if (!r.blocos[bi].series.length) r.blocos.splice(bi, 1); salvar(); desenhar(); }
    else if (x === 'tira-ex') { r.blocos.splice(bi, 1); salvar(); desenhar(); }
    else if (x === 'add-ex') escolherExercicio(async (ex) => {
      const p = await api(`/api/xp/progresso/${ex.id}`).catch(() => ({ ultima: [] }));
      const u = p.ultima || [];
      r.blocos.push({ id: ex.id, nome: ex.nome, grupo: ex.grupo,
        anterior: u.map((s) => `${fmt(s.kg, 1)}×${s.reps}`).join(', '),
        series: u.length ? u.map((s) => ({ kg: s.kg, reps: s.reps, descanso_seg: s.descanso_seg ?? '' })) : [{ kg: '', reps: '', descanso_seg: '' }] });
      salvar(); desenhar();
    });
    else if (x === 'finalizar') {
      const series = r.blocos.flatMap((bl) => bl.series.filter((s) => String(s.reps).trim() !== '').map((s) => ({ exercicio_id: bl.id, kg: s.kg || 0, reps: s.reps, descanso_seg: s.descanso_seg })));
      if (!series.length) { toast('Preencha pelo menos uma série com repetições'); return; }
      b.disabled = true;
      try {
        const res = await api('/api/xp/sessoes', { method: 'POST', body: { nome: r.nome, ficha_id: r.ficha_id, duracao_min: Math.round((Date.now() - r.inicio) / 60000), series } });
        guardar(RASCUNHO, null);
        fechar();
        catalogo = null;
        await carregarEu();
        resultado(res, r);
      } catch (err) { toast(err.message); b.disabled = false; }
    }
  });
}

function escolherExercicio(aoEscolher) {
  const f = folha('<h2>Adicionar exercício</h2><div class="campo"><input id="busca" placeholder="Buscar exercício ou grupo" aria-label="Buscar exercício" autocomplete="off"></div><div class="lista" id="exs"><div class="vazio">Carregando...</div></div>');
  const busca = $('#busca', f);
  const sem = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const listar = async () => {
    const todos = await exercicios(), t = sem(busca.value.trim());
    const lista = todos.filter((e) => !t || sem(e.nome).includes(t) || sem(e.grupo).includes(t)).slice(0, 60);
    $('#exs', f).innerHTML = lista.map((e) => `<button class="item" data-ex="${e.id}"><span class="meio"><b>${esc(e.nome)}</b><small>${esc(e.grupo)}${e.ultimo ? ' · já fez' : ''}</small></span></button>`).join('')
      + (t && !todos.some((e) => sem(e.nome) === t) ? `<button class="item" data-novo="1"><span class="meio"><b>+ Criar "${esc(busca.value.trim())}"</b><small>exercício só seu</small></span></button>` : '');
  };
  busca.addEventListener('input', listar);
  listar();
  setTimeout(() => busca.focus(), 50);
  f.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-ex],[data-novo]');
    if (!b) return;
    let ex = b.dataset.ex ? catalogo.find((x) => String(x.id) === b.dataset.ex) : null;
    if (b.dataset.novo) { ex = await api('/api/xp/exercicios', { method: 'POST', body: { nome: busca.value.trim() } }).catch((err) => toast(err.message)); catalogo = null; }
    if (!ex) return;
    f.remove();
    aoEscolher(ex);
  });
}

function resultado(res, rascunho) {
  const carga = cargaDe(rascunho.blocos.map((b) => ({ grupo: b.grupo, n: b.series.filter((s) => String(s.reps).trim() !== '').length })));
  const duracao = Math.round((Date.now() - rascunho.inicio) / 60000);
  const f = folha(`<h2>Treino salvo! ${res.ganho ? `<span class="pontos">+${res.ganho} XP</span>` : ''}</h2>
    <div class="treino"><div class="linha"><div class="stat"><b>${res.exercicios}</b><small>exercícios</small></div><div class="stat"><b>${res.series}</b><small>séries</small></div><div class="stat"><b>${fmt(res.volume)}</b><small>kg de volume</small></div></div>
    <p style="display:flex;align-items:center;gap:6px">${ICO.fogo} Sequência de ${res.sequencia} ${res.sequencia === 1 ? 'dia' : 'dias'}, nível ${res.nivel}</p></div>
    <div style="display:flex;justify-content:center">${corpoSVG(carga)}</div>
    ${res.recordes.length ? `<div class="lista" style="flex:none">${res.recordes.map((x) => `<div class="item"><span class="avatar" style="background:#3A2A0A;color:var(--ouro)">${ICO.trofeu}</span><span class="meio"><b>Recorde no ${esc(x.nome)}</b><small>${kgTxt(x.antes)} → ${kgTxt(x.kg)}</small></span></div>`).join('')}</div>` : ''}
    <button class="btn total" data-r="postar">Postar no feed</button>
    <button class="btn sec total" data-r="card">${ICO.cam} Compartilhar card</button>
    <button class="btn sec total" data-r="fechar">Fechar</button>`);
  f.addEventListener('click', async (e) => {
    const r = e.target.closest('[data-r]')?.dataset.r;
    if (r === 'fechar') { f.remove(); if (!location.hash || location.hash === '#feed') telaFeed(); }
    if (r === 'postar') { f.remove(); postar(res.sessao_id); }
    if (r === 'card') abrirCompartilhar({ titulo: rascunho.nome || 'Treino do dia', sub: new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }), carga, ...statsTreino({ ...res, duracao }) }).catch((err) => toast(err.message));
  });
}

// ---------- Treino anexado ao post ----------
const resumoSessao = (s) => `${s.exercicios} ${s.exercicios === 1 ? 'exercício' : 'exercícios'} · ${s.series} séries · ${fmt(s.volume)} kg${s.duracao_min ? ` · ${s.duracao_min} min` : ''}`;
function blocoSessao(p) {
  if (!p.sessao) return '';
  return `<div style="margin:8px 14px 0;padding:12px 14px;border-radius:12px;background:var(--sup2);display:flex;align-items:center;gap:10px">
    <span class="avatar" style="background:var(--sup);color:var(--verde)">${ICO.halter}</span><div style="flex:1;min-width:0"><b>${esc(p.sessao.nome || 'Treino de musculação')}</b><small style="display:block;color:var(--suave)">${resumoSessao(p.sessao)}</small></div>
    <button class="btn sec peq" data-ver-treino="${p.sessao_id}">Ver treino</button></div>`;
}
async function verTreino(id) {
  const s = await api(`/api/xp/sessoes/${id}`);
  const porEx = [];
  for (const x of s.series) { let b = porEx.find((y) => y.id === x.exercicio_id); if (!b) porEx.push(b = { id: x.exercicio_id, nome: x.nome, grupo: x.grupo, series: [] }); b.series.push(x); }
  const meu = s.aluno_id === eu.id;
  const f = folha(`<h2>${esc(s.nome || 'Treino de musculação')}</h2><p style="margin:0;color:var(--suave)">${esc(s.aluno)} · ${new Date(`${s.dia}T12:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' })} · ${fmt(s.volume)} kg${s.duracao_min ? ` · ${s.duracao_min} min` : ''}</p>
    <div style="display:flex;justify-content:center">${corpoSVG(cargaDe(s.series))}</div>
    <div class="lista">${porEx.map((b) => `<div class="item" style="align-items:flex-start"><span class="meio"><b>${esc(b.nome)}</b><small>${esc(b.grupo)}</small>
      <span style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${b.series.map((x) => `<span class="xp-chip" style="background:var(--sup2);color:var(--texto)">${fmt(x.kg, 1)} kg × ${x.reps}</span>`).join('')}</span></span></div>`).join('')}</div>
    ${meu ? `<button class="btn total" data-comp-treino>${ICO.cam} Compartilhar card</button>` : ''}`);
  f.querySelector('[data-comp-treino]')?.addEventListener('click', () => {
    f.remove();
    abrirCompartilhar({ titulo: s.nome || 'Treino do dia', sub: new Date(`${s.dia}T12:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }), carga: cargaDe(s.series),
      ...statsTreino({ exercicios: porEx.length, volume: s.volume, series: s.series.length, duracao: s.duracao_min }) }).catch((err) => toast(err.message));
  });
}

// ---------- Evolução e gráfico ----------
const pct = (a, b) => (a > 0 ? Math.round(((b - a) / a) * 1000) / 10 : 0);
const selo = (v) => (v ? `<span class="selo" style="background:${v > 0 ? '#0B3D22' : '#3A1515'};color:${v > 0 ? '#BBF7D0' : '#FECACA'};margin:4px 0 0">${v > 0 ? '+' : ''}${fmt(v, 1)}%</span>` : '');

async function blocoEvolucao(alunoId) {
  const lista = await api(`/api/xp/evolucao${alunoId ? `?aluno=${alunoId}` : ''}`).catch(() => null);
  if (!lista) return '';
  return `<h3 style="margin:4px 0 0;scroll-margin-top:70px" id="tit-evolucao">Evolução por exercício</h3>${lista.length ? `<p style="margin:0;color:var(--suave);font-size:13px">Toque num exercício para ver o gráfico de peso e volume.</p><div class="lista">${lista.map((x) => `<button class="item" data-ex-prog="${x.id}" data-g="${esc(x.grupo)}" data-aluno="${alunoId || ''}">
    <span class="meio"><b>${esc(x.nome)}</b><small>${esc(x.grupo)} · ${x.sessoes} ${x.sessoes === 1 ? 'treino' : 'treinos'} · recorde ${kgTxt(x.recorde)}</small></span>
    <span class="dir"><b>${kgTxt(x.atual)}</b>${selo(pct(x.primeiro, x.atual))}</span></button>`).join('')}</div>`
    : '<div class="vazio">Registre um treino de musculação (no +) para acompanhar sua evolução aqui.</div>'}`;
}

const progEstado = { dias: 90, medida: 'kg' };
async function telaExercicio(id, alunoId) {
  const p = await api(`/api/xp/progresso/${id}?dias=${progEstado.dias}${alunoId ? `&aluno=${alunoId}` : ''}`);
  $('#titulo').textContent = p.nome;
  const pts = p.pontos, m = progEstado.medida;
  const ult = pts[pts.length - 1], pri = pts[0];
  const periodos = [[30, '1M'], [90, '3M'], [365, '1A'], [3650, 'Tudo']];
  view.innerHTML = `<section style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px">
      <div><div style="font-size:44px;font-weight:800;line-height:1">${ult ? fmt(ult[m], 1) : '0'}<span style="font-size:18px;color:var(--suave)"> ${m === 'kg' ? 'kg' : 'kg de volume'}</span></div>
      <small style="color:var(--suave)">${pts.length > 1 ? `ANTES ${fmt(pri[m], 1)}` : 'ATUAL'}</small></div>${pts.length > 1 ? selo(pct(pri[m], ult[m])) : ''}</section>
    <div class="post" style="padding:12px">${grafico(pts, m)}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <div class="abas" style="flex:1 1 160px"><button data-medida="kg" aria-pressed="${m === 'kg'}">Peso</button><button data-medida="volume" aria-pressed="${m === 'volume'}">Volume</button></div>
      <div class="abas" style="grid-template-columns:repeat(4,1fr);flex:1 1 200px">${periodos.map(([d, r]) => `<button data-dias="${d}" aria-pressed="${progEstado.dias === d}">${r}</button>`).join('')}</div></div>
    <h3 style="margin:4px 0 0">Última vez</h3>
    <div class="lista">${p.ultima.map((s, i) => `<div class="item"><span class="pos">${i + 1}</span><span class="meio"><b>${fmt(s.kg, 1)} kg × ${s.reps}</b>${s.descanso_seg ? `<small>descanso ${s.descanso_seg}s</small>` : ''}</span></div>`).join('') || '<div class="vazio">Sem séries ainda.</div>'}</div>`;
}

function grafico(pts, m) {
  if (pts.length < 2) return '<div class="vazio">Registre esse exercício em mais de um dia para ver o gráfico.</div>';
  const W = 340, H = 170, pe = 26, pd = 14, pt = 22, pb = 26;
  const vals = pts.map((p) => p[m]), min = Math.min(...vals), max = Math.max(...vals), faixa = max - min || 1;
  const t0 = Date.parse(pts[0].dia), dt = Date.parse(pts[pts.length - 1].dia) - t0 || 1;
  const xy = pts.map((p) => [pe + ((Date.parse(p.dia) - t0) / dt) * (W - pe - pd), pt + (1 - (p[m] - min) / faixa) * (H - pt - pb)]);
  const linha = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
  const area = `${linha}L${xy[xy.length - 1][0].toFixed(1)},${H - pb}L${xy[0][0].toFixed(1)},${H - pb}Z`;
  const dia = (d) => new Date(`${d}T12:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  const [ux, uy] = xy[xy.length - 1];
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block" role="img" aria-label="Evolução de ${fmt(vals[0], 1)} para ${fmt(vals[vals.length - 1], 1)}">
    <defs><linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22C55E" stop-opacity=".45"/><stop offset="1" stop-color="#22C55E" stop-opacity="0"/></linearGradient></defs>
    <line x1="${pe}" x2="${W - pd}" y1="${H - pb}" y2="${H - pb}" stroke="#22312A"/>
    <path d="${area}" fill="url(#gArea)"/><path d="${linha}" fill="none" stroke="#4ADE80" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${xy.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.5" fill="#4ADE80"/>`).join('')}
    <circle cx="${ux.toFixed(1)}" cy="${uy.toFixed(1)}" r="6" fill="#0E1512" stroke="#F5B83D" stroke-width="3"/>
    <text x="${Math.min(ux, W - 30).toFixed(1)}" y="${Math.max(uy - 10, 12).toFixed(1)}" fill="#F5B83D" font-size="12" font-weight="700" text-anchor="middle">${fmt(vals[vals.length - 1], 1)}</text>
    <text x="${pe}" y="${H - 8}" fill="#9DB0A4" font-size="11">${dia(pts[0].dia)}</text><text x="${W - pd}" y="${H - 8}" fill="#9DB0A4" font-size="11" text-anchor="end">${dia(pts[pts.length - 1].dia)}</text>
    <text x="2" y="${pt + 4}" fill="#9DB0A4" font-size="10">${fmt(max, 0)}</text><text x="2" y="${H - pb}" fill="#9DB0A4" font-size="10">${fmt(min, 0)}</text></svg>`;
}

// ---------- Calendário do perfil ----------
async function blocoCalendario(alunoId, mes) {
  const hoje = new Date(), ref = mes || `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
  const [a, m] = ref.split('-').map(Number);
  const dias = await api(`/api/xp/calendario?mes=${ref}${alunoId ? `&aluno=${alunoId}` : ''}`);
  const mapa = Object.fromEntries(dias.map((d) => [Number(d.dia.slice(8)), d]));
  const inicio = new Date(a, m - 1, 1).getDay(), total = new Date(a, m, 0).getDate();
  const nav = (d) => { const x = new Date(a, m - 1 + d, 1); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`; };
  const nome = new Date(a, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }).replace(/^./, (c) => c.toUpperCase());
  const cel = (n) => {
    const d = mapa[n];
    if (d?.foto_id) return `<span style="aspect-ratio:1;border-radius:50%;overflow:hidden;border:2px solid ${d.registrado ? '#F5B83D' : '#4ADE80'}"><img src="/api/xp/fotos/${d.foto_id}" alt="Treinou dia ${n}" style="width:100%;height:100%;object-fit:cover;display:block"></span>`;
    if (d) return `<span style="aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;color:#04210F;background:${d.registrado ? '#F5B83D' : '#4ADE80'}">${n}</span>`;
    return `<span style="aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--suave);background:var(--sup2)">${n}</span>`;
  };
  return `<section class="post" style="padding:14px;display:flex;flex-direction:column;gap:12px" id="calendario">
    <div style="display:flex;align-items:center;justify-content:space-between"><button class="icone-btn" data-mes="${nav(-1)}" data-aluno="${alunoId || ''}" aria-label="Mês anterior">${ICO.voltar}</button>
      <b>${nome} · ${dias.length} ${dias.length === 1 ? 'treino' : 'treinos'}</b>
      <button class="icone-btn" data-mes="${nav(1)}" data-aluno="${alunoId || ''}" aria-label="Próximo mês" style="transform:scaleX(-1)">${ICO.voltar}</button></div>
    <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;text-align:center;font-size:13px">
      ${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d) => `<span style="color:var(--suave);font-size:12px">${d}</span>`).join('')}
      ${'<span></span>'.repeat(inicio)}${Array.from({ length: total }, (_, i) => cel(i + 1)).join('')}</div>
    <small style="color:var(--suave)"><span style="color:#4ADE80">●</span> treinou · <span style="color:#F5B83D">●</span> registrou a musculação</small></section>`;
}
