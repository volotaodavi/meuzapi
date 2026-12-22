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

function linhaDuelo(d, curto) {
  const outro = d.eu_desafiante ? d.desafiado : d.desafiante;
  const vale = d.aposta ? `${d.aposta} XP apostados · leva ${d.premio}` : `vale +${d.premio} XP`;
  if (d.status === 'pendente') {
    return d.eu_desafiante
      ? (curto ? '' : `<div class="duelo"><span class="meio"><b>Esperando ${nomeCurto(outro)} aceitar</b><small>${esc(d.titulo)} · ${d.dias} dias · ${vale}</small></span></div>`)
      : `<div class="duelo novo"><span class="meio"><b>${nomeCurto(outro)} te desafiou</b><small>${esc(d.titulo)} · ${d.dias} dias · ${vale}</small></span><button class="btn sec peq" data-duelo="${d.id}" data-acao-duelo="recusar">Agora não</button><button class="btn peq" data-duelo="${d.id}" data-acao-duelo="aceitar">${d.aposta ? `Apostar ${d.aposta}` : 'Aceitar'}</button></div>`;
  }
  if (d.status === 'recusado') return '';
  const [meu, dele] = d.eu_desafiante ? d.placar : [d.placar[1], d.placar[0]];
  const und = d.tipo === 'volume' ? ' kg' : '';
  if (d.status === 'fim') {
    if (curto) return '';
    const r = !d.vencedor_id ? 'Empate' : d.vencedor_id === eu.id ? `Você venceu! +${d.premio} XP` : `${nomeCurto(outro)} venceu`;
    return `<div class="duelo"><span class="meio"><b>${r}</b><small>${meu}${und} x ${dele}${und} · ${esc(d.titulo)}</small></span>${d.vencedor_id === eu.id ? '' : `<button class="btn sec peq" data-desafiar="${d.eu_desafiante ? d.desafiado_id : d.desafiante_id}">Revanche</button>`}</div>`;
  }
  const na = meu > dele ? 'frente' : meu < dele ? 'atras' : '';
  return `<div class="duelo ${na}"><span class="meio"><b>Você ${meu}${und} x ${dele}${und} ${nomeCurto(outro)}</b><small>${d.faltam === 0 ? 'acaba hoje' : `faltam ${d.faltam + 1} dias`}${d.aposta ? ` · ${d.premio} XP em jogo` : ''}${na === 'atras' ? ' · dá pra virar!' : na === 'frente' ? ' · na frente' : ''}</small></span></div>`;
}

// Próxima coisa a fazer hoje: um botão só (o resto fica na folha de missões)
function proximaAcao(j) {
  const falta = j.missoes.find((m) => !m.feita);
  const ganho = 20 + Math.min(eu.sequencia, 6) * 5;
  if (falta?.id === 'treino') return `<button class="btn total grande" data-acao="treinei">${ICO.fogo} Treinei hoje <small>+${ganho} XP</small></button>`;
  if (falta?.id === 'post') return `<button class="btn total grande" data-acao="postar">${ICO.cam} Postar foto do treino <small>+10 XP</small></button>`;
  if (falta?.id === 'galera') return `<button class="btn total grande sec" data-jogo="galera">${ICO.heart} Curtir a galera <small>${falta.progresso}/${falta.meta}</small></button>`;
  if (j.bau.pronto && !j.bau.aberto) return '<button class="btn total grande ouro bau-pronto" data-jogo="bau">' + ICO.bau + ' Abrir baú surpresa <small>10 a 50 XP</small></button>';
  return `<div class="feito-hoje">${ICO.check} Dia completo${j.bau.xp ? ` · baú deu +${j.bau.xp} XP` : ''}. Volta amanhã!</div>`;
}

function painelHtml(j) {
  const feitas = j.missoes.filter((m) => m.feita).length;
  const pct = Math.round(((eu.xp - eu.inicio) / (eu.proximo - eu.inicio)) * 100);
  const vivos = j.duelos.map((d) => linhaDuelo(d, true)).filter(Boolean).slice(0, 2).join('');
  return `<section class="dia">
    <div class="dia-topo">
      <button class="fogo ${eu.treinou_hoje ? 'aceso' : ''}" data-jogo="sequencia" aria-label="Sequência">${ICO.fogo}<b>${eu.sequencia}</b></button>
      <button class="meio" data-ir="evolucao"><b>Nível ${eu.nivel}${j.liga ? ` · Liga ${esc(j.liga)}` : ''}</b><span class="barra nivel"><i style="--p:${Math.max(3, pct)}%"></i></span><small><span>${eu.xp - eu.inicio}/${eu.proximo - eu.inicio} XP</span><span>faltam ${eu.proximo - eu.xp} pro nível ${eu.nivel + 1}</span></small></button>
      <button class="missoes-btn ${j.bau.pronto && !j.bau.aberto ? 'pulsa' : ''}" data-jogo="missoes" aria-label="Missões do dia"><span>${j.bau.aberto || j.bau.pronto ? ICO.bau : ICO.cadeado}</span><small>${feitas}/3</small></button>
    </div>
    ${proximaAcao(j)}
    ${vivos ? `<div class="duelos">${vivos}</div>` : ''}
    <div id="ficha-hoje"></div>
  </section>`;
}

