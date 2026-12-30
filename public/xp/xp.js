// App do aluno (integrado à MeuZapi): app do aluno (sem framework). Rotas por hash: #feed, #ranking, #conversas, #chat/ID, #perfil, #perfil/ID
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const view = $('#view');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ini = (n) => esc(String(n || '?').trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase());
const avatar = (id, nome, cls = '') => `<span class="avatar ${cls}">${ini(nome)}<img src="/api/xp/avatar/${id}${typeof eu !== 'undefined' && eu && id === eu.id ? `?v=${eu.foto_id || 0}` : ''}" alt="" loading="lazy" onerror="this.remove()"></span>`;
// Ícones de traço no estilo das redes sociais (desenho próprio, mesma linguagem visual)
const ICO = {
  heart: '<svg class="i" viewBox="0 0 24 24"><path d="M12 20 4.8 12.9a4.4 4.4 0 0 1 0-6.2 4.4 4.4 0 0 1 6.2 0l1 1 1-1a4.4 4.4 0 0 1 6.2 0 4.4 4.4 0 0 1 0 6.2Z"/></svg>',
  com: '<svg class="i" viewBox="0 0 24 24"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4 3.5V17A2 2 0 0 1 4 15Z"/><path d="M9 10.5h.01M15 10.5h.01" stroke-width="3"/></svg>',
  dm: '<svg class="i" viewBox="0 0 24 24"><path d="M8.5 8V6a2 2 0 0 1 2-2H19a2 2 0 0 1 2 2v5.5a2 2 0 0 1-2 2h-.5v3l-3-3"/><path class="enche" d="M3 10a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H8.5L5 20v-3a2 2 0 0 1-2-2Z"/></svg>',
  sino: '<svg class="i" viewBox="0 0 24 24"><path class="enche" d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15Z"/><path d="M10 21h4"/></svg>',
  mais: '<svg class="i" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.3" fill="currentColor" stroke="none"/></svg>',
  voltar: '<svg class="i" viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg>',
  cam: '<svg class="i" viewBox="0 0 24 24"><path d="M3 8.5A2.5 2.5 0 0 1 5.5 6H8l1.5-2h5L16 6h2.5A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5Z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  novo: '<svg class="i" viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg>',
  halter: '<svg class="i" viewBox="0 0 24 24"><rect x="5" y="7" width="3.5" height="10" rx="1.2"/><rect x="15.5" y="7" width="3.5" height="10" rx="1.2"/><path d="M8.5 12h7M2.5 10v4M21.5 10v4"/></svg>',
  prato: '<svg class="i" viewBox="0 0 24 24"><path class="enche" d="M3.5 11h17a8.5 8.5 0 0 1-17 0Z"/><path d="M9 3.5c-.9 1 .9 2.2 0 3.5M13.5 3.5c-.9 1 .9 2.2 0 3.5M9 19.5h6"/></svg>',
  fogo: '<svg class="i fogo-i" viewBox="0 0 24 24" aria-hidden="true"><path class="ch" d="M12 2.5c.8 3.2 3.4 4.9 4.9 7.3A7 7 0 0 1 12 21.5a7 7 0 0 1-6.6-9.3c.6-1.7 1.8-2.9 2.6-3.6.1 1.8.8 3 1.9 3.5-.5-3.6.6-7 2.1-9.6Z" fill="currentColor"/><path class="nu" d="M12 10.4c1 2.3 3.6 3.5 3.6 6.6a3.6 3.6 0 0 1-7.2 0c0-1.7.8-2.8 1.7-3.4.2 1.1.8 1.8 1.5 2.1-.3-1.9-.1-3.7.4-5.3Z"/></svg>',
  trofeu: '<svg class="i" viewBox="0 0 24 24"><path class="enche" d="M9 20V9h6v11Z"/><path d="M3 20v-6h6M15 12h6v8M2.5 20h19"/></svg>',
  cal: '<svg class="i" viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M3 9.5h18M8 3v3M16 3v3"/><path d="M8 14h.01M12 14h.01M16 14h.01" stroke-width="2.6"/></svg>',
  grade: '<svg class="i" viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="1.8"/><rect x="13" y="4" width="7" height="7" rx="1.8"/><rect x="4" y="13" width="7" height="7" rx="1.8"/><rect x="13" y="13" width="7" height="7" rx="1.8"/></svg>',
  check: '<svg class="i" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>',
  lupa: '<svg class="i" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.5-4.5"/></svg>',
  fechar: '<svg class="i" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  globo: '<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 3c-2.4 2.5-3.5 5.5-3.5 9s1.1 6.5 3.5 9c2.4-2.5 3.5-5.5 3.5-9S14.4 5.5 12 3ZM3.5 9h17M3.5 15h17"/></svg>',
  clube: '<svg class="i" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><circle cx="16.5" cy="9" r="2.5"/><path d="M3 19.5a6 6 0 0 1 12 0M15.5 14.3a4.5 4.5 0 0 1 5.5 4.7"/></svg>',
  engrenagem: '<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg>',
  seta: '<svg class="i seta-i" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>',
  duelo: '<svg class="i" viewBox="0 0 24 24"><path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 6.5 14 2h3v3l-4.5 4.5M5 14l2 2M3 19l2 2"/></svg>',
  hashtag: '<svg class="i" viewBox="0 0 24 24"><path d="M5 9h14M5 15h14M10 3 8 21M16 3l-2 18"/></svg>',
  bau: '<svg class="i" viewBox="0 0 24 24"><rect x="3.5" y="9" width="17" height="11" rx="2"/><path d="M3.5 13h17M12 9v11M7.5 9c-1.8-1-2-4 .5-4 2 0 4 4 4 4s2-4 4-4c2.5 0 2.3 3 .5 4"/></svg>',
  cadeado: '<svg class="i" viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>',
  casa: '<svg class="i" viewBox="0 0 24 24"><path class="enche" d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1Z"/></svg>',
};
// Avatar com anel de story (quem treinou hoje)
const avatarAnel = (id, nome, anel, cls = '') => (anel ? `<span class="com-anel">${avatar(id, nome, cls)}</span>` : avatar(id, nome, cls));
const SELO_OK = '<svg class="verif" viewBox="0 0 24 24" role="img" aria-label="Perfil verificado"><path d="M12 2.5l2.3 1.7 2.9-.1.9 2.7 2.3 1.7-.9 2.7.9 2.7-2.3 1.7-.9 2.7-2.9-.1L12 21.5l-2.3-1.7-2.9.1-.9-2.7-2.3-1.7.9-2.7-.9-2.7 2.3-1.7.9-2.7 2.9.1Z" fill="#1D9BF0"/><path d="m8.2 12.2 2.6 2.6 5-5.2" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const papelSelo = (p, verificado) => `${verificado ? SELO_OK : ''}${p === 'personal' ? '<span class="selo">Personal</span>' : p === 'academia' ? '<span class="selo">Academia</span>' : ''}`;

