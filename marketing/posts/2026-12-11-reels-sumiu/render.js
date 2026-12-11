// Uso: node render.js <v> <tempos> <duracao> [previa t1,t2...]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const [v, tempos, dur, previa] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 })).newPage();
  await p.goto(`file://${path.join(__dirname, 'reel.html')}?v=${v}&t=${tempos}`);
  await p.evaluate(() => document.fonts.ready);
  const pasta = path.join(__dirname, `q_${v}`); fs.mkdirSync(pasta, { recursive: true });
  const ts = previa ? previa.split(',').map(Number) : Array.from({ length: Math.round(dur * 30) }, (_, i) => i / 30);
  for (const [i, t] of ts.entries()) {
    await p.evaluate((x) => window.render(x), t);
    const nome = previa ? path.join(__dirname, `previa_${v}_${String(t).replace('.', '_')}.jpg`) : path.join(pasta, `q${String(i).padStart(4, '0')}.jpg`);
    await p.screenshot({ path: nome, type: 'jpeg', quality: 90 });
  }
  await b.close();
})();
