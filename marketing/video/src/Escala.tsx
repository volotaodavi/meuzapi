import React from 'react';
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import palavras from '../public/escala-palavras.json';

// Tempos da narração original (s) -> narração acelerada 1.07x
const K = 1.07;
const T = (s: number) => s / K;
const FPS = 30;
const f = (s: number) => Math.round(T(s) * FPS);
export const DURACAO_ESCALA = Math.ceil((T(50.64) + 1.6) * FPS);

const VERDE = '#0B2E2A', LIMAO = '#C6F36B', CORAL = '#FF5A5F';
const fonte = `@font-face { font-family: 'Onest'; font-weight: 400 800; src: url('${staticFile('onest-latin.woff2')}') format('woff2'); }`;

type Pal = { t: string; i: number; f: number };
const GRUPOS: Pal[][] = (() => {
  const g: Pal[][] = []; let a: Pal[] = [];
  (palavras as Pal[]).forEach((p, n, l) => { a.push(p); if (a.length === 3 || /[.,?:!]$/.test(p.t) || n === l.length - 1) { g.push(a); a = []; } });
  return g;
})();

// Cena com filmagem em tela cheia, zoom lento e camada verde
const Clipe: React.FC<{ src: string; inicio?: number; escuro?: number; pb?: boolean }> = ({ src, inicio = 0, escuro = 0.45, pb }) => {
  const fr = useCurrentFrame(), { durationInFrames } = useVideoConfig();
  const z = interpolate(fr, [0, durationInFrames], [1.08, 1.18]);
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <OffthreadVideo src={staticFile('clips/' + src)} startFrom={Math.round(inicio * FPS)} muted
        style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${z})`, filter: pb ? 'grayscale(1)' : 'saturate(1.05)' }} />
      <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(11,46,42,.85) 0%, rgba(11,46,42,${escuro}) 30%, rgba(11,46,42,${escuro}) 62%, rgba(6,26,23,.92) 100%)` }} />
    </AbsoluteFill>
  );
};

const useEntra = (aos: number, d = 9) => {
  const fr = useCurrentFrame(), { fps } = useVideoConfig();
  return spring({ frame: fr - aos, fps, config: { damping: 14, mass: 0.6 }, durationInFrames: d * 2 });
};

const Pop: React.FC<{ aos: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ aos, children, style }) => {
  const k = useEntra(aos);
  return <div style={{ opacity: k, transform: `translateY(${(1 - k) * 30}px) scale(${0.9 + 0.1 * k})`, ...style }}>{children}</div>;
};

const Titulo: React.FC<{ children: React.ReactNode; top?: number }> = ({ children, top = 200 }) => (
  <div style={{ position: 'absolute', left: 60, right: 60, top, textAlign: 'center', fontWeight: 800, fontSize: 84, lineHeight: 1.04, letterSpacing: '-0.03em', color: '#fff', textShadow: '0 6px 40px rgba(0,0,0,.5)' }}>{children}</div>
);

const Pilula: React.FC<{ cor?: string; texto?: string; children: React.ReactNode }> = ({ cor = LIMAO, texto = VERDE, children }) => (
  <span style={{ display: 'inline-block', background: cor, color: texto, fontWeight: 800, fontSize: 46, padding: '14px 30px', borderRadius: 999 }}>{children}</span>
);

const Balao: React.FC<{ eu?: boolean; hora: string; children: React.ReactNode }> = ({ eu, hora, children }) => (
  <div style={{ alignSelf: eu ? 'flex-end' : 'flex-start', maxWidth: '86%', background: eu ? '#1D5C4F' : '#24312E', color: '#fff', borderRadius: 28, [eu ? 'borderTopRightRadius' : 'borderTopLeftRadius']: 6, padding: '20px 26px 12px', fontSize: 38, lineHeight: 1.3, boxShadow: '0 12px 40px rgba(0,0,0,.35)' } as React.CSSProperties}>
    {children}<div style={{ textAlign: 'right', fontSize: 24, opacity: 0.65, marginTop: 4 }}>{hora}</div>
  </div>
);

