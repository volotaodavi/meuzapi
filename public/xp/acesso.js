// Gymates: acesso rápido. Conta lembrada no aparelho, entrada por digital/Face ID (passkey) e tela de carregamento.
// No aparelho fica só nome + e-mail (nunca senha nem token): a sessão continua no cookie HttpOnly.
'use strict';
const ACESSO = (() => {
  const CHAVE = 'gm-conta';
  const b64u = {
    para: (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
    de: (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0)),
  };
  const PK = window.PublicKeyCredential;
  const post = async (url, body) => {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || 'Não deu certo. Tente de novo.');
    return j;
  };
  // Resposta do navegador em JSON (nativo quando existe, manual nos aparelhos mais antigos)
  const emJson = (c) => {
    if (typeof c.toJSON === 'function') { try { return c.toJSON(); } catch { /* segue manual */ } }
    const r = c.response, out = { id: c.id, rawId: b64u.para(c.rawId), type: c.type, clientExtensionResults: c.getClientExtensionResults?.() || {}, authenticatorAttachment: c.authenticatorAttachment || undefined, response: { clientDataJSON: b64u.para(r.clientDataJSON) } };
    if (r.attestationObject) { out.response.attestationObject = b64u.para(r.attestationObject); out.response.transports = r.getTransports?.() || []; }
    if (r.authenticatorData) { out.response.authenticatorData = b64u.para(r.authenticatorData); out.response.signature = b64u.para(r.signature); if (r.userHandle) out.response.userHandle = b64u.para(r.userHandle); }
    return out;
  };
  // Busca o desafio ANTES do toque: o Safari do iPhone só abre o Face ID se o pedido sair logo após o toque
  const pronto = {};
  const opcoes = async (tipo) => {
    const p = pronto[tipo]; delete pronto[tipo];
    if (p && Date.now() - p.em < 4 * 60e3) { try { return await p.op; } catch { /* busca de novo */ } }
    return post(`/api/xp/passkey/opcoes-${tipo}`);
  };
  const erroAmigavel = (e) => (e?.name === 'NotAllowedError' || e?.name === 'AbortError' ? new Error('Cancelado. Tente de novo quando quiser.') : e?.name === 'InvalidStateError' ? new Error('Este aparelho já está ativado.') : e);

  return {
    preparar(tipo) { pronto[tipo] = { em: Date.now(), op: post(`/api/xp/passkey/opcoes-${tipo}`) }; pronto[tipo].op.catch(() => {}); },
    // Celular/computador com digital, Face ID, Windows Hello ou bloqueio de tela
    async suporta() { try { return !!PK && await PK.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { return false; } },
    conta() { try { return JSON.parse(localStorage.getItem(CHAVE)) || null; } catch { return null; } },
    lembrar(dados) { try { localStorage.setItem(CHAVE, JSON.stringify({ ...this.conta(), ...dados })); } catch { /* modo privado */ } },
    esquecer() { try { localStorage.removeItem(CHAVE); } catch { /* modo privado */ } },

    // Ativar digital/Face ID neste aparelho (precisa estar logado)
    async cadastrar() {
      const op = await opcoes('cadastro');
      const pub = PK.parseCreationOptionsFromJSON ? PK.parseCreationOptionsFromJSON(op)
        : { ...op, challenge: b64u.de(op.challenge), user: { ...op.user, id: b64u.de(op.user.id) }, excludeCredentials: (op.excludeCredentials || []).map((c) => ({ ...c, id: b64u.de(c.id) })) };
      let c;
      try { c = await navigator.credentials.create({ publicKey: pub }); } catch (e) { throw erroAmigavel(e); }
      await post('/api/xp/passkey/cadastrar', emJson(c));
      this.lembrar({ rapido: true });
    },
    // Entrar só com a digital/Face ID
    async entrar() {
      const op = await opcoes('entrar');
      const pub = PK.parseRequestOptionsFromJSON ? PK.parseRequestOptionsFromJSON(op) : { ...op, challenge: b64u.de(op.challenge), allowCredentials: [] };
      let c;
      try { c = await navigator.credentials.get({ publicKey: pub, mediation: 'optional' }); } catch (e) { throw erroAmigavel(e); }
      await post('/api/xp/passkey/entrar', emJson(c));
    },

    // Tela de carregamento com a marca: aparece na hora do toque, some quando o app já pintou
    carregando(marcaHtml, texto = '') {
      let el = document.getElementById('abertura');
      if (!el) { el = document.createElement('div'); el.id = 'abertura'; el.className = 'abertura'; document.body.append(el); }
      el.innerHTML = `<div class="abertura-marca">${marcaHtml}</div><span class="abertura-barra"><i></i></span><small></small>`; // marcaHtml: SVG fixo da própria página
      el.querySelector('small').textContent = texto; // texto pode ter o nome salvo: sempre como texto puro
      el.hidden = false;
      return el;
    },
  };
})();
