// Painel da MeuZapi — JavaScript puro, sem build.
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const iniciais = (n) => esc(String(n || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '?');
const hora = (d) => new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
const dataHora = (d) => new Date(d).toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
const telefone = (t) => { const s = String(t || ''); return s.length >= 12 ? `+${s.slice(0, 2)} (${s.slice(2, 4)}) ${s.slice(4, -4)}-${s.slice(-4)}` : s; };

const ETAPAS = [
  ['novo', 'Novos'], ['em_atendimento', 'Em atendimento'], ['agendado', 'Agendados'],
  ['humano', 'Precisa de humano'], ['ganho', 'Matriculados'], ['perdido', 'Perdidos'],
];
const STATUS = { ativa: 'Robô ligado', suspensa: 'Suspensa', configurando: 'Configurando' };
const TIPOS = { aula_experimental: 'Aula experimental', avaliacao_fisica: 'Avaliação física' };
const ACOES = { nenhuma: 'Respondeu', agendar: 'Agendou', transbordo: 'Chamou atendente' };
const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

let EU = null;
let ACADEMIAS = [];
let pararAtualizacao = null; // limpa timers ao trocar de tela

// ---------- Utilidades ----------
async function api(metodo, caminho, corpo) {
  const r = await fetch(caminho, { method: metodo, headers: corpo ? { 'Content-Type': 'application/json' } : {}, body: corpo ? JSON.stringify(corpo) : undefined });
  if (r.status === 401 && caminho !== '/api/login') { location.replace('/'); throw new Error('Sessão expirada'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || `Erro ${r.status}`);
  return j;
}

function toast(msg, erro = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = `show${erro ? ' erro' : ''}`;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (t.className = ''), 3500);
}

// Botão que mostra "carregando" e trata erro sozinho
async function comBotao(botao, fn) {
  botao.disabled = true;
  try { return await fn(); } catch (e) { toast(e.message, true); } finally { botao.disabled = false; }
}

function dialogo(html, aoAbrir) {
  const d = $('#dialogo');
  d.innerHTML = html;
  d.showModal();
  $$('[data-fechar]', d).forEach((b) => (b.onclick = () => d.close()));
  if (aoAbrir) aoAbrir(d);
  return d;
}

// ---------- Tema ----------
function aplicarTema() {
  let t = null;
  try { t = localStorage.getItem('mz-tema'); } catch {}
  if (t) document.documentElement.dataset.theme = t;
}
$('#bt-tema').onclick = () => {
  const escuro = document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = escuro ? 'light' : 'dark';
  try { localStorage.setItem('mz-tema', document.documentElement.dataset.theme); } catch {}
};

// ---------- Lista lateral ----------
async function carregarAcademias() {
  ACADEMIAS = await api('GET', '/api/academias');
  desenharLista();
}

function desenharLista() {
  const sel = location.hash.match(/^#\/a\/(\d+)/)?.[1];
  const el = $('#lista-academias');
  if (!ACADEMIAS.length) {
    el.innerHTML = '<div class="vazio" style="padding:2rem 1rem"><p>Nenhuma academia ainda.</p><button class="btn" id="bt-primeira">Cadastrar academia</button></div>';
    $('#bt-primeira').onclick = novaAcademia;
    return;
  }
  el.innerHTML = ACADEMIAS.map((a) => `
    <a class="item ${String(a.id) === sel ? 'sel' : ''}" href="#/a/${a.id}/${a.status === 'configurando' ? 'configurar' : 'atendimentos'}">
      <div class="avatar">${iniciais(a.nome)}</div>
      <div class="meio">
        <div class="titulo">${esc(a.nome)}</div>
        <div class="sub"><span class="pilula ${a.status}">${STATUS[a.status]}</span> ${a.total_leads} contatos${EU.papel === 'admin' && a.parceiro_id !== EU.id ? ` · ${esc(a.parceiro_nome)}` : ''}</div>
      </div>
      ${a.precisa_humano ? `<span class="contador alerta" title="Conversas esperando atendente">${a.precisa_humano}</span>` : ''}
    </a>`).join('');
}

function novaAcademia() {
  dialogo(`<form method="dialog" id="f-nova">
      <h2>Cadastrar academia</h2>
      <label class="campo"><span>Nome da academia</span><input type="text" name="nome" required maxlength="80" autofocus placeholder="Ex.: Academia Força Total"></label>
      <p class="suave">Depois você preenche preços, perguntas frequentes e horários, e conecta o WhatsApp.</p>
      <div class="acoes"><button type="button" class="btn claro" data-fechar>Cancelar</button><button class="btn">Cadastrar</button></div>
    </form>`, (d) => {
    $('#f-nova', d).onsubmit = (e) => {
      e.preventDefault();
      comBotao(e.submitter, async () => {
        const a = await api('POST', '/api/academias', { nome: new FormData(e.target).get('nome') });
        d.close();
        await carregarAcademias();
        location.hash = `#/a/${a.id}/configurar`;
        toast('Academia cadastrada. Agora é só preencher os passos.');
      });
    };
  });
}
$('#bt-nova').onclick = novaAcademia;

// ---------- Roteador ----------
async function rotear() {
  if (pararAtualizacao) { pararAtualizacao(); pararAtualizacao = null; }
  carregarAcademias().catch(() => {}); // mantém a lista lateral sempre atual
  const h = location.hash || '#/';
  const m = h.match(/^#\/a\/(\d+)\/(\w+)/);
  $('#app').classList.toggle('com-academia', !!m || h.startsWith('#/parceiros') || h.startsWith('#/conta'));
  desenharLista();
  const P = $('#principal');
  try {
    if (m) {
      const a = await api('GET', `/api/academias/${m[1]}`);
      P.innerHTML = topoAcademia(a, m[2]) + '<div class="conteudo" id="conteudo"></div>';
      const telas = { configurar: telaConfigurar, whatsapp: telaWhatsApp, testar: telaTestar, atendimentos: telaAtendimentos, agenda: telaAgenda };
      await (telas[m[2]] || telaAtendimentos)(a, $('#conteudo'));
    } else if (h.startsWith('#/parceiros')) {
      P.innerHTML = '<div class="topo"><a class="icone voltar" href="#/" aria-label="Voltar">←</a><span class="nome">Parceiros</span></div><div class="conteudo" id="conteudo"></div>';
      await telaParceiros($('#conteudo'));
    } else if (h.startsWith('#/conta')) {
      P.innerHTML = '<div class="topo"><a class="icone voltar" href="#/" aria-label="Voltar">←</a><span class="nome">Minha conta</span></div><div class="conteudo" id="conteudo"></div>';
      telaConta($('#conteudo'));
    } else {
      P.innerHTML = `<div class="conteudo"><div class="vazio">
        <img src="/logo.svg" width="72" height="72" alt="">
        <h2>Olá, ${esc(EU.nome.split(' ')[0])}!</h2>
        <p style="margin:0 auto 1.5rem">Escolha uma academia ao lado ou cadastre uma nova para colocar o robô para atender no WhatsApp.</p>
        <button class="btn" onclick="novaAcademia()">Cadastrar academia</button>
      </div></div>`;
    }
  } catch (e) {
    P.innerHTML = `<div class="conteudo"><div class="aviso-caixa erro">${esc(e.message)}</div></div>`;
  }
}

function topoAcademia(a, aba) {
  const abas = [['atendimentos', 'Atendimentos'], ['agenda', 'Agenda'], ['testar', 'Testar robô'], ['whatsapp', 'WhatsApp'], ['configurar', 'Configurar']];
  return `<div class="topo">
    <a class="icone voltar" href="#/" aria-label="Voltar para a lista">←</a>
    <div class="avatar" style="width:40px;height:40px">${iniciais(a.nome)}</div>
    <div><div class="nome">${esc(a.nome)}</div><span class="pilula ${a.status}">${STATUS[a.status]}</span></div>
    <nav class="abas">${abas.map(([k, t]) => `<a href="#/a/${a.id}/${k}" class="${k === aba ? 'sel' : ''}">${t}</a>`).join('')}</nav>
  </div>`;
}

// ---------- Configurar (assistente em passos) ----------
const PASSOS = ['Dados', 'Planos', 'Perguntas', 'Jeito de falar', 'Agenda', 'Avançado'];

async function telaConfigurar(a, C) {
  const c = structuredClone(a.config);
  let passo = 0;
  let mudou = false;

  const desenhar = () => {
    C.innerHTML = `
      <div class="passos" role="tablist">${PASSOS.map((p, i) => `<button type="button" role="tab" class="${i === passo ? 'sel' : ''}" data-p="${i}"><b>${i + 1}</b>${p}</button>`).join('')}</div>
      <form class="folha" id="f-config" autocomplete="off">${[passoDados, passoPlanos, passoPerguntas, passoFala, passoAgenda, passoAvancado][passo](c)}</form>
      <div class="barra-salvar">
        <span class="suave" id="aviso-salvar">${mudou ? 'Alterações ainda não salvas' : 'O robô usa a configuração salva a partir da próxima mensagem.'}</span>
        <span class="botoes">
          ${passo > 0 ? '<button class="btn claro" id="bt-ant">Voltar</button>' : ''}
          <button class="btn" id="bt-salvar">${passo < PASSOS.length - 1 ? 'Salvar e continuar' : 'Salvar'}</button>
        </span>
      </div>`;
    $$('.passos button', C).forEach((b) => (b.onclick = () => { ler(); passo = +b.dataset.p; desenhar(); }));
    if ($('#bt-ant', C)) $('#bt-ant', C).onclick = () => { ler(); passo--; desenhar(); };
    $('#bt-salvar', C).onclick = (e) => comBotao(e.target, async () => {
      ler();
      const r = await api('PUT', `/api/academias/${a.id}`, { config: c, nome: c.dados.nome || a.nome });
      Object.assign(c, r.config);
      mudou = false;
      toast('Configuração salva');
      carregarAcademias();
      if (passo < PASSOS.length - 1) { passo++; desenhar(); } else location.hash = `#/a/${a.id}/testar`;
    });
    const f = $('#f-config', C);
    f.oninput = () => { mudou = true; $('#aviso-salvar', C).textContent = 'Alterações ainda não salvas'; };
    f.onsubmit = (e) => e.preventDefault();
    $$('[data-add]', f).forEach((b) => (b.onclick = () => { ler(); c[b.dataset.add].push(b.dataset.add === 'planos' ? { nome: '', preco: '', detalhe: '' } : { pergunta: '', resposta: '' }); mudou = true; desenhar(); }));
    $$('[data-del]', f).forEach((b) => (b.onclick = () => { ler(); const [lista, i] = b.dataset.del.split(':'); c[lista].splice(+i, 1); mudou = true; desenhar(); }));
  };

  // Lê o formulário do passo atual para o objeto c
  const ler = () => {
    const f = $('#f-config', C);
    if (!f) return;
    $$('[data-k]', f).forEach((el) => {
      const caminho = el.dataset.k.split('.');
      let alvo = c;
      while (caminho.length > 1) alvo = alvo[caminho.shift()];
      const k = caminho[0];
      if (el.type === 'checkbox') alvo[k] = el.checked;
      else if (el.type === 'number') alvo[k] = Number(el.value);
      else alvo[k] = el.value;
    });
    if ($('[data-dias]', f)) c.agenda.dias = $$('[data-dias] input:checked', f).map((i) => +i.value);
    if ($('[data-tipos]', f)) c.agenda.tipos = $$('[data-tipos] input:checked', f).map((i) => i.value);
    if ($('[data-extras]', f)) c.transbordo.extras = $('[data-extras]', f).value.split('\n').map((s) => s.trim()).filter(Boolean);
  };

  pararAtualizacao = () => { if (mudou) toast('Alterações não salvas foram descartadas'); };
  desenhar();
}

const campo = (rotulo, k, v, extra = '', ajuda = '') => `<label class="campo"><span>${rotulo}</span><input type="text" data-k="${k}" value="${esc(v)}" ${extra}>${ajuda ? `<small>${ajuda}</small>` : ''}</label>`;
const area = (rotulo, k, v, ajuda = '', linhas = 3) => `<label class="campo"><span>${rotulo}</span><textarea data-k="${k}" rows="${linhas}">${esc(v)}</textarea>${ajuda ? `<small>${ajuda}</small>` : ''}</label>`;

function passoDados(c) {
  return `<h2>Dados da academia</h2><p class="suave">O robô usa estas informações para responder os clientes.</p>
    ${campo('Nome da academia', 'dados.nome', c.dados.nome, 'required maxlength="80"')}
    ${campo('Endereço', 'dados.endereco', c.dados.endereco, '', 'Com ponto de referência, se ajudar. Ex.: Rua das Flores, 10 — ao lado da padaria')}
    ${campo('Horário de funcionamento', 'dados.funcionamento', c.dados.funcionamento, '', 'Ex.: segunda a sexta 6h às 22h, sábado 8h às 14h')}
    ${campo('Telefone ou Instagram para contato', 'dados.contato', c.dados.contato)}`;
}

function passoPlanos(c) {
  return `<h2>Planos e modalidades</h2>
    <p class="suave">O robô nunca inventa preços: só fala o que estiver aqui.</p>
    ${c.planos.map((p, i) => `<div class="par plano">
        <input type="text" data-k="planos.${i}.nome" value="${esc(p.nome)}" placeholder="Plano (ex.: Mensal)" aria-label="Nome do plano">
        <input type="text" data-k="planos.${i}.preco" value="${esc(p.preco)}" placeholder="Preço (ex.: 99,90)" aria-label="Preço">
        <input type="text" data-k="planos.${i}.detalhe" value="${esc(p.detalhe)}" placeholder="Detalhe (ex.: no cartão)" aria-label="Detalhe">
        <button type="button" class="icone" style="color:var(--alerta)" data-del="planos:${i}" aria-label="Remover plano">✕</button>
      </div>`).join('') || '<p class="suave">Nenhum plano ainda.</p>'}
    <button type="button" class="btn claro peq" data-add="planos">Adicionar plano</button>
    <hr style="border:0;border-top:1px solid var(--linha);margin:1.5rem 0">
    ${area('Modalidades', 'modalidades', c.modalidades, 'Ex.: musculação, funcional, spinning, muay thai (terça e quinta 19h)')}
    ${area('Regras da aula experimental', 'experimental', c.experimental, 'Ex.: grátis, 1 por pessoa, trazer documento com foto')}
    ${area('Regras da avaliação física', 'avaliacao', c.avaliacao, 'Ex.: grátis para novos alunos, dura 40 minutos')}`;
}

function passoPerguntas(c) {
  return `<h2>Perguntas frequentes</h2>
    <p class="suave">Escreva as dúvidas que os clientes mais mandam e a resposta certa. O robô responde exatamente com isso.</p>
    ${c.faq.map((f, i) => `<div class="par">
        <textarea data-k="faq.${i}.pergunta" rows="2" placeholder="Pergunta (ex.: Tem estacionamento?)" aria-label="Pergunta">${esc(f.pergunta)}</textarea>
        <textarea data-k="faq.${i}.resposta" rows="2" placeholder="Resposta (ex.: Sim, gratuito para alunos)" aria-label="Resposta">${esc(f.resposta)}</textarea>
        <button type="button" class="icone" style="color:var(--alerta)" data-del="faq:${i}" aria-label="Remover pergunta">✕</button>
      </div>`).join('') || '<p class="suave">Nenhuma pergunta ainda. Comece pelas 3 mais comuns.</p>'}
    <button type="button" class="btn claro peq" data-add="faq">Adicionar pergunta</button>`;
}

function passoFala(c) {
  const t = c.transbordo;
  const ck = (k, txt) => `<label class="check"><input type="checkbox" data-k="transbordo.${k}" ${t[k] ? 'checked' : ''}><span>${txt}</span></label>`;
  return `<h2>Jeito de falar</h2>
    <label class="campo"><span>Tom de voz</span><select data-k="tom">
      ${[['simpatico', 'Simpático e animado'], ['descontraido', 'Descontraído, com humor'], ['formal', 'Educado e profissional']].map(([v, n]) => `<option value="${v}" ${c.tom === v ? 'selected' : ''}>${n}</option>`).join('')}
    </select></label>
    ${area('Frases e expressões da academia', 'frases', c.frases, 'Ex.: Sempre terminar com "Bora treinar? 💪". Chamar os alunos de "atleta".', 4)}
    <h2 style="margin-top:1.5rem">Quando chamar um atendente</h2>
    <p class="suave">Nesses casos o robô avisa o cliente, para de responder naquela conversa e ela vai para "Precisa de humano".</p>
    ${ck('desconto', 'Pediu desconto ou quer negociar preço')}
    ${ck('reclamacao', 'Fez uma reclamação')}
    ${ck('cancelamento', 'Falou de cancelamento, cobrança ou boleto')}
    ${ck('pessoa', 'Pediu para falar com uma pessoa')}
    ${ck('desconhecido', 'Perguntou algo que não está cadastrado aqui')}
    <label class="campo" style="margin-top:1rem"><span>Outros casos (um por linha)</span>
      <textarea data-extras rows="3" placeholder="Ex.: tem lesão ou problema de saúde">${esc((t.extras || []).join('\n'))}</textarea></label>
    <label class="campo"><span>Devolver a conversa ao robô sozinho depois de</span>
      <select data-k="devolver_robo_horas">${[[0, 'Nunca (só quando o atendente clicar)'], [2, '2 horas'], [12, '12 horas'], [24, '24 horas']].map(([v, n]) => `<option value="${v}" ${Number(c.devolver_robo_horas) === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
}

function passoAgenda(c) {
  const g = c.agenda;
  return `<h2>Agenda</h2><p class="suave">Horários em que o robô pode marcar aula experimental ou avaliação. Cada horário recebe 1 pessoa.</p>
    <div class="campo"><span>O robô pode agendar</span><div data-tipos>
      ${Object.entries(TIPOS).map(([v, n]) => `<label class="check"><input type="checkbox" value="${v}" ${(g.tipos || []).includes(v) ? 'checked' : ''}><span>${n}</span></label>`).join('')}
    </div></div>
    <div class="campo"><span>Dias da semana</span><div class="dias" data-dias>
      ${DIAS.map((d, i) => `<label><input type="checkbox" value="${i}" ${(g.dias || []).includes(i) ? 'checked' : ''}><span>${d}</span></label>`).join('')}
    </div></div>
    <div class="linha">
      <label class="campo"><span>Primeiro horário</span><input type="number" min="0" max="23" data-k="agenda.inicio" value="${esc(g.inicio)}"><small>hora cheia, ex.: 6</small></label>
      <label class="campo"><span>Último horário termina às</span><input type="number" min="1" max="24" data-k="agenda.fim" value="${esc(g.fim)}"><small>ex.: 21</small></label>
      <label class="campo"><span>Duração (minutos)</span><input type="number" min="15" max="240" step="5" data-k="agenda.duracao" value="${esc(g.duracao)}"></label>
      <label class="campo"><span>Antecedência mínima (min)</span><input type="number" min="0" max="1440" step="15" data-k="agenda.antecedencia_min" value="${esc(g.antecedencia_min)}"></label>
    </div>`;
}

function passoAvancado(c) {
  return `<h2>Avançado</h2>
    ${campo('Chave própria do Gemini (opcional)', 'gemini_key', c.gemini_key || '', 'autocomplete="off" spellcheck="false"', 'Deixe vazio para usar a chave da MeuZapi. Com chave própria, a cota grátis da IA é só desta academia. Pegue em aistudio.google.com/apikey.')}
    ${campo('Avisar outro sistema (webhook, opcional)', 'webhook_url', c.webhook_url || '', 'type="url" placeholder="https://..."', 'Quando alguém agenda, é matriculado ou precisa de atendente, a MeuZapi avisa este endereço. Serve para ligar com Google Agenda, planilhas ou o sistema da academia pelo n8n.')}`;
}

// ---------- WhatsApp ----------
async function telaWhatsApp(a, C) {
  C.innerHTML = `<div class="folha"><h2>WhatsApp da academia</h2>
      <div class="estado" id="estado"><span class="bolinha"></span><span>Verificando…</span></div>
      <div id="area-qr"></div>
      <div class="botoes" id="botoes-zap"></div>
    </div>
    <div class="folha"><h2>Robô</h2>
      <p>${a.status === 'ativa' ? 'O robô está <b>ligado</b> e responde as mensagens que chegam.' : a.status === 'suspensa' ? 'A academia está <b>suspensa</b>: as mensagens chegam no painel, mas o robô não responde.' : 'O robô ainda está <b>desligado</b>. Configure, teste e ligue quando estiver pronto.'}</p>
      ${a.status === 'ativa'
        ? '<button class="btn perigo" data-status="suspensa">Desligar robô / suspender</button>'
        : '<button class="btn" data-status="ativa">Ligar robô</button>'}
    </div>`;
  $$('[data-status]', C).forEach((b) => (b.onclick = () => comBotao(b, async () => {
    if (b.dataset.status === 'suspensa' && !confirm('Desligar o robô desta academia? As conversas ficam guardadas e dá para religar depois.')) return;
    await api('POST', `/api/academias/${a.id}/status`, { status: b.dataset.status });
    toast(b.dataset.status === 'ativa' ? 'Robô ligado' : 'Robô desligado');
    await carregarAcademias();
    rotear();
  })));

  let timer = null, tentativas = 0;
  const desenharEstado = (estado, erro) => {
    const nomes = { open: 'Conectado', connecting: 'Aguardando leitura do QR Code', qrcode: 'Aguardando leitura do QR Code', gerando: 'Gerando QR Code…', close: 'Desconectado', nao_criada: 'Ainda não conectado', servidor_indisponivel: 'Servidor do WhatsApp fora do ar', desconhecido: 'Desconhecido' };
    $('#estado', C).innerHTML = `<span class="bolinha ${estado}"></span><span>${nomes[estado] || estado}</span>`;
    const bt = $('#botoes-zap', C);
    if (estado === 'open') {
      $('#area-qr', C).innerHTML = '<div class="aviso-caixa ok">WhatsApp conectado. As mensagens que chegarem neste número aparecem em Atendimentos.</div>';
      bt.innerHTML = '<button class="btn claro" id="bt-desc">Desconectar este número</button>';
      $('#bt-desc', C).onclick = (e) => comBotao(e.target, async () => {
        if (!confirm('Desconectar o WhatsApp? O robô para de receber mensagens até ler o QR Code de novo.')) return;
        await api('POST', `/api/academias/${a.id}/whatsapp/desconectar`);
        verificar();
      });
    } else if (estado === 'servidor_indisponivel') {
      $('#area-qr', C).innerHTML = `<div class="aviso-caixa erro">Não foi possível falar com o servidor do WhatsApp. Avise o administrador da MeuZapi.<br><small class="suave">${esc(erro || '')}</small></div>`;
      bt.innerHTML = '<button class="btn claro" id="bt-tentar">Tentar de novo</button>';
      $('#bt-tentar', C).onclick = verificar;
    } else if (!['qrcode', 'gerando'].includes(estado)) {
      $('#area-qr', C).innerHTML = `<ol class="instrucoes">
          <li>Use um <b>chip só da academia</b> (o WhatsApp pode bloquear números que usam robô).</li>
          <li>Clique em <b>Conectar WhatsApp</b>: vai aparecer um QR Code.</li>
          <li>No celular da academia: WhatsApp → <b>Aparelhos conectados</b> → <b>Conectar um aparelho</b> → aponte para o QR Code.</li>
        </ol>`;
      bt.innerHTML = '<button class="btn" id="bt-con">Conectar WhatsApp</button>';
      $('#bt-con', C).onclick = (e) => comBotao(e.target, conectar);
    }
  };

  const conectar = async () => {
    const r = await api('POST', `/api/academias/${a.id}/whatsapp/conectar`);
    if (r.estado === 'open') return desenharEstado('open');
    desenharEstado(r.estado);
    $('#area-qr', C).innerHTML = r.qrcode
      ? `<p>Leia com o celular da academia: WhatsApp → Aparelhos conectados → Conectar um aparelho.</p><div class="qr"><img src="${esc(r.qrcode)}" alt="QR Code para conectar o WhatsApp"></div>${r.codigo_pareamento ? `<p class="suave">Ou use o código: <b>${esc(r.codigo_pareamento)}</b></p>` : ''}<p class="suave">O QR Code muda a cada 40 segundos, esta tela atualiza sozinha.</p>`
      : '<p class="suave">Gerando QR Code…</p>';
    $('#botoes-zap', C).innerHTML = '';
    tentativas = 0;
    agendar(r.estado === 'gerando' ? 2000 : 4000, true);
  };

  const verificar = async () => {
    try {
      const r = await api('GET', `/api/academias/${a.id}/whatsapp`);
      desenharEstado(r.estado, r.erro);
      return r.estado;
    } catch (e) { desenharEstado('servidor_indisponivel', e.message); }
  };

  // Enquanto mostra QR: confere se conectou; a cada ~40s pede QR novo
  const agendar = (ms, comQr) => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const r = await api('GET', `/api/academias/${a.id}/whatsapp`).catch(() => ({}));
      if (r.estado === 'open') { desenharEstado('open'); toast('WhatsApp conectado!'); return; }
      tentativas++;
      if (comQr && tentativas >= 10) return desenharEstado('close'); // ~40s sem leitura: volta ao botão
      if (comQr && tentativas % 10 === 0) return conectar();
      agendar(4000, comQr);
    }, ms);
  };
  pararAtualizacao = () => clearTimeout(timer);
  verificar();
}

// ---------- Testar robô ----------
async function telaTestar(a, C) {
  const conversa = [];
  C.innerHTML = `<div style="max-width:820px;margin:0 auto">
    <p class="suave">Converse como se fosse um cliente. Nada é gravado e nada vai para o WhatsApp. Ao lado de cada resposta aparece o que o robô decidiu e por quê.</p>
    <div class="chat">
      <div class="cab"><div class="avatar">${iniciais(a.nome)}</div><div><b>${esc(a.nome)}</b><div style="font-size:.8rem;opacity:.85">conversa de teste</div></div>
        <button class="btn claro peq" id="bt-limpar" style="margin-left:auto;color:#fff;box-shadow:inset 0 0 0 1.5px #fff">Recomeçar</button></div>
      <div class="msgs" id="msgs"><div class="sistema">Mande um "oi", pergunte o preço, peça um desconto ou tente agendar.</div></div>
      <form id="f-teste"><input type="text" name="t" placeholder="Digite como se fosse o cliente" autocomplete="off" required aria-label="Mensagem de teste">
        <button class="enviar" aria-label="Enviar"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M2 21l21-9L2 3v7l15 2-15 2z"/></svg></button></form>
    </div></div>`;
  const msgs = $('#msgs', C);
  const add = (html) => { msgs.insertAdjacentHTML('beforeend', html); msgs.scrollTop = msgs.scrollHeight; };
  $('#bt-limpar', C).onclick = () => { conversa.length = 0; msgs.innerHTML = '<div class="sistema">Conversa reiniciada.</div>'; };
  $('#f-teste', C).onsubmit = async (e) => {
    e.preventDefault();
    const input = e.target.t;
    const texto = input.value.trim();
    if (!texto) return;
    input.value = '';
    conversa.push({ direcao: 'entrada', texto });
    add(`<div class="balao meu">${esc(texto)}<span class="hora">${hora(new Date())}</span></div><div class="digitando" id="dig">digitando…</div>`);
    try {
      const r = await api('POST', `/api/academias/${a.id}/testar`, { historico: conversa });
      conversa.push({ direcao: 'saida', texto: r.resposta });
      $('#dig', C)?.remove();
      add(`<div class="balao dele">${esc(r.resposta)}<span class="hora">${hora(new Date())}</span></div>
        <div class="porque ${r.acao}" style="align-self:flex-start"><b>${ACOES[r.acao]}</b><span>${esc(r.motivo || '')}</span></div>
        ${r.observacao ? `<div class="sistema">${esc(r.observacao)}</div>` : ''}
        ${r.simulado && conversa.length === 2 ? '<div class="sistema">IA em modo simulado (sem chave do Gemini): as respostas são de exemplo.</div>' : ''}`);
    } catch (err) {
      $('#dig', C)?.remove();
      conversa.pop();
      add(`<div class="sistema" style="color:var(--alerta)">${esc(err.message)}</div>`);
    }
  };
  $('#f-teste input', C).focus();
}

// ---------- Atendimentos (funil) ----------
async function telaAtendimentos(a, C) {
  const carregar = async () => {
    const leads = await api('GET', `/api/academias/${a.id}/leads`);
    if (!leads.length) {
      C.innerHTML = `<div class="vazio"><h2>Nenhuma conversa ainda</h2>
        <p style="margin:0 auto 1rem">${a.status !== 'ativa' ? 'Conecte o WhatsApp e ligue o robô para começar a receber mensagens.' : 'Quando alguém mandar mensagem para o WhatsApp da academia, a conversa aparece aqui.'}</p>
        <a class="btn" href="#/a/${a.id}/${a.status !== 'ativa' ? 'whatsapp' : 'testar'}">${a.status !== 'ativa' ? 'Conectar WhatsApp' : 'Testar o robô'}</a></div>`;
      return;
    }
    C.innerHTML = `<div class="linha" style="margin-bottom:.75rem;justify-content:space-between">
        <span class="suave" style="flex:none">${leads.length} contatos</span>
        <a class="btn claro peq" style="flex:none" href="/api/academias/${a.id}/exportar.csv">Baixar planilha</a></div>
      <div class="funil">${ETAPAS.map(([k, n]) => {
        const doEtapa = leads.filter((l) => l.etapa === k);
        return `<section class="coluna" data-etapa="${k}"><h3>${n}<span class="contador ${k === 'humano' && doEtapa.length ? 'alerta' : ''}">${doEtapa.length}</span></h3>
          <div class="lista">${doEtapa.map((l) => `<div class="item" tabindex="0" role="button" data-lead="${l.id}">
            <div class="avatar">${iniciais(l.nome || l.telefone)}</div>
            <div class="meio"><div class="titulo">${esc(l.nome || telefone(l.telefone))}</div>
              <div class="sub">${esc(l.ultima_mensagem || '')}</div>
              <div class="robo suave">${l.bot_ativo ? '🤖 robô atendendo' : '🙋 atendente'}${l.proximo_agendamento ? ` · 📅 ${dataHora(l.proximo_agendamento)}` : ''}</div></div>
          </div>`).join('')}</div></section>`;
      }).join('')}</div>`;
    $$('[data-lead]', C).forEach((el) => {
      el.onclick = () => abrirConversa(a, el.dataset.lead, carregar);
      el.onkeydown = (e) => { if (e.key === 'Enter') el.click(); };
    });
  };
  await carregar();
  const t = setInterval(() => { if (!$('.gaveta-fundo')) carregar().catch(() => {}); }, 15000);
  pararAtualizacao = () => clearInterval(t);
}

async function abrirConversa(a, leadId, aoMudar) {
  const fundo = document.createElement('div');
  fundo.className = 'gaveta-fundo';
  document.body.append(fundo);
  const fechar = () => { fundo.remove(); clearInterval(t); aoMudar(); };
  fundo.onclick = (e) => { if (e.target === fundo) fechar(); };
  document.addEventListener('keydown', function esc_(e) { if (e.key === 'Escape') { fechar(); document.removeEventListener('keydown', esc_); } });

  const desenhar = async () => {
    const l = await api('GET', `/api/academias/${a.id}/leads/${leadId}`);
    const linhas = [];
    for (const m of l.mensagens) {
      if (m.autor === 'sistema') { linhas.push(`<div class="sistema">${esc(m.texto)}</div>`); continue; }
      const cls = m.direcao === 'entrada' ? 'dele' : m.autor === 'humano' ? 'humano' : 'meu';
      linhas.push(`<div class="balao ${cls}">${m.autor === 'humano' ? '<span class="autor">Atendente</span>' : ''}${esc(m.texto)}<span class="hora">${hora(m.criado_em)}</span></div>`);
      if (m.autor === 'ia' && m.acao) linhas.push(`<div class="porque ${m.acao}"><b>${ACOES[m.acao] || m.acao}</b><span>${esc(m.motivo || '')}</span></div>`);
    }
    fundo.innerHTML = `<div class="gaveta" role="dialog" aria-label="Conversa">
      <div class="chat">
        <div class="cab"><button class="icone" id="bt-fechar" aria-label="Fechar">✕</button><div class="avatar">${iniciais(l.nome || l.telefone)}</div>
          <div style="min-width:0"><b>${esc(l.nome || 'Sem nome')}</b><div style="font-size:.8rem;opacity:.85">${esc(telefone(l.telefone))}${l.objetivo ? ` · ${esc(l.objetivo)}` : ''}</div></div></div>
        <div class="controles">
          <select id="sel-etapa" aria-label="Etapa do funil">${ETAPAS.map(([k, n]) => `<option value="${k}" ${l.etapa === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
          ${l.bot_ativo
            ? '<button class="btn claro peq" id="bt-robo" data-v="false">Pausar robô</button><span class="suave robo">🤖 robô atendendo</span>'
            : '<button class="btn peq" id="bt-robo" data-v="true">Devolver ao robô</button><span class="suave robo">🙋 atendente cuidando</span>'}
        </div>
        ${l.agendamentos.filter((g) => g.status === 'confirmado').map((g) => `<div class="sistema" style="margin:.5rem auto 0">📅 ${TIPOS[g.tipo]} — ${dataHora(g.inicio)}</div>`).join('')}
        <div class="msgs" id="msgs">${linhas.join('')}</div>
        <form id="f-resp"><input type="text" name="t" placeholder="Responder como atendente (o robô pausa)" autocomplete="off" required aria-label="Resposta">
          <button class="enviar" aria-label="Enviar"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M2 21l21-9L2 3v7l15 2-15 2z"/></svg></button></form>
      </div></div>`;
    const msgs = $('#msgs', fundo);
    msgs.scrollTop = msgs.scrollHeight;
    $('#bt-fechar', fundo).onclick = fechar;
    $('#sel-etapa', fundo).onchange = (e) => api('PATCH', `/api/academias/${a.id}/leads/${leadId}`, { etapa: e.target.value }).then(() => toast('Etapa atualizada'), (err) => toast(err.message, true));
    $('#bt-robo', fundo).onclick = (e) => comBotao(e.target, async () => {
      await api('PATCH', `/api/academias/${a.id}/leads/${leadId}`, { bot_ativo: e.target.dataset.v === 'true' });
      toast(e.target.dataset.v === 'true' ? 'Conversa devolvida ao robô' : 'Robô pausado nesta conversa');
      await desenhar();
    });
    $('#f-resp', fundo).onsubmit = (e) => {
      e.preventDefault();
      const texto = e.target.t.value.trim();
      comBotao(e.submitter, async () => {
        await api('POST', `/api/academias/${a.id}/leads/${leadId}/enviar`, { texto });
        toast('Mensagem enviada no WhatsApp');
        await desenhar();
      });
    };
  };
  await desenhar().catch((e) => { toast(e.message, true); fechar(); });
  const t = setInterval(() => { if (!document.activeElement || document.activeElement.name !== 't' || !document.activeElement.value) desenhar().catch(() => {}); }, 10000);
}

// ---------- Agenda ----------
async function telaAgenda(a, C) {
  const lista = await api('GET', `/api/academias/${a.id}/agendamentos`);
  if (!lista.length) {
    C.innerHTML = '<div class="vazio"><h2>Nenhum agendamento</h2><p style="margin:0 auto">Quando o robô marcar uma aula experimental ou avaliação, ela aparece aqui.</p></div>';
    return;
  }
  C.innerHTML = `<div class="folha" style="max-width:960px"><h2>Agenda</h2><div style="overflow-x:auto"><table>
    <thead><tr><th>Quando</th><th>O quê</th><th>Quem</th><th>Situação</th></tr></thead>
    <tbody>${lista.map((g) => `<tr>
      <td>${dataHora(g.inicio)}</td><td>${TIPOS[g.tipo]}</td>
      <td>${esc(g.nome || 'Sem nome')}<br><small class="suave">${esc(telefone(g.telefone))}</small></td>
      <td><select data-ag="${g.id}" aria-label="Situação">${[['confirmado', 'Confirmado'], ['compareceu', 'Compareceu'], ['faltou', 'Faltou'], ['cancelado', 'Cancelado']].map(([v, n]) => `<option value="${v}" ${g.status === v ? 'selected' : ''}>${n}</option>`).join('')}</select></td>
    </tr>`).join('')}</tbody></table></div></div>`;
  $$('[data-ag]', C).forEach((s) => (s.onchange = () => api('PATCH', `/api/academias/${a.id}/agendamentos/${s.dataset.ag}`, { status: s.value }).then(() => toast('Agendamento atualizado'), (e) => toast(e.message, true))));
}

// ---------- Parceiros (admin) ----------
async function telaParceiros(C) {
  const ps = await api('GET', '/api/parceiros');
  C.innerHTML = `<div class="folha"><h2>Cadastrar parceiro</h2>
      <form id="f-par" class="linha">
        <label class="campo"><span>Nome</span><input type="text" name="nome" required></label>
        <label class="campo"><span>E-mail</span><input type="email" name="email" required></label>
        <label class="campo"><span>Senha inicial</span><input type="text" name="senha" minlength="8" placeholder="em branco = gerar"></label>
        <div class="campo" style="flex:0 0 auto"><button class="btn">Cadastrar</button></div>
      </form><div id="nova-senha"></div></div>
    <div class="folha"><h2>Parceiros</h2><div style="overflow-x:auto"><table>
      <thead><tr><th>Nome</th><th>E-mail</th><th>Academias</th><th>Situação</th></tr></thead>
      <tbody>${ps.map((p) => `<tr><td>${esc(p.nome)}${p.papel === 'admin' ? ' <span class="pilula">admin</span>' : ''}</td><td>${esc(p.email)}</td><td>${p.academias}</td>
        <td>${p.id === EU.id ? '<span class="suave">você</span>' : `<button class="btn peq ${p.ativo ? 'claro' : ''}" data-par="${p.id}" data-ativo="${!p.ativo}">${p.ativo ? 'Desativar' : 'Reativar'}</button>`}</td></tr>`).join('')}</tbody>
    </table></div></div>`;
  $('#f-par', C).onsubmit = (e) => {
    e.preventDefault();
    comBotao(e.submitter, async () => {
      const r = await api('POST', '/api/parceiros', Object.fromEntries(new FormData(e.target)));
      await telaParceiros(C);
      $('#nova-senha', C).innerHTML = `<div class="aviso-caixa ok">Parceiro cadastrado. Envie para ${esc(r.nome)}:<br>Endereço: <b>${esc(location.origin)}</b><br>E-mail: <b>${esc(r.email)}</b><br>Senha: <b>${esc(r.senha_inicial)}</b><br><small class="suave">Esta senha não aparece de novo. Peça para trocar em "Minha conta".</small></div>`;
    });
  };
  $$('[data-par]', C).forEach((b) => (b.onclick = () => comBotao(b, async () => {
    if (b.dataset.ativo === 'false' && !confirm('Desativar este parceiro? Ele perde o acesso ao painel (as academias dele continuam funcionando).')) return;
    await api('PATCH', `/api/parceiros/${b.dataset.par}`, { ativo: b.dataset.ativo === 'true' });
    telaParceiros(C);
  })));
}

// ---------- Minha conta ----------
function telaConta(C) {
  C.innerHTML = `<div class="folha"><h2>${esc(EU.nome)}</h2><p class="suave">${esc(EU.email)}</p>
    <form id="f-senha" style="max-width:360px"><h3>Trocar senha</h3>
      <label class="campo"><span>Senha atual</span><input type="password" name="atual" required autocomplete="current-password"></label>
      <label class="campo"><span>Nova senha</span><input type="password" name="nova" minlength="8" required autocomplete="new-password"><small>Pelo menos 8 caracteres</small></label>
      <button class="btn">Trocar senha</button></form></div>`;
  $('#f-senha', C).onsubmit = (e) => {
    e.preventDefault();
    comBotao(e.submitter, async () => { await api('POST', '/api/eu/senha', Object.fromEntries(new FormData(e.target))); e.target.reset(); toast('Senha trocada'); });
  };
}

// ---------- Início ----------
$('#sair').onclick = async (e) => { e.preventDefault(); await fetch('/api/logout', { method: 'POST' }); location.replace('/'); };
window.addEventListener('hashchange', rotear);
window.novaAcademia = novaAcademia;

(async () => {
  aplicarTema();
  try { EU = await api('GET', '/api/eu'); } catch { return; }
  $('#quem').textContent = EU.nome;
  if (EU.papel === 'admin') $('#link-parceiros').classList.remove('oculto');
  await carregarAcademias();
  rotear();
})();
