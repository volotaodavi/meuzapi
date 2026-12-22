// Gymates: service worker (escopo /xp). Notificações + abrir na hora como app instalado.
// Cache só do "esqueleto" do app (HTML, JS, CSS, fontes, ícones). Dados (/api) nunca passam por aqui.
const CACHE = 'gm-casca-1';
const ESTATICO = /^\/(xp\/[\w-]+\.(js|css|png|svg|webp)|fontes\/[\w-]+\.woff2)$/;
const PAGINA = /^\/xp(\/(inicio|entrar|criar-conta))?\/?$/;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  // Páginas: rede primeiro (sempre a versão nova); sem internet, a última cópia guardada
  if (req.mode === 'navigate' && PAGINA.test(url.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(req);
        if (res.ok && !res.redirected) cache.put(url.pathname, res.clone());
        return res;
      } catch {
        return (await cache.match(url.pathname)) || (await cache.match('/xp')) || Response.error();
      }
    })());
    return;
  }
  // Arquivos com hash no endereço (?v=) e fontes: guardados de vez; versão nova apaga a antiga
  if (ESTATICO.test(url.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const salvo = await cache.match(req);
      if (salvo) return salvo;
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') {
        for (const velho of await cache.keys()) { const u = new URL(velho.url); if (u.pathname === url.pathname && u.search !== url.search) cache.delete(velho); }
        cache.put(req, res.clone());
      }
      return res;
    })());
  }
});

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { corpo: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Gymates', {
    body: d.corpo || '', icon: '/xp/icone-192.png', badge: '/xp/icone-192.png', tag: d.tag, renotify: !!d.tag,
    data: { url: d.url || '/xp#notificacoes' }, lang: 'pt-BR',
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || '/xp', self.location.origin).href;
  e.waitUntil((async () => {
    const abas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const aba = abas.find((c) => new URL(c.url).pathname.startsWith('/xp'));
    if (aba) { await aba.focus(); return aba.navigate ? aba.navigate(url) : aba.postMessage({ ir: url }); }
    return self.clients.openWindow(url);
  })());
});
