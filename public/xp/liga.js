// Gymates: aba Comunidade. Ligas (oficial por temporada, da academia, de amigos), agenda de aulas coletivas, clubes e ranking geral.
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

// ---------- Ligas: oficial Gymates, da academia e de amigos ----------
let abaLiga = 'gymates', ligasDados = null, tPrazo = null;
const PRESENTE = '<svg class="dz-presente" viewBox="0 0 46 46"><rect x="7" y="20" width="32" height="22" rx="3" fill="#3b2f12" stroke="currentColor" stroke-width="2.5"/><path d="M23 20v22" stroke="currentColor" stroke-width="2.5"/><g class="tampa"><rect x="5" y="13" width="36" height="8" rx="2" fill="#2A2310" stroke="currentColor" stroke-width="2.5"/><path d="M23 13c-3-6-10-7-10-2s7 2 10 2c3 0 10 3 10-2s-7-4-10 2Z" fill="none" stroke="currentColor" stroke-width="2.5"/></g></svg>';
const dataBR = (d) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : '');
const fimDoDia = (d) => Date.parse(`${d}T23:59:59-03:00`);

async function telaLiga() {
  const lg = (ligasDados = await api('/api/xp/ligas', { aoVivo: true }).catch(() => null));
  const box = $('#sec');
  if (!box) return;
  const temAcad = lg && (lg.academia || lg.campeao_academia);
  if (abaLiga === 'academia' && !temAcad) abaLiga = 'gymates';
  if (abaLiga.startsWith('a:') && !lg?.amigos.some((l) => `a:${l.id}` === abaLiga)) abaLiga = 'gymates';
  const aba = (k, t) => `<button data-aba-liga="${k}" aria-pressed="${abaLiga === k}">${t}</button>`;
  box.innerHTML = `<div class="dz-abas" role="group" aria-label="Ligas">${aba('gymates', `${ICO.trofeu} Gymates`)}${temAcad ? aba('academia', `🎁 ${esc(eu.academia)}`) : ''}${(lg?.amigos || []).map((l) => aba(`a:${l.id}`, `${l.encerrada_em ? '🏁' : '👥'} ${esc(l.nome)}`)).join('')}${aba('nova', '+ Criar ou entrar')}</div><div id="liga-corpo" style="display:flex;flex-direction:column;gap:12px"><div class="vazio">Carregando...</div></div>`;
  clearInterval(tPrazo);
  if (abaLiga === 'academia') return ligaAcademia(lg);
  if (abaLiga.startsWith('a:')) return ligaAmigos(Number(abaLiga.slice(2)));
  if (abaLiga === 'nova') return ligaNova();
  return ligaOficial();
}

async function ligaOficial() {
  const r = await api('/api/xp/liga', { aoVivo: true });
  const box = $('#liga-corpo');
  if (!box) return;
  const cor = COR_LIGA[r.divisao], prox = r.ligas[r.divisao + 1];
  const linha = (x, i) => `${i === r.sobe && r.sobe ? `<div class="zona-sobe">▲ zona de subida pra Liga ${esc(prox)}</div>` : ''}<button class="item ${x.id === eu.id ? 'eu' : ''} ${i < r.sobe && x.xp > 0 ? 'sobe' : ''}" data-perfil="${x.id}"><span class="pos">${i + 1}</span>${avatar(x.id, x.nome)}<span class="meio"><b>${x.id === eu.id ? 'Você' : esc(x.nome)}${papelSelo('aluno', x.verificado)}</b>${!x.xp && r.divisao ? '<small>sem treino na temporada · desce se continuar</small>' : ''}</span><span class="dir pontos">${x.xp} XP</span></button>`;
  box.innerHTML = `<div class="liga-topo" style="--cor:${cor}">
      <div class="escudo-liga">${ICO.trofeu}</div>
      <div class="meio"><b>Liga ${esc(r.nome)}</b><small>Temporada ${r.temporada?.numero ?? r.temporada ?? ''}${r.fim_seg ? ` · acaba em ${tempoFalta(r.fim_seg)}` : ''}</small></div>
    </div>
    <div class="degraus">${r.ligas.map((l, i) => `<span style="--cor:${COR_LIGA[i]}" class="${i === r.divisao ? 'atual' : i < r.divisao ? 'passou' : ''}">${esc(l)}</span>`).join('')}</div>
    <p class="dica-liga">${prox ? `No fim da temporada, o top ${r.sobe} sobe pra <b>Liga ${esc(prox)}</b> e ganha +${r.premio} XP.` : 'Você está na liga mais alta. Segure o lugar!'} Temporada sem treino desce uma liga.</p>
    <div class="lista">${r.lista.map(linha).join('') || '<div class="vazio">Marque um treino pra entrar na liga.</div>'}</div>
    <button class="btn sec" data-secao="geral">${ICO.trofeu} Ranking da academia toda</button>`;
}

