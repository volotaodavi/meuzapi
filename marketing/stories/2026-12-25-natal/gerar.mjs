// Stories Natal 25/12: 3 telas 1080x1920. Uso: node gerar.mjs (playwright global)
// Checa: safe zone y 230 a 1440, x <= 850 (230 livres à direita), fonte >= 36 px.
import { createRequire } from 'module';
import { execSync } from 'child_process';
import { writeFileSync } from 'fs';
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright');
const AQUI = new URL('.', import.meta.url).pathname;
const FONTE = '/home/user/animation-films/public/duelo/onest-latin.woff2';
const TELAS = [
  { topo: '25 de dezembro', h1: 'Academia<br><em>fechada</em>.', p: 'Hoje você não abre a porta às 6h.' },
  { topo: 'Antes do dia 31', h1: 'Fim de ano<br>tem <em>outro</em><br>horário.', p: 'Na MeuZapi fica no campo horário de funcionamento. O assistente responde com ele.' },
  { topo: 'De dono para dono', h1: 'Já <em>decidiu</em><br>o dia 31?', p: 'Me conta na enquete aqui embaixo.', pe: 'Feliz Natal. Hoje o descanso é seu.' },
];
const html = (t) => `<!doctype html><meta charset=utf-8><style>
@font-face{font-family:Onest;src:url(file://${FONTE}) format('woff2');font-weight:100 900}
*{margin:0;box-sizing:border-box}
body{width:1080px;height:1920px;background:#0B2E2A;font-family:Onest;position:relative;overflow:hidden}
.b{position:absolute;left:80px;width:770px;top:300px}
.topo{font-weight:600;font-size:40px;color:#C6F36B;margin-bottom:56px}
h1{font-weight:800;font-size:140px;line-height:.98;letter-spacing:-.045em;color:#F1F6EE}
h1 em{font-style:normal;display:inline-block;line-height:.84;padding:.03em .1em .07em;margin:0 .03em 0 -.1em;border-radius:.06em;background:#C6F36B;color:#0B2E2A}
p{margin-top:60px;font-weight:500;font-size:48px;line-height:1.22;color:#A9C2BC}
.pe{position:absolute;left:80px;top:1300px;font-weight:600;font-size:40px;color:#F1F6EE}
.ass{position:absolute;left:84px;top:1376px;font-weight:600;font-size:36px;color:#A9C2BC}
</style><div class=b><div class=topo>${t.topo}</div><h1>${t.h1}</h1><p>${t.p}</p></div>${t.pe ? `<div class=pe>${t.pe}</div>` : ''}<div class=ass>@meuzapi</div>`;
const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const pg = await br.newPage({ viewport: { width: 1080, height: 1920 } });
let i = 0;
for (const t of TELAS) {
  writeFileSync('/tmp/natal-story.html', html(t)); await pg.goto('file:///tmp/natal-story.html'); await pg.evaluate(() => document.fonts.ready);
  const erros = await pg.evaluate(() => [...document.querySelectorAll('.topo,h1,h1 em,p,.pe,.ass')].flatMap((e) => {
    const r = e.getBoundingClientRect(), f = parseFloat(getComputedStyle(e).fontSize), out = [];
    if (r.top < 230 || r.bottom > 1440 || r.right > 850) out.push(`${e.className || e.tagName} fora: ${Math.round(r.top)}-${Math.round(r.bottom)} x<=${Math.round(r.right)}`);
    if (f < 36) out.push(`${e.tagName} fonte ${f}`);
    // texto que quebra além da caixa
    if (e.scrollWidth > e.clientWidth + 1) out.push(`${e.tagName} estoura largura`);
    return out;
  }));
  const fonte = await pg.evaluate(() => document.fonts.check('800 140px Onest'));
  if (erros.length || !fonte) { console.error(`tela ${i + 1}`, erros, 'onest', fonte); process.exitCode = 1; }
  await pg.screenshot({ path: `${AQUI}tela-${++i}.png` });
}
await br.close();
console.log(process.exitCode ? 'FALHOU' : 'ok 3 telas');
