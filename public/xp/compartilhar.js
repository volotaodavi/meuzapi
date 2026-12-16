// ---------- Compartilhar: card do corpo com 3 fundos e 3 modelos (feito no celular, sem servidor) ----------
// dados = { titulo, sub, carga, niveis?, unidade?, stats: [[valor, rótulo], ...], kcal? }
const ICO_COMP = {
  baixo: '<svg class="i" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
  copiar: '<svg class="i" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
  baixar: '<svg class="i" viewBox="0 0 24 24"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>',
  stories: '<svg class="i" viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 1-6.4 2.7" stroke-dasharray="2.6 2.6"/><path d="M12 8v8M8 12h8"/></svg>',
  feed: '<svg class="i" viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>',
};
const FUNDOS = [['transparente', 'Transparente'], ['translucido', 'Translúcido'], ['solido', 'Sólido']];
const MODELOS = ['classico', 'corpo', 'numeros'];
const W_CARD = 1080, H_CARD = 1166, FONTE_CARD = 'Oxanium';
let marcaImg = null;

// Calorias do treino: estimativa padrão de musculação (MET 5 x peso x horas). Só aparece se houver peso e duração.
const kcalEstimada = (peso, min) => (peso > 0 && min > 0 ? Math.round(5 * peso * (min / 60)) : 0);
const num = (n) => String(Math.round(Number(n) || 0));

function statsTreino(t) {
  const kcal = kcalEstimada(eu.peso, t.duracao);
  return { kcal: !!kcal, stats: [[num(t.exercicios), 'Exercícios'], [num(t.volume), 'Vol.'],
    kcal ? [num(kcal), 'Calorias'] : [num(t.series), 'Séries'], t.duracao ? [num(t.duracao), 'Duração'] : [num(t.sequencia || 1), 'Sequência']] };
}
function statsPeriodo(m) {
  const ativos = m.grupos.filter((x) => x.series), vol = ativos.reduce((s, x) => s + x.volume, 0), series = ativos.reduce((s, x) => s + x.series, 0);
  const kcal = kcalEstimada(m.peso, m.minutos);
  return { kcal: !!kcal, stats: [[num(m.sessoes), 'Treinos'], [num(m.exercicios), 'Exercícios'], [num(vol), 'Vol.'],
    kcal ? [num(kcal), 'Calorias'] : m.minutos ? [num(m.minutos), 'Duração'] : [num(series), 'Séries']] };
}

function desenharCard(c, d, modelo, fundo, corpo, assinatura) {
  c.width = W_CARD; c.height = H_CARD;
  const g = c.getContext('2d');
  g.clearRect(0, 0, W_CARD, H_CARD);
  if (fundo !== 'transparente') {
    g.fillStyle = fundo === 'solido' ? '#111111' : 'rgba(38,38,38,.6)';
    g.beginPath(); g.roundRect(0, 0, W_CARD, H_CARD, 56); g.fill();
  }
  const sombra = (on) => { g.shadowColor = on && fundo === 'transparente' ? 'rgba(0,0,0,.5)' : 'transparent'; g.shadowBlur = on ? 12 : 0; };
  const esp = (px) => { if ('letterSpacing' in g) g.letterSpacing = `${px}px`; };
  const txt = (s, x, y, tam, cor = '#FFFFFF', peso = 400, alinhar = 'center', e = 0) => {
    sombra(true); esp(e); g.font = `${peso} ${tam}px ${FONTE_CARD}, sans-serif`; g.fillStyle = cor; g.textAlign = alinhar;
    g.fillText(s, x, y, alinhar === 'left' ? W_CARD - x - 80 : W_CARD - 120); esp(0); sombra(false);
  };
  // Marca: anéis transparentes + nome espaçado, centralizados
  const nome = document.title.toUpperCase();
  esp(14); g.font = `300 46px ${FONTE_CARD}, sans-serif`; const larg = g.measureText(nome).width; esp(0);
  const mw = 58, x0 = (W_CARD - larg - mw - 18) / 2;
  if (marcaImg) { sombra(true); g.drawImage(marcaImg, x0, 138, mw, mw / 1.424); sombra(false); }
  txt(nome, x0 + mw + 18, 175, 46, '#FFFFFF', 300, 'left', 14);
  const st = d.stats.slice(0, 4);
  // A imagem do corpo tem frente (x 0-400) e costas (x 440-840), altura útil 820
  const fig = (lado, dx, dy, w) => corpo && g.drawImage(corpo, lado === 'frente' ? 0 : 440, 0, 400, 820, dx, dy, w, w * 2.05);
  if (modelo === 'classico') {
    fig('frente', 105, 300, 310); fig('costas', W_CARD - 415, 300, 310);
    st.forEach(([v, r], i) => { const y = 352 + i * 165; txt(v, 540, y, 62, '#FFFFFF', 400); txt(r, 540, y + 46, 32, '#D4D4D4', 300); });
    txt(assinatura, 540, 1050, 38, '#E5E5E5', 400);
  } else if (modelo === 'corpo') {
    txt(d.titulo, 540, 270, 44, '#FFFFFF', 400);
    fig('frente', 160, 300, 330); fig('costas', 590, 300, 330);
    txt(st.slice(0, 3).map(([v, r]) => `${v} ${r}`).join('   '), 540, 1040, 34, '#E5E5E5', 300);
    txt(assinatura, 540, 1100, 36, '#D4D4D4', 400);
  } else {
    txt(d.titulo, 100, 330, 70, '#FFFFFF', 500, 'left');
    if (d.sub) txt(d.sub, 100, 392, 34, '#D4D4D4', 300, 'left');
    st.forEach(([v, r], i) => {
      const x = 100 + (i % 2) * 470, y = 600 + Math.floor(i / 2) * 260;
      txt(v, x, y, 120, i === 0 ? '#4ADE80' : '#FFFFFF', 400, 'left'); txt(r, x, y + 56, 36, '#D4D4D4', 300, 'left');
    });
    txt(assinatura, 100, 1070, 38, '#E5E5E5', 400, 'left');
  }
}

