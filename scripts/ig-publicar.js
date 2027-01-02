#!/usr/bin/env node
// Publica no @meuzapi o item mais antigo vencido de marketing/fila-publicacao/*.json (Reel ou carrossel), Graph API oficial.
// Reel: container REELS resumable → bytes para rupload.facebook.com (vídeo não precisa de URL pública) → FINISHED → media_publish.
// Carrossel: 1 container por imagem (image_url público em https://meuzapi.vercel.app/...) → CAROUSEL → FINISHED → media_publish.
// Capa do Reel: cover_url público (public/mkt/... na main → Vercel). Mídia ainda não pública → "aguardando", nada é criado.
// Limite: 1 post por execução e 1 por dia (Brasília; conta publicados/ e o último post do perfil). Trava contra execução dupla.
// Token injetado pelo proxy (NODE_USE_ENV_PROXY=1). Nunca imprimir token nem URL com token.
// Uso: NODE_USE_ENV_PROXY=1 node scripts/ig-publicar.js [--simular]
'use strict';
const fs = require('fs');
const path = require('path');
const V = require('./ig-variedade');

const G = 'https://graph.facebook.com/v23.0';
const IG = process.env.IG_USER_ID || '17841472666653774';
const SITE = 'https://meuzapi.vercel.app';
const RAIZ = path.join(__dirname, '..');
const MAX_VIDEO = 1024 ** 3;

const diaBR = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(d));

function escolher(itens, agora) {
  const vencidos = itens.filter((i) => i.horario_sugerido && !isNaN(Date.parse(i.horario_sugerido)) && Date.parse(i.horario_sugerido) <= agora.getTime());
  vencidos.sort((a, b) => Date.parse(a.horario_sugerido) - Date.parse(b.horario_sugerido));
  return vencidos[0] || null;
}

// arquivo local sempre dentro do repo (sem ../)
function local(raiz, rel) {
  const p = path.resolve(raiz, String(rel));
  if (!p.startsWith(path.resolve(raiz) + path.sep)) throw new Error(`mídia fora do repo: ${rel}`);
  return p;
}
// URL pública só do nosso site: public/x → https://meuzapi.vercel.app/x
function urlPublica(raiz, v) {
  const s = String(v);
  if (/^https?:\/\//i.test(s)) {
    if (!s.startsWith(SITE + '/')) throw new Error(`mídia não é nossa (só ${SITE}): ${s.slice(0, 80)}`);
    return s;
  }
  const p = local(raiz, s);
  const pub = path.resolve(raiz, 'public') + path.sep;
  if (!p.startsWith(pub)) throw new Error(`imagem precisa estar em public/ para ter URL pública: ${s}`);
  return SITE + '/' + p.slice(pub.length).split(path.sep).join('/');
}

