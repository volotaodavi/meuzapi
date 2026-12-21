// Gymates social: retrospectiva do ano (stories em tela cheia + card 1080x1920 para o Instagram),
// notas acima da foto, desafios da academia, parceiros e destaque. Usa api, esc, toast, $, eu, avatar, folha do resto do app.
'use strict';

const SO_MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const soN = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR');
const soPl = (n, um, varios) => `${soN(n)} ${Math.round(n) === 1 ? um : varios}`;
const soTemporada = () => { const m = new Date().getMonth(); return m === 11 || m === 0; };

// ---------- Retrospectiva ----------
async function cardRetro() {
  if (!soTemporada() || eu.papel === 'academia') return '';
  const ano = new Date().getMonth() === 0 ? new Date().getFullYear() - 1 : new Date().getFullYear();
  return `<button class="dz-card so-retro-card" data-so-retro><span class="so-retro-ano">${ano}</span><span class="meio"><b>Sua retrospectiva ${ano} chegou</b><small>Seus treinos, recordes e sequência do ano. Pronta pro story.</small></span></button>`;
}

function soSlides(r) {
  const pr = esc(String(r.nome || '').split(' ')[0]);
  if (!r.treinos) {
    return [`<h4>${r.ano}</h4><h2>${pr}, seu ano na Gymates começa agora</h2><p>Marque o primeiro treino e ele já entra na sua retrospectiva.</p>`];
  }
  const s = [
    `<h4>Retrospectiva ${r.ano}</h4><h2>${pr}, olha o que você construiu</h2><p>Cada número aqui é um dia que você escolheu treinar.</p>`,
    `<h4>Treinos no ano</h4><div class="so-big" data-conta="${r.treinos}">0</div><p class="so-sub">${r.treinos === 1 ? 'treino' : 'treinos'}</p><p>${r.horas ? `${soN(r.horas)} horas de treino registradas` : `${soN(r.xp)} XP conquistados`}</p>`,
    `<h4>Maior sequência</h4><div class="so-big fogo" data-conta="${r.maior_sequencia}" data-suf="${r.maior_sequencia === 1 ? ' dia' : ' dias'}">0</div><p>Dias seguidos sem largar.</p>`,
  ];
  if (r.kg) s.push(`<h4>Peso levantado</h4><div class="so-big" data-conta="${r.kg}" data-suf=" kg">0</div><p>${r.kg >= 1000 ? `Como erguer ${soN(r.kg / 1000)} ${r.kg >= 2000 ? 'carros' : 'carro'} de 1 tonelada.` : `Em ${soN(r.series)} séries.`}</p>`);
  if (r.favorito || r.mes_forte) s.push(`<h4>Seu jeito de treinar</h4>${r.favorito ? `<h2>${esc(r.favorito.nome)}</h2><p>Seu exercício favorito: ${soN(r.favorito.series)} séries.</p>` : ''}${r.mes_forte ? `<p class="so-mes">Mês mais forte: <b>${SO_MESES[r.mes_forte.mes - 1]}</b>, ${r.mes_forte.treinos} treinos.</p>` : ''}`);
  s.push(`<h4>Na galera</h4><div class="so-grade">
    ${r.posicao ? `<div><b data-conta="${r.posicao.lugar}" data-suf="º">0</b><span>de ${r.posicao.de} na academia</span></div>` : ''}
    <div><b data-conta="${r.recordes}">0</b><span>recordes</span></div>
    <div><b data-conta="${r.posts}">0</b><span>posts</span></div>
    <div><b data-conta="${r.curtidas}">0</b><span>curtidas recebidas</span></div></div>`);
  s.push(`<h4>${r.ano} fechado</h4><canvas class="so-prev" aria-label="Card da retrospectiva"></canvas><div class="so-botoes"><button class="btn" data-so-share>Postar no story</button><button class="btn sec" data-so-baixar>Baixar</button></div>`);
  return s;
}

