// Painel da MeuZapi — JavaScript puro, sem build.
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const iniciais = (n) => esc(String(n || '?').replace(/[^\p{L}\p{N} ]/gu, '').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '?');
const TZ = { timeZone: 'America/Sao_Paulo' };
const hora = (d) => new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', ...TZ });
const dataHora = (d) => new Date(d).toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', ...TZ });
const diaLongo = (d) => new Date(d).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', ...TZ });
const chaveDia = (d) => new Date(d).toLocaleDateString('pt-BR', TZ);
const quando = (d) => (chaveDia(d) === chaveDia(Date.now()) ? hora(d) : new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', ...TZ }));
const telefone = (t) => { const s = String(t || ''); if (s.includes('@')) return 'contato do WhatsApp'; return s.length >= 12 ? `+${s.slice(0, 2)} (${s.slice(2, 4)}) ${s.slice(4, -4)}-${s.slice(-4)}` : s; };
const linkAcademia = (h) => `${location.origin}/@${h}`;
const paraHandle = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9._-]+/g, '').slice(0, 30);
const digitando = () => { const a = document.activeElement; return a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable); };

const ETAPAS = [['novo', 'Novos'], ['em_atendimento', 'Em atendimento'], ['agendado', 'Agendados'], ['humano', 'Precisa de humano'], ['ganho', 'Matriculados'], ['perdido', 'Perdidos']];
const NOME_ETAPA = Object.fromEntries(ETAPAS);
const STATUS = { ativa: 'Assistente ligado', suspensa: 'Suspensa', configurando: 'Configurando' };
const TIPOS = { aula_experimental: 'Aula experimental', avaliacao_fisica: 'Avaliação física' };
const ACOES = { nenhuma: 'Respondeu', agendar: 'Agendou', transbordo: 'Chamou atendente', consultar: 'Pediu confirmação à equipe' };

// Pedido de horário que a equipe confirma: botões dinâmicos (com/sem personal ou sem vaga)
function cartaoConsulta(k, comContato) {
  return `<div class="consulta" data-consulta="${k.id}">
    <div class="consulta-txt"><b>⏳ ${comContato ? `${esc(k.nome || telefone(k.telefone))} quer` : 'Cliente quer'} ${TIPOS[k.tipo] || 'aula experimental'}</b>
      <span>${esc(diaLongo(k.inicio))} às ${hora(k.inicio)}. Tem espaço? O cliente está aguardando.</span></div>
    <div class="consulta-bts">
      <button class="btn peq" data-vaga="sim" data-personal="true">✓ Tem vaga, com personal</button>
      <button class="btn peq" data-vaga="sim" data-personal="false">✓ Tem vaga, sem personal</button>
      <button class="btn neutro peq" data-vaga="nao">✕ Não tem vaga</button>
      ${comContato ? `<a class="btn claro peq" href="#/a/${k.academia_id}/atendimentos/${k.lead_id}">Ver conversa</a>` : ''}
    </div></div>`;
}
function ligarConsultas(raiz, a, depois) {
  $$('[data-consulta]', raiz).forEach((el) => $$('[data-vaga]', el).forEach((b) => (b.onclick = () => comBotao(b, async () => {
    const vaga = b.dataset.vaga === 'sim';
    const r = await api('POST', `/api/academias/${a.id}/consultas/${el.dataset.consulta}/responder`, { vaga, personal: vaga ? b.dataset.personal === 'true' : null });
    toast(r.enviado === false ? 'Respondido, mas o WhatsApp não entregou. Veja a conversa.' : vaga && r.status === 'aprovada' ? 'Confirmado e avisado no WhatsApp' : 'Cliente avisado e recebeu outras opções', r.enviado === false);
    await depois();
  }))));
}
const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const TODAS_ABAS = [['geral', 'Visão geral'], ['atendimentos', 'Atendimentos'], ['agenda', 'Agenda'], ['xp', 'App dos alunos'], ['uso', 'Uso do app'], ['testar', 'Testar assistente'], ['whatsapp', 'WhatsApp'], ['configurar', 'Configurar'], ['equipe', 'Equipe']];
// Parceiro gerencia, mas não vê conversas nem agenda (são da academia)
const veConversas = () => EU && EU.papel !== 'parceiro';
const abas = () => TODAS_ABAS.filter(([k]) => veConversas() || !['atendimentos', 'agenda', 'xp', 'uso'].includes(k));
const ICONE_ENVIAR = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 21l21-9L2 3v7l15 2-15 2z"/></svg>';

let EU = null;
let ACADEMIAS = [];
let pararTela = null; // limpa timers e atalhos ao trocar de tela
let aoPulsar = null;  // a tela aberta se redesenha quando algo muda no servidor

// Pulso: pergunta ao servidor "mudou algo?" a cada 2,5 s (20 s com a aba escondida) e na volta à aba.
let ultimoPulso = null, pulsando = false, ultimaMsg = null, ultimoAgora = null;
async function pulsar() {
  if (pulsando || !EU) return;
  pulsando = true;
  try {
    const q = new URLSearchParams();
    if (ultimaMsg !== null) q.set('desde', ultimaMsg);
    if (ultimoAgora) q.set('atrib', ultimoAgora);
    const { v, m, novas = [], atribuidas = [], agora } = await Promise.race([
      api('GET', `/api/pulso?${q}`),
      new Promise((_, nao) => setTimeout(() => nao(new Error('pulso demorou')), 15000)),
    ]);
    if (ultimoAgora && atribuidas.length && veConversas()) avisarAtribuidas(atribuidas);
    ultimoAgora = agora || ultimoAgora;
    if (ultimaMsg !== null && novas.length && veConversas()) avisarMensagens(novas);
    ultimaMsg = Math.max(ultimaMsg || 0, Number(m) || 0, ...novas.map((x) => x.id)); // nunca volta: sem aviso repetido
    if (v !== ultimoPulso) { // inclui o 1º pulso: pega o que chegou enquanto a tela abria
      await carregarAcademias().catch(() => {});
      let ok = true;
      if (aoPulsar) await aoPulsar().catch(() => { ok = false; });
      if (ok) ultimoPulso = v; // falhou: tenta de novo no próximo pulso
    } else ultimoPulso = v;
  } catch {} finally { pulsando = false; }
}
function iniciarPulso() {
  const ciclo = () => setTimeout(async () => { await pulsar(); ciclo(); }, document.hidden ? 20000 : 2500);
  pulsar().finally(ciclo);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pulsar(); });
  window.addEventListener('focus', pulsar);
}

// ---------- Utilidades ----------
async function api(metodo, caminho, corpo) {
  let r;
  try {
    r = await fetch(caminho, { method: metodo, headers: corpo ? { 'Content-Type': 'application/json' } : {}, body: corpo ? JSON.stringify(corpo) : undefined });
  } catch {
    throw new Error(navigator.onLine === false
      ? 'Sem internet. Nada foi salvo: tente de novo quando a conexão voltar.'
      : 'Não foi possível falar com o servidor. Confira a internet e tente de novo.');
  }
  if (r.status === 401) {
    // Guarda só o endereço da tela (nunca senha ou token) para voltar a ela depois do login
    try { sessionStorage.setItem('mz-volta', location.hash); } catch {}
    location.replace('/entrar');
    throw new Error('Sua sessão expirou. Entre de novo para continuar.');
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.erro || `Erro ${r.status}`); e.status = r.status; throw e; }
  return j;
}
window.addEventListener('offline', () => toast('Sem internet no momento. O que você digitar fica guardado aqui.', true));
window.addEventListener('online', () => toast('Conexão de volta.'));

function toast(msg, erro = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = `show${erro ? ' erro' : ''}`;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (t.className = ''), 3200);
}

async function comBotao(botao, fn) {
  if (botao) botao.disabled = true;
  try { return await fn(); } catch (e) { toast(e.message, true); } finally { if (botao) botao.disabled = false; }
}

function dialogo(html, aoAbrir) {
  const d = $('#dialogo');
  d.innerHTML = html;
  if (!d.open) d.showModal();
  $$('[data-fechar]', d).forEach((b) => (b.onclick = () => d.close()));
  if (aoAbrir) aoAbrir(d);
  return d;
}

function copiar(texto) {
  navigator.clipboard?.writeText(texto).then(() => toast('Copiado'), () => toast('Não consegui copiar', true));
}

// ---------- Tema ----------
try { const t = localStorage.getItem('mz-tema'); if (t) document.documentElement.dataset.theme = t; } catch {}
$('#bt-tema').onclick = () => {
  const escuro = document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = escuro ? 'light' : 'dark';
  try { localStorage.setItem('mz-tema', document.documentElement.dataset.theme); } catch {}
};

// ---------- Avisos: som, notificação do computador e título piscando ----------
// Preferências ficam neste navegador (cada atendente escolhe as suas).
const PREF_PADRAO = { som: true, mensagens: false, volume: 0.6 };
const prefs = (() => { try { return { ...PREF_PADRAO, ...JSON.parse(localStorage.getItem('mz-avisos') || '{}') }; } catch { return { ...PREF_PADRAO }; } })();
const salvarPrefs = () => { try { localStorage.setItem('mz-avisos', JSON.stringify(prefs)); } catch {} };

let audioCtx = null;
const tocar = (notas, op = {}) => {
  const vol = op.volume ?? prefs.volume;
  if (!op.forcar && !prefs.som) return;
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t0 = audioCtx.currentTime;
    for (const [freq, ini, dur, v] of notas) {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0, t0 + ini);
      g.gain.linearRampToValueAtTime(v * vol, t0 + ini + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + ini + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(t0 + ini); o.stop(t0 + ini + dur + 0.02);
    }
  } catch {}
};
// Alerta (precisa de humano / horário): três notas subindo, chama atenção sem assustar
const somAlerta = (op) => tocar([[784, 0, 0.18, 0.22], [988, 0.16, 0.18, 0.22], [1319, 0.32, 0.32, 0.22]], op);
// Mensagem nova: "plim" curto e discreto
const somMensagem = (op) => tocar([[1046, 0, 0.12, 0.12], [1568, 0.08, 0.2, 0.09]], op);

// O navegador só libera áudio depois do primeiro clique na página
document.addEventListener('pointerdown', () => { try { audioCtx ||= new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch {} }, { once: true });

function notificar(titulo, corpo, destino, tag) {
  if (!('Notification' in window) || Notification.permission !== 'granted' || !document.hidden) return;
  try {
    const n = new Notification(titulo, { body: corpo, icon: '/logo.svg', tag, renotify: true });
    n.onclick = () => { window.focus(); if (destino) location.hash = destino; n.close(); };
  } catch {}
}

// Título da aba pisca enquanto houver novidade e a aba estiver escondida
let tituloBase = 'MeuZapi | Painel', piscaTimer = null, piscaTexto = '';
function piscarTitulo(texto) {
  piscaTexto = texto;
  if (piscaTimer || !document.hidden) return;
  let alt = false;
  piscaTimer = setInterval(() => { alt = !alt; document.title = alt ? piscaTexto : tituloBase; }, 1000);
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && piscaTimer) { clearInterval(piscaTimer); piscaTimer = null; document.title = tituloBase; }
});

let ultimoTotalHumano = null, ultimoPorAcademia = {};
function avisarHumano() {
  const total = ACADEMIAS.reduce((s, a) => s + (a.precisa_humano || 0) + (a.consultas_pendentes || 0), 0);
  tituloBase = total ? `(${total}) MeuZapi | atender` : 'MeuZapi | Painel';
  if (!piscaTimer) document.title = tituloBase;
  if (ultimoTotalHumano !== null && total > ultimoTotalHumano) {
    const n = (x) => (x.precisa_humano || 0) + (x.consultas_pendentes || 0);
    const a = ACADEMIAS.find((x) => n(x) > (ultimoPorAcademia[x.id] || 0)) || ACADEMIAS.find((x) => n(x) > 0);
    somAlerta();
    notificar('MeuZapi: cliente esperando a equipe', 'Uma conversa precisa de atendente ou de confirmação de horário.', a ? `#/a/${a.id}/atendimentos` : null, 'mz-humano');
    piscarTitulo(`🔔 (${total}) Precisa de você`);
  }
  ultimoTotalHumano = total;
  ultimoPorAcademia = Object.fromEntries(ACADEMIAS.map((x) => [x.id, (x.precisa_humano || 0) + (x.consultas_pendentes || 0)]));
}

// Mensagens novas de clientes (vindas do pulso)
let conversaAberta = null; // { academia, lead } da tela de atendimento
function avisarMensagens(novas) {
  const fora = novas.filter((m) => document.hidden || !(conversaAberta && conversaAberta.lead === m.lead_id));
  if (!fora.length || !prefs.mensagens) return;
  somMensagem();
  const m = fora[0]; // mais recente
  const nome = m.nome || telefone(m.telefone);
  notificar(fora.length > 1 ? `${fora.length} mensagens novas` : nome, fora.length > 1 ? `${nome}: ${m.texto}` : m.texto, `#/a/${m.academia_id}/atendimentos/${m.lead_id}`, `mz-lead-${m.lead_id}`);
  piscarTitulo(`💬 ${nome} mandou mensagem`);
}

// Conversa atribuída a mim por outra pessoa: sempre avisa (é trabalho direcionado)
function avisarAtribuidas(lista) {
  const x = lista[0];
  const nome = x.nome || telefone(x.telefone);
  somAlerta();
  toast(`📌 Conversa de ${nome} atribuída a você`);
  notificar('MeuZapi: conversa atribuída a você', nome, `#/a/${x.academia_id}/atendimentos/${x.lead_id}`, `mz-atrib-${x.lead_id}`);
  piscarTitulo(`📌 ${nome} é sua`);
}

function abrirAvisos() {
  const suporta = 'Notification' in window;
  const estado = !suporta ? 'Este navegador não mostra notificações.' : Notification.permission === 'granted' ? '✓ Ativadas neste computador.' : Notification.permission === 'denied' ? 'Bloqueadas. Libere no cadeado ao lado do endereço do site e recarregue.' : 'Ainda não ativadas.';
  dialogo(`<form method="dialog" id="f-avisos">
    <h2>Som e notificações</h2>
    <p class="suave">Vale para este navegador. Funciona com o painel aberto em alguma aba, mesmo minimizado.</p>
    <div class="campo"><span>Notificações do computador</span>
      <p class="peq-txt" id="estado-notif">${estado}</p>
      ${suporta && Notification.permission === 'default' ? '<button type="button" class="btn peq" id="bt-permitir">Ativar notificações</button>' : ''}</div>
    <label class="check"><input type="checkbox" name="som" ${prefs.som ? 'checked' : ''}><span>Tocar som</span></label>
    <label class="campo"><span>Volume</span><input type="range" name="volume" min="0.1" max="1" step="0.1" value="${prefs.volume}"></label>
    <div class="campo"><span>Avisar quando</span>
      <label class="check"><input type="radio" name="mensagens" value="nao" ${prefs.mensagens ? '' : 'checked'}><span>Só o que precisa de mim (atendente ou confirmar horário)</span></label>
      <label class="check"><input type="radio" name="mensagens" value="sim" ${prefs.mensagens ? 'checked' : ''}><span>Também toda mensagem nova de cliente</span></label></div>
    <div class="acoes"><button type="button" class="btn neutro" id="bt-testar-som">Testar som</button><button class="btn">Salvar</button></div>
  </form>`, (d) => {
    const f = $('#f-avisos', d);
    const ler = () => ({ som: f.som.checked, volume: Number(f.volume.value), mensagens: f.mensagens.value === 'sim' });
    $('#bt-testar-som', d).onclick = () => { const v = ler().volume; somAlerta({ forcar: true, volume: v }); setTimeout(() => somMensagem({ forcar: true, volume: v }), 900); };
    if ($('#bt-permitir', d)) $('#bt-permitir', d).onclick = async () => {
      const r = await Notification.requestPermission();
      $('#estado-notif', d).textContent = r === 'granted' ? '✓ Ativadas neste computador.' : 'Não foram permitidas. Libere no cadeado ao lado do endereço do site.';
      $('#bt-permitir', d).remove();
      if (r === 'granted') { try { new Notification('MeuZapi', { body: 'Pronto! Você vai ser avisado por aqui.', icon: '/logo.svg' }); } catch {} }
    };
    f.onsubmit = (e) => { e.preventDefault(); Object.assign(prefs, ler()); salvarPrefs(); d.close(); toast('Avisos salvos'); };
  });
}

