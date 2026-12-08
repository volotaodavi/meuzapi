// Tela de login: contas já usadas neste aparelho (só nome e e-mail; a senha fica com o navegador)
// e aviso de sessão aberta, sem redirecionar sozinho: quem quer outra conta entra com outra conta.
(function () {
  const K = 'mz-contas';
  const f = document.querySelector('form');
  const box = document.getElementById('contas-salvas');
  if (!f || !box) return;
  const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // Depois do login, volta para a tela onde a sessão expirou (só rotas internas do painel)
  window.mzVolta = () => { let v = ''; try { v = sessionStorage.getItem('mz-volta') || ''; sessionStorage.removeItem('mz-volta'); } catch {} return /^#\/[\w\/-]*$/.test(v) ? v : ''; };
  const ler = () => { try { return JSON.parse(localStorage.getItem(K)) || []; } catch { return []; } };
  const gravar = (l) => { try { localStorage.setItem(K, JSON.stringify(l.slice(0, 5))); } catch { /* navegador sem armazenamento */ } };

  function desenhar() {
    const l = ler();
    box.innerHTML = l.length ? `<p class="contas-tit">Entrar como</p>${l.map((c, i) => `<span class="conta-salva">
      <button type="button" data-i="${i}"><b>${esc(c.nome)}</b><small>${esc(c.email)}</small></button>
      <button type="button" class="x" data-x="${i}" title="Esquecer neste aparelho" aria-label="Esquecer ${esc(c.email)} neste aparelho">×</button></span>`).join('')}` : '';
  }
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const l = ler();
    if (b.dataset.x !== undefined) { l.splice(Number(b.dataset.x), 1); gravar(l); desenhar(); return; }
    const c = l[Number(b.dataset.i)];
    if (!c) return;
    f.email.value = c.email;
    f.senha.value = '';
    f.senha.focus(); // o navegador oferece a senha salva (se a pessoa permitiu)
  });
  // Chamado pela página depois de um login certo
  window.mzContaOk = (j) => {
    if (!j || !j.email) return;
    const l = ler().filter((c) => c.email !== j.email);
    l.unshift({ nome: j.nome, email: j.email });
    gravar(l);
  };
  desenhar();

  fetch('/api/sessao').then((r) => r.json()).then((j) => {
    if (!j.logado) return;
    const p = document.createElement('p');
    p.className = 'aviso-caixa sessao-aberta';
    p.innerHTML = `Você já está conectado como <b>${esc(j.nome)}</b>. <a href="/app">Continuar como ${esc(String(j.nome || '').split(' ')[0])}</a> ou entre com outra conta abaixo.`;
    box.before(p);
  }).catch(() => {});
})();
