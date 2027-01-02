#!/usr/bin/env node
// Porta anti-genérico: recusa roteiro que repete formato (últimos 5), gancho-base (últimos 10),
// historinha proibida ou regra fixa da marca. Histórico = marketing/fila-publicacao/*.json + publicados/*.json.
// Uso: node scripts/ig-variedade.js <roteiro.json|.md> [--fila dir] [--banco BANCO.md]  → exit 0 APROVADO, 1 RECUSADO
'use strict';
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const FILA = path.join(RAIZ, 'marketing', 'fila-publicacao');
const BANCO = path.join(RAIZ, 'marketing', 'formatos', 'BANCO.md');
const PARADAS = new Set('que com para por uma uns umas dos das nos nas sua seu mais isso esse essa aqui como quando voce voces sem ate'.split(' '));

const semAcento = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const tokens = (s) => new Set(semAcento(s).split(/[^a-z0-9]+/).filter((t) => t.length >= 3 && !PARADAS.has(t)));
function parecido(a, b) {
  const A = tokens(a), B = tokens(b);
  if (!A.size || !B.size) return 0;
  let i = 0;
  for (const t of A) if (B.has(t)) i++;
  return i / (A.size + B.size - i);
}

function lerBanco(arq = BANCO) {
  return new Set([...fs.readFileSync(arq, 'utf8').matchAll(/^### ([a-z0-9-]+)\s*$/gm)].map((m) => m[1]));
}

function lerRoteiro(arq) {
  const txt = fs.readFileSync(arq, 'utf8');
  if (/\.json$/i.test(arq)) return anexarTexto(JSON.parse(txt));
  const campo = (c) => (txt.match(new RegExp(`^${c}:\\s*(.+)$`, 'mi')) || [])[1];
  const tela = [...txt.matchAll(/^TELA:\s*(.+)$/gim)].map((m) => m[1]);
  return { formato: (campo('formato') || '').trim(), gancho: (campo('gancho') || '').trim(), tela, roteiro: txt };
}
// item da fila pode apontar para o roteiro (.md/.json) → entra no texto checado; só dentro do repo
function anexarTexto(it) {
  if (typeof it.roteiro === 'string' && /\.(md|json|txt)$/i.test(it.roteiro)) {
    const p = path.resolve(RAIZ, it.roteiro);
    if (p.startsWith(RAIZ + path.sep) && fs.existsSync(p)) it = { ...it, roteiro_texto: fs.readFileSync(p, 'utf8') };
  }
  return it;
}

// soPublicados: na hora de publicar, item da fila que vem depois não conta (já passou na porta quando entrou)
function historico(dir = FILA, ignorar, { soPublicados = false } = {}) {
  const ler = (d) => (fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith('.json')).map((f) => path.join(d, f)) : []);
  const itens = [];
  for (const arq of [...(soPublicados ? [] : ler(dir)), ...ler(path.join(dir, 'publicados'))]) {
    if (ignorar && path.resolve(arq) === path.resolve(ignorar)) continue;
    try {
      const j = JSON.parse(fs.readFileSync(arq, 'utf8'));
      const quando = j.publicado_em || j.horario_sugerido || fs.statSync(arq).mtime.toISOString();
      itens.push({ formato: j.formato || '', gancho: j.gancho || '', quando });
    } catch { /* arquivo quebrado não entra no histórico */ }
  }
  return itens.sort((a, b) => String(b.quando).localeCompare(String(a.quando))).slice(0, 10);
}

const HISTORINHA = [
  [/vacuo/, 'aluno no vácuo'],
  [/cansad|exaust|esgotad/, 'dono cansado'],
  [/\b23 ?h|\b23:\d\d|onze da noite|meia.?noite|madrugada/, 'dono às 23h / fora do horário'],
  [/sem resposta|ninguem respond|nao respond|visualiz\w* e nao|ficou esperando|demorou a responder/, 'mensagem sem resposta'],
];
const REGRAS = [
  [/\b(ia|i\.a|gemini|inteligencia artificial|chatgpt|gpt)\b/, 'IA/Gemini proibido em público'],
  [/r\$|\d+\s*(reais|conto)\b/, 'preço proibido'],
  [/%|por cento/, '% proibido'],
  [/garant|\bdobr(a|ar|ou)\b|triplic|vai (lotar|encher|vender|aumentar)|sem falha/, 'promessa proibida'],
  [/\b(prompt|webhook|api|endpoint|codigo|banco de dados|sql|token|modelo de linguagem|n8n|supabase|vercel|github|terminal)\b/, 'mostra como funciona por dentro (anti-clone)'],
];

// regras de texto da marca (também usadas por ig-publicar.js na legenda, última trava antes de ir ao ar)
function regras(r) {
  const erros = [];
  const tela = [].concat(r.tela || []).join('\n');
  const bruto = [r.gancho, tela, r.roteiro, r.roteiro_texto, r.narracao, r.legenda, r.cta].filter(Boolean).join('\n');
  const txt = semAcento(bruto);
  for (const [re, nome] of HISTORINHA) if (re.test(txt)) erros.push(`historinha proibida: ${nome}`);
  for (const [re, nome] of REGRAS) if (re.test(txt)) erros.push(nome);
  if (/[\u2014\u2013]/.test(bruto)) erros.push('travessão proibido');
  if (/\p{Extended_Pictographic}/u.test(bruto)) erros.push('emoji proibido (tela e texto)');
  if (/instagram\.com|tiktok\.com|youtu\.?be|kwai/i.test(String(r.video || '') + String(r.fonte_video || ''))) erros.push('vídeo de terceiro proibido (só formato e gancho)');
  if (!/\b(ATENDIMENTO|GYMATES)\b/.test(`${r.legenda || ''}\n${r.cta || ''}`)) erros.push('CTA sem palavra-chave ATENDIMENTO ou GYMATES');
  return erros;
}

function checar(r, { banco = lerBanco(), historico: hist = [] } = {}) {
  const erros = [];
  if (!r.formato || !banco.has(r.formato)) erros.push(`formato "${r.formato || ''}" fora do banco (marketing/formatos/BANCO.md)`);
  else if (hist.slice(0, 5).some((h) => h.formato === r.formato)) erros.push(`formato "${r.formato}" usado nos últimos 5 posts`);
  if (!r.gancho) erros.push('gancho vazio');
  else {
    const rep = hist.find((h) => h.gancho && parecido(h.gancho, r.gancho) >= 0.6);
    if (rep) erros.push(`gancho-base repetido ("${rep.gancho.slice(0, 60)}")`);
  }
  return erros.concat(regras(r));
}

function main(argv = process.argv.slice(2)) {
  const opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
  const arq = argv.find((a, i) => !a.startsWith('--') && !['--fila', '--banco'].includes(argv[i - 1]));
  if (!arq) { console.error('uso: ig-variedade.js <roteiro.json|.md> [--fila dir] [--banco BANCO.md]'); return 2; }
  const r = lerRoteiro(arq);
  const erros = checar(r, { banco: lerBanco(opt('--banco') || BANCO), historico: historico(opt('--fila') || FILA, arq) });
  if (erros.length) { console.log('RECUSADO\n- ' + erros.join('\n- ')); return 1; }
  console.log(`APROVADO formato=${r.formato}`);
  return 0;
}

module.exports = { regras, anexarTexto, lerBanco, lerRoteiro, historico, checar, parecido, semAcento };
if (require.main === module) process.exit(main());
