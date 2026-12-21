// Gymates: aba Comunidade. Liga da semana (sobe e desce de divisão), agenda de aulas coletivas, clubes e ranking geral.
// Usa api, esc, folha, toast, $, eu, ICO, avatar, papelSelo, festa, carregarEu, buscarPessoas, telaClubes do resto do app.
'use strict';

const COR_LIGA = ['#9AA0A6', '#CD7F32', '#C9D1DA', '#F5B83D', '#5BD1F5'];
const tempoFalta = (seg) => { const d = Math.floor(seg / 86400), h = Math.floor((seg % 86400) / 3600); return d ? `${d}d ${h}h` : `${h}h ${Math.floor((seg % 3600) / 60)}min`; };

async function telaRanking() {
  const sec = secaoRank === 'ranking' ? 'liga' : secaoRank;
  view.innerHTML = `<label class="busca">${ICO.lupa}<input id="buscar" type="search" placeholder="Buscar pessoas da academia" aria-label="Buscar pessoas" autocomplete="off"></label>
    <div id="comunidade" style="display:flex;flex-direction:column;gap:16px">
      <div class="abas tres" role="group" aria-label="Seção"><button data-secao="liga" aria-pressed="${sec === 'liga' || sec === 'geral'}">${ICO.trofeu} Liga</button><button data-secao="aulas" aria-pressed="${sec === 'aulas'}">${ICO.cal} Aulas</button><button data-secao="clubes" aria-pressed="${sec === 'clubes'}">${ICO.clube} Clubes</button></div>
      ${sec === 'clubes' ? '<div id="clubes" style="display:flex;flex-direction:column;gap:12px"></div>' : '<div id="sec" style="display:flex;flex-direction:column;gap:12px"><div class="vazio">Carregando...</div></div>'}
    </div><div class="lista" id="achados" hidden></div>`;
  $('#buscar').addEventListener('input', buscarPessoas);
  if (sec === 'clubes') return telaClubes();
  if (sec === 'aulas') return telaAulas();
  if (sec === 'geral') return rankingGeral();
  return telaLiga();
}

// ---------- Liga da semana ----------
async function telaLiga() {
  const r = await api('/api/xp/liga', { aoVivo: true });
  const box = $('#sec');
  if (!box) return;
  const cor = COR_LIGA[r.divisao], prox = r.ligas[r.divisao + 1];
  const linha = (x, i) => `${i === r.sobe && r.sobe ? `<div class="zona-sobe">▲ zona de subida pra Liga ${esc(prox)}</div>` : ''}<button class="item ${x.id === eu.id ? 'eu' : ''} ${i < r.sobe && x.xp > 0 ? 'sobe' : ''}" data-perfil="${x.id}"><span class="pos">${i + 1}</span>${avatar(x.id, x.nome)}<span class="meio"><b>${x.id === eu.id ? 'Você' : esc(x.nome)}${papelSelo('aluno', x.verificado)}</b>${!x.xp && r.divisao ? '<small>sem treino na semana · desce se continuar</small>' : ''}</span><span class="dir pontos">${x.xp} XP</span></button>`;
  box.innerHTML = `<div class="liga-topo" style="--cor:${cor}">
      <div class="escudo-liga">${ICO.trofeu}</div>
      <div class="meio"><b>Liga ${esc(r.nome)}</b><small>Acaba em ${tempoFalta(r.fim_seg)}</small></div>
    </div>
    <div class="degraus">${r.ligas.map((l, i) => `<span style="--cor:${COR_LIGA[i]}" class="${i === r.divisao ? 'atual' : i < r.divisao ? 'passou' : ''}">${esc(l)}</span>`).join('')}</div>
    <p class="dica-liga">${prox ? `Top ${r.sobe} da semana sobe pra <b>Liga ${esc(prox)}</b> e ganha +${r.premio} XP.` : 'Você está na liga mais alta. Segure o lugar!'} Semana sem treino desce uma liga.</p>
    <div class="lista">${r.lista.map(linha).join('') || '<div class="vazio">Marque um treino pra entrar na liga.</div>'}</div>
    <button class="btn sec" data-secao="geral">${ICO.trofeu} Ranking da academia toda</button>`;
}

// Ranking geral (todas as divisões), por semana ou mês
async function rankingGeral() {
  const box = $('#sec');
  box.innerHTML = `<div class="pilulas" role="group" aria-label="Período"><button data-secao="liga">← Liga</button><button data-periodo="semana" aria-pressed="${periodo === 'semana'}">Esta semana</button><button data-periodo="mes" aria-pressed="${periodo === 'mes'}">Este mês</button></div><div class="lista" id="rk"><div class="vazio">Carregando...</div></div>`;
  const r = await api(`/api/xp/ranking?periodo=${periodo}`);
  const nome = (x) => (x.id === eu.id ? 'Você' : esc(x.nome.split(' ')[0]));
  const degrau = (x, n) => (x ? `<button class="p${n}" data-perfil="${x.id}">${avatar(x.id, x.nome)}<span class="nome-p">${nome(x)}</span><span class="degrau"><b>${n}</b><span class="pontos" style="font-size:13px">${x.xp} XP</span></span></button>` : '<span></span>');
  const podio = r.length ? `<div class="podio">${degrau(r[1], 2)}${degrau(r[0], 1)}${degrau(r[2], 3)}</div>` : '';
  $('#rk').innerHTML = r.length ? podio + r.slice(3).map((x, j) => `<button class="item ${x.id === eu.id ? 'eu' : ''}" data-perfil="${x.id}"><span class="pos">${j + 4}</span>${avatar(x.id, x.nome)}<span class="meio"><b>${x.id === eu.id ? 'Você' : esc(x.nome)}${papelSelo(x.papel)}</b><small>${x.treinos} ${x.treinos === 1 ? 'treino' : 'treinos'}</small></span><span class="dir pontos">${x.xp} XP</span></button>`).join('')
    : '<div class="vazio"><b>Ninguém marcou treino nesse período</b>Marque o seu e saia na frente.</div>';
}

