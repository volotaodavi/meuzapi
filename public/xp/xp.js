// MeuZapi XP: app do aluno (sem framework). Rotas por hash: #feed, #ranking, #conversas, #chat/ID, #perfil, #perfil/ID
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const view = $('#view');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ini = (n) => esc(String(n || '?').trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase());
const CORES = ['#4ADE80', '#F5B83D', '#60A5FA', '#F472B6', '#A78BFA', '#2DD4BF', '#FB923C'];
const avatar = (id, nome, cls = '') => `<span class="avatar ${cls}" style="background:${CORES[id % CORES.length]}">${ini(nome)}</span>`;
const ICO = {
  heart: '<svg class="i" viewBox="0 0 24 24"><path d="M12 20s-7-4.5-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5c-2.2 4.5-9.2 9-9.2 9z"/></svg>',
  com: '<svg class="i" viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/></svg>',
  dm: '<svg class="i" viewBox="0 0 24 24"><path d="M4 12l16-8-6 16-3-7z"/></svg>',
  mais: '<svg class="i" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>',
  voltar: '<svg class="i" viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
  cam: '<svg class="i" viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  novo: '<svg class="i" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  halter: '<svg class="i" viewBox="0 0 24 24"><path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/></svg>',
  prato: '<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3.5"/><path d="M2.5 4v5a1.5 1.5 0 0 0 3 0V4M4 9v11M21.5 4c-2 1-2.5 4-2.5 7h2.5v9"/></svg>',
  fogo: '<svg class="i" viewBox="0 0 24 24" style="color:var(--ouro)"><path d="M12 21c-4 0-7-2.7-7-6.5 0-3.3 2.4-5.4 4-7.5.3 2 1.3 3.3 2.6 3.9C11.2 7.6 12.4 5 15 3c.4 3.2 4 5.6 4 10.5 0 4.2-3 7.5-7 7.5z"/></svg>',
  trofeu: '<svg class="i" viewBox="0 0 24 24"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 14v4M8 20h8"/></svg>',
  clube: '<svg class="i" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><circle cx="17" cy="9.5" r="2.5"/><path d="M3 19c.5-3.4 3-5.5 6-5.5s5.5 2.1 6 5.5M15.5 14.2c2.6-.4 4.9 1.3 5.5 4.3"/></svg>',
};
const papelSelo = (p) => (p === 'personal' ? '<span class="selo">Personal</span>' : '');