// --- cenas (frames relativos ao início de cada Sequence) ---
const Gancho: React.FC = () => {
  const fr = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Clipe src="28893.mp4" escuro={0.35} />
      <div style={{ position: 'absolute', top: 120, left: 0, right: 0, textAlign: 'center', color: LIMAO, fontWeight: 800, fontSize: 34, letterSpacing: '.16em' }}>DONO DE ACADEMIA</div>
      <Titulo top={180}>Dia 16 muda a<br /><span style={{ color: LIMAO }}>sua recepção.</span></Titulo>
      <div style={{ position: 'absolute', left: '50%', top: 640, width: 520, marginLeft: -260, borderRadius: 48, overflow: 'hidden', background: '#fff', textAlign: 'center', boxShadow: '0 40px 100px rgba(0,0,0,.55)', transform: `rotate(${-4 + 2 * Math.sin(fr / 15)}deg) scale(${1 + 0.025 * Math.sin(fr / 6)})` }}>
        <div style={{ background: CORAL, color: '#fff', fontWeight: 800, fontSize: 50, padding: '22px 0', letterSpacing: '.08em' }}>DEZEMBRO</div>
        <div style={{ color: '#13201C', fontWeight: 800, fontSize: 270, lineHeight: 1.05, letterSpacing: '-.05em' }}>16</div>
        <div style={{ color: '#5B6B67', fontWeight: 700, fontSize: 38, paddingBottom: 34 }}>a escala muda</div>
      </div>
    </AbsoluteFill>
  );
};

const Lei: React.FC<{ base: number }> = ({ base }) => {
  const fr = useCurrentFrame();
  const kh = interpolate(fr, [f(8.9) - base, f(8.9) - base + 18], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const risco = interpolate(fr, [f(11.8) - base, f(11.8) - base + 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill>
      <Clipe src="52112.mp4" inicio={0.5} escuro={0.55} />
      <div style={{ position: 'absolute', top: 360, left: 0, right: 0, textAlign: 'center' }}>
        <div style={{ fontWeight: 800, fontSize: 300, letterSpacing: '-.05em', lineHeight: 1, color: kh > 0.5 ? LIMAO : '#fff' }}>{Math.round(44 - 2 * kh)}<span style={{ fontSize: 110, color: '#CFE0DB' }}>h</span></div>
        <div style={{ fontWeight: 700, fontSize: 44, color: '#E6F0ED', marginTop: 6 }}>jornada CLT por semana</div>
        <Pop aos={f(10.6) - base} style={{ marginTop: 70 }}>
          <span style={{ position: 'relative', display: 'inline-block', fontWeight: 800, fontSize: 200, letterSpacing: '-.04em', color: '#fff' }}>6x1
            <i style={{ position: 'absolute', left: '-10%', top: '50%', height: 24, width: '120%', background: CORAL, borderRadius: 12, transformOrigin: 'left', transform: `rotate(-12deg) scaleX(${risco})` }} />
          </span>
        </Pop>
      </div>
    </AbsoluteFill>
  );
};

const Folga: React.FC<{ base: number }> = ({ base }) => (
  <AbsoluteFill>
    <Clipe src="28899.mp4" inicio={1} escuro={0.35} />
    <Titulo top={180}>Na prática?</Titulo>
    <div style={{ position: 'absolute', top: 1080, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 14 }}>
      {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, n) => (
        <Pop key={n} aos={f(13.3) - base + n * 3}>
          <div style={{ width: 118, height: 170, borderRadius: 26, display: 'grid', placeItems: 'center', textAlign: 'center', fontWeight: 800, fontSize: 52, background: n > 4 ? LIMAO : 'rgba(18,64,58,.85)', color: n > 4 ? VERDE : '#fff', border: `3px solid ${n > 4 ? LIMAO : '#2E5A52'}` }}>
            <div>{d}{n > 4 && <div style={{ fontSize: 24 }}>folga</div>}</div>
          </div>
        </Pop>
      ))}
    </div>
  </AbsoluteFill>
);

const Aluno: React.FC<{ base: number }> = ({ base }) => {
  const fr = useCurrentFrame();
  const t2 = fr >= f(23.1) - base;
  return (
    <AbsoluteFill>
      <Clipe src="39782.mp4" inicio={1} escuro={0.3} />
      <Titulo top={180}>{t2 ? <>Quem responde primeiro,<br /><span style={{ color: LIMAO }}>matricula.</span></> : <>Só que o aluno<br /><span style={{ color: CORAL }}>não folga.</span></>}</Titulo>
      <div style={{ position: 'absolute', left: 70, right: 70, top: 1000, display: 'flex', flexDirection: 'column' }}>
        <Pop aos={f(19.5) - base}><Balao hora="dom 22:00">Oi! Quanto custa o plano? Queria começar amanhã 💪</Balao></Pop>
      </div>
    </AbsoluteFill>
  );
};

