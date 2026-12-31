// Sinal para anúncios (src/sinais.js): origem do visitante, aviso de cookies e eventos de intenção.
// Sem ID de Meta/Google configurado: nenhum aviso aparece e nada sai para anúncios. A origem (utm, clique do anúncio)
// fica só nesta aba (sessionStorage) e só vai para o servidor junto do formulário que a pessoa envia.
(() => {
  'use strict';
  const n = navigator, L = location;
  const naoRastrear = n.doNotTrack === '1' || window.doNotTrack === '1' || !!n.globalPrivacyControl;
  const corta = (s, m) => (s ? String(s).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, m) : undefined);
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 14)}`);
  const cookie = (k) => (document.cookie.match(new RegExp(`(?:^|; )${k}=([^;]*)`)) || [])[1];
  const aceitou = () => cookie('mz_ads') === '1' && !naoRastrear;
  const CHAVE = 'mz_origem', DIAS90 = 90 * 864e5;

  // ---------- Origem: primeiro e último toque ----------
  const ler = () => {
    for (const s of [sessionStorage, localStorage]) {
      try { const o = JSON.parse(s.getItem(CHAVE) || 'null'); if (o && o.p && Date.now() - (o.p.t || 0) < DIAS90) return o; } catch { /* vazio */ }
    }
    return {};
  };
  const guardar = (o) => {
    try { sessionStorage.setItem(CHAVE, JSON.stringify(o)); if (aceitou()) localStorage.setItem(CHAVE, JSON.stringify(o)); else localStorage.removeItem(CHAVE); } catch { /* sem storage */ }
  };
  const q = new URLSearchParams(L.search);
  let rf;
  try { const r = new URL(document.referrer); if (r.host !== L.host) rf = r.hostname.slice(0, 100); } catch { /* sem origem */ }
  const origem = ler();
  const toque = { s: corta(q.get('utm_source'), 60), m: corta(q.get('utm_medium'), 60), c: corta(q.get('utm_campaign'), 100), ct: corta(q.get('utm_content'), 100), tm: corta(q.get('utm_term'), 100), rf, e: L.pathname, t: Date.now() };
  // IDs da Meta/Google (padrão de link do painel espelho): só dígitos; palavra-chave e rede do Google
  const dig = (k) => (/^\d{1,40}$/.test(q.get(k) || '') ? q.get(k) : undefined);
  Object.assign(toque, { ci: dig('utm_id'), cj: dig('mz_cj'), an: dig('mz_an'), kw: corta(q.get('mz_kw'), 40) || undefined, rd: /^[a-z]{1,4}$/i.test(q.get('mz_rede') || '') ? q.get('mz_rede') : undefined });
  const clids = ['fbclid', 'gclid', 'gbraid', 'wbraid'].filter((k) => /^[A-Za-z0-9_-]{10,200}$/.test(q.get(k) || ''));
  if (toque.s || toque.c || rf || clids.length || !origem.p) {
    origem.u = toque;
    if (!origem.p) origem.p = toque;
    if (clids.length) { for (const k of ['fbclid', 'gclid', 'gbraid', 'wbraid']) delete origem[k]; for (const k of clids) origem[k] = q.get(k); origem.tc = Date.now(); }
  }
  guardar(origem);

  // ---------- Pixel e gtag: só com ID configurado E aceite (Consent Mode v2: tudo negado até aceitar) ----------
  let cfg = { aviso: false };
  const carregar = (src) => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); };
  function ligarTags() {
    if (cfg.pixel && !window.fbq) {
      const f = window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
      f.push = f; f.loaded = true; f.version = '2.0'; f.queue = []; window._fbq = f;
      carregar('https://connect.facebook.net/en_US/fbevents.js');
      fbq('init', cfg.pixel);
    }
    if (cfg.gtag && !window.gtag) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { dataLayer.push(arguments); };
      gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
      gtag('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' });
      gtag('js', new Date()); gtag('config', cfg.gtag);
      carregar(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cfg.gtag)}`);
    }
  }
  const PADRAO = ['PageView', 'Contact', 'ViewContent', 'Lead', 'CompleteRegistration'];
  // Mesmo event_id no pixel e no servidor → a Meta deduplica (janela de 48 h)
  function evento(nome, extra = {}) {
    if (!aceitou()) return;
    const id = uuid();
    const corpo = { n: nome, id, c: L.pathname, ...extra };
    if (origem.fbclid) corpo.fbclid = origem.fbclid;
    fetch('/api/sinal', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) }).catch(() => {});
    if (window.fbq) fbq(PADRAO.includes(nome) ? 'track' : 'trackCustom', nome, extra.g ? { gatilho: extra.g } : {}, { eventID: id });
  }

  function aviso() {
    if (document.getElementById('mz-aviso')) return;
    const d = document.createElement('div');
    d.id = 'mz-aviso'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Cookies de anúncios');
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;max-width:560px;margin:auto;background:#0B2E2A;color:#fff;border-radius:14px;padding:14px 16px;font:15px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.25)';
    d.innerHTML = '<p style="margin:0 0 10px">Usamos cookies de anúncios da Meta e do Google para saber quais anúncios trazem academias e mostrar menos anúncio repetido. Você escolhe. <a href="/cookies" style="color:#A7F3D0">Saiba mais</a></p>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" data-escolha="nao" style="flex:1;min-height:44px;border-radius:10px;border:1px solid #fff;background:transparent;color:#fff;font:inherit;cursor:pointer">Recusar</button>'
      + '<button type="button" data-escolha="sim" style="flex:1;min-height:44px;border-radius:10px;border:0;background:#22C55E;color:#04261F;font:inherit;font-weight:700;cursor:pointer">Aceitar</button></div>';
    d.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-escolha]');
      if (!b) return;
      const ads = b.dataset.escolha === 'sim';
      d.remove();
      await fetch('/api/sinal/consentimento', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ads, fbclid: origem.fbclid }) }).catch(() => {});
      guardar(origem);
      if (ads) comecar();
    });
    document.body.appendChild(d);
  }

  // ---------- Eventos de intenção ----------
  let comecou = false;
  function comecar() {
    if (comecou || !aceitou()) return;
    comecou = true;
    ligarTags();
    evento('PageView');
    if (/^\/solicitar\/?$/.test(L.pathname)) evento('ViewContent');
    const ja = new Set();
    const uma = (g) => { if (!ja.has(g)) { ja.add(g); evento('VisitaEngajada', { g }); } };
    addEventListener('scroll', () => {
      const h = document.documentElement.scrollHeight - innerHeight, p = h > 0 ? (scrollY / h) * 100 : 0;
      if (p >= 50) uma('rolou50');
      if (p >= 75) uma('rolou75');
    }, { passive: true });
    setTimeout(() => document.visibilityState === 'visible' && uma('tempo30'), 30000);
    setTimeout(() => document.visibilityState === 'visible' && uma('tempo90'), 90000);
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (a && /(^|\.)wa\.me$|api\.whatsapp\.com$/.test((() => { try { return new URL(a.href).hostname; } catch { return ''; } })())) evento('Contact');
    }, true);
    document.addEventListener('focusin', (e) => { if (e.target.closest && e.target.closest('form') && !ja.has('form')) { ja.add('form'); evento('IniciouFormulario'); } });
  }

  // Formulário pede os dados para mandar junto (id do evento = o mesmo no pixel/gtag e no servidor)
  window.mzSinal = {
    dados: () => ({ id: uuid(), o: ler() }),
    converteu: (nome, id) => {
      if (!aceitou()) return;
      if (window.fbq) fbq('track', nome, {}, { eventID: id });
      if (window.gtag && cfg.gtag && cfg.rotulo_lead && nome === 'Lead') gtag('event', 'conversion', { send_to: `${cfg.gtag}/${cfg.rotulo_lead}`, transaction_id: id });
    },
  };

  // Botão "Mudar minha escolha" (/cookies): reabre o aviso a qualquer hora
  document.addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('[data-mz-mudar]')) { e.preventDefault(); (document.getElementById('mz-aviso') || { remove() {} }).remove(); aviso(); }
  });

  if (naoRastrear) return;
  // ?mz_teste=1: mostra o aviso mesmo com a ponte desligada, para o admin ver a simulação no painel
  if (q.get('mz_teste') === '1') sessionStorage.setItem('mz_teste', '1');
  const teste = sessionStorage.getItem('mz_teste') === '1';
  fetch('/api/sinal/config').then((r) => (r.ok ? r.json() : {})).then((c) => {
    cfg = c || {};
    if (!cfg.aviso && !teste) return;
    if (aceitou()) comecar();
    else if (cookie('mz_ads') !== '0') (document.body ? aviso() : addEventListener('DOMContentLoaded', aviso));
  }).catch(() => {});
})();