function quando(iso) {
  const d = new Date(iso), s = (Date.now() - d) / 1000;
  if (s < 60) return 'agora';
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  if (s < 86400) return `${Math.floor(s / 3600)} h`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d`;
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}
const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

async function api(url, opt = {}) {
  const r = await fetch(url, { ...opt, headers: opt.body ? { 'Content-Type': 'application/json' } : undefined, body: opt.body ? JSON.stringify(opt.body) : undefined });
  if (r.status === 401) { location.replace('/xp/entrar'); throw new Error('Entre de novo'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || 'Algo deu errado. Tente de novo.');
  return j;
}
let tToast;
function toast(msg) {
  let t = $('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.textContent = msg; t.hidden = false;
  clearTimeout(tToast); tToast = setTimeout(() => { t.hidden = true; }, 2800);
}
function folha(html) {
  const f = document.createElement('div');
  f.className = 'fundo-folha';
  f.innerHTML = `<div class="folha" role="dialog" aria-modal="true">${html}</div>`;
  f.addEventListener('click', (e) => { if (e.target === f) f.remove(); });
  document.body.append(f);
  return f;
}

let eu = null;
async function carregarEu() {
  eu = await api('/api/xp/eu');
  const chip = $('#chip-xp');
  chip.innerHTML = `${eu.sequencia ? `${ICO.fogo}<span>${eu.sequencia}</span><span style="width:1px;height:14px;background:currentColor;opacity:.35"></span>` : ''}<span>${eu.xp} XP</span>`; chip.hidden = false;
}

// ---------- Feed (Instagram) ----------
function cartaoTreino() {
  const pct = Math.round(((eu.xp - eu.inicio) / (eu.proximo - eu.inicio)) * 100);
  const nivelHtml = `<div><div style="display:flex;justify-content:space-between;font-size:14px;margin-bottom:6px"><span>Nível ${eu.nivel} · ${eu.faixa}</span><span class="pontos">${eu.xp}/${eu.proximo}</span></div><div class="barra"><i style="width:${pct}%"></i></div></div>`;
  const stats = `<div class="linha"><div class="stat"><b>${eu.sequencia}</b><small>dias seguidos</small></div><div class="stat"><b>${eu.posicao_semana}º</b><small>na semana</small></div><div class="stat"><b>${eu.treinos}</b><small>treinos</small></div></div>`;
  if (eu.treinou_hoje) {
    return `<section class="treino"><h2>Treino de hoje marcado ✓</h2><p>Posta uma foto do treino e ganha +10 XP.</p>${stats}${nivelHtml}<button class="btn" data-acao="registrar">${ICO.halter} Registrar treino</button><button class="btn sec" data-acao="postar">${ICO.cam} Postar foto do treino</button></section>`;
  }
  const ganho = 20 + Math.min(eu.sequencia, 6) * 5;
  return `<section class="treino"><h2>Treinou hoje, ${esc(eu.nome.split(' ')[0])}?</h2><p>Marque e ganhe +${ganho} XP${eu.sequencia ? ` (sequência de ${eu.sequencia} dias)` : ''}.</p><button class="btn" data-acao="treinei">Treinei hoje</button><button class="btn sec" data-acao="registrar">${ICO.halter} Registrar treino (+10 XP)</button>${stats}${nivelHtml}</section>`;
}

function postHtml(p) {
  const foto = p.foto_id ? `<div class="midia"><img class="foto" src="/api/xp/fotos/${p.foto_id}" alt="Foto de ${esc(p.autor)}" loading="lazy" data-duplo="${p.id}"><div class="coracao">${ICO.heart}</div></div>` : '';
  return `<article class="post" data-post="${p.id}">
    <div class="cab"><button class="avatar-btn" data-perfil="${p.autor_id}" style="border:0;background:none;padding:0">${avatar(p.autor_id, p.autor)}</button>
      <div class="meio"><button class="nome" data-perfil="${p.autor_id}">${esc(p.autor)}</button>${papelSelo(p.papel)}${p.treino ? '<span class="selo treino-selo">treinou</span>' : ''}<small>${quando(p.criado_em)}</small></div>
      <button class="icone-btn" data-menu="${p.id}" data-meu="${p.autor_id === eu.id ? 1 : 0}" aria-label="Opções">${ICO.mais}</button></div>
    ${foto}${blocoSessao(p)}${blocoRefeicao(p)}
    <div class="acoes"><button class="icone-btn ${p.curti ? 'curtido' : ''}" data-curtir="${p.id}" aria-label="Curtir">${ICO.heart}</button>
      <button class="icone-btn" data-comentar="${p.id}" aria-label="Comentar">${ICO.com}</button>
      ${p.autor_id !== eu.id ? `<button class="icone-btn" data-dm="${p.autor_id}" aria-label="Mandar mensagem">${ICO.dm}</button>` : ''}</div>
    <div class="meta" data-n="${p.id}">${p.curtidas} ${p.curtidas === 1 ? 'curtida' : 'curtidas'}</div>
    ${p.texto ? `<div class="txt"><b>${esc(p.autor)}</b>${esc(p.texto)}</div>` : '<div style="height:10px"></div>'}
    ${p.comentarios ? `<button class="vercom" data-comentar="${p.id}">Ver ${p.comentarios === 1 ? 'o comentário' : `os ${p.comentarios} comentários`}</button>` : ''}
  </article>`;
}

let ultimoPost = null;
async function telaFeed() {
  view.innerHTML = cartaoTreino() + '<div id="posts"></div>';
  ultimoPost = null;
  await maisPosts();
}
async function maisPosts() {
  const posts = await api(`/api/xp/feed${ultimoPost ? `?antes=${ultimoPost}` : ''}`);
  const box = $('#posts');
  if (!box) return;
  $('.mais-feed')?.remove();
  if (!posts.length && !ultimoPost) box.innerHTML = '<div class="vazio">Ninguém postou ainda.<br>Seja o primeiro: toque no + e mostre seu treino.</div>';
  box.insertAdjacentHTML('beforeend', posts.map(postHtml).join(''));
  if (posts.length) ultimoPost = posts[posts.length - 1].id;
  if (posts.length === 20) box.insertAdjacentHTML('afterend', '<button class="btn sec mais-feed" data-acao="mais-posts">Ver mais</button>');
}

async function treinei() {
  const r = await api('/api/xp/treinei', { method: 'POST' });
  toast(`+${r.ganho} XP! Sequência de ${r.sequencia} ${r.sequencia === 1 ? 'dia' : 'dias'}.`);
  await carregarEu();
  if (location.hash === '' || location.hash === '#feed') telaFeed();
}

async function curtir(id, btn) {
  const r = await api(`/api/xp/posts/${id}/curtir`, { method: 'POST' });
  document.querySelectorAll(`[data-curtir="${id}"]`).forEach((b) => b.classList.toggle('curtido', r.curti));
  document.querySelectorAll(`[data-n="${id}"]`).forEach((m) => { m.textContent = `${r.curtidas} ${r.curtidas === 1 ? 'curtida' : 'curtidas'}`; });
  return r;
}

async function comentarios(id) {
  const f = folha('<h2>Comentários</h2><div id="coms" style="display:flex;flex-direction:column;gap:14px"><div class="vazio">Carregando...</div></div><form class="compor" style="border:0;padding:0;background:none" id="fcom"><textarea class="entrada" rows="1" maxlength="500" placeholder="Escreva um comentário" aria-label="Comentário"></textarea><button class="enviar" aria-label="Enviar">' + ICO.dm + '</button></form>');
  const listar = async () => {
    const cs = await api(`/api/xp/posts/${id}/comentarios`);
    $('#coms', f).innerHTML = cs.length ? cs.map((c) => `<div class="comentario">${avatar(c.autor_id, c.autor)}<div><b>${esc(c.autor)}</b>${papelSelo(c.papel)} ${esc(c.texto)}<small>${quando(c.criado_em)}</small></div></div>`).join('') : '<div class="vazio">Nenhum comentário ainda.</div>';
  };
  await listar();
  $('#fcom', f).addEventListener('submit', async (e) => {
    e.preventDefault();
    const t = $('textarea', f);
    if (!t.value.trim()) return;
    await api(`/api/xp/posts/${id}/comentarios`, { method: 'POST', body: { texto: t.value } });
    t.value = '';
    await listar();
  });
}

function menuPost(id, meu) {
  const f = folha(meu ? '<button class="btn sec total" data-x="apagar">Apagar post</button><button class="btn sec total" data-x="fechar">Cancelar</button>'
    : '<button class="btn sec total" data-x="denunciar">Denunciar post</button><button class="btn sec total" data-x="fechar">Cancelar</button>');
  f.addEventListener('click', async (e) => {
    const x = e.target.closest('[data-x]')?.dataset.x;
    if (!x) return;
    f.remove();
    if (x === 'apagar' && confirm('Apagar este post?')) { await api(`/api/xp/posts/${id}`, { method: 'DELETE' }); document.querySelector(`[data-post="${id}"]`)?.remove(); toast('Post apagado'); }
    if (x === 'denunciar') { await api(`/api/xp/posts/${id}/denunciar`, { method: 'POST' }); toast('Obrigado. A academia vai analisar.'); }
  });
}

// Reduz a foto no próprio celular (lado maior 1080 px, JPEG) antes de enviar.
function reduzir(arquivo) {
  return new Promise((ok, erro) => {
    const img = new Image();
    img.onload = () => {
      let q = 0.82, escala = Math.min(1, 1080 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * escala); c.height = Math.round(img.height * escala);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      let url = c.toDataURL('image/jpeg', q);
      while (url.length > 580000 && q > 0.4) { q -= 0.12; url = c.toDataURL('image/jpeg', q); }
      URL.revokeObjectURL(img.src);
      ok(url);
    };
    img.onerror = () => erro(new Error('Não consegui abrir essa foto'));
    img.src = URL.createObjectURL(arquivo);
  });
}

function postar(sessaoId, refeicaoId) {
  let foto = null;
  const f = folha(`<h2>Novo post</h2>${sessaoId ? `<p style="margin:0;color:var(--suave);display:flex;gap:8px;align-items:center">${ICO.halter} Seu treino vai junto no post.</p>` : ''}${refeicaoId ? `<p style="margin:0;color:var(--suave);display:flex;gap:8px;align-items:center">${ICO.prato} Sua refeição vai junto no post.</p>` : ''}
    <input type="file" accept="image/*" id="arq" hidden>
    <button class="escolher-foto" id="escolher">${ICO.cam}<span>Escolher foto do treino</span></button>
    <img class="previa" id="previa" alt="Prévia da foto" hidden>
    <div class="campo"><label for="legenda">Legenda</label><textarea id="legenda" rows="3" maxlength="1000" placeholder="Como foi o treino?"></textarea></div>
    ${eu.treinou_hoje ? '' : '<p style="margin:0;color:var(--suave);font-size:14px">Dica: marque "Treinei hoje" antes de postar para ganhar o bônus da foto.</p>'}
    <button class="btn total" id="publicar">Publicar</button>`);
  $('#escolher', f).onclick = () => $('#arq', f).click();
  $('#arq', f).onchange = async (e) => {
    const a = e.target.files[0];
    if (!a) return;
    try { foto = await reduzir(a); $('#previa', f).src = foto; $('#previa', f).hidden = false; $('#escolher', f).hidden = true; } catch (err) { toast(err.message); }
  };
  $('#publicar', f).onclick = async (e) => {
    e.target.disabled = true;
    try {
      const r = await api('/api/xp/posts', { method: 'POST', body: { texto: $('#legenda', f).value, foto, sessao_id: sessaoId || undefined, refeicao_id: refeicaoId || undefined } });
      f.remove();
      toast(r.bonus ? `Publicado! +${r.bonus} XP pela foto do treino.` : 'Publicado!');
      await carregarEu();
      location.hash = '#feed'; telaFeed();
    } catch (err) { toast(err.message); e.target.disabled = false; }
  };
}

// ---------- Ranking ----------
let periodo = 'semana';
async function telaRanking() {
  view.innerHTML = `<div class="abas" role="group" aria-label="Período" style="grid-template-columns:repeat(3,1fr)"><button data-periodo="semana" aria-pressed="${periodo === 'semana'}">Semana</button><button data-periodo="mes" aria-pressed="${periodo === 'mes'}">Mês</button><button data-periodo="clubes" aria-pressed="${periodo === 'clubes'}">Clubes</button></div>${periodo === 'clubes' ? '<div id="clubes" style="display:flex;flex-direction:column;gap:12px"></div>' : '<div class="lista" id="rk"><div class="vazio">Carregando...</div></div>'}`;
  if (periodo === 'clubes') return telaClubes();
  const r = await api(`/api/xp/ranking?periodo=${periodo}`);
  const medalha = ['🥇', '🥈', '🥉'];
  $('#rk').innerHTML = r.length ? r.map((x, i) => `<button class="item ${x.id === eu.id ? 'eu' : ''}" data-perfil="${x.id}"><span class="pos">${medalha[i] || i + 1}</span>${avatar(x.id, x.nome)}<span class="meio"><b>${x.id === eu.id ? 'Você' : esc(x.nome)}${papelSelo(x.papel)}</b><small>${x.treinos} ${x.treinos === 1 ? 'treino' : 'treinos'}</small></span><span class="dir pontos">${x.xp} XP</span></button>`).join('')
    : '<div class="vazio">Ninguém marcou treino nesse período ainda.<br>Marque o seu e saia na frente.</div>';
}

// ---------- Conversas (WhatsApp) ----------
async function telaConversas() {
  view.innerHTML = '<button class="btn sec" data-acao="nova-conversa">' + ICO.novo + ' Nova conversa</button><div class="lista" id="cv"><div class="vazio">Carregando...</div></div>';
  const cs = await api('/api/xp/conversas');
  atualizarBolinha(cs);
  $('#cv').innerHTML = cs.map((c) => `<button class="item" data-chat="${c.id}">${c.tipo === 'grupo' ? `<span class="avatar g" style="background:var(--ouro)">${ICO.com}</span>` : avatar(c.outro_id, c.nome, 'g')}
    <span class="meio"><b>${esc(c.nome)}${papelSelo(c.outro_papel)}</b><small>${c.ultima ? `${c.tipo === 'grupo' && c.ultima_autor ? `${esc(c.ultima_autor.split(' ')[0])}: ` : ''}${esc(c.ultima)}` : 'Toque para conversar'}</small></span>
    <span class="dir">${c.ultima_em ? `<small>${quando(c.ultima_em)}</small>` : ''}${c.nao_lidas ? `<span class="bolinha" style="position:static;margin-top:4px">${c.nao_lidas}</span>` : ''}</span></button>`).join('');
}
function atualizarBolinha(cs) {
  const n = cs.reduce((s, c) => s + c.nao_lidas, 0), b = $('#nao-lidas');
  b.textContent = n > 99 ? '99+' : n; b.hidden = !n;
}

async function novaConversa() {
  const ps = await api('/api/xp/pessoas');
  const f = folha(`<h2>Nova conversa</h2><div class="lista">${ps.length ? ps.map((p) => `<button class="item" data-com="${p.id}">${avatar(p.id, p.nome)}<span class="meio"><b>${esc(p.nome)}${papelSelo(p.papel)}</b></span></button>`).join('') : '<div class="vazio">Ainda não tem mais ninguém da academia no app.</div>'}</div>`);
  f.addEventListener('click', async (e) => {
    const id = e.target.closest('[data-com]')?.dataset.com;
    if (id) { f.remove(); abrirDireta(id); }
  });
}
async function abrirDireta(alunoId) {
  const c = await api('/api/xp/conversas/direta', { method: 'POST', body: { aluno_id: Number(alunoId) } });
  location.hash = `#chat/${c.id}`;
}