// ---------- Lista lateral ----------
let buscaAcademia = '';
async function carregarAcademias() {
  ACADEMIAS = await api('GET', '/api/academias');
  desenharLista();
  if (veConversas()) avisarHumano();
}

function desenharLista() {
  const sel = location.hash.match(/^#\/a\/(\d+)/)?.[1];
  const el = $('#lista-academias');
  const lista = ACADEMIAS.filter((a) => !buscaAcademia || a.nome.toLowerCase().includes(buscaAcademia));
  if (!ACADEMIAS.length) {
    el.innerHTML = '<div class="vazio" style="padding:2rem 1rem"><p>Nenhuma academia ainda.</p><button class="btn" data-nova>Cadastrar academia</button></div>';
  } else if (!lista.length) {
    el.innerHTML = '<p class="suave" style="padding:1rem">Nenhuma academia com esse nome.</p>';
  } else {
    el.innerHTML = lista.map((a) => `
      <a class="item ${String(a.id) === sel ? 'sel' : ''}" href="#/a/${a.id}/${a.status === 'configurando' || !veConversas() ? 'geral' : 'atendimentos'}">
        <div class="avatar">${iniciais(a.nome)}</div>
        <div class="meio">
          <div class="titulo"><span>${esc(a.nome)}</span></div>
          <div class="sub"><span class="pilula ${a.status}">${STATUS[a.status]}</span> ${a.total_leads} contatos${EU.papel === 'admin' && a.parceiro_id !== EU.id ? ` · ${esc(a.parceiro_nome)}` : ''}</div>
        </div>
        ${a.precisa_humano ? `<span class="contador alerta" title="Conversas esperando atendente">${a.precisa_humano}</span>` : ''}${a.consultas_pendentes ? `<span class="contador" style="background:var(--azul)" title="Horários esperando confirmação">⏳${a.consultas_pendentes}</span>` : ''}
      </a>`).join('');
  }
  $$('[data-nova]', el).forEach((b) => (b.onclick = novaAcademia));
}
$('#busca-academia').oninput = (e) => { buscaAcademia = e.target.value.trim().toLowerCase(); desenharLista(); };

function novaAcademia() {
  dialogo(`<form method="dialog" id="f-nova">
      <h2>Cadastrar academia</h2>
      <label class="campo"><span>Nome da academia</span><input type="text" name="nome" required maxlength="80" autofocus placeholder="Ex.: Academia Força Total"></label>
      <label class="campo"><span>@ da academia</span><div class="campo-prefixo"><span>${esc(location.host)}/@</span><input type="text" name="handle" required minlength="3" maxlength="30" pattern="[a-z0-9._-]{3,30}" placeholder="forcatotal"></div><small>É o endereço próprio da academia. Use letras minúsculas e números.</small></label>
      <p class="suave">Depois é só seguir os passos da visão geral: dados, preços, perguntas, WhatsApp e ligar o assistente.</p>
      <div class="acoes"><button type="button" class="btn neutro" data-fechar>Cancelar</button><button class="btn">Cadastrar</button></div>
    </form>`, (d) => {
    let mexeu = false;
    $('[name=handle]', d).oninput = (e) => { mexeu = true; e.target.value = paraHandle(e.target.value); };
    $('[name=nome]', d).oninput = (e) => { if (!mexeu) $('[name=handle]', d).value = paraHandle(e.target.value.replace(/^academia\s+/i, '')); };
    $('#f-nova', d).onsubmit = (e) => {
      e.preventDefault();
      comBotao(e.submitter, async () => {
        const fd = new FormData(e.target);
        const a = await api('POST', '/api/academias', { nome: fd.get('nome'), handle: fd.get('handle') });
        d.close();
        await carregarAcademias();
        location.hash = `#/a/${a.id}/configurar/0`;
        toast('Academia cadastrada');
      });
    };
  });
}
$('#bt-nova').onclick = novaAcademia;
window.novaAcademia = novaAcademia;

// ---------- Atalhos globais ----------
const ATALHOS_GERAIS = [
  ['Ctrl K', 'Buscar academia'],
  ['Alt 1…7', 'Trocar de aba'],
  ['?', 'Mostrar os atalhos'],
];
const ATALHOS_ATENDIMENTO = [
  ['J  ou  ↓', 'Próxima conversa'],
  ['K  ou  ↑', 'Conversa anterior'],
  ['R  ou  Enter', 'Responder (vai para o campo de mensagem)'],
  ['/', 'No campo de mensagem: respostas rápidas'],
  ['Enter', 'Enviar mensagem'],
  ['Shift Enter', 'Pular linha sem enviar'],
  ['P', 'Pausar assistente / devolver ao assistente'],
  ['M', 'Marcar como matriculado'],
  ['X', 'Marcar como perdido'],
  ['N', 'Escrever nota do contato'],
  ['H', 'Ver só quem precisa de atendente'],
  ['F', 'Buscar conversa'],
  ['Esc', 'Sair do campo / fechar'],
];
function mostrarAtalhos() {
  const linhas = (l) => l.map(([k, d]) => `<dt>${k.split('  ').map((x) => x.split(' ').map((t) => (t === 'ou' ? 'ou' : `<kbd>${esc(t)}</kbd>`)).join(' ')).join(' ')}</dt><dd>${esc(d)}</dd>`).join('');
  dialogo(`<h2>Atalhos do teclado</h2>
    <h3 class="suave">Atendimentos</h3><dl class="lista-atalhos">${linhas(ATALHOS_ATENDIMENTO)}</dl>
    <h3 class="suave" style="margin-top:1rem">Geral</h3><dl class="lista-atalhos">${linhas(ATALHOS_GERAIS)}</dl>
    <div class="acoes"><button class="btn" data-fechar>Entendi</button></div>`);
}
$('#bt-atalhos').onclick = mostrarAtalhos;

document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    const b = $('#busca-conversa') || $('#busca-academia');
    if (b) { if (b.offsetParent === null) location.hash = '#/'; b.focus(); b.select(); }
    return;
  }
  if (e.altKey && /^[1-7]$/.test(e.key)) {
    const m = location.hash.match(/^#\/a\/(\d+)/);
    const aba = abas()[Number(e.key) - 1];
    if (m && aba) { e.preventDefault(); location.hash = `#/a/${m[1]}/${aba[0]}`; }
    return;
  }
  if (e.key === '?' && !digitando() && !$('#dialogo').open) { e.preventDefault(); mostrarAtalhos(); }
  if (e.key === 'Escape' && digitando() && !$('#dialogo').open) document.activeElement.blur();
});

// ---------- Roteador ----------
let rotaId = 0, hashAtual = location.hash, confirmarSaida = null;
window.addEventListener('beforeunload', (e) => { if (confirmarSaida && confirmarSaida(true)) { e.preventDefault(); e.returnValue = ''; } });
async function rotear() {
  // Alterações não salvas: pergunta antes de sair (e volta para a tela se a pessoa desistir)
  if (confirmarSaida && location.hash !== hashAtual && confirmarSaida(true) && !confirm('Sair sem salvar as alterações?')) {
    history.replaceState(null, '', hashAtual || '#/');
    return;
  }
  confirmarSaida = null;
  hashAtual = location.hash;
  const meu = ++rotaId;
  if (pararTela) { pararTela(); pararTela = null; }
  aoPulsar = null; conversaAberta = null;
  carregarAcademias().catch(() => {}); // lista lateral sempre atual
  const h = location.hash || '#/';
  const m = h.match(/^#\/a\/(\d+)\/(\w+)(?:\/(\d+))?/);
  $('#app').classList.toggle('com-academia', !!m || h.startsWith('#/parceiros') || h.startsWith('#/pedidos') || h.startsWith('#/rastro') || h.startsWith('#/rastreamento') || h.startsWith('#/conta'));
  desenharLista();
  const P = $('#principal');
  try {
    if ((h.startsWith('#/parceiros') || h.startsWith('#/pedidos') || h.startsWith('#/rastro') || h.startsWith('#/rastreamento')) && EU.papel !== 'admin') { location.replace('#/'); return; }
    if (m) {
      const a = await api('GET', `/api/academias/${m[1]}`);
      if (meu !== rotaId) return; // a pessoa já foi para outra tela
      const aba = abas().some(([k]) => k === m[2]) ? m[2] : 'geral';
      const cheia = aba === 'atendimentos';
      P.innerHTML = topoAcademia(a, aba) + `<div class="conteudo${cheia ? ' cheio' : ''}" id="conteudo"></div>`;
      const telas = { geral: telaGeral, configurar: telaConfigurar, whatsapp: telaWhatsApp, testar: telaTestar, atendimentos: telaAtendimentos, agenda: telaAgenda, equipe: telaEquipe, xp: telaXP, uso: telaRastroAcademia };
      await telas[aba](a, $('#conteudo'), m[3]);
    } else if (h.startsWith('#/pedidos')) {
      P.innerHTML = '<div class="topo"><div class="ident"><a class="icone voltar" href="#/" aria-label="Voltar">←</a><span class="nome">Academias interessadas</span></div></div><div class="conteudo" id="conteudo"></div>';
      await telaPedidos($('#conteudo'));
    } else if (h.startsWith('#/rastreamento')) {
      P.innerHTML = '<div class="topo"><div class="ident"><a class="icone voltar" href="#/" aria-label="Voltar">←</a><span class="nome">Rastreamento para anúncios</span></div></div><div class="conteudo" id="conteudo"></div>';
      await telaRastreamento($('#conteudo'));
    } else if (h.startsWith('#/rastro')) {
      P.innerHTML = '<div class="topo"><div class="ident"><a class="icone voltar" href="#/" aria-label="Voltar">←</a><span class="nome">Uso e cliques</span></div></div><div class="conteudo" id="conteudo"></div>';
      await telaRastro($('#conteudo'));
    } else if (h.startsWith('#/parceiros')) {
      P.innerHTML = '<div class="topo"><div class="ident"><a class="icone voltar" href="#/" aria-label="Voltar">←</a><span class="nome">Parceiros</span></div></div><div class="conteudo" id="conteudo"></div>';
      await telaParceiros($('#conteudo'));
    } else if (h.startsWith('#/conta')) {
      P.innerHTML = '<div class="topo"><div class="ident"><a class="icone voltar" href="#/" aria-label="Voltar">←</a><span class="nome">Minha conta</span></div></div><div class="conteudo" id="conteudo"></div>';
      telaConta($('#conteudo'));
    } else {
      await telaInicio(P);
    }
  } catch (e) {
    P.innerHTML = `<div class="conteudo"><div class="aviso-caixa erro">${esc(e.message)}</div></div>`;
  }
}

async function telaInicio(P) {
  if (EU.papel === 'academia') {
    const a = ACADEMIAS[0];
    if (a) { location.replace(`#/a/${a.id}/atendimentos`); return; }
    P.innerHTML = '<div class="conteudo"><div class="vazio"><h2>Sem academia vinculada</h2><p>Peça um novo convite para quem te deu acesso.</p></div></div>';
    return;
  }
  return telaRelatorio(P);
}

window.mostrarAtalhos = mostrarAtalhos;

function topoAcademia(a, aba) {
  const humano = ACADEMIAS.find((x) => x.id === a.id)?.precisa_humano || 0;
  return `<div class="topo">
    <div class="ident">
      <a class="icone voltar" href="#/" aria-label="Voltar para a lista">←</a>
      <div class="avatar peq">${iniciais(a.nome)}</div>
      <div style="min-width:0"><div class="nome">${esc(a.nome)}</div><span class="pilula ${a.status}">${STATUS[a.status]}</span></div>
    </div>
    <div class="menu-movel"><a href="#" data-abrir-avisos aria-label="Som e notificações">🔔</a><a href="#/conta" aria-label="Minha conta">👤</a><a href="#" data-sair>Sair</a></div>
    <nav class="abas">${abas().map(([k, t], i) => `<a href="#/a/${a.id}/${k}" class="${k === aba ? 'sel' : ''}" title="Alt+${i + 1}">${t}${k === 'atendimentos' && humano ? `<span class="contador alerta">${humano}</span>` : ''}</a>`).join('')}</nav>
  </div>`;
}

// ---------- Campo de mensagem (Enter envia, Shift+Enter pula linha, "/" respostas rápidas) ----------
function compositor(el, { placeholder, rapidas = [], aoEnviar, chave }) {
  el.className = 'compositor';
  el.innerHTML = `<textarea rows="1" placeholder="${esc(placeholder)}" aria-label="Mensagem"></textarea>
    <button class="enviar" type="button" aria-label="Enviar (Enter)">${ICONE_ENVIAR}</button>`;
  const ta = $('textarea', el), bt = $('.enviar', el);
  let menu = null, opcoes = [], selI = 0;
  const crescer = () => { ta.style.height = 'auto'; ta.style.height = `${Math.min(ta.scrollHeight, 160)}px`; };
  const fecharMenu = () => { menu?.remove(); menu = null; };
  const inserir = (r) => { ta.value = r.texto; fecharMenu(); crescer(); ta.focus(); };
  const abrirMenu = () => {
    const termo = ta.value.slice(1).toLowerCase();
    opcoes = rapidas.filter((r) => r.atalho.includes(termo) || r.texto.toLowerCase().includes(termo)).slice(0, 8);
    selI = Math.min(selI, Math.max(0, opcoes.length - 1));
    if (!menu) { menu = document.createElement('div'); menu.className = 'rapidas'; el.append(menu); }
    menu.innerHTML = opcoes.length
      ? opcoes.map((r, i) => `<button type="button" class="${i === selI ? 'sel' : ''}" data-i="${i}"><b>/${esc(r.atalho)}</b><span>${esc(r.texto.slice(0, 90))}</span></button>`).join('')
      : `<div class="vazio-r">${rapidas.length ? 'Nenhuma resposta rápida com esse nome.' : 'Nenhuma resposta rápida ainda. Crie em Configurar → Atendimento humano.'}</div>`;
    $$('button', menu).forEach((b) => (b.onmousedown = (ev) => { ev.preventDefault(); inserir(opcoes[+b.dataset.i]); }));
  };
  // Rascunho por conversa: sobrevive a F5, aba fechada sem querer e sessão expirada (fica só nesta aba)
  const guardar = () => { if (!chave) return; try { ta.value.trim() ? sessionStorage.setItem(chave, ta.value) : sessionStorage.removeItem(chave); } catch {} };
  const esquecer = () => { if (!chave) return; try { sessionStorage.removeItem(chave); } catch {} };
  const enviar = async () => {
    const texto = ta.value.trim();
    if (!texto || bt.disabled) return;
    bt.disabled = true;
    ta.value = ''; crescer(); // limpa já: a conversa é redesenhada logo depois e não pode herdar o texto enviado
    try {
      await aoEnviar(texto);
      esquecer();
    } catch (e) {
      toast(e.message, true);
      if (e.naoDevolver) esquecer(); // pode ter chegado: não oferece reenviar o mesmo texto
      else if (!ta.value) { ta.value = texto; crescer(); guardar(); } // falhou: devolve o texto para tentar de novo
    } finally { bt.disabled = false; ta.focus(); }
  };
  ta.addEventListener('input', () => { guardar(); crescer(); if (ta.value.startsWith('/') && !ta.value.includes('\n')) abrirMenu(); else fecharMenu(); });
  ta.addEventListener('keydown', (e) => {
    if (menu && opcoes.length) {
      if (e.key === 'ArrowDown') { e.preventDefault(); selI = (selI + 1) % opcoes.length; abrirMenu(); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); selI = (selI - 1 + opcoes.length) % opcoes.length; abrirMenu(); return; }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); inserir(opcoes[selI]); return; }
    }
    if (e.key === 'Escape' && menu) { e.preventDefault(); e.stopPropagation(); fecharMenu(); return; }
    if (e.key === 'Enter' && menu && !opcoes.length) { e.preventDefault(); fecharMenu(); return; }
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); enviar(); }
  });
  ta.addEventListener('blur', () => setTimeout(fecharMenu, 150));
  bt.onclick = enviar;
  if (chave) { try { const r = sessionStorage.getItem(chave); if (r && !ta.value) { ta.value = r; crescer(); toast('Rascunho recuperado'); } } catch {} }
  return { ta, focar: () => ta.focus(), preencher: (t) => { ta.value = t; crescer(); ta.focus(); } };
}

