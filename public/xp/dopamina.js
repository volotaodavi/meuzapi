// Gymates: dopamina boa. Cenas animadas (recorde, marco, semana perfeita, dupla, vitória), cards do Seu dia
// (começo com progresso, falta pouco, XP em dobro, semana, duplas, missão do clube, recomeço), plano com hora,
// reações e fim do feed. Usa api, esc, folha, toast, $, eu, ICO, avatar, festa, carregarEu, jogo do resto do app.
'use strict';

const EMO = { coracao: '❤️', forte: '💪', fogo: '🔥', palmas: '👏' };
const DZ = { extra: null, fila: [], aberta: null, tDobro: null };
const REDUZ = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SV = {
  check: '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>',
  trofeu: '<svg viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0Z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4"/></svg>',
  estrela: '<svg viewBox="0 0 40 40"><path d="M20 3l4.5 9.5 10.5 1.5-7.6 7.3 1.8 10.4L20 26.8l-9.2 4.9 1.8-10.4L5 14l10.5-1.5Z" fill="currentColor"/></svg>',
  seta: '<svg viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6"/></svg>',
  sino: '<svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15Z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>',
  chama: '<svg class="dz-chama" viewBox="0 0 40 48"><path d="M20 2c3 9 14 13 14 27a14 14 0 0 1-28 0c0-7 4-11 7-14 0 5 2 8 5 9-2-8 0-15 2-22Z" fill="currentColor"/><path d="M20 26c2 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 1 2 2 3 3 3-1-3-1-6 0-8Z" fill="#FFD27A"/></svg>',
  coroa: '<svg class="dz-coroa" viewBox="0 0 30 22"><path d="M2 20 4 6l7 6 4-10 4 10 7-6 2 14Z" fill="currentColor"/></svg>',
  escudo: '<svg class="dz-escudo" viewBox="0 0 46 52"><path d="M23 3 41 9v15c0 12-8 21-18 25C13 45 5 36 5 24V9Z" fill="#0B3D22" stroke="currentColor" stroke-width="2.5"/><path d="m15 26 6 6 10-12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bau: (pronto) => `<svg class="dz-bau ${pronto ? 'pronto' : ''}" viewBox="0 0 54 54"><rect x="6" y="22" width="42" height="26" rx="4" fill="#3b2f12" stroke="currentColor" stroke-width="2.5"/><path d="M6 24c0-10 6-16 21-16s21 6 21 16" fill="#2A2310" stroke="currentColor" stroke-width="2.5"/><rect x="23" y="26" width="8" height="10" rx="2" fill="currentColor"/></svg>`,
};
const lembra = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const guarda = (k, v = '1') => { try { localStorage.setItem(k, v); } catch {} };
const primeiro = (n) => esc(String(n || '').split(' ')[0]);

