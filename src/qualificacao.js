// Qualificação automática do lead da MeuZapi pela conversa do WhatsApp de vendas (só a academia "casa" da MeuZapi).
// Pontuação simples e explicável: cada critério confirmado soma pontos fixos; passou do LIMIAR → marca "lead qualificado"
// e dispara o MESMO sinal da marcação manual (sinais.aoEtapa → ponte, que só envia se ligada e com consentimento).
// "Virou cliente" continua manual (valor final no pedido). Admin pode desfazer; desfazer não reenvia nada.
// Gymates fica fora (jurídico 31/12). Migração: db/migracoes/2026-12-31-qualificacao.sql.
const db = require('./db');
const sinais = require('./sinais');

// Pesos e limiar (mude aqui). Com 7: dono/gestor E interesse real são obrigatórios, mais porte ou cidade.
const PESOS = { dono: 3, interesse: 3, porte: 2, cidade: 1 };
const LIMIAR = 7;
const SEM_COLUNA = ['42703', '42P01'];

const normal = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const R = {
  naoDono: /\b(nao sou (o |a )?(dono|dona|proprietari[oa]|socio|socia|gestor|gestora|gerente)|sou (aluno|aluna|cliente da academia))\b/,
  dono: /\b(sou (o |a )?(dono|dona|proprietari[oa]|socio|socia|gestor|gestora|gerente|coordenador|coordenadora|responsavel)|(minha|nossa) (academia|escola|unidade)|(meu|nosso) (estudio|studio|box|ct)|tenho (uma? )?(academia|estudio|studio|box))\b/,
  cidade: /\b(?:sou de|fico em|ficamos em|estamos em|moro em|aqui em|academia em|estudio em|somos de)\s+([a-z][a-z ]{2,30}?)(?=[,.!?\n]|\s+(?:e|com|ha|faz|tem)\b|$)/,
  porte: /\b(\d{1,3}(?:\.\d{3})?|\d{2,5})\s*(?:alunos|alunas|clientes|matriculados|ativos|pessoas treinando)\b/,
  interesse: [
    [/\b(testar|teste gratis|periodo de teste|quero (um )?teste)\b/, 'pediu teste'],
    [/\b(demonstracao|demonstrar|demo|apresentacao)\b/, 'pediu demonstração'],
    [/\b(preco|valor|quanto (custa|fica|sai|e)|mensalidade|planos?)\b/, 'perguntou preço'],
    [/\b(horario|agendar|marcar (uma )?(conversa|reuniao|ligacao)|reuniao|ligacao|me liga)\b/, 'pediu horário'],
    [/\b(quero (contratar|assinar|comecar|usar)|como (faco|faz) para (contratar|assinar|comecar))\b/, 'quer contratar'],
  ],
};

// Entrada: textos do lead (só mensagens recebidas) + dados do pedido. Saída: pontos, critérios e motivo curto.
function pontuar({ textos = [], cidade = null, alunos = 0 } = {}) {
  const t = normal(textos.join('\n'));
  const crit = [];
  const motivo = [];
  if (!R.naoDono.test(t) && R.dono.test(t)) { crit.push('dono'); motivo.push('dono/gestor'); }
  const intr = R.interesse.filter(([re]) => re.test(t)).map(([, rot]) => rot);
  if (intr.length) { crit.push('interesse'); motivo.push(intr.slice(0, 2).join(', ')); }
  const mp = t.match(R.porte);
  const nAlunos = mp ? Number(mp[1].replace('.', '')) : Number(alunos) || 0;
  if (nAlunos > 0) { crit.push('porte'); motivo.push(`${nAlunos} alunos`); }
  const mc = String(cidade || '').trim() ? null : t.match(R.cidade);
  const cid = String(cidade || '').trim() || (mc ? mc[1].trim() : '');
  if (cid) { crit.push('cidade'); motivo.push(cid.slice(0, 40)); }
  const pontos = crit.reduce((s, c) => s + PESOS[c], 0);
  return { pontos, criterios: crit, qualifica: pontos >= LIMIAR, motivo: `${pontos}/${LIMIAR} pts: ${motivo.join(' + ') || 'nada confirmado'}`.slice(0, 200) };
}

