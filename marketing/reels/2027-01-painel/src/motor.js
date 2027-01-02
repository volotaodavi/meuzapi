// Motor dos Reels "painel" (1080x1920). Estilo: texto cinético palavra a palavra + troca de palavra (ref. .mov),
// telas reais em cartão com câmera (zoom e pan), cursor "você" com clique, marcação lima, cortina de cor (ref. DhqSbJputvS).
// Cada Reel define window.CENAS e window.DUR antes de carregar este arquivo. seek(t) desenha o quadro t (render.js).
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const lim = (x) => Math.max(0, Math.min(1, x)), sai = (x) => 1 - (1 - x) ** 3, io = (x) => (x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
function kf(lista, t) { // [[t, v1, v2...]] → valores interpolados (ease in-out)
  if (t <= lista[0][0]) return lista[0].slice(1);
  for (let i = 1; i < lista.length; i++) if (t <= lista[i][0]) {
    const a = lista[i - 1], b = lista[i], k = io(lim((t - a[0]) / (b[0] - a[0] || 1)));
    return a.slice(1).map((v, j) => v + (b[j + 1] - v) * k);
  }
  return lista[lista.length - 1].slice(1);
}
const palco = $('#palco');
const el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const CURSOR = '<svg viewBox="0 0 64 64" width="64" height="64"><path d="M8 4l44 22-19 5-9 19z" fill="#C6F36B" stroke="#0B2E2A" stroke-width="4" stroke-linejoin="round"/></svg><span data-t>você</span>';

// monta as cenas
for (const c of CENAS) {
  const box = el('div', 'cena'); box.dataset.a = c.a; box.dataset.b = c.b; c.box = box; palco.append(box);
  if (c.titulo) { // "palavra *lima* | quebra"
    const t = el('div', 'tit'); t.dataset.t = ''; t.style.top = (c.ty ?? 250) + 'px'; if (c.tpx) t.style.fontSize = c.tpx + 'px';
    let i = 0;
    for (const linha of c.titulo.split('|')) {
      const l = el('div', 'lin');
      for (const w of linha.trim().split(' ')) {
        const s = el('span', 'w' + (w.startsWith('*') ? ' lima' : ''), w.replace(/\*/g, ''));
        s.dataset.k = c.a + (c.td ?? .05) + i++ * .09; l.append(s, ' ');
      }
      t.append(l);
    }
    box.append(t);
  }
  if (c.sub) { const s = el('div', 'sub', c.sub); s.dataset.t = ''; s.dataset.k = c.a + (c.sd ?? .35); s.style.top = (c.sy ?? 560) + 'px'; box.append(s); }
  if (c.card) {
    const k = c.card, cd = el('div', 'card'); Object.assign(cd.style, { left: (k.x ?? 80) + 'px', top: (k.y ?? 640) + 'px', width: (k.w ?? 770) + 'px', height: (k.h ?? 800) + 'px' });
    if (k.fundo) cd.style.background = k.fundo;
    const cam = el('div', 'cam'); cd.append(cam); k.cam$ = cam; k.el = cd;
    for (const im of k.imgs) { // {src, a, b, x, y} em px da imagem (x, y = posição dentro da camada)
      const i = el('img'); i.src = im.src; i.style.left = (im.x || 0) + 'px'; i.style.top = (im.y || 0) + 'px'; im.el = i; cam.append(i);
    }
    for (const m of k.marcas || []) { const e = el('div', 'marca'); Object.assign(e.style, { left: m.x + 'px', top: m.y + 'px', width: m.w + 'px', height: m.h + 'px', borderRadius: (m.r ?? 18) + 'px' }); m.el = e; cam.append(e); }
    for (const v of k.veus || []) { const e = el('div', 'veu'); Object.assign(e.style, { left: v.x + 'px', top: v.y + 'px', width: v.w + 'px', height: v.h + 'px', background: v.cor }); v.el = e; cam.append(e); }
    box.append(cd);
    if (k.demo !== false) { const p = el('div', 'demo', k.demo || 'dados de demonstração'); p.dataset.t = ''; Object.assign(p.style, { left: (k.x ?? 80) + 'px', top: (k.y ?? 640) - 62 + 'px' }); k.selo = p; box.append(p); }
  }
  if (c.cursor) { const cu = el('div', 'cursor', CURSOR); c.cursor$ = cu; box.append(cu); const r = el('div', 'onda'); c.onda$ = r; box.append(r); }
  if (c.html) { const h = el('div', 'extra', c.html); box.append(h); c.extra$ = h; }
}
for (const w of window.CORTINAS || []) { const e = el('div', 'cortina'); e.style.background = w.cor; w.el = e; document.body.append(e); }

// posição na tela de um ponto da imagem (px da camada) no tempo t da cena
function naTela(k, t, px, py) {
  const [cx, cy, s] = kf(k.cam, t), w = k.w ?? 770, h = k.h ?? 800;
  return [(k.x ?? 80) + w / 2 + (px - cx) * s, (k.y ?? 640) + h / 2 + (py - cy) * s];
}

window.seek = (T) => {
  palco.style.transform = `translateY(${-10 * Math.sin(T * .7)}px)`; // câmera nunca parada
  for (const c of CENAS) {
    const on = T >= c.a && T < c.b; c.box.style.visibility = on ? 'visible' : 'hidden';
    if (!on) continue;
    const t = T - c.a;
    $$('.w, .sub', c.box).forEach((w) => { const k = c.a === 0 && +w.dataset.k <= .1 ? 1 : sai(lim((T - w.dataset.k) / .28)); w.style.opacity = k; w.style.transform = `translateY(${50 * (1 - k)}px)`; });
    if (c.card) {
      const k = c.card, ent = c.a === 0 ? 1 : sai(lim(t / .32));
      k.el.style.opacity = ent; k.el.style.transform = `translateY(${90 * (1 - ent)}px) scale(${.94 + .06 * ent})`; if (k.selo) k.selo.style.opacity = ent;
      const [cx, cy, s] = kf(k.cam, t), w = k.w ?? 770, h = k.h ?? 800;
      k.cam$.style.transform = `translate(${w / 2 - cx * s}px, ${h / 2 - cy * s}px) scale(${s})`;
      for (const im of k.imgs) im.el.style.opacity = (im.a == null || t >= im.a) && (im.b == null || t < im.b) ? 1 : 0;
      for (const m of k.marcas || []) { const p = lim((t - m.a) / .25), fora = m.b != null && t >= m.b; m.el.style.opacity = fora ? 0 : sai(p); m.el.style.transform = `scale(${1.08 - .08 * sai(p)})`; }
      for (const v of k.veus || []) v.el.style.opacity = t >= v.b ? 0 : 1;
    }
    if (c.cursor) {
      const [px, py] = kf(c.cursor, t), [x, y] = c.card && c.cursorImg ? naTela(c.card, t, px, py) : [px, py];
      const ap = sai(lim((t - c.cursor[0][0]) / .25));
      const clique = (c.cliques || []).find((q) => t >= q && t < q + .45);
      c.cursor$.style.opacity = c.cursorAte != null && t >= c.cursorAte ? 0 : ap; c.cursor$.style.transform = `translate(${x}px, ${y}px) scale(${clique != null && t < clique + .12 ? .85 : 1})`;
      c.onda$.style.opacity = clique != null ? 1 - (t - clique) / .45 : 0;
      c.onda$.style.transform = `translate(${x - 40}px, ${y - 40}px) scale(${clique != null ? .4 + 1.2 * (t - clique) / .45 : 0})`;
    }
    if (c.anima) c.anima(t, c);
  }
  for (const w of window.CORTINAS || []) { const p = lim((T - w.t) / .5); w.el.style.transform = `translateY(${p <= 0 || p >= 1 ? 100 : 100 - 200 * io(p)}%)`; }
};
window.medir = () => $$('[data-t]').filter((e) => getComputedStyle(e.closest('.cena') || e).visibility === 'visible' && +getComputedStyle(e).opacity > .05 && +getComputedStyle(e.closest('.cursor') || e).opacity > .05).flatMap((e) => {
  const alvo = e.classList.contains('tit') ? $$('.w', e).filter((w) => +w.style.opacity > .05) : [e];
  return alvo.map((x) => { const r = x.getBoundingClientRect(); return { txt: x.textContent.trim(), px: parseFloat(getComputedStyle(x).fontSize), x0: Math.round(r.left), x1: Math.round(r.right), y0: Math.round(r.top), y1: Math.round(r.bottom) }; });
});
window.pronto = Promise.all([...[500, 600, 700, 800].map((w) => document.fonts.load(`${w} 40px Onest`)), ...$$('img').map((i) => i.decode().catch(() => 0))]).then(() => seek(0));
