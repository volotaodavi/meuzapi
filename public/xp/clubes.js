// App do aluno (integrado à MeuZapi): clubes (grupos de desafio dentro da academia) e o mapa de músculos do treino.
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
      <span class="avatar" style="border-radius:14px;font-size:18px;background:${c.sou_membro ? 'var(--verde)' : 'var(--sup2)'};color:${c.sou_membro ? '#04210F' : 'var(--texto)'}">${esc(c.nome.trim()[0] || '?').toUpperCase()}</span>
      <span class="meio"><b>${esc(c.nome)}</b><small>${DESAFIO_NOME[c.desafio]}, ${c.membros} ${c.membros === 1 ? 'membro' : 'membros'}</small></span>
      <span class="dir"><small>${c.sou_membro ? prazo(c.fim).replace('termina ', '') : 'Entrar'}</small></span></button>`).join('')}</div>`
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
// Anatomia desenhada do lado esquerdo e espelhada. A cor diz quantas séries cada grupo recebeu.
const MUSCULOS = {
  frente: [
    ['Costas', 'M50 29 C46 30 41 33 37 36 L47 37 Z'],
    ['Ombros', 'M37 36 C30 36 25 41 25 49 C27 51 30 51 32 49 C33 44 35 40 39 38 Z'],
    ['Peito', 'M49.5 38 L40 38 C35 41 33 46 33.5 51 C38 55.5 45 56 49.5 53.5 Z'],
    ['Bíceps', 'M25 51 C23 57 23 64 25 70 C28 71 30 70 31 67 C32 61 32.5 55 31.5 51 Z'],
    ['Bíceps', 'M24.5 72 C21.5 80 20.5 88 20.5 95 L25 96 C28 88 30 80 31 72 Z'],
    ['Abdômen', 'M49.5 57 L43 57 L43 64.5 L49.5 64.5 Z'],
    ['Abdômen', 'M49.5 66.5 L43 66.5 L43 74 L49.5 74 Z'],
    ['Abdômen', 'M49.5 76 L43 76 C43 83 46 89 49.5 91 Z'],
    ['Abdômen', 'M41.5 57 L35 55 C34 65 35 76 38 86 C40 88 41.5 86 41.5 82 Z'],
    ['Pernas', 'M48.5 96 C42 94 37 96 35 102 C33 115 34 130 37 142 C40 145 44 145 46.5 142 C48.5 128 49.5 112 48.5 96 Z'],
    ['Panturrilha', 'M38 153 C36 165 37 180 39 192 L44 192 C46 180 47 165 46 153 Z'],
  ],
  costas: [
    ['Costas', 'M50 28 L44 30.5 L36 36 L44 40 L50 51 Z'],
    ['Ombros', 'M37 36 C30 36 25 41 25 49 C27 51 30 51 32 49 C33 44 35 40 39 38 Z'],
    ['Costas', 'M49.5 53 L44 41.5 L37 39 C33.5 47 34 57 38 66 C42 72 46 76 49.5 78 Z'],
    ['Costas', 'M49.5 80.5 L43.5 77.5 L41.5 86 L49.5 88 Z'],
    ['Tríceps', 'M25 51 C23 57 23 64 25 70 C28 71 30 70 31 67 C32 61 32.5 55 31.5 51 Z'],
    ['Glúteos', 'M49.5 90 L40 89 C35 93 34 100 36 106 C40 110 46 110.5 49.5 107.5 Z'],
    ['Pernas', 'M48.5 111 C42 113 37 113 36 117 C35 128 36 138 38 146 L46.5 146 C48.5 134 49.5 122 48.5 111 Z'],
    ['Panturrilha', 'M38 152 C35 160 35 170 38 178 C41 180.5 44 178.5 46 170 C47 162 46.5 155 45.5 152 Z'],
  ],
};
// Partes que não são músculo de treino (cabeça, mãos, articulações, pés): só dão forma ao corpo
const BASE = {
  frente: ['M43 96 L57 96 L57 88 L43 88 Z', 'M37.5 146 C38 150 39 152 41 153 L44 153 C46 152 47 150 47 146 Z', 'M38.5 194 L44.5 194 L45.5 201 L34.5 201 Z', 'M20 96 C18 100 19 105 22 106 C24.5 105 25.5 100 25 97 Z'],
  costas: ['M24.5 72 C21.5 80 20.5 88 20.5 95 L25 96 C28 88 30 80 31 72 Z', 'M38.5 148 L46.5 148 L46 152 L38.5 152 Z', 'M39 180 L45 180 L44.5 194 L40 194 Z', 'M38.5 194 L44.5 194 L45.5 201 L34.5 201 Z', 'M20 96 C18 100 19 105 22 106 C24.5 105 25.5 100 25 97 Z'],
};
const NIVEIS = [[6, '#86EFAC', '6+'], [3, '#22C55E', '3-5'], [1, '#15803D', '1-2']]; // séries no grupo -> cor
const corCarga = (n, apagado, niveis = NIVEIS) => (niveis.find(([min]) => n >= min) || [0, apagado])[1];
// Aceita lista de grupos (conta como 3 séries) ou { grupo: séries }
const normalCarga = (c) => (Array.isArray(c) ? Object.fromEntries(c.map((g) => [g, 3])) : c || {});
function corpoSVG(carga, { largura = 260, apagado = '#243129', corte = '#141E19', legenda = true, niveis = NIVEIS, unidade = 'séries' } = {}) {
  const n = normalCarga(carga);
  const lado = (vista) => {
    const partes = MUSCULOS[vista].map(([g, d]) => `<path d="${d}" fill="${corCarga(n[g] || 0, apagado, niveis)}"/>`).join('');
    const base = BASE[vista].map((d) => `<path d="${d}" fill="${apagado}"/>`).join('');
    return `${base}${partes}`;
  };
  const figura = (vista, dx) => `<g transform="translate(${dx} 0)" stroke="${corte}" stroke-width="1.1" stroke-linejoin="round">
    <ellipse cx="50" cy="15" rx="8.5" ry="10.5" fill="${apagado}"/><path d="M45 24 L55 24 L56 30 L44 30 Z" fill="${apagado}"/>
    ${lado(vista)}<g transform="matrix(-1 0 0 1 100 0)">${lado(vista)}</g>
    <text x="50" y="214" text-anchor="middle" font-size="9" fill="#9DB0A4" stroke="none" font-family="Onest, sans-serif">${vista === 'frente' ? 'Frente' : 'Costas'}</text></g>`;
  const ativos = Object.keys(n).filter((g) => n[g] > 0);
  const leg = legenda ? `<g font-size="8" fill="#9DB0A4" font-family="Onest, sans-serif" stroke="none">${[...niveis].reverse().map(([, c, r], i) => `<rect x="${52 + i * 32}" y="224" width="9" height="9" rx="2" fill="${c}"/><text x="${64 + i * 32}" y="231.5">${r}</text>`).join('')}<text x="146" y="231.5">${unidade}</text></g>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 ${legenda ? 238 : 220}" width="${largura}" role="img" aria-label="Músculos trabalhados: ${esc(ativos.join(', ') || 'nenhum')}">${figura('frente', 0)}${figura('costas', 110)}${leg}</svg>`;
}
// Séries por grupo a partir de blocos/séries do treino
function cargaDe(lista) {
  const n = {};
  for (const x of lista) n[x.grupo] = (n[x.grupo] || 0) + (x.n || 1);
  return n;
}
// SVG vira imagem para o card do Stories (canvas)
function imagemCorpo(carga, opts) {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => ok(null);
    img.src = URL.createObjectURL(new Blob([corpoSVG(carga, { largura: 840, ...opts })], { type: 'image/svg+xml' }));
  });
}
