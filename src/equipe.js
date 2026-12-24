// Escritório da equipe ao vivo: só o Davi (admin com e-mail = ADMIN_EMAIL). Resto → 404, nem revela que existe.
const path = require('path');
const express = require('express');

const RAW = 'https://raw.githubusercontent.com/volotaodavi/meuzapi/claude/ecstatic-ritchie-01wgh6/docs/equipe/status/index.json';
const CACHE_MS = 20e3;
let cache = { t: 0, j: null };

module.exports = (logado, Erro) => {
  const r = express.Router();
  const soDavi = (req, res, next) => logado(req, res, (err) => {
    const adm = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const ok = !err && adm && req.parceiro?.papel === 'admin' && String(req.parceiro.email).toLowerCase() === adm;
    next(ok ? undefined : new Erro(404, 'Rota não encontrada'));
  });
  const privado = (_req, res, next) => { res.set({ 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' }); next(); };

  r.get('/api/equipe/status', privado, soDavi, async (_req, res, next) => {
    try {
      if (Date.now() - cache.t > CACHE_MS) {
        const resp = await fetch(RAW, { signal: AbortSignal.timeout(5000) });
        if (!resp.ok) throw new Erro(502, 'Status indisponível');
        cache = { t: Date.now(), j: await resp.json() };
      }
      res.json(cache.j);
    } catch (e) { next(e.status ? e : new Erro(502, 'Status indisponível')); }
  });
  // HTML fica fora de public/ → CDN da Vercel não serve sem login
  r.get('/equipe', privado, soDavi, (_req, res) => res.sendFile(path.join(__dirname, 'equipe', 'index.html')));
  return r;
};
