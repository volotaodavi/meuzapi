// Uso: node render.js <pasta_saida> [t1,t2,... para prévia]
// Sem tempos: renderiza os 576 quadros em 4 abas e mede a área segura (x até 850, y 230 a 1440, fonte >= 36 px) em todos.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const [saida, previa] = process.argv.slice(2);
const FPS = 30, DUR = 19.2;
(async () => {
  fs.mkdirSync(saida, { recursive: true });
  const tempos = previa ? previa.split(',').map(Number) : Array.from({ length: Math.round(FPS * DUR) }, (_, i) => i / FPS);
  const b = await chromium.launch();
  const medidas = [];
  await Promise.all([0, 1, 2, 3].map(async (w) => {
    const p = await (await b.newContext({ viewport: { width: 1080, height: 1920 } })).newPage();
    p.on('pageerror', (e) => { console.error(e); process.exitCode = 1; });
    await p.goto('file://' + path.join(__dirname, 'reel.html'));
    await p.evaluate(() => window.pronto);
    for (let i = w; i < tempos.length; i += 4) {
      const t = tempos[i];
      medidas.push(...(await p.evaluate((s) => { seek(s); return medir(); }, t)).map((m) => ({ t, ...m })));
      await p.screenshot({ path: path.join(saida, `q${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 95 });
    }
  }));
  await b.close();
  medidas.sort((a, c) => a.t - c.t);
  fs.writeFileSync(path.join(saida, 'medidas.json'), JSON.stringify(medidas));
  const fora = medidas.filter((m) => m.x0 < 30 || m.x1 > 850 || m.px < 36 || m.y0 < 230 || m.y1 > 1440);
  console.log(`${tempos.length} quadros, ${medidas.length} medidas, ${fora.length} fora da área segura`);
  fora.forEach((m) => console.log(m.t.toFixed(2), m.txt, m.x0, m.x1, m.y0, m.y1));
})();
