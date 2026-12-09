import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';

const VERDE = '#0B2E2A', LIMAO = '#C6F36B', CORAL = '#FF5A5F', CLARO = '#F3F6EF', TINTA = '#10231F';
const fonte = `@font-face { font-family: 'Onest'; font-weight: 400 800; src: url('${staticFile('onest-latin.woff2')}') format('woff2'); }`;
const TOTAL = 8;

const MSGS: { aluno: string; resp: string; pq: string }[] = [
  { aluno: 'Vou começar em janeiro!', resp: 'Que bom! 💪 Janeiro enche rápido. Quer garantir sua aula experimental? Tenho [dia] às [hora] ou [hora]. Qual fica melhor?', pq: 'Transforma a promessa em data marcada.' },
  { aluno: 'Quanto custa o plano anual?', resp: 'O anual sai [R$ X] por mês. Antes de decidir, que tal uma aula grátis pra conhecer? [dia] às [hora] ou [hora]?', pq: 'Responde o preço e já puxa pra visita.' },
  { aluno: 'Tem promoção de janeiro?', resp: 'Tem sim! Até [data], [condição]. Quer que eu já reserve sua vaga?', pq: 'Prazo claro + uma pergunta de sim ou não.' },
  { aluno: 'Posso fazer aula experimental?', resp: 'Pode e deve 😊 É por nossa conta. [dia] às [hora] ou [hora]? Só traz roupa confortável e uma garrafinha.', pq: 'Duas opções de horário facilitam o "sim".' },
  { aluno: '(sumiu depois do preço)', resp: 'Oi, [nome]! Ficou alguma dúvida sobre o plano? Se quiser, seguro sua aula experimental de [dia] pra você.', pq: 'Mande 24h depois. Leve, sem cobrar.' },
];

const Moldura: React.FC<{ n: number; claro?: boolean; children: React.ReactNode }> = ({ n, claro, children }) => (
  <AbsoluteFill style={{ fontFamily: 'Onest, sans-serif', color: claro ? TINTA : '#fff', background: claro ? CLARO : VERDE }}>
    <style>{fonte}</style>
    {children}
    <div style={{ position: 'absolute', top: 56, left: 64 }}>
      <span style={{ background: claro ? VERDE : LIMAO, color: claro ? LIMAO : VERDE, fontWeight: 800, fontSize: 26, letterSpacing: '.12em', padding: '10px 18px', borderRadius: 10 }}>KIT JANEIRO</span>
    </div>
    <div style={{ position: 'absolute', top: 60, right: 64, fontWeight: 700, fontSize: 28, opacity: 0.6 }}>{n}/{TOTAL}</div>
    <div style={{ position: 'absolute', bottom: 52, left: 64, display: 'flex', gap: 12, alignItems: 'center', fontWeight: 800, fontSize: 30, opacity: 0.9 }}>
      <Img src={staticFile('simbolo-claro.svg')} style={{ height: 40, filter: claro ? 'brightness(0.2)' : 'none' }} /> meuzapi
    </div>
    {n < TOTAL && <div style={{ position: 'absolute', bottom: 46, right: 64, fontWeight: 800, fontSize: 26, letterSpacing: '.08em', padding: '12px 22px', borderRadius: 999, border: `3px solid ${claro ? TINTA : '#fff'}` }}>ARRASTA →</div>}
  </AbsoluteFill>
);

const Bolha: React.FC<{ eu?: boolean; children: React.ReactNode; hora: string; grande?: boolean }> = ({ eu, children, hora, grande }) => (
  <div style={{ alignSelf: eu ? 'flex-end' : 'flex-start', maxWidth: '86%', background: eu ? '#D8F6C8' : '#fff', color: TINTA, borderRadius: 30, [eu ? 'borderTopRightRadius' : 'borderTopLeftRadius']: 6, padding: '22px 28px 12px', fontSize: grande ? 52 : 46, lineHeight: 1.3, boxShadow: '0 10px 30px rgba(16,35,31,.12)' } as React.CSSProperties}>
    {children}<div style={{ textAlign: 'right', fontSize: 22, color: '#5B6B67', marginTop: 4 }}>{hora}{eu ? ' ✓✓' : ''}</div>
  </div>
);

const destaca = (s: string) => s.split(/(\[[^\]]+\])/).map((p, i) => (p.startsWith('[') ? <span key={i} style={{ background: LIMAO, borderRadius: 8, padding: '0 6px', fontWeight: 700 }}>{p}</span> : p));

const Capa: React.FC = () => (
  <Moldura n={1}>
    <Img src={staticFile('kit-capa-fundo.jpg')} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(11,46,42,.55) 0%, rgba(11,46,42,.7) 40%, rgba(6,26,23,.96) 75%)' }} />
    <div style={{ position: 'absolute', left: 64, right: 64, top: 170, display: 'flex', flexDirection: 'column', gap: 16 }}>
      {[['Vou começar em janeiro!', 'agora'], ['Quanto tá o plano anual?', '2 min'], ['Tem promoção de janeiro?', '5 min']].map(([t, h], i) => (
        <div key={i} style={{ marginLeft: i * 34, width: 720, background: 'rgba(255,255,255,.95)', color: TINTA, borderRadius: 26, padding: '20px 26px', display: 'flex', gap: 18, alignItems: 'center', boxShadow: '0 16px 40px rgba(0,0,0,.35)', transform: `rotate(${[-2, 1.5, -1][i]}deg)` }}>
          <span style={{ width: 62, height: 62, borderRadius: 16, background: '#25D366', display: 'grid', placeItems: 'center', fontSize: 32 }}>💬</span>
          <div style={{ flex: 1 }}><div style={{ fontSize: 22, color: '#5B6B67', fontWeight: 700 }}>WhatsApp · {h}</div><div style={{ fontSize: 34, fontWeight: 700 }}>{t}</div></div>
        </div>
      ))}
    </div>
    <div style={{ position: 'absolute', left: 64, right: 64, bottom: 170 }}>
      <div style={{ fontWeight: 800, fontSize: 118, lineHeight: 0.98, letterSpacing: '-.045em' }}>Janeiro vai <span style={{ color: LIMAO }}>lotar</span> seu WhatsApp.</div>
      <div style={{ marginTop: 26, fontSize: 42, fontWeight: 700, color: '#E6F0ED' }}>5 respostas prontas pra copiar 👉</div>
    </div>
  </Moldura>
);