let pollChat = null;
async function telaChat(id) {
  const cs = await api('/api/xp/conversas');
  const c = cs.find((x) => String(x.id) === String(id));
  if (!c) { location.hash = '#conversas'; return; }
  const el = document.createElement('div');
  el.className = 'chat';
  el.innerHTML = `<header class="topo"><button class="icone-btn" data-voltar aria-label="Voltar">${ICO.voltar}</button>${c.tipo === 'grupo' ? `<span class="avatar" style="background:var(--ouro)">${ICO.com}</span>` : avatar(c.outro_id, c.nome)}<h1 style="font-size:17px">${esc(c.nome)}</h1></header>
    <div class="msgs" id="msgs"></div>
    <form class="compor" id="fmsg"><textarea class="entrada" rows="1" maxlength="2000" placeholder="Mensagem" aria-label="Mensagem"></textarea><button class="enviar" aria-label="Enviar">${ICO.dm}</button></form>`;
  document.body.append(el);
  let ultima = 0, ultimoDia = '';
  const box = $('#msgs', el);
  const puxar = async () => {
    const ms = await api(`/api/xp/conversas/${id}/msgs?depois=${ultima}`);
    if (!ms.length) return;
    const nofim = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    box.insertAdjacentHTML('beforeend', ms.map((m) => {
      const dia = new Date(m.criado_em).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' });
      const sep = dia !== ultimoDia ? `<div class="dia-sep">${dia}</div>` : '';
      ultimoDia = dia;
      const minha = m.autor_id === eu.id;
      return `${sep}<div class="bolha ${minha ? 'minha' : ''}">${!minha && c.tipo === 'grupo' ? `<span class="autor">${esc(m.autor || 'Ex-aluno')}${m.papel === 'personal' ? ' · Personal' : ''}</span>` : ''}${esc(m.texto)}<time>${hora(m.criado_em)}</time></div>`;
    }).join(''));
    ultima = ms[ms.length - 1].id;
    if (nofim || ms.some((m) => m.autor_id === eu.id)) box.scrollTop = box.scrollHeight;
  };
  await puxar();
  box.scrollTop = box.scrollHeight;
  clearInterval(pollChat);
  pollChat = setInterval(() => { if (!document.hidden) puxar().catch(() => {}); }, 3000);
  const t = $('textarea', el);
  const enviar = async () => {
    const txt = t.value.trim();
    if (!txt) return;
    t.value = '';
    await api(`/api/xp/conversas/${id}/msgs`, { method: 'POST', body: { texto: txt } }).catch((err) => { t.value = txt; toast(err.message); });
    await puxar();
  };
  $('#fmsg', el).addEventListener('submit', (e) => { e.preventDefault(); enviar(); });
  t.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(pointer:fine)').matches) { e.preventDefault(); enviar(); } });
  $('[data-voltar]', el).onclick = () => { location.hash = '#conversas'; };
}