// ---------- Aulas coletivas ----------
let aulasDados = null;
async function telaAulas() {
  const r = (aulasDados = await api('/api/xp/aulas', { aoVivo: true }));
  const box = $('#sec');
  if (!box) return;
  const hoje = new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10); // dia em Brasília
  const rotulo = (d) => { const k = Math.round((Date.parse(d) - Date.parse(hoje)) / 864e5); return k === 0 ? 'Hoje' : k === 1 ? 'Amanhã' : new Date(`${d}T12:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'numeric' }); };
  const dias = [...new Set(r.aulas.map((a) => a.data))];
  const cartao = (a) => {
    const btn = a.passou ? (a.fui ? '<span class="xp-chip">✅ Fui</span>' : `<button class="btn peq" data-aula-fui="${a.id}">Fui +${r.xp} XP</button>`)
      : `<button class="btn ${a.eu_vou ? 'sec' : ''} peq" data-aula-vou="${a.id}" data-data="${a.data}">${a.eu_vou ? 'Vou ✓' : 'Vou'}</button>`;
    return `<div class="aula"><div class="hora">${esc(a.hora)}</div><div class="meio"><b>${esc(a.titulo)}</b><small>${a.professor ? `com ${esc(a.professor.split(' ')[0])} · ` : ''}${a.vao ? `${a.vao} ${a.vao === 1 ? 'vai' : 'vão'}` : 'seja o primeiro'}</small>
      ${a.nomes.length ? `<span class="quem">${a.nomes.map((n) => avatar(n.id, n.nome)).join('')}</span>` : ''}</div>${btn}${a.minha ? `<button class="icone-btn" data-apagar-aula="${a.id}" aria-label="Tirar aula da agenda">✕</button>` : ''}</div>`;
  };
  box.innerHTML = (r.pode_criar ? `<button class="btn sec" data-nova-aula>${ICO.novo} Nova aula na agenda</button>` : '')
    + (dias.length ? dias.map((d) => `<h3 class="grupo-notif" style="text-transform:capitalize">${rotulo(d)}</h3><div class="lista">${r.aulas.filter((a) => a.data === d).map(cartao).join('')}</div>`).join('')
      : `<div class="vazio"><b>Nenhuma aula na agenda</b>${r.pode_criar ? 'Crie a primeira: funcional, jiu, spinning...' : 'Quando a academia colocar as aulas, elas aparecem aqui.'}</div>`);
}

function novaAula() {
  const f = folha(`<h2>Nova aula</h2>
    <div class="campo"><label for="au-t">Nome</label><input id="au-t" maxlength="40" placeholder="Ex.: Funcional, Jiu-jitsu, Spinning"></div>
    <div class="campo"><label for="au-d">Dia da semana</label><select id="au-d">${aulasDados.dias.map((d, i) => `<option value="${i}" ${i === new Date().getDay() ? 'selected' : ''}>${d}</option>`).join('')}</select></div>
    <div class="campo"><label for="au-h">Horário</label><input id="au-h" type="time" value="19:00"></div>
    <button class="btn total" data-salvar-aula>Colocar na agenda</button>`);
  f.querySelector('[data-salvar-aula]').onclick = async (e) => {
    e.target.disabled = true;
    try {
      await api('/api/xp/aulas', { method: 'POST', body: { titulo: $('#au-t', f).value, dia_semana: Number($('#au-d', f).value), hora: $('#au-h', f).value } });
      f.remove(); toast('Aula na agenda'); await telaAulas();
    } catch (err) { toast(err.message); e.target.disabled = false; }
  };
}

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-aula-vou],[data-aula-fui],[data-nova-aula],[data-apagar-aula]');
  if (!b) return;
  const d = b.dataset;
  b.disabled = true;
  try {
    if (d.novaAula !== undefined) novaAula();
    else if (d.aulaVou) { const r = await api(`/api/xp/aulas/${d.aulaVou}/vou`, { method: 'POST', body: { data: d.data } }); if (r.vou) toast('Fechou! A galera vê que você vai 💪'); await telaAulas(); }
    else if (d.aulaFui) {
      const antes = eu.nivel;
      let ganho = 0;
      if (!eu.treinou_hoje) ganho += (await api('/api/xp/treinei', { method: 'POST' })).ganho;
      ganho += (await api(`/api/xp/aulas/${d.aulaFui}/fui`, { method: 'POST' })).xp;
      await carregarEu(); festa(ganho, eu.nivel > antes ? `Subiu para o nível ${eu.nivel}!` : 'Aula feita!'); await telaAulas();
    } else if (d.apagarAula && confirm('Tirar essa aula da agenda?')) { await api(`/api/xp/aulas/${d.apagarAula}`, { method: 'DELETE' }); await telaAulas(); }
  } catch (err) { toast(err.message); }
  b.disabled = false;
});