// ---------- Motor das cenas ----------
function contar(el) {
  const de = Number(el.dataset.de) || 0, ate = Number(el.dataset.conta), suf = el.dataset.suf || '', casas = Number(el.dataset.casas) || 0;
  const fmtN = (v) => (casas ? v.toFixed(casas).replace('.', ',') : Math.round(v).toLocaleString('pt-BR')) + suf;
  if (REDUZ) { el.textContent = fmtN(ate); return; }
  const t0 = performance.now(), dur = 1100, atraso = Number(el.dataset.atraso ?? 600);
  el.textContent = fmtN(de);
  const passo = (t) => { const p = Math.min(1, Math.max(0, (t - t0 - atraso) / dur)), e = 1 - (1 - p) ** 3; el.textContent = fmtN(de + (ate - de) * e); if (p < 1) requestAnimationFrame(passo); };
  requestAnimationFrame(passo);
}
const CORES_FESTA = ['#F5B83D', '#22C55E', '#FF7A1A', '#4ADE80', '#FFE08A'];
function confete(box) {
  if (REDUZ) return;
  box.innerHTML = Array.from({ length: 40 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${CORES_FESTA[i % 5]};animation-delay:${(1 + Math.random() * 2.5).toFixed(2)}s;animation-duration:${(1.8 + Math.random() * 1.2).toFixed(2)}s"></i>`).join('');
}
function faiscas(box) {
  if (REDUZ) return;
  const cs = (box.dataset.cores || '#F5B83D').split(',');
  box.innerHTML = Array.from({ length: 18 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${cs[i % cs.length]};box-shadow:0 0 8px ${cs[i % cs.length]};--x:${(Math.random() * 60 - 30).toFixed(0)}px;--d:${(2.4 + Math.random() * 2.4).toFixed(2)}s;--a:${(Math.random() * 3).toFixed(2)}s"></i>`).join('');
}
const animar = (el) => { el.querySelectorAll('[data-conta]').forEach(contar); el.querySelectorAll('.dz-confete').forEach(confete); el.querySelectorAll('.dz-faiscas').forEach(faiscas); };

// Uma cena por vez: as outras esperam na fila
function mostrar(fn) { DZ.fila.push(fn); if (!DZ.aberta) proximaCena(); }
function proximaCena() { DZ.aberta = null; const fn = DZ.fila.shift(); if (fn) Promise.resolve(fn()).catch(() => proximaCena()); }
function cena(html, cls, aoFechar) {
  const el = document.createElement('div');
  el.className = `dz-cena ${cls}`;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<button class="icone-btn dz-x" data-dz-fechar aria-label="Fechar">${ICO.fechar}</button>${html}`;
  document.body.append(el);
  DZ.aberta = el;
  try { navigator.vibrate?.([25, 40, 25]); } catch {}
  requestAnimationFrame(() => { el.classList.add('vai'); animar(el); });
  el.addEventListener('click', (e) => {
    if (!e.target.closest('[data-dz-fechar]')) return;
    el.remove(); aoFechar?.(); proximaCena();
  });
  return el;
}

// ---------- Recorde pessoal (ao vivo, na série) ----------
function spark(pts) {
  const v = pts.slice(-8), mn = Math.min(...v), mx = Math.max(...v), w = 220, h = 60, p = 8;
  const xy = v.map((k, i) => [p + (i * (w - 2 * p)) / Math.max(1, v.length - 1), h - p - ((k - mn) / Math.max(0.01, mx - mn)) * (h - 2 * p)]);
  const [lx, ly] = xy[xy.length - 1];
  return `<svg class="dz-spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="M${xy.map((q) => q.map((n) => n.toFixed(1)).join(' ')).join(' L')}"/><circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="5"/></svg>`;
}
function cenaRecorde({ nome, de, para, hist }) {
  const casas = para % 1 ? 1 : 0;
  cena(`<div class="dz-raios"></div><div class="dz-trofeu">${SV.trofeu}</div><div class="dz-rot">RECORDE PESSOAL</div><h3>${esc(nome)}</h3>
    <div class="dz-kg">${de ? `<span class="de dz-num">${String(de).replace('.', ',')}</span>` : ''}<span class="para dz-num" data-conta="${para}" data-de="${de || 0}" data-casas="${casas}">${para}</span><small class="dz-num">kg</small></div>
    ${hist.length > 1 ? spark([...hist, para]) : ''}
    <div class="dz-acoes dz-tarde"><button class="btn ouro" data-dz-fechar>Continuar treino</button></div>`, 'dz-recorde');
}
// b: bloco do registro (exercício). Busca o melhor peso já feito uma vez e compara com a série marcada.
async function checarRecorde(b, kg) {
  kg = Number(String(kg).replace(',', '.'));
  if (!kg) return;
  if (b.melhor === undefined) {
    const p = await api(`/api/xp/progresso/${b.id}`).catch(() => null);
    b.melhor = p?.pontos?.length ? Math.max(...p.pontos.map((x) => Number(x.kg) || 0)) : 0;
    b.hist = (p?.pontos || []).slice(-7).map((x) => Number(x.kg) || 0);
  }
  const alvo = Math.max(b.melhor, b.recorde || 0);
  if (b.melhor > 0 && kg > alvo) { const de = alvo; b.recorde = kg; mostrar(() => cenaRecorde({ nome: b.nome, de, para: kg, hist: b.hist || [] })); }
}

// ---------- Plano com hora marcada ----------
function folhaPlano() {
  const f = folha(`<h2>Amanhã você treina que horas?</h2><p style="margin:0;color:var(--suave)">Quem marca hora cumpre mais. Te lembro no horário.</p>
    <div class="dz-chips" role="group" aria-label="Horário">${['06:00', '07:00', '12:00', '18:00', '19:00', '20:00'].map((h) => `<button class="dz-chip" data-hora="${h}" aria-pressed="false">${h}</button>`).join('')}</div>
    <div class="campo"><label for="dz-hora">Outro horário</label><input id="dz-hora" type="time"></div>
    <div id="dz-ok"></div><button class="btn total" data-salvar-plano>Salvar</button><button class="btn sec total" data-pular-plano>Agora não</button>`);
  let hora = null;
  f.addEventListener('input', (e) => { if (e.target.id === 'dz-hora') { hora = e.target.value; f.querySelectorAll('[data-hora]').forEach((x) => x.setAttribute('aria-pressed', 'false')); } });
  f.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.hora) { hora = b.dataset.hora; f.querySelectorAll('[data-hora]').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('#dz-hora', f).value = ''; }
    if (b.dataset.pularPlano !== undefined) f.remove();
    if (b.dataset.salvarPlano !== undefined) {
      if (!hora) { toast('Escolha um horário'); return; }
      b.disabled = true;
      try {
        await api('/api/xp/plano', { method: 'POST', body: { hora } });
        const semPush = typeof Notification === 'undefined' || Notification.permission !== 'granted';
        $('#dz-ok', f).innerHTML = `<div class="dz-confirma">${SV.sino}Combinado: amanhã às ${esc(hora)}</div>${semPush ? '<p style="margin:6px 0 0;color:var(--suave);font-size:13px">Ligue as notificações no topo do feed pra receber o lembrete.</p>' : ''}`;
        b.hidden = true;
        setTimeout(() => f.remove(), semPush ? 2600 : 1500);
      } catch (err) { toast(err.message); b.disabled = false; }
    }
  });
}
// Depois do treino: pergunta a hora de amanhã (uma vez por dia, se ainda não tem plano pra amanhã)
function depoisDoTreino(atraso = 1900) {
  const hoje = DZ.extra?.hoje || new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
  const temPlano = DZ.extra?.plano && DZ.extra.plano.dia > hoje;
  if (temPlano || lembra(`gm_plano_${hoje}`)) return;
  guarda(`gm_plano_${hoje}`);
  setTimeout(() => { if (!document.querySelector('.dz-cena,.fundo-folha,.chat')) folhaPlano(); }, atraso);
}

// ---------- Meta da semana ----------
function folhaMetaSemana(sugere) {
  let n = sugere || DZ.extra?.semana.meta || 3;
  const f = folha(`<h2>Quantos dias você treina essa semana?</h2><p style="margin:0;color:var(--suave)">A meta é sua. Dia de descanso planejado não quebra nada.</p>
    <div class="dz-chips" style="grid-template-columns:repeat(7,1fr)" role="group" aria-label="Dias">${[1, 2, 3, 4, 5, 6, 7].map((d) => `<button class="dz-chip" data-msem="${d}" aria-pressed="${d === n}">${d}</button>`).join('')}</div>
    <button class="btn total" data-salvar-msem>Fechou: ${n} dias</button>`);
  f.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.msem) { n = Number(b.dataset.msem); f.querySelectorAll('[data-msem]').forEach((x) => x.setAttribute('aria-pressed', x === b)); f.querySelector('[data-salvar-msem]').textContent = `Fechou: ${n} ${n === 1 ? 'dia' : 'dias'}`; }
    if (b.dataset.salvarMsem !== undefined) {
      b.disabled = true;
      try { await api('/api/xp/meta-semana', { method: 'PUT', body: { meta: n } }); f.remove(); toast(`Meta da semana: ${n} ${n === 1 ? 'treino' : 'treinos'}`); await pintarExtra(); }
      catch (err) { toast(err.message); b.disabled = false; }
    }
  });
}

