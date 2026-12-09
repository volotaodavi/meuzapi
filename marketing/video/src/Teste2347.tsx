import React from 'react';
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import palavras from '../public/teste-palavras.json';

const FPS = 30;
const f = (s: number) => Math.round(s * FPS);
export const DURACAO_TESTE = f(38.2);

type Corte = { de: number; ate: number; src: string; ini: number; x?: string; zoom?: [number, number]; vel?: number };

// Cortes no ritmo da fala (segundos do vídeo final)
const CORTES: Corte[] = [
  { de: 0, ate: 1.6, src: 'clips/39780.mp4', ini: 2.0, x: '88%', zoom: [1.3, 1.45] },
  { de: 1.6, ate: 4.3, src: 'clips/t-c69.mp4', ini: 0.3, zoom: [1.0, 1.08] },
  { de: 4.3, ate: 5.4, src: 'clips/39780.mp4', ini: 11.8, x: '30%', zoom: [1.35, 1.45] },
  { de: 5.4, ate: 6.3, src: 'clips/t-rev.mp4', ini: 0, x: '50%', zoom: [1.2, 1.2] },
  { de: 6.3, ate: 9.5, src: 'clips/39782.mp4', ini: 1.0, x: '45%', zoom: [1.05, 1.18] },
  { de: 9.5, ate: 11.0, src: 'clips/51123.mp4', ini: 1.5, x: '45%', zoom: [1.1, 1.2] },
  { de: 11.0, ate: 16.0, src: 'clips/t-c59.mp4', ini: 0, zoom: [1.0, 1.06] },
  { de: 16.0, ate: 18.3, src: 'clips/39789.mp4', ini: 1.5, x: '80%', zoom: [1.1, 1.2] },
  { de: 18.3, ate: 20.4, src: 'clips/t-c59.mp4', ini: 6.2, zoom: [1.06, 1.12] },
  { de: 20.4, ate: 22.5, src: 'clips/50972.mp4', ini: 0.5, x: '50%', zoom: [1.1, 1.2] },
  { de: 22.5, ate: 26.9, src: 'clips/52079.mp4', ini: 1.0, x: '50%', zoom: [1.05, 1.15] },
  { de: 26.9, ate: 31.2, src: 'clips/51399.mp4', ini: 3.0, x: '55%', zoom: [1.3, 1.45] },
  { de: 31.2, ate: 33.9, src: 'clips/51395.mp4', ini: 0.5, x: '50%', zoom: [1.1, 1.2] },
  { de: 33.9, ate: 38.2, src: 'clips/t-c69.mp4', ini: 5.0, zoom: [1.0, 1.1] },
];

const Plano: React.FC<{ c: Corte }> = ({ c }) => {
  const fr = useCurrentFrame();
  const d = f(c.ate - c.de);
  const z = interpolate(fr, [0, d], c.zoom ?? [1, 1.08]);
  // "punch" de 2 frames na entrada, como corte de editor
  const punch = interpolate(fr, [0, 3], [1.04, 1], { extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <OffthreadVideo
        src={staticFile(c.src)}
        startFrom={f(c.ini)}
        muted
        style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: `${c.x ?? '50%'} 50%`, transform: `scale(${z * punch})` }}
      />
    </AbsoluteFill>
  );
};

// Legenda em blocos de 2 a 3 palavras, estilo editor
type P = { w: string; s: number; e: number };
const blocos: { txt: string; s: number; e: number }[] = (() => {
  const out: { txt: string; s: number; e: number }[] = [];
  let cur: P[] = [];
  (palavras as P[]).forEach((p, i, arr) => {
    cur.push(p);
    const fim = /[.,:?!…]$/.test(p.w) || cur.length >= 3 || i === arr.length - 1;
    if (fim) { out.push({ txt: cur.map((x) => x.w).join(' '), s: cur[0].s, e: cur[cur.length - 1].e }); cur = []; }
  });
  return out.map((b, i) => ({ ...b, e: i < out.length - 1 ? Math.min(out[i + 1].s, b.e + 0.4) : b.e + 0.6 }));
})();
const DESTAQUE = /^(23h47|4|57%|TESTE|tarde|demais|dormindo|primeiro|nunca)/i;