// ---------- Visão geral ----------
// "12 s", "8 min", "2 h 5 min"
const duracao = (s) => (s < 1 ? 'na hora' : s < 60 ? `${s} s` : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h${Math.round((s % 3600) / 60) ? ` ${Math.round((s % 3600) / 60)} min` : ''}`);
function blocoAtendimento(a, m) {
  if (!m || (!m.robo && !m.equipe && !m.esperando_total)) return '';
  const desde = (d) => duracao(Math.max(0, Math.round((Date.now() - new Date(d)) / 1000)));
  const lento = (d) => Date.now() - new Date(d) > 15 * 60e3;
  return `<div class="folha atendimento" style="max-width:none">
    <div class="tempos">
      <div><span class="suave peq-txt">Assistente responde em</span><b>${m.robo ? duracao(m.robo.mediana_s) : 'sem dados'}</b><small class="suave">${m.robo ? `metade das vezes, ou menos · ${m.robo.n} respostas em 7 dias` : 'nos últimos 7 dias'}</small></div>
      <div><span class="suave peq-txt">Equipe responde em</span><b>${m.equipe ? duracao(m.equipe.mediana_s) : 'sem dados'}</b><small class="suave">${m.equipe ? `metade das vezes, ou menos · ${m.equipe.n} respostas em 7 dias` : 'nos últimos 7 dias'}</small></div>
      <div><span class="suave peq-txt">Sem resposta da equipe</span><b class="${m.esperando_total ? 'alerta-txt' : ''}">${m.esperando_total}</b><small class="suave">${m.esperando_total ? 'assistente pausado e ninguém respondeu ainda' : 'ninguém esperando'}</small></div>
    </div>
    ${m.esperando.length ? `<ul class="esperando">${m.esperando.map((x) => `<li><a href="#/a/${a.id}/atendimentos/${x.id}"><b>${esc(x.nome || telefone(x.telefone))}</b><span class="${lento(x.desde) ? 'alerta-txt' : 'suave'}">esperando há ${desde(x.desde)}</span></a></li>`).join('')}</ul>` : ''}
  </div>`;
}

async function telaGeral(a, C) {
  const r = await api('GET', `/api/academias/${a.id}/resumo`);
  const n = r.numeros, p = r.passos;
  const itens = [
    [p.dados, 'Endereço e horário de funcionamento', `#/a/${a.id}/configurar/0`],
    [p.precos, 'Planos e preços', `#/a/${a.id}/configurar/1`],
    [p.perguntas, 'Pelo menos 3 perguntas frequentes', `#/a/${a.id}/configurar/2`],
    [null, 'Testar o assistente (preço, agendamento e desconto)', `#/a/${a.id}/testar`],
    [p.whatsapp, 'Conectar o WhatsApp da academia', `#/a/${a.id}/whatsapp`],
    [p.robo, 'Ligar o assistente', `#/a/${a.id}/whatsapp`],
  ];
  itens.push([r.passos.equipe, 'Dar acesso à equipe da academia (link de convite)', `#/a/${a.id}/equipe`]);
  const feitos = itens.filter(([ok]) => ok).length;
  const total = itens.filter(([ok]) => ok !== null).length;
  const tag = veConversas() ? 'a' : 'div';
  const lk = (aba) => (veConversas() ? `href="#/a/${a.id}/${aba}"` : '');
  C.innerHTML = `<div class="largo">
    <div class="numeros">
      <${tag} class="numero ${n.precisa_humano ? 'alerta' : ''}" ${lk('atendimentos')}><b>${n.precisa_humano}</b><span>esperando atendente</span></${tag}>
      <${tag} class="numero" ${lk('atendimentos')}><b>${n.conversas_hoje}</b><span>conversas hoje</span></${tag}>
      <div class="numero"><b>${n.contatos_7d}</b><span>contatos novos em 7 dias</span></div>
      <${tag} class="numero" ${lk('agenda')}><b>${n.agendados}</b><span>agendamentos marcados</span></${tag}>
      <div class="numero"><b>${n.matriculas_30d}</b><span>matrículas em 30 dias</span></div>
      <div class="numero"><b>${n.respostas_ia_7d}</b><span>respostas do assistente em 7 dias</span></div>
    </div>
    ${blocoAtendimento(a, r.atendimento)}
    <div id="consultas-geral"></div>
    <div class="folha cartao-link" style="max-width:none">
      <div><span class="suave peq-txt">Link da academia</span><div class="link-grande">${esc(location.host)}/<b>@${esc(a.handle || '')}</b></div></div>
      <span class="botoes"><button class="btn neutro peq" id="bt-copiar-link">Copiar link</button>${EU.papel !== 'academia' ? '<button class="btn neutro peq" id="bt-trocar-arroba">Trocar @</button>' : ''}</span>
    </div>
    <div class="folha" style="max-width:none">
      <h2>${feitos === total ? 'Tudo pronto! O assistente está atendendo.' : 'Deixe a academia pronta'}</h2>
      <div class="barra" aria-label="${feitos} de ${total} passos"><i style="width:${Math.round((feitos / total) * 100)}%"></i></div>
      <ul class="prontidao">${itens.map(([ok, txt, link]) => `<li class="${ok ? 'feito' : ''}"><span class="marca-ok">${ok ? '✓' : ok === null ? '•' : ''}</span><span class="txt">${txt}</span>${ok ? '' : `<a class="btn peq ${ok === null ? 'neutro' : ''}" href="${link}">${ok === null ? 'Abrir' : 'Fazer agora'}</a>`}</li>`).join('')}</ul>
    </div>
    ${''}${veConversas() ? '<p class="suave peq-txt" style="text-align:center">Dica: aperte <kbd>?</kbd> para ver os atalhos do teclado.</p>' : '<p class="suave peq-txt" style="text-align:center">As conversas desta academia ficam só com a equipe dela. Você acompanha pelos números e pelo relatório.</p>'}
  </div>`;
  aoPulsar = () => (document.activeElement && C.contains(document.activeElement) && document.activeElement.matches('input,textarea,select') ? Promise.resolve() : telaGeral(a, C));
  $('#bt-copiar-link', C).onclick = () => copiar(linkAcademia(a.handle));
  if (veConversas() && n.consultas_pendentes) {
    const desenharPedidos = async () => {
      const ks = await api('GET', `/api/academias/${a.id}/consultas`);
      const box = $('#consultas-geral', C);
      if (!box) return;
      box.innerHTML = ks.length ? `<div class="folha" style="max-width:none"><h2>Horários esperando sua confirmação</h2>${ks.map((k) => cartaoConsulta(k, true)).join('')}</div>` : '';
      ligarConsultas(box, a, async () => { await desenharPedidos(); carregarAcademias().catch(() => {}); });
    };
    await desenharPedidos();
  }
  if ($('#bt-trocar-arroba', C)) $('#bt-trocar-arroba', C).onclick = () => dialogo(`<form method="dialog" id="f-arroba">
      <h2>Trocar o @ da academia</h2>
      <label class="campo"><span>Novo @</span><div class="campo-prefixo"><span>${esc(location.host)}/@</span><input type="text" name="handle" required minlength="3" maxlength="30" value="${esc(a.handle || '')}"></div>
      <small>O link antigo deixa de funcionar. Avise a equipe da academia.</small></label>
      <div class="acoes"><button type="button" class="btn neutro" data-fechar>Cancelar</button><button class="btn">Salvar</button></div></form>`, (d) => {
    $('[name=handle]', d).oninput = (e) => { e.target.value = paraHandle(e.target.value); };
    $('#f-arroba', d).onsubmit = (e) => { e.preventDefault(); comBotao(e.submitter, async () => {
      await api('PATCH', `/api/academias/${a.id}/handle`, { handle: new FormData(e.target).get('handle') });
      d.close(); toast('@ atualizado'); rotear();
    }); };
  });
}

// ---------- Configurar (passo a passo) ----------
function passosConfig() {
  const p = [['Dados', passoDados], ['Planos', passoPlanos], ['Perguntas', passoPerguntas], ['Material da IA', passoMaterial, ligarMaterial], ['Personalidade', passoPersonalidade], ['Atendimento humano', passoHumano], ['Agenda', passoAgenda]];
  if (EU.papel === 'admin') p.push(['Integrações', passoIntegracoes]);
  return p;
}

async function telaConfigurar(a, C, passoInicial) {
  const c = structuredClone(a.config);
  const PASSOS = passosConfig();
  let passo = Math.min(Number(passoInicial) || 0, PASSOS.length - 1);
  let mudou = false;
  let versao = a.config_versao;
  const CH = `mz-cfg-${a.id}`, SEGREDOS = ['gemini_key', 'webhook_url'];
  const guardarRasc = () => { try { const x = structuredClone(c); SEGREDOS.forEach((k) => delete x[k]); sessionStorage.setItem(CH, JSON.stringify({ versao, c: x })); } catch {} };
  const limparRasc = () => { try { sessionStorage.removeItem(CH); } catch {} };
  try {
    const r = JSON.parse(sessionStorage.getItem(CH) || 'null');
    if (r?.c) {
      const manter = Object.fromEntries(SEGREDOS.map((k) => [k, c[k]]));
      Object.assign(c, r.c, manter); mudou = true;
      setTimeout(() => toast(r.versao && r.versao !== versao ? 'Rascunho recuperado, mas outra pessoa mudou a configuração depois. Confira antes de salvar.' : 'Rascunho recuperado: confira e salve.', r.versao && r.versao !== versao), 0);
    }
  } catch {}

  const desenhar = () => {
    C.innerHTML = `
      <div class="passos" role="tablist">${PASSOS.map(([t], i) => `<button type="button" role="tab" class="${i === passo ? 'sel' : ''}" data-p="${i}"><b>${i + 1}</b>${t}</button>`).join('')}</div>
      <form class="folha" id="f-config" autocomplete="off">${PASSOS[passo][1](c)}</form>
      <div class="barra-salvar">
        <span class="suave peq-txt" id="aviso-salvar">${mudou ? 'Alterações ainda não salvas' : 'O assistente usa o que estiver salvo a partir da próxima mensagem.'}</span>
        <span class="botoes">
          ${passo > 0 ? '<button class="btn neutro" id="bt-ant">Voltar</button>' : ''}
          <button class="btn" id="bt-salvar">${passo < PASSOS.length - 1 ? 'Salvar e continuar' : 'Salvar e testar o assistente'}</button>
        </span>
      </div>`;
    $$('.passos button', C).forEach((b) => (b.onclick = () => { ler(); passo = +b.dataset.p; desenhar(); }));
    if ($('#bt-ant', C)) $('#bt-ant', C).onclick = () => { ler(); passo--; desenhar(); };
    $('#bt-salvar', C).onclick = (e) => comBotao(e.currentTarget, async () => {
      ler();
      const r = await api('PUT', `/api/academias/${a.id}`, { config: c, nome: c.dados.nome || a.nome, versao });
      Object.assign(c, r.config);
      versao = r.config_versao; a.config_versao = versao;
      mudou = false; limparRasc();
      toast('Salvo');
      carregarAcademias();
      if (passo < PASSOS.length - 1) { passo++; desenhar(); window.scrollTo(0, 0); } else location.hash = `#/a/${a.id}/testar`;
    });
    const f = $('#f-config', C);
    if (PASSOS[passo][2]) PASSOS[passo][2](a, f); // passo com carregamento próprio (ex.: material)
    f.oninput = (e) => { if (e.target.closest('[data-proprio]')) return; mudou = true; ler(); guardarRasc(); $('#aviso-salvar', C).textContent = 'Alterações ainda não salvas'; };
    f.onsubmit = (e) => e.preventDefault();
    $$('[data-add]', f).forEach((b) => (b.onclick = () => {
      ler();
      const novo = { planos: { nome: '', preco: '', detalhe: '' }, faq: { pergunta: '', resposta: '' }, respostas_rapidas: { atalho: '', texto: '' } }[b.dataset.add];
      c[b.dataset.add].push(novo); mudou = true; desenhar();
      const campos = $$(`[data-k^="${b.dataset.add}.${c[b.dataset.add].length - 1}."]`, C);
      campos[0]?.focus();
    }));
    $$('[data-del]', f).forEach((b) => (b.onclick = () => { ler(); const [lista, i] = b.dataset.del.split(':'); c[lista].splice(+i, 1); mudou = true; desenhar(); }));
  };

  const ler = () => {
    const f = $('#f-config', C);
    if (!f) return;
    $$('[data-k]', f).forEach((el) => {
      const caminho = el.dataset.k.split('.');
      let alvo = c;
      while (caminho.length > 1) { const k = caminho.shift(); alvo[k] ??= {}; alvo = alvo[k]; }
      const k = caminho[0];
      if (el.type === 'checkbox') alvo[k] = el.checked;
      else if (el.type === 'radio') { if (el.checked) alvo[k] = el.value; }
      else if (el.type === 'number') alvo[k] = Number(el.value);
      else alvo[k] = el.value;
    });
    if ($('[data-dias]', f)) c.agenda.dias = $$('[data-dias] input:checked', f).map((i) => +i.value);
    if ($('[data-tipos]', f)) c.agenda.tipos = $$('[data-tipos] input:checked', f).map((i) => i.value);
    if ($('[data-extras]', f)) c.transbordo.extras = $('[data-extras]', f).value.split('\n').map((s) => s.trim()).filter(Boolean);
  };

  confirmarSaida = () => mudou;
  pararTela = () => { confirmarSaida = null; };
  desenhar();
}

