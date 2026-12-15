// Aba "Alunos XP" do painel: o dono acompanha o app dos alunos (usa esc, api, toast, copiar, $ do app.js).
'use strict';
const xpDias = (d) => (d ? Math.round((Date.parse(new Date().toISOString().slice(0, 10)) - Date.parse(d)) / 864e5) : null);

async function telaXP(a, C) {
  const r = await api('GET', `/api/academias/${a.id}/xp`);
  const link = `${location.origin}/xp/criar-conta?a=${encodeURIComponent(r.handle || '')}`;
  const sumidos = r.alunos_lista.filter((x) => x.ativo && (xpDias(x.ultimo_treino) ?? 99) >= 7);
  const linhaAluno = (x) => {
    const d = xpDias(x.ultimo_treino);
    const quando = d === null ? 'nunca marcou treino' : d === 0 ? 'treinou hoje' : d === 1 ? 'treinou ontem' : `último treino há ${d} dias`;
    const wa = x.telefone ? `<a class="btn neutro peq" href="https://wa.me/${esc(x.telefone)}" target="_blank" rel="noopener">Chamar no WhatsApp</a>` : '';
    return `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:.6rem 1rem;padding:.75rem 0;border-top:1px solid var(--linha)">
      <div style="flex:1 1 220px;min-width:0"><b>${esc(x.nome)}</b>${x.papel === 'personal' ? ' <span class="pilula ativa">Personal</span>' : ''}${x.ativo ? '' : ' <span class="pilula suspensa">Pausado</span>'}
        <div class="suave peq-txt">${esc(quando)} · nível ${x.nivel} · ${x.xp} XP · ${esc(x.email)}</div></div>
      <span class="botoes">${wa}
        <button class="btn neutro peq" data-xp-aluno="${x.id}" data-acao="${x.papel === 'personal' ? 'aluno' : 'personal'}">${x.papel === 'personal' ? 'Tirar personal' : 'Marcar como personal'}</button>
        <button class="btn neutro peq" data-xp-aluno="${x.id}" data-acao="${x.ativo ? 'pausar' : 'ativar'}">${x.ativo ? 'Pausar' : 'Reativar'}</button></span></div>`;
  };
  C.innerHTML = `<div class="largo">
    <div class="numeros">
      <div class="numero"><b>${r.alunos}</b><span>alunos no app</span></div>
      <div class="numero"><b>${r.treinos_hoje}</b><span>treinos marcados hoje</span></div>
      <div class="numero"><b>${r.treinos_7d}</b><span>treinos em 7 dias</span></div>
      <div class="numero ${sumidos.length ? 'alerta' : ''}"><b>${sumidos.length}</b><span>sumidos há 7 dias ou mais</span></div>
      <div class="numero ${r.denuncias ? 'alerta' : ''}"><b>${r.denuncias}</b><span>posts denunciados</span></div>
    </div>
    <div class="folha cartao-link" style="max-width:none">
      <div><span class="suave peq-txt">Link para os alunos criarem a conta no MeuZapi XP</span><div class="link-grande" style="word-break:break-all">${esc(link)}</div></div>
      <span class="botoes"><button class="btn neutro peq" id="xp-copiar">Copiar link</button></span>
    </div>
    ${r.denunciados.length ? `<div class="folha" style="max-width:none"><h3 style="margin-top:0">Posts denunciados</h3>${r.denunciados.map((p) => `
      <div style="display:flex;flex-wrap:wrap;gap:.75rem;align-items:center;padding:.75rem 0;border-top:1px solid var(--linha)">
        ${p.foto_id ? `<img src="/api/academias/${a.id}/xp/fotos/${p.foto_id}" alt="" width="72" height="72" style="object-fit:cover;border-radius:8px">` : ''}
        <div style="flex:1 1 220px;min-width:0"><b>${esc(p.autor)}</b> <span class="suave peq-txt">· ${p.denuncias} ${p.denuncias === 1 ? 'denúncia' : 'denúncias'}</span><div>${esc(p.texto || '(só foto)')}</div></div>
        <span class="botoes"><button class="btn peq" data-xp-post="${p.id}" data-acao="ocultar">Remover</button><button class="btn neutro peq" data-xp-post="${p.id}" data-acao="manter">Manter</button></span></div>`).join('')}</div>` : ''}
    <div class="folha" style="max-width:none"><h3 style="margin-top:0">Alunos (quem sumiu primeiro)</h3>
      ${r.alunos_lista.length ? r.alunos_lista.map(linhaAluno).join('') : '<p class="suave">Nenhum aluno no app ainda. Mande o link acima no grupo ou no WhatsApp da academia.</p>'}</div>
  </div>`;
  $('#xp-copiar', C).onclick = () => copiar(link);
  C.onclick = async (e) => {
    const b = e.target.closest('[data-xp-aluno],[data-xp-post]');
    if (!b) return;
    const acao = b.dataset.acao;
    if (acao === 'pausar' && !confirm('Pausar este aluno? Ele não consegue entrar no app até você reativar.')) return;
    b.disabled = true;
    try {
      if (b.dataset.xpAluno) await api('POST', `/api/academias/${a.id}/xp/alunos/${b.dataset.xpAluno}/${acao}`);
      else await api('POST', `/api/academias/${a.id}/xp/posts/${b.dataset.xpPost}/${acao}`);
      toast('Feito');
      await telaXP(a, C);
    } catch (err) { toast(err.message, true); b.disabled = false; }
  };
}
