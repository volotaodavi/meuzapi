'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const P = require('../scripts/ig-publicar');

const AGORA = new Date('2027-01-05T15:00:00Z'); // 12h Brasília
const LEG = 'Olha a agenda da academia de demonstração. Comenta ATENDIMENTO.';

function cenario(itens, publicados = []) {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'igpub-'));
  const dir = path.join(raiz, 'marketing', 'fila-publicacao');
  fs.mkdirSync(path.join(dir, 'publicados'), { recursive: true });
  fs.mkdirSync(path.join(raiz, 'public', 'mkt'), { recursive: true });
  fs.writeFileSync(path.join(raiz, 'v.mp4'), Buffer.alloc(64));
  for (const [nome, it] of Object.entries(itens)) fs.writeFileSync(path.join(dir, nome), JSON.stringify(it));
  publicados.forEach((p, i) => fs.writeFileSync(path.join(dir, 'publicados', `old${i}.json`), JSON.stringify(p)));
  return { raiz, dir };
}
function apiFalsa({ publicas = true, ultimoPost } = {}) {
  const chamadas = [];
  let n = 0;
  return {
    chamadas,
    async get(p) {
      chamadas.push(['get', p]);
      if (/\/media\?/.test(p)) return { data: ultimoPost ? [{ timestamp: ultimoPost }] : [] };
      if (/status_code/.test(p)) return { status_code: 'FINISHED' };
      if (/permalink/.test(p)) return { permalink: 'https://www.instagram.com/p/XYZ/' };
      return {};
    },
    async post(p, corpo) {
      chamadas.push(['post', p, corpo]);
      if (/media_publish/.test(p)) return { id: 'POST1' };
      return { id: 'C' + ++n, uri: 'https://rupload.facebook.com/ig-api-upload/v23.0/C' + n };
    },
    async upload(uri, arq, tam) { chamadas.push(['upload', uri, tam]); return { success: true }; },
    async existe(url) { chamadas.push(['existe', url]); return publicas; },
    async espera() {},
  };
}
const OK = { nota: 8.5, data: '2027-01-04' };
let nG = 0;
const reel = (h, extra = {}) => ({ video: 'v.mp4', capa: 'public/mkt/capa.jpg', legenda: LEG, horario_sugerido: h, formato: 'agenda-na-tela', gancho: `Aula experimental de quinta entrou na agenda ${['alfa', 'beta', 'gama', 'delta', 'epsilon'][nG++ % 5]}`, aprovacao_ceo: OK, ...extra });
const recusados = (dir) => (fs.existsSync(path.join(dir, 'recusados')) ? fs.readdirSync(path.join(dir, 'recusados')) : []);

test('diaBR usa horário de Brasília', () => {
  assert.strictEqual(P.diaBR(new Date('2027-01-05T02:00:00Z')), '2027-01-04');
});

test('escolhe o mais antigo vencido e ignora o futuro', () => {
  const itens = [
    { arq: 'b', horario_sugerido: '2027-01-04T10:00:00Z' },
    { arq: 'a', horario_sugerido: '2027-01-03T10:00:00Z' },
    { arq: 'f', horario_sugerido: '2027-01-09T10:00:00Z' },
  ];
  assert.strictEqual(P.escolher(itens, AGORA).arq, 'a');
  assert.strictEqual(P.escolher([itens[2]], AGORA), null);
});

test('simular não cria container nem move arquivo', async () => {
  const { raiz, dir } = cenario({ 'r1.json': reel('2027-01-04T10:00:00Z') });
  const api = apiFalsa();
  const r = await P.rodar({ dir, raiz, agora: AGORA, simular: true, api });
  assert.strictEqual(r.acao, 'simulado');
  assert.ok(!api.chamadas.some((c) => c[0] === 'post' || c[0] === 'upload'));
  assert.ok(fs.existsSync(path.join(dir, 'r1.json')));
});

test('publica Reel: resumable, capa pública, FINISHED, publish e move com id', async () => {
  const { raiz, dir } = cenario({ 'r1.json': reel('2027-01-04T10:00:00Z'), 'r2.json': reel('2027-01-04T11:00:00Z') });
  const api = apiFalsa();
  const r = await P.rodar({ dir, raiz, agora: AGORA, api });
  assert.strictEqual(r.acao, 'publicado');
  const c = api.chamadas.find((x) => x[0] === 'post' && /\/media$/.test(x[1]))[2];
  assert.strictEqual(c.media_type, 'REELS');
  assert.strictEqual(c.upload_type, 'resumable');
  assert.strictEqual(c.cover_url, 'https://meuzapi.vercel.app/mkt/capa.jpg');
  assert.ok(api.chamadas.some((x) => x[0] === 'upload'));
  assert.strictEqual(api.chamadas.filter((x) => /media_publish/.test(x[1] || '')).length, 1);
  assert.ok(!fs.existsSync(path.join(dir, 'r1.json')));
  assert.ok(fs.existsSync(path.join(dir, 'r2.json')), 'só 1 por execução');
  const pub = JSON.parse(fs.readFileSync(path.join(dir, 'publicados', 'r1.json'), 'utf8'));
  assert.strictEqual(pub.post_id, 'POST1');
  assert.strictEqual(pub.permalink, 'https://www.instagram.com/p/XYZ/');
  assert.ok(pub.publicado_em);
  assert.strictEqual(pub.estado, 'publicado');
});