function quando(iso) {
  const d = new Date(iso), s = (Date.now() - d) / 1000;
  if (s < 60) return 'agora';
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  if (s < 86400) return `${Math.floor(s / 3600)} h`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d`;
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}
const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

// Leituras ficam 15 s na memória: trocar de aba é instantâneo. Qualquer escrita limpa tudo.
// Conversas, mensagens e notificações nunca vêm da memória.
const CACHE = new Map(), FRESCO = 15000, AO_VIVO = /msgs|notificacoes|novas|conversas/;
async function api(url, opt = {}) {
  const leitura = !opt.method || opt.method === 'GET', guarda = leitura && !opt.aoVivo && !AO_VIVO.test(url);
  if (!leitura) CACHE.clear();
  const c = guarda && CACHE.get(url);
  if (c && Date.now() - c.t < FRESCO) return c.p;
  const p = (async () => {
    const r = await fetch(url, { method: opt.method, headers: opt.body ? { 'Content-Type': 'application/json' } : undefined, body: opt.body ? JSON.stringify(opt.body) : undefined });
    if (r.status === 401) { location.replace(typeof ACESSO !== 'undefined' && ACESSO.conta() ? '/xp/entrar' : '/xp/inicio'); throw new Error('Entre de novo'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || 'Algo deu errado. Tente de novo.');
    return j;
  })();
  if (guarda) { CACHE.set(url, { t: Date.now(), p }); p.catch(() => CACHE.delete(url)); }
  return p;
}
// Depois da primeira tela, busca as abas principais em segundo plano
const preaquecer = () => (window.requestIdleCallback || setTimeout)(() => ['/api/xp/ranking?periodo=semana', `/api/xp/feed?autor=${eu.id}`].forEach((u) => api(u).catch(() => {})));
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
async function carregarEu(abriu) {
  eu = await api(abriu ? '/api/xp/eu?abriu=1' : '/api/xp/eu');
  if (typeof ACESSO !== 'undefined' && eu.email) ACESSO.lembrar({ nome: eu.nome, email: eu.email }); // "Continuar como..." no próximo login
  const chip = $('#chip-xp');
  chip.innerHTML = `${eu.sequencia ? `${ICO.fogo}<span>${eu.sequencia}</span><span style="width:1px;height:14px;background:currentColor;opacity:.35"></span>` : ''}<span>${eu.xp} XP</span>`; chip.hidden = false;
  const n = $('#eu-nav');
  n.innerHTML = `${ini(eu.nome)}${eu.foto_id ? `<img src="/api/xp/avatar/${eu.id}?v=${eu.foto_id}" alt="">` : ''}`;
  chip.hidden = eu.papel === 'academia';
}

// ---------- Feed (Instagram) ----------
// Atalho para a Evolução (fica escondida numa aba de ícone do Perfil)

// Stories: quem treinou hoje na academia (você primeiro)
let stories = [];
function storiesHtml() {
  const meu = stories[0]?.id === eu.id;
  const euStory = meu ? '' : `<button class="story" data-acao="${eu.treinou_hoje ? 'postar' : 'treinei'}" aria-label="Marcar treino"><span class="anel vazio" style="position:relative">${avatar(eu.id, eu.nome)}<span class="mais-story">${ICO.novo}</span></span><small>Seu story</small></button>`;
  return euStory + stories.map((x, i) => `<button class="story" data-story="${i}"><span class="anel ${x.visto ? 'visto' : ''}">${x.foto_id ? `<img src="/api/xp/fotos/${x.foto_id}" alt="">` : avatar(x.id, x.nome)}</span><small>${x.id === eu.id ? (x.views ? `👁 ${x.views}` : 'Seu story') : esc(x.nome.split(' ')[0])}</small></button>`).join('');
}
let tStory = null;
function abrirStory(i) {
  clearTimeout(tStory);
  document.querySelector('.visor')?.remove();
  const x = stories[i];
  if (!x) return;
  // Viu: anel fica cinza (no servidor, vale em qualquer celular)
  if (x.id !== eu.id && !x.visto) {
    x.visto = true;
    document.querySelector(`[data-story="${i}"] .anel`)?.classList.add('visto');
    api(`/api/xp/hoje/${x.id}/visto`, { method: 'POST', body: { chave: x.chave } }).catch(() => {});
  }
  const s = x.sessao;
  const corpo = x.foto_id ? `<img src="/api/xp/fotos/${x.foto_id}" alt="Foto do treino de ${esc(x.nome)}">`
    : `<div class="cartao-story"><p>${s ? esc(s.nome || 'Treino de hoje') : 'Treino de hoje'}</p><h2>${esc(x.nome.split(' ')[0])} treinou hoje</h2>${s && s.volume ? `<div><div class="numero">${s.volume.toLocaleString('pt-BR')} kg</div><p>de volume em ${s.series} ${s.series === 1 ? 'série' : 'séries'}</p></div>` : `<div><div class="numero">+${x.xp} XP</div><p>pelo treino do dia</p></div>`}</div>`;
  const v = document.createElement('div');
  v.className = 'visor';
  v.innerHTML = `<div class="tela"><div class="barras">${stories.map((_, j) => `<i class="${j < i ? 'feito' : j === i ? 'agora' : ''}"><b></b></i>`).join('')}</div>
    <div class="cab-story">${avatar(x.id, x.nome)}<b>${x.id === eu.id ? 'Você' : esc(x.nome)}</b><small>${quando(x.criado_em)}</small><span style="flex:1"></span><button class="icone-btn" data-fechar-story aria-label="Fechar">${ICO.fechar}</button></div>
    <div class="conteudo">${corpo}</div>
    <button class="zona esq" data-story="${i - 1}" aria-label="Anterior"></button><button class="zona dir" data-story="${i + 1}" aria-label="Próximo"></button>
    <div class="rodape-story">${x.id === eu.id ? `${x.views ? `<span class="views">👁 ${x.views} ${x.views === 1 ? 'pessoa viu' : 'pessoas viram'}</span>` : ''}<button class="btn sec" data-acao="postar">${ICO.cam} Postar foto</button>` : `<button class="btn sec" data-perfil="${x.id}">Ver perfil</button><button class="btn" data-dm="${x.id}">${ICO.dm} Mensagem</button>`}</div></div>`;
  document.body.append(v);
  tStory = setTimeout(() => (stories[i + 1] ? abrirStory(i + 1) : v.remove()), 5000);
}
function fecharStory() { clearTimeout(tStory); document.querySelector('.visor')?.remove(); }

function postHtml(p) {
  const foto = p.foto_id && p.resposta?.foto_id && typeof dsfLado === 'function' ? dsfLado(p) : p.foto_id ? `<div class="midia"><img class="foto" src="/api/xp/fotos/${p.foto_id}" alt="Foto de ${esc(p.autor)}" loading="lazy" decoding="async" data-duplo="${p.id}"><div class="coracao">${ICO.heart}</div></div>` : '';
  const anexo = blocoSessao(p) + blocoRefeicao(p);
  return `<article class="post" data-post="${p.id}">
    <div class="cab"><button class="avatar-btn" data-perfil="${p.autor_id}" aria-label="Perfil de ${esc(p.autor)}">${avatarAnel(p.autor_id, p.autor, p.ativo_hoje)}</button>
      <div class="meio"><button class="nome" data-perfil="${p.autor_id}">${esc(p.autor)}</button>${papelSelo(p.papel, p.verificado)}${p.de_fora ? `<small>${esc(p.academia)}</small>` : p.publico && escopoFeed === 'geral' ? `<small>${esc(p.academia)}</small>` : p.treino ? `<small>treinou hoje</small>` : ''}</div>
      <button class="icone-btn" data-menu="${p.id}" data-meu="${p.autor_id === eu.id ? 1 : 0}" aria-label="Opções">${ICO.mais}</button></div>
    ${foto}${anexo ? `<div class="anexo-wrap" style="padding:${foto ? '10px' : '0'} 14px 0">${anexo}</div>` : ''}${typeof dsfNoPost === 'function' ? dsfNoPost(p) : ''}
    <div class="acoes"><button class="icone-btn ${p.curti ? 'curtido' : ''}" data-curtir="${p.id}" aria-label="Curtir (segure pra reagir)">${p.curti && p.minha_reacao && p.minha_reacao !== 'coracao' ? `<span class="dz-emo">${EMO[p.minha_reacao]}</span>` : ICO.heart}</button>
      <button class="icone-btn" data-comentar="${p.id}" aria-label="Comentar">${ICO.com}</button>
      ${p.autor_id !== eu.id && !p.de_fora ? `<button class="icone-btn" data-dm="${p.autor_id}" aria-label="Mandar mensagem">${ICO.dm}</button>` : ''}${typeof dsfBotaoAceito === 'function' ? dsfBotaoAceito(p) : ''}</div>
    <div class="meta" data-n="${p.id}">${p.reacoes?.length && p.curtidas ? `<span class="dz-emos">${p.reacoes.slice(0, 3).map((k) => EMO[k]).join('')}</span> ` : ''}${p.curtidas} ${p.curtidas === 1 ? 'curtida' : 'curtidas'}</div>
    ${p.texto ? `<div class="txt"><b>${esc(p.autor)}</b>${esc(p.texto)}</div>` : ''}
    ${p.comentarios ? `<button class="vercom" data-comentar="${p.id}">Ver ${p.comentarios === 1 ? 'o comentário' : `os ${p.comentarios} comentários`}</button>` : ''}
    <time class="quando-post">${quando(p.criado_em)}${p.publico ? ` · ${ICO.globo} comunidade geral` : ''}${p.so_parceiros ? ' · só parceiros' : ''}</time>
  </article>`;
}

let ultimoPost = null, escopoFeed = 'academia';
async function telaFeed() {
  view.className = 'view cheia';
  const geral = escopoFeed === 'geral';
  view.innerHTML = `<div class="pilulas escopo" role="group" aria-label="Comunidade"><button data-escopo="academia" aria-pressed="${!geral}">${ICO.clube} Minha academia</button><button data-escopo="geral" aria-pressed="${geral}">${ICO.globo} Geral</button><button data-reels aria-label="Ver em tela cheia">▶</button></div>`
    + (geral ? '<p class="dica-geral">Posts de alunos de todas as academias que usam o app. Só aparece aqui quem escolheu "Todos" ao postar.</p>' : '<div class="stories" id="stories"></div>' + (eu.papel === 'academia' ? '' : (estadoPush() === 'bloqueado' ? '' : cartaoPush())) + '<div id="dz-social" class="dz-social"></div>') + '<div id="posts"></div>';
  ultimoPost = null;
  const st = geral ? null : api('/api/xp/hoje').then((r) => { stories = r; const b = $('#stories'); if (b) b.innerHTML = storiesHtml(); }).catch(() => {});
  if (!geral) pintarExtra().catch(() => {});
  await Promise.all([st, maisPosts()]);
}
async function maisPosts() {
  const posts = await api(`/api/xp/feed?escopo=${escopoFeed}${ultimoPost ? `&antes=${ultimoPost}` : ''}`);
  const box = $('#posts');
  if (!box) return;
  $('.mais-feed')?.remove();
  if (!posts.length && !ultimoPost) box.innerHTML = escopoFeed === 'geral' ? '<div class="vazio"><b>A comunidade geral ainda está vazia</b>Ao postar, escolha "Todos" para aparecer aqui.</div>' : '<div class="vazio"><b>Ninguém postou ainda</b>Seja o primeiro: toque no + e mostre seu treino.</div>';
  box.insertAdjacentHTML('beforeend', posts.map(postHtml).join(''));
  if (posts.length) ultimoPost = posts[posts.length - 1].id;
  if (posts.length === 20) box.insertAdjacentHTML('afterend', '<button class="btn sec mais-feed" data-acao="mais-posts">Ver mais</button>');
  else if (escopoFeed === 'academia' && ultimoPost && !$('#dz-fim')) fimDoFeed(box);
}

async function treinei() {
  const antes = eu.nivel;
  const r = await api('/api/xp/treinei', { method: 'POST' });
  await carregarEu();
  festa(r.ganho, r.dobro ? `XP em dobro! +${r.dobro} extra ⚡` : eu.nivel > antes ? `Subiu para o nível ${eu.nivel}!` : r.escudo_novo ? `${r.sequencia} dias seguidos! Ganhou um 🛡️ escudo` : `${r.sequencia} ${r.sequencia === 1 ? 'dia' : 'dias'} seguidos 🔥`);
  if (location.hash === '' || location.hash === '#feed') telaFeed();
  else if (location.hash === '#treino') telaTreino();
  depoisDoTreino();
}

async function curtir(id, btn) {
  const bs = document.querySelectorAll(`[data-curtir="${id}"]`), antes = bs[0]?.classList.contains('curtido');
  bs.forEach((b) => b.classList.toggle('curtido', !antes)); // otimista: o coração enche no toque
  const r = await api(`/api/xp/posts/${id}/curtir`, { method: 'POST' }).catch((e) => { bs.forEach((b) => b.classList.toggle('curtido', !!antes)); throw e; });
  pintarReacao(id, r);
  document.querySelectorAll(`[data-n="${id}"]`).forEach((m) => { m.textContent = m.dataset.curto !== undefined ? r.curtidas : `${r.curtidas} ${r.curtidas === 1 ? 'curtida' : 'curtidas'}`; });
  if (r.curti && jogo && !jogo.bau.aberto) pintarDia();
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

function postar(sessaoId, refeicaoId, fotoPronta, opc = {}) {
  let foto = fotoPronta || null, publico = escopoFeed === 'geral', quem = publico ? '1' : '0';
  const f = folha(`<h2>Novo post</h2>${sessaoId ? `<p style="margin:0;color:var(--suave);display:flex;gap:8px;align-items:center">${ICO.halter} Seu treino vai junto no post.</p>` : ''}${refeicaoId ? `<p style="margin:0;color:var(--suave);display:flex;gap:8px;align-items:center">${ICO.prato} Sua refeição vai junto no post.</p>` : ''}
    <input type="file" accept="image/*" id="arq" hidden>
    <button class="escolher-foto" id="escolher">${ICO.cam}<span>Escolher foto do treino</span></button>
    <img class="previa" id="previa" alt="Prévia da foto" hidden><div id="figs"></div>
    <div class="campo"><label for="legenda">Legenda</label><textarea id="legenda" rows="3" maxlength="1000" placeholder="Como foi o treino?"></textarea></div>
    <div id="dsf-campo"></div>
    <b>Quem pode ver</b><div class="abas" id="quem"><button data-v="0" aria-pressed="${!publico}">${ICO.clube} Minha academia</button><button data-v="1" aria-pressed="${publico}">${ICO.globo} Todos</button><button data-v="2" aria-pressed="false">Parceiros</button></div>
    <small id="dsf-dica" hidden style="color:var(--suave)">Só você e as pessoas que você marcou como parceiro de treino (até 10). Ninguém é avisado.</small>
    ${eu.treinou_hoje ? '' : '<p style="margin:0;color:var(--suave);font-size:14px">Dica: marque "Treinei hoje" antes de postar para ganhar o bônus da foto.</p>'}
    <button class="btn total" id="publicar">Publicar</button>`);
  const comFigs = (base) => { if (typeof soFigurinhas === 'function') soFigurinhas($('#figs', f), base, (u) => { foto = u; $('#previa', f).src = u; }); };
  if (foto) { $('#previa', f).src = foto; $('#previa', f).hidden = false; $('#escolher', f).hidden = true; comFigs(foto); }
  $('#quem', f).onclick = (e) => { const b = e.target.closest('[data-v]'); if (!b) return; quem = b.dataset.v; publico = quem === '1'; $('#dsf-dica', f).hidden = quem !== '2'; $('#quem', f).querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); };
  if (typeof dsfCampoPostar === 'function') dsfCampoPostar($('#dsf-campo', f), opc);
  $('#escolher', f).onclick = () => $('#arq', f).click();
  $('#arq', f).onchange = async (e) => {
    const a = e.target.files[0];
    if (!a) return;
    try { foto = await reduzir(a); $('#previa', f).src = foto; $('#previa', f).hidden = false; $('#escolher', f).hidden = true; comFigs(foto); } catch (err) { toast(err.message); }
  };
  $('#publicar', f).onclick = async (e) => {
    e.target.disabled = true;
    try {
      const r = await api('/api/xp/posts', { method: 'POST', body: { texto: $('#legenda', f).value, foto, publico, parceiros: quem === '2', sessao_id: sessaoId || undefined, refeicao_id: refeicaoId || undefined, desafio_id: Number($('#dsf-campo', f).dataset.desafio) || undefined, resposta_de: opc.resposta?.id } });
      f.remove();
      toast(r.bonus ? `Publicado! +${r.bonus} XP pela foto do treino.` : 'Publicado!');
      await carregarEu();
      escopoFeed = publico ? 'geral' : 'academia';
      location.hash = '#feed'; telaFeed();
    } catch (err) { toast(err.message); e.target.disabled = false; }
  };
}

// ---------- Ranking ----------
// ---------- Comunidade: ranking, clubes e busca de pessoas ----------
let periodo = 'semana', secaoRank = 'geral', pessoasCache = null;
// Sem acento e sem caixa: "joao" acha "João"
const semAcento = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
async function buscarPessoas(e) {
  const q = semAcento(e.target.value.trim());
  $('#comunidade').hidden = !!q; $('#achados').hidden = !q;
  if (!q) return;
  pessoasCache ??= await api('/api/xp/pessoas');
  const achados = pessoasCache.filter((p) => semAcento(p.nome).includes(q));
  $('#achados').innerHTML = achados.length ? achados.slice(0, 50).map((p) => `<button class="item" data-perfil="${p.id}">${avatar(p.id, p.nome)}<span class="meio"><b>${esc(p.nome)}${papelSelo(p.papel)}</b><small>${p.papel === 'personal' ? 'Personal da academia' : 'Aluno da academia'}</small></span></button>`).join('')
    : `<div class="vazio"><b>Ninguém com esse nome</b>Confira a grafia ou convide a pessoa para o app.</div>`;
}

// ---------- Notificações ----------
const FRASE_NOTIF = { curtida: 'curtiu seu post.', comentario: 'comentou:', clube: 'entrou no seu clube', personal: 'escolheu você como personal. Veja a evolução e a alimentação no perfil.', seguir: 'começou a seguir você.', duelo: '', liga: '', desafio: 'aceitou seu desafio. Veja o treino.' };
async function telaNotificacoes() {
  const ns = await api('/api/xp/notificacoes');
  $('#novas').hidden = true;
  const push = cartaoPush();
  if (!ns.length) { view.innerHTML = push + '<div class="vazio"><b>Nenhuma notificação ainda</b>Quando curtirem, comentarem, seguirem você ou entrarem no seu clube, aparece aqui.</div>'; return; }
  const hoje = new Date().toDateString();
  const grupos = [['Hoje', ns.filter((n) => new Date(n.criado_em).toDateString() === hoje)], ['Antes', ns.filter((n) => new Date(n.criado_em).toDateString() !== hoje)]];
  view.innerHTML = push + grupos.filter(([, l]) => l.length).map(([t, l]) => `<section><h3 class="grupo-notif">${t}</h3><div class="lista">${l.map((n) => {
    if (n.tipo === 'liga') return `<button class="notif ${n.lida ? '' : 'nova'}" data-ir="ranking"><span class="avatar" style="background:var(--ouro-fundo)">🏆</span><span class="meio">${esc(n.texto)}<small>${quando(n.criado_em)}</small></span></button>`;
    if (n.tipo === 'destaque') return `<button class="notif ${n.lida ? '' : 'nova'}" data-ir="feed"><span class="avatar" style="background:var(--ouro-fundo)">⭐</span><span class="meio">${esc(n.texto)}<small>${quando(n.criado_em)}</small></span></button>`;
    const alvo = n.tipo === 'passou' ? 'data-ir="ranking"' : n.tipo === 'nota' ? 'data-ir="feed"' : n.tipo === 'duelo' || n.tipo === 'dupla' ? 'data-ir="feed"' : n.tipo === 'clube' ? `data-clube="${n.clube_id}"` : n.tipo === 'personal' || n.tipo === 'seguir' ? `data-perfil="${n.autor_id}"` : `data-notif-post="${n.post_id}"`;
    const extra = n.tipo === 'comentario' || n.tipo === 'duelo' || n.tipo === 'dupla' || n.tipo === 'passou' || n.tipo === 'nota' ? ` ${esc(n.texto)}` : n.tipo === 'clube' ? ` ${esc(n.clube)}.` : '';
    return `<button class="notif ${n.lida ? '' : 'nova'}" ${alvo}>${avatar(n.autor_id, n.autor, '')}<span class="meio"><b>${esc(n.autor)}</b> ${n.tipo === 'personal' && n.texto ? esc(n.texto) : FRASE_NOTIF[n.tipo] || ''}${extra}<small>${quando(n.criado_em)}</small></span>${n.foto_id ? `<img class="miniatura" src="/api/xp/fotos/${n.foto_id}" alt="">` : ''}</button>`;
  }).join('')}</div></section>`).join('');
}
async function verPost(id) {
  const p = await api(`/api/xp/posts/${id}`);
  const f = folha(postHtml(p));
  f.querySelector('.folha').style.padding = '8px 0 20px';
}
async function checarNovas() {
  const r = await api('/api/xp/notificacoes/novas');
  $('#novas').hidden = !r.n || location.hash === '#notificacoes';
}

// ---------- Personal: meus alunos ----------
async function telaAlunos() {
  const xs = await api('/api/xp/alunos');
  const dias = (d) => (d ? Math.round((Date.parse(new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })) - Date.parse(d)) / 864e5) : null);
  const status = (x) => {
    const d = dias(x.ultimo_treino);
    if (d === null) return '<span class="etiqueta meio-tom">Nunca treinou</span>';
    if (d === 0) return '<span class="etiqueta ok">Treinou hoje</span>';
    if (d >= 7) return `<span class="etiqueta alerta">Sumiu há ${d} dias</span>`;
    return `<span class="etiqueta meio-tom">${d === 1 ? 'Ontem' : `Há ${d} dias`}</span>`;
  };
  const linha = (x) => `<button class="item" data-perfil="${x.id}">${avatar(x.id, x.nome)}<span class="meio"><b>${esc(x.nome)}</b><small>${x.treinos_7d} ${x.treinos_7d === 1 ? 'treino' : 'treinos'} na semana${x.ultima_sessao ? ` · ${esc(x.ultima_sessao)}` : ''}${x.kcal_hoje ? ` · ${x.kcal_hoje} kcal hoje` : ''}</small></span><span class="dir">${status(x)}</span></button>`;
  const meus = xs.filter((x) => x.meu), outros = xs.filter((x) => !x.meu);
  view.innerHTML = '<div id="pt" style="display:flex;flex-direction:column;gap:12px;margin-bottom:16px"><div class="dia esqueleto"></div></div>' + (!xs.length ? '<div class="vazio"><b>Nenhum aluno no app ainda</b>Peça para a recepção mandar o link do app no grupo da academia.</div>'
    : `<section><h3 class="grupo-notif">Seus alunos (${meus.length})</h3>${meus.length ? `<div class="lista">${meus.map(linha).join('')}</div>` : '<p style="margin:0;color:var(--suave);font-size:14px">Ninguém te escolheu ainda. O aluno escolhe em Perfil, no botão "Meu personal".</p>'}</section>
      <section><h3 class="grupo-notif">Outros alunos da academia (${outros.length})</h3>${outros.length ? `<div class="lista">${outros.map(linha).join('')}</div>` : ''}<p style="margin:8px 0 0;color:var(--suave);font-size:13px">Quem sumiu aparece primeiro.</p></section>`);
  pintarPersonal($('#pt'));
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
let perfilAtual = null;
async function telaPerfil(id, aba = 'posts') {
  const meu = !id || Number(id) === eu.id;
  const p = meu ? eu : await api(`/api/xp/perfil/${id}`);
  const posts = await api(`/api/xp/feed?autor=${p.id}${p.de_fora ? '&escopo=geral' : ''}`);
  const pct = Math.round(((p.xp - p.inicio) / (p.proximo - p.inicio)) * 100);
  const academia = p.papel === 'academia';
  const evolucao = !academia && (meu || (eu.papel === 'personal' && !p.de_fora));
  perfilAtual = { p, meu, posts };
  $('#titulo').innerHTML = esc(meu ? eu.nome : p.nome);
  view.innerHTML = `<section style="display:flex;flex-direction:column;gap:12px">
      <div class="perfil-topo">${avatarAnel(p.id, p.nome, p.treinou_hoje, 'xg')}<div class="numeros"><div><b>${posts.length === 20 ? '20+' : posts.length}</b><small>posts</small></div><button data-rede="seguidores"><b>${p.seguidores || 0}</b><small>seguidores</small></button><button data-rede="seguindo"><b>${p.seguindo || 0}</b><small>seguindo</small></button></div></div>
      <div class="perfil-info"><h2>${esc(p.nome)}${papelSelo(p.papel, p.verificado)}</h2>${p.usuario ? `<span class="usuario">@${esc(p.usuario)}</span>` : ''}${p.papel === 'academia' ? '' : `<span class="nivel">${p.sequencia ? `${ICO.fogo} ${p.sequencia} ${p.sequencia === 1 ? 'dia' : 'dias'} · ` : ''}Nível ${p.nivel} · ${p.treinos} ${p.treinos === 1 ? 'treino' : 'treinos'}</span>`}${p.de_fora ? `<p style="color:var(--suave)">${ICO.globo} ${esc(p.academia)}</p>` : ''}${p.bio ? `<p>${esc(p.bio)}</p>` : ''}${p.link ? `<a class="link-bio" href="${esc(p.link)}" target="_blank" rel="noopener nofollow ugc">${ICO.globo} ${esc(p.link.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''))}</a>` : ''}${p.personal ? `<p style="color:var(--suave);font-size:14px">Personal: <button class="link" data-perfil="${p.personal.id}">${esc(p.personal.nome)}</button>${meu ? ' · <button class="link" data-acao="personal">trocar</button>' : ''}</p>` : meu && eu.papel === 'aluno' ? '<p style="font-size:14px"><button class="link" data-acao="personal">+ Escolher meu personal</button></p>' : ''}
        ${p.papel === 'academia' ? '' : `<div style="display:flex;align-items:center;gap:10px;margin-top:10px"><div class="barra" style="flex:1"><i style="width:${pct}%"></i></div><small style="color:var(--suave);font-size:12px">${p.xp} XP · faltam ${p.proximo - p.xp} p/ nível ${p.nivel + 1}</small></div>`}</div>
      ${academia ? '' : '<div class="dz-selos" id="dz-selos"></div>'}<div class="perfil-botoes">${meu ? `<button class="btn sec peq" data-acao="editar">Editar perfil</button><button class="btn sec peq" data-acao="config" aria-label="Configurações">${ICO.engrenagem}</button>${eu.papel !== 'academia' && typeof dsfBotaoMeus === 'function' ? dsfBotaoMeus() : ''}${eu.papel === 'academia' ? '' : eu.papel === 'personal' ? '<button class="btn peq" data-ir="alunos">Meus alunos</button>' : `<button class="btn peq" data-fichas="${eu.id}">${ICO.halter} Ficha</button>`}`
        : p.de_fora ? botaoSeguir(p) : `${botaoSeguir(p)}<button class="btn sec peq" data-dm="${p.id}">Mensagem</button>${!academia && eu.papel !== 'academia' ? `<button class="btn sec peq" data-desafiar="${p.id}">Desafiar</button><button class="btn sec peq" data-dz-dupla="${p.id}">🔥 Dupla</button>${typeof dsfBotaoParceiro === 'function' ? dsfBotaoParceiro(p) : ''}` : ''}${p.personal?.id === eu.id ? `<button class="btn peq" data-fichas="${p.id}">Ficha</button><button class="btn sec peq" data-ir="comida/${p.id}">Alimentação</button>` : ''}${p.papel === 'personal' && eu.papel !== 'personal' && eu.personal?.id !== p.id ? `<button class="btn sec peq" data-ser-personal="${p.id}">Escolher como meu personal</button>` : ''}`}</div></section>
    <div><div class="abas-perfil" style="grid-template-columns:repeat(${(evolucao ? 2 : 1) + (p.de_fora || academia ? 0 : 1)},1fr)"><button data-aba-perfil="posts" aria-pressed="${aba === 'posts'}" aria-label="Posts">${ICO.grade}</button>${evolucao ? `<button data-aba-perfil="evolucao" aria-pressed="${aba === 'evolucao'}" aria-label="Evolução">${ICO.halter}</button>` : ''}${p.de_fora || academia ? '' : `<button data-aba-perfil="calendario" aria-pressed="${aba === 'calendario'}" aria-label="Calendário">${ICO.cal}</button>`}</div>
      <div id="aba-perfil"></div></div>`;
  view._posts = posts;
  if (!academia) pintarSelos(p.id);
  await abaPerfil(aba);
}
const botaoSeguir = (p, peq = 'peq') => `<button class="btn ${p.eu_sigo ? 'sec' : ''} ${peq}" data-seguir="${p.id}" data-sigo="${p.eu_sigo ? 1 : 0}">${p.eu_sigo ? 'Seguindo' : 'Seguir'}</button>`;

// Seguir / deixar de seguir: atualiza o botão e os números na hora
async function seguir(b) {
  const id = Number(b.dataset.seguir), sigo = b.dataset.sigo === '1';
  if (sigo && !confirm('Deixar de seguir?')) return;
  b.disabled = true;
  const r = await api(`/api/xp/seguir/${id}`, { method: 'POST', body: { seguir: !sigo } });
  eu.seguindo = Math.max(0, (eu.seguindo || 0) + (sigo ? -1 : 1));
  b.outerHTML = botaoSeguir({ id, eu_sigo: r.eu_sigo }, b.classList.contains('peq') ? 'peq' : 'mini');
  if (perfilAtual && perfilAtual.p.id === id && !perfilAtual.meu) {
    perfilAtual.p.eu_sigo = r.eu_sigo; perfilAtual.p.seguidores = r.seguidores;
    const n = document.querySelector('[data-rede="seguidores"] b'); if (n) n.textContent = r.seguidores;
  } else if (perfilAtual?.meu) {
    const n = document.querySelector('[data-rede="seguindo"] b'); if (n) n.textContent = eu.seguindo;
  }
}

// Lista de seguidores ou seguindo, como no Instagram
async function listaRede(tipo) {
  const { p } = perfilAtual;
  const f = folha(`<h2 style="text-align:center">${tipo === 'seguidores' ? 'Seguidores' : 'Seguindo'}</h2><div class="lista" id="rede"><div class="vazio">Carregando...</div></div>`);
  const ps = await api(`/api/xp/perfil/${p.id}/${tipo}`);
  f.querySelector('#rede').innerHTML = ps.length ? ps.map((x) => `<div class="item">${avatar(x.id, x.nome)}<button class="meio link-rede" data-perfil="${x.id}"><b>${esc(x.nome)}${papelSelo(x.papel, x.verificado)}</b>${x.usuario ? `<small>@${esc(x.usuario)}</small>` : ''}</button>${x.id === eu.id ? '' : botaoSeguir(x, 'mini')}</div>`).join('')
    : `<div class="vazio">${tipo === 'seguidores' ? 'Ninguém segue ainda.' : 'Ainda não segue ninguém.'}</div>`;
}

async function abaPerfil(aba) {
  const { p, meu, posts } = perfilAtual;
  document.querySelectorAll('[data-aba-perfil]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.abaPerfil === aba));
  const box = $('#aba-perfil');
  const outro = meu ? null : p.id;
  if (aba === 'posts') {
    box.innerHTML = posts.length ? `<div class="grade">${posts.map((x) => `<button class="${x.foto_id ? 'com-foto' : ''}" data-ver="${x.id}">${x.foto_id ? `<img src="/api/xp/fotos/${x.foto_id}" alt="" loading="lazy">` : esc((x.texto || '').slice(0, 80))}${x.sessao_id ? `<span class="marca">${ICO.halter}</span>` : x.refeicao_id ? `<span class="marca">${ICO.prato}</span>` : ''}</button>`).join('')}</div>`
      : `<div class="vazio"><b>Nenhum post ainda</b>${meu ? 'Toque no + e mostre seu treino.' : ''}</div>`;
  } else {
    box.innerHTML = '<div class="vazio">Carregando...</div>';
    const html = aba === 'evolucao' ? (await blocoMusculos(outro)) + (await blocoEvolucao(outro)) : await blocoCalendario(outro).catch(() => '<div class="vazio">Sem dados.</div>');
    box.innerHTML = `<div style="padding-top:16px;display:flex;flex-direction:column;gap:12px">${html}</div>`;
  }
}
function editarPerfil() {
  const f = folha(`<h2>Editar perfil</h2>
    <div class="foto-perfil"><span id="pf-av">${avatar(eu.id, eu.nome, 'xg')}</span><input type="file" accept="image/*" id="pf-arq" hidden>
      <div style="display:flex;flex-direction:column;gap:6px"><button class="btn sec peq" id="pf-trocar">${ICO.cam} Trocar foto</button>${eu.foto_id ? '<button class="btn sec peq" id="pf-tirar">Remover foto</button>' : ''}</div></div>
    <div class="campo"><label for="pn">Nome</label><input id="pn" maxlength="60" value="${esc(eu.nome)}"></div>
    <div class="campo"><label for="pu">Seu @ no ${esc(document.title)}</label><input id="pu" maxlength="21" autocapitalize="none" autocomplete="off" spellcheck="false" value="@${esc(eu.usuario || '')}"></div>
    <div class="campo"><label for="pb">Bio</label><textarea id="pb" rows="2" maxlength="160" placeholder="${eu.papel === 'academia' ? 'Ex.: horários, endereço, modalidades' : 'Ex.: foco em hipertrofia, treino de manhã'}">${esc(eu.bio || '')}</textarea></div>
    <div class="campo"><label for="pl">Link</label><input id="pl" maxlength="200" inputmode="url" autocapitalize="none" placeholder="Ex.: seu Instagram ou site" value="${esc(eu.link || '')}"></div>
    <button class="btn total" id="salvar">Salvar</button>`);
  const foto = async (dados) => {
    try {
      await api('/api/xp/eu/foto', { method: 'PUT', body: { foto: dados } });
      await carregarEu();
      $('#pf-av', f).innerHTML = avatar(eu.id, eu.nome, 'xg');
      toast(dados ? 'Foto de perfil trocada' : 'Foto removida');
    } catch (err) { toast(err.message); }
  };
  $('#pf-trocar', f).onclick = () => $('#pf-arq', f).click();
  $('#pf-arq', f).onchange = async (e) => { const a = e.target.files[0]; if (a) await foto(await reduzir(a)); };
  if ($('#pf-tirar', f)) $('#pf-tirar', f).onclick = () => foto(null);
  $('#salvar', f).onclick = async () => {
    try { await api('/api/xp/eu', { method: 'PUT', body: { nome: $('#pn', f).value, usuario: $('#pu', f).value, bio: $('#pb', f).value, link: $('#pl', f).value } }); f.remove(); await carregarEu(); telaPerfil(); toast('Perfil salvo'); } catch (err) { toast(err.message); }
  };
}

// ---------- Configurações: tema, conta ----------
function aplicarTema(t) {
  try { localStorage.setItem('gm-tema', t); } catch {}
  const c = t === 'auto' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'claro' : 'escuro') : t;
  document.documentElement.dataset.tema = c;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', c === 'claro' ? '#FFFFFF' : '#000000');
}
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', () => { let t = 'auto'; try { t = localStorage.getItem('gm-tema') || 'auto'; } catch {} if (t === 'auto') aplicarTema('auto'); });
function configuracoes() {
  let t = 'auto'; try { t = localStorage.getItem('gm-tema') || 'auto'; } catch {}
  const f = folha(`<h2>Configurações</h2>
    <div class="cfg-grupo"><b>Aparência</b><div class="seg" role="group" aria-label="Tema">${[['auto', 'Automático'], ['claro', 'Claro'], ['escuro', 'Escuro']].map(([k, n]) => `<button data-tema="${k}" aria-pressed="${t === k}">${n}</button>`).join('')}</div>
      <small>Automático segue o tema do seu celular.</small></div>
    <div class="lista cfg-lista">
      <button class="item" data-cfg="editar"><span class="meio"><b>Editar perfil</b><small>Foto, nome, @, bio e link</small></span>${ICO.seta}</button>
      ${typeof estadoPush === 'function' && estadoPush() === 'pedir' ? `<button class="item" data-cfg="push"><span class="meio"><b>Notificações</b><small>Avisar curtidas, duelos e mensagens</small></span>${ICO.seta}</button>` : ''}
      ${RAPIDO.ok ? `<button class="item" data-cfg="rapido"><span class="meio"><b>Entrar com ${RAPIDO.nome}</b><small>${ACESSO.conta()?.rapido ? 'Ativado neste aparelho' : 'Sem senha, em 1 toque'}</small></span>${ICO.seta}</button>` : ''}
      <button class="item" data-cfg="senha"><span class="meio"><b>Trocar senha</b></span>${ICO.seta}</button>
      <button class="item" data-cfg="sair"><span class="meio"><b style="color:var(--perigo)">Sair da conta</b></span></button>
      <button class="item" data-cfg="excluir"><span class="meio"><b>Excluir minha conta</b><small>Apaga seu perfil e seus dados do app</small></span>${ICO.seta}</button>
    </div>`);
  f.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.tema) { aplicarTema(b.dataset.tema); f.querySelectorAll('[data-tema]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }
    const c = b.dataset.cfg;
    if (c) f.remove();
    if (c === 'editar') editarPerfil();
    if (c === 'senha') trocarSenha();
    if (c === 'push' && typeof ligarPush === 'function') ligarPush().catch((err) => toast(err.message));
    if (c === 'sair') api('/api/xp/sair', { method: 'POST' }).finally(() => location.replace('/xp/entrar'));
    if (c === 'rapido') entradaRapida();
    if (c === 'excluir') excluirConta();
  });
}

// ---------- Login rápido (digital/Face ID) ----------
const RAPIDO = { ok: false, nome: /iPhone|iPad|Macintosh/.test(navigator.userAgent) ? 'Face ID' : /Android/.test(navigator.userAgent) ? 'a digital' : 'biometria' };
if (typeof ACESSO !== 'undefined') ACESSO.suporta().then((ok) => { RAPIDO.ok = ok; });
async function ativarRapido(f) {
  try { await ACESSO.cadastrar(); f?.remove(); toast(`Pronto! Na próxima vez, entre com ${RAPIDO.nome}`); }
  catch (err) { toast(err.message); }
}
async function entradaRapida() {
  const lista = await api('/api/xp/passkey').catch(() => []);
  const data = (d) => new Date(d).toLocaleDateString('pt-BR');
  const f = folha(`<h2>Entrar com ${RAPIDO.nome}</h2>
    <p style="margin:0;color:var(--suave);font-size:14px">Entra em 1 toque, sem digitar senha. A digital/Face ID fica no seu celular, o app nunca vê.</p>
    ${lista.length ? `<div class="lista cfg-lista">${lista.map((k) => `<div class="item"><span class="meio"><b>${esc(k.aparelho || 'Aparelho')}</b><small>Ativado em ${data(k.criado_em)}${k.usado_em ? ` · último uso ${data(k.usado_em)}` : ''}</small></span><button class="btn sec peq" data-tirar-pk="${k.id}">Remover</button></div>`).join('')}</div>` : ''}
    <button class="btn total" id="pk-ativar">${lista.length ? 'Ativar em mais um aparelho' : 'Ativar neste aparelho'}</button>`);
  ACESSO.preparar('cadastro');
  $('#pk-ativar', f).onclick = () => ativarRapido(f);
  f.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-tirar-pk]');
    if (!b || !confirm('Remover a entrada rápida desse aparelho?')) return;
    await api(`/api/xp/passkey/${b.dataset.tirarPk}`, { method: 'DELETE' });
    b.closest('.item').remove(); ACESSO.lembrar({ rapido: false }); toast('Removido');
  });
}
// Oferece uma vez, logo depois de entrar com senha num aparelho que tem digital/Face ID
async function oferecerRapido() {
  if (typeof ACESSO === 'undefined' || eu.papel === 'academia' || ACESSO.conta()?.rapido || localStorage.getItem('gm-oferta-rapido')) return;
  if (!(await ACESSO.suporta())) return;
  localStorage.setItem('gm-oferta-rapido', '1');
  const f = folha(`<h2>Entrar mais rápido?</h2><p style="margin:0;color:var(--suave)">Da próxima vez, entre com ${RAPIDO.nome} em 1 toque, sem digitar e-mail e senha.</p>
    <button class="btn total" id="of-sim">Usar ${RAPIDO.nome}</button><button class="btn sec total" id="of-nao">Agora não</button>`);
  ACESSO.preparar('cadastro');
  $('#of-sim', f).onclick = () => ativarRapido(f);
  $('#of-nao', f).onclick = () => f.remove();
}
// Tira a tela de carregamento assim que a primeira tela pintou
function fecharAbertura() {
  const a = document.getElementById('abertura');
  if (!a) return;
  a.classList.add('saindo');
  setTimeout(() => a.remove(), 260);
}

function trocarSenha() {
  const f = folha(`<h2>Trocar senha</h2>
    <div class="campo"><label for="sa">Senha atual (ou a provisória)</label><input id="sa" type="password" autocomplete="current-password"></div>
    <div class="campo"><label for="sn">Senha nova (mínimo 8)</label><input id="sn" type="password" autocomplete="new-password" minlength="8"></div>
    <button class="btn total" id="s-ok">Trocar senha</button>`);
  $('#s-ok', f).onclick = async () => {
    try { await api('/api/xp/eu/senha', { method: 'PUT', body: { atual: $('#sa', f).value, nova: $('#sn', f).value } }); f.remove(); toast('Senha trocada'); } catch (err) { toast(err.message); }
  };
}

// ---------- Navegação ----------
const TITULOS = { feed: null, ranking: 'Ranking', treino: 'Treino', aulas: 'Aulas', conversas: 'Conversas', perfil: 'Perfil', exercicio: 'Progresso', comida: 'Alimentação', clube: 'Clube', chat: 'Conversas', notificacoes: 'Notificações', alunos: 'Meus alunos', evolucao: 'Sua evolução' };
// Telas internas ganham a seta de voltar (no app instalado não existe o voltar do navegador)
const PAI = { evolucao: 'treino', exercicio: 'perfil', clube: 'ranking', notificacoes: 'feed', alunos: 'perfil', aulas: 'treino' };
const telaInterna = (tela, arg) => !!PAI[tela] || tela === 'comida' || (tela === 'perfil' && !!arg);
let navegou = false;
window.addEventListener('hashchange', () => { navegou = true; }, { once: true });
async function rotear() {
  clearInterval(pollChat);
  document.querySelector('.chat')?.remove();
  document.querySelectorAll('.fundo-folha').forEach((f) => f.remove());
  fecharStory();
  document.querySelector('.reels')?.remove();
  view.className = 'view';
  const [tela, arg] = (location.hash.slice(1) || 'feed').split('/');
  document.querySelectorAll('[data-ir]').forEach((b) => b.toggleAttribute('aria-current', false));
  const ativo = { evolucao: 'treino', chat: 'conversas', exercicio: 'perfil', clube: 'ranking', aulas: 'treino' }[tela] || (tela === 'comida' ? (arg ? 'perfil' : 'treino') : tela);
  document.querySelector(`[data-ir="${ativo}"]`)?.setAttribute('aria-current', 'page');
  const tit = TITULOS[tela] ?? TITULOS[ativo];
  $('#titulo').innerHTML = tit ? esc(tit) : esc(eu.academia);
  $('#titulo').classList.toggle('secao', !!tit);
  $('#voltar').hidden = !telaInterna(tela, arg);
  $('#voltar').onclick = () => (navegou && history.length > 1 ? history.back() : (location.hash = `#${PAI[tela] || (tela === 'comida' ? (arg ? `perfil/${arg}` : 'treino') : 'ranking')}`));
  scrollTo(0, 0);
  try {
    if (tela === 'ranking') await telaRanking();
    else if (tela === 'conversas') await telaConversas();
    else if (tela === 'chat') { await telaConversas(); await telaChat(arg); }
    else if (tela === 'perfil') await telaPerfil(arg);
    else if (tela === 'evolucao') await telaPerfil(null, 'evolucao');
    else if (tela === 'comida') await telaComida(arg);
    else if (tela === 'clube') await telaClube(arg);
    else if (tela === 'exercicio') await telaExercicio(arg, location.hash.split('/')[2]);
    else if (tela === 'notificacoes') await telaNotificacoes();
    else if (tela === 'alunos') await telaAlunos();
    else if (tela === 'treino') await telaTreino();
    else if (tela === 'aulas') { view.innerHTML = '<div id="sec" style="display:flex;flex-direction:column;gap:12px"></div>'; await telaAulas(); }
    else await telaFeed();
  } catch (err) { view.innerHTML = `<div class="vazio">${esc(err.message)}</div>`; }
}

