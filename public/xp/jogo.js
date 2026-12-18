// Gymates: painel "Seu dia" (tudo do dia num lugar só), baú surpresa, duelos 1x1 e comemoração de XP.
// Usa api, esc, folha, toast, $, eu, ICO, carregarEu do xp.js e pintarFichaHoje do ficha.js.
'use strict';

// ---------- Comemoração: confete + número grande + vibração curta ----------
function festa(xp, titulo) {
  if (!xp && !titulo) return;
  try { navigator.vibrate?.([25, 40, 25]); } catch {}
  const el = document.createElement('div');
  el.className = 'festa';
  el.innerHTML = `<canvas></canvas><div class="festa-txt">${xp ? `<b>+${xp} XP</b>` : ''}${titulo ? `<span>${esc(titulo)}</span>` : ''}</div>`;
  document.body.append(el);
  const cv = el.querySelector('canvas'), cx = cv.getContext('2d'), w = (cv.width = innerWidth), h = (cv.height = innerHeight);
  const cores = ['#22C55E', '#4ADE80', '#A3E635', '#F5B83D', '#FFFFFF'];
  const ps = Array.from({ length: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 90 }, () => ({
    x: w / 2, y: h * 0.42, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 15 - 4, r: Math.random() * 6 + 3, c: cores[(Math.random() * 5) | 0], g: Math.random() * 6,
  }));
  let t = 0;
  (function quadro() {
    cx.clearRect(0, 0, w, h);
    for (const p of ps) { p.x += p.vx; p.y += p.vy; p.vy += 0.45; p.g += 0.2; cx.fillStyle = p.c; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.g); cx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 1.6); cx.restore(); }
    if (++t < 80) requestAnimationFrame(quadro);
  })();
  setTimeout(() => el.remove(), 1700);
}

// ---------- Painel "Seu dia" ----------
let jogo = null;
const nomeCurto = (n) => esc(String(n || '').split(' ')[0]);

function linhaDuelo(d) {
  const outro = d.eu_desafiante ? d.desafiado : d.desafiante;
  if (d.status === 'pendente') {
    return d.eu_desafiante
      ? `<div class="duelo"><span class="meio"><b>Esperando ${nomeCurto(outro)} aceitar</b><small>${esc(d.titulo)} · ${d.dias} dias</small></span></div>`
      : `<div class="duelo novo"><span class="meio"><b>${nomeCurto(outro)} te desafiou ⚔️</b><small>${esc(d.titulo)} · ${d.dias} dias · vale +50 XP</small></span><button class="btn sec peq" data-duelo="${d.id}" data-acao-duelo="recusar">Agora não</button><button class="btn peq" data-duelo="${d.id}" data-acao-duelo="aceitar">Aceitar</button></div>`;
  }
  if (d.status === 'recusado') return '';
  const [meu, dele] = d.eu_desafiante ? d.placar : [d.placar[1], d.placar[0]];
  const und = d.tipo === 'volume' ? ' kg' : '';
  if (d.status === 'fim') {
    const r = !d.vencedor_id ? 'Empate' : d.vencedor_id === eu.id ? 'Você venceu! +50 XP' : `${nomeCurto(outro)} venceu`;
    return `<div class="duelo"><span class="meio"><b>${r}</b><small>${meu}${und} x ${dele}${und} · ${esc(d.titulo)}</small></span>${d.vencedor_id === eu.id ? '' : `<button class="btn sec peq" data-desafiar="${d.eu_desafiante ? d.desafiado_id : d.desafiante_id}">Revanche</button>`}</div>`;
  }
  const na = meu > dele ? 'frente' : meu < dele ? 'atras' : '';
  return `<div class="duelo ${na}"><span class="meio"><b>Você ${meu}${und} x ${dele}${und} ${nomeCurto(outro)}</b><small>${esc(d.titulo)} · ${d.faltam === 0 ? 'acaba hoje' : `faltam ${d.faltam + 1} dias`}${na === 'atras' ? ' · dá pra virar!' : na === 'frente' ? ' · você está na frente' : ''}</small></span></div>`;
}