const campo = (rotulo, k, v, extra = '', ajuda = '') => `<label class="campo"><span>${rotulo}</span><input type="text" data-k="${k}" value="${esc(v)}" ${extra}>${ajuda ? `<small>${ajuda}</small>` : ''}</label>`;
const area = (rotulo, k, v, ajuda = '', linhas = 3, ph = '') => `<label class="campo"><span>${rotulo}</span><textarea data-k="${k}" rows="${linhas}" placeholder="${esc(ph)}">${esc(v)}</textarea>${ajuda ? `<small>${ajuda}</small>` : ''}</label>`;
const escolha = (rotulo, k, atual, opcoes) => `<div class="campo"><span>${rotulo}</span><div class="opcoes">${opcoes.map(([v, n]) => `<label><input type="radio" name="${k}" data-k="${k}" value="${v}" ${String(atual) === String(v) ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></div>`;
const remover = (lista, i, rot) => `<button type="button" class="icone" style="color:var(--alerta)" data-del="${lista}:${i}" aria-label="Remover ${rot}">✕</button>`;

function passoDados(c) {
  return `<h2>Dados da academia</h2><p class="suave">O assistente usa estas informações para responder os clientes.</p>
    ${campo('Nome da academia', 'dados.nome', c.dados.nome, 'required maxlength="80"')}
    ${campo('Endereço', 'dados.endereco', c.dados.endereco, 'placeholder="Rua das Flores, 10, Centro"', 'Com ponto de referência, se ajudar.')}
    ${campo('Horário de funcionamento', 'dados.funcionamento', c.dados.funcionamento, 'placeholder="seg a sex 6h às 22h, sáb 8h às 14h"')}
    ${campo('Telefone ou Instagram para contato', 'dados.contato', c.dados.contato, 'placeholder="@academia"')}`;
}

function passoPlanos(c) {
  return `<h2>Planos e modalidades</h2>
    <p class="suave">O assistente nunca inventa preços: só fala o que estiver aqui.</p>
    ${c.planos.map((p, i) => `<div class="par plano">
        <input type="text" data-k="planos.${i}.nome" value="${esc(p.nome)}" placeholder="Plano (ex.: Mensal)" aria-label="Nome do plano">
        <input type="text" data-k="planos.${i}.preco" value="${esc(p.preco)}" placeholder="Preço (ex.: 99,90)" aria-label="Preço">
        <input type="text" data-k="planos.${i}.detalhe" value="${esc(p.detalhe)}" placeholder="Detalhe (ex.: no cartão)" aria-label="Detalhe">
        ${remover('planos', i, 'plano')}
      </div>`).join('') || '<p class="suave">Nenhum plano ainda.</p>'}
    <button type="button" class="btn claro peq" data-add="planos">+ Adicionar plano</button>
    <hr class="separador">
    ${area('Modalidades', 'modalidades', c.modalidades, '', 3, 'musculação, funcional, spinning, muay thai (ter e qui 19h)')}
    ${area('Regras da aula experimental', 'experimental', c.experimental, '', 2, 'grátis, 1 por pessoa, trazer documento')}
    ${area('Regras da avaliação física', 'avaliacao', c.avaliacao, '', 2, 'grátis para novos alunos, dura 40 minutos')}`;
}

function passoPerguntas(c) {
  return `<h2>Perguntas frequentes</h2>
    <p class="suave">As dúvidas que os clientes mais mandam e a resposta certa. O assistente usa essas respostas com as palavras dele.</p>
    ${c.faq.map((f, i) => `<div class="par">
        <textarea data-k="faq.${i}.pergunta" rows="2" placeholder="Pergunta (ex.: Tem estacionamento?)" aria-label="Pergunta">${esc(f.pergunta)}</textarea>
        <textarea data-k="faq.${i}.resposta" rows="2" placeholder="Resposta (ex.: Sim, gratuito para alunos)" aria-label="Resposta">${esc(f.resposta)}</textarea>
        ${remover('faq', i, 'pergunta')}
      </div>`).join('') || '<p class="suave">Nenhuma pergunta ainda. Comece pelas 3 mais comuns.</p>'}
    <button type="button" class="btn claro peq" data-add="faq">+ Adicionar pergunta</button>`;
}

// Material da IA: textos da academia que o robô consulta (salvos na hora, fora do formulário)
function passoMaterial() {
  return `<h2>Material da IA</h2>
    <p class="suave">Cole aqui regulamento, grade de aulas, regras de trancamento, o que levar no primeiro dia… O assistente consulta esse material para responder. Cada material é salvo na hora.</p>
    <div data-proprio id="material"><p class="suave">Carregando…</p></div>`;
}
async function ligarMaterial(a, f) {
  const box = $('#material', f);
  const docs = await api('GET', `/api/academias/${a.id}/conhecimento`).catch((e) => { box.innerHTML = `<p class="aviso-caixa erro">${esc(e.message)}</p>`; return null; });
  if (!docs) return;
  const cartao = (d) => `<div class="folha material-doc" data-doc="${d.id || ''}" style="max-width:none;padding:1rem;margin-bottom:.75rem">
      <label class="campo"><span>Título</span><input type="text" data-t value="${esc(d.titulo || '')}" maxlength="120" placeholder="Ex.: Regulamento, Grade de aulas"></label>
      <label class="campo"><span>Texto</span><textarea data-c rows="7" placeholder="Cole o texto aqui">${esc(d.conteudo || '')}</textarea>
        <small>${d.id ? `Salvo ${esc(quando(d.atualizado_em))}` : 'Ainda não salvo'} · até 30.000 caracteres</small></label>
      <div class="botoes"><button type="button" class="btn peq" data-salvar-doc>Salvar material</button>${d.id ? '<button type="button" class="btn neutro peq" data-apagar-doc>Remover</button>' : ''}</div>
    </div>`;
  const desenhar = (lista) => {
    box.innerHTML = (lista.length ? lista.map(cartao).join('') : '<p class="suave">Nenhum material ainda. Sem material, o assistente usa só Dados, Planos e Perguntas.</p>')
      + (lista.length < 20 ? '<button type="button" class="btn claro peq" id="bt-novo-doc">+ Adicionar material</button>' : '');
    $('#bt-novo-doc', box)?.addEventListener('click', () => { lista.push({ titulo: '', conteudo: '' }); desenhar(lista); $$('[data-t]', box).pop()?.focus(); });
    $$('[data-doc]', box).forEach((el, i) => {
      $('[data-salvar-doc]', el).onclick = (e) => comBotao(e.currentTarget, async () => {
        const corpo = { titulo: $('[data-t]', el).value, conteudo: $('[data-c]', el).value };
        const salvo = el.dataset.doc ? await api('PUT', `/api/academias/${a.id}/conhecimento/${el.dataset.doc}`, corpo) : await api('POST', `/api/academias/${a.id}/conhecimento`, corpo);
        lista[i] = salvo; desenhar(lista); toast('Material salvo. O assistente já usa na próxima mensagem.');
      });
      $('[data-apagar-doc]', el)?.addEventListener('click', (e) => comBotao(e.currentTarget, async () => {
        if (!confirm('Remover este material? O assistente deixa de usá-lo.')) return;
        await api('DELETE', `/api/academias/${a.id}/conhecimento/${el.dataset.doc}`);
        lista.splice(i, 1); desenhar(lista); toast('Material removido');
      }));
    });
  };
  desenhar(docs);
}

function passoPersonalidade(c) {
  const p = c.persona || {};
  return `<h2>Personalidade do atendimento</h2>
    <p class="suave">Como o assistente se apresenta e conversa. Quanto mais parecido com a recepção da academia, melhor.</p>
    ${campo('Nome da atendente virtual', 'persona.nome', p.nome, 'maxlength="30" placeholder="Ex.: Bia, Lu, Rafa, Duda"', 'É assim que ela se apresenta e assina no WhatsApp. Deixa a conversa mais natural.')}
    ${area('Mensagem de boas-vindas (opcional)', 'persona.boas_vindas', p.boas_vindas, 'A ideia que o assistente usa no primeiro contato.', 2, 'Bem-vindo à família Força Total! Aqui a gente treina junto 💪')}
    ${escolha('Tom de voz', 'tom', c.tom, [['simpatico', 'Simpático e animado'], ['descontraido', 'Descontraído'], ['formal', 'Profissional']])}
    ${area('Regras da IA (uma por linha, opcional)', 'regras', c.regras || '', 'O assistente obedece sempre. Ex.: não falar valor de personal; não prometer vaga no horário de pico.', 3, 'Não falar valor de personal')}
    ${escolha('Emojis', 'persona.emojis', p.emojis || 'poucos', [['nenhum', 'Nenhum'], ['poucos', 'Poucos'], ['bastante', 'Bastante']])}
    ${escolha('Tamanho das respostas', 'persona.tamanho', p.tamanho || 'curtas', [['curtas', 'Curtas, estilo WhatsApp'], ['medias', 'Mais explicadas']])}
    ${area('Frases e expressões da academia', 'frases', c.frases, 'Ex.: terminar com "Bora treinar? 💪", chamar os alunos de "atleta".', 3)}`;
}

function passoHumano(c) {
  const t = c.transbordo;
  const ck = (k, txt) => `<label class="check"><input type="checkbox" data-k="transbordo.${k}" ${t[k] ? 'checked' : ''}><span>${txt}</span></label>`;
  return `<h2>Quando chamar um atendente</h2>
    <p class="suave">Nesses casos o assistente avisa o cliente, para de responder naquela conversa e ela vai para "Precisa de humano". Cumprimentos como "oi" e "boa tarde" nunca chamam atendente.</p>
    ${ck('desconto', 'Pediu desconto ou quer negociar preço')}
    ${ck('reclamacao', 'Fez uma reclamação')}
    ${ck('cancelamento', 'Falou de cancelamento, cobrança ou boleto')}
    ${ck('pessoa', 'Pediu para falar com uma pessoa')}
    ${ck('desconhecido', 'Perguntou algo específico que não está cadastrado')}
    <label class="campo" style="margin-top:1rem"><span>Outros casos (um por linha)</span>
      <textarea data-extras rows="2" placeholder="Ex.: tem lesão ou problema de saúde">${esc((t.extras || []).join('\n'))}</textarea></label>
    ${escolha('Devolver a conversa ao assistente sozinho depois de', 'devolver_robo_horas', Number(c.devolver_robo_horas) || 0, [[0, 'Nunca'], [2, '2 horas'], [12, '12 horas'], [24, '24 horas']])}
    <hr class="separador">
    <h2>Respostas rápidas</h2>
    <p class="suave">Mensagens prontas para o atendente. Na conversa, digite <kbd>/</kbd> e o nome do atalho (ex.: <b>/preco</b>) e aperte Enter.</p>
    ${c.respostas_rapidas.map((r, i) => `<div class="par atalho">
        <input type="text" data-k="respostas_rapidas.${i}.atalho" value="${esc(r.atalho)}" placeholder="atalho (ex.: preco)" aria-label="Atalho" maxlength="20">
        <textarea data-k="respostas_rapidas.${i}.texto" rows="2" placeholder="Texto que será enviado" aria-label="Texto da resposta">${esc(r.texto)}</textarea>
        ${remover('respostas_rapidas', i, 'resposta rápida')}
      </div>`).join('') || '<p class="suave">Nenhuma ainda. Sugestões: /preco, /endereco, /horario, /pix, /obrigado.</p>'}
    <button type="button" class="btn claro peq" data-add="respostas_rapidas">+ Adicionar resposta rápida</button>`;
}

function passoAgenda(c) {
  const g = c.agenda;
  return `<h2>Agenda</h2><p class="suave">Horários em que o assistente pode marcar. Cada horário recebe 1 pessoa: o sistema nunca marca duas no mesmo horário.</p>
    <div class="campo"><span>O assistente pode agendar</span><div data-tipos>
      ${Object.entries(TIPOS).map(([v, n]) => `<label class="check"><input type="checkbox" value="${v}" ${(g.tipos || []).includes(v) ? 'checked' : ''}><span>${n}</span></label>`).join('')}
    </div></div>
    <div class="campo"><span>Dias da semana</span><div class="opcoes" data-dias>
      ${DIAS.map((d, i) => `<label><input type="checkbox" value="${i}" ${(g.dias || []).includes(i) ? 'checked' : ''}><span>${d}</span></label>`).join('')}
    </div></div>
    <div class="linha">
      <label class="campo"><span>Primeiro horário</span><input type="number" min="0" max="23" data-k="agenda.inicio" value="${esc(g.inicio)}"><small>hora cheia, ex.: 6</small></label>
      <label class="campo"><span>Último horário termina às</span><input type="number" min="1" max="24" data-k="agenda.fim" value="${esc(g.fim)}"><small>ex.: 21</small></label>
      <label class="campo"><span>Duração (min)</span><input type="number" min="15" max="240" step="5" data-k="agenda.duracao" value="${esc(g.duracao)}"></label>
      <label class="campo"><span>Antecedência mínima (min)</span><input type="number" min="0" max="1440" step="15" data-k="agenda.antecedencia_min" value="${esc(g.antecedencia_min)}"></label>
    </div>
    <label class="check" style="margin-top:.75rem"><input type="checkbox" data-k="agenda.confirmar_equipe" ${g.confirmar_equipe ? 'checked' : ''}><span><b>Confirmar cada horário com a equipe antes de marcar</b><br><small class="suave">O assistente responde "só um minutinho, vou conferir na agenda" e o pedido aparece no painel com os botões: tem vaga com personal, tem vaga sem personal ou não tem vaga. O cliente recebe a resposta na hora.</small></span></label>
    <label class="check"><input type="checkbox" data-k="agenda.remarcar" ${g.remarcar ? 'checked' : ''}><span><b>Remarcar em vez de acumular</b><br><small class="suave">Se o cliente marcar de novo o mesmo tipo de aula, o horário anterior é liberado automaticamente. Desligado: o cliente pode ficar com mais de um horário.</small></span></label>
    <hr class="separador">
    <h2>Lembretes automáticos</h2>
    <p class="suave">O assistente manda sozinho, pelo WhatsApp da academia. Reduz falta na aula experimental.</p>
    <label class="check"><input type="checkbox" data-k="lembretes.ativo" ${c.lembretes?.ativo ? 'checked' : ''}><span><b>Ligar lembretes</b></span></label>
    <div style="padding-left:1.7rem">
      <label class="check"><input type="checkbox" data-k="lembretes.h24" ${c.lembretes?.h24 !== false ? 'checked' : ''}><span>1 dia antes <small class="suave">(só para quem marcou com mais de 1 dia de antecedência)</small></span></label>
      <label class="check"><input type="checkbox" data-k="lembretes.h2" ${c.lembretes?.h2 !== false ? 'checked' : ''}><span>2 horas antes</span></label>
      <label class="check"><input type="checkbox" data-k="lembretes.pos" ${c.lembretes?.pos !== false ? 'checked' : ''}><span>Depois da aula: "Como foi?" e convite para os planos</span></label>
    </div>
    <label class="check" style="margin-top:.75rem"><input type="checkbox" data-k="followup.ativo" ${c.followup?.ativo ? 'checked' : ''}><span><b>Chamar de volta quem parou de responder</b><br><small class="suave">Se o aluno some depois da resposta da academia, o assistente manda 3 mensagens curtas: 1 dia, 3 dias e 7 dias depois. Para na hora em que ele responde, marca aula ou pede SAIR. Só das 9h às 20h.</small></span></label>`;
}

function passoIntegracoes(c) {
  return `<h2>Integrações <span class="pilula">só administrador</span></h2>
    <p class="suave">O parceiro não vê esta tela.</p>
    ${campo('Chave própria da IA de conversa', 'gemini_key', c.gemini_key || '', 'autocomplete="off" spellcheck="false"', 'Vazio = usa a chave da MeuZapi.')}
    ${campo('Webhook de eventos', 'webhook_url', c.webhook_url || '', 'type="url" placeholder="https://..."', 'Recebe agendou, matriculou e precisa_humano.')}`;
}

// ---------- Nota fiscal da mensalidade (admin) ----------
const NF_STATUS = { issued: 'Emitida', rejected: 'Recusada', pending: 'Aguardando governo', unknown: 'Aguardando governo', canceled: 'Cancelada', replaced: 'Substituída' };
async function telaNotas(a, el) {
  let d;
  try { d = await api('GET', `/api/academias/${a.id}/notas`); } catch (e) { el.innerHTML = `<p class="suave">${esc(e.message)}</p>`; return; }
  const t = d.cobranca.tomador || {};
  const hoje = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }).slice(0, 7);
  el.innerHTML = `
    ${d.ligado ? '' : '<p class="suave peq-txt">O emissor ainda não está ligado (falta a conta Cloudflare e o certificado A1). Dá para deixar os dados de cobrança salvos.</p>'}
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:0 .75rem">
      <label class="campo"><span>CPF ou CNPJ do cliente</span><input id="nf-doc" inputmode="numeric" value="${esc(t.documento || '')}"></label>
      <label class="campo"><span>Nome ou razão social</span><input id="nf-nome" value="${esc(t.nome || a.nome)}"></label>
      <label class="campo"><span>E-mail para a nota (opcional)</span><input id="nf-email" type="email" value="${esc(t.email || '')}"></label>
      <label class="campo"><span>Valor (R$)</span><input id="nf-valor" inputmode="decimal" value="${esc(String(d.cobranca.valor || 97).replace('.', ','))}"></label>
      <label class="campo"><span>Mês da mensalidade</span><input id="nf-mes" type="month" max="${hoje}" value="${hoje}"></label>
    </div>
    <button class="btn" id="nf-emitir">${d.ligado ? 'Emitir nota' : 'Salvar dados de cobrança'}</button>
    ${d.notas.length ? `<div style="overflow-x:auto;margin-top:1rem"><table><thead><tr><th>Mês</th><th>Valor</th><th>Situação</th><th></th></tr></thead><tbody>
      ${d.notas.map((n) => `<tr><td>${esc(String(n.competencia).slice(0, 7).split('-').reverse().join('/'))}</td>
        <td>R$ ${(n.valor_centavos / 100).toFixed(2).replace('.', ',')}</td>
        <td><span class="pilula ${n.status === 'issued' ? 'ativa' : n.status === 'rejected' ? 'suspensa' : 'configurando'}">${NF_STATUS[n.status] || esc(n.status)}</span>${n.numero ? ` nº ${esc(n.numero)}` : ''}</td>
        <td>${n.links?.pdf ? `<a href="${esc(n.links.pdf)}" target="_blank" rel="noopener">PDF</a>` : n.erros ? `<span class="suave peq-txt">${esc((n.erros[0]?.message || n.erros[0]?.descricao || 'Veja o erro no emissor').toString().slice(0, 120))}</span>` : ''}</td></tr>`).join('')}
    </tbody></table></div>` : ''}`;
  $('#nf-emitir', el).onclick = (ev) => comBotao(ev.currentTarget, async () => {
    const corpo = { tomador: { documento: $('#nf-doc', el).value, nome: $('#nf-nome', el).value, email: $('#nf-email', el).value }, valor: $('#nf-valor', el).value, mes: $('#nf-mes', el).value };
    if (d.ligado && !confirm(`Emitir a nota de R$ ${corpo.valor} (${corpo.mes.split('-').reverse().join('/')}) para ${corpo.tomador.nome}? Nota emitida tem valor fiscal.`)) return;
    try {
      const n = await api('POST', `/api/academias/${a.id}/notas`, corpo);
      toast(n.status === 'issued' ? 'Nota emitida' : 'O governo ainda não respondeu. Tente de novo em alguns minutos.');
    } catch (e) {
      if (e.status !== 503) throw e;
      toast('Dados de cobrança salvos');
    }
    await telaNotas(a, el);
  });
}

// ---------- WhatsApp ----------
async function telaWhatsApp(a, C) {
  C.innerHTML = `<div class="folha"><h2>WhatsApp da academia</h2>
      <div class="estado" id="estado"><span class="bolinha"></span><span>Verificando…</span></div>
      <div id="area-qr"></div>
      <div class="botoes" id="botoes-zap"></div>
    </div>
    <div class="folha"><h2>Assistente</h2>
      <p>${a.status === 'ativa' ? 'O assistente está <b>ligado</b> e responde as mensagens que chegam.' : a.status === 'suspensa' ? 'A academia está <b>suspensa</b>: as mensagens chegam no painel, mas o assistente não responde.' : 'O assistente ainda está <b>desligado</b>. Configure, teste e ligue quando estiver pronto.'}</p>
      ${a.status === 'ativa' ? '<button class="btn perigo" data-status="suspensa">Desligar assistente</button>' : '<button class="btn" data-status="ativa">Ligar assistente</button>'}
    </div>`;
  $$('[data-status]', C).forEach((b) => (b.onclick = () => comBotao(b, async () => {
    if (b.dataset.status === 'suspensa' && !confirm('Desligar o assistente desta academia? As conversas ficam guardadas e dá para religar depois.')) return;
    await api('POST', `/api/academias/${a.id}/status`, { status: b.dataset.status });
    toast(b.dataset.status === 'ativa' ? 'Assistente ligado' : 'Assistente desligado');
    await carregarAcademias();
    rotear();
  })));

  let timer = null, tentativas = 0;
  const NOMES = { open: 'Conectado', connecting: 'Aguardando leitura do QR Code', qrcode: 'Aguardando leitura do QR Code', gerando: 'Gerando QR Code…', close: 'Desconectado', nao_criada: 'Ainda não conectado', servidor_indisponivel: 'Servidor do WhatsApp fora do ar', desconhecido: 'Verificando…' };
  const desenharEstado = (estado) => {
    $('#estado', C).innerHTML = `<span class="bolinha ${estado}"></span><span>${NOMES[estado] || esc(estado)}</span>`;
    const bt = $('#botoes-zap', C);
    if (estado === 'open') {
      $('#area-qr', C).innerHTML = '<div class="aviso-caixa ok">WhatsApp conectado. As mensagens deste número aparecem em Atendimentos.</div>';
      bt.innerHTML = EU.papel === 'admin' ? '<button class="btn neutro" id="bt-desc">Desconectar este número</button>' : '<p class="suave peq-txt">Para trocar ou desconectar o número, fale com o suporte da MeuZapi.</p>';
      $('#bt-desc', C)?.addEventListener('click', (e) => comBotao(e.currentTarget, async () => {
        if (!confirm('Desconectar o WhatsApp? O assistente para de receber mensagens até ler o QR Code de novo.')) return;
        await api('POST', `/api/academias/${a.id}/whatsapp/desconectar`);
        verificar();
      }));
    } else if (estado === 'servidor_indisponivel') {
      $('#area-qr', C).innerHTML = '<div class="aviso-caixa erro">Não foi possível falar com o servidor do WhatsApp. Tente de novo em alguns minutos ou avise o administrador da MeuZapi.</div>';
      bt.innerHTML = '<button class="btn neutro" id="bt-tentar">Tentar de novo</button>';
      $('#bt-tentar', C).onclick = verificar;
    } else if (!['qrcode', 'gerando'].includes(estado)) {
      $('#area-qr', C).innerHTML = `<ol class="instrucoes">
          <li>Use um <b>chip só da academia</b>. O WhatsApp pode bloquear números com atendimento automático.</li>
          <li>Clique em <b>Conectar WhatsApp</b> e aguarde o QR Code.</li>
          <li>No celular da academia: WhatsApp → <b>Aparelhos conectados</b> → <b>Conectar um aparelho</b> → aponte para o QR Code.</li>
        </ol>`;
      bt.innerHTML = '<button class="btn" id="bt-con">Conectar WhatsApp</button>';
      $('#bt-con', C).onclick = (e) => comBotao(e.currentTarget, conectar);
    }
  };
  const conectar = async () => {
    const r = await api('POST', `/api/academias/${a.id}/whatsapp/conectar`);
    if (r.estado === 'open') return desenharEstado('open');
    desenharEstado(r.estado);
    $('#area-qr', C).innerHTML = r.qrcode
      ? `<p>Leia com o celular da academia: WhatsApp → Aparelhos conectados → Conectar um aparelho.</p><div class="qr"><img src="${esc(r.qrcode)}" alt="QR Code para conectar o WhatsApp"></div>${r.codigo_pareamento ? `<p class="suave">Ou use o código: <b>${esc(r.codigo_pareamento)}</b></p>` : ''}<p class="suave peq-txt">O QR Code muda a cada 40 segundos e esta tela atualiza sozinha.</p>`
      : '<p class="suave">Gerando QR Code…</p>';
    $('#botoes-zap', C).innerHTML = '';
    agendar(r.estado === 'gerando' ? 2000 : 4000, true);
  };
  const verificar = async () => {
    try { const r = await api('GET', `/api/academias/${a.id}/whatsapp`); desenharEstado(r.estado); } catch { desenharEstado('servidor_indisponivel'); }
  };
  const agendar = (ms, comQr) => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      if (!vivoZap) return;
      const r = await api('GET', `/api/academias/${a.id}/whatsapp`).catch(() => ({}));
      if (!vivoZap) return;
      if (r.estado === 'open') { desenharEstado('open'); toast('WhatsApp conectado!'); carregarAcademias(); return; }
      tentativas++;
      if (comQr && tentativas >= 30) return desenharEstado('close');
      if (comQr && tentativas % 10 === 0) return conectar();
      agendar(4000, comQr);
    }, ms);
  };
  let vivoZap = true;
  pararTela = () => { vivoZap = false; clearTimeout(timer); };
  verificar();
}

// ---------- Testar robô ----------
async function telaTestar(a, C) {
  const conversa = [];
  C.innerHTML = `<div style="max-width:880px;margin:0 auto">
    <p class="suave">Converse como se fosse um cliente. Nada é gravado e nada vai para o WhatsApp. Embaixo de cada resposta aparece o que o assistente decidiu e por quê.</p>
    <div class="chat" style="border-radius:var(--raio);overflow:hidden;border:1px solid var(--linha);height:min(640px,calc(100vh - 230px))">
      <div class="cab"><div class="avatar peq">${iniciais(a.nome)}</div><div><b>${esc(a.config?.persona?.nome || a.nome)}</b><div class="suave peq-txt">conversa de teste</div></div>
        <div class="acoes"><button class="btn neutro peq" id="bt-limpar">Recomeçar</button></div></div>
      <div class="msgs" id="msgs"><div class="sistema">Escolha um exemplo abaixo ou escreva como se fosse o cliente.</div></div>
      <div class="sugestoes">${['Boa tarde!', 'Quanto custa?', 'Quero agendar uma aula experimental', 'Tem desconto pra pagar à vista?'].map((s) => `<button type="button">${s}</button>`).join('')}</div>
      <div id="comp"></div>
    </div></div>`;
  const msgs = $('#msgs', C);
  const add = (html) => { msgs.insertAdjacentHTML('beforeend', html); msgs.scrollTop = msgs.scrollHeight; };
  const enviar = async (texto) => {
    conversa.push({ direcao: 'entrada', texto });
    add(`<div class="balao meu">${esc(texto)}<span class="hora">${hora(Date.now())}</span></div><div class="digitando" id="dig">digitando…</div>`);
    try {
      const r = await api('POST', `/api/academias/${a.id}/testar`, { historico: conversa });
      conversa.push({ direcao: 'saida', texto: r.resposta });
      $('#dig', C)?.remove();
      add(`<div class="balao dele">${esc(r.resposta)}<span class="hora">${hora(Date.now())}</span></div>
        <div class="porque esq ${r.acao}"><b>${ACOES[r.acao]}</b><span>${esc(r.motivo || '')}</span></div>
        ${r.observacao ? `<div class="sistema">${esc(r.observacao)}</div>` : ''}
        ${r.simulado && conversa.length === 2 ? '<div class="sistema">IA em modo simulado (só o administrador vê este aviso).</div>' : ''}`);
    } catch (err) {
      $('#dig', C)?.remove();
      conversa.pop();
      add(`<div class="sistema" style="color:var(--alerta)">${esc(err.message)}</div>`);
    }
  };
  const comp = compositor($('#comp', C), { placeholder: 'Escreva como se fosse o cliente (Enter envia)', aoEnviar: enviar });
  $$('.sugestoes button', C).forEach((b) => (b.onclick = () => enviar(b.textContent)));
  $('#bt-limpar', C).onclick = () => { conversa.length = 0; msgs.innerHTML = '<div class="sistema">Conversa reiniciada.</div>'; comp.focar(); };
  comp.focar();
}

// ---------- Atendimentos (CRM) ----------
async function telaAtendimentos(a, C, leadInicial) {
  const rapidas = a.config?.respostas_rapidas || [];
  let vivo = true;
  const st = { leads: [], filtro: 'todos', busca: '', modo: 'fila', sel: leadInicial ? Number(leadInicial) : null, lead: null };
  const FILTROS = [['todos', 'Todas'], ['humano', 'Precisa de humano'], ['minhas', 'Minhas'], ['robo', 'Com o assistente'], ['agendado', 'Agendados'], ['ganho', 'Matriculados']];
  const passa = (l) => {
    if (st.filtro === 'humano' && l.etapa !== 'humano') return false;
    if (st.filtro === 'minhas' && l.atendente_id !== EU.id) return false;
    if (st.etiqueta && !(l.etiquetas || []).includes(st.etiqueta)) return false;
    if (st.filtro === 'robo' && !l.bot_ativo) return false;
    if (st.filtro === 'agendado' && !(l.etapa === 'agendado' || l.proximo_agendamento)) return false;
    if (st.filtro === 'ganho' && l.etapa !== 'ganho') return false;
    if (st.busca) { const b = st.busca; return (l.nome || '').toLowerCase().includes(b) || String(l.telefone).includes(b.replace(/\D/g, '') || '§') || (l.ultima_mensagem || '').toLowerCase().includes(b) || (l.etiquetas || []).some((e) => e.toLowerCase().includes(b)); }
    return true;
  };
  const visiveis = () => st.leads.filter(passa).sort((x, y) => (y.etapa === 'humano') - (x.etapa === 'humano') || new Date(y.atualizado_em) - new Date(x.atualizado_em));

  C.innerHTML = `<div class="crm" id="crm">
      <section class="fila" aria-label="Conversas">
        <div class="ferramentas">
          <div class="linha" style="flex-wrap:nowrap;align-items:center"><input type="search" id="busca-conversa" placeholder="Buscar nome, telefone ou mensagem (F)" aria-label="Buscar conversa">
            <button class="icone" id="bt-modo" title="Ver como funil" aria-label="Alternar entre fila e funil" style="flex:none"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M3 4h5v16H3zM10 4h5v10h-5zM17 4h4v6h-4z"/></svg></button></div>
          <div class="filtros" id="filtros"></div>
        </div>
        <div class="lista" id="lista-leads"></div>
        <div class="rodape-lateral"><span class="suave peq-txt" id="contagem"></span><a class="peq-txt" href="/api/academias/${a.id}/exportar.csv">Baixar planilha</a></div>
      </section>
      <div id="area-conversa" style="display:contents"></div>
    </div>`;
  const crm = $('#crm', C);

  const desenharFiltros = () => {
    const n = (f) => st.leads.filter((l) => (f === 'humano' ? l.etapa === 'humano' : false)).length;
    $('#filtros', C).innerHTML = (st.etiqueta ? `<button class="sel" data-limpar-etq title="Tirar filtro">${esc(st.etiqueta)} ✕</button>` : '') + FILTROS.map(([k, t]) => `<button class="${st.filtro === k ? 'sel' : ''}" data-f="${k}">${t}${k === 'humano' && n('humano') ? `<span class="contador alerta">${n('humano')}</span>` : ''}</button>`).join('');
    $$('[data-f]', C).forEach((b) => (b.onclick = () => { st.filtro = b.dataset.f; desenharFiltros(); desenharFila(); }));
    $('[data-limpar-etq]', C)?.addEventListener('click', () => { st.etiqueta = null; desenharFiltros(); desenharFila(); });
  };

  const desenharFila = () => {
    const vs = visiveis();
    $('#contagem', C).textContent = `${vs.length} de ${st.leads.length} conversas`;
    $('#lista-leads', C).innerHTML = vs.length ? vs.map((l) => `
      <div class="item ${l.id === st.sel ? 'sel' : ''}" data-lead="${l.id}" tabindex="-1">
        <div class="avatar peq" ${l.etapa === 'humano' ? 'style="background:var(--alerta)"' : ''}>${iniciais(l.nome || '?')}</div>
        <div class="meio"><div class="titulo"><span>${esc(l.nome || telefone(l.telefone))}</span><time>${quando(l.atualizado_em)}</time></div>
          <div class="sub">${esc(l.ultima_mensagem || '')}</div>
          <div class="robo suave">${l.etapa === 'humano' ? '<span class="pilula humano">precisa de humano</span>' : l.bot_ativo ? '🤖 assistente' : '🙋 atendente'}${l.proximo_agendamento ? ` · 📅 ${dataHora(l.proximo_agendamento)}` : ''}${l.atendente_nome ? ` · 👤 ${esc(l.atendente_nome.split(' ')[0])}` : ''}</div>
          ${(l.etiquetas || []).length ? `<div class="etqs">${l.etiquetas.map((e) => `<span class="etq">${esc(e)}</span>`).join('')}</div>` : ''}</div>
      </div>`).join('') : `<div class="vazio"><p>${st.leads.length ? 'Nenhuma conversa neste filtro.' : a.status !== 'ativa' ? 'Conecte o WhatsApp e ligue o assistente para começar a receber mensagens.' : 'Quando alguém mandar mensagem, a conversa aparece aqui.'}</p></div>`;
    $$('[data-lead]', C).forEach((el) => (el.onclick = () => abrir(Number(el.dataset.lead))));
  };

  const desenharFunil = () => {
    crm.className = 'crm';
    crm.innerHTML = `<div class="funil">${ETAPAS.map(([k, n]) => {
      const doEtapa = st.leads.filter((l) => l.etapa === k);
      return `<section class="coluna" data-etapa="${k}"><h3>${n}<span class="contador ${k === 'humano' && doEtapa.length ? 'alerta' : ''}">${doEtapa.length}</span></h3>
        <div class="lista">${doEtapa.map((l) => `<div class="item" data-lead="${l.id}"><div class="avatar peq">${iniciais(l.nome || '?')}</div><div class="meio"><div class="titulo"><span>${esc(l.nome || telefone(l.telefone))}</span></div><div class="sub">${esc(l.ultima_mensagem || '')}</div></div></div>`).join('')}</div></section>`;
    }).join('')}</div>`;
    crm.style.display = 'block';
    crm.insertAdjacentHTML('afterbegin', '<div style="padding:1rem 1.25rem 0"><button class="btn neutro peq" id="bt-voltar-fila">← Voltar para a fila de conversas</button></div>');
    $('#bt-voltar-fila', C).onclick = () => { history.replaceState(null, '', `#/a/${a.id}/atendimentos${st.sel ? `/${st.sel}` : ''}`); rotear(); };
    $$('[data-lead]', C).forEach((el) => (el.onclick = () => { history.replaceState(null, '', `#/a/${a.id}/atendimentos/${el.dataset.lead}`); rotear(); }));
  };

  // Conversa + ficha do contato
  let comp = null;
  const desenharConversa = (manterRascunho) => {
    const area = $('#area-conversa', C);
    const l = st.lead;
    if (!l) {
      crm.className = 'crm sem-ficha';
      area.innerHTML = `<div class="sem-conversa"><div><svg width="56" height="56" viewBox="0 0 24 24" fill="currentColor" opacity=".35"><path d="M12 2C6.5 2 2 6 2 11c0 2.6 1.2 4.9 3.2 6.5L4 22l4.8-2.3c1 .3 2.1.4 3.2.4 5.5 0 10-4 10-9S17.5 2 12 2z"/></svg>
        <h2 style="margin-top:.5rem">Escolha uma conversa</h2><p>Use <kbd>J</kbd> <kbd>K</kbd> para navegar, <kbd>H</kbd> para ver quem precisa de atendente e <kbd>?</kbd> para todos os atalhos.</p></div></div>`;
      return;
    }
    const rascunho = manterRascunho && comp ? comp.ta.value : '';
    crm.className = `crm com-conversa${crm.classList.contains('ficha-aberta') ? ' ficha-aberta' : ''}`;
    const linhas = [];
    let diaAnt = '';
    for (const m of l.mensagens) {
      const d = chaveDia(m.criado_em);
      if (d !== diaAnt) { linhas.push(`<div class="dia">${d === chaveDia(Date.now()) ? 'Hoje' : esc(diaLongo(m.criado_em))}</div>`); diaAnt = d; }
      if (m.autor === 'sistema') { linhas.push(`<div class="sistema">${esc(m.texto)}</div>`); continue; }
      const cls = m.direcao === 'entrada' ? 'dele' : m.autor === 'humano' ? 'humano' : 'meu';
      linhas.push(`<div class="balao ${cls}">${m.autor === 'humano' ? '<span class="autor">Atendente</span>' : ''}${esc(m.texto)}<span class="hora">${m.enviando ? 'enviando…' : hora(m.criado_em)}${m.incerto ? ' · ⚠ envio não confirmado' : ''}</span></div>`);
      if (m.autor === 'ia' && m.acao) linhas.push(`<div class="porque ${m.acao}"><b>${ACOES[m.acao] || esc(m.acao)}</b><span>${esc(m.motivo || '')}</span></div>`);
    }
    const ag = l.agendamentos.filter((g) => g.status === 'confirmado');
    area.innerHTML = `
      <section class="chat" aria-label="Conversa">
        <div class="cab">
          <button class="icone voltar" id="bt-fechar-conv" aria-label="Voltar para a lista" style="display:grid">←</button>
          <div class="avatar peq">${iniciais(l.nome || '?')}</div>
          <div class="quem-cab"><b>${esc(l.nome || 'Sem nome')}</b><div class="suave peq-txt">${esc(telefone(l.telefone))} · ${esc(NOME_ETAPA[l.etapa] || l.etapa)}</div></div>
          <div class="acoes">
            ${l.bot_ativo ? '<button class="btn neutro peq" data-robo="false" title="Pausar assistente (P)">⏸<span class="rot"> Pausar assistente</span></button>' : '<button class="btn peq" data-robo="true" title="Devolver ao assistente (P)">🤖<span class="rot"> Devolver ao assistente</span></button>'}
            <button class="icone" id="bt-ficha" title="Ficha do contato" aria-label="Ficha do contato"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4zm0 2c-2.7 0-8 1.3-8 4v2h16v-2c0-2.7-5.3-4-8-4z"/></svg></button>
          </div>
        </div>
        ${l.resumo_equipe && !l.bot_ativo ? `<div class="resumo-equipe"><b>📝 Resumo para a equipe</b><span>${esc(l.resumo_equipe)}</span></div>` : ''}
        ${(l.consultas || []).map((k) => cartaoConsulta(k, false)).join('')}
        <div class="msgs" id="msgs">${linhas.join('')}</div>
        <div id="comp"></div>
      </section>
      <aside class="ficha" aria-label="Ficha do contato">
        <div class="topo-ficha"><div class="avatar">${iniciais(l.nome || '?')}</div>
          <input type="text" id="f-nome" value="${esc(l.nome || '')}" placeholder="Nome" aria-label="Nome" style="text-align:center;font-weight:700;border-color:transparent">
          <div class="suave peq-txt">${esc(telefone(l.telefone))}</div></div>
        <h3>Etapa</h3>
        <select id="sel-etapa" aria-label="Etapa do funil (E)">${ETAPAS.map(([k, n]) => `<option value="${k}" ${l.etapa === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <div class="acoes-rapidas" style="margin-top:.5rem">
          <button class="btn peq" data-etapa="ganho" title="M">🎉 Matriculado</button>
          <button class="btn neutro peq" data-etapa="perdido" title="X">Perdido</button>
        </div>
        <h3>Responsável</h3>
        <select id="sel-atendente" aria-label="Responsável pela conversa"><option value="">Ninguém</option>${(st.atendentes || []).map((p) => `<option value="${p.id}" ${l.atendente_id === p.id ? 'selected' : ''}>${esc(p.nome)}${p.id === EU.id ? ' (eu)' : ''}</option>`).join('')}</select>
        <h3>Etiquetas</h3>
        <div class="etqs ficha-etqs">${(l.etiquetas || []).map((e) => `<span class="etq"><button type="button" class="etq-filtro" data-etq="${esc(e)}" title="Ver contatos com esta etiqueta">${esc(e)}</button><button type="button" class="etq-x" data-tirar="${esc(e)}" aria-label="Tirar etiqueta ${esc(e)}">×</button></span>`).join('')}</div>
        <input type="text" id="f-etiqueta" list="lista-etiquetas" maxlength="24" placeholder="Nova etiqueta + Enter" aria-label="Adicionar etiqueta">
        <datalist id="lista-etiquetas">${[...new Set(st.leads.flatMap((x) => x.etiquetas || []))].map((e) => `<option value="${esc(e)}">`).join('')}</datalist>
        <h3>Objetivo</h3>
        <input type="text" id="f-objetivo" value="${esc(l.objetivo || '')}" placeholder="Ex.: emagrecer" aria-label="Objetivo">
        <h3>Agendamentos</h3>
        ${ag.length ? ag.map((g) => `<div class="sistema" style="text-align:left;margin-bottom:.3rem">📅 ${TIPOS[g.tipo]}<br><b>${dataHora(g.inicio)}</b></div>`).join('') : '<p class="suave peq-txt">Nenhum agendamento.</p>'}
        <h3>Notas <span class="suave">(N)</span></h3>
        <textarea id="f-notas" placeholder="Anotações do atendente sobre este contato">${esc(l.notas || '')}</textarea>
        <p class="suave peq-txt" id="notas-status"></p>
        ${l.nao_contatar ? '<p class="suave peq-txt">🔕 Pediu para não receber lembretes.</p>' : ''}
        <h3>Dados do contato (LGPD)</h3>
        <div style="display:flex;gap:.4rem;flex-wrap:wrap">
          <a class="btn neutro peq" href="/api/academias/${a.id}/leads/${l.id}/exportar" download>Baixar dados</a>
          <button type="button" class="btn neutro peq" id="bt-apagar-contato" style="color:var(--alerta)">Apagar contato</button>
        </div>
      </aside>`;
    const msgs = $('#msgs', area);
    msgs.scrollTop = msgs.scrollHeight;
    ligarConsultas(area, a, async () => { await carregarLead(true); recarregar(); });
    comp = compositor($('#comp', area), {
      placeholder: rapidas.length ? 'Mensagem  ·  "/" respostas rápidas' : 'Mensagem (o assistente pausa nesta conversa)',
      rapidas,
      chave: `mz-rasc-${a.id}-${l.id}`,
      aoEnviar: async (texto) => {
        // Aparece na hora como "enviando…"; confirma (ou desfaz) quando o WhatsApp responder
        const temp = { direcao: 'saida', autor: 'humano', texto, criado_em: new Date().toISOString(), enviando: true };
        l.mensagens.push(temp); desenharConversa(false);
        const id_envio = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        try {
          await api('POST', `/api/academias/${a.id}/leads/${l.id}/enviar`, { texto, id_envio });
        } catch (e) {
          if (e.status === 504) { e.naoDevolver = true; await carregarLead(true).catch(() => {}); recarregar(); throw e; } // envio não confirmado
          l.mensagens = l.mensagens.filter((m) => m !== temp); desenharConversa(false); comp?.preencher(texto);
          throw e;
        }
        await carregarLead(true); recarregar();
        comp?.focar();
      },
    });
    if (rascunho) comp.preencher(rascunho);
    $('#bt-fechar-conv', area).onclick = () => { st.sel = null; st.lead = null; conversaAberta = null; desenharConversa(); desenharFila(); history.replaceState(null, '', `#/a/${a.id}/atendimentos`); };
    $('#bt-ficha', area).onclick = () => crm.classList.toggle('ficha-aberta');
    $('#bt-apagar-contato', area).onclick = (e) => {
      if (!confirm('Apagar este contato e toda a conversa dele? Não dá para desfazer.')) return;
      comBotao(e.currentTarget, async () => {
        await api('DELETE', `/api/academias/${a.id}/leads/${l.id}`);
        st.sel = null; st.lead = null; conversaAberta = null; desenharConversa(); toast('Contato apagado'); recarregar();
        history.replaceState(null, '', `#/a/${a.id}/atendimentos`);
      });
    };
    $$('[data-robo]', area).forEach((b) => (b.onclick = () => alternarRobo(b)));
    $$('[data-etapa]', area).forEach((b) => (b.onclick = () => mudarEtapa(b.dataset.etapa, b)));
    $('#sel-etapa', area).onchange = (e) => mudarEtapa(e.target.value);
    const salvarCampo = (campoNome, valor) => api('PATCH', `/api/academias/${a.id}/leads/${l.id}`, { [campoNome]: valor }).then((r) => { Object.assign(l, r); recarregar(); }, (e) => toast(e.message, true));
    $('#sel-atendente', area).onchange = (e) => salvarCampo('atendente_id', e.target.value ? Number(e.target.value) : null).then(() => { toast(e.target.value ? 'Conversa atribuída' : 'Atribuição removida'); carregarLead(true); });
    const salvarEtiquetas = (lista) => salvarCampo('etiquetas', lista).then(() => desenharConversa(true));
    $('#f-etiqueta', area).onkeydown = (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const v = e.target.value.trim();
      if (v && !(l.etiquetas || []).includes(v)) salvarEtiquetas([...(l.etiquetas || []), v]).then(() => $('#f-etiqueta', C)?.focus());
      e.target.value = '';
    };
    $$('[data-tirar]', area).forEach((b) => (b.onclick = () => salvarEtiquetas((l.etiquetas || []).filter((x) => x !== b.dataset.tirar))));
    $$('[data-etq]', area).forEach((b) => (b.onclick = () => { st.etiqueta = b.dataset.etq; st.filtro = 'todos'; desenharFiltros(); desenharFila(); }));
    $('#f-nome', area).onchange = (e) => salvarCampo('nome', e.target.value.trim()).then(() => toast('Nome salvo'));
    $('#f-objetivo', area).onchange = (e) => salvarCampo('objetivo', e.target.value.trim()).then(() => toast('Objetivo salvo'));
    let tNotas;
    $('#f-notas', area).oninput = (e) => {
      $('#notas-status', area).textContent = 'Salvando…';
      clearTimeout(tNotas);
      tNotas = setTimeout(() => salvarCampo('notas', e.target.value).then(() => ($('#notas-status', area).textContent = 'Nota salva')), 700);
    };
  };

  const carregarLead = async (manterRascunho) => {
    if (!st.sel) { st.lead = null; conversaAberta = null; return desenharConversa(); }
    const pedido = st.sel;
    conversaAberta = null;
    const lead = await api('GET', `/api/academias/${a.id}/leads/${pedido}`);
    if (!vivo || st.sel !== pedido) return; // usuário já foi para outra conversa ou tela
    st.lead = lead;
    conversaAberta = { academia: a.id, lead: pedido };
    desenharConversa(manterRascunho);
  };
  const abrir = async (id) => {
    st.sel = id;
    history.replaceState(null, '', `#/a/${a.id}/atendimentos/${id}`);
    desenharFila();
    await carregarLead().catch((e) => toast(e.message, true));
  };
  const alternarRobo = async (b) => comBotao(b, async () => {
    const ligar = !st.lead.bot_ativo;
    const r = await api('PATCH', `/api/academias/${a.id}/leads/${st.lead.id}`, { bot_ativo: ligar });
    toast(!ligar ? 'Assistente pausado nesta conversa' : r.respondeu ? 'Assistente de volta: já respondeu o que o cliente mandou' : 'Conversa devolvida ao assistente');
    await carregarLead(true); recarregar();
  });
  const mudarEtapa = async (etapa, b) => comBotao(b, async () => {
    await api('PATCH', `/api/academias/${a.id}/leads/${st.lead.id}`, { etapa });
    toast(`Marcado como ${NOME_ETAPA[etapa]}`);
    await carregarLead(true); recarregar();
  });
  const recarregar = async () => {
    st.leads = await api('GET', `/api/academias/${a.id}/leads`);
    if (st.modo === 'fila') { desenharFiltros(); desenharFila(); }
    carregarAcademias().catch(() => {});
  };

  $('#busca-conversa', C).oninput = (e) => { st.busca = e.target.value.trim().toLowerCase(); desenharFila(); };
  $('#busca-conversa', C).onkeydown = (e) => { if (e.key === 'Enter') { const p = visiveis()[0]; if (p) { abrir(p.id); e.target.blur(); } } };
  $('#bt-modo', C).onclick = () => { st.modo = 'funil'; desenharFunil(); };

  // Atalhos do atendente
  const teclas = (e) => {
    if (digitando() || e.ctrlKey || e.metaKey || e.altKey || $('#dialogo').open || st.modo !== 'fila') return;
    const vs = visiveis();
    const i = vs.findIndex((l) => l.id === st.sel);
    const k = e.key.toLowerCase();
    if (k === 'j' || e.key === 'ArrowDown') { e.preventDefault(); const p = vs[Math.min(i + 1, vs.length - 1)]; if (p) abrir(p.id); }
    else if (k === 'k' || e.key === 'ArrowUp') { e.preventDefault(); const p = vs[Math.max(i - 1, 0)]; if (p) abrir(p.id); }
    else if ((k === 'r' || e.key === 'Enter') && st.lead && !e.target.closest('button, a, select, summary')) { e.preventDefault(); comp?.focar(); }
    else if (k === 'p' && st.lead) { e.preventDefault(); alternarRobo($('[data-robo]', C)); }
    else if (k === 'm' && st.lead) { e.preventDefault(); mudarEtapa('ganho'); }
    else if (k === 'x' && st.lead) { e.preventDefault(); mudarEtapa('perdido'); }
    else if (k === 'n' && st.lead) { e.preventDefault(); crm.classList.add('ficha-aberta'); $('#f-notas', C)?.focus(); }
    else if (k === 'e' && st.lead) { e.preventDefault(); $('#sel-etapa', C)?.focus(); }
    else if (k === 'h') { e.preventDefault(); st.filtro = st.filtro === 'humano' ? 'todos' : 'humano'; desenharFiltros(); desenharFila(); }
    else if (k === 'f' || e.key === '/') { e.preventDefault(); $('#busca-conversa', C).focus(); }
  };
  document.addEventListener('keydown', teclas);
  pararTela = () => { vivo = false; document.removeEventListener('keydown', teclas); };

  st.leads = await api('GET', `/api/academias/${a.id}/leads`);
  st.atendentes = await api('GET', `/api/academias/${a.id}/atendentes`).catch(() => []);
  desenharFiltros(); desenharFila();
  if (st.sel) await carregarLead().catch(() => { st.sel = null; desenharConversa(); }); else desenharConversa();

  // Atualiza sozinho pelo pulso (sem atrapalhar quem está digitando)
  aoPulsar = async () => {
    if (st.modo !== 'fila') return;
    await recarregar();
    const area = $('#area-conversa', C);
    const editando = area && area.contains(document.activeElement) && document.activeElement.matches('input, textarea, select');
    if (st.sel && !editando) {
      const pedido = st.sel;
      const novo = await api('GET', `/api/academias/${a.id}/leads/${pedido}`);
      if (!vivo || st.sel !== pedido) return; // trocou de conversa no meio: não mistura
      const assinatura = (l) => l && `${l.mensagens.length}.${(l.consultas || []).length}.${l.etapa}.${l.bot_ativo}.${l.agendamentos.length}`;
      if (assinatura(novo) !== assinatura(st.lead)) { st.lead = novo; desenharConversa(true); }
    }
  };
  pararTela = () => { vivo = false; document.removeEventListener('keydown', teclas); };
}