// Mesmo número com ou sem 55 e com ou sem o 9 da frente: DDD + 8 últimos dígitos
function chaveFone(f) {
  let d = String(f || '').replace(/\D/g, '');
  if (d.length >= 12 && d.startsWith('55')) d = d.slice(2);
  if (d.length < 10) return null;
  return { ddd: d.slice(0, 2), fim: d.slice(-8) };
}

// Qual academia é o WhatsApp de vendas da MeuZapi: ajuste 'vendas_academia_id' (sem ele, nada roda). Cache de 1 min.
let casa = { id: null, ate: 0 };
async function academiaVendas() {
  if (Date.now() < casa.ate) return casa.id;
  const v = await db.ajuste('vendas_academia_id').catch(() => null);
  casa = { id: /^\d{1,9}$/.test(String(v || '')) ? Number(v) : null, ate: Date.now() + 60e3 };
  return casa.id;
}
const _zerarCache = () => { casa = { id: null, ate: 0 }; };

// Chamado a cada mensagem recebida (src/motor.js). Nunca derruba o atendimento.
async function aoMensagem(academia, lead) {
  try {
    if (!academia || academia.id !== await academiaVendas()) return null;
    const k = chaveFone(lead.telefone);
    if (!k) return null;
    const cands = await db.q(`SELECT id, email, whatsapp, responsavel, cidade, alunos FROM solicitacoes
      WHERE right(regexp_replace(whatsapp, '\\D', '', 'g'), 8) = $1 AND qualificado_em IS NULL AND qualificado_desfeito_em IS NULL
        AND status <> 'perdida' ORDER BY criado_em DESC LIMIT 5`, [k.fim]);
    const s = cands.find((c) => chaveFone(c.whatsapp)?.ddd === k.ddd);
    if (!s) return null;
    const textos = (await db.q("SELECT texto FROM mensagens WHERE lead_id = $1 AND direcao = 'entrada' ORDER BY id DESC LIMIT 40", [lead.id])).map((m) => m.texto);
    const r = pontuar({ textos, cidade: s.cidade, alunos: s.alunos });
    if (!r.qualifica) return { qualificou: false, ...r };
    // Só marca uma vez (corrida entre duas mensagens: o UPDATE condicional decide quem marca)
    const ok = await db.q1(`UPDATE solicitacoes SET qualificado_em = now(), qualificado_auto = true, qualificado_motivo = $2, qualificado_criterios = $3,
        qualificado_pontos = $4 WHERE id = $1 AND qualificado_em IS NULL AND qualificado_desfeito_em IS NULL RETURNING id`, [s.id, r.motivo, r.criterios, r.pontos]);
    if (!ok) return null;
    await sinais.aoEtapa(s, 'LeadQualificado'); // mesmo caminho da marcação manual (event_id qualificado-<id>)
    return { qualificou: true, solicitacao: s.id, ...r };
  } catch (e) {
    if (!SEM_COLUNA.includes(e.code)) console.error('[qualificacao]', e.message);
    return null;
  }
}

function montar(app, { rota, Erro, logado, soAdmin }) {
  // Desfazer a marcação (do assistente ou manual): limpa a data e trava a remarcação automática. Não manda nada para a ponte.
  app.post('/api/qualificacao/:sid/desfazer', logado, soAdmin, rota(async (req, res) => {
    if (!/^\d{1,9}$/.test(req.params.sid)) throw new Erro(404, 'Pedido não encontrado');
    const s = await db.q1(`UPDATE solicitacoes SET qualificado_em = NULL, qualificado_auto = false, qualificado_desfeito_em = now(), ultimo_contato_em = now()
        WHERE id = $1 RETURNING id, qualificado_em, qualificado_auto, qualificado_motivo, qualificado_criterios, qualificado_pontos, qualificado_desfeito_em`, [req.params.sid])
      .catch((e) => { if (SEM_COLUNA.includes(e.code)) throw new Erro(409, 'Aplique a migração 2026-12-31-qualificacao.sql'); throw e; });
    if (!s) throw new Erro(404, 'Pedido não encontrado');
    res.json(s);
  }));
}

module.exports = { pontuar, chaveFone, aoMensagem, montar, PESOS, LIMIAR, _zerarCache };
