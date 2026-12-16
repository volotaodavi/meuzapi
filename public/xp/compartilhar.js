// ---------- Compartilhar: card do corpo com 3 fundos e 3 modelos (feito no celular, sem servidor) ----------
// dados = { titulo, sub, carga, niveis?, unidade?, stats: [[valor, rótulo], ...] }
const ICO_COMP = {
  copiar: '<svg class="i" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
  baixar: '<svg class="i" viewBox="0 0 24 24"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>',
  stories: '<svg class="i" viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 1-6.4 2.7" stroke-dasharray="2.6 2.6"/><path d="M12 8v8M8 12h8"/></svg>',
  feed: '<svg class="i" viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>',
};
const FUNDOS = [['transparente', 'Transparente'], ['translucido', 'Translúcido'], ['solido', 'Sólido']];
const MODELOS = ['classico', 'corpo', 'numeros'];
const W_CARD = 1080, H_CARD = 1350;

// Calorias do treino: estimativa padrão de musculação (MET 5 x peso x horas). Só aparece se houver peso e duração.
const kcalEstimada = (peso, min) => (peso > 0 && min > 0 ? Math.round(5 * peso * (min / 60)) : 0);

function statsTreino(t) {
  const kcal = kcalEstimada(eu.peso, t.duracao);
  return [[fmt(t.exercicios), t.exercicios === 1 ? 'Exercício' : 'Exercícios'], [fmt(t.volume), 'kg de volume'],
    kcal ? [fmt(kcal), 'kcal (estim.)'] : [fmt(t.series), 'Séries'], t.duracao ? [`${t.duracao}`, 'Minutos'] : [`${t.sequencia || 1}`, t.sequencia === 1 ? 'Dia seguido' : 'Dias seguidos']];
}
function statsPeriodo(m) {
  const ativos = m.grupos.filter((x) => x.series), vol = ativos.reduce((s, x) => s + x.volume, 0), series = ativos.reduce((s, x) => s + x.series, 0);
  const kcal = kcalEstimada(m.peso, m.minutos);
  return [[fmt(m.sessoes), m.sessoes === 1 ? 'Treino' : 'Treinos'], [fmt(m.exercicios || 0), 'Exercícios'], [fmt(vol), 'kg de volume'],
    kcal ? [fmt(kcal), 'kcal (estim.)'] : m.minutos ? [fmt(m.minutos), 'Minutos'] : [fmt(series), 'Séries']];
}

async function desenharCard(c, d, modelo, fundo, corpo) {
  c.width = W_CARD; c.height = H_CARD;
  const g = c.getContext('2d');
  g.clearRect(0, 0, W_CARD, H_CARD);
  if (fundo !== 'transparente') {
    g.fillStyle = fundo === 'solido' ? '#0B0F0D' : 'rgba(12,16,14,.55)';
    g.beginPath(); g.roundRect(0, 0, W_CARD, H_CARD, 64); g.fill();
  }
  // Sombra leve só no transparente, para ler em cima de qualquer foto
  const sombra = (on) => { g.shadowColor = on && fundo === 'transparente' ? 'rgba(0,0,0,.55)' : 'transparent'; g.shadowBlur = on ? 14 : 0; };
  const txt = (s, x, y, tam, cor = '#FFFFFF', peso = 600, alinhar = 'center', esp = 0) => {
    sombra(true); g.font = `${peso} ${tam}px Onest, sans-serif`; g.fillStyle = cor; g.textAlign = alinhar;
    if ('letterSpacing' in g) g.letterSpacing = `${esp}px`;
    g.fillText(s, x, y, alinhar === 'left' ? W_CARD - x - 80 : W_CARD - 140); if ('letterSpacing' in g) g.letterSpacing = '0px'; sombra(false);
  };
  // Marca no topo: anéis + nome espaçado
  const nome = document.title.toUpperCase();
  g.font = '500 44px Onest, sans-serif'; if ('letterSpacing' in g) g.letterSpacing = '12px';
  const larg = g.measureText(nome).width; if ('letterSpacing' in g) g.letterSpacing = '0px';
  const x0 = (W_CARD - larg - 76) / 2;
  // Anéis da marca desenhados direto (o ícone do app tem fundo preto, que apareceria no transparente)
  const anel = (cx, cor) => { g.lineWidth = 7; g.strokeStyle = cor; g.beginPath(); g.arc(cx, 128, 17, 0, Math.PI * 2); g.stroke(); };
  sombra(true); anel(x0 + 20, '#4ADE80'); anel(x0 + 42, '#F5B83D'); sombra(false);
  txt(nome, x0 + 76 + larg / 2, 145, 44, '#FFFFFF', 500, 'center', 12);
  const st = d.stats.slice(0, 4);
  // Figura: a imagem do corpo tem frente (x 0-400) e costas (x 440-840), altura útil 820
  const fig = (lado, dx, dy, w) => corpo && g.drawImage(corpo, lado === 'frente' ? 0 : 440, 0, 400, 820, dx, dy, w, w * 2.05);
  if (modelo === 'classico') {
    fig('frente', 10, 250, 400); fig('costas', W_CARD - 410, 250, 400);
    st.forEach(([v, r], i) => { txt(v, 540, 420 + i * 200, 84, '#FFFFFF', 500); txt(r, 540, 466 + i * 200, 30, '#C9D2CD', 500); });
    txt(eu.nome, 540, 1270, 38, '#E6ECE8', 500);
  } else if (modelo === 'corpo') {
    txt(d.titulo, 540, 250, 52, '#FFFFFF', 700);
    fig('frente', 95, 290, 430); fig('costas', 555, 290, 430);
    const linha = st.slice(0, 3).map(([v, r]) => `${v} ${r.toLowerCase()}`).join('  ·  ');
    txt(linha, 540, 1232, 34, '#E6ECE8', 500);
    txt(eu.nome, 540, 1290, 30, '#C9D2CD', 500);
  } else {
    txt(d.titulo, 110, 330, 84, '#FFFFFF', 800, 'left');
    if (d.sub) txt(d.sub, 110, 400, 38, '#C9D2CD', 500, 'left');
    st.forEach(([v, r], i) => {
      const x = 110 + (i % 2) * 460, y = 640 + Math.floor(i / 2) * 290;
      txt(v, x, y, 132, i === 0 ? '#4ADE80' : '#FFFFFF', 700, 'left'); txt(r, x, y + 58, 36, '#C9D2CD', 500, 'left');
    });
    txt(eu.nome, 110, 1250, 38, '#E6ECE8', 500, 'left');
  }
}

