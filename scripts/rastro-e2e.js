// E2E do Rastro: clica no site, painel e Gymates e confere o evento no banco local. Celular 390x844 e desktop.
// Rodar: pg local ligado + node scripts/rastro-e2e.js (APAGA o banco meuzapi_teste; nunca apontar para produção)
const { chromium } = require(`${require('child_process').execSync('npm root -g').toString().trim()}/playwright`); // Playwright global, sem dependência nova;
const { spawn } = require('child_process');
const { Client } = require('pg');
const fs = require('fs');
const DB = 'postgres://postgres:teste@127.0.0.1:5432/meuzapi_teste';
const OUT = process.env.SAIDA || require('os').tmpdir(); // prints fora do repo
const env = { ...process.env, DATABASE_URL: DB, SESSION_SECRET: 'x'.repeat(40), ADMIN_EMAIL: 'admin@teste.dev', ADMIN_SENHA: 'senha-admin-123', PORT: '3123', GEMINI_API_KEY: 'simulado', LOGIN_POR_MINUTO: '1000' };
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
(async () => {
  const pg = new Client({ connectionString: DB }); await pg.connect();
  await pg.query('TRUNCATE parceiros, academias, login_falhas RESTART IDENTITY CASCADE');
  await pg.query(fs.readFileSync(require('path').join(__dirname, '..', 'db', 'migracoes') + '/2026-12-30-eventos.sql', 'utf8'));
  await pg.query('TRUNCATE eventos');
  const srv = spawn('node', ['server.js'], { cwd: require('path').join(__dirname, '..'), env, stdio: ['ignore', 'pipe', 'pipe'] });
  srv.stderr.on('data', (d) => process.stderr.write('[srv] ' + d));
  await new Promise((ok) => srv.stdout.on('data', (d) => String(d).includes('rodando') && ok()));
  const B = 'http://127.0.0.1:3123';
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox'] });
  const erros = [];
  const res = {};
  const espera = async (sql, min = 1) => { for (let i = 0; i < 40; i++) { const r = await pg.query(sql); if (r.rows.length >= min) return r.rows; await new Promise((o) => setTimeout(o, 250)); } return []; };
  try {
    for (const [nome, vp] of [['celular', { width: 390, height: 844 }], ['desktop', { width: 1366, height: 900 }]]) {
      const ctx = await browser.newContext({ viewport: vp, userAgent: UA, isMobile: nome === 'celular' });
      await ctx.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
      let p = await ctx.newPage();
      p.on('console', (m) => m.type() === 'error' && erros.push(`${nome} ${p.url()} ${m.text()}`));
      p.on('pageerror', (e) => erros.push(`${nome} ${p.url()} ${e.message}`));
      await pg.query('TRUNCATE eventos');
      await p.goto(B + '/?utm_source=instagram');
      await p.mouse.wheel(0, 3000); await p.waitForTimeout(300);
      const link = p.locator('a[href="/solicitar"]:visible').first();
      await link.click();
      await p.waitForURL('**/solicitar');
      res[nome + '_site'] = await espera(`SELECT tipo, caminho, alvo, texto, utm_source, rolagem, tela FROM eventos ORDER BY id`, 4);
      await p.fill('input[name="academia"]', 'Academia E2E Zeta');
      await p.fill('input[name="responsavel"]', 'Pessoa Teste');
      await p.fill('input[name="email"]', 'e2e@teste.dev');
      await p.fill('input[name="whatsapp"]', '(21) 99876-5432');
      await p.fill('input[name="alunos"]', '250');
      await p.check('input[name="aceite"]');
      await p.locator('form button').first().click();
      await p.waitForSelector('#ok:not(.oculto)');
      await p.screenshot({ path: `${OUT}/${nome}-solicitar-ok.png` });
      res[nome + '_envio'] = await espera(`SELECT tipo, caminho FROM eventos WHERE tipo = 'envio'`, 1);
      // Gymates (deslogado): visita e clique chegam como area xp
      await p.goto(B + '/xp/entrar');
      await p.locator('a, button').filter({ visible: true }).first().click({ noWaitAfter: true }).catch(() => {});
      await p.waitForURL('**/xp/inicio', { timeout: 5000 }).catch(() => {});
      res[nome + '_xp'] = await espera(`SELECT tipo, caminho, alvo, texto FROM eventos WHERE area = 'xp' ORDER BY id`, 2);
      // Painel admin: tela Uso e cliques
      await p.goto(B + '/entrar');
      await p.fill('input[type="email"]', 'admin@teste.dev'); await p.fill('input[type="password"]', 'senha-admin-123');
      await p.locator('form button[type="submit"], form button').first().click();
      await p.waitForURL('**/app**');
      await p.goto(B + '/app#/rastro'); await p.waitForSelector('#rs-corpo table', { timeout: 8000 });
      res[nome + '_painel_texto'] = (await p.locator('#rs-corpo').innerText()).slice(0, 400);
      await p.screenshot({ path: `${OUT}/${nome}-painel-rastro.png`, fullPage: true });
      res[nome + '_painel_evento'] = await espera(`SELECT tipo, caminho, alvo, texto FROM eventos WHERE area = 'painel' ORDER BY id`, 1);
      // nunca guardou o que foi digitado (nome da academia, WhatsApp, senha)
      res[nome + '_digitado'] = (await pg.query(`SELECT count(*)::int n FROM eventos WHERE concat_ws(' ', caminho, alvo, texto, ref, utm_source) ~* 'zeta|98765|senha-admin|admin@'`)).rows[0].n;
      // Dono da academia: aba Uso do app
      if (nome === 'celular') {
        await pg.query(`INSERT INTO academias (parceiro_id, nome, instancia, webhook_token, handle) VALUES (1, 'Acad Dono', 'idn', 'tdn', 'acaddono')`);
        const h = await pg.query(`SELECT senha_hash FROM parceiros WHERE id = 1`);
        await pg.query(`INSERT INTO parceiros (nome, email, senha_hash, papel, academia_id) VALUES ('Dono', 'dono@teste.dev', $1, 'academia', 1)`, [h.rows[0].senha_hash]);
      }
      await ctx.close();
      const ctx2 = await browser.newContext({ viewport: vp, userAgent: UA, isMobile: nome === 'celular' });
      const p2 = await ctx2.newPage();
      p2.on('console', (m) => m.type() === 'error' && erros.push(`${nome} ${p2.url()} ${m.text()}`));
      p2.on('pageerror', (e) => erros.push(`${nome} ${p2.url()} ${e.message}`));
      p = p2;
      await p.goto(B + '/entrar');
      await p.fill('input[type="email"]', 'dono@teste.dev'); await p.fill('input[type="password"]', 'senha-admin-123');
      await p.locator('form button').first().click();
      await p.waitForURL('**/app**', { timeout: 8000 }).catch(async () => { await p.screenshot({ path: `${OUT}/${nome}-falha-login.png` }); throw new Error('login dono: ' + (await p.locator('body').innerText()).slice(0, 300)); });
      await p.goto(B + '/app#/a/1/uso'); await p.waitForSelector('#rs-corpo .numeros', { timeout: 8000 });
      await p.screenshot({ path: `${OUT}/${nome}-dono-uso.png`, fullPage: true });
      res[nome + '_dono_ve_rastro_geral'] = await p.evaluate(() => fetch('/api/rastro/resumo').then((r) => r.status));
      res[nome + '_dono_outra_academia'] = await p.evaluate(() => fetch('/api/academias/999/rastro').then((r) => r.status));
      await ctx2.close();
    }
  } finally {
    await browser.close(); srv.kill(); await pg.end();
  }
  console.log(JSON.stringify({ res, erros }, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
