// Rastro: analytics próprio da MeuZapi (src/rastro.js). Sem cookie, nada guardado no aparelho, nunca lê o que é digitado.
// Mede: página vista, clique em botão/link, até onde rolou, tempo na página, origem (site/utm). Envia em lote.
(() => {
  'use strict';
  const n = navigator;
  // Do Not Track / Global Privacy Control / navegador robô: não mede nada
  if (n.doNotTrack === '1' || window.doNotTrack === '1' || n.globalPrivacyControl || n.webdriver) return;
  const area = (document.currentScript && document.currentScript.dataset.area) || 'site';
  const corta = (s, m) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, m);
  const caminho = () => corta(location.pathname + (area === 'site' ? '' : location.hash.split('?')[0]), 300);
  const q = new URLSearchParams(location.search);
  let ref = '';
  try { const r = new URL(document.referrer); if (r.host !== location.host) ref = r.hostname.slice(0, 100); } catch { /* sem origem */ }
  // Origem conta só na chegada (primeira visita desta carga de página)
  let origem = ref || q.get('utm_source') ? { t: 'v', rf: ref, u: { s: corta(q.get('utm_source'), 60), m: corta(q.get('utm_medium'), 60), c: corta(q.get('utm_campaign'), 60),
    tm: corta(q.get('utm_term'), 100), ct: corta(q.get('utm_content'), 100), ...Object.fromEntries([['ci', 'utm_id'], ['cj', 'mz_cj'], ['an', 'mz_an']].filter(([, k]) => /^\d{1,40}$/.test(q.get(k) || '')).map(([n, k]) => [n, q.get(k)])) } } : null;
  const tela = innerWidth < 768 ? 'm' : 'd';
  const fila = [];
  let pagina = null, inicio = 0, rolagem = 0, timer;

  const envia = () => {
    clearTimeout(timer);
    while (fila.length) {
      const corpo = JSON.stringify({ a: area, e: fila.splice(0, 40) });
      if (!(n.sendBeacon && n.sendBeacon('/api/rastro', corpo))) {
        fetch('/api/rastro', { method: 'POST', body: corpo, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
      }
    }
  };
  const poe = (ev) => {
    if (!pagina) return;
    fila.push(Object.assign({ c: pagina, w: tela }, ev));
    if (fila.length >= 20) envia(); else { clearTimeout(timer); timer = setTimeout(envia, 5000); }
  };
  const medir = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    rolagem = Math.max(rolagem, h > 0 ? Math.min(100, Math.round((scrollY / h) * 100)) : 100);
  };
  const visita = () => {
    pagina = caminho(); inicio = Date.now(); rolagem = 0; medir();
    poe(origem || { t: 'v' });
    origem = null;
    envia(); // visita sai na hora: se a pessoa fechar logo, a visita já contou
  };
  const sai = () => {
    if (!pagina) return;
    medir();
    poe({ t: 's', r: rolagem, s: Math.min(86400, Math.round((Date.now() - inicio) / 1000)) });
    pagina = null;
    envia();
  };

  addEventListener('scroll', medir, { passive: true });
  addEventListener('hashchange', () => { if (area !== 'site') { sai(); visita(); } });
  document.addEventListener('visibilitychange', () => (document.visibilityState === 'hidden' ? sai() : pagina || visita()));
  addEventListener('pagehide', sai);
  document.addEventListener('click', (e) => {
    const el = e.target.closest && e.target.closest('a,button,summary,[role="button"],[data-rastro],input[type="submit"],input[type="button"]');
    if (!el) return;
    // Nome do alvo: data-rastro, id, ou tag + NOME do primeiro data-* (nunca o valor, que pode ser id de pessoa)
    const d = el.dataset.rastro, attr = [...el.attributes].find((a) => a.name.startsWith('data-') && a.name !== 'data-rastro');
    let alvo = d || (el.id ? `#${el.id}` : el.tagName.toLowerCase() + (attr ? `[${attr.name}]` : el.classList[0] ? `.${el.classList[0]}` : ''));
    let troca = false; // link que sai desta página na mesma aba
    if (el.tagName === 'A' && el.href) {
      try {
        const u = new URL(el.href);
        if (!d && !el.id) alvo = `a ${u.host === location.host ? u.pathname : u.hostname}`;
        troca = el.target !== '_blank' && (u.origin !== location.origin || u.pathname !== location.pathname);
      } catch { /* href estranho */ }
    }
    // Texto do botão só no site público; no painel e no app o botão pode mostrar nome de pessoa
    const tx = area === 'site' ? corta(el.tagName === 'INPUT' ? el.value : el.innerText, 40) : '';
    poe(tx ? { t: 'c', al: corta(alvo, 80), tx } : { t: 'c', al: corta(alvo, 80) });
    // Saída no clique: o envio na hora de fechar a página às vezes se perde
    if (troca) sai(); else if (el.tagName === 'A') envia();
  }, true);
  // Conversão confirmada pela página (ex.: /solicitar depois do "Recebemos!")
  window.rastro = (tipo) => { if (tipo === 'envio') { poe({ t: 'e' }); envia(); } };
  visita();
})();
