// Uso: node render.js <pasta> <fps> <duracao_s> [t1,t2,... para prévia]
const { chromium } = require('playwright');
const path = require('path');
const [dir, fps = '30', dur = '30', previa] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 })).newPage();
  await p.goto('file://' + path.join(dir, 'reel.html'));
  await p.evaluate(() => document.fonts.ready);
  const tempos = previa ? previa.split(',').map(Number) : Array.from({ length: Math.round(dur * fps) }, (_, i) => i / fps);
  for (const [i, t] of tempos.entries()) {
    await p.evaluate((ms) => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = ms; }), t * 1000);
    const nome = previa ? `previa_${String(t).replace('.', '_')}.jpg` : `quadros/q${String(i).padStart(4, '0')}.jpg`;
    await p.screenshot({ path: path.join(dir, nome), type: 'jpeg', quality: 92 });
  }
  await b.close();
})();