// ---------- Agenda ----------
async function telaAgenda(a, C) {
  const lista = await api('GET', `/api/academias/${a.id}/agendamentos`);
  if (!lista.length) {
    C.innerHTML = '<div class="vazio"><h2>Nenhum agendamento</h2><p>Quando o assistente marcar uma aula experimental ou avaliação, ela aparece aqui.</p></div>';
    aoPulsar = () => telaAgenda(a, C);
    return;
  }
  const dias = {};
  for (const g of lista) (dias[chaveDia(g.inicio)] ||= []).push(g);
  C.innerHTML = `<div class="largo" style="max-width:880px">${Object.values(dias).map((gs) => `
    <section class="agenda-dia"><h3>${chaveDia(gs[0].inicio) === chaveDia(Date.now()) ? 'Hoje' : esc(diaLongo(gs[0].inicio))}</h3>
      ${gs.map((g) => `<div class="cartao-ag">
        <span class="hora-g">${hora(g.inicio)}</span>
        <div class="quem"><b>${esc(g.nome || 'Sem nome')}</b><div class="suave peq-txt">${TIPOS[g.tipo]}${g.personal === true ? ' · com personal' : g.personal === false ? ' · sem personal' : ''}${g.confirmado_cliente_em ? ' · ✓ confirmou presença' : ''}${g.remarcar_pedido_em && g.status === 'confirmado' ? ' · pediu para remarcar' : ''}${g.nota ? ` · nota ${g.nota}/5` : ''} · ${esc(telefone(g.telefone))}</div></div>
        <a class="btn neutro peq" href="#/a/${a.id}/atendimentos/${g.lead_id}">Conversa</a>
        <select data-ag="${g.id}" aria-label="Situação">${[['confirmado', 'Confirmado'], ['compareceu', 'Compareceu'], ['faltou', 'Faltou'], ['cancelado', 'Cancelado']].map(([v, n]) => `<option value="${v}" ${g.status === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
      </div>`).join('')}
    </section>`).join('')}</div>`;
  aoPulsar = () => (document.activeElement && C.contains(document.activeElement) && document.activeElement.matches('select') ? Promise.resolve() : telaAgenda(a, C));
  $$('[data-ag]', C).forEach((s) => (s.onchange = () => api('PATCH', `/api/academias/${a.id}/agendamentos/${s.dataset.ag}`, { status: s.value }).then(() => toast('Agendamento atualizado'), (e) => { toast(e.message, true); telaAgenda(a, C); })));
}

// ---------- Parceiros e credenciamento (admin) ----------
async function telaParceiros(C) {
  const [ps, creds, excs] = await Promise.all([api('GET', '/api/parceiros'), api('GET', '/api/credenciamentos'), api('GET', '/api/exclusao')]);
  const pend = creds.filter((c) => c.status === 'pendente');
  const abertos = excs.filter((x) => x.status === 'aberto');
  C.innerHTML = `<div class="largo" style="max-width:960px">
    ${excs.length ? `<div class="folha" style="max-width:none"><h2>Pedidos de exclusão ${abertos.length ? `<span class="contador alerta">${abertos.length}</span>` : ''}</h2>
      <p class="suave">Fale com quem pediu antes de excluir. Excluir apaga de verdade e não dá para desfazer.</p>
      <div style="overflow-x:auto"><table><thead><tr><th>O quê</th><th>Quem pediu</th><th>Motivo</th><th></th></tr></thead><tbody>
      ${excs.map((x) => `<tr><td><b>${esc(x.descricao || x.alvo)}</b><br><span class="suave peq-txt">${dataHora(x.criado_em)}</span></td>
        <td>${esc(x.solicitante || '-')}</td><td>${esc(x.motivo || '-')}</td>
        <td>${x.status === 'aberto' ? `<span class="botoes"><button class="btn peq" data-exc="${x.id}" data-acao="excluir" style="background:var(--alerta)">Excluir</button><button class="btn neutro peq" data-exc="${x.id}" data-acao="recusar">Recusar</button></span>` : `<span class="suave peq-txt">${x.status === 'feito' ? 'excluído' : 'recusado'}</span>`}</td></tr>`).join('')}
      </tbody></table></div></div>` : ''}
    <div class="folha" style="max-width:none"><h2>Pedidos de credenciamento ${pend.length ? `<span class="contador alerta">${pend.length}</span>` : ''}</h2>
      <p class="suave">Quem se inscreve em <b>${esc(location.origin)}/credenciamento</b> aparece aqui.</p>
      ${creds.length ? `<div style="overflow-x:auto"><table><thead><tr><th>Quem</th><th>Contato</th><th>Carteira</th><th></th></tr></thead><tbody>
        ${creds.map((c) => `<tr><td><b>${esc(c.nome)}</b>${c.empresa ? `<br><span class="suave peq-txt">${esc(c.empresa)}${c.cidade ? ` · ${esc(c.cidade)}` : ''}</span>` : ''}${c.mensagem ? `<br><span class="peq-txt">${esc(c.mensagem)}</span>` : ''}</td>
          <td>${esc(c.email)}<br><span class="suave peq-txt">${esc(c.telefone)}</span></td><td>${esc(c.carteira || '-')}</td>
          <td>${c.status === 'pendente' ? `<span class="botoes"><button class="btn peq" data-cred="${c.id}" data-acao="aprovar">Aprovar</button><button class="btn neutro peq" data-cred="${c.id}" data-acao="recusar">Recusar</button></span>` : `<span class="pilula ${c.status === 'aprovado' ? 'ativa' : 'suspensa'}">${c.status}</span>`}</td></tr>`).join('')}
      </tbody></table></div>` : '<p class="suave">Nenhum pedido ainda.</p>'}
    </div>
    <div class="folha" style="max-width:none"><h2>Cadastrar parceiro direto</h2>
      <form id="f-par" class="linha" style="align-items:flex-end">
        <label class="campo"><span>Nome</span><input type="text" name="nome" required></label>
        <label class="campo"><span>E-mail</span><input type="email" name="email" required></label>
        <label class="campo"><span>Senha inicial</span><input type="text" name="senha" minlength="8" placeholder="em branco = gerar"></label>
        <div class="campo" style="flex:0 0 auto"><button class="btn">Cadastrar</button></div>
      </form></div>
    <div class="folha" style="max-width:none"><h2>Parceiros</h2><div style="overflow-x:auto"><table>
      <thead><tr><th>Nome</th><th>E-mail</th><th>Academias</th><th>Situação</th></tr></thead>
      <tbody>${ps.map((p) => `<tr><td>${esc(p.nome)}${p.papel === 'admin' ? ' <span class="pilula">admin</span>' : ''}</td><td>${esc(p.email)}</td><td>${p.academias}</td>
        <td>${p.id === EU.id ? '<span class="suave">você</span>' : `<button class="btn peq ${p.ativo ? 'neutro' : ''}" data-par="${p.id}" data-ativo="${!p.ativo}">${p.ativo ? 'Desativar' : 'Reativar'}</button>`}</td></tr>`).join('')}</tbody>
    </table></div></div></div>`;

  const mostrarAcesso = (r, tel) => {
    const msg = `Olá, ${r.nome.split(' ')[0]}! Seu acesso de parceiro MeuZapi está liberado 🎉\n\nPainel: ${location.origin}/entrar\nE-mail: ${r.email}\nSenha: ${r.senha_inicial}\n\nNo primeiro acesso, troque a senha em "Minha conta".`;
    const num = String(tel || '').replace(/\D/g, '');
    dialogo(`<h2>Acesso liberado</h2><p>Envie estes dados para <b>${esc(r.nome)}</b>. A senha não aparece de novo.</p>
      <pre style="white-space:pre-wrap;background:var(--painel-2);padding:1rem;border-radius:10px;font:inherit">${esc(msg)}</pre>
      <div class="acoes"><button class="btn neutro" id="bt-copiar">Copiar</button>
        ${num.length >= 10 ? `<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${num.length <= 11 ? '55' : ''}${num}?text=${encodeURIComponent(msg)}">Enviar no WhatsApp</a>` : ''}
        <button class="btn neutro" data-fechar>Fechar</button></div>`, (d) => ($('#bt-copiar', d).onclick = () => copiar(msg)));
  };
  $$('[data-exc]', C).forEach((b) => (b.onclick = () => {
    if (b.dataset.acao === 'excluir' && !confirm('Excluir de verdade? Não dá para desfazer.')) return;
    comBotao(b, async () => { await api('POST', `/api/exclusao/${b.dataset.exc}/${b.dataset.acao}`); toast(b.dataset.acao === 'excluir' ? 'Excluído' : 'Pedido recusado'); telaParceiros(C); });
  }));
  $$('[data-cred]', C).forEach((b) => (b.onclick = () => comBotao(b, async () => {
    if (b.dataset.acao === 'recusar' && !confirm('Recusar este pedido?')) return;
    const r = await api('POST', `/api/credenciamentos/${b.dataset.cred}/${b.dataset.acao}`);
    await telaParceiros(C);
    if (b.dataset.acao === 'aprovar') mostrarAcesso(r, r.telefone);
  })));
  $('#f-par', C).onsubmit = (e) => {
    e.preventDefault();
    comBotao(e.submitter, async () => {
      const r = await api('POST', '/api/parceiros', Object.fromEntries(new FormData(e.target)));
      await telaParceiros(C);
      mostrarAcesso(r);
    });
  };
  $$('[data-par]', C).forEach((b) => (b.onclick = () => comBotao(b, async () => {
    if (b.dataset.ativo === 'false' && !confirm('Desativar este parceiro? Ele perde o acesso ao painel (as academias dele continuam funcionando).')) return;
    await api('PATCH', `/api/parceiros/${b.dataset.par}`, { ativo: b.dataset.ativo === 'true' });
    telaParceiros(C);
  })));
}

// ---------- Academias que pediram a MeuZapi pelo site (admin) ----------
const SOLIC = { nova: 'Nova', em_contato: 'Em contato', proposta_enviada: 'Proposta enviada', fechou: 'Fechou', perdida: 'Perdida' };
const reais = (v) => 'R$ ' + Number(v).toLocaleString('pt-BR');
function msgProposta(s, valor) {
  const nome = (s.responsavel || '').split(' ')[0];
  return `Oi${nome ? `, ${nome}` : ''}! Aqui é da MeuZapi 😊 Recebemos o pedido da ${s.academia}.\n\n`
    + `Pelo tamanho de vocês (${s.alunos} alunos, ${s.atendentes} ${s.atendentes > 1 ? 'pessoas' : 'pessoa'} no WhatsApp${s.unidades > 1 ? `, ${s.unidades} unidades` : ''}), a proposta fica em ${reais(valor)} por mês.\n\n`
    + `Inclui a assistente respondendo o WhatsApp da academia 24h com os preços e horários de vocês, marcando aula experimental e chamando alguém da equipe quando precisa.\n\nPosso te mostrar funcionando?`;
}
async function telaPedidos(C) {
  const ss = await api('GET', '/api/solicitacoes');
  const ativos = ss.filter((s) => ['nova', 'em_contato', 'proposta_enviada'].includes(s.status));
  const fechou = ss.filter((s) => s.status === 'fechou');
  const mrr = fechou.reduce((t, s) => t + (s.preco_final || s.proposta.sugerido), 0);
  C.innerHTML = `<div class="largo" style="max-width:1000px">
    <div class="numeros">
      <div class="numero ${ss.some((s) => s.status === 'nova') ? 'alerta' : ''}"><b>${ss.filter((s) => s.status === 'nova').length}</b><span>novas</span></div>
      <div class="numero"><b>${ativos.length}</b><span>em andamento</span></div>
      <div class="numero"><b>${fechou.length}</b><span>fecharam</span></div>
      <div class="numero"><b>${reais(mrr)}</b><span>por mês em contratos fechados</span></div>
    </div>
    <p class="suave">Academias que preenchem <b>${esc(location.origin)}/solicitar</b> aparecem aqui com uma proposta de preço calculada pelo porte. Ajuste o valor se quiser e chame no WhatsApp.</p>
    ${ss.length ? ss.map((s) => cartaoPedido(s)).join('') : '<div class="folha" style="max-width:none"><p class="suave">Nenhum pedido ainda. Divulgue o link acima.</p></div>'}
  </div>`;
  $$('[data-ped]', C).forEach((el) => ligarPedido(el, ss.find((s) => String(s.id) === el.dataset.ped)));
}
function cartaoPedido(s) {
  const p = s.proposta, valor = s.preco_final || p.sugerido;
  const ig = s.instagram ? `<a href="https://instagram.com/${encodeURIComponent(s.instagram)}" target="_blank" rel="noopener">@${esc(s.instagram)}</a>` : '';
  return `<div class="folha pedido ${s.status}" data-ped="${s.id}" style="max-width:none">
    <div class="pedido-grade">
      <div>
        <div class="pedido-topo"><h2>${esc(s.academia)}</h2><span class="pilula ${s.status === 'fechou' ? 'ativa' : s.status === 'perdida' ? 'suspensa' : s.status === 'nova' ? 'configurando' : ''}">${SOLIC[s.status]}</span></div>
        <p class="suave peq-txt">${dataHora(s.criado_em)}${s.cidade ? ` · ${esc(s.cidade)}` : ''}${ig ? ` · ${ig}` : ''}</p>
        <div class="pedido-fatos">
          <span><b>${s.alunos}</b> alunos</span><span><b>${s.atendentes}</b> no WhatsApp</span><span><b>${s.unidades}</b> unidade${s.unidades > 1 ? 's' : ''}</span>
          ${s.mensagens_dia ? `<span><b>${esc(s.mensagens_dia.replace('ate-', 'até ').replace('mais-', '+').replace('-', ' a '))}</b> msgs/dia</span>` : ''}
        </div>
        <p>${s.responsavel ? `<b>${esc(s.responsavel)}</b> · ` : ''}${esc(s.whatsapp)}${s.email ? ` · ${esc(s.email)}` : ''}</p>
        <label class="aceite peq-txt"><input type="checkbox" data-campo="qualificado" ${s.qualificado_em ? 'checked' : ''}><span>Lead qualificado (tem perfil e interesse real). Vira sinal para os anúncios.</span></label>
        ${s.qualificado_auto && s.qualificado_em ? `<p class="suave peq-txt" data-qual-auto>Marcado pelo assistente na conversa: ${esc(s.qualificado_motivo || '')} <button class="btn neutro peq" data-desfazer-qual>Desfazer</button></p>` : ''}
        ${s.mensagem ? `<blockquote class="pedido-msg">${esc(s.mensagem)}</blockquote>` : ''}
        <label class="campo"><span>Anotações</span><textarea rows="2" data-campo="notas" placeholder="Ex.: pediu para ligar depois das 18h">${esc(s.notas || '')}</textarea></label>
      </div>
      <div class="proposta">
        <span class="rotulo">Proposta sugerida · ${esc(p.porte)}</span>
        <div class="valor">${reais(p.sugerido)}<small>/mês</small></div>
        <span class="suave peq-txt">Faixa para negociar: ${reais(p.faixa[0])} a ${reais(p.faixa[1])}</span>
        <ul>${p.motivos.map((m) => `<li><span>${esc(m.txt)}</span><b>+ ${reais(m.valor)}</b></li>`).join('')}</ul>
        <div class="linha" style="align-items:flex-end">
          <label class="campo"><span>Valor final (R$)</span><input type="number" min="97" step="1" data-campo="preco_final" value="${s.preco_final || ''}" placeholder="${p.sugerido}"></label>
          <label class="campo"><span>Situação</span><select data-campo="status">${Object.entries(SOLIC).map(([k, v]) => `<option value="${k}" ${k === s.status ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        </div>
        <div class="botoes">
          <button class="btn" data-zap>Chamar no WhatsApp com ${reais(valor)}</button>
          <button class="btn neutro peq" data-copiar>Copiar mensagem</button>
        </div>
      </div>
    </div></div>`;
}
function ligarPedido(el, s) {
  const valorAtual = () => parseInt($('[data-campo=preco_final]', el).value, 10) || s.proposta.sugerido;
  const salvar = async (campo, valor) => {
    try {
      const n = await api('PATCH', `/api/solicitacoes/${s.id}`, { [campo]: valor });
      Object.assign(s, n);
      if (campo === 'status') { el.className = `folha pedido ${n.status}`; toast('Situação atualizada'); }
    } catch (e) { toast(e.message, 'erro'); }
  };
  $('[data-campo=status]', el).onchange = (e) => salvar('status', e.target.value);
  $('[data-campo=notas]', el).onchange = (e) => salvar('notas', e.target.value);
  // Desmarcar = desfazer: limpa a data e o assistente não marca de novo. Nada é reenviado para a ponte.
  const desfazerQual = async () => {
    try { Object.assign(s, await api('POST', `/api/qualificacao/${s.id}/desfazer`)); $('[data-campo=qualificado]', el).checked = false; $('[data-qual-auto]', el)?.remove(); toast('Qualificação desfeita'); }
    catch { await salvar('qualificado', false); } // sem a migração 2026-12-31-qualificacao.sql: desmarca como antes
  };
  $('[data-campo=qualificado]', el).onchange = (e) => (e.target.checked ? salvar('qualificado', true) : desfazerQual());
  const bq = $('[data-desfazer-qual]', el); if (bq) bq.onclick = desfazerQual;
  $('[data-campo=preco_final]', el).onchange = (e) => {
    const v = e.target.value === '' ? null : parseInt(e.target.value, 10);
    if (v !== null && !(v >= 97)) { toast('O valor mínimo é R$ 97 por mês', 'erro'); return; }
    salvar('preco_final', v);
    $('[data-zap]', el).textContent = `Chamar no WhatsApp com ${reais(valorAtual())}`;
  };
  $('[data-copiar]', el).onclick = () => copiar(msgProposta(s, valorAtual()));
  $('[data-zap]', el).onclick = () => {
    const num = String(s.whatsapp).replace(/\D/g, '');
    window.open(`https://wa.me/${num.length <= 11 ? '55' : ''}${num}?text=${encodeURIComponent(msgProposta(s, valorAtual()))}`, '_blank', 'noopener');
    if (s.status === 'nova') { $('[data-campo=status]', el).value = 'proposta_enviada'; salvar('status', 'proposta_enviada'); }
  };
}

// ---------- Relatório (início do parceiro e do admin) ----------
const SITUACAO = { ok: ['ok', 'Tudo certo'], atencao: ['configurando', 'Atenção'], erro: ['suspensa', 'Com erro'], suspensa: ['', 'Suspensa'] };
async function telaRelatorio(P) {
  P.innerHTML = '<div class="conteudo"><div class="largo"><p class="suave">Carregando relatório…</p></div></div>';
  const adm = EU.papel === 'admin';
  const [r, creds, sols] = await Promise.all([api('GET', '/api/relatorio'), adm ? api('GET', '/api/credenciamentos').catch(() => []) : [], adm ? api('GET', '/api/solicitacoes').catch(() => []) : []]);
  const pend = creds.filter((c) => c.status === 'pendente').length;
  const novas = sols.filter((x) => x.status === 'nova').length;
  const t = r.totais;
  const ordem = { erro: 0, atencao: 1, ok: 2, suspensa: 3 };
  const lista = r.academias.sort((x, y) => ordem[x.situacao] - ordem[y.situacao] || x.nome.localeCompare(y.nome));
  P.innerHTML = `<div class="conteudo"><div class="largo">
    <div class="cabecalho-pagina">
      <div><h1>Olá, ${esc(EU.nome.split(' ')[0])}</h1><p class="suave">${EU.papel === 'admin' ? 'Visão de todas as academias da MeuZapi.' : 'Suas academias e o que precisa de atenção.'}</p></div>
      <button class="btn" data-nova>+ Nova academia</button>
    </div>
    <div class="numeros">
      ${novas ? `<a class="numero alerta" href="#/pedidos"><b>${novas}</b><span>academia${novas > 1 ? 's' : ''} pedi${novas > 1 ? 'ram' : 'u'} proposta</span></a>` : ''}
      ${pend ? `<a class="numero alerta" href="#/parceiros"><b>${pend}</b><span>pedido${pend > 1 ? 's' : ''} de credenciamento</span></a>` : ''}
      <div class="numero"><b>${t.academias}</b><span>academia${t.academias === 1 ? '' : 's'}</span></div>
      <div class="numero ${t.erro ? 'alerta' : ''}"><b>${t.erro}</b><span>com erro</span></div>
      <div class="numero"><b>${t.atencao}</b><span>precisam de atenção</span></div>
      <div class="numero"><b>${t.mensagens_7d}</b><span>mensagens recebidas em 7 dias</span></div>
      <div class="numero"><b>${t.agendamentos_30d}</b><span>agendamentos em 30 dias</span></div>
    </div>
    ${lista.length ? `<div class="tabela-cartao"><table class="relatorio">
      <thead><tr><th>Academia</th><th>Situação</th><th>O que verificar</th><th class="num">Msgs 7d</th><th class="num">Agend. 30d</th><th class="num">Equipe</th></tr></thead>
      <tbody>${lista.map((a) => `<tr data-ir="${a.id}" tabindex="0">
        <td><div class="celula-nome"><div class="avatar peq">${iniciais(a.nome)}</div><div><b>${esc(a.nome)}</b><div class="suave peq-txt">@${esc(a.handle || '')}${EU.papel === 'admin' ? ` · ${esc(a.parceiro_nome)}` : ''}</div></div></div></td>
        <td><span class="pilula ${SITUACAO[a.situacao][0]}">${SITUACAO[a.situacao][1]}</span></td>
        <td>${a.problemas.length ? a.problemas.map((p) => `<span class="problema ${p.nivel}">${esc(p.texto)}</span>`).join('') : '<span class="suave">Nada pendente</span>'}</td>
        <td class="num">${a.mensagens_7d}</td><td class="num">${a.agendamentos_30d}</td><td class="num">${a.equipe}</td>
      </tr>`).join('')}</tbody></table></div>`
    : `<div class="vazio"><h2>Nenhuma academia ainda</h2><p>Cadastre a primeira para colocar o assistente para atender no WhatsApp.</p><button class="btn" data-nova>Cadastrar academia</button></div>`}
  </div></div>`;
  $$('[data-nova]', P).forEach((b) => (b.onclick = novaAcademia));
  $$('[data-ir]', P).forEach((tr) => {
    tr.onclick = () => (location.hash = `#/a/${tr.dataset.ir}/geral`);
    tr.onkeydown = (e) => { if (e.key === 'Enter') tr.click(); };
  });
}

// ---------- Equipe da academia (convite por link) ----------
async function telaEquipe(a, C) {
  const r = await api('GET', `/api/academias/${a.id}/equipe`);
  const msgConvite = (c) => `Oi, ${c.nome.split(' ')[0]}! Este é o seu acesso para atender o WhatsApp da ${a.nome} pela MeuZapi.\n\n1. Crie sua senha aqui: ${c.link}\n2. Depois, entre sempre por: ${linkAcademia(a.handle)}`;
  C.innerHTML = `<div class="largo" style="max-width:880px">
    <div class="folha" style="max-width:none">
      <h2>Convidar alguém da equipe</h2>
      <p class="suave">A pessoa recebe um link próprio, cria a senha e passa a atender as conversas desta academia. O link vale 7 dias e funciona uma vez.</p>
      <form id="f-conv" class="linha" style="align-items:flex-end">
        <label class="campo"><span>Nome</span><input type="text" name="nome" required placeholder="Ex.: Camila (recepção)"></label>
        <label class="campo"><span>E-mail</span><input type="email" name="email" required></label>
        <div class="campo" style="flex:0 0 auto"><button class="btn">Gerar link de acesso</button></div>
      </form>
    </div>
    ${r.convites.length ? `<div class="folha" style="max-width:none"><h2>Links esperando uso</h2>${r.convites.map((c) => `<div class="linha-equipe">
        <div class="avatar peq" style="background:var(--aviso)">${iniciais(c.nome)}</div>
        <div class="meio"><b>${esc(c.nome)}</b><div class="suave peq-txt">${esc(c.email)} · vale até ${dataHora(c.expira_em)}</div></div>
        <span class="botoes"><button class="btn neutro peq" data-copiar="${esc(c.token)}">Copiar link</button><button class="icone" data-cancelar="${esc(c.token)}" aria-label="Cancelar convite" title="Cancelar convite">✕</button></span>
      </div>`).join('')}</div>` : ''}
    <div class="folha" style="max-width:none"><h2>Quem tem acesso</h2>
      ${r.membros.length ? r.membros.map((m) => `<div class="linha-equipe">
        <div class="avatar peq">${iniciais(m.nome)}</div>
        <div class="meio"><b>${esc(m.nome)}</b><div class="suave peq-txt">${esc(m.email)}</div></div>
        ${m.id === EU.id ? '<span class="suave peq-txt">você</span>' : EU.papel !== 'admin' ? `<span class="suave peq-txt">${m.ativo ? 'com acesso' : 'sem acesso'}</span>${EU.papel === 'parceiro' ? ` <button class="btn neutro peq" data-pedir-membro="${m.id}">Pedir exclusão</button>` : ''}` : `<button class="btn peq ${m.ativo ? 'neutro' : ''}" data-membro="${m.id}" data-ativo="${!m.ativo}">${m.ativo ? 'Tirar acesso' : 'Devolver acesso'}</button>`}
      </div>`).join('') : '<p class="suave">Ninguém da academia tem acesso ainda. Gere um link acima.</p>'}
    </div>
    ${EU.papel === 'parceiro' ? `<div class="folha" style="max-width:none"><h2>Excluir esta academia</h2>
      <p class="suave">O suporte da MeuZapi entra em contato e exclui a academia com as conversas, os contatos e a agenda.</p>
      <button class="btn neutro" data-pedir-academia style="color:var(--alerta)">Pedir exclusão da academia</button></div>` : ''}
  </div>`;
  const mostrar = (c) => {
    const msg = msgConvite(c);
    dialogo(`<h2>Link de acesso pronto</h2><p>Envie para <b>${esc(c.nome)}</b>:</p>
      <pre class="caixa-msg">${esc(msg)}</pre>
      <div class="acoes"><button class="btn neutro" id="bt-cp">Copiar</button>
      <a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">Enviar no WhatsApp</a>
      <button class="btn neutro" data-fechar>Fechar</button></div>`, (d) => ($('#bt-cp', d).onclick = () => copiar(msg)));
  };
  $('#f-conv', C).onsubmit = (e) => {
    e.preventDefault();
    comBotao(e.submitter, async () => {
      const c = await api('POST', `/api/academias/${a.id}/convites`, Object.fromEntries(new FormData(e.target)));
      await telaEquipe(a, C);
      mostrar(c);
    });
  };
  $$('[data-copiar]', C).forEach((b) => (b.onclick = () => copiar(msgConvite(r.convites.find((c) => c.token === b.dataset.copiar)))));
  $$('[data-cancelar]', C).forEach((b) => (b.onclick = () => comBotao(b, async () => {
    if (!confirm('Cancelar este link? Ele para de funcionar.')) return;
    await api('DELETE', `/api/academias/${a.id}/convites/${b.dataset.cancelar}`);
    telaEquipe(a, C);
  })));
  const pedir = (b, corpo) => {
    const motivo = prompt('Motivo (opcional):', '');
    if (motivo === null) return;
    comBotao(b, async () => { await api('POST', '/api/exclusao', { ...corpo, motivo }); toast('Pedido enviado ao suporte'); });
  };
  $$('[data-pedir-membro]', C).forEach((b) => (b.onclick = () => pedir(b, { alvo: 'acesso', parceiro_id: Number(b.dataset.pedirMembro) })));
  $$('[data-pedir-academia]', C).forEach((b) => (b.onclick = () => pedir(b, { alvo: 'academia', academia_id: a.id })));
  $$('[data-membro]', C).forEach((b) => (b.onclick = () => comBotao(b, async () => {
    if (b.dataset.ativo === 'false' && !confirm('Tirar o acesso desta pessoa ao painel?')) return;
    await api('PATCH', `/api/academias/${a.id}/equipe/${b.dataset.membro}`, { ativo: b.dataset.ativo === 'true' });
    telaEquipe(a, C);
  })));
}

// ---------- Minha conta ----------
function telaConta(C) {
  C.innerHTML = `<div class="folha"><h2>${esc(EU.nome)}</h2><p class="suave">${esc(EU.email)}</p>
    <form id="f-senha" style="max-width:360px"><h3>Trocar senha</h3>
      <label class="campo"><span>Senha atual</span><input type="password" name="atual" required autocomplete="current-password"></label>
      <label class="campo"><span>Nova senha</span><input type="password" name="nova" minlength="8" required autocomplete="new-password"><small>Pelo menos 8 caracteres</small></label>
      <button class="btn">Trocar senha</button></form>
    ${EU.papel === 'admin' ? '' : `<form id="f-excluir" style="max-width:420px;margin-top:2rem"><h3>Excluir conta</h3>
      <label class="campo"><span>O que excluir</span><select name="alvo"><option value="acesso">Só o meu acesso</option>${EU.papel === 'academia' ? '<option value="academia">A academia inteira (conversas, contatos e agenda)</option>' : ''}</select></label>
      <label class="campo"><span>Motivo (opcional)</span><textarea name="motivo" rows="2" maxlength="500"></textarea></label>
      <button class="btn neutro" style="color:var(--alerta)">Pedir exclusão</button></form>`}</div>`;
  $('#f-senha', C).onsubmit = (e) => {
    e.preventDefault();
    comBotao(e.submitter, async () => { await api('POST', '/api/eu/senha', Object.fromEntries(new FormData(e.target))); e.target.reset(); toast('Senha trocada'); });
  };
  const fx = $('#f-excluir', C);
  if (fx) fx.onsubmit = (e) => {
    e.preventDefault();
    const dados = Object.fromEntries(new FormData(fx));
    if (!confirm(dados.alvo === 'academia' ? 'Pedir a exclusão da academia inteira?' : 'Pedir a exclusão do seu acesso?')) return;
    comBotao(e.submitter, async () => {
      await api('POST', '/api/exclusao', { ...dados, academia_id: EU.academia_id });
      fx.innerHTML = '<h3>Excluir conta</h3><p class="aviso-caixa">Pedido enviado. Sua conta será excluída após o suporte entrar em contato.</p>';
    });
  };
}

// ---------- Início ----------
// Sino destacado até o atendente ativar as notificações do computador
function marcarSino() {
  const pendente = veConversas() && 'Notification' in window && Notification.permission === 'default';
  $('#bt-avisos').textContent = pendente ? '🔔 Ativar avisos' : '🔔 Avisos';
  $('#bt-avisos').classList.toggle('chamar', pendente);
}
$('#bt-avisos').onclick = (e) => { e.preventDefault(); abrirAvisos(); };
const sair = async (e) => { e.preventDefault(); try { Object.keys(sessionStorage).filter((k) => k.startsWith('mz-')).forEach((k) => sessionStorage.removeItem(k)); } catch {} await fetch('/api/logout', { method: 'POST' }); location.replace('/entrar'); };
$('#sair').onclick = sair;
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-abrir-avisos]')) { e.preventDefault(); abrirAvisos(); }
  else if (e.target.closest('[data-sair]')) sair(e);
});
window.addEventListener('hashchange', rotear);

(async () => {
  try { EU = await api('GET', '/api/eu'); } catch { return; }
  $('#quem').textContent = EU.nome;
  if (EU.papel === 'admin') { $('#link-parceiros').classList.remove('oculto'); $('#link-pedidos').classList.remove('oculto'); $('#link-rastro').classList.remove('oculto'); $('#link-rastreamento').classList.remove('oculto'); }
  if (EU.papel === 'academia') { $('#bt-nova').classList.add('oculto'); $('.busca-lateral').classList.add('oculto'); }
  await carregarAcademias();
  rotear();
  iniciarPulso();
  marcarSino();
})();