test('limite diário: já publicado hoje (Brasília) não publica', async () => {
  const { raiz, dir } = cenario({ 'r1.json': reel('2027-01-04T10:00:00Z') }, [{ publicado_em: '2027-01-05T11:00:00Z', post_id: 'X' }]);
  const api = apiFalsa();
  const r = await P.rodar({ dir, raiz, agora: AGORA, api });
  assert.strictEqual(r.acao, 'limite');
  assert.ok(!api.chamadas.some((c) => c[0] === 'post'));
});

test('limite diário conta post manual de hoje no perfil', async () => {
  const { raiz, dir } = cenario({ 'r1.json': reel('2027-01-04T10:00:00Z') });
  const api = apiFalsa({ ultimoPost: '2027-01-05T12:30:00+0000' });
  const r = await P.rodar({ dir, raiz, agora: AGORA, api });
  assert.strictEqual(r.acao, 'limite');
  assert.ok(!api.chamadas.some((c) => c[0] === 'post'));
});

test('carrossel: 1 container por imagem, CAROUSEL com children, publish', async () => {
  const it = { imagens: ['public/mkt/a.jpg', 'https://meuzapi.vercel.app/mkt/b.jpg'], legenda: LEG, horario_sugerido: '2027-01-04T10:00:00Z', formato: 'mito-fato', gancho: 'Mito: assistente responde qualquer coisa', aprovacao_ceo: OK };
  const { raiz, dir } = cenario({ 'c.json': it });
  const api = apiFalsa();
  const r = await P.rodar({ dir, raiz, agora: AGORA, api });
  assert.strictEqual(r.acao, 'publicado');
  const posts = api.chamadas.filter((x) => x[0] === 'post').map((x) => x[2]);
  assert.strictEqual(posts[0].is_carousel_item, true);
  assert.strictEqual(posts[0].image_url, 'https://meuzapi.vercel.app/mkt/a.jpg');
  assert.strictEqual(posts[2].media_type, 'CAROUSEL');
  assert.strictEqual(posts[2].children, 'C1,C2');
});

test('mídia ainda não pública: aguarda e não cria container', async () => {
  const { raiz, dir } = cenario({ 'r1.json': reel('2027-01-04T10:00:00Z') });
  const api = apiFalsa({ publicas: false });
  const r = await P.rodar({ dir, raiz, agora: AGORA, api });
  assert.strictEqual(r.acao, 'aguardando');
  assert.ok(!api.chamadas.some((c) => c[0] === 'post'));
});

test('item inválido vai para recusados/ com motivo e o próximo publica', async () => {
  const casos = [
    [{ legenda: 'Feito com IA por R$ 97. ATENDIMENTO' }, /IA|preço/],
    [{ video: '../../etc/x.mp4' }, /fora do repo/],
    [{ capa: 'https://scontent.cdninstagram.com/x.jpg' }, /não é nossa/],
    [{ aprovacao_ceo: undefined }, /aprovação do CEO/],
    [{ aprovacao_ceo: { nota: 7.9, data: '2027-01-04' } }, /aprovação do CEO/],
    [{ formato: 'inventado' }, /banco/],
  ];
  for (const [extra, re] of casos) {
    const { raiz, dir } = cenario({ 'a.json': reel('2027-01-03T10:00:00Z', extra), 'b.json': reel('2027-01-04T10:00:00Z', { formato: 'tela-real' }) });
    const api = apiFalsa();
    const r = await P.rodar({ dir, raiz, agora: AGORA, api });
    assert.strictEqual(r.acao, 'publicado', JSON.stringify(r));
    assert.strictEqual(r.arq, 'b.json');
    assert.strictEqual(r.recusados.length, 1);
    assert.match(r.recusados[0].motivo, re);
    const rec = JSON.parse(fs.readFileSync(path.join(dir, 'recusados', 'a.json'), 'utf8'));
    assert.match(rec.motivo_recusa, re);
    assert.ok(!fs.existsSync(path.join(dir, 'a.json')));
  }
});

