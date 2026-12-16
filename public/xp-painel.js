// Aba "App dos alunos" do painel: o dono acompanha o app dos alunos (usa esc, api, toast, copiar, $ do app.js).
'use strict';
const xpDias = (d) => (d ? Math.round((Date.parse(new Date().toISOString().slice(0, 10)) - Date.parse(d)) / 864e5) : null);

async function telaXP(a, C) {
  const r = await api('GET', `/api/academias/${a.id}/xp`);
  const link = r.link;
  if (!r.ativo) return telaXPColocar(a, C, r);
  const pedidos = await api('GET', `/api/academias/${a.id}/xp/pedidos-senha`).catch(() => []);
  const sumidos = r.alunos_lista.filter((x) => x.ativo && (xpDias(x.ultimo_treino) ?? 99) >= 7);
  const linhaAluno = (x) => {
    const d = xpDias(x.ultimo_treino);
    const quando = d === null ? 'nunca marcou treino' : d === 0 ? 'treinou hoje' : d === 1 ? 'treinou ontem' : `último treino há ${d} dias`;
    // Mensagem pronta: quem sumiu recebe um convite para voltar; os outros, só um oi
    const primeiro = String(x.nome || '').split(' ')[0];
    const texto = d !== null && d >= 7 ? `Oi, ${primeiro}! Sentimos sua falta aqui na ${r.nome}. Bora voltar essa semana? Se precisar mudar o horário ou o treino, é só falar.` : `Oi, ${primeiro}! Tudo certo com os treinos?`;
    const wa = x.telefone ? `<a class="btn neutro peq" href="https://wa.me/${esc(x.telefone)}?text=${encodeURIComponent(texto)}" target="_blank" rel="noopener">Chamar no WhatsApp</a>` : '';
    return `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:.6rem 1rem;padding:.75rem 0;border-top:1px solid var(--linha)">
      <div style="flex:1 1 220px;min-width:0"><b>${esc(x.nome)}</b>${x.verificado ? ' <span class="pilula ativa">✓ Verificado</span>' : ''}${x.papel === 'personal' ? ' <span class="pilula ativa">Personal</span>' : x.papel === 'academia' ? ' <span class="pilula ativa">Perfil da academia</span>' : ''}${x.ativo ? '' : ' <span class="pilula suspensa">Pausado</span>'}
        <div class="suave peq-txt">${esc(quando)} · nível ${x.nivel} · ${x.xp} XP · ${esc(x.email)}</div>
        ${x.papel === 'personal' ? `<div class="suave peq-txt">${x.meus_alunos ? `${x.meus_alunos} ${x.meus_alunos === 1 ? 'aluno escolheu' : 'alunos escolheram'} como personal` : 'Nenhum aluno escolheu ainda'}</div>` : x.personal ? `<div class="suave peq-txt">Personal: ${esc(x.personal)}</div>` : ''}</div>
      <span class="botoes">${wa}
        ${EU.papel === 'admin' ? `<button class="btn neutro peq" data-xp-verif="${x.id}" data-v="${x.verificado ? '0' : '1'}">${x.verificado ? 'Tirar selo' : 'Verificar'}</button>` : ''}
        ${x.papel === 'academia' ? '' : `<button class="btn neutro peq" data-xp-aluno="${x.id}" data-acao="${x.papel === 'personal' ? 'aluno' : 'personal'}">${x.papel === 'personal' ? 'Tirar personal' : 'Marcar como personal'}</button>`}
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
      <div><span class="suave peq-txt">Link para os alunos criarem a conta no app ${esc(r.app)}</span><div class="link-grande" style="word-break:break-all">${esc(link)}</div></div>
      <span class="botoes"><button class="btn neutro peq" id="xp-copiar">Copiar link</button></span>
    </div>
    ${pedidos.length ? `<div class="folha" style="max-width:none"><h3 style="margin-top:0">Pedidos de senha nova</h3>
      <p class="suave peq-txt" style="margin-top:0">Confira se o WhatsApp é mesmo do aluno antes de mandar a senha.</p>${pedidos.map((p) => `
      <div id="xp-ped-${p.id}" style="display:flex;flex-wrap:wrap;gap:.6rem 1rem;align-items:center;padding:.75rem 0;border-top:1px solid var(--linha)">
        <div style="flex:1 1 220px;min-width:0"><b>${esc(p.nome)}</b><div class="suave peq-txt">${esc(p.email)} · WhatsApp ${esc(p.whatsapp || '')}</div></div>
        <span class="botoes"><button class="btn peq" data-xp-ped="${p.id}">Gerar senha provisória</button><button class="btn neutro peq" data-xp-ped="${p.id}" data-descartar="1">Descartar</button></span></div>`).join('')}</div>` : ''}
    ${r.denunciados.length ? `<div class="folha" style="max-width:none"><h3 style="margin-top:0">Posts denunciados</h3>${r.denunciados.map((p) => `
      <div style="display:flex;flex-wrap:wrap;gap:.75rem;align-items:center;padding:.75rem 0;border-top:1px solid var(--linha)">
        ${p.foto_id ? `<img src="/api/academias/${a.id}/xp/fotos/${p.foto_id}" alt="" width="72" height="72" style="object-fit:cover;border-radius:8px">` : ''}
        <div style="flex:1 1 220px;min-width:0"><b>${esc(p.autor)}</b> <span class="suave peq-txt">· ${p.denuncias} ${p.denuncias === 1 ? 'denúncia' : 'denúncias'}</span><div>${esc(p.texto || '(só foto)')}</div></div>
        <span class="botoes"><button class="btn peq" data-xp-post="${p.id}" data-acao="ocultar">Remover</button><button class="btn neutro peq" data-xp-post="${p.id}" data-acao="manter">Manter</button></span></div>`).join('')}</div>` : ''}
    ${r.alunos_lista.some((x) => x.papel === 'academia') ? '' : `<div class="folha" style="max-width:none"><h3 style="margin-top:0">Perfil da academia no app</h3>
      <p class="suave peq-txt" style="margin-top:0">Crie a conta da ${esc(r.nome)} para postar no feed como academia: avisos, aulas, fotos e resultados dos alunos. Entra no mesmo link do app com o e-mail e a senha abaixo.</p>
      <div style="display:flex;flex-wrap:wrap;gap:.5rem"><input id="xp-pa-email" type="email" placeholder="E-mail da academia" style="flex:1 1 220px"><input id="xp-pa-senha" type="password" placeholder="Senha (8 ou mais)" style="flex:1 1 160px"><button class="btn peq" id="xp-pa-criar">Criar perfil</button></div></div>`}
    <div class="folha" style="max-width:none"><h3 style="margin-top:0">Alunos (quem sumiu primeiro)</h3>
      ${r.alunos_lista.length ? r.alunos_lista.map(linhaAluno).join('') : '<p class="suave">Nenhum aluno no app ainda. Mande o link acima no grupo ou no WhatsApp da academia.</p>'}</div>
    <div class="folha" style="max-width:none;display:flex;flex-wrap:wrap;align-items:center;gap:.75rem 1rem"><div style="flex:1 1 260px"><b>Pausar o app</b><div class="suave peq-txt">Os alunos não conseguem entrar enquanto estiver pausado. Nada é apagado.</div></div><button class="btn neutro peq" id="xp-pausar">Pausar o app</button></div>
  </div>`;
  $('#xp-pausar', C).onclick = async () => {
    if (!confirm('Pausar o app para todos os alunos desta academia?')) return;
    try { await api('POST', `/api/academias/${a.id}/xp/ativo`, { ativo: false }); toast('App pausado'); await telaXP(a, C); } catch (err) { toast(err.message, true); }
  };
  $('#xp-copiar', C).onclick = () => copiar(link);
  if ($('#xp-pa-criar', C)) $('#xp-pa-criar', C).onclick = async (e) => {
    e.target.disabled = true;
    try {
      await api('POST', `/api/academias/${a.id}/xp/perfil-academia`, { email: $('#xp-pa-email', C).value, senha: $('#xp-pa-senha', C).value });
      toast('Perfil da academia criado. Entre no app com esse e-mail e senha.'); await telaXP(a, C);
    } catch (err) { toast(err.message, true); e.target.disabled = false; }
  };
  C.onclick = async (e) => {
    const pd = e.target.closest('[data-xp-ped]');
    if (pd) {
      const descartar = !!pd.dataset.descartar;
      if (descartar && !confirm('Descartar este pedido?')) return;
      pd.disabled = true;
      try {
        const s = await api('POST', `/api/academias/${a.id}/xp/pedidos-senha/${pd.dataset.xpPed}`, descartar ? { descartar: true } : {});
        if (descartar) { toast('Pedido descartado'); return telaXP(a, C); }
        // A senha só aparece aqui, uma vez: a equipe manda no WhatsApp com um toque
        const texto = `Oi, ${String(s.nome || '').split(' ')[0]}! Sua senha provisória do app ${r.app} é: ${s.senha}\nEntre e troque em Perfil > Editar perfil > Trocar senha.`;
        $(`#xp-ped-${pd.dataset.xpPed}`, C).innerHTML = `<div style="flex:1 1 220px"><b>${esc(s.nome)}</b><div>Senha provisória: <b style="font-family:monospace;font-size:1.1em">${esc(s.senha)}</b></div><div class="suave peq-txt">Ela aparece só agora. Mande pelo WhatsApp.</div></div>
          <span class="botoes"><a class="btn peq" href="https://wa.me/${esc(s.whatsapp || '')}?text=${encodeURIComponent(texto)}" target="_blank" rel="noopener">Mandar no WhatsApp</a></span>`;
      } catch (err) { toast(err.message, true); pd.disabled = false; }
      return;
    }
    const v = e.target.closest('[data-xp-verif]');
    if (v) {
      v.disabled = true;
      try { await api('POST', `/api/academias/${a.id}/xp/verificar/${v.dataset.xpVerif}`, { verificado: v.dataset.v === '1' }); toast(v.dataset.v === '1' ? 'Perfil verificado' : 'Selo removido'); await telaXP(a, C); } catch (err) { toast(err.message, true); v.disabled = false; }
      return;
    }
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

// Academia que ainda não colocou o app: explica e ativa com um clique.
function telaXPColocar(a, C, r) {
  const item = (t, d) => `<li style="margin:.5rem 0"><b>${t}</b><div class="suave peq-txt">${d}</div></li>`;
  C.innerHTML = `<div class="largo"><div class="folha" style="max-width:640px">
    <h2 style="margin-top:0">Coloque o app ${esc(r.app)} na sua academia</h2>
    <p class="suave">Um app só dos seus alunos, ligado a este painel. Eles marcam o treino, postam, conversam e disputam o ranking. Você acompanha tudo daqui.</p>
    <ul style="padding-left:1.1rem">${[
    item('Comunidade da academia', 'Feed com fotos, stories de quem treinou hoje, curtidas e comentários.'),
    item('Ranking e sequência', 'Cada treino vale ponto. O aluno volta para não perder a sequência.'),
    item('Conversas e personal', 'Conversa direta e em grupo, com o personal acompanhando treino e alimentação.'),
    item('Você no controle', 'Veja quem sumiu há 7 dias e chame no WhatsApp. Remova posts denunciados.'),
  ].join('')}</ul>
    <button class="btn" id="xp-colocar">Colocar o app na minha academia</button>
    <p class="suave peq-txt" style="margin-bottom:0">Dá para pausar quando quiser. Nada é apagado.</p></div></div>`;
  $('#xp-colocar', C).onclick = async (e) => {
    e.target.disabled = true;
    try { await api('POST', `/api/academias/${a.id}/xp/ativo`, { ativo: true }); toast('App colocado! Agora mande o link para os alunos.'); await telaXP(a, C); } catch (err) { toast(err.message, true); e.target.disabled = false; }
  };
}
