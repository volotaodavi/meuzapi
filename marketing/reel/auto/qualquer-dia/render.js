// Uso: node render.js <pasta_saida> [t1,t2,... para prévia]
// Mede todo quadro: área segura (x 230 a 850, y 230 a 1440), corpo mínimo 36 px, texto sobre texto, borda de caixa cruzando texto, quadro sem texto.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const [saida, previa] = process.argv.slice(2);
const FPS = 30, QUADROS = 450;
(async () => {
  fs.mkdirSync(saida, { recursive: true });
  const tempos = previa ? previa.split(',').map(Number) : Array.from({ length: QUADROS }, (_, i) => i / FPS);
  const b = await chromium.launch(), q = [];
  await Promise.all([0, 1, 2, 3].map(async (w) => {
    const p = await (await b.newContext({ viewport: { width: 1080, height: 1920 } })).newPage();
    p.on('pageerror', (e) => { console.error(e); process.exitCode = 1; });
    await p.goto('file://' + path.join(__dirname, 'reel.html'));
    await p.evaluate(() => window.pronto);
    for (let i = w; i < tempos.length; i += 4) {
      q.push({ t: tempos[i], ...(await p.evaluate((s) => { seek(s); return { m: medir(), c: caixas() }; }, tempos[i])) });
      await p.screenshot({ path: path.join(saida, `q${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 95 });
    }
  }));
  await b.close(); q.sort((a, c) => a.t - c.t);
  fs.writeFileSync(path.join(saida, 'medidas.json'), JSON.stringify(q));
  const cruza = (a, c) => a.x0 < c.x1 - 1 && c.x0 < a.x1 - 1 && a.y0 < c.y1 - 1 && c.y0 < a.y1 - 1;
  const dentro = (a, c) => a.x0 >= c.x0 && a.x1 <= c.x1 && a.y0 >= c.y0 && a.y1 <= c.y1;
  const erros = { fora: [], pequeno: [], sobreposto: [], borda: [], semTexto: [] };
  for (const { t, m, c } of q) {
    if (!m.length) erros.semTexto.push(t.toFixed(2));
    m.forEach((a, i) => {
      const id = `${t.toFixed(2)} ${a.txt}`;
      if (a.x0 < 230 || a.x1 > 850 || a.y0 < 230 || a.y1 > 1440) erros.fora.push(`${id} ${a.x0} ${a.x1} ${a.y0} ${a.y1}`);
      if (a.px < 36) erros.pequeno.push(`${id} ${a.px}`);
      m.slice(i + 1).forEach((d) => { if (cruza(a, d)) erros.sobreposto.push(`${id} x ${d.txt}`); });
      c.forEach((k) => { if (k.id !== a.pai && cruza(a, k)) erros.borda.push(`${id} x ${k.id}`); else if (k.id === a.pai && !dentro(a, k)) erros.borda.push(`${id} vaza ${k.id}`); });
    });
  }
  const m = q.flatMap((x) => x.m), ex = (k, f) => f(...m.map((a) => a[k]));
  console.log(`${q.length} quadros, ${m.length} medidas | x ${ex('x0', Math.min)} a ${ex('x1', Math.max)} | y ${ex('y0', Math.min)} a ${ex('y1', Math.max)} | menor corpo ${ex('px', Math.min)} px`);
  for (const [k, v] of Object.entries(erros)) { console.log(k, v.length); v.slice(0, 40).forEach((l) => console.log('  ', l)); }
})();