// ---------- Perfil ----------
async function telaPerfil(id) {
  const meu = !id || Number(id) === eu.id;
  const p = meu ? eu : await api(`/api/xp/perfil/${id}`);
  const posts = await api(`/api/xp/feed?autor=${p.id}`);
  const pct = Math.round(((p.xp - p.inicio) / (p.proximo - p.inicio)) * 100);
  view.innerHTML = `<section class="perfil-cab">${avatar(p.id, p.nome, 'xg')}<h2>${esc(p.nome)}${papelSelo(p.papel)}</h2>${p.bio ? `<p>${esc(p.bio)}</p>` : ''}
      ${meu ? '<div style="display:flex;gap:8px"><button class="btn sec peq" data-acao="editar">Editar perfil</button><button class="btn sec peq" data-ir="comida">' + ICO.prato + ' Alimentação</button></div>'
    : `<div style="display:flex;gap:8px"><button class="btn peq" data-dm="${p.id}">Mandar mensagem</button>${eu.papel === 'personal' ? `<button class="btn sec peq" data-ir="comida/${p.id}">${ICO.prato} Alimentação</button>` : ''}</div>`}</section>
    <section class="treino"><div class="linha"><div class="stat"><b>${p.nivel}</b><small>nível · ${p.faixa}</small></div><div class="stat"><b>${p.sequencia}</b><small>dias seguidos</small></div><div class="stat"><b>${p.treinos}</b><small>treinos</small></div></div>
      <div><div style="display:flex;justify-content:space-between;font-size:14px;margin-bottom:6px"><span>Rumo ao nível ${p.nivel + 1}</span><span class="pontos">${p.xp}/${p.proximo} XP</span></div><div class="barra"><i style="width:${pct}%"></i></div></div></section>
    <div class="grade">${posts.map((x) => `<button class="${x.foto_id ? 'com-foto' : ''}" data-ver="${x.id}">${x.foto_id ? `<img src="/api/xp/fotos/${x.foto_id}" alt="" loading="lazy">` : esc((x.texto || '').slice(0, 80))}</button>`).join('')}</div>
    ${posts.length ? '' : '<div class="vazio">Nenhum post ainda.</div>'}
    ${await blocoCalendario(meu ? null : p.id).catch(() => '')}
    ${meu || eu.papel === 'personal' ? await blocoEvolucao(meu ? null : p.id) : ''}
    ${meu ? '<button class="btn sec" data-acao="sair">Sair da conta</button>' : ''}`;
  view._posts = posts;
}
function editarPerfil() {
  const f = folha(`<h2>Editar perfil</h2><div class="campo"><label for="pn">Nome</label><input id="pn" maxlength="60" value="${esc(eu.nome)}"></div>
    <div class="campo"><label for="pb">Bio</label><textarea id="pb" rows="2" maxlength="160" placeholder="Ex.: foco em hipertrofia, treino de manhã">${esc(eu.bio || '')}</textarea></div><button class="btn total" id="salvar">Salvar</button>`);
  $('#salvar', f).onclick = async () => {
    try { await api('/api/xp/eu', { method: 'PUT', body: { nome: $('#pn', f).value, bio: $('#pb', f).value } }); f.remove(); await carregarEu(); telaPerfil(); toast('Perfil salvo'); } catch (err) { toast(err.message); }
  };
}

