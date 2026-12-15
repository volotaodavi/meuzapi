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
      ${musc.aluno ? '' : `<div style="display:flex;gap:8px"><button class="btn sec" style="flex:1" data-acao="corpo-stories">${ICO.cam} Card para Stories</button><button class="btn" style="flex:1" data-acao="corpo-post">${ICO.novo} Postar no feed</button></div>`}`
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

// Card do corpo: 'stories' (1080x1920, salva ou compartilha) ou 'post' (1080x1350, abre o novo post com a imagem)
async function cardMusculos(modo) {
  const m = musc.dados;
  if (!m || !m.grupos.some((g) => g.series)) return toast('Registre treinos para gerar o card');
  await document.fonts.ready;
  const st = modo === 'stories', H = st ? 1920 : 1350, c = document.createElement('canvas');
  c.width = 1080; c.height = H;
  const g = c.getContext('2d'), M = 96;
  const fundo = g.createRadialGradient(540, H / 2, 80, 540, H / 2, H * 0.6); fundo.addColorStop(0, '#173A26'); fundo.addColorStop(1, '#0E1512');
  g.fillStyle = fundo; g.fillRect(0, 0, 1080, H);
  const txt = (s, x, y, tam, cor = '#EAF2EC', peso = 700, alinhar = 'left') => { g.font = `${peso} ${tam}px Onest, sans-serif`; g.fillStyle = cor; g.textAlign = alinhar; g.fillText(s, x, y, 1080 - M * 2); };
  txt(document.title, M, st ? 150 : 110, 40, '#F5B83D', 800);
  txt(eu.academia, 1080 - M, st ? 150 : 110, 34, '#9DB0A4', 500, 'right');
  txt(`Meus ${NOME_PERIODO[m.dias]}`, M, st ? 290 : 210, st ? 80 : 64, '#EAF2EC', 800);
  const ativos = m.grupos.filter((x) => x.series);
  const vol = ativos.reduce((s, x) => s + x.volume, 0), series = ativos.reduce((s, x) => s + x.series, 0);
  txt(`${m.sessoes} ${m.sessoes === 1 ? 'treino' : 'treinos'} · ${fmt(series)} séries · ${fmt(vol)} kg`, M, st ? 350 : 262, 36, '#9DB0A4', 500);
  const corpo = await imagemCorpo(cargaSemana(m), { corte: '#123020', legenda: true, niveis: NIVEIS_SEMANA, unidade: 'séries/sem' });
  const [lw, lh, ly] = st ? [840, 952, 400] : [620, 703, 300];
  if (corpo) g.drawImage(corpo, (1080 - lw) / 2, ly, lw, lh);
  // Destaques: os 3 grupos mais treinados, com a variação contra o período anterior
  const temAntes = m.grupos.some((x) => x.antes);
  let y = ly + lh + (st ? 90 : 60);
  g.fillStyle = '#22312A'; g.fillRect(M, y - 50, 1080 - M * 2, 2);
  ativos.slice(0, 3).forEach((x, i) => {
    const xx = M + i * 300, v = x.antes ? pct(x.antes, x.series) : null;
    txt(x.grupo, xx, y, 40, '#EAF2EC', 800);
    txt(`${fmt(porSemana(x.series, m.dias), 1)} séries/sem`, xx, y + 46, 30, '#9DB0A4', 500);
    if (temAntes) txt(v === null ? 'novo' : `${v > 0 ? '+' : ''}${fmt(v, 0)}%`, xx, y + 96, 38, v === null || v >= 0 ? '#4ADE80' : '#FCA5A5', 800);
  });
  if (st) txt(eu.nome, M, H - 80, 34, '#9DB0A4', 600);
  if (modo === 'post') return postar(null, null, c.toDataURL('image/jpeg', 0.86));
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
  const arq = new File([blob], 'meu-corpo-no-treino.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [arq] })) { await navigator.share({ files: [arq] }).catch(() => {}); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = arq.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast('Card salvo. Agora é só postar no Stories.');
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
