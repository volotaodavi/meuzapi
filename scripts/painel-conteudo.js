#!/usr/bin/env node
// Tela única de conteúdo: ideias (REPERTORIO.md), roteiros (PLANO.md e marketing/reel/*.md) e posts (marketing/posts).
// Só lê arquivo local e grava HTML fora de public/ (padrão outputs/conteudo.html, no .gitignore). Nada publicado.
// Uso: node scripts/painel-conteudo.js [saida.html]
'use strict';
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ler = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
const titulo = (md, reserva) => (md.match(/^#\s+(.+)$/m) || [])[1] || reserva;

function ideias(md) {
  const out = [];
  let pilar = '';
  for (const l of md.split('\n')) {
    const h = l.match(/^##\s+(P\d+\.?.*?)(\s*\(|$)/);
    if (h) { pilar = h[1].trim(); continue; }
    const c = l.split('|').map((x) => x.trim());
    if (pilar && /^\d+\.\d+$/.test(c[1] || '')) out.push({ pilar, id: c[1], formato: c[2], gancho: c[3], producao: c[4] });
  }
  return out;
}

function posts(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => {
    const fs_ = fs.readdirSync(path.join(dir, d.name));
    const tem = (re) => fs_.some((f) => re.test(f));
    const video = tem(/\.mp4$/i);
    const imagem = tem(/^(slide|capa)[^/]*\.(png|jpe?g|webp)$/i);
    const legenda = tem(/^legenda.*\.txt$/i);
    const estado = (video || imagem) && legenda ? 'arquivo pronto' : (video || imagem) ? 'falta legenda' : 'só plano';
    return { nome: d.name, video, imagem, legenda, estado, plano: fs_.includes('PLANO.md') };
  }).sort((a, b) => b.nome.localeCompare(a.nome));
}

function roteiros(raiz) {
  const out = [];
  for (const p of posts(path.join(raiz, 'marketing', 'posts'))) {
    if (p.plano) out.push({ origem: `marketing/posts/${p.nome}/PLANO.md`, titulo: titulo(ler(path.join(raiz, 'marketing', 'posts', p.nome, 'PLANO.md')), p.nome) });
  }
  const reel = path.join(raiz, 'marketing', 'reel');
  if (fs.existsSync(reel)) {
    for (const f of fs.readdirSync(reel).sort()) {
      if (f.endsWith('.md') && f !== 'LEIA-ME.md') out.push({ origem: `marketing/reel/${f}`, titulo: titulo(ler(path.join(reel, f)), f) });
    }
  }
  return out;
}

function montar(raiz = RAIZ) {
  return {
    ideias: ideias(ler(path.join(raiz, 'marketing', 'diretor', 'REPERTORIO.md'))),
    roteiros: roteiros(raiz),
    posts: posts(path.join(raiz, 'marketing', 'posts')),
  };
}

function html(d, quando = new Date().toISOString().slice(0, 16).replace('T', ' ')) {
  const col = (t, n, itens) => `<section><h2>${t} <small>${n}</small></h2><ul>${itens.join('')}</ul></section>`;
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Conteúdo numa tela</title><style>
body{font:15px/1.4 system-ui,sans-serif;margin:0;padding:16px;background:#111;color:#eee}
h1{font-size:20px;margin:0 0 4px}p{margin:0 0 16px;color:#aaa;font-size:13px}
main{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}
section{background:#1c1c1c;border-radius:10px;padding:12px}h2{font-size:16px;margin:0 0 8px}small{color:#aaa;font-weight:400}
ul{list-style:none;margin:0;padding:0}li{padding:8px 0;border-top:1px solid #2c2c2c;overflow-wrap:anywhere}
.t{display:inline-block;font-size:12px;padding:1px 6px;border-radius:6px;background:#333;margin-right:6px}
.ok{background:#1f5130}.falta{background:#5a4712}</style></head><body>
<h1>Conteúdo numa tela</h1><p>Gerado de arquivos locais em ${esc(quando)}. "arquivo pronto" = tem mídia e legenda no repo; não diz se foi publicado.</p><main>
${col('Ideias', d.ideias.length, d.ideias.map((i) => `<li><span class="t">${esc(i.id)} ${esc(i.formato)}</span>${esc(i.gancho)}<br><small>${esc(i.pilar)} · ${esc(i.producao)}</small></li>`))}
${col('Roteiros', d.roteiros.length, d.roteiros.map((r) => `<li>${esc(r.titulo)}<br><small>${esc(r.origem)}</small></li>`))}
${col('Posts', d.posts.length, d.posts.map((p) => `<li><span class="t ${p.estado === 'arquivo pronto' ? 'ok' : 'falta'}">${esc(p.estado)}</span>${esc(p.nome)}<br><small>${[p.video && 'vídeo', p.imagem && 'imagem', p.legenda && 'legenda'].filter(Boolean).join(' · ') || 'sem mídia'}</small></li>`))}
</main></body></html>`;
}

if (require.main === module) {
  const saida = path.resolve(process.argv[2] || path.join(RAIZ, 'outputs', 'conteudo.html'));
  if (saida.startsWith(path.join(RAIZ, 'public') + path.sep)) throw new Error('saída dentro de public/ é proibida (seria publicada)');
  const d = montar();
  fs.mkdirSync(path.dirname(saida), { recursive: true });
  fs.writeFileSync(saida, html(d));
  console.log(`ideias ${d.ideias.length} | roteiros ${d.roteiros.length} | posts ${d.posts.length} → ${saida}`);
}

module.exports = { montar, html, ideias, posts, esc };
