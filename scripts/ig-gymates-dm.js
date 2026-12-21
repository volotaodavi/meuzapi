#!/usr/bin/env node
// Comentou GYMATES num post do @meuzapi -> recebe o link da Gymates no direct (private reply oficial da Meta)
// e uma resposta pública curta. Sem estado local: se o @meuzapi já respondeu o comentário, pula.
// O token vem do ambiente (proxy injeta em graph.facebook.com). Nunca imprimir token.
// Uso: node scripts/ig-gymates-dm.js [--seco]   (--seco = só lista o que faria)
'use strict';

const G = 'https://graph.facebook.com/v23.0';
const IG = process.env.IG_USER_ID || '17841472666653774';
const CONTA = 'meuzapi';
const PALAVRA = /\bgymates\b/i;
const JANELA_MS = 7 * 24 * 3600 * 1000; // a Meta só aceita private reply até 7 dias depois do comentário
const SECO = process.argv.includes('--seco');

// Mesmo texto da ROTINA.md (seção C, GYMATES): o público é o dono da academia, que ativa a Gymates para os alunos.
const DM = 'Oi! Que bom 😊 Com a Gymates seus alunos ganham XP, foguinho e ranking, e no painel você vê quem sumiu. '
  + 'Conta um pouco da academia aqui que a gente te chama pra ativar: https://meuzapi.vercel.app/solicitar';
const PUBLICA = 'Te mandei no direct! 📩';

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
  let enviados = 0, vistos = 0;
  for (const m of midias.filter((x) => x.comments_count > 0)) {
    const cs = (await graph(`${m.id}/comments?fields=id,text,username,timestamp&limit=100`)).data || [];
    for (const c of cs) {
      if (!PALAVRA.test(c.text || '') || c.username === CONTA) continue;
      if (agora - new Date(c.timestamp).getTime() > JANELA_MS) continue;
      vistos++;
      const resp = (await graph(`${c.id}/replies?fields=username&limit=50`)).data || [];
      if (resp.some((x) => x.username === CONTA)) continue; // já atendido
      if (SECO) { console.log(`faria: @${c.username} (${c.id})`); continue; }
      try {
        await graph(`${IG}/messages`, { recipient: { comment_id: c.id }, message: { text: DM } });
        await graph(`${c.id}/replies`, { message: PUBLICA });
        enviados++;
        console.log(`enviado: @${c.username}`);
      } catch (e) { console.log(`falhou @${c.username}: ${e.message}`); }
    }
  }
  console.log(`GYMATES: ${vistos} comentário(s) na janela, ${enviados} enviado(s) agora${SECO ? ' (seco)' : ''}.`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