const Opcoes: React.FC<{ base: number }> = ({ base }) => {
  const k2 = useEntra(f(31.5) - base);
  return (
    <AbsoluteFill>
      <Clipe src="51395.mp4" inicio={2} escuro={0.55} />
      <Titulo top={180}>E o domingo?</Titulo>
      <div style={{ position: 'absolute', left: 70, right: 70, top: 560, display: 'flex', flexDirection: 'column', gap: 40 }}>
        <Pop aos={f(25.7) - base} style={{ background: 'rgba(18,64,58,.9)', border: '3px solid #2E5A52', borderRadius: 40, padding: '40px 44px' }}>
          <div style={{ fontWeight: 800, fontSize: 52, lineHeight: 1.15, color: '#fff' }}>💸 Pagar hora extra pra cobrir o domingo</div>
          <Pop aos={f(28.15) - base} style={{ marginTop: 22 }}><Pilula cor={CORAL} texto="#fff">caro</Pilula></Pop>
        </Pop>
        <Pop aos={f(29.0) - base} style={{ background: 'rgba(18,64,58,.9)', border: `3px solid ${CORAL}`, borderRadius: 40, padding: '40px 44px', transform: `scale(${1 + 0.05 * k2})` }}>
          <div style={{ fontWeight: 800, fontSize: 52, lineHeight: 1.15, color: '#fff' }}>🔕 Deixar sem resposta até segunda</div>
          <Pop aos={f(31.5) - base} style={{ marginTop: 22 }}><Pilula cor={CORAL} texto="#fff">mais caro ainda</Pilula></Pop>
        </Pop>
      </div>
    </AbsoluteFill>
  );
};

const Saida: React.FC<{ base: number }> = ({ base }) => {
  const fr = useCurrentFrame();
  const dig = fr >= f(35.2) - base && fr < f(36.6) - base;
  const itens: [string, number][] = [['⚡ responde na hora', 36.2], ['💬 tira dúvidas', 37.8], ['🕒 mostra horários', 38.9], ['📅 marca a aula', 40.2], ['🙋 chama a equipe', 41.8]];
  return (
    <AbsoluteFill>
      <Clipe src="52079.mp4" escuro={0.5} />
      <Pop aos={f(33.4) - base} style={{ position: 'absolute', top: 150, left: 0, right: 0, display: 'flex', gap: 18, justifyContent: 'center', alignItems: 'center', fontWeight: 800, fontSize: 56, color: '#fff' }}>
        <Img src={staticFile('simbolo-claro.svg')} style={{ height: 76 }} /> assistente meuzapi
      </Pop>
      <div style={{ position: 'absolute', left: 60, right: 60, top: 330, display: 'flex', flexDirection: 'column', gap: 22 }}>
        <Pop aos={f(34.2) - base}><Balao hora="dom 22:00">Oi! Quanto custa o plano? Queria começar amanhã 💪</Balao></Pop>
        {dig && <div style={{ alignSelf: 'flex-end', background: '#1D5C4F', borderRadius: 24, padding: '22px 30px', display: 'flex', gap: 10 }}>
          {[0, 1, 2].map((n) => <i key={n} style={{ width: 16, height: 16, borderRadius: 8, background: '#CFE0DB', display: 'block', transform: `translateY(${-6 * Math.max(0, Math.sin(fr / 4 - n))}px)` }} />)}
        </div>}
        <Pop aos={f(36.6) - base} style={{ display: 'flex', flexDirection: 'column' }}><Balao eu hora="dom 22:00">O mensal sai R$ 99,90 e a 1ª aula é por conta da casa 😊 Amanhã tem 7h, 12h ou 19h. Qual fica melhor?</Balao></Pop>
        <Pop aos={f(39.3) - base}><Balao hora="dom 22:01">19h!</Balao></Pop>
        <Pop aos={f(40.4) - base} style={{ alignSelf: 'center' }}><Pilula>📅 Aula experimental: seg, 19h</Pilula></Pop>
      </div>
      <div style={{ position: 'absolute', left: 50, right: 50, top: 1530, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 14 }}>
        {itens.map(([s, a]) => <Pop key={s} aos={f(a) - base}><span style={{ display: 'inline-block', background: LIMAO, color: VERDE, fontWeight: 800, fontSize: 36, padding: '12px 24px', borderRadius: 999 }}>{s}</span></Pop>)}
      </div>
    </AbsoluteFill>
  );
};