// ---------- Cards do Seu dia ----------
const LETRAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
function gradeSemana(s, atrasos = true) {
  return `<div class="dz-semana">${LETRAS.map((l, i) => { const f = s.dias.includes(i + 1); return `<div><span class="${f ? 'f' : ''} ${i + 1 === s.dow && !f ? 'hoje' : ''}" style="--dl:${atrasos ? (0.2 + s.dias.indexOf(i + 1) * 0.3).toFixed(2) : 0}s">${f ? SV.check : ''}</span>${l}</div>`; }).join('')}</div>`;
}
function cardSemana(x) {
  const s = x.semana;
  if (!s.meta) return `<div class="dz-card"><div class="dz-linha"><span class="meio"><b>Planeje sua semana</b><small>Quantos dias você quer treinar? A meta é sua, descanso conta.</small></span><button class="btn peq" data-dz-meta>Definir</button></div>${gradeSemana(s, false)}</div>`;
  return `<div class="dz-card"><div class="dz-linha"><span class="meio"><b>Semana: <span class="dz-num">${Math.min(s.feitos, s.meta)}</span> de <span class="dz-num">${s.meta}</span> treinos</b><small>${s.perfeita ? 'Semana perfeita! Descanso também conta.' : `Falta${s.meta - s.feitos === 1 ? '' : 'm'} ${s.meta - s.feitos} pra semana perfeita (+${s.xp} XP)`}</small></span><button class="link" data-dz-meta style="font-size:13px">Mudar</button></div>
    ${gradeSemana(s, false)}${s.seguidas > 1 ? `<small>⭐ ${s.seguidas} semanas perfeitas seguidas</small>` : ''}</div>`;
}
function acaoDe(ir) {
  return { treinei: eu.treinou_hoje ? '' : 'data-acao="treinei"', postar: 'data-acao="postar"', evolucao: 'data-ir="evolucao"', ranking: 'data-ir="ranking"' }[ir] || '';
}
function cardOnboarding(o) {
  const pct = Math.round((o.feitos / o.total) * 100), prox = o.passos.find((p) => !p.feito);
  return `<div class="dz-card"><div class="dz-linha"><div class="dz-anel"><svg viewBox="0 0 76 76"><circle class="f" cx="38" cy="38" r="32"/><circle class="c" cx="38" cy="38" r="32" data-anel="${pct}"/></svg><b class="dz-num" data-conta="${pct}" data-suf="%" data-atraso="300">${pct}%</b></div>
    <span class="meio"><b>Você já começou</b><small>${o.feitos} de ${o.total} passos. Bora completar?</small></span></div>
    <div class="dz-passos">${o.passos.map((p, i) => `<button class="dz-passo ${p.feito ? 'ok' : ''} ${p === prox ? 'prox' : ''}" style="--i:${i}" ${p.feito ? 'disabled' : p.id === 'peso' ? 'data-acao="meta"' : acaoDe(p.ir)}><span class="bola">${p.feito ? SV.check : ''}</span><span>${esc(p.nome)}${p.meta && !p.feito ? ` <small>${p.progresso}/${p.meta}</small>` : ''}</span></button>`).join('')}</div></div>`;
}
function cardFalta(f) {
  return `<div class="dz-card"><div class="dz-linha">${SV.escudo}<span class="meio"><b>${esc(f.texto)}</b><small>Falta pouco. Bora fechar?</small></span></div>
    <div class="dz-trilho ${f.id === 'nivel' ? 'ouro' : ''}"><i data-pct="${f.pct}"></i></div>${acaoDe(f.ir) ? `<button class="btn" ${acaoDe(f.ir)}>${f.ir === 'treinei' ? 'Treinei hoje' : f.ir === 'postar' ? 'Postar' : 'Ver'}</button>` : ''}</div>`;
}
function cardDobro(ate) {
  return `<div class="dz-card dz-dobro" data-dobro="${esc(ate)}"><div class="dz-relogio"><div class="dz-orbita"><i></i><i></i></div><svg viewBox="0 0 84 84"><circle class="f" cx="42" cy="42" r="40"/><circle class="t" cx="42" cy="42" r="40" id="dz-dobro-t"/></svg>
    <div class="meio"><span class="dz-x2 dz-num">2x</span><small class="dz-num" id="dz-dobro-s">15:00</small></div></div>
    <span class="meio" style="text-align:left"><b>XP em dobro</b><small>Treinou ou postou agora? Vale o dobro. Só uma vez por dia.</small></span></div>`;
}
function iniciarDobro() {
  clearInterval(DZ.tDobro);
  const c = document.querySelector('[data-dobro]');
  if (!c) return;
  const fim = Date.parse(c.dataset.dobro), tot = 15 * 60;
  const tick = () => {
    const s = Math.max(0, Math.round((fim - Date.now()) / 1000));
    const el = $('#dz-dobro-s'), t = $('#dz-dobro-t');
    if (!el) { clearInterval(DZ.tDobro); return; }
    el.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    t.style.strokeDashoffset = String(252 * (1 - s / tot));
    if (!s) { clearInterval(DZ.tDobro); c.remove(); }
  };
  tick(); DZ.tDobro = setInterval(tick, 1000);
}
function cardDuplas(ds) {
  const conv = ds.filter((d) => d.status === 'pendente' && !d.convidei);
  return conv.map((d) => `<div class="dz-card"><div class="dz-linha">${avatar(d.outro_id, d.outro)}<span class="meio"><b>${primeiro(d.outro)} quer fazer dupla 🔥</b><small>Treinem no mesmo dia pra manter o fogo dos dois.</small></span></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn sec" data-dupla-recusar="${d.id}">Agora não</button><button class="btn" data-dupla-aceitar="${d.id}">Bora</button></div></div>`).join('')
    + `<div class="dz-duplas">${ds.filter((d) => d.status === 'ativa' || d.convidei).map((d) => (d.status === 'ativa'
      ? `<button class="dz-dupla-chip ${d.eu_hoje && d.outro_hoje ? '' : 'fria'}" data-dz-dupla-ver="${d.id}">${avatar(d.outro_id, d.outro)}<span>${primeiro(d.outro)}</span><b>🔥 ${d.sequencia}</b></button>`
      : `<span class="dz-dupla-chip fria">${avatar(d.outro_id, d.outro)}<span>esperando ${primeiro(d.outro)}</span></span>`)).join('')}</div>`;
}
function cardClube(c) {
  const n = Math.min(c.meta, 30), falta = c.meta - c.feitos;
  return `<button class="dz-card" data-clube="${c.id}" style="text-align:left"><h4>${esc(c.nome)}: ${c.meta} treinos juntos na semana</h4>
    <div class="dz-bolinhas">${Array.from({ length: n }, (_, i) => `<span class="${i < c.feitos ? 'c' : ''}" style="--dl:${(0.15 + i * 0.08).toFixed(2)}s"></span>`).join('')}</div>
    <div class="dz-linha"><span class="meio"><b class="dz-num" style="font-size:26px">${c.feitos}<span style="color:var(--suave);font-size:17px">/${c.meta}</span></b>
    <small>${c.completa ? `Missão completa! +${c.xp} XP pra todo mundo do clube.` : `Falta${falta === 1 ? '' : 'm'} ${falta}. Baú de +${c.xp} XP pra todo mundo do clube.`}</small></span>${SV.bau(c.completa)}</div></button>`;
}
function cardRecomeco(x) {
  const sug = Math.min(7, Math.max(1, (x.semana_passada || 0) + 1));
  return `<div class="dz-recomeco" id="dz-recomeco"><div class="dz-raios-sol"></div><div class="dz-sol"></div><div class="dz-horiz"></div><div class="dz-faiscas" data-cores="#F5B83D,#4ADE80"></div>
    <button class="icone-btn dz-x" data-dz-recomeco-fechar aria-label="Fechar">${ICO.fechar}</button>
    <span class="eti">${x.dia1 ? 'MÊS NOVO' : 'SEMANA NOVA'}</span><h4>Página em branco. Bora?</h4>
    <div class="dz-meta-sem"><span class="n dz-num" style="color:var(--suave)">${x.semana_passada}</span>${SV.seta}<span class="n dz-num" style="color:var(--verde2)">${sug}</span><span style="font-size:13px;font-weight:600">treinos<br>essa semana?</span></div>
    <button class="btn dz-brilha" data-dz-meta="${sug}" style="position:relative;margin-top:6px">Planejar minha semana</button></div>`;
}