const rankHtml = (lista) => `<div class="dz-rank">${lista.map((x, i) => `<button class="dz-rk ${i < 3 && x.xp > 0 ? 'top' : ''} ${x.id === eu.id ? 'eu' : ''}" style="--i:${Math.min(i, 12)}" data-perfil="${x.id}"><span class="p">${i + 1}</span>${avatar(x.id, x.nome)}<b>${x.id === eu.id ? 'Você' : esc(x.nome)}</b><span class="x">${x.xp} XP</span></button>`).join('') || '<div class="vazio">Ninguém pontuou ainda. Treine hoje e saia na frente.</div>'}</div>`;
const podioHtml = (vs) => `<div class="lista">${vs.map((v) => `<button class="item" data-perfil="${v.aluno_id}"><span class="pos">${['🥇', '🥈', '🥉'][v.posicao - 1]}</span>${avatar(v.aluno_id, v.nome)}<span class="meio"><b>${v.aluno_id === eu.id ? 'Você' : esc(v.nome)}</b>${v.premio ? `<small>🎁 ${esc(v.premio)}</small>` : ''}</span><span class="dir pontos">${v.xp} XP</span></button>`).join('') || '<div class="vazio">Ninguém pontuou nessa.</div>'}</div>`;
function prazoLiga(l) {
  if (!l.fim) return `<div class="dz-prazo"><span>Desde ${dataBR(l.inicio)}</span><span>Sem data: quem criou encerra</span></div>`;
  const html = `<div class="dz-prazo"><span>${dataBR(l.inicio)} a ${dataBR(l.fim)}</span><span>Termina em <b id="dz-prazo">...</b></span></div>`;
  const fim = fimDoDia(l.fim);
  const tick = () => { const el = $('#dz-prazo'); if (!el) { clearInterval(tPrazo); return; } el.textContent = tempoFalta(Math.max(0, Math.round((fim - Date.now()) / 1000))); };
  clearInterval(tPrazo); tPrazo = setInterval(tick, 30000); setTimeout(tick, 0);
  return html;
}

async function ligaAcademia(lg) {
  const box = $('#liga-corpo'), l = lg.academia, c = lg.campeao_academia;
  const campeao = c && c.vencedores.length ? `<h3 class="grupo-notif">🏆 Campeões: ${esc(c.liga)}</h3>${podioHtml(c.vencedores)}` : '';
  if (!l) { box.innerHTML = `<div class="vazio"><b>Nenhuma competição aberta agora</b>Quando a academia abrir a próxima, ela aparece aqui.</div>${campeao}`; return; }
  const d = await api(`/api/xp/ligas/${l.id}`, { aoVivo: true });
  const [p1, p2, p3] = l.premios || [];
  box.innerHTML = `<div class="dz-card"><b style="font-size:17px">${esc(l.nome)}</b><small>Todos os alunos da ${esc(eu.academia)} participam. Vale o XP do período.</small></div>
    ${l.tem_premio ? `<div class="dz-premio">${PRESENTE}<div><small>Prêmio do 1º lugar</small><b>${esc(p1 || '')}</b>${p2 || p3 ? `<small style="color:var(--suave);margin-top:4px">${p2 ? `2º: ${esc(p2)}` : ''}${p2 && p3 ? ' · ' : ''}${p3 ? `3º: ${esc(p3)}` : ''}</small>` : ''}</div></div>`
      : '<div class="dz-premio sem"><div><small style="color:var(--suave)">Sem prêmio da academia</small><b>Essa vale o pódio e o orgulho</b></div></div>'}
    ${prazoLiga(l)}
    ${d.minha_pos ? `<p class="dica-liga">Você está em <b>${d.minha_pos}º</b> com ${d.meu_xp} XP.</p>` : ''}
    ${rankHtml(d.lista)}${campeao}`;
}

async function ligaAmigos(id) {
  const box = $('#liga-corpo');
  const l = await api(`/api/xp/ligas/${id}`, { aoVivo: true });
  const cod = l.codigo ? `<div class="dz-cod" aria-label="Código ${esc(l.codigo)}">${[...l.codigo].map((c, i) => `<span style="--i:${i}">${esc(c)}</span>`).join('')}</div>` : '';
  box.innerHTML = `<div class="dz-card"><b style="font-size:17px">${esc(l.nome)}</b><small>${l.participantes} ${l.participantes === 1 ? 'pessoa' : 'pessoas'} · vale o XP do período</small></div>
    ${l.combinado ? `<div class="dz-combinado"><small>O que vale (combinado entre vocês)</small>${esc(l.combinado)}</div>` : ''}
    ${l.encerrada_em ? `<h3 class="grupo-notif">🏁 Encerrada</h3>${podioHtml(l.vencedores)}`
      : `${prazoLiga(l)}${cod}<button class="btn sec" data-liga-compartilhar="${esc(l.codigo)}" data-nome="${esc(l.nome)}">Chamar a galera</button>${rankHtml(l.lista)}
        ${l.sou_criador ? `<button class="btn sec" data-liga-encerrar="${l.id}">Encerrar a liga</button>` : `<button class="btn sec" data-liga-sair="${l.id}">Sair da liga</button>`}`}`;
}

