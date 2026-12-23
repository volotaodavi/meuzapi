# Trilha e efeitos originais (sem direitos de terceiros). Uso: python3 -I som.py janeiro|reacao saida.wav
import sys, wave
import numpy as np
SR=44100; modo,arq=sys.argv[1:3]; D=12.0 if modo=='janeiro' else 11.0
N=int(SR*D); m=np.zeros(N); rng=np.random.default_rng(3)
def poe(x,t,g=1.0):
    i=int(t*SR)
    if 0<=i<N: x=x[:N-i]; m[i:i+len(x)]+=x*g
def nota(midi,d,rap=5.0,h=(1,.4,.15)):
    t=np.arange(int(SR*d))/SR; f=440*2**((midi-69)/12)
    return sum(a*np.sin(2*np.pi*f*(k+1)*t) for k,a in enumerate(h))*np.exp(-t*rap)*np.minimum(1,t/.004)*np.minimum(1,(d-t)/.02)
def bumbo(): t=np.arange(int(SR*.3))/SR; return np.sin(2*np.pi*(48*t+14*(1-np.exp(-t*28))))*np.exp(-t*13)
def chiado(d,r): t=np.arange(int(SR*d))/SR; x=rng.normal(size=len(t)); return np.diff(x,prepend=0)*np.exp(-t*r)*.35
def vento(d): t=np.arange(int(SR*d))/SR; return np.convolve(rng.normal(size=len(t)),np.ones(14)/14,'same')*np.sin(np.pi*t/d)**2
def pop(f): t=np.arange(int(SR*.07))/SR; return np.sin(2*np.pi*(f*t+f*3*t*t))*np.exp(-t*50)
if modo=='janeiro':
    b=60/120; ac=[(45,[57,60,64]),(41,[57,60,65]),(48,[55,60,64]),(43,[55,59,62])]
    for i in range(int(D/b)):
        t=i*b; esc=2.3<=t<4.6; bx,c=ac[(i//4)%4]
        if not esc:
            poe(bumbo(),t,.55); poe(chiado(.05,80),t+b/2,.25)
            for n in c: poe(nota(n+12,.35,9),t+b/2,.07)
        poe(nota(bx-(5 if esc else 0),.48,3),t,.22)
    for i in range(48): poe(pop(500+i*14),max(0,-.45+i*.045),.13)
    for i in range(43): poe(pop(900-i*15),2.55+i*.035,.11)
    for t in (2.2,4.6,8.2,10.2): poe(vento(.32),t,.8)
    for t,n in ((5.2,76),(5.95,74),(6.7,69),(7.4,57)): poe(nota(n,.6,6),t,.32)
    for t,n in ((8.55,76),(8.65,81),(10.48,72),(10.56,76),(10.64,79)): poe(nota(n,.9,4),t,.2)
else:
    b=60/104
    for i in range(int(D/b)):          # pizzicato cômico; muda para maior quando ela sorri
        t=i*b; alegre=t>=7; s=[60,64,67,64] if alegre else [57,60,56,60]
        poe(nota(s[i%4]-12,.4,9),t,.4); poe(nota(s[(i+2)%4]+12,.22,15),t+b/2,.22)
        if alegre: poe(bumbo(),t,.4); poe(chiado(.05,80),t+b/2,.2); poe(nota(s[i%4]+12,.3,9),t,.15)
    for k,n in enumerate((72,76,79,84)): poe(nota(n,.8,5),7+k*.07,.22)
m*=np.minimum(1,(D-np.arange(N)/SR)/.25); m/=abs(m).max()*1.15
e=np.concatenate([np.zeros(300),m[:-300]])*.12
o=np.stack([m+e,m-e],1); o/=max(1,abs(o).max()*1.02)
with wave.open(arq,'wb') as w: w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((o*32000).astype('<i2').tobytes())