// ---------- Navegação ----------
const TITULOS = { feed: null, ranking: 'Ranking', conversas: 'Conversas', perfil: 'Perfil', exercicio: 'Progresso', comida: 'Alimentação', clube: 'Clube' };
async function rotear() {
  clearInterval(pollChat);
  document.querySelector('.chat')?.remove();
  document.querySelectorAll('.fundo-folha').forEach((f) => f.remove());
  const [tela, arg] = (location.hash.slice(1) || 'feed').split('/');
  document.querySelectorAll('[data-ir]').forEach((b) => b.toggleAttribute('aria-current', false));
  const ativo = { chat: 'conversas', exercicio: 'perfil', comida: 'perfil', clube: 'ranking' }[tela] || tela;
  document.querySelector(`[data-ir="${ativo}"]`)?.setAttribute('aria-current', 'page');
  $('#titulo').innerHTML = (TITULOS[tela] ?? TITULOS[ativo]) ? esc(TITULOS[tela] ?? TITULOS[ativo]) : `${esc(eu.academia)} <span>XP</span>`;
  scrollTo(0, 0);
  try {
    if (tela === 'ranking') await telaRanking();
    else if (tela === 'conversas') await telaConversas();
    else if (tela === 'chat') { await telaConversas(); await telaChat(arg); }
    else if (tela === 'perfil') await telaPerfil(arg);
    else if (tela === 'comida') await telaComida(arg);
    else if (tela === 'clube') await telaClube(arg);
    else if (tela === 'exercicio') await telaExercicio(arg, location.hash.split('/')[2]);
    else await telaFeed();
  } catch (err) { view.innerHTML = `<div class="vazio">${esc(err.message)}</div>`; }
}

