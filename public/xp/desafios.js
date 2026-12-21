// Gymates: desafios com hashtag da academia (card no Seu dia, tela do desafio com ranking e posts),
// "Aceito o desafio" (post-resposta com o original junto) e parceiros de treino (lista curta, só você vê).
// Usa api, esc, toast, $, eu, avatar, folha, primeiro, postHtml, postar, ICO do resto do app.
'use strict';

let DSF_LISTA = [];
const dsfData = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
const dsfPrazo = (d) => (d.em_breve ? `começa ${dsfData(d.inicio)}` : !d.ativo ? `terminou ${dsfData(d.fim)}` : d.faltam === 0 ? 'último dia' : d.faltam === 1 ? 'falta 1 dia' : `faltam ${d.faltam} dias`);
const dsfGente = (n) => (n ? `${n} ${n === 1 ? 'pessoa' : 'pessoas'} no desafio` : 'Seja o primeiro');

// ---------- Card no Seu dia ----------
async function dsfCard() {
  DSF_LISTA = await api('/api/xp/desafios', { aoVivo: true }).catch(() => []);
  return DSF_LISTA.slice(0, 2).map((d) => `<button class="dz-card dsf-card" data-dsf="${d.id}"><span class="dsf-tag">#${esc(d.hashtag)}</span>
    <span class="meio"><b>${esc(d.nome)}</b><small>${dsfPrazo(d)} · ${dsfGente(d.participantes)}</small></span><span class="dsf-ir">${d.ativo ? 'Entrar' : 'Ver'}</span></button>`).join('');
}

