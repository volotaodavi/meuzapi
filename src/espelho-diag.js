// Aba "O que fazer" (Diagnóstico do gestor-trafego, seção 4 e 6.2 da espec): regras aplicadas linha a linha, só leitura.
// Função pura: recebe linhas já montadas (nosso banco + API quando ligada) e devolve achados. Nada é executado na Meta.
// Estado de cada regra: disparou | ok | precisa da API | aguardando número do Davi | pouco dado.
const POUCO = 5;        // menos de 5 pedidos no período: "pouco dado", fora de comparação (6.1)
const APRENDE = 50;     // ~50 resultados na semana para sair do aprendizado (Meta)
const MIN_IMP = 1000, MIN_ANUNCIOS = 3; // mediana só com 3 anúncios de 1.000+ exibições (6.2)
const FS = 'FAZ SOZINHO', PD = 'PRECISA DO DAVI', FA = 'FAZ E AVISA';
const SEM_API = 'Insights da Meta / GAQL do Google (ads_read)';

const f1 = (v) => (Math.round(v * 10) / 10).toLocaleString('pt-BR');
const rs = (v) => `R$ ${v.toFixed(2).replace('.', ',')}`;
const mediana = (ns) => { const v = [...ns].sort((a, b) => a - b); const m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
const cpq = (l) => (l.gasto !== null && l.gasto !== undefined && l.qualificados ? l.gasto / l.qualificados : null);

function diagnosticar({ conjuntos = [], anuncios = [], campanhas = [], sinal = null, ajustes = {}, api = false, ponteLigada = false }) {
  const L = [];
  const ach = (regra, faixa, acao) => (x) => L.push({ estado: 'disparou', regra, faixa, acao, fonte: SEM_API, nivel: 'conjunto', ...x });
  const geral = (regra, faixa, estado, numero, fonte = SEM_API, acao = '') => L.push({ estado, regra, faixa, nivel: 'conta', nome: 'Conta', numero, fonte, acao });
  const cpl = Number(ajustes.trafego_cpl_limite) > 0 ? Number(ajustes.trafego_cpl_limite) : null;
  const alvo = Number(ajustes.trafego_custo_qualificado_alvo) > 0 ? Number(ajustes.trafego_custo_qualificado_alvo) : null;
  const faltam = [!cpl && 'trafego_cpl_limite', !alvo && 'trafego_custo_qualificado_alvo'].filter(Boolean);
  const comGasto = (ls) => ls.filter((l) => l.gasto !== null && l.gasto !== undefined);

  // 1 e 2. Aprendizado e aprendizado limitado (por conjunto: orçamento é do conjunto)
  if (!api) { geral('Aprendizado', FS, 'precisa da API', 'Situação do conjunto vem da Meta'); geral('Aprendizado limitado', PD, 'precisa da API', 'Resultados em 7 dias vêm da Meta'); } else {
    let n = 0;
    for (const c of comGasto(conjuntos)) {
      const r = c.resultados || 0;
      if (c.veiculacao === 'Aprendizado') { n++; ach('Aprendizado', FS, `Não mexer; faltam ${Math.max(0, APRENDE - r)} resultados para ~50 na semana`)({ nome: c.nome, numero: `${r} resultados em 7 dias` }); }
      else if (c.aprendizado === 'FAIL' || r < APRENDE) { n++; ach('Aprendizado limitado', PD, 'Juntar conjuntos ou ampliar público antes de subir verba')({ nome: c.nome, numero: `${r} resultados em 7 dias (< ${APRENDE})` }); }
    }
    if (!n) geral('Aprendizado', FS, 'ok', 'Nenhum conjunto em aprendizado');
  }

  // 3. Pausar anúncio: gasto >= 2x CPL limite sem pedido, ou CPL > limite com gasto >= 3x limite; nunca o último ativo do conjunto
  if (!cpl) geral('Pausar anúncio', FS, 'aguardando número do Davi', 'Falta trafego_cpl_limite (custo máximo por pedido)', 'ajustes');
  else if (!api) geral('Pausar anúncio', FS, 'precisa da API', `CPL limite ${rs(cpl)}; gasto por anúncio vem da Meta`);
  else {
    const ativos = (pai) => anuncios.filter((a) => a.pai === pai && a.veiculacao === 'Ativa').length;
    let n = 0;
    for (const a of comGasto(anuncios)) {
      const cplReal = a.leads ? a.gasto / a.leads : null;
      const dispara = (a.gasto >= 2 * cpl && !a.leads) || (cplReal !== null && cplReal > cpl && a.gasto >= 3 * cpl);
      if (dispara && a.veiculacao === 'Ativa' && ativos(a.pai) > 1) {
        n++; ach('Pausar anúncio', FS, 'Pausar (conferir 72 h no ar)')({ nivel: 'anuncio', nome: a.nome, numero: `gasto ${rs(a.gasto)}, ${a.leads || 0} pedidos, limite ${rs(cpl)}`, fonte: `${SEM_API} + nosso banco` });
      }
    }
    if (!n) geral('Pausar anúncio', FS, 'ok', `Nenhum anúncio acima do limite de ${rs(cpl)}`);
  }

  // 4. Redistribuir: mesma campanha, custo por pedido bom de A < metade do de B, nenhum em aprendizado
  if (!api) geral('Redistribuir', FS, 'precisa da API', 'Custo por pedido bom precisa do gasto');
  else {
    let n = 0;
    const ok = comGasto(conjuntos).filter((c) => (c.leads || 0) >= POUCO && cpq(c) !== null && c.veiculacao !== 'Aprendizado');
    for (const a of ok) for (const b of ok) {
      if (a !== b && a.pai === b.pai && cpq(a) < cpq(b) / 2) {
        n++; ach('Redistribuir', FS, 'Mover até 20% de B para A, total igual (conferir última mudança > 72 h)')({ nome: `${a.nome} ← ${b.nome}`, numero: `por pedido bom ${rs(cpq(a))} x ${rs(cpq(b))}`, fonte: `${SEM_API} + nosso banco` });
      }
    }
    if (!n) geral('Redistribuir', FS, 'ok', 'Nenhum par com custo por pedido bom menor que a metade');
  }

  // 5. Fadiga: precisa da leitura semana a semana (time_increment=7)
  geral('Cansaço do anúncio', PD, 'precisa da API', 'Frequência e % que clicou semana a semana (time_increment=7)');

  // 6. Divergência Meta x nosso > 20%
  if (!api) geral('Diferença Meta x nosso', FS, 'precisa da API', 'Resultados da Meta vêm da API');
  else {
    let n = 0;
    for (const c of campanhas.filter((x) => x.lead_meta !== null && x.lead_meta !== undefined && (x.leads || 0) >= POUCO)) {
      const d = ((c.lead_meta - c.leads) / c.leads) * 100;
      if (Math.abs(d) > 20) { n++; ach('Diferença Meta x nosso', FS, 'Conferir tag e UTM antes de decidir')({ nivel: 'campanha', nome: c.nome, numero: `Meta ${c.lead_meta} x nosso ${c.leads} (${f1(d)}%)`, fonte: `${SEM_API} + nosso banco` }); }
    }
    if (!n) geral('Diferença Meta x nosso', FS, 'ok', 'Nenhuma campanha acima de 20%');
  }

  // 7. Sinal fraco: % com e-mail ou telefone no Lead < 50% (nosso banco, roda de verdade)
  const fonteSinal = 'ponte_fila (Lead, 7 dias)';
  if (!sinal || sinal.total < POUCO) geral('Sinal fraco', FS, 'pouco dado', `${sinal?.total || 0} Leads em 7 dias (mín. ${POUCO})`, fonteSinal);
  else {
    const pe = (sinal.email / sinal.total) * 100, pt = (sinal.telefone / sinal.total) * 100;
    const num = `e-mail ${f1(pe)}%, telefone ${f1(pt)}% de ${sinal.total} Leads`;
    if (pe < 50 || pt < 50) L.push({ estado: 'disparou', regra: 'Sinal fraco', faixa: FS, nivel: 'conta', nome: 'Conta', numero: num, fonte: fonteSinal, acao: 'Rever formulário e caixa de aceite' });
    else geral('Sinal fraco', FS, 'ok', num, fonteSinal);
  }

  // 8. Escada do evento: qualificados/semana no conjunto >= 50 (nosso banco)
  const fonteQ = 'nosso banco (pedidos bons, 7 dias)';
  const top = [...conjuntos].sort((a, b) => (b.qualificados || 0) - (a.qualificados || 0))[0];
  const sobe = conjuntos.filter((c) => (c.qualificados || 0) >= APRENDE);
  for (const c of sobe) ach('Escada do evento', PD, 'Pode subir otimização para LeadQualificado')({ nome: c.nome, numero: `${c.qualificados} pedidos bons em 7 dias`, fonte: fonteQ });
  if (!sobe.length) geral('Escada do evento', PD, 'ok', top ? `Maior: ${top.qualificados || 0} ${(top.qualificados || 0) === 1 ? "pedido bom" : "pedidos bons"} em 7 dias (${top.nome}); sobe com ${APRENDE}` : `Nenhum pedido bom em 7 dias; sobe com ${APRENDE}`, fonteQ);

  // 9 e 10. Gancho fraco / Meio fraco (marketing, 6.2): mediana da própria conta, só anúncio com 5+ pedidos
  const vid = anuncios.filter((a) => a.video && a.video.segurou3s !== null && (a.impressoes || 0) >= MIN_IMP);
  if (!api) { geral('Gancho fraco', FA, 'precisa da API', 'Segurou 3 s vem da Meta'); geral('Meio fraco', FA, 'precisa da API', 'Assistiu até o fim vem da Meta'); }
  else if (vid.length < MIN_ANUNCIOS) { geral('Gancho fraco', FA, 'pouco dado', `${vid.length} anúncios de vídeo com ${MIN_IMP}+ exibições (mín. ${MIN_ANUNCIOS})`); geral('Meio fraco', FA, 'pouco dado', 'idem'); }
  else {
    const mH = mediana(vid.map((a) => a.video.segurou3s)), mC = mediana(vid.filter((a) => a.ctr !== null).map((a) => a.ctr)), mF = mediana(vid.filter((a) => a.video.ate_fim !== null).map((a) => a.video.ate_fim));
    let n = 0;
    for (const a of vid.filter((x) => (x.leads || 0) >= POUCO)) {
      if (a.video.segurou3s < mH && a.ctr !== null && a.ctr < mC) { n++; ach('Gancho fraco', FA, 'Refazer quadro 0')({ nivel: 'anuncio', nome: a.nome, numero: `segurou 3 s ${f1(a.video.segurou3s * 100)}% (mediana ${f1(mH * 100)}%), % que clicou ${f1(a.ctr)}%` }); }
      else if (a.video.segurou3s > mH && a.video.ate_fim !== null && a.video.ate_fim < mF) { n++; ach('Meio fraco', FA, 'Cortar o meio, ver curva 25/50%')({ nivel: 'anuncio', nome: a.nome, numero: `assistiu até o fim ${f1(a.video.ate_fim * 100)}% (mediana ${f1(mF * 100)}%)` }); }
    }
    if (!n) geral('Gancho fraco', FA, 'ok', 'Nenhum anúncio com 5+ pedidos abaixo da mediana');
  }

  return { simulado: !ponteLigada, faltam, linhas: L };
}

module.exports = { diagnosticar, mediana, POUCO };