async function pintarExtra() {
  const [x, lg] = await Promise.all([api('/api/xp/extra', { aoVivo: true }).catch(() => null), api('/api/xp/ligas', { aoVivo: true }).catch(() => null)]);
  const box = $('#dz-extra') || document.createElement('div'), social = $('#dz-social');
  if (!x || (!box.isConnected && !social)) return;
  DZ.extra = x;
  const kRec = `gm_recomeco_${x.hoje}`;
  const cardPt = eu.papel === 'personal' ? await cardPersonalDia() : '';
  const [cardRt, cardNt, cardDs] = typeof cardRetro === 'function' ? await Promise.all([cardRetro(), cardNotas(), cardDestaque()]) : ['', '', ''];
  const cardDsf = typeof dsfCard === 'function' ? await dsfCard() : '';
  // Início (social): notas, destaque do mês, retrospectiva. Treino: o resto (desafios, semana, duplas, clubes...)
  if (social) { social.innerHTML = [cardNt, cardDs, cardRt].join(''); animar(social); }
  box.innerHTML = [
    cardDsf,
    cardPt,
    (x.segunda || x.dia1) && !lembra(kRec) ? cardRecomeco(x) : '',
    x.onboarding.feitos < x.onboarding.total ? cardOnboarding(x.onboarding) : '',
    x.dobro.ate ? cardDobro(x.dobro.ate) : '',
    x.falta_pouco[0] ? cardFalta(x.falta_pouco[0]) : '',
    cardSemana(x),
    x.duplas.length ? cardDuplas(x.duplas) : '',
    ...x.clubes.slice(0, 2).map(cardClube),
  ].join('');
  animar(box);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    box.querySelectorAll('[data-pct]').forEach((i) => { i.style.width = `${i.dataset.pct}%`; });
    box.querySelectorAll('[data-anel]').forEach((c) => { c.style.strokeDashoffset = String(201 * (1 - c.dataset.anel / 100)); });
  }));
  iniciarDobro();
  // Comemorações reais (o servidor só manda "novo" uma vez)
  let xpNovo = false;
  if (x.marco_novo) { xpNovo = true; mostrar(() => cenaMarco(x.marco_novo, x.marcos)); }
  if (x.semana.perfeita_nova) { xpNovo = true; mostrar(() => cenaSemana(x)); }
  for (const c of x.clubes.filter((k) => k.bau_novo)) { xpNovo = true; mostrar(() => { festa(c.bau_novo, `Missão do clube ${c.nome} completa!`); setTimeout(proximaCena, 1800); DZ.aberta = true; }); }
  const d = x.duplas.find((k) => k.status === 'ativa' && k.eu_hoje && k.outro_hoje && k.sequencia > 0);
  if (d && !lembra(`gm_dupla_${d.id}_${x.hoje}`)) { guarda(`gm_dupla_${d.id}_${x.hoje}`); mostrar(() => cenaDupla(d)); }
  for (const t of x.toques || []) { xpNovo = true; mostrar(() => cenaToque(t)); }
  for (const v of lg?.vitorias || []) mostrar(() => cenaVitoria(v));
  if (xpNovo) carregarEu().catch(() => {});
}