function ligaNova() {
  $('#liga-corpo').innerHTML = `<div class="dz-card"><b>Liga com os amigos</b><small>Crie uma liga, mande o código e vejam quem treina mais. O combinado fica entre vocês: o app não mexe com dinheiro.</small></div>
    <button class="btn" data-liga-criar>${ICO.novo} Criar liga</button><button class="btn sec" data-liga-entrar>Entrar com código</button>`;
}

function compartilharLiga(codigo, nome) {
  const texto = `Entra na minha liga "${nome}" no ${document.title}: código ${codigo}`;
  if (navigator.share) navigator.share({ text: texto, url: `${location.origin}/xp` }).catch(() => {});
  else navigator.clipboard?.writeText(`${texto} ${location.origin}/xp`).then(() => toast('Convite copiado')).catch(() => toast(texto));
}

function criarLiga() {
  let duracao = 'semana';
  const f = folha(`<h2>Criar liga</h2>
    <div class="campo"><label for="lg-n">Nome</label><input id="lg-n" maxlength="40" placeholder="Ex.: Turma das 7h"></div>
    <b style="font-size:14px">Duração</b><div class="dz-chips" style="grid-template-columns:repeat(3,1fr)" role="group" aria-label="Duração">${[['semana', '1 semana'], ['mes', '1 mês'], ['aberta', 'Até eu fechar']].map(([k, t]) => `<button class="dz-chip" data-dur="${k}" aria-pressed="${k === duracao}">${t}</button>`).join('')}</div>
    <div class="campo"><label for="lg-c">O que vale (opcional)</label><textarea id="lg-c" rows="2" maxlength="140" placeholder="Ex.: quem perder paga o açaí"></textarea><small style="color:var(--suave)">É só um combinado entre vocês. Sem dinheiro no app.</small></div>
    <div id="lg-ok"></div><button class="btn total" data-lg-criar>Criar liga</button>`);
  f.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.dur) { duracao = b.dataset.dur; f.querySelectorAll('[data-dur]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }
    if (b.dataset.lgCriar !== undefined) {
      b.disabled = true;
      try {
        const nome = $('#lg-n', f).value.trim();
        const r = await api('/api/xp/ligas', { method: 'POST', body: { nome, duracao, combinado: $('#lg-c', f).value } });
        $('#lg-ok', f).innerHTML = `<p style="margin:0;text-align:center;color:var(--suave)">Liga criada! Manda esse código pra galera:</p><div class="dz-cod">${[...r.codigo].map((c, i) => `<span style="--i:${i}">${esc(c)}</span>`).join('')}</div>`;
        b.outerHTML = `<button class="btn total" data-liga-compartilhar="${esc(r.codigo)}" data-nome="${esc(nome)}">Chamar a galera</button>`;
        abaLiga = `a:${r.id}`;
        try { navigator.vibrate?.(30); } catch {}
        telaLiga();
      } catch (err) { toast(err.message); b.disabled = false; }
    }
  });
}

function entrarLiga() {
  const f = folha(`<h2>Entrar com código</h2><div class="campo"><label for="lg-cod">Código de 6 letras</label><input id="lg-cod" maxlength="8" autocapitalize="characters" autocomplete="off" style="text-transform:uppercase;font-family:'Oxanium';font-size:22px;letter-spacing:.2em;text-align:center"></div><button class="btn total" data-lg-entrar>Entrar na liga</button>`);
  setTimeout(() => $('#lg-cod', f)?.focus(), 50);
  f.querySelector('[data-lg-entrar]').onclick = async (e) => {
    e.target.disabled = true;
    try { const r = await api('/api/xp/ligas/entrar', { method: 'POST', body: { codigo: $('#lg-cod', f).value } }); f.remove(); toast(`Você entrou na liga ${r.nome}`); abaLiga = `a:${r.id}`; await telaLiga(); }
    catch (err) { toast(err.message); e.target.disabled = false; }
  };
}

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-aba-liga],[data-liga-criar],[data-liga-entrar],[data-liga-compartilhar],[data-liga-sair],[data-liga-encerrar]');
  if (!b) return;
  const d = b.dataset;
  try {
    if (d.abaLiga) { abaLiga = d.abaLiga; await telaLiga(); }
    else if (d.ligaCriar !== undefined) criarLiga();
    else if (d.ligaEntrar !== undefined) entrarLiga();
    else if (d.ligaCompartilhar) compartilharLiga(d.ligaCompartilhar, d.nome);
    else if (d.ligaSair && confirm('Sair dessa liga?')) { await api(`/api/xp/ligas/${d.ligaSair}/sair`, { method: 'POST' }); abaLiga = 'gymates'; await telaLiga(); }
    else if (d.ligaEncerrar && confirm('Encerrar a liga agora? O pódio fica valendo.')) { b.disabled = true; await api(`/api/xp/ligas/${d.ligaEncerrar}/encerrar`, { method: 'POST' }); await telaLiga(); }
  } catch (err) { toast(err.message); b.disabled = false; }
});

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
