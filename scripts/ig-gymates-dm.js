#!/usr/bin/env node
// Comentou uma palavra-chave (GYMATES, ATENDIMENTO) num post do @meuzapi -> recebe a resposta no direct
// (private reply oficial da Meta) e uma resposta pública curta. Sem estado local: se o @meuzapi já respondeu o comentário, pula.
// O token vem do ambiente (proxy injeta em graph.facebook.com). Nunca imprimir token.
// Uso: NODE_USE_ENV_PROXY=1 node scripts/ig-gymates-dm.js [--seco]   (--seco = só lista o que faria;
// sem NODE_USE_ENV_PROXY o fetch do Node não passa pelo proxy e a Graph responde "Provide valid app ID")
'use strict';

const G = 'https://graph.facebook.com/v23.0';
const IG = process.env.IG_USER_ID || '17841472666653774';
const CONTA = 'meuzapi';
const JANELA_MS = 7 * 24 * 3600 * 1000; // a Meta só aceita private reply até 7 dias depois do comentário
const SECO = process.argv.includes('--seco');

// Tabela palavra -> resposta privada (mesmos textos da ROTINA.md, seção C). A primeira palavra que bater vence.
// mensagem: o que vai no direct; reserva: texto se a API recusar o cartão; publica: resposta no comentário.
const PALAVRAS = [
  { // GYMATES: o público é o dono da academia, que ativa a Gymates para os alunos.
    nome: 'GYMATES',
    re: /\bgymates\b/i,
    mensagem: { text: 'Oi! Que bom 😊 Com a Gymates seus alunos ganham XP, foguinho e ranking, e no painel você vê quem sumiu. '
      + 'Conta um pouco da academia aqui que a gente te chama pra ativar: https://meuzapi.vercel.app/solicitar' },
    publica: 'Te mandei no direct! 📩',
  },
  { // ATENDIMENTO: Reels "demorou no WhatsApp, o aluno fechou com a concorrente".
    nome: 'ATENDIMENTO',
    re: /\batendimento\b/i,
    mensagem: { attachment: { type: 'template', payload: { template_type: 'generic', elements: [{
      title: 'O WhatsApp da sua academia respondendo 24h',
      subtitle: 'Academia, box, estúdio ou luta: atende, agenda aula e chama quem sumiu.',
      buttons: [{ type: 'web_url', url: 'https://meuzapi.vercel.app/solicitar', title: 'Quero na minha academia' }],
    }] } } },
    reserva: { text: 'Oi! Que bom 😊 A MeuZapi deixa o WhatsApp da sua academia, box, estúdio ou clube de luta respondendo 24h, '
      + 'agendando aula e chamando quem sumiu. Conta um pouco de vocês aqui que a gente te chama: https://meuzapi.vercel.app/solicitar' },
    publica: 'Te mandei no direct 📩',
  },
];

async function graph(caminho, corpo) {
  const r = await fetch(`${G}/${caminho}`, corpo
    ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }
    : undefined);
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`${caminho.split('?')[0]}: ${j.error?.message || r.status}`);
  return j;
}

async function main() {
  const agora = Date.now();
  const midias = (await graph(`${IG}/media?fields=id,timestamp,comments_count&limit=30`)).data || [];
  const cont = Object.fromEntries(PALAVRAS.map((p) => [p.nome, { vistos: 0, enviados: 0 }]));
  for (const m of midias.filter((x) => x.comments_count > 0)) {
    const cs = (await graph(`${m.id}/comments?fields=id,text,username,timestamp&limit=100`)).data || [];
    for (const c of cs) {
      const p = PALAVRAS.find((x) => x.re.test(c.text || ''));
      if (!p || c.username === CONTA) continue;
      if (agora - new Date(c.timestamp).getTime() > JANELA_MS) continue;
      cont[p.nome].vistos++;
      const resp = (await graph(`${c.id}/replies?fields=username&limit=50`)).data || [];
      if (resp.some((x) => x.username === CONTA)) continue; // já atendido
      if (SECO) { console.log(`faria ${p.nome}: @${c.username} (${c.id})`); continue; }
      try {
        const dm = (message) => graph(`${IG}/messages`, { recipient: { comment_id: c.id }, message });
        try { await dm(p.mensagem); } catch (e) {
          if (!p.reserva) throw e;
          console.log(`cartão recusado (@${c.username}: ${e.message}), mandando texto`);
          await dm(p.reserva);
        }
        await graph(`${c.id}/replies`, { message: p.publica });
        cont[p.nome].enviados++;
        console.log(`enviado ${p.nome}: @${c.username}`);
      } catch (e) { console.log(`falhou @${c.username}: ${e.message}`); }
    }
  }
  for (const [nome, { vistos, enviados }] of Object.entries(cont)) {
    console.log(`${nome}: ${vistos} comentário(s) na janela, ${enviados} enviado(s) agora${SECO ? ' (seco)' : ''}.`);
  }
}

main().catch((e) => { console.error(e.message); process.exit(1); });