// ---------- Cenas do Bloco 3 ----------
function cenaMarco(m, marcos) {
  cena(`<div class="dz-raios"></div><div class="dz-faiscas" data-cores="#F5B83D,#FF7A1A,#FFE08A"></div><div class="dz-confete"></div>
    <div class="dz-medalha dz-sobre"><div class="disco"><b class="dz-num" data-conta="${m.dias}" data-de="${m.dias - 1}" data-atraso="900">${m.dias}</b></div></div>
    <h2 class="dz-sobre">${m.dias} dias seguidos</h2><p class="dz-sobre">Selo novo no seu perfil. +${m.xp} XP.${m.dias < 66 ? ' Hábito se formando.' : ' Isso já é quem você é.'}</p>
    <div class="dz-trilha dz-sobre">${marcos.map((k, i) => `<span class="dz-num ${k.tem ? 'feito' : ''} ${k.dias === m.dias ? 'agora' : ''}" style="--i:${i}">${k.dias}</span>`).join('')}</div>
    <div class="dz-acoes dz-sobre dz-tardia"><button class="btn ouro dz-brilha" data-dz-mostrar-marco="${m.dias}">Mostrar pra galera</button><button class="btn sec" data-dz-fechar>Fechar</button></div>`, 'dz-marco');
}
function cenaSemana(x) {
  const s = x.semana;
  cena(`<div class="dz-faiscas" data-cores="#F5B83D,#FFE08A"></div><h2 class="dz-sobre" style="animation-delay:.1s">Semana perfeita</h2>
    <div class="dz-sobre" style="width:100%;max-width:340px">${gradeSemana(s)}</div>
    <div class="dz-selo-perf dz-sobre" style="max-width:340px">${SV.estrela}<div><b>+${s.xp} XP</b><small>${s.meta} de ${s.meta} dias que você planejou. Descanso também conta.</small></div></div>
    ${s.seguidas > 1 ? `<p class="dz-sobre"><b class="dz-num" style="color:var(--ouro);font-size:20px" data-conta="${s.seguidas}" data-de="${s.seguidas - 1}" data-atraso="2600">${s.seguidas}</b> semanas perfeitas seguidas</p>` : ''}
    <div class="dz-acoes dz-sobre dz-tardia" style="animation-delay:2.8s"><button class="btn dz-brilha" data-dz-fechar>Bora pra próxima</button></div>`, '');
}
function cenaDupla(d) {
  cena(`<div class="dz-par"><span class="a" style="position:relative">${avatar(eu.id, eu.nome)}<span class="ok">${SV.check}</span></span><div class="dz-elo">${SV.chama}</div><span class="b" style="position:relative">${avatar(d.outro_id, d.outro)}<span class="ok">${SV.check}</span></span></div>
    <div class="dz-contador dz-num" data-conta="${d.sequencia}" data-de="${Math.max(0, d.sequencia - 1)}" data-atraso="1200">${d.sequencia}</div>
    <p style="animation-delay:1.4s">${d.sequencia === 1 ? 'primeiro dia juntos' : 'dias seguidos'}, você e ${primeiro(d.outro)}</p>
    <div class="dz-acoes dz-tardia" style="animation-delay:2s"><button class="btn" data-dz-fechar>Fechou</button></div>`, '');
}
async function cenaVitoria(v) {
  const l = await api(`/api/xp/ligas/${v.liga_id}`, { aoVivo: true }).catch(() => ({ vencedores: [] }));
  const vs = l.vencedores || [], por = (n) => vs.find((x) => x.posicao === n);
  const pd = (n, dl, db) => { const x = por(n); return `<div class="dz-pd p${n}">${x ? `<span style="position:relative;--dl:${dl}s">${n === 1 ? SV.coroa : ''}${avatar(x.aluno_id, x.nome)}</span><small>${x.aluno_id === eu.id ? 'Você' : primeiro(x.nome)}</small>` : ''}<div class="bar" style="--db:${db}s">${n}</div></div>`; };
  const academia = v.tipo === 'academia';
  const titulo = academia && v.premio ? (v.posicao === 1 ? 'Parabéns! Você ganhou a competição' : `Parabéns! Você ficou em ${v.posicao}º na competição`) : `Você terminou em ${v.posicao}º`;
  const sub = academia ? (v.premio ? `Em breve a academia entrará em contato para tratar do seu prêmio: ${esc(v.premio)}.` : 'Essa competição não tinha prêmio, mas o pódio é seu.') : (v.combinado ? `Combinado: ${esc(v.combinado)}` : 'O pódio é seu.');
  cena(`<div class="dz-raios" style="top:4%"></div><div class="dz-confete"></div>
    <div class="dz-podio dz-sobre">${pd(2, 0.7, 0.2)}${pd(1, 1.1, 0.5)}${pd(3, 1.3, 0.8)}</div>
    <div class="dz-ganhou"><small>${esc(v.nome)}${academia ? ` · ${esc(v.academia)}` : ''}</small><b>${titulo}</b><small>${sub}</small></div>
    <div class="dz-acoes dz-sobre dz-tardia" style="animation-delay:2.4s"><button class="btn ouro" data-dz-fechar>Fechar</button></div>`, 'dz-marco', () => api('/api/xp/ligas/vitorias/visto', { method: 'POST', body: { liga_id: v.liga_id } }).catch(() => {}));
}

