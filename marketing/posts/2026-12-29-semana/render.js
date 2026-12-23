// Uso: node render.js <arquivo.html> <pasta de saída> <duração s> [t1,t2 para prévia]
const { chromium } = require('playwright'); const path = require('path');
const [html, out, dur, previa] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + path.resolve(html)); await p.evaluate(() => document.fonts.ready);
  const ts = previa ? previa.split(',').map(Number) : Array.from({ length: Math.round(dur * 30) }, (_, i) => i / 30);
  for (const [i, t] of ts.entries()) { await p.evaluate((x) => render(x), t); await p.screenshot({ path: `${out}/q${String(i).padStart(4, '0')}.png`, omitBackground: true }); }
  await b.close();
})();