const Fim: React.FC<{ base: number }> = ({ base }) => {
  const fr = useCurrentFrame();
  const k = useEntra(f(44.6) - base);
  const pulso = fr > f(45.3) - base ? 0.04 * Math.sin((fr - (f(45.3) - base)) / 5) : 0;
  return (
    <AbsoluteFill>
      <Clipe src="50972.mp4" inicio={3} escuro={0.75} pb />
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center', padding: '0 70px 200px' }}>
        <div style={{ fontWeight: 800, fontSize: 104, lineHeight: 1.02, letterSpacing: '-.04em', color: '#fff' }}>A recepção folga.<br /><span style={{ color: LIMAO }}>O WhatsApp, não.</span></div>
        <div style={{ marginTop: 70, transform: `scale(${0.85 + 0.15 * k + pulso})` }}>
          <span style={{ display: 'inline-block', background: LIMAO, color: VERDE, fontWeight: 800, fontSize: 70, padding: '30px 60px', borderRadius: 36 }}>Comenta ESCALA 👇</span>
        </div>
        <Pop aos={f(48.3) - base} style={{ marginTop: 50 }}>
          <span style={{ display: 'inline-flex', gap: 20, alignItems: 'center', background: 'rgba(18,64,58,.9)', border: '3px solid #2E5A52', borderRadius: 999, padding: '20px 40px', fontWeight: 800, fontSize: 40, color: '#fff' }}>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke={LIMAO} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2 11 13" /><path d="M22 2 15 22l-4-9-9-4 20-7z" /></svg>
            manda pra quem cuida da escala
          </span>
        </Pop>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Legenda: React.FC = () => {
  const fr = useCurrentFrame(); const t = fr / FPS;
  if (t >= T(32.9)) return null;
  const g = GRUPOS.find((gr, n) => t >= gr[0].i - 0.05 && t < (GRUPOS[n + 1] ? GRUPOS[n + 1][0].i - 0.05 : gr[gr.length - 1].f + 0.4));
  if (!g) return null;
  return (
    <div style={{ position: 'absolute', left: 60, right: 60, top: 1500, textAlign: 'center', fontWeight: 800, fontSize: 66, lineHeight: 1.12, letterSpacing: '-.02em', color: '#fff', textShadow: '0 4px 24px rgba(0,0,0,.85)' }}>
      {g.map((p, n) => <span key={n} style={{ color: t >= p.i && t < p.f + 0.08 ? LIMAO : '#fff' }}>{p.t} </span>)}
    </div>
  );
};

const CENAS: [number, number, React.FC<{ base: number }>][] = [
  [0, 4.45, () => <Gancho />], [4.45, 13.05, Lei], [13.05, 16.5, Folga], [16.5, 25.5, Aluno], [25.5, 32.9, Opcoes], [32.9, 44.45, Saida], [44.45, 60, Fim],
];

export const Escala: React.FC = () => {
  const fr = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: VERDE, fontFamily: 'Onest, sans-serif' }}>
      <style>{fonte}</style>
      {CENAS.map(([a, b, C], n) => {
        const ini = f(a), fim = Math.min(DURACAO_ESCALA, f(b));
        return <Sequence key={n} from={ini} durationInFrames={fim - ini}><C base={ini} /></Sequence>;
      })}
      <Legenda />
      <Img src={staticFile('simbolo-claro.svg')} style={{ position: 'absolute', right: 44, bottom: 44, height: 56, opacity: 0.85 }} />
      <div style={{ position: 'absolute', left: 0, top: 0, height: 10, width: `${(fr / DURACAO_ESCALA) * 100}%`, background: LIMAO }} />
      <Audio src={staticFile('escala-mix.wav')} />
    </AbsoluteFill>
  );
};
