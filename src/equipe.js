// Escritório da equipe ao vivo: só o Davi (admin com e-mail = ADMIN_EMAIL). Resto → 404, nem revela que existe.
const path = require('path');
const express = require('express');

// repo privado → API do GitHub com token só leitura (contents:read). Sem token → página usa o horário.
const API = 'https://api.github.com/repos/volotaodavi/meuzapi/contents/docs/equipe/status/index.json?ref=claude%2Fecstatic-ritchie-01wgh6';
const VAZIO = { atualizado: null, agentes: {} };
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
      const token = String(process.env.GITHUB_STATUS_TOKEN || '').trim();
      if (!token) return res.json(VAZIO);
      if (Date.now() - cache.t > CACHE_MS) {
        const resp = await fetch(API, {
          headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github.raw+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'meuzapi-equipe' },
          signal: AbortSignal.timeout(5000),
        });
        if (resp.status === 404) cache = { t: Date.now(), j: VAZIO }; // nenhum agente publicou ainda
        else if (!resp.ok) throw new Erro(502, 'Status indisponível');
        else cache = { t: Date.now(), j: await resp.json() };
      }
      res.json(cache.j);
    } catch (e) { next(e.status ? e : new Erro(502, 'Status indisponível')); }
  });
  // HTML fica fora de public/ → CDN da Vercel não serve sem login
  r.get('/equipe', privado, soDavi, (_req, res) => res.sendFile(path.join(__dirname, 'equipe', 'index.html')));
  return r;
};
