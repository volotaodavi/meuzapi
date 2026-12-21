// Gymates: o personal no centro da dopamina boa. Carteira da semana, momentos pra comemorar com um toque,
// fogo em risco (mensagem manual, o personal escreve), plano de hoje, metas da semana e liga dos meus alunos.
// Usa api, esc, folha, toast, $, eu, ICO, avatar, abrirDireta, animar, EMO, DZ do resto do app.
'use strict';

const ICONE_MOMENTO = { recorde: '🏆', marco: '🔥', semana: '⭐' };
const nomeP = (n) => esc(String(n || '').split(' ')[0]);

function momentoHtml(m) {
  const feito = m.reconhecido_em;
  return `<div class="pt-mom ${feito ? 'feito' : ''}" data-mom="${m.id}">
    <button class="avatar-btn" data-perfil="${m.aluno_id}" aria-label="Perfil de ${esc(m.nome)}">${avatar(m.aluno_id, m.nome)}</button>
    <div class="meio"><b>${ICONE_MOMENTO[m.tipo]} ${esc(m.nome)}</b><small>${esc(m.texto)} · ${quando(m.criado_em)}</small></div>
    ${feito ? `<span class="pt-feito">${EMO[m.reacao] || '✓'} enviado</span>`
      : `<div class="pt-reage" role="group" aria-label="Comemorar">${['forte', 'fogo', 'palmas', 'coracao'].map((k) => `<button data-pt-reagir="${m.id}" data-r="${k}" aria-label="Mandar ${EMO[k]}">${EMO[k]}</button>`).join('')}</div>`}</div>`;
}

async function pintarPersonal(box) {
  const r = await api('/api/xp/personal/painel', { aoVivo: true }).catch((e) => { box.innerHTML = `<div class="vazio">${esc(e.message)}</div>`; return null; });
  if (!r) return;
  const c = r.carteira, pct = c.total ? Math.round((c.ativos_7d / c.total) * 100) : 0;
  const pend = r.momentos.filter((m) => !m.reconhecido_em).length;
  box.innerHTML = `<div class="dz-card pt-carteira"><div class="dz-linha">
      <div class="dz-anel"><svg viewBox="0 0 76 76"><circle class="f" cx="38" cy="38" r="32"/><circle class="c" cx="38" cy="38" r="32" data-anel="${pct}"/></svg><b class="dz-num" data-conta="${pct}" data-suf="%" data-atraso="200">${pct}%</b></div>
      <span class="meio"><b>Sua carteira na semana</b><small>${c.ativos_7d} de ${c.total} ${c.total === 1 ? 'aluno treinou' : 'alunos treinaram'} nos últimos 7 dias · ${c.hoje} hoje</small></span></div>
      <div class="pt-nums"><div><b class="dz-num" data-conta="${c.treinos}">${c.treinos}</b><small>treinos</small></div><div><b class="dz-num" data-conta="${c.recordes}">${c.recordes}</b><small>recordes</small></div><div><b class="dz-num" data-conta="${c.toques}">${c.toques}</b><small>toques seus</small></div></div></div>
    ${!c.total ? '<div class="vazio" style="padding:16px 0"><b>Nenhum aluno te escolheu ainda</b>O aluno escolhe no perfil dele, em "Escolher meu personal". Abra o perfil de um aluno e mostre o seu.</div>' : `
    <section class="pt-sec"><h3 class="grupo-notif">Pra comemorar${pend ? ` <span class="bolinha" style="position:static">${pend}</span>` : ''}</h3>
      ${r.momentos.length ? `<div class="pt-lista">${r.momentos.map(momentoHtml).join('')}</div><p class="pt-dica">Um toque seu vale +5 XP pro aluno e chega como notificação.</p>`
        : '<p class="pt-dica">Quando um aluno bater recorde, completar a semana planejada ou um marco de sequência, aparece aqui.</p>'}</section>
    ${r.risco.length ? `<section class="pt-sec"><h3 class="grupo-notif">Fogo em risco hoje</h3><div class="pt-lista">${r.risco.map((x) => `<div class="pt-mom"><button class="avatar-btn" data-perfil="${x.id}">${avatar(x.id, x.nome)}</button><div class="meio"><b>${esc(x.nome)}</b><small>🔥 ${x.sequencia} dias seguidos · ainda não treinou hoje</small></div><button class="btn sec peq" data-pt-toque="${x.id}" data-seq="${x.sequencia}" data-nome="${esc(x.nome)}">Mandar mensagem</button></div>`).join('')}</div></section>` : ''}
    ${r.plano_hoje.length ? `<section class="pt-sec"><h3 class="grupo-notif">Combinaram treinar hoje</h3><div class="pt-plano">${r.plano_hoje.map((x) => `<button class="${x.treinou_hoje ? 'ok' : ''}" data-perfil="${x.id}"><b class="dz-num">${esc(x.hora)}</b><span>${nomeP(x.nome)}</span>${x.treinou_hoje ? `<i>${ICO.check}</i>` : ''}</button>`).join('')}</div></section>` : ''}
    ${r.semana.length ? `<section class="pt-sec"><h3 class="grupo-notif">Metas da semana</h3><div class="pt-lista">${r.semana.map((x) => `<button class="pt-meta" data-perfil="${x.id}"><span>${nomeP(x.nome)}</span><span class="dz-trilho ${x.feitos >= x.meta ? 'ouro' : ''}"><i data-pct="${Math.min(100, Math.round((x.feitos / x.meta) * 100))}"></i></span><b class="dz-num">${x.feitos}/${x.meta}</b></button>`).join('')}</div></section>` : ''}
    <button class="btn" data-pt-liga>${ICO.trofeu} Criar liga dos meus alunos</button>`}`;
  animar(box);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    box.querySelectorAll('[data-pct]').forEach((i) => { i.style.width = `${i.dataset.pct}%`; });
    box.querySelectorAll('[data-anel]').forEach((x) => { x.style.strokeDashoffset = String(201 * (1 - x.dataset.anel / 100)); });
  }));
}