// ---------- Selos no perfil ----------
async function pintarSelos(id) {
  const box = $('#dz-selos');
  if (!box) return;
  const s = await api(`/api/xp/selos/${id}`).catch(() => []);
  box.innerHTML = s.map((d, i) => `<span style="--i:${i}" title="${d} dias seguidos"><b>${d}</b>${d} dias</span>`).join('');
}

// ---------- Reações (segurar o coração) ----------
const SEG = { t: null, segurou: false, ini: null };
function pintarReacao(id, r) {
  document.querySelectorAll(`[data-curtir="${id}"]`).forEach((b) => {
    b.classList.toggle('curtido', !!r.curti);
    b.innerHTML = r.curti && r.minha_reacao && r.minha_reacao !== 'coracao' ? `<span class="dz-emo">${EMO[r.minha_reacao]}</span>` : ICO.heart;
  });
}
function abrirReacoes(btn) {
  document.querySelector('.dz-reacoes')?.remove();
  const r = btn.getBoundingClientRect(), el = document.createElement('div');
  el.className = 'dz-reacoes';
  el.setAttribute('role', 'menu');
  el.innerHTML = ['forte', 'fogo', 'palmas', 'coracao'].map((k, i) => `<button style="--i:${i}" data-reagir="${k}" aria-label="Reagir ${k}">${EMO[k]}</button>`).join('');
  el.style.left = `${Math.max(8, Math.min(innerWidth - 220, r.left - 8))}px`;
  el.style.top = `${Math.max(8, r.top - 66)}px`;
  document.body.append(el);
  try { navigator.vibrate?.(15); } catch {}
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-reagir]');
    if (!b) return;
    el.remove();
    const id = btn.dataset.curtir, k = b.dataset.reagir;
    const voa = document.createElement('div');
    voa.className = 'dz-voa'; voa.textContent = EMO[k];
    const q = b.getBoundingClientRect();
    voa.style.left = `${q.left}px`; voa.style.top = `${q.top}px`;
    document.body.append(voa); setTimeout(() => voa.remove(), 1000);
    try {
      const res = await api(`/api/xp/posts/${id}/curtir`, { method: 'POST', body: { reacao: k } });
      pintarReacao(id, res);
      document.querySelectorAll(`[data-n="${id}"]`).forEach((m) => { if (m.dataset.curto === undefined) m.textContent = `${res.curtidas} ${res.curtidas === 1 ? 'curtida' : 'curtidas'}`; });
    } catch (err) { toast(err.message); }
  });
  setTimeout(() => document.addEventListener('pointerdown', function fora(e) { if (!el.contains(e.target)) { el.remove(); document.removeEventListener('pointerdown', fora); } }), 0);
}
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-curtir]');
  if (!b) return;
  SEG.segurou = false; SEG.ini = [e.clientX, e.clientY];
  clearTimeout(SEG.t);
  SEG.t = setTimeout(() => { SEG.segurou = true; abrirReacoes(b); }, 420);
});
document.addEventListener('pointermove', (e) => { if (SEG.ini && Math.hypot(e.clientX - SEG.ini[0], e.clientY - SEG.ini[1]) > 10) clearTimeout(SEG.t); });
['pointerup', 'pointercancel'].forEach((t) => document.addEventListener(t, () => { clearTimeout(SEG.t); SEG.ini = null; }));
document.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-curtir]')) e.preventDefault(); });
// Segurou: o clique que vem depois não vira curtida
document.addEventListener('click', (e) => { if (SEG.segurou && e.target.closest('[data-curtir]')) { e.stopImmediatePropagation(); e.preventDefault(); SEG.segurou = false; } }, true);