document.addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  try {
    if (d.ir) location.hash = `#${d.ir}`;
    else if (b.id === 'btn-mais') menuMais();
    else if (d.acao === 'registrar') abrirRegistro();
    else if (d.acao === 'refeicao') registrarRefeicao();
    else if (d.acao === 'meta') await folhaMeta();
    else if (d.acao === 'criar-clube') criarClube();
    else if (d.verRef) await verRefeicao(d.verRef);
    else if (d.comidaDia) await telaComida(comidaDia?.alunoId, d.comidaDia);
    else if (d.clube) location.hash = `#clube/${d.clube}`;
    else if (d.entrarClube) { await api(`/api/xp/clubes/${d.entrarClube}/entrar`, { method: 'POST' }); toast('Você entrou no clube'); await telaClube(d.entrarClube); }
    else if (d.sairClube) { if (confirm('Sair do clube?')) { await api(`/api/xp/clubes/${d.sairClube}/sair`, { method: 'POST' }); location.hash = '#ranking'; } }
    else if (d.apagarClube) { if (confirm('Apagar o clube e a conversa dele?')) { await api(`/api/xp/clubes/${d.apagarClube}`, { method: 'DELETE' }); location.hash = '#ranking'; } }
    else if (d.verTreino) await verTreino(d.verTreino);
    else if (d.exProg) location.hash = `#exercicio/${d.exProg}${d.aluno ? `/${d.aluno}` : ''}`;
    else if (d.mes) { const c = $('#calendario'); if (c) c.outerHTML = await blocoCalendario(d.aluno || null, d.mes); }
    else if (d.medida) { progEstado.medida = d.medida; await telaExercicio(...location.hash.slice(1).split('/').slice(1)); }
    else if (d.dias) { progEstado.dias = Number(d.dias); await telaExercicio(...location.hash.slice(1).split('/').slice(1)); }
    else if (d.acao === 'treinei') { b.disabled = true; await treinei(); }
    else if (d.acao === 'postar') postar();
    else if (d.acao === 'mais-posts') await maisPosts();
    else if (d.acao === 'nova-conversa') await novaConversa();
    else if (d.acao === 'editar') editarPerfil();
    else if (d.acao === 'sair') { await api('/api/xp/sair', { method: 'POST' }); location.replace('/xp/entrar'); }
    else if (d.periodo) { periodo = d.periodo; await telaRanking(); }
    else if (d.curtir) await curtir(d.curtir, b);
    else if (d.comentar) await comentarios(d.comentar);
    else if (d.menu) menuPost(d.menu, d.meu === '1');
    else if (d.dm) await abrirDireta(d.dm);
    else if (d.chat) location.hash = `#chat/${d.chat}`;
    else if (d.perfil) location.hash = Number(d.perfil) === eu.id ? '#perfil' : `#perfil/${d.perfil}`;
    else if (d.ver) { const p = view._posts.find((x) => String(x.id) === d.ver); if (p) { const f = folha(postHtml(p)); f.querySelector('.post').style.border = '0'; } }
  } catch (err) { toast(err.message); b.disabled = false; }
});

// Toque duplo na foto curte (como no Instagram)
document.addEventListener('dblclick', async (e) => {
  const img = e.target.closest('[data-duplo]');
  if (!img) return;
  const id = img.dataset.duplo, cor = img.nextElementSibling;
  cor.classList.add('ver'); setTimeout(() => cor.classList.remove('ver'), 700);
  if (!document.querySelector(`[data-curtir="${id}"]`)?.classList.contains('curtido')) await curtir(id).catch(() => {});
});

window.addEventListener('hashchange', rotear);
// Bolinha de não lidas atualiza sozinha
setInterval(() => { if (!document.hidden && eu) api('/api/xp/conversas').then(atualizarBolinha).catch(() => {}); }, 20000);

carregarEu().then(() => { rotear(); api('/api/xp/conversas').then(atualizarBolinha).catch(() => {}); }).catch(() => {});