function painelHtml(j) {
  const feitas = j.missoes.filter((m) => m.feita).length;
  const acao = { treino: '<button class="btn peq" data-acao="treinei">Treinei</button>', post: '<button class="btn sec peq" data-acao="postar">Postar</button>', galera: '<button class="btn sec peq" data-jogo="galera">Ver posts</button>' };
  const bau = j.bau.aberto ? `<div class="bau aberto">🎁 <span class="meio"><b>Baú de hoje: +${j.bau.xp} XP</b><small>Amanhã tem outro. Quanto vem é surpresa.</small></span></div>`
    : j.bau.pronto ? '<button class="bau pronto" data-jogo="bau">🎁 <span class="meio"><b>Abrir o baú surpresa!</b><small>De 10 a 50 XP</small></span></button>'
    : `<div class="bau">🔒 <span class="meio"><b>Baú surpresa</b><small>Complete as 3 missões (${feitas}/3) para abrir</small></span></div>`;
  return `<section class="dia">
    <header><b>Seu dia</b><span>${eu.sequencia ? `${ICO.fogo} ${eu.sequencia} · ` : ''}Nível ${eu.nivel}</span></header>
    <div class="barra"><i style="width:${Math.round(((eu.xp - eu.inicio) / (eu.proximo - eu.inicio)) * 100)}%"></i></div>
    <ol class="missoes">${j.missoes.map((m) => `<li class="${m.feita ? 'feita' : ''}"><span class="marca">${m.feita ? ICO.check : ''}</span><span class="meio">${esc(m.nome)}${m.meta && !m.feita ? ` <small>${m.progresso}/${m.meta}</small>` : ''}</span>${m.feita ? '' : acao[m.id]}</li>`).join('')}</ol>
    ${bau}
    <div id="ficha-hoje"></div>
    ${j.duelos.length ? `<div class="duelos">${j.duelos.map(linhaDuelo).join('')}</div>` : '<button class="duelo convite" data-ir="ranking"><span class="meio"><b>⚔️ Desafie alguém da academia</b><small>Abra o perfil de quem você quer desafiar e toque em Desafiar</small></span></button>'}
    <button class="link-evo" data-ir="evolucao">${ICO.halter} Minha evolução</button>
  </section>`;
}

async function pintarDia() {
  if (!$('#seu-dia')) return;
  const j = await api('/api/xp/jogo', { aoVivo: true }).catch(() => null);
  const box = $('#seu-dia');
  if (!j || !box) return;
  jogo = j;
  box.innerHTML = painelHtml(j);
  if (eu.papel === 'aluno') pintarFichaHoje();
  if (j.volta) { await carregarEu(); festa(j.volta, 'Bônus de volta! Bom te ver de novo'); }
}

// ---------- Desafiar (do perfil) ----------
async function desafiar(alvoId) {
  const j = jogo || (await api('/api/xp/jogo', { aoVivo: true }));
  const p = await api(`/api/xp/perfil/${alvoId}`);
  const escolha = { tipo: 'treinos', dias: 7 };
  const f = folha(`<h2>Desafiar ${nomeCurto(p.nome)} ⚔️</h2>
    <p style="margin:0;color:var(--suave)">Quem ganhar leva +50 XP. ${nomeCurto(p.nome)} recebe o convite na hora.</p>
    <div class="lista" style="flex:none">${Object.entries(j.tipos).map(([k, t]) => `<button class="item" data-tipo-duelo="${k}" aria-pressed="${k === escolha.tipo}"><span class="meio"><b>${esc(t)}</b></span></button>`).join('')}</div>
    <div class="pilulas" role="group" aria-label="Duração">${j.dias.map((d) => `<button data-dias-duelo="${d}" aria-pressed="${d === escolha.dias}">${d} dias</button>`).join('')}</div>
    <button class="btn total" data-enviar-duelo>Mandar desafio</button>`);
  f.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.tipoDuelo) { escolha.tipo = b.dataset.tipoDuelo; f.querySelectorAll('[data-tipo-duelo]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }
    if (b.dataset.diasDuelo) { escolha.dias = Number(b.dataset.diasDuelo); f.querySelectorAll('[data-dias-duelo]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }
    if (b.dataset.enviarDuelo !== undefined) {
      b.disabled = true;
      try { await api('/api/xp/duelos', { method: 'POST', body: { alvo_id: alvoId, ...escolha } }); f.remove(); toast(`Desafio enviado para ${p.nome.split(' ')[0]} ⚔️`); }
      catch (err) { toast(err.message); b.disabled = false; }
    }
  });
}

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-jogo],[data-acao-duelo],[data-desafiar]');
  if (!b) return;
  const d = b.dataset;
  try {
    if (d.jogo === 'galera') document.querySelector('#posts .post')?.scrollIntoView({ behavior: 'smooth' });
    else if (d.jogo === 'bau') {
      b.disabled = true;
      b.classList.add('abrindo');
      const r = await api('/api/xp/jogo/bau', { method: 'POST' });
      await carregarEu();
      festa(r.xp, 'Baú aberto!');
      await pintarDia();
    } else if (d.acaoDuelo) {
      b.disabled = true;
      await api(`/api/xp/duelos/${d.duelo}/${d.acaoDuelo}`, { method: 'POST' });
      if (d.acaoDuelo === 'aceitar') festa(0, 'Duelo valendo! Começou hoje');
      await pintarDia();
    } else if (d.desafiar) { document.querySelector('.fundo-folha')?.remove(); await desafiar(Number(d.desafiar)); }
  } catch (err) { toast(err.message); b.disabled = false; }
});