function folhaMissoes() {
  const j = jogo;
  const acao = { treino: '<button class="btn peq" data-acao="treinei">Treinei</button>', post: '<button class="btn sec peq" data-acao="postar">Postar</button>', galera: '<button class="btn sec peq" data-jogo="galera">Ver posts</button>' };
  const feitas = j.missoes.filter((m) => m.feita).length;
  const bau = j.bau.aberto ? `<div class="bau aberto">${ICO.bau} <span class="meio"><b>Baú de hoje: +${j.bau.xp} XP</b><small>Amanhã tem outro. Quanto vem é surpresa.</small></span></div>`
    : j.bau.pronto ? '<button class="bau pronto" data-jogo="bau">' + ICO.bau + ' <span class="meio"><b>Abrir o baú surpresa</b><small>De 10 a 50 XP</small></span></button>'
    : `<div class="bau">${ICO.cadeado} <span class="meio"><b>Baú surpresa</b><small>Complete as 3 missões (${feitas}/3) para abrir</small></span></div>`;
  folha(`<h2>Missões de hoje</h2>
    <ol class="missoes">${j.missoes.map((m) => `<li class="${m.feita ? 'feita' : ''}"><span class="marca">${m.feita ? ICO.check : ''}</span><span class="meio">${esc(m.nome)}${m.meta && !m.feita ? ` <small>${m.progresso}/${m.meta}</small>` : ''}</span>${m.feita ? '' : acao[m.id]}</li>`).join('')}</ol>
    ${bau}
    <h3 style="margin:6px 0 0;font-size:15px">Duelos</h3>
    ${j.duelos.map((d) => linhaDuelo(d, false)).filter(Boolean).join('') || '<p style="margin:0;color:var(--suave)">Abra o perfil de alguém da academia e toque em Desafiar. Dá pra apostar XP.</p>'}`);
}

async function pintarDia() {
  if (!$('#seu-dia')) return;
  const j = await api('/api/xp/jogo', { aoVivo: true }).catch(() => null);
  const box = $('#seu-dia');
  if (!j || !box) return;
  jogo = j;
  box.innerHTML = painelHtml(j);
  if (eu.papel === 'aluno') pintarFichaHoje();
  pintarExtra().catch(() => {});
  if (j.volta) { await carregarEu(); festa(j.volta, 'Bônus de volta! Bom te ver de novo'); }
}