async function abrirCompartilhar(d) {
  await Promise.all([document.fonts.load(`300 40px ${FONTE_CARD}`), document.fonts.load(`400 40px ${FONTE_CARD}`), document.fonts.load(`500 40px ${FONTE_CARD}`)]).catch(() => {});
  if (!marcaImg) marcaImg = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = '/xp/marca.svg'; });
  const corpo = await imagemCorpo(d.carga, { legenda: false, niveis: d.niveis || NIVEIS, unidade: d.unidade || 'séries', apagado: '#3A3A3A', corte: '#111111' });
  let fundo = 'transparente', atual = 0, comArroba = !!eu.usuario;
  const assinatura = () => (comArroba ? `@${eu.usuario}` : eu.nome);
  const f = folha(`<div class="comp-topo"><button class="icone-btn" data-c="fechar" aria-label="Fechar">${ICO_COMP.baixo}</button><h2>Compartilhar</h2>
      <button class="icone-btn arroba" data-c="assinatura" aria-label="Trocar entre @ e nome">${comArroba ? '@' : 'Aa'}</button></div>
    <div class="seg" role="group" aria-label="Fundo">${FUNDOS.map(([k, n]) => `<button data-fundo="${k}" aria-pressed="${k === fundo}">${n}</button>`).join('')}</div>
    <div class="carrossel xadrez" id="carr">${MODELOS.map((m) => `<div class="slide"><canvas data-modelo="${m}" aria-label="Modelo de card"></canvas></div>`).join('')}</div>
    <div class="pontos-carr">${MODELOS.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>
    ${d.kcal ? '<p class="nota-comp">Calorias estimadas pelo seu peso e tempo de treino.</p>' : ''}
    <div class="acoes-comp">${[['copiar', 'Copiar'], ['baixar', 'Baixar'], ['stories', 'Stories'], ['feed', 'Feed']].map(([k, n]) => `<button data-c="${k}"><span>${ICO_COMP[k]}</span>${n}</button>`).join('')}</div>`);
  f.querySelector('.folha').classList.add('folha-comp');
  const telas = [...f.querySelectorAll('canvas')];
  const redesenhar = () => telas.forEach((c) => desenharCard(c, d, c.dataset.modelo, fundo, corpo, assinatura()));
  redesenhar();
  const carr = f.querySelector('#carr');
  carr.addEventListener('scroll', () => {
    atual = Math.round(carr.scrollLeft / carr.clientWidth);
    f.querySelectorAll('.pontos-carr i').forEach((p, i) => p.classList.toggle('on', i === atual));
  }, { passive: true });
  const png = (c) => new Promise((ok) => c.toBlob(ok, 'image/png'));
  const arquivo = `${document.title.toLowerCase()}-card.png`;
  const baixar = (blob) => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = arquivo; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  f.addEventListener('click', async (e) => {
    const fb = e.target.closest('[data-fundo]');
    if (fb) {
      fundo = fb.dataset.fundo;
      f.querySelectorAll('[data-fundo]').forEach((b) => b.setAttribute('aria-pressed', b === fb));
      carr.classList.toggle('xadrez', fundo !== 'solido');
      return redesenhar();
    }
    const b = e.target.closest('[data-c]'), k = b?.dataset.c;
    if (!k) return;
    if (k === 'fechar') return f.remove();
    if (k === 'assinatura') {
      if (!eu.usuario) return toast('Crie seu @ em Perfil > Editar perfil');
      comArroba = !comArroba; b.textContent = comArroba ? '@' : 'Aa';
      toast(comArroba ? `Mostrando @${eu.usuario}` : 'Mostrando seu nome');
      return redesenhar();
    }
    const c = telas[atual];
    try {
      if (k === 'copiar') {
        if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') throw new Error('Este navegador não deixa copiar imagem. Use Baixar.');
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': png(c) })]);
        toast('Card copiado. Cole no Stories ou em outra conversa.');
      } else if (k === 'baixar') {
        baixar(await png(c)); toast('Card salvo no aparelho.');
      } else if (k === 'stories') {
        const arq = new File([await png(c)], arquivo, { type: 'image/png' });
        if (navigator.canShare?.({ files: [arq] })) await navigator.share({ files: [arq] }).catch(() => {});
        else { baixar(arq); toast('Card salvo. No Stories, adicione como adesivo da galeria.'); }
      } else if (k === 'feed') {
        // Post do feed é JPEG: sem transparência, então vai sempre com fundo sólido
        const s = document.createElement('canvas');
        desenharCard(s, d, c.dataset.modelo, 'solido', corpo, assinatura());
        const j = s.getContext('2d'); j.globalCompositeOperation = 'destination-over'; j.fillStyle = '#111111'; j.fillRect(0, 0, W_CARD, H_CARD);
        f.remove();
        postar(null, null, s.toDataURL('image/jpeg', 0.9));
      }
    } catch (err) { toast(err.message); }
  });
}
