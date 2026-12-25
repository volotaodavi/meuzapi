#!/usr/bin/env node
// Prospecção por OpenStreetMap (Overpass, grátis, sem chave, sem login; dados ODbL → citar "© OpenStreetMap").
// Lista academias de uma cidade, marca "sem site" e tira o que já está em marketing/vendas/LISTA.md.
// Uso: NODE_USE_ENV_PROXY=1 node scripts/prospectar-osm.js "<Cidade>" [limite]
// Saída: tabela markdown de candidatas. Só dado de empresa (nome, bairro, site, @ do OSM); telefone nunca sai.
'use strict';
const fs = require('fs');
const path = require('path');

const LISTA = path.join(__dirname, '..', 'marketing', 'vendas', 'LISTA.md');
// overpass-api.de falha no proxy daqui → espelho primeiro
const ENDPOINTS = ['https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter'];

const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

function consulta(cidade) {
  if (!/^[\p{L} .'-]{2,60}$/u.test(cidade)) throw new Error('cidade inválida');
  const c = cidade.replace(/"/g, '');
  return `[out:json][timeout:90];area["name"="${c}"]["boundary"="administrative"]["admin_level"="8"]->.a;` +
    '(nwr(area.a)["leisure"="fitness_centre"];nwr(area.a)["sport"~"crossfit|fitness|martial_arts|pilates"];);out tags center 500;';
}

function candidatas(elements, listaTxt) {
  const ja = new Set(listaTxt.split('\n').filter((l) => l.startsWith('|')).flatMap((l) => {
    const col = l.split('|').map((x) => x.trim());
    return [norm(col[2]), norm(col[4])].filter(Boolean);
  }));
  const vistos = new Set();
  const out = [];
  for (const e of elements) {
    const t = e.tags || {};
    const nome = t.name;
    const k = norm(nome);
    if (!nome || ja.has(k) || vistos.has(k)) continue;
    vistos.add(k);
    const site = t.website || t['contact:website'] || '';
    const ig = (t['contact:instagram'] || (/instagram\.com\/([\w.]+)/.exec(site) || [])[1] || '').replace(/^.*instagram\.com\//, '').replace(/[/@]/g, '');
    out.push({ nome, bairro: t['addr:suburb'] || t['addr:street'] || '', site: site && !/instagram\.com/.test(site) ? 'sim' : 'sem site', ig, osm: `${e.type}/${e.id}` });
  }
  return out.sort((a, b) => (a.site === 'sem site' ? -1 : 1) - (b.site === 'sem site' ? -1 : 1));
}

async function main() {
  const [cidade, lim = '20'] = process.argv.slice(2);
  if (!cidade) { console.error('uso: node scripts/prospectar-osm.js "<Cidade>" [limite]'); process.exit(2); }
  const body = new URLSearchParams({ data: consulta(cidade) });
  let json;
  for (const url of ENDPOINTS) {
    try {
      const r = await fetch(url, { method: 'POST', body, headers: { 'User-Agent': 'prospeccao-osm/1.0' }, signal: AbortSignal.timeout(120000) });
      if (r.ok) { json = await r.json(); break; }
      console.error(`${url} → HTTP ${r.status}`);
    } catch (err) { console.error(`${url} → ${err.message}`); }
  }
  if (!json) { console.error('Overpass indisponível; tente depois (limite de uso justo).'); process.exit(1); }
  const lista = fs.existsSync(LISTA) ? fs.readFileSync(LISTA, 'utf8') : '';
  const c = candidatas(json.elements || [], lista);
  console.log(`${cidade}: ${json.elements.length} no OSM, ${c.length} novas, ${c.filter((x) => x.site === 'sem site').length} sem site. Dados © OpenStreetMap (ODbL).`);
  console.log('| academia | bairro/rua | site | @ no OSM | osm |\n|---|---|---|---|---|');
  for (const x of c.slice(0, Number(lim) || 20)) console.log(`| ${x.nome} | ${x.bairro} | ${x.site} | ${x.ig} | ${x.osm} |`);
}

if (require.main === module) main();
module.exports = { candidatas, consulta, norm };
