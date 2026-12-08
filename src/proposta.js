// Proposta de preço para uma academia que pediu a MeuZapi pelo site.
// É só uma sugestão para o admin: nada é enviado sozinho à academia.
// Regra do Davi: mínimo R$ 97/mês, sem teto.

const MINIMO = 97;

// Volume de conversas é o que mais pesa no custo (mensagens, assistente, atenção da equipe).
const FAIXAS_MSG = { 'ate-20': ['até 20', 0], '20-50': ['20 a 50', 30], '50-100': ['50 a 100', 70], 'mais-100': ['mais de 100', 150] };

function adicionalAlunos(n) {
  if (n <= 100) return 0;
  if (n <= 300) return 50;
  if (n <= 600) return 100;
  if (n <= 1000) return 200;
  return 200 + Math.ceil((n - 1000) / 500) * 100;
}

// Preço de vitrine: termina em 7 (97, 147, 157...), nunca abaixo do mínimo
const final7 = (v) => Math.max(MINIMO, Math.ceil((v - 7) / 10) * 10 + 7);

function proporPreco(s) {
  const alunos = Math.max(0, parseInt(s.alunos, 10) || 0);
  const atendentes = Math.max(1, parseInt(s.atendentes, 10) || 1);
  const unidades = Math.max(1, parseInt(s.unidades, 10) || 1);
  const motivos = [{ txt: 'Base: assistente 24h, agenda e painel', valor: MINIMO }];

  const a = adicionalAlunos(alunos);
  if (a) motivos.push({ txt: `${alunos} alunos`, valor: a });
  const faixa = FAIXAS_MSG[s.mensagens_dia];
  if (faixa && faixa[1]) motivos.push({ txt: `${faixa[0]} mensagens por dia`, valor: faixa[1] });
  if (atendentes > 1) motivos.push({ txt: `${atendentes} atendentes no painel`, valor: (atendentes - 1) * 20 });

  const porUnidade = motivos.reduce((t, x) => t + x.valor, 0);
  let total = porUnidade;
  if (unidades > 1) {
    const extra = Math.round(porUnidade * 0.7) * (unidades - 1);
    motivos.push({ txt: `${unidades - 1} unidade${unidades > 2 ? 's' : ''} a mais (70% cada)`, valor: extra });
    total += extra;
  }
  const sugerido = final7(total);
  return {
    sugerido,
    faixa: [final7(sugerido * 0.85), final7(sugerido * 1.2)],
    motivos,
    porte: sugerido < 150 ? 'Estúdio ou academia pequena' : sugerido < 300 ? 'Academia média' : 'Academia grande',
  };
}

module.exports = { proporPreco, MINIMO, FAIXAS_MSG };