// Card 1080x1920 para o story do Instagram, com a marca e o @ do aluno
function soDesenharRetro(c, r) {
  const W = 1080, H = 1920; c.width = W; c.height = H;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#04140A'); bg.addColorStop(0.55, '#0B0B0B'); bg.addColorStop(1, '#1F1606');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const F = 'Oxanium, sans-serif';
  const t = (s, x, y, tam, cor = '#fff', peso = 600, al = 'center') => { g.font = `${peso} ${tam}px ${F}`; g.fillStyle = cor; g.textAlign = al; g.fillText(s, x, y, W - 140); };
  // Marca: dois anéis (verde e dourado) + nome
  g.lineWidth = 16; g.strokeStyle = '#22C55E'; g.beginPath(); g.arc(398, 180, 38, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = '#F5B83D'; g.beginPath(); g.arc(452, 180, 38, 0, Math.PI * 2); g.stroke();
  t('gymates', 520, 205, 78, '#fff', 700, 'left');
  t(`MEU ${r.ano}`, W / 2, 380, 64, '#F5B83D', 700);
  t(soN(r.treinos), W / 2, 640, 260, '#fff', 800);
  t(r.treinos === 1 ? 'treino' : 'treinos', W / 2, 720, 56, '#D4D4D4', 400);
  const it = [[soPl(r.maior_sequencia, 'dia', 'dias'), 'maior sequência'], [r.kg ? `${soN(r.kg)} kg` : `${soN(r.xp)} XP`, r.kg ? 'levantados' : 'conquistados'],
    [soN(r.recordes), r.recordes === 1 ? 'recorde' : 'recordes'], [r.posicao ? `${r.posicao.lugar}º de ${r.posicao.de}` : soN(r.posts), r.posicao ? 'na academia' : r.posts === 1 ? 'post' : 'posts']];
  it.forEach(([v, l], i) => {
    const x = i % 2 ? 790 : 290, y = 960 + Math.floor(i / 2) * 260;
    g.fillStyle = 'rgba(255,255,255,.06)'; g.beginPath(); g.roundRect(x - 230, y - 120, 460, 220, 36); g.fill();
    t(v, x, y, 70, i === 0 ? '#FF7A1A' : '#fff', 700); t(l, x, y + 62, 38, '#A3A3A3', 400);
  });
  if (r.favorito) { t('exercício favorito', W / 2, 1520, 38, '#A3A3A3', 400); t(r.favorito.nome, W / 2, 1590, 62, '#4ADE80', 700); }
  t(r.usuario ? `@${r.usuario}` : String(r.nome || ''), W / 2, 1760, 46, '#fff', 500);
  t('Cada treino vale ponto · Gymates', W / 2, 1830, 34, '#737373', 400);
}

async function abrirRetro() {
  const r = await api('/api/xp/retro', { aoVivo: true }).catch((e) => { toast(e.message); return null; });
  if (!r) return;
  const slides = soSlides(r);
  const el = document.createElement('div');
  el.className = 'so-rt';
  el.innerHTML = `<div class="so-barras">${slides.map(() => '<i><b></b></i>').join('')}</div>
    <button class="icone-btn dz-x" data-so-fechar aria-label="Fechar">${ICO.fechar}</button>
    <div class="so-palco"></div><div class="so-toque so-esq"></div><div class="so-toque so-dir"></div>`;
  document.body.append(el);
  let i = -1, tm = null;
  const palco = el.querySelector('.so-palco'), barras = [...el.querySelectorAll('.so-barras b')];
  const ir = (n) => {
    if (n < 0) n = 0;
    if (n >= slides.length) return; // último fica parado com os botões
    i = n; clearTimeout(tm);
    barras.forEach((b, k) => { b.style.transition = 'none'; b.style.width = k < i ? '100%' : '0%'; });
    palco.innerHTML = `<div class="so-slide">${slides[i]}</div>`;
    palco.querySelectorAll('[data-conta]').forEach((x) => { x.dataset.atraso = 250; contar(x); });
    const prev = palco.querySelector('.so-prev');
    if (prev) { soDesenharRetro(prev, r); const c = document.createElement('div'); c.className = 'dz-confete'; el.append(c); confete(c); }
    if (i < slides.length - 1) {
      requestAnimationFrame(() => { barras[i].style.transition = 'width 5s linear'; barras[i].style.width = '100%'; });
      tm = setTimeout(() => ir(i + 1), 5000);
    } else barras[i].style.width = '100%';
  };
  const fechar = () => { clearTimeout(tm); el.remove(); };
  const arquivo = async () => { const c = document.createElement('canvas'); soDesenharRetro(c, r); return new File([await new Promise((ok) => c.toBlob(ok, 'image/png'))], `gymates-${r.ano}.png`, { type: 'image/png' }); };
  const salvar = (f) => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: f.name }); a.click(); };
  el.addEventListener('click', async (e) => {
    if (e.target.closest('[data-so-fechar]')) return fechar();
    if (e.target.closest('[data-so-share]')) {
      const f = await arquivo();
      if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }).catch(() => {});
      else { salvar(f); toast('Card salvo. Poste no story do Instagram.'); }
      return;
    }
    if (e.target.closest('[data-so-baixar]')) { salvar(await arquivo()); return toast('Card salvo no aparelho.'); }
    if (e.target.closest('.so-esq')) return ir(i - 1);
    if (e.target.closest('.so-dir')) return ir(i + 1);
  });
  ir(0);
}

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-so-retro]')) abrirRetro();
});
