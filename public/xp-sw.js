// Gymates: service worker só para notificações (escopo /xp). Não guarda cache: o app sempre vem fresco.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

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
