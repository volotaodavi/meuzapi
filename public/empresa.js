// DADOS DA EMPRESA: preencha aqui e tudo (rodapé e páginas legais) atualiza sozinho.
window.EMPRESA = {
  razao: 'MeuZapi Tecnologia e Soluções',
  cnpj: '',                 // (ainda não exibido) ex.: '00.000.000/0001-00'
  endereco: '',             // ex.: 'Rua X, 100, Centro, Maricá, RJ, CEP 24900-000'
  email: '',                // (ainda não exibido) e-mail de contato geral
  encarregado: '',          // nome do encarregado de dados (DPO)
  emailEncarregado: '',     // e-mail do encarregado (ex.: privacidade@seudominio.com.br)
};
(function () {
  const E = window.EMPRESA;
  const v = {
    razao: E.razao,
    cnpj: E.cnpj ? `CNPJ ${E.cnpj}` : 'CNPJ em registro',
    endereco: E.endereco || 'Maricá, RJ, Brasil',
    email: E.email || E.emailEncarregado || 'pelo formulário de credenciamento',
    encarregado: E.encarregado || 'a ser indicado',
    emailEncarregado: E.emailEncarregado || E.email || 'pelo formulário de credenciamento',
  };
  const preencher = () => document.querySelectorAll('[data-e]').forEach((el) => {
    const val = v[el.dataset.e];
    if (val === undefined) return;
    if (el.tagName === 'A' && /@/.test(val)) { el.href = `mailto:${val}`; }
    el.textContent = val;
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', preencher); else preencher();
})();