const Problema: React.FC = () => (
  <Moldura n={2}>
    <div style={{ position: 'absolute', left: 64, right: 64, top: 140, bottom: 140, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <div style={{ fontSize: 220, lineHeight: 0.6, color: LIMAO, fontWeight: 800 }}>“</div>
      <div style={{ fontWeight: 800, fontSize: 124, lineHeight: 1, letterSpacing: '-.04em' }}>Vou começar em janeiro.</div>
      <div style={{ marginTop: 70, height: 6, width: 160, background: CORAL, borderRadius: 3 }} />
      <div style={{ marginTop: 50, fontSize: 64, lineHeight: 1.2, fontWeight: 700 }}>Resposta genérica <span style={{ color: CORAL }}>=</span> aluno pro vizinho.</div>
      <div style={{ marginTop: 34, fontSize: 44, lineHeight: 1.35, color: '#CFE0DB' }}>"Oi, temos planos a partir de…" não marca aula. Quem marca a aula experimental, matricula.</div>
    </div>
  </Moldura>
);

const Mensagem: React.FC<{ i: number }> = ({ i }) => {
  const m = MSGS[i];
  return (
    <Moldura n={i + 3} claro>
      <div style={{ position: 'absolute', left: 64, right: 64, top: 150, display: 'flex', alignItems: 'flex-end', gap: 24 }}>
        <div style={{ fontWeight: 800, fontSize: 170, lineHeight: 0.85, letterSpacing: '-.05em', color: VERDE }}>{i + 1}<span style={{ fontSize: 70, color: '#8FA39D' }}>/5</span></div>
        <span style={{ marginBottom: 14, background: CORAL, color: '#fff', fontWeight: 800, fontSize: 26, letterSpacing: '.1em', padding: '10px 18px', borderRadius: 10, transform: 'rotate(-3deg)' }}>COPIA E COLA</span>
      </div>
      <div style={{ position: 'absolute', left: 50, right: 50, top: 350, bottom: 140, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 44 }}>
        <div style={{ background: '#E7EFE4', borderRadius: 40, padding: '40px 34px', display: 'flex', flexDirection: 'column', gap: 26, border: '2px solid #D5E0D1' }}>
          <Bolha hora="aluno">{m.aluno}</Bolha>
          <Bolha eu grande hora="você">{destaca(m.resp)}</Bolha>
        </div>
        <div style={{ display: 'flex', gap: 18, alignItems: 'center', padding: '0 14px' }}>
          <span style={{ fontSize: 50 }}>💡</span>
          <div style={{ fontSize: 42, fontWeight: 700, lineHeight: 1.25 }}>{m.pq}</div>
        </div>
      </div>
    </Moldura>
  );
};

const Cta: React.FC = () => (
  <Moldura n={8}>
    <div style={{ position: 'absolute', left: 64, right: 64, top: 140, bottom: 140, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start' }}>
      <div style={{ fontWeight: 800, fontSize: 76, lineHeight: 1.08, letterSpacing: '-.03em' }}>Quer as 5 em texto pra colar no WhatsApp?</div>
      <div style={{ marginTop: 56, display: 'flex', gap: 22, alignItems: 'flex-start' }}>
        <div style={{ width: 96, height: 96, borderRadius: 48, background: LIMAO, color: VERDE, display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 30, flexShrink: 0 }}>você</div>
        <div style={{ background: '#fff', color: TINTA, borderRadius: 36, borderTopLeftRadius: 8, padding: '30px 44px' }}>
          <div style={{ fontSize: 26, color: '#5B6B67', fontWeight: 700 }}>comentou</div>
          <div style={{ fontWeight: 800, fontSize: 124, letterSpacing: '-.03em', lineHeight: 1 }}>JANEIRO</div>
        </div>
      </div>
      <div style={{ marginTop: 40, fontSize: 48, fontWeight: 700, color: '#E6F0ED' }}>e eu te mando no direct 📩</div>
      <div style={{ marginTop: 64, display: 'inline-flex', gap: 18, alignItems: 'center', background: LIMAO, color: VERDE, borderRadius: 999, padding: '24px 40px', fontWeight: 800, fontSize: 44 }}>
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke={VERDE} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2 11 13" /><path d="M22 2 15 22l-4-9-9-4 20-7z" /></svg>
        manda pra sua recepção
      </div>
      <div style={{ marginTop: 56, fontSize: 36, color: '#9FBBB4', lineHeight: 1.35 }}>E se quiser que isso responda sozinho, 24h: <b style={{ color: '#fff' }}>meuzapi</b>.</div>
    </div>
  </Moldura>
);

export const KitJaneiro: React.FC<{ slide: number }> = ({ slide }) => {
  if (slide === 1) return <Capa />;
  if (slide === 2) return <Problema />;
  if (slide >= 3 && slide <= 7) return <Mensagem i={slide - 3} />;
  return <Cta />;
};