// aprovado pelo CEO (nota 8+ e data) + porta anti-genérico inteira contra o histórico publicado
function validar(it, raiz, { historico = [], banco = V.lerBanco() } = {}) {
  const a = it.aprovacao_ceo;
  if (!a || !(Number(a.nota) >= 8) || !/^\d{4}-\d{2}-\d{2}/.test(String(a.data || ''))) throw new Error('sem aprovação do CEO (aprovacao_ceo: nota 8+ e data)');
  const legenda = /\.txt$/i.test(String(it.legenda || '')) ? fs.readFileSync(local(raiz, it.legenda), 'utf8').trim() : String(it.legenda || '').trim();
  if (!legenda || legenda.length > 2200) throw new Error('legenda: 1 a 2200 caracteres');
  if ((legenda.match(/#/g) || []).length > 30) throw new Error('legenda: mais de 30 hashtags');
  let roteiro_texto;
  if (typeof it.roteiro === 'string' && /\.(md|json|txt)$/i.test(it.roteiro)) {
    const arq = local(raiz, it.roteiro);
    if (!fs.existsSync(arq)) throw new Error(`roteiro não encontrado: ${it.roteiro}`);
    roteiro_texto = fs.readFileSync(arq, 'utf8');
  }
  const erros = V.checar({ ...it, legenda, roteiro_texto }, { banco, historico });
  if (erros.length) throw new Error('porta: ' + erros.join('; '));
  if (it.video) {
    if (/^https?:/i.test(String(it.video))) throw new Error('vídeo fora do repo: use arquivo local .mp4 (upload resumable)');
    const video = local(raiz, it.video);
    if (!/\.mp4$/i.test(video)) throw new Error('vídeo precisa ser .mp4');
    const tam = fs.statSync(video).size;
    if (!tam || tam > MAX_VIDEO) throw new Error('mp4 vazio ou acima de 1 GB');
    return { tipo: 'reel', legenda, video, tam, urls: it.capa ? [urlPublica(raiz, it.capa)] : [] };
  }
  const imgs = [].concat(it.imagens || []);
  if (imgs.length < 2 || imgs.length > 10) throw new Error('carrossel: 2 a 10 imagens (ou campo video para Reel)');
  return { tipo: 'carrossel', legenda, urls: imgs.map((i) => urlPublica(raiz, i)) };
}

async function esperarPronto(api, id) {
  for (let i = 0; i < 60; i++) {
    const st = await api.get(`/${id}?fields=status_code,status`);
    if (st.status_code === 'FINISHED') return;
    if (st.status_code === 'ERROR') throw new Error('processamento: ' + String(st.status || '').slice(0, 200));
    await api.espera(5000);
  }
  throw new Error('processamento não terminou em 5 min');
}

function lerJsons(d) {
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).filter((f) => f.endsWith('.json')).map((f) => {
    try { return { ...JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')), arq: path.join(d, f) }; } catch { return { quebrado: true, arq: path.join(d, f) }; }
  });
}

async function rodar({ dir = path.join(RAIZ, 'marketing', 'fila-publicacao'), raiz = RAIZ, agora = new Date(), simular = false, api = apiReal() } = {}) {
  const pubDir = path.join(dir, 'publicados');
  fs.mkdirSync(pubDir, { recursive: true });
  const hoje = diaBR(agora);
  const pubs = lerJsons(pubDir);
  const ruim = pubs.find((x) => x.quebrado);
  if (ruim) return { acao: 'erro', motivo: `JSON quebrado em publicados/: ${path.basename(ruim.arq)} (consertar à mão antes de publicar)` };
  // pendente (queda depois do media_publish): só a Graph confirma; nunca republicar sozinho
  for (const p of pubs.filter((x) => x.estado === 'publicando')) {
    const st = await api.get(`/${p.creation_id}?fields=status_code`).catch(() => ({}));
    if (st.status_code !== 'PUBLISHED') return { acao: 'pendente', arq: path.basename(p.arq), motivo: 'conferir o perfil; container ' + (st.status_code || '?') };
    const { arq, ...d } = p;
    if (!simular) fs.writeFileSync(arq, JSON.stringify({ ...d, estado: 'publicado' }, null, 2) + '\n');
  }
  if (lerJsons(pubDir).some((p) => p.publicado_em && diaBR(p.publicado_em) === hoje)) return { acao: 'limite', motivo: 'já publicado hoje (publicados/)' };
  const ult = await api.get(`/${IG}/media?fields=timestamp&limit=1`);
  const ts = ult && ult.data && ult.data[0] && ult.data[0].timestamp;
  if (ts && diaBR(Date.parse(ts.replace(/\+0000$/, 'Z'))) === hoje) return { acao: 'limite', motivo: 'perfil já tem post hoje' };

  // item inválido não trava a fila: vai para recusados/ com motivo e segue o próximo
  const historico = V.historico(dir, null, { soPublicados: true });
  const banco = V.lerBanco();
  const recusados = [];
  let fila = lerJsons(dir);
  for (const q of fila.filter((x) => x.quebrado)) {
    recusados.push({ arq: path.basename(q.arq), motivo: 'JSON quebrado' });
    if (!simular) { fs.mkdirSync(path.join(dir, 'recusados'), { recursive: true }); fs.renameSync(q.arq, path.join(dir, 'recusados', path.basename(q.arq))); }
  }
  fila = fila.filter((x) => !x.quebrado);
  let it, m;
  while ((it = escolher(fila, agora))) {
    try { m = validar(it, raiz, { historico, banco }); break; } catch (e) {
      recusados.push({ arq: path.basename(it.arq), motivo: e.message });
      if (!simular) {
        const { arq, ...d } = it;
        fs.mkdirSync(path.join(dir, 'recusados'), { recursive: true });
        fs.writeFileSync(path.join(dir, 'recusados', path.basename(arq)), JSON.stringify({ ...d, motivo_recusa: e.message, recusado_em: agora.toISOString() }, null, 2) + '\n');
        fs.unlinkSync(arq);
      }
      fila = fila.filter((x) => x !== it);
    }
  }
  if (!it) return { acao: 'nada', recusados };
  for (const u of m.urls) if (!(await api.existe(u))) return { acao: 'aguardando', arq: it.arq, motivo: `ainda sem HTTP 200: ${u}`, recusados };
  if (simular) return { acao: 'simulado', arq: it.arq, tipo: m.tipo, urls: m.urls, recusados };

  const trava = path.join(pubDir, '.trava');
  try { if (Date.now() - fs.statSync(trava).mtimeMs > 3600e3) fs.unlinkSync(trava); } catch { /* sem trava */ }
  fs.writeFileSync(trava, String(process.pid), { flag: 'wx' }); // outra execução rodando → lança EEXIST
  try {
    let id;
    if (m.tipo === 'reel') {
      const corpo = { media_type: 'REELS', upload_type: 'resumable', caption: m.legenda, share_to_feed: true };
      if (m.urls[0]) corpo.cover_url = m.urls[0];
      const c = await api.post(`/${IG}/media`, corpo);
      if (!c.id || !/^https:\/\/rupload\.facebook\.com\//.test(c.uri || '')) throw new Error('container Reel sem id ou uri rupload');
      const u = await api.upload(c.uri, m.video, m.tam);
      if (u.success === false) throw new Error('upload: success=false');
      id = c.id;
    } else {
      const filhos = [];
      for (const url of m.urls) {
        const f = await api.post(`/${IG}/media`, { image_url: url, is_carousel_item: true });
        if (!f.id) throw new Error('item do carrossel sem id');
        filhos.push(f.id);
      }
      const c = await api.post(`/${IG}/media`, { media_type: 'CAROUSEL', children: filhos.join(','), caption: m.legenda });
      if (!c.id) throw new Error('container CAROUSEL sem id');
      id = c.id;
    }
    await esperarPronto(api, id);
    // antes do publish: item sai da fila e fica "publicando" com creation_id (queda aqui nunca republica)
    const { arq, ...dados } = it;
    const destino = path.join(pubDir, path.basename(arq));
    const reg = { ...dados, estado: 'publicando', creation_id: id, publicado_em: agora.toISOString(), origem: path.basename(arq) };
    fs.writeFileSync(destino, JSON.stringify(reg, null, 2) + '\n');
    fs.unlinkSync(arq);
    const p = await api.post(`/${IG}/media_publish`, { creation_id: id });
    if (!p.id) throw new Error('publish sem id: conferir o perfil antes de repetir');
    // já no ar: daqui em diante nada pode lançar (repetir publicaria 2x)
    const link = await api.get(`/${p.id}?fields=permalink`).catch(() => ({}));
    Object.assign(reg, { estado: 'publicado', post_id: p.id, permalink: link.permalink || null });
    fs.writeFileSync(destino, JSON.stringify(reg, null, 2) + '\n');
    return { acao: 'publicado', post_id: p.id, permalink: reg.permalink, arq: path.basename(arq), recusados };
  } finally {
    fs.rmSync(trava, { force: true });
  }
}

// erro da Graph sem eco de URL/headers (podem carregar token)
async function json(r, passo) {
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`${passo}: HTTP ${r.status} ${j.error ? `${j.error.code || ''} ${j.error.message || ''}` : ''}`);
  return j;
}
function apiReal() {
  return {
    get: (p) => fetch(G + p).then((r) => json(r, 'get ' + p.split('?')[0])),
    post: (p, corpo) => fetch(G + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }).then((r) => json(r, 'post ' + p)),
    upload: (uri, arq, tam) => fetch(uri, { method: 'POST', headers: { offset: '0', file_size: String(tam), 'content-type': 'application/octet-stream' }, body: fs.readFileSync(arq) }).then((r) => json(r, 'upload')),
    existe: (url) => fetch(url, { method: 'HEAD' }).then((r) => r.status === 200, () => false),
    espera: (ms) => new Promise((r) => setTimeout(r, ms)),
  };
}

// registro de publicados/ mora num ramo só (main, onde a fila aprovada e a capa pública estão) → clone nenhum repete post
const ramoPermitido = (ramo) => ramo === 'main';

async function main(argv = process.argv.slice(2)) {
  const ruim = argv.find((a) => a !== '--simular');
  if (ruim) { console.error('opção desconhecida: ' + ruim + ' (só --simular)'); return 2; }
  if (!argv.includes('--simular')) {
    const ramo = require('child_process').execFileSync('git', ['-C', RAIZ, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' }).trim();
    if (!ramoPermitido(ramo)) { console.error(`publicação real só na main (ramo atual: ${ramo}); use --simular`); return 3; }
  }
  const r = await rodar({ simular: argv.includes('--simular') });
  console.log(JSON.stringify(r));
  return 0;
}

module.exports = { diaBR, escolher, validar, urlPublica, rodar, ramoPermitido };
if (require.main === module) main().then((c) => process.exit(c), (e) => { console.error('ERRO', e.message); process.exit(1); });
