const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { main, lerEstado, PALAVRAS } = require('../scripts/ig-gymates-dm');

const AGORA = Date.parse('2026-12-22T12:00:00Z');

// Graph falsa: 1 post, 1 comentário GYMATES; resposta pública sempre falha.
function graphFalsa(chamadas) {
  return async (caminho, corpo) => {
    chamadas.push({ caminho, corpo });
    if (caminho.includes('/media?')) return { data: [{ id: 'm1', comments_count: 1 }] };
    if (caminho.startsWith('m1/comments')) {
      return { data: [{ id: 'c1', text: 'GYMATES', username: 'aluno', timestamp: '2026-12-21T12:00:00Z' }] };
    }
    if (caminho.endsWith('/messages')) return { message_id: 'x' };
    if (caminho.startsWith('c1/replies') && !corpo) return { data: [] };
    if (caminho === 'c1/replies' && corpo) throw new Error('c1/replies: falha simulada');
    throw new Error(`inesperado: ${caminho}`);
  };
}

test('ig-gymates-dm: DM sai e resposta pública falha → comentário não recebe 2ª DM', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'igdm-'));
  const estado = path.join(dir, 'enviados.json');
  const chamadas = [];
  const opts = { graph: graphFalsa(chamadas), estado, seco: false, agora: AGORA, log: () => {} };

  await main(opts);
  const dms1 = chamadas.filter((c) => c.caminho.endsWith('/messages'));
  assert.equal(dms1.length, 1);
  assert.deepEqual(dms1[0].corpo.recipient, { comment_id: 'c1' });
  assert.ok(lerEstado(estado).has('c1'), 'comment_id gravado logo após a DM');

  chamadas.length = 0;
  await main(opts);
  assert.equal(chamadas.filter((c) => c.caminho.endsWith('/messages')).length, 0, 'sem 2ª DM');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('ig-gymates-dm: estado corrompido para o script em vez de reenviar', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'igdm-'));
  const estado = path.join(dir, 'enviados.json');
  fs.writeFileSync(estado, '{lixo');
  const chamadas = [];
  await assert.rejects(main({ graph: graphFalsa(chamadas), estado, seco: false, agora: AGORA, log: () => {} }));
  assert.equal(chamadas.length, 0);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('ig-gymates-dm: ZAP e ATENDIMENTO só com palavra sozinha ou pedido curto', () => {
  for (const nome of ['ZAP', 'ATENDIMENTO', 'PILOTO']) {
    const { re } = PALAVRAS.find((p) => p.nome === nome);
    const w = nome.toLowerCase();
    for (const t of [nome, w, `${nome}!!! 😊`, `"${nome}"`, `#${w}`, `Quero o ${nome}`, `quero ${w}`, `eu quero ${w} 🙌`,
      `manda ${w}`, `Me manda o ${w}, 📩`, `\n${nome}\n`, `quero um ${w}`, `@meuzapi ${w}`, `@meuzapi @amigo.x quero o ${w}`]) assert.ok(re.test(t), `deveria aceitar: ${t}`);
    for (const t of ['', `me chama no ${w}`, `não quero ${w}`, `o ${w} da academia é ruim`, `quero saber se tem ${w}`,
      `${w} de vocês demora`, `me manda no ${w}`, `${w}zap`, `qual o ${w}?`, 'quero', 'meuzapi', `@amigo me chama no ${w}`]) assert.ok(!re.test(t), `deveria recusar: ${t}`);
    const t0 = Date.now();
    for (const t of ['@. '.repeat(700) + 'x', '@'.repeat(2200), ' '.repeat(2200) + 'x', 'quero' + ' '.repeat(2200)]) assert.ok(!re.test(t));
    assert.ok(Date.now() - t0 < 500, 'comentário longo não trava a regex');
  }
});