test('checar inteiro: formato dos últimos 5 publicados é recusado', async () => {
  const { raiz, dir } = cenario({ 'a.json': reel('2027-01-03T10:00:00Z') }, [{ formato: 'agenda-na-tela', gancho: 'outro assunto qualquer', publicado_em: '2027-01-02T10:00:00Z', post_id: 'X' }]);
  const api = apiFalsa();
  const r = await P.rodar({ dir, raiz, agora: AGORA, api });
  assert.strictEqual(r.acao, 'nada');
  assert.match(r.recusados[0].motivo, /últimos 5/);
  assert.ok(!api.chamadas.some((c) => c[0] === 'post'));
});

test('queda depois do media_publish: item sai da fila como publicando e nunca republica', async () => {
  const { raiz, dir } = cenario({ 'r1.json': reel('2027-01-04T10:00:00Z') });
  const api = apiFalsa();
  const post0 = api.post;
  api.post = async (p, c) => { if (/media_publish/.test(p)) { api.chamadas.push(['post', p, c]); throw new Error('rede caiu'); } return post0(p, c); };
  await assert.rejects(P.rodar({ dir, raiz, agora: AGORA, api }), /rede caiu/);
  assert.ok(!fs.existsSync(path.join(dir, 'r1.json')), 'não pode ficar na fila');
  const pend = JSON.parse(fs.readFileSync(path.join(dir, 'publicados', 'r1.json'), 'utf8'));
  assert.strictEqual(pend.estado, 'publicando');
  assert.strictEqual(pend.creation_id, 'C1');
  // dia seguinte, container não confirmado → pendente, nada criado
  const api2 = apiFalsa();
  api2.get = async (p) => { api2.chamadas.push(['get', p]); return /status_code/.test(p) ? { status_code: 'FINISHED' } : { data: [] }; };
  const r2 = await P.rodar({ dir, raiz, agora: new Date('2027-01-06T15:00:00Z'), api: api2 });
  assert.strictEqual(r2.acao, 'pendente');
  assert.ok(!api2.chamadas.some((c) => c[0] === 'post'));
});

test('pendente com container PUBLISHED vira publicado e segue a regra do dia', async () => {
  const { raiz, dir } = cenario({}, [{ estado: 'publicando', creation_id: 'C9', publicado_em: '2027-01-04T10:00:00Z' }]);
  const api = apiFalsa();
  api.get = async (p) => (/C9\?fields=status_code/.test(p) ? { status_code: 'PUBLISHED' } : { data: [] });
  const r = await P.rodar({ dir, raiz, agora: AGORA, api });
  assert.strictEqual(r.acao, 'nada');
  const p = JSON.parse(fs.readFileSync(path.join(dir, 'publicados', 'old0.json'), 'utf8'));
  assert.strictEqual(p.estado, 'publicado');
});

test('CLI: opção desconhecida sai 2 sem publicar', () => {
  const { spawnSync } = require('child_process');
  const r = spawnSync('node', [path.join(__dirname, '..', 'scripts', 'ig-publicar.js'), '--simula'], { encoding: 'utf8' });
  assert.strictEqual(r.status, 2);
  assert.match(r.stderr, /opção desconhecida/);
});

test('roteiro apontando para arquivo que não existe é recusado', async () => {
  const { raiz, dir } = cenario({ 'a.json': reel('2027-01-04T10:00:00Z', { roteiro: 'marketing/reels/nao-existe.md' }) });
  const r = await P.rodar({ dir, raiz, agora: AGORA, api: apiFalsa() });
  assert.strictEqual(r.acao, 'nada');
  assert.match(r.recusados[0].motivo, /roteiro/);
});

test('JSON quebrado na fila é relatado e vai para recusados', async () => {
  const { raiz, dir } = cenario({ 'b.json': reel('2027-01-04T10:00:00Z') });
  fs.writeFileSync(path.join(dir, 'a.json'), '{quebrado');
  const r = await P.rodar({ dir, raiz, agora: AGORA, api: apiFalsa() });
  assert.strictEqual(r.acao, 'publicado');
  assert.ok(r.recusados.some((x) => x.arq === 'a.json' && /JSON/.test(x.motivo)));
  assert.ok(fs.existsSync(path.join(dir, 'recusados', 'a.json')));
});

test('JSON quebrado em publicados/ para tudo', async () => {
  const { raiz, dir } = cenario({ 'b.json': reel('2027-01-04T10:00:00Z') });
  fs.writeFileSync(path.join(dir, 'publicados', 'x.json'), '{quebrado');
  const api = apiFalsa();
  const r = await P.rodar({ dir, raiz, agora: AGORA, api });
  assert.strictEqual(r.acao, 'erro');
  assert.match(r.motivo, /x\.json/);
  assert.ok(!api.chamadas.some((c) => c[0] === 'post'));
});

test('publicação real só roda na main', () => {
  assert.strictEqual(P.ramoPermitido('main'), true);
  assert.strictEqual(P.ramoPermitido('claude/ecstatic-ritchie-01wgh6'), false);
});
