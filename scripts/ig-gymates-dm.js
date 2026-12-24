#!/usr/bin/env node
// Comentou uma palavra-chave (GYMATES, ATENDIMENTO; ZAP e XP prontas e desligadas) num post do @meuzapi -> recebe a resposta no direct
// (private reply oficial da Meta) e uma resposta pública curta. A Meta só aceita 1 private reply por comentário: o comment_id
// é gravado em ESTADO logo depois que a DM sai (antes da resposta pública) e nunca recebe outra. Também pula se o @meuzapi já respondeu.
// ESTADO (scripts/estado/ig-dm-enviados.json) é versionado: depois de rodar sem --seco, commitar o arquivo.
// O token vem do ambiente (proxy injeta em graph.facebook.com). Nunca imprimir token.
// Uso: NODE_USE_ENV_PROXY=1 node scripts/ig-gymates-dm.js [--seco]   (--seco = só lista o que faria;
// sem NODE_USE_ENV_PROXY o fetch do Node não passa pelo proxy e a Graph responde "Provide valid app ID")
'use strict';

const fs = require('fs');
const path = require('path');

const G = 'https://graph.facebook.com/v23.0';
const IG = process.env.IG_USER_ID || '17841472666653774';
const CONTA = 'meuzapi';
const JANELA_MS = 7 * 24 * 3600 * 1000; // a Meta só aceita private reply até 7 dias depois do comentário
const SECO = process.argv.includes('--seco');
const ESTADO = process.env.IG_DM_ESTADO || path.join(__dirname, 'estado', 'ig-dm-enviados.json');

function lerEstado(arq = ESTADO) {
  try {
    const j = JSON.parse(fs.readFileSync(arq, 'utf8'));
    return new Set(Array.isArray(j) ? j.filter((x) => typeof x === 'string') : []);
  } catch (e) {
    if (e.code === 'ENOENT') return new Set();
    throw e; // estado ilegível: parar em vez de arriscar 2ª DM
  }
}