const Legenda: React.FC = () => {
  const fr = useCurrentFrame();
  const t = fr / FPS;
  const b = blocos.find((x) => t >= x.s && t < x.e);
  if (!b || t > 33.9 || (t > 26.9 && t < 31.2)) return null;
  const k = spring({ frame: fr - f(b.s), fps: FPS, config: { damping: 14, stiffness: 220 } });
  return (
    <div style={{ position: 'absolute', top: 1180, left: 90, right: 150, textAlign: 'center', transform: `scale(${0.85 + 0.15 * k})` }}>
      <span style={{ fontFamily: 'Onest', fontWeight: 800, fontSize: 74, lineHeight: 1.1, color: '#fff', textShadow: '0 4px 18px rgba(0,0,0,.65), 0 0 3px rgba(0,0,0,.9)' }}>
        {b.txt.split(' ').map((w, i) => (
          <span key={i} style={{ color: DESTAQUE.test(w.replace(/[",]/g, '')) ? '#C6F36B' : '#fff' }}>{w.replace(/"/g, '')} </span>
        ))}
      </span>
    </div>
  );
};

const Grande: React.FC<{ txt: string; sub?: string }> = ({ txt, sub }) => {
  const fr = useCurrentFrame();
  const k = spring({ frame: fr, fps: FPS, config: { damping: 12, stiffness: 180 } });
  return (
    <div style={{ position: 'absolute', top: 520, left: 0, right: 0, textAlign: 'center', opacity: k, transform: `scale(${0.8 + 0.2 * k})` }}>
      <div style={{ fontFamily: 'Onest', fontWeight: 800, fontSize: 230, color: '#fff', letterSpacing: -6, textShadow: '0 8px 40px rgba(0,0,0,.6)' }}>{txt}</div>
      {sub && <div style={{ fontFamily: 'Onest', fontWeight: 600, fontSize: 46, color: '#fff', opacity: 0.92, textShadow: '0 3px 14px rgba(0,0,0,.7)' }}>{sub}</div>}
    </div>
  );
};

const Final: React.FC = () => {
  const fr = useCurrentFrame();
  const k = spring({ frame: fr, fps: FPS, config: { damping: 13 } });
  return (
    <div style={{ position: 'absolute', top: 300, left: 70, right: 150, textAlign: 'center', opacity: k }}>
      <div style={{ fontFamily: 'Onest', fontWeight: 800, fontSize: 70, color: '#fff', lineHeight: 1.1, textShadow: '0 4px 20px rgba(0,0,0,.8)' }}>A sua responderia às 23h47?</div>
      <div style={{ display: 'inline-block', marginTop: 34, background: '#C6F36B', color: '#0B2E2A', fontFamily: 'Onest', fontWeight: 800, fontSize: 76, padding: '18px 46px', borderRadius: 999, transform: `scale(${0.7 + 0.3 * k})` }}>Comenta TESTE</div>
      <div style={{ marginTop: 22, fontFamily: 'Onest', fontWeight: 600, fontSize: 40, color: '#fff', textShadow: '0 3px 12px rgba(0,0,0,.8)' }}>e eu testo a sua academia, de graça</div>
    </div>
  );
};

export const Teste2347: React.FC = () => {
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <style>{`@font-face{font-family:Onest;src:url(${staticFile('onest-latin.woff2')}) format('woff2');font-weight:100 900}`}</style>
      {CORTES.map((c, i) => (
        <Sequence key={i} from={f(c.de)} durationInFrames={f(c.ate - c.de)}>
          <Plano c={c} />
        </Sequence>
      ))}
      <Sequence from={f(6.3)} durationInFrames={f(2.2)}><Grande txt="23:47" sub="quarta-feira" /></Sequence>
      <Sequence from={f(26.9)} durationInFrames={f(4.3)}><Grande txt="57%" sub="das mensagens nunca foram respondidas*" /></Sequence>
      <Sequence from={f(26.9)} durationInFrames={f(4.3)}>
        <div style={{ position: 'absolute', top: 1500, left: 90, right: 150, textAlign: 'center', fontFamily: 'Onest', fontSize: 28, color: '#fff', opacity: 0.8 }}>*Keepme, cliente oculto em 45 redes de academia</div>
      </Sequence>
      <Sequence from={f(33.9)} durationInFrames={durationInFrames - f(33.9)}><Final /></Sequence>
      <Legenda />
      <Audio src={staticFile('teste-mix.wav')} />
    </AbsoluteFill>
  );
};
