// Gymates: liga a notificação no celular. O pedido de permissão só sai de um toque (regra do navegador).
// iPhone: só funciona com o app adicionado à Tela de Início (iOS 16.4+). Usa api, toast, $ do xp.js.
'use strict';
const PUSH = {
  suporta: 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
  ios: /iPhone|iPad|iPod/.test(navigator.userAgent),
  instalado: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
};
const b64 = (s) => Uint8Array.from(atob((s + '='.repeat((4 - (s.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function inscreverPush() {
  const reg = await navigator.serviceWorker.register('/xp-sw.js', { scope: '/xp' });
  await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    const { chave } = await api('/api/xp/push/chave');
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(chave) });
  }
  await api('/api/xp/push', { method: 'POST', body: sub.toJSON() });
}

// Estado para a tela: 'ligado' | 'pedir' | 'bloqueado' | 'instalar' (iPhone fora da Tela de Início) | 'sem'
function estadoPush() {
  if (PUSH.ios && !PUSH.instalado) return 'instalar';
  if (!PUSH.suporta) return 'sem';
  return { granted: 'ligado', denied: 'bloqueado' }[Notification.permission] || 'pedir';
}

async function ligarPush() {
  const p = await Notification.requestPermission();
  if (p !== 'granted') { toast(p === 'denied' ? 'Notificações bloqueadas. Libere nas configurações do navegador.' : 'Tudo bem, dá pra ligar depois.'); return false; }
  await inscreverPush();
  await api('/api/xp/push/teste', { method: 'POST' }).catch(() => {});
  toast('Notificações ligadas');
  return true;
}

function cartaoPush() {
  const e = estadoPush();
  if (e === 'ligado' || e === 'sem') return '';
  const txt = {
    pedir: ['Saiba na hora', 'Curtidas, comentários e mensagens chegam no celular.', '<button class="btn peq" data-push="ligar">Ativar</button>'],
    bloqueado: ['Notificações bloqueadas', 'Libere nas configurações do navegador para este site.', ''],
    instalar: ['Receba notificações no iPhone', 'Toque em Compartilhar e depois em "Adicionar à Tela de Início". Abra o Gymates por lá.', ''],
  }[e];
  return `<div class="faixa" id="cartao-push"><span class="avatar" style="background:var(--ouro-fundo)">🔔</span><div class="meio"><b>${txt[0]}</b><small>${txt[1]}</small></div>${txt[2]}</div>`;
}

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-push]');
  if (!b) return;
  b.disabled = true;
  try { if (await ligarPush()) $('#cartao-push')?.remove(); } catch (err) { toast(err.message || 'Não deu para ligar agora'); } finally { b.disabled = false; }
});

// Quem já permitiu: renova a inscrição em silêncio a cada abertura (o navegador pode trocar o endereço).
if (PUSH.suporta && Notification.permission === 'granted') addEventListener('load', () => setTimeout(() => inscreverPush().catch(() => {}), 1500));
// Sempre registra o service worker: guarda o esqueleto do app e a próxima abertura é instantânea (e funciona offline)
else if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/xp-sw.js', { scope: '/xp' }).catch(() => {}));
// Toque na notificação com o app aberto (navegadores sem client.navigate)
navigator.serviceWorker?.addEventListener('message', (e) => { if (e.data?.ir) location.href = e.data.ir; });
