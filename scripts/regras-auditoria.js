#!/usr/bin/env node
// Auditoria das regras da equipe: acha regra repetida, status velho e par "nunca x sempre" suspeito.
// Só lê arquivo local e imprime. Não altera nada. Uso: node scripts/regras-auditoria.js [arquivos...]
'use strict';
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const PENDENTE = /\b(instalando|pendente|a definir)\b/i;
const NEGA = /\b(nunca|proibid[oa]s?|bloquead[oa]s?|n[aã]o)\b/i;
const AFIRMA = /\b(sempre|liberad[oa]s?|pode|obrigat[oó]ri[oa])\b/i;
const VAZIAS = new Set('para pela pelo com sem que uma como mais todo toda cada antes depois quando isso esse essa este esta'.split(' '));

const palavras = (t) => new Set(
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/)
    .filter((w) => w.length >= 4 && !VAZIAS.has(w) && !NEGA.test(w) && !AFIRMA.test(w)),
);

function jaccard(a, b) {
  let i = 0;
  for (const w of a) if (b.has(w)) i++;
  return i / (a.size + b.size - i || 1);
}

// Regra = linha de lista (- ou número) ou linha de tabela, com texto de verdade
function regras(nome, texto) {
  const out = [];
  texto.split('\n').forEach((l, i) => {
    const t = l.trim();
    if (!/^([-*] |\d+\. |\|)/.test(t) || /^\|[-| ]+\|$/.test(t)) return;
    const w = palavras(t);
    if (w.size >= 5) out.push({ arquivo: nome, linha: i + 1, texto: t, w });
  });
  return out;
}

function auditar(fontes, { limiar = 0.8, limiarContra = 0.6 } = {}) {
  const todas = fontes.flatMap(({ nome, texto }) => regras(nome, texto));
  const duplicadas = [];
  const contradicoes = [];
  for (let i = 0; i < todas.length; i++) {
    for (let j = i + 1; j < todas.length; j++) {
      const a = todas[i];
      const b = todas[j];
      const s = jaccard(a.w, b.w);
      const par = { a: `${a.arquivo}:${a.linha}`, b: `${b.arquivo}:${b.linha}`, sim: Math.round(s * 100) / 100 };
      const oposto = (NEGA.test(a.texto) && !NEGA.test(b.texto) && AFIRMA.test(b.texto))
        || (NEGA.test(b.texto) && !NEGA.test(a.texto) && AFIRMA.test(a.texto));
      if (oposto && s >= limiarContra) contradicoes.push(par);
      else if (!oposto && s >= limiar) duplicadas.push(par);
    }
  }
  const pendentes = todas.filter((r) => PENDENTE.test(r.texto)).map((r) => ({ onde: `${r.arquivo}:${r.linha}`, trecho: r.texto.slice(0, 120) }));
  return { total: todas.length, duplicadas, contradicoes, pendentes };
}

function padrao() {
  const ag = path.join(RAIZ, '.claude', 'agents');
  const lista = [path.join(RAIZ, 'docs', 'equipe', 'REGRAS.md')];
  if (fs.existsSync(ag)) for (const f of fs.readdirSync(ag).sort()) if (f.endsWith('.md')) lista.push(path.join(ag, f));
  return lista;
}

if (require.main === module) {
  const arqs = process.argv.slice(2).length ? process.argv.slice(2) : padrao();
  const fontes = arqs.map((f) => ({ nome: path.relative(RAIZ, path.resolve(f)), texto: fs.readFileSync(f, 'utf8') }));
  const r = auditar(fontes);
  console.log(`regras lidas: ${r.total} | duplicadas: ${r.duplicadas.length} | nunca x sempre suspeito: ${r.contradicoes.length} | status velho: ${r.pendentes.length}`);
  for (const d of r.duplicadas) console.log(`DUP  ${d.a} = ${d.b} (${d.sim})`);
  for (const c of r.contradicoes) console.log(`CONT ${c.a} x ${c.b} (${c.sim})`);
  for (const p of r.pendentes) console.log(`PEND ${p.onde} ${p.trecho}`);
}

module.exports = { auditar, regras, jaccard, palavras };