// ---------- Desafiar (do perfil) ----------
async function desafiar(alvoId) {
  const j = await api('/api/xp/jogo', { aoVivo: true }); // saldo de XP sempre atual
  const p = await api(`/api/xp/perfil/${alvoId}`);
  const escolha = { tipo: 'treinos', dias: 7, aposta: 0 };
  const f = folha(`<h2>Desafiar ${nomeCurto(p.nome)}</h2>
    <p style="margin:0;color:var(--suave)">Quem ganhar leva +50 XP e o XP apostado do outro. Empate devolve a aposta.</p>
    <div class="lista" style="flex:none">${Object.entries(j.tipos).map(([k, t]) => `<button class="item" data-tipo-duelo="${k}" aria-pressed="${k === escolha.tipo}"><span class="meio"><b>${esc(t)}</b></span></button>`).join('')}</div>
    <div class="pilulas" role="group" aria-label="Duração">${j.dias.map((d) => `<button data-dias-duelo="${d}" aria-pressed="${d === escolha.dias}">${d} dias</button>`).join('')}</div>
    <b style="font-size:14px">Apostar XP <small style="color:var(--suave);font-weight:400">(você tem ${j.saldo})</small></b>
    <div class="pilulas" role="group" aria-label="Aposta">${j.apostas.map((v) => `<button data-aposta="${v}" aria-pressed="${v === 0}" ${v > j.saldo ? 'disabled' : ''}>${v ? `${v} XP` : 'Sem aposta'}</button>`).join('')}</div>
    <button class="btn total" data-enviar-duelo>Mandar desafio</button>`);
  f.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.tipoDuelo) { escolha.tipo = b.dataset.tipoDuelo; f.querySelectorAll('[data-tipo-duelo]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }
    if (b.dataset.diasDuelo) { escolha.dias = Number(b.dataset.diasDuelo); f.querySelectorAll('[data-dias-duelo]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }
    if (b.dataset.aposta) { escolha.aposta = Number(b.dataset.aposta); f.querySelectorAll('[data-aposta]').forEach((x) => x.setAttribute('aria-pressed', x === b)); f.querySelector('[data-enviar-duelo]').textContent = escolha.aposta ? `Desafiar valendo ${escolha.aposta} XP` : 'Mandar desafio'; }
    if (b.dataset.enviarDuelo !== undefined) {
      b.disabled = true;
      try { await api('/api/xp/duelos', { method: 'POST', body: { alvo_id: alvoId, ...escolha } }); f.remove(); toast(`Desafio enviado para ${p.nome.split(' ')[0]}`); }
      catch (err) { toast(err.message); b.disabled = false; }
    }
  });
}

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-jogo],[data-acao-duelo],[data-desafiar]');
  if (!b) return;
  const d = b.dataset;
  try {
    if (d.jogo === 'galera') { document.querySelector('.fundo-folha')?.remove(); const pst = document.querySelector('#posts .post'); if (pst) pst.scrollIntoView({ behavior: 'smooth' }); else location.hash = '#feed'; }
    else if (d.jogo === 'missoes') folhaMissoes();
    else if (d.jogo === 'escolher-rival') await escolherRival();
    else if (d.jogo === 'sequencia') toast(eu.sequencia ? `🔥 ${eu.sequencia} ${eu.sequencia === 1 ? 'dia seguido' : 'dias seguidos'}${eu.escudos ? ` · 🛡️ ${eu.escudos} ${eu.escudos === 1 ? 'escudo guardado' : 'escudos guardados'}` : ' · a cada 7 dias você ganha um escudo'}` : 'Treine hoje pra acender o fogo 🔥');
    else if (d.jogo === 'bau') {
      b.disabled = true;
      b.classList.add('abrindo');
      document.querySelector('.fundo-folha')?.remove();
      const r = await api('/api/xp/jogo/bau', { method: 'POST' });
      await carregarEu();
      festa(r.xp, r.dobro_ate ? 'Baú aberto! XP em dobro por 15 min ⚡' : 'Baú aberto!');
      await pintarDia();
    } else if (d.acaoDuelo) {
      b.disabled = true;
      await api(`/api/xp/duelos/${d.duelo}/${d.acaoDuelo}`, { method: 'POST' });
      document.querySelector('.fundo-folha')?.remove();
      if (d.acaoDuelo === 'aceitar') { await carregarEu(); festa(0, 'Duelo valendo! Começou hoje'); }
      await pintarDia();
    } else if (d.desafiar) { document.querySelector('.fundo-folha')?.remove(); await desafiar(Number(d.desafiar)); }
  } catch (err) { toast(err.message); b.disabled = false; }
});

// ---------- Aba Treino: tudo do dia num lugar só ----------
async function telaTreino() {
  if (eu.papel === 'academia') { view.innerHTML = '<h2 class="titulo-sec">Aulas da semana</h2><div id="sec" class="pilha"></div>'; return telaAulas(); }
  const linha = (attr, ico, nome, sub) => `<button class="item" ${attr}><span class="ico-linha">${ico}</span><span class="meio"><b>${nome}</b><small>${sub}</small></span>${ICO.seta}</button>`;
  view.innerHTML = `<div id="seu-dia"><section class="dia esqueleto"></section></div>
    <div class="lista linhas">
      ${linha('data-jogo="escolher-rival"', ICO.duelo, 'Desafiar alguém', '1 contra 1, valendo XP')}
      ${linha('data-ir="aulas"', ICO.cal, 'Aulas da semana', 'Veja quem vai e marque presença')}
      ${linha('data-ir="comida"', ICO.prato, 'Comida de hoje', 'Registre as refeições')}
      ${linha('data-ir="evolucao"', ICO.trofeu, 'Sua evolução', 'Nível, recordes e histórico')}
    </div><div id="dz-extra" class="pilha"></div>`;
  await pintarDia();
  pintarExtra().catch(() => {});
}

// Escolher quem desafiar sem precisar caçar o perfil
async function escolherRival() {
  const f = folha(`<h2>Desafiar alguém</h2><label class="busca">${ICO.lupa}<input id="rival-q" type="search" placeholder="Nome de alguém da academia" autocomplete="off" aria-label="Buscar pessoa"></label><div class="lista" id="rival-lista"><div class="vazio">Carregando...</div></div>`);
  pessoasCache ??= await api('/api/xp/pessoas');
  const gente = pessoasCache.filter((p) => p.id !== eu.id && p.papel !== 'academia');
  const pinta = (q = '') => {
    const achados = gente.filter((p) => semAcento(p.nome).includes(semAcento(q))).slice(0, 40);
    $('#rival-lista', f).innerHTML = achados.map((p) => `<button class="item" data-desafiar="${p.id}">${avatar(p.id, p.nome)}<span class="meio"><b>${esc(p.nome)}</b></span>${ICO.seta}</button>`).join('') || '<div class="vazio">Ninguém com esse nome</div>';
  };
  pinta();
  $('#rival-q', f).addEventListener('input', (e) => pinta(e.target.value.trim()));
}
