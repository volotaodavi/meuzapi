// MeuZapi XP: clubes (grupos de desafio dentro da academia) e o mapa de músculos do treino.
// Usa $, api, esc, toast, folha, eu, view, avatar, papelSelo, postHtml do xp.js (só em eventos).
'use strict';
const DESAFIO_NOME = { treinos: 'Mais treinos', xp: 'Mais XP', volume: 'Mais kg levantados' };
const valorDesafio = (d, m) => (d === 'volume' ? `${Number(m.volume).toLocaleString('pt-BR')} kg` : d === 'xp' ? `${m.xp} XP` : `${m.treinos} ${m.treinos === 1 ? 'treino' : 'treinos'}`);
const prazo = (fim) => {
  if (!fim) return 'sem data para acabar';
  const dias = Math.round((new Date(`${String(fim).slice(0, 10)}T12:00`) - new Date(new Date().toDateString() + ' 12:00')) / 86400000);
  return dias < 0 ? 'encerrado' : dias === 0 ? 'termina hoje' : `termina em ${dias} ${dias === 1 ? 'dia' : 'dias'}`;
};

async function telaClubes() {
  const cs = await api('/api/xp/clubes');
  $('#clubes').innerHTML = `<button class="btn sec" data-acao="criar-clube">${ICO.novo} Criar clube</button>
    ${cs.length ? `<div class="lista">${cs.map((c) => `<button class="item" data-clube="${c.id}">
      <span class="avatar" style="background:${c.sou_membro ? 'var(--verde)' : 'var(--sup2)'};color:${c.sou_membro ? '#04210F' : 'var(--texto)'}">${c.desafio === 'volume' ? '🏋️' : c.desafio === 'xp' ? '⚡' : '🔥'}</span>
      <span class="meio"><b>${esc(c.nome)}</b><small>${DESAFIO_NOME[c.desafio]} · ${c.membros} ${c.membros === 1 ? 'membro' : 'membros'} · ${prazo(c.fim)}</small></span>
      <span class="dir">${c.sou_membro ? '<span class="selo" style="margin:0">Você está</span>' : '<small>Entrar</small>'}</span></button>`).join('')}</div>`
    : '<div class="vazio">Nenhum clube ainda.<br>Crie um com a sua turma e disputem quem treina mais.</div>'}`;
}

function criarClube() {
  let desafio = 'treinos', dias = 30;
  const f = folha(`<h2>Novo clube</h2>
    <div class="campo"><label for="cnome">Nome</label><input id="cnome" maxlength="40" placeholder="Ex.: Turma das 6h"></div>
    <div class="campo"><label for="cdesc">Descrição (opcional)</label><input id="cdesc" maxlength="200" placeholder="Ex.: Quem faltar paga o açaí"></div>
    <b>Desafio</b><div class="abas" style="grid-template-columns:repeat(3,1fr)" id="cdes">${Object.entries(DESAFIO_NOME).map(([k, n]) => `<button data-v="${k}" aria-pressed="${k === desafio}" style="font-size:13px">${n}</button>`).join('')}</div>
    <b>Duração</b><div class="abas" style="grid-template-columns:repeat(4,1fr)" id="cdur">${[[7, '7 dias'], [30, '30 dias'], [90, '90 dias'], [0, 'Sem fim']].map(([k, n]) => `<button data-v="${k}" aria-pressed="${k === dias}">${n}</button>`).join('')}</div>
    <button class="btn total" id="ccriar">Criar e convidar a galera</button>`);
  const escolha = (sel, set) => { $(sel, f).onclick = (e) => { const b = e.target.closest('[data-v]'); if (!b) return; set(b.dataset.v); $(sel, f).querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); }; };
  escolha('#cdes', (v) => { desafio = v; });
  escolha('#cdur', (v) => { dias = Number(v); });
  $('#ccriar', f).onclick = async (e) => {
    e.target.disabled = true;
    try {
      const r = await api('/api/xp/clubes', { method: 'POST', body: { nome: $('#cnome', f).value, descricao: $('#cdesc', f).value, desafio, dias: dias || null } });
      f.remove(); toast('Clube criado. A conversa do clube já está em Conversas.');
      location.hash = `#clube/${r.id}`;
    } catch (err) { toast(err.message); e.target.disabled = false; }
  };
}

