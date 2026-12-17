const { chromium } = require('playwright');
(async () => {
  const dir = process.argv[2];
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 540, height: 700 }, deviceScaleFactor: 2 })).newPage();
  await p.goto('file://' + dir + '/slides.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  for (let i = 1; i <= 8; i++) await (await p.$('#s' + i)).screenshot({ path: `${dir}/slide-${i}.png` });
  await b.close();
})();