function gravarEstado(ids, arq = ESTADO) {
  fs.mkdirSync(path.dirname(arq), { recursive: true });
  const tmp = `${arq}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify([...ids].sort(), null, 1) + '\n');
  fs.renameSync(tmp, arq);
}

// Tabela palavra -> resposta privada (mesmos textos da ROTINA.md, seção C). A primeira palavra que bater vence.
// mensagem: o que vai no direct; reserva: texto se a API recusar o cartão; publica: resposta no comentário.
// ativa: false = palavra pronta mas desligada (o script lê comentários de todos os posts; ligar só quando um post pedir a palavra).
const DM_GYMATES = { // o público é o dono da academia, que ativa a Gymates para os alunos.
  mensagem: { text: 'Oi! Que bom 😊 Com a Gymates seus alunos ganham XP, foguinho e ranking, e no painel você vê quem sumiu. '
    + 'Conta um pouco da academia aqui que a gente te chama pra ativar: https://meuzapi.vercel.app/solicitar' },
  publica: 'Te mandei no direct! 📩',
};
const DM_MEUZAPI = { // cartão do ATENDIMENTO para /solicitar.
  mensagem: { attachment: { type: 'template', payload: { template_type: 'generic', elements: [{
    title: 'O WhatsApp da sua academia respondendo 24h',
    subtitle: 'Academia, box, estúdio ou luta: atende, agenda aula e chama quem sumiu.',
    buttons: [{ type: 'web_url', url: 'https://meuzapi.vercel.app/solicitar', title: 'Quero na minha academia' }],
  }] } } },
  reserva: { text: 'Oi! Que bom 😊 A MeuZapi deixa o WhatsApp da sua academia, box, estúdio ou clube de luta respondendo 24h, '
    + 'agendando aula e chamando quem sumiu. Conta um pouco de vocês aqui que a gente te chama: https://meuzapi.vercel.app/solicitar' },
  publica: 'Te mandei no direct 📩',
};
const DM_PILOTO = { // CTA "Comente PILOTO e receba na DM como funciona o piloto de 14 dias" (V4, DECISOES 24/12). Sem preço nem emoji.
  mensagem: { text: 'Oi! O piloto funciona assim: por 14 dias, sem custo, o assistente responde o WhatsApp da sua academia 24h '
    + 'só com o que você cadastrar no painel (horários, planos, perguntas frequentes), agenda aula experimental e chama alguém '
    + 'da equipe quando precisa. Você conecta lendo um QR Code, nada para instalar.\n\n'
    + 'Conta um pouco da academia aqui que a gente te chama para começar: https://meuzapi.vercel.app/solicitar' },
  publica: 'Te mandei no direct!',
};
const DM_ZAP = { // carrossel ZAP "O que seu WhatsApp perde depois das 21h" (marketing/carrossel-zap/dm-zap.txt, 897 caracteres).
  mensagem: { text: 'Oi! Aqui estão as 5 respostas da noite. Troque os horários pelos seus.\n\n'
    + '1. Aula experimental: "Tem sim! Amanhã às 7h ou às 19h. Qual fica melhor pra você?"\n'
    + '2. Quanto tá: "Te mando os planos agora. Você vai treinar mais de manhã ou à noite? Assim te mostro o que encaixa."\n'
    + '3. Iniciante: "Tem, e ninguém começa sabendo. A turma de quinta, 19h, é a mais tranquila pra estrear. Reservo uma vaga?"\n'
    + '4. Com amigo: "Pode! Vocês fazem a aula experimental juntos. Me manda o nome dele que eu já coloco os dois na lista."\n'
    + '5. Abre que horas: "Hoje a gente abre às 7h e vai até as 22h. Que horas você vem? Me fala seu nome que eu aviso a recepção."\n\n'
    + 'Mensagem de ausência no WhatsApp Business: Ferramentas comerciais > Mensagem de ausência > ligar > Programação: Fora do horário comercial.\n\n'
    + 'E quando quiser que a resposta saia na hora, de madrugada: https://meuzapi.vercel.app/solicitar' },
  publica: 'Te mandei no direct!',
};
const DM_SEMANAS = { // carrossel "6 semanas" (marketing/carrossel-6semanas/dm.txt, 823 caracteres).
  mensagem: { text: 'Oi! Aqui está o plano das 6 semanas do aluno novo para salvar.\n\n'
    + 'Semanas 1 e 2, constância: na matrícula, combine os dias e o horário fixo da semana. O estudo achou cerca de 4 treinos por semana.\n\n'
    + 'Semanas 3 e 4, treino simples: ficha curta, poucos exercícios, sempre na mesma ordem. Ele chega e já sabe o que fazer.\n\n'
    + 'Semanas 5 e 6, ambiente e prazer: chame pelo nome, apresente quem treina no mesmo horário e pergunte do que ele mais gosta no treino. Mantenha isso na ficha.\n\n'
    + 'Toda semana: confira quantos treinos cada novato fez e converse pessoalmente com quem ficou abaixo da meta.\n\n'
    + 'Fonte: Kaushal e Rhodes (2015), estudo com 111 alunos novos acompanhados por 12 semanas, Journal of Behavioral Medicine.\n\n'
    + 'A divisão por semanas é uma sugestão nossa.\n\n'
    + 'Quer ver a Gymates na sua academia? https://meuzapi.vercel.app/solicitar' },
  publica: 'Te mandei no direct!',
};
const DM_DUELO = { // Reels "Duelo entre alunos" (marketing/reel/dm-duelo.txt).
  mensagem: { text: 'Oi! Aqui está o roteiro da primeira semana de duelos na sua academia, para salvar.\n\n'
    + 'Por que funciona: num estudo com 602 adultos, o grupo que competia foi o que mais aumentou os passos por dia (Patel et al., JAMA Internal Medicine, 2019).\n\n'
    + '1. Escolha 2 alunos que já se provocam no treino e peça pra eles abrirem o primeiro duelo: Treino > Desafiar alguém > Quem treina mais dias > 7 dias, sem aposta (aposta 0).\n\n'
    + '2. Conte na recepção e no grupo da academia que o duelo começou. Com plateia o duelo fica mais divertido.\n\n'
    + '3. No meio da semana, comente o placar com os dois, ao vivo, no salão.\n\n'
    + '4. No fim, quem vence leva +50 XP. Com aposta 0, quem perde não perde nada e pode pedir revanche. Sem dinheiro e sem castigo, só o placar.\n\n'
    + '5. Na semana seguinte, cada um desafia um aluno novo. Assim o duelo espalha sozinho.\n\n'
    + 'Quer ativar a Gymates na sua academia? https://meuzapi.vercel.app/solicitar' },
  publica: 'Te mandei no direct!',
};
// Palavra sozinha ou pedido curto ("quero o ZAP", "me manda atendimento"), com @menção antes, pontuação e emoji livres.
// Frase comum ("me chama no zap") não dispara. Regra do ceo de 23/12.
const S = '[^\\p{L}\\p{N}]';
const pedidoCurto = (palavra) => new RegExp(
  `^(?:\\s*@[\\w.]+\\s)*${S}*(?:(?:(?:eu${S}+)?quero|(?:me${S}+)?manda)${S}+(?:(?:o|a|um|uma)${S}+)?)?${palavra}${S}*$`, 'iu');
const PALAVRAS = [
  { nome: 'GYMATES', re: /\bgymates\b/i, ...DM_GYMATES },
  // ATENDIMENTO: Reels "demorou no WhatsApp, o aluno fechou com a concorrente".
  { nome: 'ATENDIMENTO', re: pedidoCurto('atendimento'), ...DM_MEUZAPI },
  // PILOTO: explica o piloto de 14 dias + /solicitar. Pronta e desligada; ligar no dia em que o Davi publicar o 1º post com PILOTO.
  // Não é TESTE: TESTE (09/12) prometia teste manual do Davi como aluno (marketing/diretor/ROTINA.md § C).
  { nome: 'PILOTO', re: pedidoCurto('piloto'), ativa: false, ...DM_PILOTO },
  // ZAP (MeuZapi) e XP (Gymates): plano de 30 dias, aprovadas pelo ceo em 22/12; esperam o ok do Davi para ligar.
  { nome: 'ZAP', re: pedidoCurto('zap'), ativa: true, ...DM_ZAP },
  // SEMANAS (carrossel 6 semanas): pronta, desligada; ligar só com o ok do Davi.
  { nome: 'SEMANAS', re: /\bsemanas\b/i, ativa: false, ...DM_SEMANAS },
  // DUELO (Reels duelo entre alunos): ligada com o ok do Davi em 23/12.
  { nome: 'DUELO', re: /\bduelo\b/i, ativa: true, ...DM_DUELO },
  // XP só se o comentário for a palavra sozinha (com pontuação/emoji), porque "xp" aparece em conversa comum sobre a Gymates.
  { nome: 'XP', re: /^[^a-z0-9]*xp[^a-z0-9]*$/i, ativa: false, ...DM_GYMATES },
];

async function graph(caminho, corpo) {
  const r = await fetch(`${G}/${caminho}`, corpo
    ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }
    : undefined);
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`${caminho.split('?')[0]}: ${j.error?.message || r.status}`);
  return j;
}

async function main({ graph: g = graph, estado = ESTADO, seco = SECO, agora = Date.now(), log = console.log } = {}) {
  const enviados = lerEstado(estado);
  const midias = (await g(`${IG}/media?fields=id,timestamp,comments_count&limit=30`)).data || [];
  const cont = Object.fromEntries(PALAVRAS.map((p) => [p.nome, { vistos: 0, enviados: 0 }]));
  for (const m of midias.filter((x) => x.comments_count > 0)) {
    const cs = (await g(`${m.id}/comments?fields=id,text,username,timestamp&limit=100`)).data || [];
    for (const c of cs) {
      const p = PALAVRAS.find((x) => x.ativa !== false && x.re.test(c.text || ''));
      if (!p || c.username === CONTA) continue;
      if (agora - new Date(c.timestamp).getTime() > JANELA_MS) continue;
      cont[p.nome].vistos++;
      if (enviados.has(c.id)) continue; // DM já saiu: a Meta só aceita 1 por comentário
      const resp = (await g(`${c.id}/replies?fields=username&limit=50`)).data || [];
      if (resp.some((x) => x.username === CONTA)) continue; // já atendido
      if (seco) { log(`faria ${p.nome}: @${c.username} (${c.id})`); continue; }
      try {
        const dm = (message) => g(`${IG}/messages`, { recipient: { comment_id: c.id }, message });
        try { await dm(p.mensagem); } catch (e) {
          if (!p.reserva) throw e;
          log(`cartão recusado (@${c.username}: ${e.message}), mandando texto`);
          await dm(p.reserva);
        }
        enviados.add(c.id);
        gravarEstado(enviados, estado); // antes da resposta pública: se ela falhar, não manda 2ª DM
        cont[p.nome].enviados++;
        log(`enviado ${p.nome}: @${c.username}`);
        await g(`${c.id}/replies`, { message: p.publica });
      } catch (e) { log(`falhou @${c.username}: ${e.message}`); }
    }
  }
  for (const [nome, { vistos, enviados: n }] of Object.entries(cont)) {
    log(`${nome}: ${vistos} comentário(s) na janela, ${n} enviado(s) agora${seco ? ' (seco)' : ''}.`);
  }
  return cont;
}

module.exports = { main, lerEstado, gravarEstado, PALAVRAS };

if (require.main === module) main().catch((e) => { console.error(e.message); process.exit(1); });