async function telaClube(id) {
  const c = await api(`/api/xp/clubes/${id}`);
  $('#titulo').textContent = c.nome;
  const medalha = ['🥇', '🥈', '🥉'];
  view.innerHTML = `<section class="treino">
      <h2>${esc(c.nome)}</h2>${c.descricao ? `<p>${esc(c.descricao)}</p>` : ''}
      <div class="linha"><div class="stat"><b>${c.membros.length}</b><small>membros</small></div><div class="stat"><b style="font-size:16px">${c.desafio_nome}</b><small>desafio</small></div>
        <div class="stat"><b style="font-size:16px">${prazo(c.fim).replace('termina ', '')}</b><small>${c.fim ? 'para acabar' : 'duração'}</small></div></div>
      ${c.sou_membro ? `<button class="btn" data-chat="${c.conversa_id}">${ICO.com} Conversa do clube</button>` : `<button class="btn" data-entrar-clube="${c.id}">Entrar no clube</button>`}</section>
    <h3 style="margin:4px 0 0">Ranking do desafio</h3>
    <div class="lista">${c.membros.map((m, i) => `<button class="item ${m.id === eu.id ? 'eu' : ''}" data-perfil="${m.id}"><span class="pos">${medalha[i] || i + 1}</span>${avatar(m.id, m.nome)}
      <span class="meio"><b>${m.id === eu.id ? 'Você' : esc(m.nome)}${papelSelo(m.papel)}</b><small>${m.treinos} ${m.treinos === 1 ? 'treino' : 'treinos'} · ${m.xp} XP</small></span><span class="dir pontos">${valorDesafio(c.desafio, m)}</span></button>`).join('')}</div>
    <h3 style="margin:4px 0 0">Posts do clube</h3><div id="posts-clube"><div class="vazio">Carregando...</div></div>
    ${c.sou_membro ? `<button class="btn sec" data-sair-clube="${c.id}">Sair do clube</button>` : ''}
    ${c.criador_id === eu.id ? `<button class="btn sec" data-apagar-clube="${c.id}" style="color:var(--perigo)">Apagar clube</button>` : ''}`;
  const posts = await api(`/api/xp/feed?clube=${c.id}`);
  view._posts = posts;
  $('#posts-clube').innerHTML = posts.length ? posts.map(postHtml).join('') : '<div class="vazio">Ninguém do clube postou ainda.</div>';
}

// ---------- Mapa de músculos (frente e costas) ----------
// Cada grupo do catálogo acende as partes do corpo. Formas simples, sem imagem externa.
const PARTES = {
  frente: {
    Ombros: ['M30 40 q-9 2 -10 12 l9 2 z', 'M70 40 q9 2 10 12 l-9 2 z'],
    Peito: ['M33 42 h16 v15 q-9 3 -16 -3 z', 'M51 42 h16 v12 q-7 6 -16 3 z'],
    Bíceps: ['M20 56 q-3 10 -1 18 h7 l2 -18 z', 'M80 56 q3 10 1 18 h-7 l-2 -18 z'],
    Abdômen: ['M38 60 h24 v26 q-12 5 -24 0 z'],
    Pernas: ['M36 92 h13 l-2 40 h-10 z', 'M51 92 h13 l-1 40 h-10 z'],
    Panturrilha: ['M38 136 h8 l-1 26 h-6 z', 'M54 136 h8 l-1 26 h-6 z'],
  },
  costas: {
    Ombros: ['M30 40 q-9 2 -10 12 l9 2 z', 'M70 40 q9 2 10 12 l-9 2 z'],
    Costas: ['M33 42 h34 l-4 36 q-13 6 -26 0 z'],
    Tríceps: ['M20 56 q-3 10 -1 18 h7 l2 -18 z', 'M80 56 q3 10 1 18 h-7 l-2 -18 z'],
    Glúteos: ['M36 84 h28 v14 q-14 6 -28 0 z'],
    Pernas: ['M36 100 h13 l-2 32 h-10 z', 'M51 100 h13 l-1 32 h-10 z'],
    Panturrilha: ['M37 136 h9 l-1 26 h-7 z', 'M54 136 h9 l-1 26 h-7 z'],
  },
};
function corpoSVG(grupos, { largura = 240, verde = '#4ADE80', apagado = '#22312A', fundo = 'none' } = {}) {
  const ativos = new Set(grupos);
  const figura = (lado, dx) => `<g transform="translate(${dx} 0)">
    <circle cx="50" cy="24" r="11" fill="${apagado}"/><path d="M28 38 h44 l10 40 -6 2 -6 -26 -2 40 h-36 l-2 -40 -6 26 -6 -2 z" fill="${apagado}" opacity=".55"/>
    <path d="M34 92 h32 l-3 74 h-10 l-3 -60 -3 60 h-10 z" fill="${apagado}" opacity=".55"/>
    ${Object.entries(PARTES[lado]).map(([g, ds]) => ds.map((d) => `<path d="${d}" fill="${ativos.has(g) ? verde : apagado}"/>`).join('')).join('')}
    <text x="50" y="182" text-anchor="middle" font-size="10" fill="#9DB0A4" font-family="Onest, sans-serif">${lado === 'frente' ? 'Frente' : 'Costas'}</text></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 190" width="${largura}" style="background:${fondoSeguro(fundo)}" role="img" aria-label="Músculos trabalhados: ${esc(grupos.join(', ') || 'nenhum')}">${figura('frente', 0)}${figura('costas', 110)}</svg>`;
}
const fondoSeguro = (c) => (/^(none|#[0-9a-f]{3,8})$/i.test(c) ? c : 'none');
// SVG vira imagem para o card do Stories (canvas)
function imagemCorpo(grupos) {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => ok(null);
    img.src = URL.createObjectURL(new Blob([corpoSVG(grupos, { largura: 630 })], { type: 'image/svg+xml' }));
  });
}
