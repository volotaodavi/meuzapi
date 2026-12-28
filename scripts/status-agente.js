#!/usr/bin/env node
// Status ao vivo do agente → docs/equipe/status/<agente>.json + index.json → commit + push só no branch (main só pela R6).
// Uso: node scripts/status-agente.js <agente> <trabalhando|feito|erro> "<tarefa curta>" <rotina>
'use strict';
const fs = require('fs');
const path = require('path');
const { execSync, execFileSync } = require('child_process');

const RAIZ = path.join(__dirname, '..');
const ESTADOS = ['trabalhando', 'feito', 'erro'];
// dado pessoal: email, @handle, 8+ dígitos (telefone, CPF)
const PESSOAL = /[^\s@]+@[^\s@]+\.[a-z]|(^|\s)@\w|\d[\d .()-]{6,}\d/i;
const BRANCH = 'claude/ecstatic-ritchie-01wgh6';

function montar([agente, estado, tarefa, rotina] = [], raiz = RAIZ) {
  if (!/^[a-z0-9-]{1,40}$/.test(agente || '') || !fs.existsSync(path.join(raiz, '.claude/agents', agente + '.md')))
    throw new Error('agente inexistente em .claude/agents: ' + agente);
  if (!ESTADOS.includes(estado)) throw new Error('estado fora de ' + ESTADOS.join('|'));
  tarefa = String(tarefa || '').replace(/\s+/g, ' ').trim();
  if (!tarefa || tarefa.length > 80) throw new Error('tarefa: 1 a 80 caracteres');
  if (PESSOAL.test(tarefa)) throw new Error('tarefa com dado pessoal');
  if (!/^[A-Za-z0-9-]{1,20}$/.test(rotina || '')) throw new Error('rotina invalida (ex.: R3)');
  let commit = null;
  try { commit = execSync('git rev-parse --short HEAD', { cwd: raiz, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch {}
  return { agente, estado, tarefa, rotina, ts: new Date().toISOString(), commit };
}

function gravar(st, raiz = RAIZ) {
  const dir = path.join(raiz, 'docs/equipe/status');
  fs.mkdirSync(dir, { recursive: true });
  const arq = path.join(dir, st.agente + '.json');
  fs.writeFileSync(arq, JSON.stringify(st, null, 2) + '\n');
  return [arq, indexar(dir, st.ts)];
}

// índice único → página faz 1 fetch só. Derivado dos arquivos por agente: pode ser refeito a qualquer hora.
function indexar(dir, atualizado) {
  const agentes = {};
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json') && f !== 'index.json').sort()) {
    try { agentes[f.slice(0, -5)] = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch {}
  }
  const idx = path.join(dir, 'index.json');
  atualizado ||= Object.values(agentes).map(a => a.ts).sort().pop();
  fs.writeFileSync(idx, JSON.stringify({ atualizado, agentes }, null, 2) + '\n');
  return idx;
}

// todo agente reescreve index.json → conflito esperado nele: refaz e conclui o merge. Outro conflito → aborta.
function juntar(raiz) {
  const git = a => execFileSync('git', a, { cwd: raiz, stdio: 'inherit' });
  git(['fetch', '-q', 'origin', BRANCH]);
  try { git(['merge', '--no-edit', '-q', 'FETCH_HEAD']); } catch (e) {
    const conflitos = execFileSync('git', ['diff', '--name-only', '--diff-filter=U'], { cwd: raiz }).toString().trim();
    if (conflitos !== 'docs/equipe/status/index.json') { git(['merge', '--abort']); throw e; }
    indexar(path.join(raiz, 'docs/equipe/status'));
    git(['add', '--', conflitos]);
    git(['commit', '-q', '--no-edit']);
  }
}

function publicar(st, arqs, raiz = RAIZ) {
  const git = a => execFileSync('git', a, { cwd: raiz, stdio: 'inherit' });
  const rel = arqs.map(a => path.relative(raiz, a));
  git(['add', '--', ...rel]);
  git(['commit', '-q', '-m', `status: ${st.agente} ${st.estado} (${st.rotina})`, '--', ...rel]);
  for (let i = 1; i <= 3; i++) {
    try {
      juntar(raiz);
      git(['push', '-q', 'origin', `HEAD:${BRANCH}`]);
      return;
    } catch (e) {
      if (i === 3) throw e;
      execSync(`sleep ${2 ** i}`);
    }
  }
}

if (require.main === module) {
  try {
    const st = montar(process.argv.slice(2));
    publicar(st, gravar(st));
  } catch (e) {
    console.error('status-agente: ' + e.message);
    process.exit(1);
  }
}

module.exports = { montar, gravar, publicar, ESTADOS };
