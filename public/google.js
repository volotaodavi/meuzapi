// Botão "Entrar com Google" das telas de login (entrar.html e academia.html).
// Só aparece quando o servidor tem GOOGLE_CLIENT_ID configurado; sem ele, nada muda na tela.
(async () => {
  const lugar = document.getElementById('google-entrar');
  if (!lugar) return;
  const cfg = await fetch('/api/google/config').then((r) => r.json()).catch(() => ({}));
  if (!cfg.client_id) return;
  const f = document.getElementById('form'), erro = document.getElementById('erro');
  const mostrarErro = (m) => { erro.textContent = m; erro.classList.remove('oculto'); };
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
  s.onload = () => {
    google.accounts.id.initialize({
      client_id: cfg.client_id,
      ux_mode: 'popup',
      callback: async ({ credential }) => {
        erro.classList.add('oculto');
        try {
          const r = await fetch('/api/login/google', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ credential, manter: !!f?.manter?.checked }) });
          const j = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(j.erro || 'Não foi possível entrar com o Google');
          if (window.mzContaOk) window.mzContaOk(j);
          location.replace('/app' + (window.mzVolta ? window.mzVolta() : ''));
        } catch (e) { mostrarErro(e.message); }
      },
    });
    google.accounts.id.renderButton(lugar, { theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', locale: 'pt-BR', width: Math.min(lugar.clientWidth || 320, 400) });
    lugar.classList.remove('oculto');
  };
  document.head.appendChild(s);
})();
