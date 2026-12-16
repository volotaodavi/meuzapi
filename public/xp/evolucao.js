// App do aluno (integrado à MeuZapi): evolução no corpo (mapa de músculos do período, comparado com o período anterior),
// card para Stories e para o feed, e a escolha do personal. Usa globais do xp.js, treino.js e clubes.js (só em eventos).
'use strict';
const musc = { dias: 30, grupo: null, aluno: null, dados: null };
// Séries por semana em cada grupo (referência comum de hipertrofia: 10 ou mais por semana)
const NIVEIS_SEMANA = [[10, '#86EFAC', '10+'], [5, '#22C55E', '5-9'], [0.1, '#15803D', '1-4']];
const porSemana = (n, dias) => Math.round((n / (dias / 7)) * 10) / 10;
const GRUPOS_CORPO = () => [...new Set([...MUSCULOS.frente, ...MUSCULOS.costas].map(([g]) => g))];
const cargaSemana = (m) => Object.fromEntries(m.grupos.filter((g) => g.series).map((g) => [g.grupo, porSemana(g.series, m.dias)]));
const NOME_PERIODO = { 7: 'últimos 7 dias', 30: 'últimos 30 dias', 90: 'últimos 90 dias' };

async function blocoMusculos(alunoId) {
  musc.aluno = alunoId || null;
  const m = await api(`/api/xp/musculos?dias=${musc.dias}${alunoId ? `&aluno=${alunoId}` : ''}`).catch(() => null);
  if (!m) return '';
  musc.dados = m;
  return `<div id="musculos" style="display:flex;flex-direction:column;gap:12px">${htmlMusculos(m)}</div>`;
}

function htmlMusculos(m) {
  const ativos = m.grupos.filter((g) => g.series);
  const series = ativos.reduce((s, g) => s + g.series, 0), volume = ativos.reduce((s, g) => s + g.volume, 0);
  const temAntes = m.grupos.some((g) => g.antes);
  const parados = GRUPOS_CORPO().filter((g) => !ativos.some((a) => a.grupo === g));
  const linha = (g) => {
    const comp = !temAntes ? '' : !g.antes ? '<span class="selo" style="margin:4px 0 0">novo</span>' : selo(pct(g.antes, g.series));
    return `<button class="item" data-grupo="${esc(g.grupo)}" aria-pressed="${musc.grupo === g.grupo}"><span class="meio"><b>${esc(g.grupo)}</b>
      <small>${fmt(porSemana(g.series, m.dias), 1)} séries por semana · ${fmt(g.volume)} kg levantados</small></span><span class="dir">${comp}</span></button>`;
  };
  return `<h3 style="margin:4px 0 0">Seu corpo nos ${NOME_PERIODO[m.dias]}</h3>
    <div class="pilulas" role="group" aria-label="Período">${[7, 30, 90].map((d) => `<button data-mdias="${d}" aria-pressed="${m.dias === d}">${d} dias</button>`).join('')}</div>
    ${ativos.length ? `<div class="post corpo-evolucao" style="padding:12px;display:flex;flex-direction:column;align-items:center;gap:8px">
        ${corpoSVG(cargaSemana(m), { largura: 300, niveis: NIVEIS_SEMANA, unidade: 'séries/sem' })}
        <div class="numeros-corpo"><div><b>${m.sessoes}</b><small>treinos</small></div><div><b>${fmt(series)}</b><small>séries</small></div><div><b>${fmt(volume)}</b><small>kg no total</small></div></div></div>
      ${parados.length ? `<p class="aviso-corpo">Sem treino no período: ${parados.map(esc).join(', ')}.</p>` : ''}
      <p style="margin:0;color:var(--suave);font-size:13px">${temAntes ? `Porcentagem comparada com os ${m.dias} dias anteriores. ` : ''}Toque num músculo para ver os exercícios dele e o gráfico de cada um.</p>
      <div class="lista">${ativos.map(linha).join('')}</div>
      ${musc.aluno ? '' : `<button class="btn total" data-acao="corpo-comp">${ICO.cam} Compartilhar meu corpo</button>`}`
    : `<div class="vazio">Nenhum treino registrado nos ${NOME_PERIODO[m.dias]}.<br>Registre seus treinos no + (exercício, kg e repetições) e o corpo vai ganhando cor aqui.</div>`}`;
}

async function atualizarMusculos() {
  const box = $('#musculos');
  if (!box) return;
  if (!musc.dados || musc.dados.dias !== musc.dias) musc.dados = await api(`/api/xp/musculos?dias=${musc.dias}${musc.aluno ? `&aluno=${musc.aluno}` : ''}`);
  box.innerHTML = htmlMusculos(musc.dados);
  // Filtra a lista de exercícios (logo abaixo) pelo músculo escolhido
  document.querySelectorAll('[data-ex-prog]').forEach((b) => { b.hidden = !!musc.grupo && b.dataset.g !== musc.grupo; });
  const tit = $('#tit-evolucao');
  if (tit) tit.textContent = musc.grupo ? `Exercícios de ${musc.grupo}` : 'Evolução por exercício';
  if (musc.grupo) tit?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Compartilhar o corpo do período (folha com fundos e modelos, em compartilhar.js)
function compartilharCorpo() {
  const m = musc.dados;
  if (!m || !m.grupos.some((g) => g.series)) return toast('Registre treinos para gerar o card');
  return abrirCompartilhar({ titulo: `Meus ${NOME_PERIODO[m.dias]}`, sub: eu.academia, carga: cargaSemana(m), niveis: NIVEIS_SEMANA, unidade: 'séries/sem', stats: statsPeriodo(m) });
}

// ---------- Meu personal ----------
async function escolherPersonal() {
  const ps = await api('/api/xp/personais');
  const f = folha(`<h2>Meu personal</h2>
    <p style="margin:0;color:var(--suave);font-size:14px">Seu personal é avisado na hora e passa a ver você em destaque na lista dele, com sua evolução e alimentação.</p>
    ${ps.length ? `<div class="lista">${ps.map((p) => `<button class="item" data-x="${p.id}">${avatar(p.id, p.nome)}<span class="meio"><b>${esc(p.nome)}</b>
      <small>${p.bio ? esc(p.bio) : `${p.alunos} ${p.alunos === 1 ? 'aluno' : 'alunos'} no app`}</small></span><span class="dir">${eu.personal?.id === p.id ? ICO.check : ''}</span></button>`).join('')}</div>`
    : '<div class="vazio">Sua academia ainda não marcou nenhum personal no app. Peça na recepção.</div>'}
    ${eu.personal ? '<button class="btn sec total" data-x="0">Ficar sem personal</button>' : ''}`);
  f.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-x]');
    if (!b) return;
    f.remove();
    await definirPersonal(Number(b.dataset.x)).catch((err) => toast(err.message));
  });
}
async function definirPersonal(id) {
  await api('/api/xp/meu-personal', { method: 'PUT', body: { personal_id: id || null } });
  await carregarEu();
  toast(id ? 'Pronto. Seu personal foi avisado.' : 'Você está sem personal agora.');
  if (location.hash.startsWith('#perfil')) await rotear();
}