// ---------- Fim do feed ----------
function fimDoFeed(box) {
  const html = `<div class="dz-fim" id="dz-fim"><div class="dz-check"><span class="onda"></span><span class="onda b"></span><svg viewBox="0 0 84 84"><circle cx="42" cy="42" r="40"/><path d="m26 43 11 11 21-24"/></svg></div>
    <h4>Você viu tudo</h4><p>Seus amigos não postaram mais nada. Agora é sua vez.</p>
    ${eu.treinou_hoje ? '<button class="btn pri dz-brilha" data-acao="postar">Postar meu treino</button>' : '<button class="btn pri dz-brilha" data-acao="treinei">Treinei hoje</button>'}
    <button class="btn sec" data-escopo="geral">Ver a comunidade geral</button></div>`;
  box.insertAdjacentHTML('beforeend', html);
  const el = $('#dz-fim');
  const obs = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { el.classList.add('vai'); obs.disconnect(); } }), { threshold: 0.4 });
  obs.observe(el);
}

// ---------- Card pós-treino ----------
function cardPosTreino(res, rascunho, duracao) {
  const pr = res.recordes?.[0];
  const data = new Date().toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '');
  return `<div class="dz-pos"><div class="cab"><span>${esc(data)}</span><b>GYMATES</b></div><h3>${esc(rascunho.nome || 'Treino do dia')}</h3>
    <div class="dz-stats"><div><b class="dz-num" data-conta="${duracao}" data-atraso="400">${duracao}</b><small>minutos</small></div><div><b class="dz-num" data-conta="${res.volume}" data-atraso="400">${res.volume}</b><small>kg de volume</small></div><div><b class="dz-num" data-conta="${res.sequencia}" data-atraso="400">${res.sequencia}</b><small>${res.sequencia === 1 ? 'dia seguido' : 'dias seguidos'}</small></div></div>
    ${pr ? `<div class="dz-pr">${SV.trofeu.replace('<svg', '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"')}Recorde: ${esc(pr.nome)} ${String(pr.kg).replace('.', ',')} kg${res.recordes.length > 1 ? ` e mais ${res.recordes.length - 1}` : ''}</div>` : ''}</div>`;
}

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-dz-meta],[data-dz-recomeco-fechar],[data-dupla-aceitar],[data-dupla-recusar],[data-dz-dupla-ver],[data-dz-dupla],[data-dz-mostrar-marco]');
  if (!b) return;
  const d = b.dataset;
  try {
    if (d.dzMeta !== undefined) { if (DZ.extra) guarda(`gm_recomeco_${DZ.extra.hoje}`); folhaMetaSemana(Number(d.dzMeta) || null); }
    else if (d.dzRecomecoFechar !== undefined) { guarda(`gm_recomeco_${DZ.extra?.hoje}`); $('#dz-recomeco')?.remove(); }
    else if (d.duplaAceitar) { b.disabled = true; await api(`/api/xp/duplas/${d.duplaAceitar}/aceitar`, { method: 'POST' }); festa(0, 'Dupla formada! Treinem hoje 🔥'); await pintarExtra(); }
    else if (d.duplaRecusar) { b.disabled = true; await api(`/api/xp/duplas/${d.duplaRecusar}/recusar`, { method: 'POST' }); await pintarExtra(); }
    else if (d.dzDuplaVer) { const x = DZ.extra?.duplas.find((k) => String(k.id) === d.dzDuplaVer); if (x) { if (x.sequencia) mostrar(() => cenaDupla(x)); else toast(x.eu_hoje ? `Falta ${primeiro(x.outro)} treinar hoje` : `Treine hoje pra acender a dupla com ${primeiro(x.outro)}`); } }
    else if (d.dzDupla) { b.disabled = true; await api('/api/xp/duplas', { method: 'POST', body: { alvo_id: Number(d.dzDupla) } }); toast('Convite de dupla enviado 🔥'); }
    else if (d.dzMostrarMarco) { b.disabled = true; await api('/api/xp/posts', { method: 'POST', body: { texto: `🔥 ${d.dzMostrarMarco} dias seguidos de treino. Selo novo no perfil!` } }); toast('Postado no feed'); b.closest('.dz-cena')?.querySelector('[data-dz-fechar]')?.click(); }
  } catch (err) { toast(err.message); b.disabled = false; }
});
