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
    <div class="folha" style="max-width:none" id="xp-uso"><h3 style="margin-top:0">Uso do app</h3><p class="suave">Carregando...</p></div>
    <div class="folha" style="max-width:none" id="xp-comp"><h3 style="margin-top:0">Competição da academia</h3><p class="suave">Carregando...</p></div>
    <div class="folha" style="max-width:none" id="xp-dsf"><h3 style="margin-top:0">Desafios com hashtag</h3><p class="suave">Carregando...</p></div>
    ${EU.papel === 'admin' ? '<div class="folha" style="max-width:none" id="xp-oficial"><h3 style="margin-top:0">Liga oficial Gymates (admin)</h3><p class="suave">Carregando...</p></div>' : ''}
    <div class="folha cartao-link" style="max-width:none">
      <div><span class="suave peq-txt">Link para os alunos criarem a conta no app ${esc(r.app)}</span><div class="link-grande" style="word-break:break-all">${esc(link)}</div></div>
      <span class="botoes"><button class="btn neutro peq" id="xp-copiar">Copiar link</button></span>
    </div>
    <div class="folha" style="max-width:none" id="xp-pt"><h3 style="margin-top:0">Personais da academia</h3><p class="suave">Carregando...</p></div>
    <div class="folha" style="max-width:none" id="xp-dest"></div>
    ${pedidos.length ? `<div class="folha" style="max-width:none"><h3 style="margin-top:0">Pedidos de senha nova</h3>
      <p class="suave peq-txt" style="margin-top:0">Confira se o WhatsApp é mesmo do aluno antes de mandar a senha.</p>${pedidos.map((p) => `
      <div id="xp-ped-${p.id}" style="display:flex;flex-wrap:wrap;gap:.6rem 1rem;align-items:center;padding:.75rem 0;border-top:1px solid var(--linha)">
        <div style="flex:1 1 220px;min-width:0"><b>${esc(p.nome)}</b><div class="suave peq-txt">${esc(p.email)} · WhatsApp ${esc(p.whatsapp || '')}</div>${p.telefone && String(p.telefone).replace(/\D/g, '').slice(-8) !== String(p.whatsapp || '').slice(-8) ? `<div class="peq-txt" style="color:var(--alerta)">Diferente do WhatsApp do cadastro (${esc(p.telefone)}). Confirme com o aluno.</div>` : ''}</div>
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
  xpDestaque(a, $('#xp-dest', C), r);
  xpPersonais(a, $('#xp-pt', C), r, () => telaXP(a, C)).catch((err) => { $('#xp-pt', C).innerHTML = `<p class="suave">${esc(err.message)}</p>`; });
  xpCompeticao(a, $('#xp-comp', C), r).catch((err) => { $('#xp-comp', C).innerHTML = `<p class="suave">${esc(err.message)}</p>`; });
  xpUso(a, $('#xp-uso', C)).catch((err) => { $('#xp-uso', C).innerHTML = `<p class="suave">${esc(err.message)}</p>`; });
  xpDesafios(a, $('#xp-dsf', C)).catch((err) => { $('#xp-dsf', C).innerHTML = `<p class="suave">${esc(err.message)}</p>`; });
  if ($('#xp-oficial', C)) xpOficial($('#xp-oficial', C)).catch((err) => { $('#xp-oficial', C).innerHTML = `<p class="suave">${esc(err.message)}</p>`; });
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

// Competição da academia: datas e prêmio escolhidos aqui. A academia avisa se tem prêmio e entra em contato com quem ganhou.
// Personais: a academia cadastra pelo e-mail; o personal cria a senha com o código que vai no WhatsApp.
// Destaque do mês: a academia escolhe um aluno; ele recebe aviso e aparece no topo do app de todos.
function xpDestaque(a, el, r) {
  const alunos = r.alunos_lista.filter((x) => x.papel !== 'academia');
  el.innerHTML = `<h3 style="margin-top:0">⭐ Destaque do mês</h3>
    <p class="suave peq-txt" style="margin-top:0">Escolha quem mais se dedicou. Ele recebe um aviso e aparece em destaque no app de todos os alunos até o fim do mês.</p>
    ${alunos.length ? `<div style="display:flex;flex-wrap:wrap;gap:.5rem"><select id="xp-dest-al" style="flex:1 1 200px">${alunos.map((x) => `<option value="${x.id}">${esc(x.nome)}</option>`).join('')}</select>
    <input id="xp-dest-mot" maxlength="120" placeholder="Motivo (ex.: 22 treinos no mês)" style="flex:2 1 240px"><button class="btn" id="xp-dest-ok">Escolher destaque</button></div>` : '<p class="suave">Quando os alunos entrarem no app, você escolhe o destaque aqui.</p>'}`;
  const ok = $('#xp-dest-ok', el);
  if (ok) ok.onclick = async () => {
    ok.disabled = true;
    try { const x = await api('POST', `/api/academias/${a.id}/xp/destaque`, { aluno_id: Number($('#xp-dest-al', el).value), motivo: $('#xp-dest-mot', el).value }); toast(`${x.nome} é o destaque do mês`); } catch (err) { toast(err.message, true); }
    ok.disabled = false;
  };
}

async function xpPersonais(a, el, r, recarregar) {
  const convites = await api('GET', `/api/academias/${a.id}/xp/personais`);
  const ativos = r.alunos_lista.filter((x) => x.papel === 'personal');
  const msg = (c) => `Oi, ${String(c.nome).split(' ')[0]}! A ${c.academia || r.nome} te cadastrou como personal no app ${r.app}. Entre por este link, toque em Entrar com a senha em branco e crie sua senha:\n${c.link}\nSeu código: ${c.codigo}`;
  const pronto = (c) => `<div class="folha" style="max-width:none;margin:.75rem 0 0;border:1px solid var(--verde,#25D366)">
      <b>Convite de ${esc(c.nome)} pronto</b>
      <div class="suave peq-txt">Código: <b style="font-size:1.2em;letter-spacing:.15em">${esc(c.codigo)}</b> · vale 7 dias. Ele só aparece agora: mande já.</div>
      <span class="botoes" style="margin-top:.5rem">${c.telefone ? `<a class="btn peq" href="https://wa.me/${esc(c.telefone)}?text=${encodeURIComponent(msg(c))}" target="_blank" rel="noopener">Mandar no WhatsApp</a>` : ''}<button class="btn neutro peq" id="xp-pt-copiar">Copiar mensagem</button></span></div>`;
  el.innerHTML = `<h3 style="margin-top:0">Personais da academia</h3>
    <p class="suave peq-txt" style="margin-top:0">Cadastre o personal pelo e-mail. Ele recebe um código no WhatsApp, entra com o e-mail, cria a senha e já aparece como personal da ${esc(r.nome)}. Se o e-mail já for de um aluno daqui, ele vira personal na hora.</p>
    <div style="display:flex;flex-wrap:wrap;gap:.5rem"><input id="xp-pt-nome" placeholder="Nome do personal" style="flex:1 1 180px"><input id="xp-pt-email" type="email" placeholder="E-mail" style="flex:1 1 200px"><input id="xp-pt-tel" type="tel" placeholder="WhatsApp com DDD" style="flex:1 1 150px"><button class="btn" id="xp-pt-add">Cadastrar personal</button></div>
    <div id="xp-pt-pronto"></div>
    ${ativos.length ? `<div class="suave peq-txt" style="margin-top:1rem">Ativos: ${ativos.map((x) => esc(x.nome)).join(', ')}</div>` : ''}
    ${convites.map((c) => `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:.6rem 1rem;padding:.75rem 0;border-top:1px solid var(--linha);margin-top:.5rem">
      <div style="flex:1 1 220px;min-width:0"><b>${esc(c.nome)}</b> <span class="pilula ${c.vencido ? 'suspensa' : ''}">${c.vencido ? 'Convite vencido' : 'Esperando criar a senha'}</span><div class="suave peq-txt">${esc(c.email)}</div></div>
      <span class="botoes"><button class="btn neutro peq" data-pt-novo="${c.id}">Gerar código novo</button><button class="btn neutro peq" data-pt-del="${c.id}">Cancelar</button></span></div>`).join('')}`;
  const cadastrar = async (corpo) => {
    const c = await api('POST', `/api/academias/${a.id}/xp/personais`, corpo);
    if (c.promovido) { toast(`${c.nome} agora é personal`); return recarregar(); }
    await xpPersonais(a, el, r, recarregar);
    $('#xp-pt-pronto', el).innerHTML = pronto(c);
    $('#xp-pt-copiar', el).onclick = () => copiar(msg(c));
  };
  $('#xp-pt-add', el).onclick = async (e) => {
    e.target.disabled = true;
    try { await cadastrar({ nome: $('#xp-pt-nome', el).value, email: $('#xp-pt-email', el).value, telefone: $('#xp-pt-tel', el).value }); } catch (err) { toast(err.message, true); e.target.disabled = false; }
  };
  el.onclick = async (e) => {
    const n = e.target.closest('[data-pt-novo]'), d = e.target.closest('[data-pt-del]');
    try {
      if (n) { const c = convites.find((x) => String(x.id) === n.dataset.ptNovo); await cadastrar({ nome: c.nome, email: c.email, telefone: c.telefone || '' }); }
      if (d && confirm('Cancelar esse convite?')) { await api('DELETE', `/api/academias/${a.id}/xp/personais/${d.dataset.ptDel}`); await xpPersonais(a, el, r, recarregar); }
    } catch (err) { toast(err.message, true); }
  };
}

async function xpCompeticao(a, el, r) {
  const d = await api('GET', `/api/academias/${a.id}/xp/ligas`);
  const l = d.ativa, hoje = new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
  const pos = ['1º', '2º', '3º'];
  const form = (x) => `<div style="display:grid;gap:.6rem;max-width:560px">
      <label>Nome da competição<input id="cp-nome" maxlength="60" value="${esc(x?.nome || '')}" placeholder="Ex.: Desafio de Janeiro"></label>
      <div style="display:flex;gap:.6rem;flex-wrap:wrap"><label style="flex:1 1 140px">Começa<input id="cp-ini" type="date" value="${esc(x?.inicio || hoje)}" ${x ? 'disabled' : ''}></label><label style="flex:1 1 140px">Termina<input id="cp-fim" type="date" value="${esc(x?.fim || '')}" min="${hoje}"></label></div>
      <fieldset style="border:1px solid var(--linha);border-radius:10px;padding:.6rem .8rem"><legend>Vai ter prêmio da academia?</legend>
        <label style="margin-right:1rem"><input type="radio" name="cp-tem" value="1" ${x?.tem_premio === true ? 'checked' : ''}> Sim</label><label><input type="radio" name="cp-tem" value="0" ${x && x.tem_premio === false ? 'checked' : ''}> Não, vale só o pódio</label></fieldset>
      <div id="cp-premios" style="display:${x?.tem_premio ? 'grid' : 'none'};gap:.5rem">${pos.map((p, i) => `<label>Prêmio do ${p} lugar${i ? ' (opcional)' : ''}<input class="cp-premio" maxlength="120" value="${esc(x?.premios?.[i] || '')}" placeholder="${['Ex.: 1 mês grátis', 'Ex.: camiseta da academia', 'Ex.: garrafa'][i]}"></label>`).join('')}</div>
      <p class="suave peq-txt" style="margin:0">Todos os alunos ativos participam. Vale o XP de treino do período. No fim, o pódio recebe o aviso e quem tem prêmio vê: "em breve a academia entrará em contato".</p>
      <span class="botoes"><button class="btn peq" id="cp-salvar">${x ? 'Salvar mudanças' : 'Abrir competição'}</button>${x ? '<button class="btn neutro peq" id="cp-encerrar">Encerrar agora</button>' : ''}</span></div>`;
  const zap = (v, nome) => {
    const t = `Oi, ${String(v.nome || '').split(' ')[0]}! Parabéns, você ficou em ${v.posicao}º na competição ${nome} da ${r.nome}.${v.premio ? ` Seu prêmio: ${v.premio}. Quando você consegue passar pra retirar?` : ''}`;
    return v.telefone ? `<a class="btn neutro peq" href="https://wa.me/${esc(v.telefone)}?text=${encodeURIComponent(t)}" target="_blank" rel="noopener">Chamar no WhatsApp</a>` : '';
  };
  const encerrada = (x) => `<div style="padding:.75rem 0;border-top:1px solid var(--linha)"><b>${esc(x.nome)}</b> <span class="suave peq-txt">${esc(x.inicio)} a ${esc(x.fim)}${x.tem_premio ? '' : ' · sem prêmio'}</span>
      ${x.vencedores.map((v) => `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:.5rem 1rem;margin-top:.5rem"><div style="flex:1 1 220px">${['🥇', '🥈', '🥉'][v.posicao - 1]} <b>${esc(v.nome)}</b> · ${v.xp} XP${v.premio ? `<div class="suave peq-txt">Prêmio: ${esc(v.premio)}${v.entregue_em ? ' · ✅ entregue' : ''}</div>` : ''}<div class="suave peq-txt">${esc(v.email || '')}${v.telefone ? ` · ${esc(v.telefone)}` : ''}</div></div>
        <span class="botoes">${zap(v, x.nome)}${v.premio ? `<button class="btn neutro peq" data-cp-entregue="${x.id}" data-pos="${v.posicao}">${v.entregue_em ? 'Desmarcar entregue' : 'Marcar entregue'}</button>` : ''}</span></div>`).join('') || '<p class="suave peq-txt">Ninguém pontuou.</p>'}</div>`;
  el.innerHTML = `<h3 style="margin-top:0">Competição da academia</h3>
    ${l ? `<p><span class="pilula ativa">Valendo</span> <b>${esc(l.nome)}</b> · termina ${esc(l.fim)} (${l.faltam} ${l.faltam === 1 ? 'dia' : 'dias'})</p>
      ${l.top.length ? `<ol style="margin:.25rem 0 1rem;padding-left:1.4rem">${l.top.map((x) => `<li>${esc(x.nome)} · ${x.xp} XP</li>`).join('')}</ol>` : '<p class="suave peq-txt">Ninguém pontuou ainda.</p>'}${form(l)}`
      : `<p class="suave" style="margin-top:0">Abra uma competição com data de início e fim. Os alunos veem o placar ao vivo no app.</p>${form(null)}`}
    ${d.encerradas.length ? `<h4 style="margin:1.2rem 0 0">Campeões (contate quem ganhou)</h4>${d.encerradas.map(encerrada).join('')}` : ''}`;
  el.querySelectorAll('[name="cp-tem"]').forEach((x) => { x.onchange = () => { $('#cp-premios', el).style.display = x.value === '1' && x.checked ? 'grid' : 'none'; }; });
  $('#cp-salvar', el).onclick = async (e) => {
    const tem = el.querySelector('[name="cp-tem"]:checked');
    if (!tem) { toast('Diga se vai ter prêmio ou não', true); return; }
    const body = { nome: $('#cp-nome', el).value, inicio: $('#cp-ini', el).value, fim: $('#cp-fim', el).value, tem_premio: tem.value === '1', premios: [...el.querySelectorAll('.cp-premio')].map((x) => x.value) };
    e.target.disabled = true;
    try {
      await api(l ? 'PUT' : 'POST', `/api/academias/${a.id}/xp/ligas${l ? `/${l.id}` : ''}`, body);
      toast(l ? 'Competição salva' : 'Competição aberta! Os alunos foram avisados.');
      await xpCompeticao(a, el, r);
    } catch (err) { toast(err.message, true); e.target.disabled = false; }
  };
  if ($('#cp-encerrar', el)) $('#cp-encerrar', el).onclick = async (e) => {
    if (!confirm('Encerrar a competição agora? O pódio de hoje fica valendo e os vencedores são avisados.')) return;
    e.target.disabled = true;
    try { await api('POST', `/api/academias/${a.id}/xp/ligas/${l.id}/encerrar`); toast('Competição encerrada'); await xpCompeticao(a, el, r); } catch (err) { toast(err.message, true); e.target.disabled = false; }
  };
  el.querySelectorAll('[data-cp-entregue]').forEach((b) => { b.onclick = async () => {
    b.disabled = true;
    try { await api('POST', `/api/academias/${a.id}/xp/ligas/${b.dataset.cpEntregue}/vencedores/${b.dataset.pos}/entregue`); await xpCompeticao(a, el, r); } catch (err) { toast(err.message, true); b.disabled = false; }
  }; });
}

// Liga oficial Gymates: só o admin geral da MeuZapi encerra e zera, com confirmação digitada.
async function xpOficial(el) {
  const d = await api('GET', '/api/admin/gymates/temporada');
  const t = d.temporada;
  el.innerHTML = `<h3 style="margin-top:0">Liga oficial Gymates (admin)</h3>
    <div class="numeros"><div class="numero"><b>${t.numero}</b><span>temporada</span></div><div class="numero"><b>${t.dias}</b><span>dias rodando</span></div><div class="numero"><b>${d.participantes}</b><span>treinaram na temporada</span></div></div>
    <p class="suave peq-txt">Divisões: ${d.divisoes.map((x) => `${esc(x.nome)} ${x.n}`).join(' · ')}</p>
    ${d.top.length ? `<ol style="margin:.25rem 0 1rem;padding-left:1.4rem">${d.top.map((x) => `<li>${esc(x.nome)} <span class="suave peq-txt">(${esc(x.academia)})</span> · ${x.xp} XP</li>`).join('')}</ol>` : ''}
    <div style="display:flex;flex-wrap:wrap;gap:.6rem;align-items:flex-end;max-width:560px"><label style="flex:1 1 180px">Fim previsto (só aviso no app)<input id="of-fim" type="date" value="${esc(t.fim ? String(t.fim).slice(0, 10) : '')}"></label><button class="btn neutro peq" id="of-salvar">Salvar data</button></div>
    <div style="margin-top:1rem;padding:.8rem 1rem;border:1px solid var(--alerta);border-radius:10px;max-width:560px">
      <b>Encerrar e zerar a temporada ${t.numero}</b><div class="suave peq-txt">Quem ficou no topo sobe de divisão (+XP), quem não treinou desce. O placar zera e a temporada ${t.numero + 1} começa amanhã. Não dá para desfazer.</div>
      <div style="display:flex;flex-wrap:wrap;gap:.5rem;margin-top:.6rem"><input id="of-conf" placeholder="Digite ENCERRAR" autocomplete="off" style="flex:1 1 160px"><button class="btn peq" id="of-encerrar" disabled style="background:var(--alerta)">Encerrar e zerar</button></div></div>
    ${d.passadas.length ? `<p class="suave peq-txt">Anteriores: ${d.passadas.map((x) => `T${x.numero} (${esc(x.inicio)} a ${esc(x.fim)})`).join(' · ')}</p>` : ''}`;
  $('#of-conf', el).oninput = (e) => { $('#of-encerrar', el).disabled = e.target.value.trim() !== 'ENCERRAR'; };
  $('#of-salvar', el).onclick = async () => { try { await api('PUT', '/api/admin/gymates/temporada', { fim: $('#of-fim', el).value || null }); toast('Data salva'); } catch (err) { toast(err.message, true); } };
  $('#of-encerrar', el).onclick = async (e) => {
    if (!confirm(`Última confirmação: encerrar a temporada ${t.numero} para TODAS as academias?`)) return;
    e.target.disabled = true;
    try { const r = await api('POST', '/api/admin/gymates/temporada/encerrar', { confirmar: 'ENCERRAR' }); toast(`Temporada encerrada: ${r.subiram} subiram, ${r.desceram} desceram. Temporada ${r.nova} começa amanhã.`); await xpOficial(el); }
    catch (err) { toast(err.message, true); e.target.disabled = false; }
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

// Uso do app: aberturas por aluno por dia (quem abriu ao menos uma vez), últimos 28 dias e por semana, para medir se o uso cresce.
const xpNum = (n) => Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
async function xpUso(a, el) {
  const u = await api('GET', `/api/academias/${a.id}/xp/uso`);
  const s = u.semanas, ult = s[3], ant = s[2];
  const pct = ant.media ? Math.round(((ult.media - ant.media) / ant.media) * 100) : null;
  const tend = pct === null ? '' : pct > 0 ? `<span style="color:var(--verde)">▲ ${pct}% na última semana</span>` : pct < 0 ? `<span style="color:var(--alerta)">▼ ${-pct}% na última semana</span>` : '<span class="suave">igual à semana anterior</span>';
  const max = Math.max(...s.map((x) => x.media), 0.01);
  el.innerHTML = `<h3 style="margin-top:0">Uso do app</h3>
    <div style="display:flex;flex-wrap:wrap;gap:1rem 2rem;align-items:flex-end">
      <div><div class="suave peq-txt">Aberturas por aluno/dia (28 dias)</div><div style="font-size:2.2rem;font-weight:800;line-height:1.1">${xpNum(u.media)}</div><div class="peq-txt">${tend}</div></div>
      <div style="display:flex;gap:.6rem;align-items:flex-end;height:90px">${s.map((x, i) => `<div style="display:flex;flex-direction:column;align-items:center;gap:.25rem;font-size:.75rem">
        <b>${xpNum(x.media)}</b><div style="width:34px;height:${Math.max(4, Math.round((x.media / max) * 50))}px;border-radius:6px;background:${i === 3 ? 'var(--verde)' : 'var(--linha)'}"></div>
        <span class="suave">${i === 3 ? 'últimos 7d' : new Date(`${x.inicio}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</span></div>`).join('')}</div></div>
    <p class="suave peq-txt" style="margin-bottom:0">${u.alunos_ativos} ${u.alunos_ativos === 1 ? 'aluno abriu' : 'alunos abriram'} o app nos últimos 28 dias (${u.aberturas} aberturas). A média conta só quem abriu ao menos uma vez em cada período.</p>`;
}

// Desafios com hashtag: a academia cria; os alunos marcam o desafio ao postar e entram no ranking (1 ponto por dia com post).
async function xpDesafios(a, el) {
  const ds = await api('GET', `/api/academias/${a.id}/xp/desafios`);
  const hoje = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
  const daqui = (n) => new Date(Date.parse(`${hoje}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
  const dt = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  el.innerHTML = `<h3 style="margin-top:0">Desafios com hashtag</h3>
    <p class="suave peq-txt" style="margin-top:0">Crie um desafio (ex.: #30DiasDePerna). Ele aparece no app dos alunos; quem posta marcando o desafio entra no ranking, com 1 ponto por dia com post.</p>
    <div style="display:flex;flex-wrap:wrap;gap:.5rem">
      <input id="dsf-nome" maxlength="60" placeholder="Nome (ex.: 30 dias de perna)" style="flex:2 1 220px">
      <input id="dsf-tag" maxlength="31" placeholder="#30DiasDePerna" style="flex:1 1 160px">
      <input id="dsf-desc" maxlength="300" placeholder="Descrição (opcional): como participar" style="flex:3 1 280px">
      <label class="suave peq-txt" style="display:flex;flex-direction:column">Início<input id="dsf-ini" type="date" value="${hoje}"></label>
      <label class="suave peq-txt" style="display:flex;flex-direction:column">Fim<input id="dsf-fim" type="date" value="${daqui(29)}"></label>
      <button class="btn" id="dsf-criar" style="align-self:flex-end">Criar desafio</button></div>
    ${ds.length ? ds.map((d) => `<div style="display:flex;flex-wrap:wrap;gap:.6rem 1rem;align-items:center;padding:.75rem 0;border-top:1px solid var(--linha)">
      <div style="flex:1 1 260px;min-width:0"><b>#${esc(d.hashtag)}</b> ${esc(d.nome)} ${d.ativo ? '<span class="pilula ativa">Valendo</span>' : d.em_breve ? '<span class="pilula">Em breve</span>' : '<span class="pilula suspensa">Encerrado</span>'}
        <div class="suave peq-txt">${dt(d.inicio)} a ${dt(d.fim)} · ${d.posts} ${d.posts === 1 ? 'post' : 'posts'} · ${d.participantes} ${d.participantes === 1 ? 'participante' : 'participantes'}</div>
        ${d.top.length ? `<div class="peq-txt">${d.top.map((x, i) => `${i + 1}º ${esc(x.nome)} (${x.dias} ${x.dias === 1 ? 'dia' : 'dias'})`).join(' · ')}</div>` : ''}</div>
      <span class="botoes"><button class="btn neutro peq" data-dsf-apagar="${d.id}">Apagar</button></span></div>`).join('') : ''}`;
  $('#dsf-criar', el).onclick = async (e) => {
    e.target.disabled = true;
    try {
      const d = await api('POST', `/api/academias/${a.id}/xp/desafios`, { nome: $('#dsf-nome', el).value, hashtag: $('#dsf-tag', el).value, descricao: $('#dsf-desc', el).value, inicio: $('#dsf-ini', el).value, fim: $('#dsf-fim', el).value });
      toast(`Desafio #${d.hashtag} criado. Já aparece no app dos alunos.`); await xpDesafios(a, el);
    } catch (err) { toast(err.message, true); e.target.disabled = false; }
  };
  el.onclick = async (e) => {
    const b = e.target.closest('[data-dsf-apagar]');
    if (!b || !confirm('Apagar este desafio? Os posts continuam no app, só perdem a hashtag.')) return;
    b.disabled = true;
    try { await api('DELETE', `/api/academias/${a.id}/xp/desafios/${b.dataset.dsfApagar}`); toast('Desafio apagado'); await xpDesafios(a, el); } catch (err) { toast(err.message, true); b.disabled = false; }
  };
}
