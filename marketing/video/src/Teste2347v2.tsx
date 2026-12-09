import React from 'react';
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import palavras from '../public/t2-palavras.json';

const FPS = 30;
const f = (s: number) => Math.round(s * FPS);
export const DURACAO_T2 = f(31);
const FONTE = '-apple-system, "SF Pro Text", "Helvetica Neue", Onest, Arial, sans-serif';

// ---------- iOS: barra de status e teclado ----------
const Status: React.FC<{ hora: string }> = ({ hora }) => (
  <div style={{ height: 110, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', padding: '0 70px 14px 80px', color: '#fff', fontFamily: FONTE, fontWeight: 600, fontSize: 40 }}>
    <span>{hora}</span>
    <span style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
      {[14, 20, 26, 32].map((h) => <i key={h} style={{ width: 9, height: h, background: '#fff', borderRadius: 2 }} />)}
      <i style={{ width: 62, height: 30, border: '3px solid #ffffff99', borderRadius: 9, marginLeft: 14, padding: 3 }}><b style={{ display: 'block', width: '72%', height: '100%', background: '#fff', borderRadius: 4 }} /></i>
    </span>
  </div>
);

const LINHAS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const Teclado: React.FC<{ tecla?: string }> = ({ tecla }) => (
  <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 690, background: '#2A2A2C', paddingTop: 22, fontFamily: FONTE }}>
    {LINHAS.map((l, i) => (
      <div key={l} style={{ display: 'flex', justifyContent: 'center', gap: 12, marginBottom: 22, padding: i === 1 ? '0 52px' : 0 }}>
        {i === 2 && <K w={124} cor="#5A5A5E">⇧</K>}
        {[...l].map((c) => <K key={c} w={92} ativa={tecla === c}>{c}</K>)}
        {i === 2 && <K w={124} cor="#5A5A5E">⌫</K>}
      </div>
    ))}
    <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
      <K w={124} cor="#5A5A5E">123</K><K w={110} cor="#5A5A5E">☺</K><K w={530} ativa={tecla === ' '}>espaço</K><K w={200} cor="#5A5A5E">enviar</K>
    </div>
  </div>
);
const K: React.FC<{ w: number; cor?: string; ativa?: boolean; children: React.ReactNode }> = ({ w, cor, ativa, children }) => (
  <div style={{ width: w, height: 118, borderRadius: 14, background: ativa ? '#8E8E93' : cor ?? '#6C6C70', color: '#fff', fontSize: typeof children === 'string' && children.length > 1 ? 36 : 54, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 3px 0 #0008' }}>
    {children}
  </div>
);

// texto sendo digitado: devolve o trecho e a tecla da vez
const digita = (txt: string, t: number, ini: number, fim: number) => {
  const n = Math.max(0, Math.min(txt.length, Math.floor(((t - ini) / (fim - ini)) * txt.length)));
  const c = n > 0 && n < txt.length ? txt[n - 1].toLowerCase() : undefined;
  return { texto: txt.slice(0, n), tecla: c };
};

// ---------- WhatsApp (tema escuro) ----------
type Msg = { eu: boolean; txt: string; h: string; desde: number; lido?: number };
const Bolha: React.FC<{ m: Msg; t: number }> = ({ m, t }) => {
  const k = spring({ frame: Math.round((t - m.desde) * FPS), fps: FPS, config: { damping: 20, stiffness: 300 } });
  const visto = m.lido !== undefined && t >= m.lido;
  return (
    <div style={{ display: 'flex', alignSelf: 'stretch', justifyContent: m.eu ? 'flex-end' : 'flex-start', margin: '10px 28px', opacity: k, transform: `translateY(${(1 - k) * 30}px)` }}>
      <div style={{ maxWidth: 820, background: m.eu ? '#005C4B' : '#202C33', color: '#E9EDEF', fontSize: 46, lineHeight: 1.3, padding: '16px 24px 10px', borderRadius: 22, [m.eu ? 'borderTopRightRadius' : 'borderTopLeftRadius']: 6 }}>
        {m.txt}
        <div style={{ textAlign: 'right', fontSize: 28, color: '#8696A0', marginTop: 4 }}>
          {m.h}{m.eu && <span style={{ color: visto ? '#53BDEB' : '#8696A0', marginLeft: 8 }}>✓✓</span>}
        </div>
      </div>
    </div>
  );
};

const Chat: React.FC<{ nome: string; sub: (t: number) => string; hora: (t: number) => string; msgs: Msg[]; digitar?: { txt: string; ini: number; fim: number; envia: number }; teclado: (t: number) => boolean; t0: number }> = ({ nome, sub, hora, msgs, digitar, teclado, t0 }) => {
  const fr = useCurrentFrame();
  const t = t0 + fr / FPS;
  const kb = teclado(t);
  const d = digitar && t >= digitar.ini && t < digitar.envia ? digita(digitar.txt, t, digitar.ini, digitar.fim) : { texto: '', tecla: undefined };
  const s = sub(t);
  return (
    <AbsoluteFill style={{ background: '#0B141A', fontFamily: FONTE }}>
      <div style={{ background: '#1F2C34' }}>
        <Status hora={hora(t)} />
        <div style={{ height: 150, display: 'flex', alignItems: 'center', gap: 22, padding: '0 30px', color: '#E9EDEF' }}>
          <span style={{ fontSize: 64, color: '#E9EDEF', marginTop: -8 }}>‹</span>
          <div style={{ width: 92, height: 92, borderRadius: '50%', background: '#2A3942', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 46 }}>🏋️</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 46, fontWeight: 600 }}>{nome}</div>
            <div style={{ fontSize: 32, color: s === 'digitando...' || s === 'online' ? '#00A884' : '#8696A0' }}>{s}</div>
          </div>
          <span style={{ fontSize: 44, color: '#AEBAC1', letterSpacing: 26 }}>▭ ✆</span>
        </div>
      </div>
      <div style={{ position: 'absolute', top: 260, left: 0, right: 0, bottom: kb ? 690 + 130 : 130, overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', paddingBottom: 14, backgroundImage: 'radial-gradient(#ffffff07 2px, transparent 2px)', backgroundSize: '42px 42px' }}>
        <div style={{ textAlign: 'center', margin: '0 0 18px' }}><span style={{ background: '#182229', color: '#8696A0', fontSize: 28, padding: '8px 22px', borderRadius: 12 }}>{hora(t).startsWith('08') ? 'HOJE' : 'HOJE'}</span></div>
        {msgs.filter((m) => t >= m.desde).map((m, i) => <Bolha key={i} m={m} t={t} />)}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: kb ? 690 : 0, height: 130, background: '#0B141A', display: 'flex', alignItems: 'center', gap: 16, padding: '0 22px' }}>
        <span style={{ fontSize: 56, color: '#8696A0' }}>+</span>
        <div style={{ flex: 1, minHeight: 86, borderRadius: 43, background: '#202C33', color: d.texto ? '#E9EDEF' : '#8696A0', fontSize: 42, display: 'flex', alignItems: 'center', padding: '0 32px', whiteSpace: 'nowrap', overflow: 'hidden' }}>
          {d.texto || 'Mensagem'}{kb && <span style={{ width: 3, height: 50, background: '#00A884', marginLeft: 3, opacity: fr % 30 < 15 ? 1 : 0 }} />}
        </div>
        <div style={{ width: 86, height: 86, borderRadius: '50%', background: '#00A884', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0B141A', fontSize: 40 }}>{d.texto ? '➤' : '🎙'}</div>
      </div>
      {kb && <Teclado tecla={d.tecla} />}
    </AbsoluteFill>
  );
};

// ---------- Instagram: comentários ----------
const Insta: React.FC<{ t0: number }> = ({ t0 }) => {
  const fr = useCurrentFrame();
  const t = t0 + fr / FPS;
  const publicado = t >= 28.95;
  const d = !publicado ? digita('TESTE', t, 27.0, 27.9) : { texto: '', tecla: undefined };
  return (
    <AbsoluteFill style={{ background: '#000', fontFamily: FONTE }}>
      <OffthreadVideo src={staticFile('clips/t2-5611.mp4')} startFrom={f(2)} muted style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(.55)' }} />
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0 }}><Status hora="21:14" /></div>
      <div style={{ position: 'absolute', top: 640, left: 0, right: 0, bottom: 0, background: '#262626', borderRadius: '40px 40px 0 0' }}>
        <div style={{ width: 110, height: 10, borderRadius: 5, background: '#5c5c5c', margin: '22px auto 22px' }} />
        <div style={{ textAlign: 'center', color: '#fff', fontSize: 40, fontWeight: 700, paddingBottom: 26, borderBottom: '1px solid #3a3a3a' }}>Comentários</div>
        {publicado ? (
          <div style={{ display: 'flex', gap: 24, padding: '34px 40px', color: '#fff', opacity: interpolate(t, [28.95, 29.2], [0, 1], { extrapolateRight: 'clamp' }) }}>
            <div style={{ width: 84, height: 84, borderRadius: '50%', background: '#5a5a5a' }} />
            <div><div style={{ fontSize: 34, color: '#aaa' }}><b style={{ color: '#fff' }}>você</b>&nbsp; agora</div><div style={{ fontSize: 44, marginTop: 4 }}>TESTE</div></div>
          </div>
        ) : (
          <div style={{ textAlign: 'center', color: '#a8a8a8', fontSize: 40, marginTop: 120 }}>Ainda não há comentários.<br /><span style={{ fontSize: 34 }}>Inicie a conversa.</span></div>
        )}
        <div style={{ position: 'absolute', left: 26, right: 26, bottom: (t >= 26.6 && !publicado ? 690 : 0) + 34, height: 110, border: '2px solid #4a4a4a', borderRadius: 55, display: 'flex', alignItems: 'center', padding: '0 40px', color: d.texto ? '#fff' : '#8e8e8e', fontSize: 42 }}>
          {d.texto || 'Adicione um comentário...'}
          {d.texto && <span style={{ marginLeft: 'auto', color: '#0095F6', fontWeight: 700, opacity: t > 28.7 ? 0.5 : 1 }}>Publicar</span>}
        </div>
      </div>
      {t >= 26.6 && !publicado && <Teclado tecla={d.tecla} />}
    </AbsoluteFill>
  );
};

// ---------- Filmagem ----------
const Filme: React.FC<{ src: string; ini: number; dur: number }> = ({ src, ini, dur }) => {
  const fr = useCurrentFrame();
  const z = interpolate(fr, [0, f(dur)], [1.0, 1.04]); // push-in leve, máximo 4%
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <OffthreadVideo src={staticFile(src)} startFrom={f(ini)} muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${z})` }} />
    </AbsoluteFill>
  );
};

// ---------- Legenda estilo Instagram ----------
type P = { w: string; s: number; e: number };
const frases = (() => {
  const out: { txt: string; s: number; e: number }[] = [];
  let cur: P[] = [];
  (palavras as P[]).forEach((p, i, arr) => {
    cur.push(p);
    if (/[.,:?!]$/.test(p.w) || cur.length >= 4 || i === arr.length - 1) { out.push({ txt: cur.map((x) => x.w).join(' '), s: cur[0].s, e: cur[cur.length - 1].e }); cur = []; }
  });
  return out.map((b, i) => ({ ...b, e: i < out.length - 1 ? out[i + 1].s : b.e + 1.6 }));
})();
const TELAS: [number, number][] = [[4.8, 7.7], [9.4, 17.0], [25.0, 31]];
const Legenda: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const b = frases.find((x) => t >= x.s && t < x.e);
  if (!b) return null;
  const tela = TELAS.some(([a, z]) => t >= a && t < z);
  const top = tela ? (t >= 25 ? 470 : 300) : 1240;
  return (
    <div style={{ position: 'absolute', top, left: 80, right: 80, textAlign: 'center' }}>
      <span style={{ fontFamily: FONTE, fontWeight: 700, fontSize: 56, lineHeight: 1.25, color: '#fff', background: tela ? 'rgba(0,0,0,.62)' : 'transparent', padding: tela ? '8px 18px' : 0, borderRadius: 12, textShadow: tela ? 'none' : '0 2px 10px rgba(0,0,0,.85), 0 0 2px #000', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone' }}>{b.txt}</span>
    </div>
  );
};

const MSG = 'Oi! Quanto custa o plano? Queria começar amanhã 💪';
export const Teste2347v2: React.FC = () => (
  <AbsoluteFill style={{ background: '#000' }}>
    <Sequence from={0} durationInFrames={f(4.8)}><Filme src="clips/t2-5611.mp4" ini={0} dur={4.8} /></Sequence>
    <Sequence from={f(4.8)} durationInFrames={f(1.5)}>
      <Chat t0={4.8} nome="Academia Zona Sul" sub={() => 'visto por último ontem às 18:02'} hora={() => '23:47'} teclado={(t) => t < 6.0}
        digitar={{ txt: MSG, ini: 4.8, fim: 5.75, envia: 5.85 }} msgs={[{ eu: true, txt: MSG, h: '23:47', desde: 5.85 }]} />
    </Sequence>
    <Sequence from={f(6.3)} durationInFrames={f(1.4)}>
      <Chat t0={6.3} nome="Academia Zona Norte" sub={(t) => (t > 6.9 ? 'online' : 'visto por último hoje às 23:40')} hora={() => '23:47'} teclado={(t) => t < 6.8}
        digitar={{ txt: MSG, ini: 6.3, fim: 6.35, envia: 6.65 }} msgs={[{ eu: true, txt: MSG, h: '23:47', desde: 6.65, lido: 7.0 }]} />
    </Sequence>
    <Sequence from={f(7.7)} durationInFrames={f(1.7)}><Filme src="clips/t2-631.mp4" ini={0.5} dur={1.7} /></Sequence>
    <Sequence from={f(9.4)} durationInFrames={f(3.3)}>
      <Chat t0={9.4} nome="Academia Zona Norte" sub={(t) => (t < 9.55 ? 'digitando...' : t > 11.4 && t < 12.2 ? 'digitando...' : 'online')} hora={() => '23:47'} teclado={(t) => t >= 10.4 && t < 11.5}
        digitar={{ txt: '7h! 🙌', ini: 10.55, fim: 11.0, envia: 11.15 }}
        msgs={[
          { eu: true, txt: MSG, h: '23:47', desde: 0, lido: 0 },
          { eu: false, txt: 'Oi! O mensal sai R$ 99,90 e a primeira aula é por nossa conta 😊 Amanhã tem 7h ou 19h. Qual fica melhor?', h: '23:47', desde: 9.55 },
          { eu: true, txt: '7h! 🙌', h: '23:48', desde: 11.15, lido: 11.4 },
          { eu: false, txt: 'Fechado! Te espero amanhã às 7h 💪', h: '23:48', desde: 12.2 },
        ]} />
    </Sequence>
    <Sequence from={f(12.7)} durationInFrames={f(4.3)}>
      <Chat t0={12.7} nome="Academia Zona Sul" sub={(t) => (t < 14.0 ? 'visto por último ontem às 18:02' : 'online')} hora={(t) => (t < 14.0 ? '23:52' : '08:30')} teclado={() => false}
        msgs={[
          { eu: true, txt: MSG, h: '23:47', desde: 0 },
          { eu: false, txt: 'Oi, bom dia! Desculpa a demora 😅 Ainda tem interesse?', h: '08:30', desde: 14.35 },
        ]} />
    </Sequence>
    <Sequence from={f(13.97)} durationInFrames={4}><AbsoluteFill style={{ background: '#fff', opacity: 0.85 }} /></Sequence>
    <Sequence from={f(17.0)} durationInFrames={f(4.0)}><Filme src="clips/t2-5611.mp4" ini={6.0} dur={4.0} /></Sequence>
    <Sequence from={f(21.0)} durationInFrames={f(4.0)}><Filme src="clips/t2-631.mp4" ini={6.0} dur={4.0} /></Sequence>
    <Sequence from={f(25.0)} durationInFrames={f(6.0)}><Insta t0={25.0} /></Sequence>
    <Legenda />
    <Audio src={staticFile('t2-mix.wav')} />
  </AbsoluteFill>
);
