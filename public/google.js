// Botão "Entrar com Google" das telas de login (entrar.html e academia.html).
// Só aparece quando o servidor tem GOOGLE_CLIENT_ID configurado; sem ele, nada muda na tela.
// Selo "Último usado": lembra (só neste navegador) se a pessoa entrou com Google ou com e-mail e senha.
// Só aparece quando há as duas opções na tela.
function seloUltimo(botaoGoogle, botaoSenha) {
  let ultimo = null;
  try { ultimo = localStorage.getItem('mz_ultimo_login'); } catch { return; }
  const alvo = ultimo === 'google' ? botaoGoogle : ultimo === 'senha' ? botaoSenha : null;
  if (!alvo) return;
  if (!document.getElementById('selo-ultimo-css')) {
    const st = document.createElement('style'); st.id = 'selo-ultimo-css';
    st.textContent = '.tem-selo{position:relative}.selo-ultimo{position:absolute;top:-10px;right:12px;z-index:2;background:#25D366;color:#0b2e1a;font:700 11px/1 Inter,system-ui,sans-serif;padding:5px 9px;border-radius:999px;box-shadow:0 2px 6px rgba(0,0,0,.15);letter-spacing:.2px;pointer-events:none}';
    document.head.appendChild(st);
  }
  alvo.classList.add('tem-selo');
  const s = document.createElement('span'); s.className = 'selo-ultimo'; s.textContent = 'Último usado';
  alvo.appendChild(s);
}

(async () => {
  const lugar = document.getElementById('google-entrar');
  if (!lugar) return;
  const cfg = await fetch('/api/google/config').then((r) => r.json()).catch(() => ({}));
  if (!cfg.client_id) return;
  const f = document.getElementById('form'), erro = document.getElementById('erro');
  const mostrarErro = (m) => { erro.textContent = m; erro.classList.remove('oculto'); };
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client?hl=pt-BR'; s.async = true;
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
          try { localStorage.setItem('mz_ultimo_login', 'google'); } catch { /* navegador sem armazenamento */ }
          if (window.mzContaOk) window.mzContaOk(j);
          location.replace('/app' + (window.mzVolta ? window.mzVolta() : ''));
        } catch (e) { mostrarErro(e.message); }
      },
    });
    lugar.classList.remove('oculto');
    google.accounts.id.renderButton(lugar, { theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', locale: 'pt-BR', width: Math.min(lugar.clientWidth || 320, 400) });
    seloUltimo(lugar, f?.querySelector('button.btn'));
  };
  document.head.appendChild(s);
})();