async function abrirCompartilhar(d) {
  await document.fonts.ready;
  const corpo = await imagemCorpo(d.carga, { legenda: false, niveis: d.niveis || NIVEIS, unidade: d.unidade || 'séries', corte: '#0B0F0D' });
  let fundo = 'transparente', atual = 0;
  const f = folha(`<div class="comp-topo"><button class="icone-btn" data-c="fechar" aria-label="Fechar">${ICO.fechar}</button><h2>Compartilhar</h2><span style="width:40px"></span></div>
    <div class="seg" role="group" aria-label="Fundo">${FUNDOS.map(([k, n]) => `<button data-fundo="${k}" aria-pressed="${k === fundo}">${n}</button>`).join('')}</div>
    <div class="carrossel" id="carr">${MODELOS.map((m) => `<div class="slide"><canvas data-modelo="${m}" aria-label="Modelo de card"></canvas></div>`).join('')}</div>
    <div class="pontos-carr">${MODELOS.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>
    <div class="acoes-comp">${[['copiar', 'Copiar'], ['baixar', 'Baixar'], ['stories', 'Stories'], ['feed', 'Feed']].map(([k, n]) => `<button data-c="${k}"><span>${ICO_COMP[k]}</span>${n}</button>`).join('')}</div>`);
  f.querySelector('.folha').classList.add('folha-comp');
  const telas = [...f.querySelectorAll('canvas')];
  const redesenhar = () => Promise.all(telas.map((c) => desenharCard(c, d, c.dataset.modelo, fundo, corpo)));
  await redesenhar();
  const carr = f.querySelector('#carr');
  carr.addEventListener('scroll', () => {
    atual = Math.round(carr.scrollLeft / carr.clientWidth);
    f.querySelectorAll('.pontos-carr i').forEach((p, i) => p.classList.toggle('on', i === atual));
  }, { passive: true });
  const png = (c) => new Promise((ok) => c.toBlob(ok, 'image/png'));
  const baixar = (blob) => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${document.title.toLowerCase()}-card.png`; a.click();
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
    const k = e.target.closest('[data-c]')?.dataset.c;
    if (!k) return;
    if (k === 'fechar') return f.remove();
    const c = telas[atual];
    try {
      if (k === 'copiar') {
        if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') throw new Error('Este navegador não deixa copiar imagem. Use Baixar.');
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': png(c) })]);
        toast('Card copiado. Cole no Stories ou em outra conversa.');
      } else if (k === 'baixar') {
        baixar(await png(c)); toast('Card salvo no aparelho.');
      } else if (k === 'stories') {
        const arq = new File([await png(c)], `${document.title.toLowerCase()}-card.png`, { type: 'image/png' });
        if (navigator.canShare?.({ files: [arq] })) await navigator.share({ files: [arq] }).catch(() => {});
        else { baixar(arq); toast('Card salvo. No Stories, adicione como adesivo da galeria.'); }
      } else if (k === 'feed') {
        // Post do feed é JPEG: sem transparência, então vai sempre com fundo sólido
        const s = document.createElement('canvas');
        await desenharCard(s, d, c.dataset.modelo, 'solido', corpo);
        const j = s.getContext('2d'); j.globalCompositeOperation = 'destination-over'; j.fillStyle = '#0B0F0D'; j.fillRect(0, 0, W_CARD, H_CARD);
        f.remove();
        postar(null, null, s.toDataURL('image/jpeg', 0.88));
      }
    } catch (err) { toast(err.message); }
  });
  carr.classList.add('xadrez');
}
