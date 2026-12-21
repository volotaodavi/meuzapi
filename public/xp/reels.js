// Gymates: feed em tela cheia, deslizando na vertical (um post por tela, como Reels/TikTok).
// Toque duplo curte (handler global do xp.js), botões de curtir/comentar/mensagem iguais ao feed. Carrega mais ao chegar no fim.
'use strict';

function slideReel(p) {
  const corpo = p.foto_id
    ? `<img class="reel-midia" src="/api/xp/fotos/${p.foto_id}" alt="Foto de ${esc(p.autor)}" decoding="async" data-duplo="${p.id}"><div class="coracao">${ICO.heart}</div>`
    : `<div class="reel-midia reel-cartao" data-duplo="${p.id}"><b>${esc(p.sessao?.nome || (p.refeicao ? 'Refeição' : 'Treino do dia'))}</b>${p.sessao ? `<span class="numero">${(p.sessao.volume || 0).toLocaleString('pt-BR')} kg</span><small>${p.sessao.series} séries · ${p.sessao.exercicios} exercícios</small>` : p.refeicao ? `<span class="numero">${p.refeicao.kcal} kcal</span>` : `<span class="numero">🔥</span>`}</div><div class="coracao">${ICO.heart}</div>`;
  return `<section class="reel">${corpo}
    <div class="reel-info"><button class="reel-autor" data-perfil="${p.autor_id}">${avatar(p.autor_id, p.autor)}<b>${esc(p.autor)}</b>${papelSelo(p.papel, p.verificado)}</button>${p.texto ? `<p>${esc(p.texto)}</p>` : ''}</div>
    <div class="reel-acoes">
      <button data-curtir="${p.id}" class="${p.curti ? 'curtido' : ''}" aria-label="Curtir">${ICO.heart}<small data-n="${p.id}" data-curto>${p.curtidas}</small></button>
      <button data-comentar="${p.id}" aria-label="Comentar">${ICO.com}<small>${p.comentarios}</small></button>
      ${p.autor_id === eu.id ? '' : `<button data-dm="${p.autor_id}" aria-label="Mensagem">${ICO.dm}</button>`}
    </div></section>`;
}

async function abrirReels() {
  document.querySelector('.reels')?.remove();
  const el = document.createElement('div');
  el.className = 'reels';
  el.innerHTML = `<button class="icone-btn fechar-reels" data-fechar-reels aria-label="Fechar">${ICO.fechar}</button><div class="reels-lista"><div class="vazio">Carregando...</div></div>`;
  document.body.append(el);
  const lista = el.querySelector('.reels-lista');
  let antes = null, fim = false, carregando = false, primeira = true;
  const mais = async () => {
    if (carregando || fim) return;
    carregando = true;
    try {
      const ps = await api(`/api/xp/feed?escopo=${escopoFeed}${antes ? `&antes=${antes}` : ''}`);
      if (primeira) { lista.innerHTML = ''; primeira = false; }
      if (ps.length < 20) fim = true;
      if (ps.length) antes = ps[ps.length - 1].id;
      lista.insertAdjacentHTML('beforeend', ps.map(slideReel).join(''));
      if (!lista.children.length) lista.innerHTML = '<div class="vazio"><b>Ninguém postou ainda</b>Toque no + e mostre seu treino.</div>';
    } finally { carregando = false; }
  };
  lista.addEventListener('scroll', () => { if (lista.scrollTop + lista.clientHeight * 2.5 > lista.scrollHeight) mais(); }, { passive: true });
  el.addEventListener('click', (e) => { if (e.target.closest('[data-fechar-reels]')) el.remove(); });
  await mais();
}