// Resumo no Seu dia do personal: quanto da carteira treinou e o que tem pra comemorar
async function cardPersonalDia() {
  const r = await api('/api/xp/personal/painel', { aoVivo: true }).catch(() => null);
  if (!r || !r.carteira.total) return '';
  const pend = r.momentos.filter((m) => !m.reconhecido_em).length;
  return `<button class="dz-card pt-resumo" data-ir="alunos" style="text-align:left"><div class="dz-linha"><span class="pt-icone">${ICO.halter}</span><span class="meio"><b>Seus alunos hoje: ${r.carteira.hoje} de ${r.carteira.total}</b><small>${pend ? `${pend} ${pend === 1 ? 'momento' : 'momentos'} pra comemorar` : 'Nada pendente pra comemorar'}${r.risco.length ? ` · ${r.risco.length} com fogo em risco` : ''}</small></span>${pend ? `<span class="bolinha" style="position:static">${pend}</span>` : ''}</div></button>`;
}

function criarLigaPersonal() {
  let duracao = 'mes';
  const f = folha(`<h2>Liga dos meus alunos</h2><p style="margin:0;color:var(--suave)">Todos os seus alunos entram na hora e recebem o aviso. Vale o XP de treino do período.</p>
    <div class="campo"><label for="pl-n">Nome</label><input id="pl-n" maxlength="40" placeholder="Ex.: Time do ${esc(eu.nome.split(' ')[0])}"></div>
    <div class="dz-chips" style="grid-template-columns:repeat(3,1fr)" role="group" aria-label="Duração">${[['semana', '1 semana'], ['mes', '1 mês'], ['aberta', 'Até eu fechar']].map(([k, t]) => `<button class="dz-chip" data-pdur="${k}" aria-pressed="${k === duracao}">${t}</button>`).join('')}</div>
    <div class="campo"><label for="pl-c">O que vale (opcional)</label><textarea id="pl-c" rows="2" maxlength="140" placeholder="Ex.: o 1º escolhe o treino de sexta"></textarea></div>
    <button class="btn total" data-pl-criar>Criar e avisar os alunos</button>`);
  f.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.pdur) { duracao = b.dataset.pdur; f.querySelectorAll('[data-pdur]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }
    if (b.dataset.plCriar !== undefined) {
      b.disabled = true;
      try {
        const r = await api('/api/xp/personal/liga', { method: 'POST', body: { nome: $('#pl-n', f).value, duracao, combinado: $('#pl-c', f).value } });
        f.remove(); toast(`Liga criada com ${r.membros} ${r.membros === 1 ? 'aluno' : 'alunos'}. Código ${r.codigo}`);
        if (typeof abaLiga !== 'undefined') abaLiga = `a:${r.id}`;
        location.hash = '#ranking';
      } catch (err) { toast(err.message); b.disabled = false; }
    }
  });
}

// Mensagem pra quem está com o fogo em risco: o personal escreve e envia (o app só deixa o texto pronto)
async function toqueRisco(id, seq, nome) {
  await abrirDireta(id);
  for (let i = 0; i < 30; i++) {
    const t = document.querySelector('#fmsg textarea');
    if (t) { if (!t.value) t.value = `${nome.split(' ')[0]}, bora manter os ${seq} dias de fogo hoje? 💪`; t.focus(); return; }
    await new Promise((r) => setTimeout(r, 100));
  }
}

// Aluno: cena quando o personal comemora um momento seu
function cenaToque(t) {
  cena(`<div class="dz-raios"></div><div class="dz-faiscas" data-cores="#22C55E,#F5B83D"></div>
    <div class="pt-toque dz-sobre"><span class="av">${avatar(t.personal_id, t.personal)}</span><span class="emo">${EMO[t.reacao] || '💪'}</span></div>
    <h2 class="dz-sobre">${nomeP(t.personal)} viu!</h2><p class="dz-sobre">Seu personal comemorou: ${esc(t.texto)}. +5 XP</p>
    <div class="dz-acoes dz-sobre dz-tardia"><button class="btn" data-dz-fechar>Valeu!</button></div>`, '', () => api('/api/xp/personal/toques/visto', { method: 'POST', body: { id: t.id } }).catch(() => {}));
}

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-pt-reagir],[data-pt-toque],[data-pt-liga]');
  if (!b) return;
  const d = b.dataset;
  try {
    if (d.ptReagir) {
      const linha = b.closest('.pt-mom');
      linha.querySelectorAll('button[data-pt-reagir]').forEach((x) => { x.disabled = true; });
      const voa = document.createElement('div');
      voa.className = 'dz-voa'; voa.textContent = EMO[d.r];
      const q = b.getBoundingClientRect(); voa.style.left = `${q.left}px`; voa.style.top = `${q.top}px`;
      document.body.append(voa); setTimeout(() => voa.remove(), 1000);
      try { navigator.vibrate?.(20); } catch {}
      await api(`/api/xp/personal/momentos/${d.ptReagir}/reagir`, { method: 'POST', body: { reacao: d.r } });
      linha.classList.add('feito');
      linha.querySelector('.pt-reage').outerHTML = `<span class="pt-feito">${EMO[d.r]} enviado</span>`;
    } else if (d.ptToque) await toqueRisco(d.ptToque, d.seq, d.nome);
    else if (d.ptLiga !== undefined) criarLigaPersonal();
  } catch (err) { toast(err.message); b.disabled = false; b.closest('.pt-mom')?.querySelectorAll('button').forEach((x) => { x.disabled = false; }); }
});
