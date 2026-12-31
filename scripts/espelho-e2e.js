// E2E do painel espelho: link do anúncio (critério 1 da espec) → /solicitar → lead em Campanhas, Públicos e Anúncios com
// clique para descer; qualificado e "Fechou" mudam o funil; Comparar; Orgânico por Reel (Graph API ao vivo se o ambiente
// tiver acesso, senão aviso); Sinais enviados; O que fazer; dono leva 403. Celular 390x844 e desktop 1440x900, sem erro no console.
// Rodar: pg local ligado + NODE_USE_ENV_PROXY=1 node scripts/espelho-e2e.js (APAGA o banco meuzapi_teste; nunca apontar para produção)
const { chromium } = require(`${require('child_process').execSync('npm root -g').toString().trim()}/playwright`);
const { spawn } = require('child_process');
const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
const DB = 'postgres://postgres:teste@127.0.0.1:5432/meuzapi_teste';
const OUT = process.env.SAIDA || require('os').tmpdir();
const env = { ...process.env, DATABASE_URL: DB, SESSION_SECRET: 'x'.repeat(40), ADMIN_EMAIL: 'admin@teste.dev', ADMIN_SENHA: 'senha-admin-123', PORT: '3125', GEMINI_API_KEY: 'simulado', LOGIN_POR_MINUTO: '1000' };
for (const k of Object.keys(env)) if (/^(META_|GOOGLE_ADS_|PONTE_)/.test(k)) delete env[k]; // ponte desligada
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
const LINK = '/solicitar?mz_teste=1&utm_source=facebook&utm_medium=paid&utm_campaign=TesteA&utm_term=ConjA&utm_content=AnuncioA&utm_id=111&mz_cj=222&mz_an=333';

