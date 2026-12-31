// E2E da ponte de sinal: anúncio (?utm_source&fbclid&gclid) → site → /solicitar (aviso em modo teste, aceita) → envia
// → lead aparece no painel "Rastreamento" com a origem e o evento simulado. Celular 390x844 e desktop, com e sem a caixa
// opcional (sem caixa: nada de e-mail/WhatsApp em hash). /cookies: botão "Mudar minha escolha" reabre o aviso. Sem console com erro.
// Rodar: pg local ligado + node scripts/ponte-e2e.js (APAGA o banco meuzapi_teste; nunca apontar para produção)
const { chromium } = require(`${require('child_process').execSync('npm root -g').toString().trim()}/playwright`);
const { spawn } = require('child_process');
const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
const DB = 'postgres://postgres:teste@127.0.0.1:5432/meuzapi_teste';
const OUT = process.env.SAIDA || require('os').tmpdir(); // prints fora do repo
const env = { ...process.env, DATABASE_URL: DB, SESSION_SECRET: 'x'.repeat(40), ADMIN_EMAIL: 'admin@teste.dev', ADMIN_SENHA: 'senha-admin-123', PORT: '3124', GEMINI_API_KEY: 'simulado', LOGIN_POR_MINUTO: '1000' };
for (const k of Object.keys(env)) if (/^(META_|GOOGLE_ADS_)/.test(k)) delete env[k]; // ponte desligada
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
(async () => {
  const pg = new Client({ connectionString: DB }); await pg.connect();
  await pg.query('TRUNCATE parceiros, academias, login_falhas, solicitacoes RESTART IDENTITY CASCADE');
  for (const m of ['2026-12-30-eventos.sql', '2026-12-31-rastreamento.sql']) await pg.query(fs.readFileSync(path.join(__dirname, '..', 'db', 'migracoes', m), 'utf8'));
  const srv = spawn('node', ['server.js'], { cwd: path.join(__dirname, '..'), env, stdio: ['ignore', 'pipe', 'pipe'] });
  srv.stderr.on('data', (d) => process.stderr.write('[srv] ' + d));
  await new Promise((ok) => srv.stdout.on('data', (d) => String(d).includes('rodando') && ok()));
  const B = 'http://127.0.0.1:3124';
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox'] });
  const erros = [], res = {};
  try {
    const TELAS = [['celular', { width: 390, height: 844 }], ['desktop', { width: 1366, height: 900 }]];
    for (const [tela, vp] of TELAS) for (const caixa of [true, false]) {
      const nome = `${tela}-${caixa ? 'caixa' : 'semcaixa'}`;
      const ctx = await browser.newContext({ viewport: vp, userAgent: UA, isMobile: tela === 'celular' });
      await ctx.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
      const p = await ctx.newPage();
      p.on('console', (m) => m.type() === 'error' && erros.push(`${nome} ${p.url()} ${m.text()}`));
      p.on('pageerror', (e) => erros.push(`${nome} ${p.url()} ${e.message}`));
      // Sem ID e sem modo teste: nenhum aviso de cookies
      await p.goto(`${B}/?utm_source=facebook&utm_medium=paid&utm_campaign=e2e-${nome}&utm_content=video1&fbclid=IwAR${nome}AbCdEfGhIjKl`);
      await p.waitForTimeout(600);
      res[`${nome}_aviso_sem_id`] = await p.locator('#mz-aviso').count();
      // Volta depois por outro caminho (último toque) em modo teste: aviso aparece, aceita
      await p.goto(`${B}/solicitar?mz_teste=1&utm_source=instagram&utm_campaign=retorno-${nome}`);
      await p.waitForSelector('#mz-aviso');
      await p.screenshot({ path: `${OUT}/ponte-${nome}-aviso.png` });
      await p.click('#mz-aviso [data-escolha="sim"]');
      await p.waitForTimeout(400);
      await p.fill('input[name="academia"]', `Academia Ponte ${nome}`);
      await p.fill('input[name="responsavel"]', 'Pessoa Teste');
      await p.fill('input[name="email"]', `ponte-${nome}@teste.dev`);
      await p.fill('input[name="whatsapp"]', `(21) 99876-${1000 + TELAS.findIndex(([t]) => t === tela) * 10 + Number(caixa)}`);
      await p.fill('input[name="alunos"]', '250');
      await p.check('input[name="aceite"]');
      res[`${nome}_caixa_desmarcada`] = !(await p.isChecked('input[name="contato_anuncios"]'));
      if (caixa) await p.check('input[name="contato_anuncios"]');
      await p.locator('input[name="contato_anuncios"]').scrollIntoViewIfNeeded();
      await p.screenshot({ path: `${OUT}/ponte-${nome}-form.png` });
      await p.locator('form button').first().click();
      await p.waitForSelector('#ok:not(.oculto)');
      await p.screenshot({ path: `${OUT}/ponte-${nome}-ok.png` });
      // Admin vê o lead com origem no painel Rastreamento
      const adm = await (await browser.newContext({ viewport: vp, userAgent: UA })).newPage();
      adm.on('console', (m) => m.type() === 'error' && erros.push(`${nome} admin ${m.text()}`));
      await adm.goto(`${B}/entrar`);
      await adm.fill('input[type="email"]', 'admin@teste.dev');
      await adm.fill('input[type="password"]', 'senha-admin-123');
      await adm.locator('form button[type="submit"], form button').first().click();
      await adm.waitForURL('**/app**');
      await adm.goto(`${B}/app#/rastreamento`);
      await adm.waitForSelector('text=Origem dos leads', { timeout: 8000 }).catch(async (e) => { await adm.screenshot({ path: `${OUT}/falha-${nome}.png` }); throw e; });
      const corpo = await adm.locator('#rt-corpo').innerText();
      res[`${nome}_painel_ultimo`] = corpo.includes(`retorno-${nome}`);
      await adm.selectOption('#rt-modelo', 'primeiro');
      await adm.waitForTimeout(500);
      res[`${nome}_painel_primeiro`] = (await adm.locator('#rt-corpo').innerText()).includes(`e2e-${nome}`);
      await adm.screenshot({ path: `${OUT}/ponte-${nome}-painel.png`, fullPage: true });
      await adm.context().close();
      // /cookies: "Mudar minha escolha" reabre o aviso (mesmo depois de escolher)
      await p.goto(`${B}/cookies`);
      await p.waitForTimeout(400);
      res[`${nome}_cookies_aviso_antes`] = await p.locator('#mz-aviso').count();
      await p.click('[data-mz-mudar]');
      res[`${nome}_cookies_aviso_depois`] = await p.locator('#mz-aviso').count();
      await p.screenshot({ path: `${OUT}/ponte-${nome}-cookies.png` });
      await ctx.close();
    }
    const o = await pg.query(`SELECT s.email, o.primeiro->>'c' AS primeiro, o.ultimo->>'c' AS ultimo, o.fbc IS NOT NULL AS fbc, o.fbp IS NOT NULL AS fbp, o.consentimento_ads,
        o.consentimento_contato, o.versao_texto, (SELECT array_to_string(ARRAY(SELECT jsonb_object_keys(f.payload->'user_data') ORDER BY 1), ',') FROM ponte_fila f
          WHERE f.origem_id = o.id AND f.destino = 'meta' AND f.evento = 'Lead') AS chaves_meta
      FROM origens o JOIN solicitacoes s ON s.id = o.solicitacao_id ORDER BY o.id`);
    const f = await pg.query(`SELECT destino, evento, status FROM ponte_fila ORDER BY id`);
    res.origens = o.rows;
    res.fila = f.rows.reduce((a, r) => { const k = `${r.destino}:${r.evento}:${r.status}`; a[k] = (a[k] || 0) + 1; return a; }, {});
  } finally {
    console.log(JSON.stringify({ res, erros }, null, 1));
    await browser.close(); srv.kill(); await pg.end();
  }
})();