document.addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  try {
    if (d.fecharStory !== undefined) fecharStory();
    else if (d.story !== undefined) { const i = Number(d.story); if (stories[i]) abrirStory(i); else if (i >= stories.length) fecharStory(); }
    else if (d.abaPerfil) await abaPerfil(d.abaPerfil);
    else if (d.seguir) await seguir(b);
    else if (d.rede) await listaRede(d.rede);
    else if (d.escopo) { escopoFeed = d.escopo; await telaFeed(); }
    else if (d.reels !== undefined) await abrirReels();
    else if (d.acao === 'personal') await escolherPersonal();
    else if (d.serPersonal) await definirPersonal(Number(d.serPersonal));
    else if (d.mdias) { musc.dias = Number(d.mdias); musc.grupo = null; await atualizarMusculos(); }
    else if (d.grupo !== undefined) { musc.grupo = musc.grupo === d.grupo ? null : d.grupo; await atualizarMusculos(); }
    else if (d.acao === 'corpo-comp') await compartilharCorpo();
    else if (d.notifPost) await verPost(d.notifPost);
    else if (d.secao) { secaoRank = d.secao; await telaRanking(); }
    else if (d.ir) location.hash = `#${d.ir}`;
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
    else if (d.acao === 'postar') { fecharStory(); postar(); }
    else if (d.acao === 'mais-posts') await maisPosts();
    else if (d.acao === 'nova-conversa') await novaConversa();
    else if (d.acao === 'editar') editarPerfil();
    else if (d.acao === 'config') configuracoes();
    else if (d.acao === 'sair') { await api('/api/xp/sair', { method: 'POST' }); location.replace('/xp/entrar'); }
    else if (d.periodo) { periodo = d.periodo; secaoRank = 'geral'; await telaRanking(); }
    else if (d.curtir) await curtir(d.curtir, b);
    else if (d.comentar) await comentarios(d.comentar);
    else if (d.menu) menuPost(d.menu, d.meu === '1');
    else if (d.dm) { fecharStory(); await abrirDireta(d.dm); }
    else if (d.chat) location.hash = `#chat/${d.chat}`;
    else if (d.perfil) { fecharStory(); document.querySelector('.fundo-folha')?.remove(); location.hash = Number(d.perfil) === eu.id ? '#perfil' : `#perfil/${d.perfil}`; }
    else if (d.ver) { const p = view._posts.find((x) => String(x.id) === d.ver); if (p) { const f = folha(postHtml(p)); f.querySelector('.folha').style.padding = '8px 0 20px'; } }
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
setInterval(() => { if (!document.hidden && eu) { api('/api/xp/conversas', { aoVivo: true }).then(atualizarBolinha).catch(() => {}); checarNovas().catch(() => {}); } }, 20000);

carregarEu(true).then(() => { rotear().then(() => { fecharAbertura(); preaquecer(); setTimeout(oferecerRapido, 1200); }); api('/api/xp/conversas').then(atualizarBolinha).catch(() => {}); checarNovas().catch(() => {}); }).catch(() => fecharAbertura());
