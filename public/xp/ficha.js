// Gymates: ficha de treino (Treino A, B, C). O personal escolhido monta; o aluno também pode montar a dele.
// "Treino de hoje" no feed abre o registro já preenchido com a carga sugerida. Usa api, esc, folha, toast, $, eu, ICO do xp.js e abrirRegistro/escolherExercicio/fmt do treino.js.
'use strict';

const alvoTxt = (x) => `${x.series}×${esc(x.reps)}${Number(x.kg) ? ` · ${fmt(x.kg, 1)} kg` : ''}`;

// Monta o rascunho do registro a partir da ficha: séries com a carga sugerida, reps em branco (a meta aparece no campo).
function treinoDaFicha(f) {
  return { nome: f.nome, ficha_id: f.id, inicio: Date.now(), blocos: f.itens.map((x) => ({
    id: x.exercicio_id, nome: x.nome || 'Exercício', grupo: x.grupo || '', alvo: x.reps,
    anterior: x.ultima.map((s) => `${fmt(s.kg, 1)}×${s.reps}`).join(', '),
    meta: `Meta ${x.series}×${x.reps}${x.sugestao.subiu ? ` · sobe pra ${fmt(x.sugestao.kg, 1)} kg ↑` : ''}${x.obs ? ` · ${x.obs}` : ''}`,
    series: Array.from({ length: x.series }, () => ({ kg: x.sugestao.kg || '', reps: '', descanso_seg: x.descanso_seg ?? '' })),
  })) };
}

// Card "Treino de hoje" no topo do feed (só aluno).
async function pintarFichaHoje() {
  if (!$('#ficha-hoje')) return;
  const r = await api('/api/xp/fichas').catch(() => null);
  const box = $('#ficha-hoje');
  if (!r || !box) return;
  const f = r.fichas.find((x) => x.id === r.proxima);
  box.innerHTML = f
    ? `<div class="faixa"><span class="avatar" style="background:var(--verde-escuro);color:var(--verde2)">${ICO.halter}</span><div class="meio"><b>Hoje: ${esc(f.nome)}</b><small>${f.itens.length} ${f.itens.length === 1 ? 'exercício' : 'exercícios'}${f.itens.some((x) => x.sugestao.subiu) ? ' · hora de subir carga ↑' : ''}</small></div><button class="btn sec peq" data-fichas="${eu.id}">Ficha</button><button class="btn peq" data-comecar="${f.id}">Começar</button></div>`
    : `<div class="faixa"><span class="avatar" style="background:var(--ouro-fundo)">${ICO.halter}</span><div class="meio"><b>Sem ficha de treino</b><small>${eu.personal ? `Peça pro ${esc(eu.personal.nome.split(' ')[0])} montar, ou monte a sua` : 'Monte seu Treino A, B, C em 1 minuto'}</small></div><button class="btn peq" data-nova-ficha="${eu.id}">Montar</button></div>`;
}

// Lista de fichas de um aluno (o próprio ou o aluno do personal).
let fichasAbertas = null;
async function telaFichas(alunoId) {
  const r = await api(`/api/xp/fichas?aluno=${alunoId}`, { aoVivo: true });
  fichasAbertas = r;
  document.querySelector('.fundo-folha')?.remove();
  const meu = Number(alunoId) === eu.id;
  folha(`<h2>${meu ? 'Minha ficha' : 'Ficha do aluno'}</h2>
    ${r.fichas.map((x) => `<section class="post" style="padding:14px;display:flex;flex-direction:column;gap:8px">
      <div style="display:flex;align-items:center;gap:8px"><b style="flex:1">${esc(x.nome)}${x.id === r.proxima ? ' <span class="selo" style="margin:0">hoje</span>' : ''}</b>
        ${r.pode_editar ? `<button class="btn sec peq" data-editar-ficha="${x.id}">Editar</button>` : ''}${meu ? `<button class="btn peq" data-comecar="${x.id}">Começar</button>` : ''}</div>
      ${x.itens.map((i) => `<div style="display:flex;justify-content:space-between;gap:8px;font-size:14px"><span>${esc(i.nome)}</span><span style="color:var(--suave);white-space:nowrap">${alvoTxt(i)}${i.sugestao.subiu ? ' <b style="color:var(--verde2)">↑</b>' : ''}</span></div>`).join('')}
      ${x.autor ? `<small style="color:var(--suave)">Montada por ${esc(x.autor)}</small>` : ''}</section>`).join('') || '<div class="vazio">Nenhuma ficha ainda.</div>'}
    ${r.pode_editar && r.fichas.length < 7 ? `<button class="btn total" data-nova-ficha="${alunoId}">${ICO.novo} Nova ficha</button>` : ''}`);
}