(async () => {
  const pg = new Client({ connectionString: DB }); await pg.connect();
  await pg.query('DROP TABLE IF EXISTS espelho_diagnostico, ponte_fila, origens, eventos');
  await pg.query('TRUNCATE parceiros, academias, login_falhas, solicitacoes RESTART IDENTITY CASCADE');
  await pg.query("DELETE FROM ajustes WHERE chave IN ('reel_nomes', 'espelho_ig')");
  for (const m of ['2026-12-30-eventos.sql', '2026-12-31-rastreamento.sql', '2026-12-31-qualificacao.sql', '2026-12-31-espelho.sql']) await pg.query(fs.readFileSync(path.join(__dirname, '..', 'db', 'migracoes', m), 'utf8'));
  const srv = spawn('node', ['server.js'], { cwd: path.join(__dirname, '..'), env, stdio: ['ignore', 'pipe', 'pipe'] });
  srv.stderr.on('data', (d) => process.stderr.write('[srv] ' + d));
  await new Promise((ok) => srv.stdout.on('data', (d) => String(d).includes('rodando') && ok()));
  const B = 'http://127.0.0.1:3125';
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox'] });
  const erros = [], res = {};
  const shot = async (p, nome) => { await p.waitForTimeout(350); return p.screenshot({ path: `${OUT}/espelho-${nome}.jpg`, type: 'jpeg', quality: 70 }); };
  const novo = async (vp, tag) => {
    const ctx = await browser.newContext({ viewport: vp, userAgent: UA, isMobile: vp.width < 500 });
    await ctx.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
    const p = await ctx.newPage();
    p.on('console', (m) => m.type() === 'error' && erros.push(`${tag} ${p.url()} ${m.text()}`));
    p.on('pageerror', (e) => erros.push(`${tag} ${p.url()} ${e.message}`));
    return p;
  };
  const pedir = async (vp, url, i) => {
    const p = await novo(vp, `visitante${i}`);
    await p.goto(B + url);
    if (await p.locator('#mz-aviso').count()) await p.click('#mz-aviso [data-escolha="sim"]');
    await p.fill('input[name="academia"]', `Academia Espelho ${i}`);
    await p.fill('input[name="responsavel"]', 'Pessoa Teste');
    await p.fill('input[name="email"]', `espelho-${i}@teste.dev`);
    await p.fill('input[name="whatsapp"]', `(21) 99876-${2000 + i}`);
    await p.fill('input[name="alunos"]', '250');
    await p.check('input[name="aceite"]');
    await p.locator('form button').first().click();
    await p.waitForSelector('#ok:not(.oculto)');
    await p.context().close();
    return Date.now();
  };
  try {
    const TELAS = [['390', { width: 390, height: 844 }], ['1440', { width: 1440, height: 900 }]];
    for (const [tela, vp] of TELAS) {
      await pg.query('TRUNCATE solicitacoes RESTART IDENTITY CASCADE');
      const t0 = await pedir(vp, LINK, Number(tela));
      await pedir(vp, '/solicitar?utm_source=instagram&utm_medium=dm&utm_campaign=organico-202612&utm_content=reel-teste', Number(tela) + 1);
      const adm = await novo(vp, `admin-${tela}`);
      await adm.goto(`${B}/entrar`);
      await adm.fill('input[type="email"]', 'admin@teste.dev');
      await adm.fill('input[type="password"]', 'senha-admin-123');
      await adm.locator('form button[type="submit"], form button').first().click();
      await adm.waitForURL('**/app**');
      await adm.goto(`${B}/app#/rastreamento`);
      await adm.waitForSelector('.es-tab tbody tr');
      res[`${tela}_segundos_ate_aparecer`] = Math.round((Date.now() - t0) / 1000);
      const linhaTxt = async (nome) => adm.locator('.es-tab tbody tr', { hasText: nome }).first().innerText();
      res[`${tela}_campanhas`] = (await linhaTxt('TesteA')).replace(/\s+/g, ' ');
      await shot(adm, `${tela}-1-campanhas`);
      await adm.locator('[data-es-desce]', { hasText: 'TesteA' }).click();
      await adm.waitForSelector('.es-migalha');
      res[`${tela}_publicos`] = (await linhaTxt('ConjA')).replace(/\s+/g, ' ');
      await shot(adm, `${tela}-2-publicos`);
      await adm.locator('[data-es-desce]', { hasText: 'ConjA' }).click();
      await adm.waitForSelector('text=AnuncioA');
      await shot(adm, `${tela}-3-anuncios`);
      // Marca qualificado e Fechou (R$ 197) no pedido e recarrega a aba Anúncios
      const sid = (await pg.query("SELECT solicitacao_id FROM origens WHERE ultimo->>'c' = 'TesteA'")).rows[0].solicitacao_id;
      for (const corpo of [{ qualificado: true }, { status: 'fechou', preco_final: 197 }]) {
        const r = await adm.request.patch(`${B}/api/solicitacoes/${sid}`, { data: corpo });
        if (!r.ok()) throw new Error(`patch ${r.status()}`);
      }
      await adm.selectOption('#es-modelo', 'primeiro');
      await adm.waitForTimeout(500);
      res[`${tela}_anuncio_depois`] = (await linhaTxt('AnuncioA')).replace(/\s+/g, ' ');
      await shot(adm, `${tela}-4-anuncio-fechou`);
      // Comparar com o período anterior
      await adm.click('[data-rt-aba="campanha"]');
      await adm.waitForSelector('.es-tab tbody tr');
      await adm.check('#es-comparar');
      await adm.waitForTimeout(500);
      await shot(adm, `${tela}-5-comparar`);
      // Orgânico por Reel: nomeia o primeiro Reel como reel-teste → o pedido da DM cai na linha dele
      await adm.selectOption('#es-plataforma', 'organico');
      await adm.waitForSelector('#es-reels h3, #es-reels .aviso-caixa', { timeout: 30000 });
      const nReels = await adm.locator('[data-es-reel]').count();
      res[`${tela}_reels`] = nReels;
      if (nReels) {
        await adm.locator('[data-es-reel]').first().fill('reel-teste');
        const recarregou = adm.waitForResponse((r) => r.url().includes('/api/espelho/organico'));
        await adm.locator('[data-es-reel]').first().dispatchEvent('change');
        await recarregou;
        await adm.waitForTimeout(300);
        res[`${tela}_reel_linha`] = (await adm.locator('#es-reels .es-tab tbody tr').first().innerText()).replace(/\s+/g, ' ');
      }
      await shot(adm, `${tela}-6-organico`);
      await adm.click('[data-rt-aba="eventos"]');
      await adm.waitForSelector('[data-esa-ev="Lead"]');
      await adm.click('[data-esa-ev="Lead"]');
      await adm.waitForSelector('#esa-lista h3');
      await shot(adm, `${tela}-7-sinais`);
      await adm.click('[data-rt-aba="diag"]');
      await adm.waitForSelector('text=Regra');
      res[`${tela}_abas`] = await adm.$$eval('[data-rt-aba]', (bs) => bs.map((b) => `${b.dataset.rtAba}:${b.className}:${getComputedStyle(b).opacity}`).join(' '));
      res[`${tela}_diag`] = (await adm.locator('#rt-aba').innerText()).includes('aguardando número do Davi');
      await shot(adm, `${tela}-8-o-que-fazer`);
      await adm.click('[data-rt-aba="ponte"]');
      await adm.waitForSelector('text=Origem dos leads');
      await adm.click('[data-rt-aba="ajuda"]');
      await adm.waitForSelector('#aj-link', { state: 'attached' });
      await adm.context().close();
    }
    // Dono de academia: 403
    const A = require('../src/auth');
    const ac = await pg.query("INSERT INTO academias (parceiro_id, nome, instancia, webhook_token, handle) VALUES ((SELECT min(id) FROM parceiros), 'Acad Dono', 'i-e2e', 't-e2e', 'acade2e') RETURNING id");
    await pg.query("INSERT INTO parceiros (nome, email, senha_hash, papel, academia_id) VALUES ('Dono', 'dono-e2e@t.dev', $1, 'academia', $2)", [await A.hashSenha('senha-dono-1'), ac.rows[0].id]);
    const dono = await novo({ width: 390, height: 844 }, 'dono');
    const lg = await dono.request.post(`${B}/api/login`, { data: { email: 'dono-e2e@t.dev', senha: 'senha-dono-1' } });
    res.dono_login = lg.status();
    res.dono_403 = await Promise.all(['tabela', 'eventos', 'diagnostico', 'organico'].map(async (r) => (await dono.request.get(`${B}/api/espelho/${r}`)).status()));
  } finally {
    console.log(JSON.stringify({ res, erros }, null, 1));
    await browser.close(); srv.kill(); await pg.end();
  }
})();
