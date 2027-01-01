// Controle do dono no painel (API em src/controle.js): liga/desliga, aviso no WhatsApp do dono,
// modo rascunho, aquecimento do número novo e relatório do piloto. Usa $, $$, esc, api, toast, comBotao, EU do app.js.
'use strict';
const ctlData = (d) => new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
const ctlDia = (d) => new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' });
const ctlFone = (n) => (n ? `(${n.slice(2, 4)}) ${n.slice(4, -4)}-${n.slice(-4)}` : '');
const ctlTempo = (s) => (s == null ? 'sem dados' : s < 60 ? `${s} s` : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`);

// Aba WhatsApp: bloco "Assistente" (liga/desliga + opções do dono)
async function telaControle(a, box) {
  const c = await api('GET', `/api/academias/${a.id}/controle`);
  const ligado = c.status === 'ativa';
  const ult = c.historico.find((h) => ['ligou', 'desligou', 'suspendeu'].includes(h.acao));
  const podeNumero = ['admin', 'academia'].includes(EU.papel);
  const aq = c.aquecimento;
  box.innerHTML = `<div class="folha"><h2>Assistente</h2>
      <p>${ligado ? 'O assistente está <b>ligado</b> e responde as mensagens que chegam.' : c.status === 'suspensa' ? 'A academia está <b>suspensa</b>: as mensagens chegam no painel, mas o assistente não responde.' : 'O assistente está <b>desligado</b>. As mensagens chegam no painel e a equipe responde.'}</p>
      ${ult ? `<p class="suave peq-txt" id="ctl-ultimo">${ult.acao === 'ligou' ? 'Ligado' : ult.acao === 'suspendeu' ? 'Suspenso' : 'Desligado'} por ${esc(ult.por)} em ${ctlData(ult.em)}</p>` : ''}
      ${c.status === 'suspensa' && EU.papel === 'academia' ? '<p class="suave peq-txt">Para religar, fale com o suporte da MeuZapi.</p>'
        : ligado ? '<button class="btn perigo" id="ctl-status" data-status="configurando">Desligar assistente</button>' : '<button class="btn" id="ctl-status" data-status="ativa">Ligar assistente</button>'}
    </div>
    <div class="folha"><h2>Aviso no seu WhatsApp</h2>
      <p class="suave">Quando uma conversa passar para a equipe, o WhatsApp da academia manda uma mensagem curta para o número do dono, com o primeiro nome do aluno e o motivo. Máximo de 10 avisos por hora.</p>
      ${(() => { const h = c.historico.find((x) => String(x.acao).startsWith('trocou o número')); return h ? `<p class="suave peq-txt">Número trocado por ${esc(h.por)} em ${ctlData(h.em)}</p>` : ''; })()}
      <form id="ctl-aviso">
        <label class="campo"><span>WhatsApp do dono (com DDD)</span><input type="tel" name="numero" inputmode="tel" autocomplete="tel" placeholder="11 91234-5678" value="${esc(ctlFone(c.aviso.numero))}" ${podeNumero ? '' : 'disabled'}>
          <small>${podeNumero ? 'Use o seu número pessoal, diferente do WhatsApp da academia. Mensagens deste número para a academia não recebem resposta do assistente.' : 'Só a academia cadastra este número.'}</small></label>
        <label class="check"><input type="checkbox" name="ativo" ${c.aviso.ativo ? 'checked' : ''}><span>Avisar no WhatsApp do dono</span></label>
        <div class="acoes"><button class="btn">Salvar aviso</button></div>
      </form>
    </div>
    <div class="folha"><h2>Modo rascunho</h2>
      <p class="suave">Bom para os primeiros dias: o assistente escreve a resposta, mas ela só sai depois que alguém da equipe aprova ou edita na Visão geral. Agendamentos já ficam reservados na agenda.</p>
      <label class="check"><input type="checkbox" id="ctl-rascunho" ${c.rascunho.ativo ? 'checked' : ''}><span>Aprovar as respostas antes de enviar</span></label>
    </div>
    <div class="folha"><h2>Aquecimento do número</h2>
      <p>${aq.ate ? `<b>Número novo em aquecimento até ${ctlDia(aq.ate)}.</b> ` : aq.desde ? 'Aquecimento concluído. ' : 'O aquecimento começa quando você conecta o WhatsApp. '}Nos primeiros dias o assistente responde menos por minuto e por dia e não manda mensagens de retomada (follow-up). Passou do limite, a conversa vai para a equipe. Reduz o risco de bloqueio, não elimina.</p>
      <form id="ctl-aq" class="linha-campos" style="display:flex;flex-wrap:wrap;gap:.5rem 1rem">
        <label class="campo"><span>Dias</span><input type="number" name="dias" min="0" max="30" value="${aq.dias}"></label>
        <label class="campo"><span>Respostas por minuto</span><input type="number" name="por_minuto" min="1" max="${c.limite_normal}" value="${aq.por_minuto}"></label>
        <label class="campo"><span>Respostas por dia</span><input type="number" name="por_dia" min="10" max="2000" value="${aq.por_dia}"></label>
        <div class="acoes" style="align-self:end"><button class="btn neutro">Salvar limites</button></div>
      </form>
    </div>`;
  const salvar = async (corpo, msg) => { await api('PUT', `/api/academias/${a.id}/controle`, corpo); toast(msg); };
  const bt = $('#ctl-status', box);
  if (bt) bt.onclick = () => comBotao(bt, async () => {
    const desligar = bt.dataset.status !== 'ativa';
    if (desligar && !confirm('Desligar o assistente? Ele para de responder todas as conversas. As mensagens continuam chegando no painel e dá para religar aqui.')) return;
    await api('POST', `/api/academias/${a.id}/status`, { status: bt.dataset.status });
    toast(desligar ? 'Assistente desligado' : 'Assistente ligado');
    await carregarAcademias();
    rotear();
  });
  $('#ctl-aviso', box).onsubmit = (e) => { e.preventDefault(); comBotao(e.submitter, async () => {
    const f = new FormData(e.target);
    await salvar({ aviso: { ativo: f.get('ativo') === 'on', ...(podeNumero ? { numero: f.get('numero') } : {}) } }, 'Aviso salvo');
  }); };
  $('#ctl-rascunho', box).onchange = (e) => salvar({ rascunho: { ativo: e.target.checked } }, e.target.checked ? 'Modo rascunho ligado' : 'Modo rascunho desligado')
    .catch((err) => { e.target.checked = !e.target.checked; toast(err.message, true); });
  $('#ctl-aq', box).onsubmit = (e) => { e.preventDefault(); comBotao(e.submitter, async () => {
    const f = Object.fromEntries(new FormData(e.target));
    await salvar({ aquecimento: f }, 'Limites salvos');
    telaControle(a, box);
  }); };
}

// Visão geral: respostas esperando aprovação + relatório do piloto
async function blocosDono(a, box) {
  const [rs, p] = await Promise.all([veConversas() ? api('GET', `/api/academias/${a.id}/rascunhos`).catch(() => []) : [], api('GET', `/api/academias/${a.id}/piloto`).catch(() => null)]);
  const cartao = (r) => `<div class="rascunho" data-rid="${r.id}" style="padding:.75rem 0;border-top:1px solid var(--linha)">
      <div><b>${esc(r.nome || telefone(r.telefone))}</b> <a class="peq-txt" href="#/a/${a.id}/atendimentos/${r.lead_id}">abrir conversa</a></div>
      ${r.pergunta ? `<p class="suave peq-txt" style="margin:.3rem 0">Aluno: ${esc(r.pergunta)}</p>` : ''}
      <label class="campo"><span>Resposta sugerida${r.acao === 'transbordo' ? ' (conversa vai para a equipe)' : r.acao === 'consultar' ? ' (pedido de horário fica na Agenda para a equipe confirmar)' : ''}</span><textarea rows="3" maxlength="4000">${esc(r.texto)}</textarea></label>
      <span class="botoes"><button class="btn peq" data-r="enviar">Enviar</button><button class="btn neutro peq" data-r="descartar">Descartar</button></span></div>`;
  const piloto = !p ? '' : !p.comecou ? `<div class="folha" style="max-width:none" id="piloto"><h2>Relatório do piloto (14 dias)</h2><p class="suave">Começa na primeira resposta do assistente a um aluno.</p></div>`
    : `<div class="folha" style="max-width:none" id="piloto"><h2>Relatório do piloto ${p.terminou ? '(14 dias, final)' : `· dia ${p.dia} de 14`}</h2>
      <p class="suave peq-txt">De ${ctlDia(p.inicio)} a ${ctlDia(new Date(p.fim).getTime() - 1)}. Números do banco, sem estimativa.</p>
      <div class="numeros">
        <div class="numero"><b>${p.conversas}</b><span>conversas atendidas pelo assistente</span></div>
        <div class="numero"><b>${p.agendamentos}</b><span>agendamentos marcados</span></div>
        <div class="numero"><b>${ctlTempo(p.tempo_medio_s)}</b><span>tempo médio de resposta${p.tempo_n ? ` (${p.tempo_n})` : ''}</span></div>
        <div class="numero"><b>${p.transbordos}</b><span>passadas para a equipe</span></div>
        <div class="numero"><b>${p.fora_horario}</b><span>respostas fora do horário comercial</span></div>
        <div class="numero"><b>${p.contatos_novos}</b><span>contatos novos</span></div>
      </div>
      <p class="suave peq-txt">Fora do horário comercial = antes das 8h, depois das 18h, sábado e domingo (Brasília).</p>
      <span class="botoes"><button class="btn neutro peq" id="piloto-copiar">Copiar resumo</button></span></div>`;
  box.innerHTML = `${rs.length ? `<div class="folha" style="max-width:none" id="rascunhos"><h2>Respostas esperando sua aprovação (${rs.length})</h2>${rs.map(cartao).join('')}</div>` : ''}${piloto}`;
  $$('[data-r]', box).forEach((b) => (b.onclick = () => comBotao(b, async () => {
    const c = b.closest('[data-rid]');
    await api('POST', `/api/academias/${a.id}/rascunhos/${c.dataset.rid}`, { acao: b.dataset.r, texto: $('textarea', c).value });
    toast(b.dataset.r === 'enviar' ? 'Resposta enviada' : 'Rascunho descartado');
    blocosDono(a, box);
  })));
  const cp = $('#piloto-copiar', box);
  if (cp) cp.onclick = () => copiar(`Piloto MeuZapi · ${a.nome} (${ctlDia(p.inicio)} a ${ctlDia(new Date(p.fim).getTime() - 1)}, dia ${p.dia} de 14)\n`
    + `Conversas atendidas: ${p.conversas}\nAgendamentos marcados: ${p.agendamentos}\nTempo médio de resposta: ${ctlTempo(p.tempo_medio_s)}\n`
    + `Passadas para a equipe: ${p.transbordos}\nRespostas fora do horário comercial: ${p.fora_horario}\nContatos novos: ${p.contatos_novos}`);
}
window.telaControle = telaControle;
window.blocosDono = blocosDono;