// ---------- Tela do desafio: ranking e posts marcados ----------
async function dsfAbrir(id) {
  document.querySelectorAll('.dsf-folha').forEach((x) => x.closest('.fundo-folha')?.remove());
  const d = await api(`/api/xp/desafios/${id}`, { aoVivo: true });
  const f = folha(`<div class="dsf-folha"><div class="dsf-topo"><span class="dsf-tag grande">#${esc(d.hashtag)}</span><h2>${esc(d.nome)}</h2>
      ${d.descricao ? `<p>${esc(d.descricao)}</p>` : ''}<small>${dsfData(d.inicio)} a ${dsfData(d.fim)} · ${dsfPrazo(d)} · ${d.posts} ${d.posts === 1 ? 'post' : 'posts'}</small></div>
    ${d.ativo && eu.papel !== 'academia' ? `<button class="btn total" data-dsf-postar="${d.id}">${ICO.cam} Postar com #${esc(d.hashtag)}</button>` : ''}
    <div class="abas" id="dsf-abas"><button data-dsf-aba="ranking" aria-pressed="true">Ranking</button><button data-dsf-aba="posts" aria-pressed="false">Posts</button></div>
    <div id="dsf-corpo"></div></div>`);
  f.querySelector('.folha').classList.add('dsf-folha-larga');
  const corpo = $('#dsf-corpo', f);
  const ranking = () => {
    corpo.innerHTML = d.ranking.length ? `<p class="dsf-regra">Conta 1 ponto por dia com post marcado. Empate: mais treinos no período.</p><div class="lista">${d.ranking.map((x, i) => `<button class="item dsf-linha ${x.id === eu.id ? 'eu' : ''}" data-perfil="${x.id}">
        <span class="dsf-pos">${i + 1}º</span>${avatar(x.id, x.nome)}<span class="meio"><b>${x.id === eu.id ? 'Você' : esc(x.nome)}</b><small>${x.dias} ${x.dias === 1 ? 'dia com post' : 'dias com post'} · ${x.treinos} ${x.treinos === 1 ? 'treino' : 'treinos'}</small></span></button>`).join('')}</div>`
      : '<div class="vazio"><b>Ninguém postou ainda</b>Marque o desafio ao postar e apareça aqui.</div>';
  };
  const posts = async () => {
    corpo.innerHTML = '<div class="vazio">Carregando...</div>';
    const ps = await api(`/api/xp/feed?desafio=${d.id}`, { aoVivo: true });
    corpo.innerHTML = ps.length ? ps.map(postHtml).join('') : '<div class="vazio"><b>Nenhum post ainda</b>Seja o primeiro a postar com a hashtag.</div>';
  };
  ranking();
  f.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-dsf-aba]');
    if (a) {
      $('#dsf-abas', f).querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === a));
      if (a.dataset.dsfAba === 'posts') await posts().catch((err) => toast(err.message)); else ranking();
    }
    if (e.target.closest('[data-dsf-postar]')) { f.remove(); postar(null, null, null, { desafio: d.id }); }
  });
}

// ---------- No post: original da resposta, hashtag e botão "Aceito o desafio" ----------
function dsfMini(o) {
  return `<button class="dsf-mini" data-notif-post="${o.id}">${o.foto_id ? `<img src="/api/xp/fotos/${o.foto_id}" alt="" loading="lazy">` : `<span class="dsf-mini-ico">${ICO.halter}</span>`}
    <span class="meio"><small>Desafio de</small><b>${esc(o.autor)}</b>${o.sessao || o.texto ? `<small>${esc(o.sessao || o.texto)}</small>` : ''}</span></button>`;
}
// Original e resposta lado a lado (quando os dois têm foto)
function dsfLado(p) {
  const o = p.resposta;
  return `<div class="midia dsf-lado"><button class="dsf-lado-orig" data-notif-post="${o.id}"><img src="/api/xp/fotos/${o.foto_id}" alt="Treino de ${esc(o.autor)}" loading="lazy"><span>${primeiro(o.autor)}</span></button>
    <div class="dsf-lado-resp"><img class="foto" src="/api/xp/fotos/${p.foto_id}" alt="Foto de ${esc(p.autor)}" loading="lazy" decoding="async" data-duplo="${p.id}"><div class="coracao">${ICO.heart}</div><span>${primeiro(p.autor)}</span></div></div>`;
}
function dsfNoPost(p) {
  const lado = p.foto_id && p.resposta?.foto_id;
  const resp = p.resposta ? `<div class="dsf-aceitou">🤝 Aceitou o desafio de <button class="link" data-perfil="${p.resposta.autor_id}">${esc(p.resposta.autor)}</button></div>${lado ? '' : dsfMini(p.resposta)}`
    : p.resposta_de ? '<div class="dsf-aceitou">🤝 Aceitou um desafio</div>' : '';
  const tag = p.hashtag ? `<button class="dsf-tag-link" data-dsf="${p.desafio_id}">#${esc(p.hashtag)}</button>` : '';
  return resp || tag ? `<div class="dsf-no-post">${resp}${tag}</div>` : '';
}
const dsfBotaoAceito = (p) => ((p.treino || p.sessao_id) && p.autor_id !== eu.id && eu.papel !== 'academia'
  ? `<button class="dsf-aceito" data-dsf-aceito="${p.id}">Aceito o desafio</button>` : '');

// No postar: resposta vinculada e escolha do desafio (chips dos desafios valendo hoje)
async function dsfCampoPostar(box, opc) {
  const o = opc.resposta;
  if (o) box.insertAdjacentHTML('beforeend', `<div class="dsf-respondendo"><small>Você aceitou o desafio. O treino de ${primeiro(o.autor)} vai junto no seu post.</small>${dsfMini(o)}</div>`);
  const ds = (await api('/api/xp/desafios').catch(() => [])).filter((d) => d.ativo);
  if (!ds.length) return;
  if (opc.desafio && ds.some((d) => d.id === opc.desafio)) box.dataset.desafio = opc.desafio;
  box.insertAdjacentHTML('beforeend', `<b>Desafio da academia</b><div class="dsf-chips" role="group" aria-label="Desafio">${ds.map((d) => `<button type="button" class="dz-chip" data-dsf-chip="${d.id}" aria-pressed="${String(d.id) === String(box.dataset.desafio)}">#${esc(d.hashtag)}</button>`).join('')}</div>`);
  box.onclick = (e) => {
    const b = e.target.closest('[data-dsf-chip]');
    if (!b) return;
    const on = b.getAttribute('aria-pressed') !== 'true';
    box.querySelectorAll('[data-dsf-chip]').forEach((x) => x.setAttribute('aria-pressed', String(on && x === b)));
    box.dataset.desafio = on ? b.dataset.dsfChip : '';
  };
}

async function dsfAceitar(id) {
  const p = await api(`/api/xp/posts/${id}`);
  document.querySelectorAll('.fundo-folha').forEach((x) => x.remove());
  postar(null, null, null, { resposta: { id: p.id, autor_id: p.autor_id, autor: p.autor, foto_id: p.foto_id, texto: p.texto, sessao: p.sessao?.nome } });
}

// ---------- Parceiros de treino ----------
const dsfBotaoParceiro = (p) => `<button class="btn sec peq" data-dsf-parceiro="${p.id}" data-dsf-on="${p.meu_parceiro ? 1 : 0}">${p.meu_parceiro ? '✓ Parceiro de treino' : '+ Parceiro de treino'}</button>`;
const dsfBotaoMeus = () => '<button class="btn sec peq" data-dsf-meus>Parceiros</button>';

async function dsfParceiro(b) {
  const on = b.dataset.dsfOn === '1';
  b.disabled = true;
  try {
    const r = await api(`/api/xp/parceiros/${b.dataset.dsfParceiro}`, { method: 'POST', body: { parceiro: !on } });
    if (perfilAtual?.p) perfilAtual.p.meu_parceiro = r.parceiro;
    b.outerHTML = dsfBotaoParceiro({ id: b.dataset.dsfParceiro, meu_parceiro: r.parceiro });
    toast(r.parceiro ? `Parceiro de treino adicionado (${r.total} de ${r.max}). Só você vê essa lista.` : 'Tirei dos seus parceiros');
  } catch (err) { toast(err.message); b.disabled = false; }
}

async function dsfMeus() {
  const f = folha(`<h2>Parceiros de treino</h2><p style="margin:0;color:var(--suave)">Até 10 pessoas. Quando você posta para "Parceiros", só elas veem. Só você vê essa lista e ninguém é avisado.</p><div class="lista" id="dsf-meus"><div class="vazio">Carregando...</div></div>`);
  const pintar = async () => {
    const ps = await api('/api/xp/parceiros', { aoVivo: true });
    $('#dsf-meus', f).innerHTML = ps.length ? ps.map((x) => `<div class="item">${avatar(x.id, x.nome)}<button class="meio link-rede" data-perfil="${x.id}"><b>${esc(x.nome)}</b>${x.usuario ? `<small>@${esc(x.usuario)}</small>` : ''}</button><button class="btn sec mini" data-dsf-tirar="${x.id}">Tirar</button></div>`).join('')
      : '<div class="vazio"><b>Nenhum parceiro ainda</b>Abra o perfil de quem treina com você e toque em "+ Parceiro de treino".</div>';
  };
  f.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-dsf-tirar]');
    if (!t) return;
    t.disabled = true;
    await api(`/api/xp/parceiros/${t.dataset.dsfTirar}`, { method: 'POST', body: { parceiro: false } }).catch((err) => toast(err.message));
    await pintar();
  });
  await pintar();
}

// Métrica de uso: voltar ao app depois de 30 min fora conta como uma abertura nova
let dsfSaiu = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { dsfSaiu = Date.now(); return; }
  if (dsfSaiu && Date.now() - dsfSaiu > 30 * 60e3 && eu) api('/api/xp/eu?abriu=1', { aoVivo: true }).catch(() => {});
  dsfSaiu = 0;
});

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-dsf],[data-dsf-aceito],[data-dsf-parceiro],[data-dsf-meus]');
  if (!b) return;
  try {
    if (b.dataset.dsf) await dsfAbrir(b.dataset.dsf);
    else if (b.dataset.dsfAceito) await dsfAceitar(b.dataset.dsfAceito);
    else if (b.dataset.dsfParceiro) await dsfParceiro(b);
    else if (b.dataset.dsfMeus !== undefined) await dsfMeus();
  } catch (err) { toast(err.message); }
});