// Editor: nome + exercícios com séries, reps (10 ou 8-12), carga, descanso e observação.
function editarFicha(alunoId, ficha) {
  document.querySelector('.fundo-folha')?.remove();
  const d = { nome: ficha?.nome || '', itens: (ficha?.itens || []).map((x) => ({ ...x })) };
  const el = document.createElement('div');
  el.className = 'chat';
  el.innerHTML = `<header class="topo"><button class="icone-btn" data-y="fechar" aria-label="Fechar">${ICO.voltar}</button><h1 style="font-size:17px;flex:1">${ficha ? 'Editar ficha' : 'Nova ficha'}</h1>${ficha ? '<button class="icone-btn" data-y="apagar" aria-label="Apagar ficha">✕</button>' : ''}</header>
    <div class="msgs" style="gap:14px;padding:16px"><div class="campo"><label for="fnome">Nome</label><input id="fnome" maxlength="40" placeholder="Treino A · Peito e tríceps" value="${esc(d.nome)}"></div>
      <div id="itens" style="display:flex;flex-direction:column;gap:14px"></div>
      <button class="btn sec" data-y="add">${ICO.novo} Adicionar exercício</button></div>
    <div class="compor"><button class="btn total" data-y="salvar">Salvar ficha</button></div>`;
  document.body.append(el);
  const inp = (i, k, v, rot, modo, ph) => `<label style="display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--suave)">${rot}<input class="entrada" style="border-radius:10px;min-height:42px;padding:8px;width:100%" inputmode="${modo}" data-i="${i}" data-k="${k}" value="${esc(v ?? '')}" placeholder="${ph}"></label>`;
  const desenhar = () => {
    $('#itens', el).innerHTML = d.itens.map((x, i) => `<section class="post" style="padding:14px;display:flex;flex-direction:column;gap:10px">
      <div style="display:flex;align-items:center;gap:8px"><b style="flex:1">${esc(x.nome || 'Exercício')}</b><button class="icone-btn" data-y="tira" data-i="${i}" aria-label="Remover exercício">✕</button></div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">${inp(i, 'series', x.series, 'séries', 'numeric', '3')}${inp(i, 'reps', x.reps, 'reps', 'text', '8-12')}${inp(i, 'kg', x.kg, 'kg', 'decimal', '0')}${inp(i, 'descanso_seg', x.descanso_seg, 'descanso s', 'numeric', '60')}</div>
      <input class="entrada" style="border-radius:10px;min-height:42px;padding:8px" data-i="${i}" data-k="obs" maxlength="120" value="${esc(x.obs || '')}" placeholder="Observação (opcional): cadência, pegada...">
    </section>`).join('') || '<div class="vazio">Adicione os exercícios desta ficha.</div>';
  };
  desenhar();
  el.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'fnome') d.nome = t.value;
    else if (t.dataset.k) d.itens[t.dataset.i][t.dataset.k] = t.dataset.k === 'kg' ? t.value.replace(',', '.') : t.value;
  });
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-y]');
    if (!b) return;
    const y = b.dataset.y;
    if (y === 'fechar') { if (!d.itens.length || confirm('Sair sem salvar?')) el.remove(); }
    else if (y === 'tira') { d.itens.splice(Number(b.dataset.i), 1); desenhar(); }
    else if (y === 'add') escolherExercicio((ex) => { d.itens.push({ exercicio_id: ex.id, nome: ex.nome, series: 3, reps: '8-12', kg: '', descanso_seg: 60, obs: '' }); desenhar(); });
    else if (y === 'apagar') {
      if (!confirm('Apagar esta ficha?')) return;
      try { await api(`/api/xp/fichas/${ficha.id}`, { method: 'DELETE' }); el.remove(); toast('Ficha apagada'); await telaFichas(alunoId); pintarFichaHoje(); } catch (err) { toast(err.message); }
    } else if (y === 'salvar') {
      b.disabled = true;
      const corpo = { aluno_id: alunoId, nome: d.nome.trim(), itens: d.itens.map(({ exercicio_id, series, reps, kg, descanso_seg, obs }) => ({ exercicio_id, series, reps, kg: kg || 0, descanso_seg, obs })) };
      try {
        await api(ficha ? `/api/xp/fichas/${ficha.id}` : '/api/xp/fichas', { method: ficha ? 'PUT' : 'POST', body: corpo });
        el.remove();
        toast('Ficha salva');
        await telaFichas(alunoId);
        pintarFichaHoje();
      } catch (err) { toast(err.message); b.disabled = false; }
    }
  });
}

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-fichas],[data-comecar],[data-nova-ficha],[data-editar-ficha]');
  if (!b) return;
  const d = b.dataset;
  try {
    if (d.fichas) await telaFichas(d.fichas);
    else if (d.novaFicha) editarFicha(Number(d.novaFicha), null);
    else if (d.editarFicha) {
      const f = fichasAbertas?.fichas.find((x) => String(x.id) === d.editarFicha);
      if (f) editarFicha(fichasAbertas.aluno_id, f);
    } else if (d.comecar) {
      const r = await api('/api/xp/fichas', { aoVivo: true });
      const f = r.fichas.find((x) => String(x.id) === d.comecar);
      if (!f) return;
      document.querySelector('.fundo-folha')?.remove();
      abrirRegistro(treinoDaFicha(f));
    }
  } catch (err) { toast(err.message); }
});
