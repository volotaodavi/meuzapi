// Uso: node render.js <reel.html> <pasta_saida> [t1,t2,... só prévia]
// Sem tempos: todos os quadros a 30 fps em 4 abas + medida da área segura (x 30 a 850, y 230 a 1440, fonte >= 36 px).
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const path = require('path'), fs = require('fs');
const [html, saida, previa] = process.argv.slice(2);
const FPS = 30;
(async () => {
  fs.mkdirSync(saida, { recursive: true });
  const b = await chromium.launch();
  const abrir = async () => {
    const p = await (await b.newContext({ viewport: { width: 1080, height: 1920 } })).newPage();
    p.on('pageerror', (e) => { console.error(e); process.exitCode = 1; });
    await p.goto('file://' + path.resolve(html)); await p.evaluate(() => window.pronto); return p;
  };
  const p0 = await abrir(), DUR = await p0.evaluate(() => window.DUR);
  const tempos = previa ? previa.split(',').map(Number) : Array.from({ length: Math.round(FPS * DUR) }, (_, i) => i / FPS);
  const medidas = [];
  await Promise.all([0, 1, 2, 3].map(async (w) => {
    const p = w ? await abrir() : p0;
    for (let i = w; i < tempos.length; i += 4) {
      const t = tempos[i];
      medidas.push(...(await p.evaluate((s) => { seek(s); return medir(); }, t)).map((m) => ({ t, ...m })));
      await p.screenshot({ path: path.join(saida, previa ? `p_${t.toFixed(2)}.jpg` : `q${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 94 });
    }
  }));
  await b.close();
  medidas.sort((a, c) => a.t - c.t);
  const fora = medidas.filter((m) => m.x0 < 30 || m.x1 > 850 || m.px < 36 || m.y0 < 230 || m.y1 > 1440);
  console.log(`DUR ${DUR}, ${tempos.length} quadros, ${medidas.length} medidas, ${fora.length} fora da área segura`);
  const vistos = new Set();
  fora.forEach((m) => { const k = m.txt + m.x1 + m.y1; if (!vistos.has(m.txt)) { vistos.add(m.txt); console.log(m.t.toFixed(2), JSON.stringify(m.txt), m.px, m.x0, m.x1, m.y0, m.y1); } });
})();
