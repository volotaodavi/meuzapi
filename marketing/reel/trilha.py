# Trilha original do reel da MeuZapi (sem direitos autorais de terceiros), sincronizada com as cenas.
# Uso: python3 -I trilha.py <saida.wav>
import sys, wave
import numpy as np

SR = 44100
DUR = 30.0
N = int(SR * DUR)
L = np.zeros(N)
R = np.zeros(N)
rng = np.random.default_rng(7)

def hz(nota):  # 'A4' -> Hz
    nomes = {'C': -9, 'C#': -8, 'D': -7, 'D#': -6, 'E': -5, 'F': -4, 'F#': -3, 'G': -2, 'G#': -1, 'A': 0, 'A#': 1, 'B': 2}
    n, o = nota[:-1], int(nota[-1])
    return 440.0 * 2 ** ((nomes[n] + (o - 4) * 12) / 12)

def env(n, a=0.005, d=0.1, s=0.0, r=0.05, dur=None):
    t = np.arange(n) / SR
    e = np.ones(n)
    e = np.where(t < a, t / max(a, 1e-6), e)
    dec = (t >= a) & (t < a + d)
    e = np.where(dec, 1 - (1 - s) * (t - a) / max(d, 1e-6), e)
    e = np.where(t >= a + d, s, e)
    if dur is not None and s > 0:
        e = np.where(t > dur, s * np.exp(-(t - dur) / max(r, 1e-6)), e)
    return e

def osc(f, n, forma='sin', det=0.0):
    t = np.arange(n) / SR
    fase = 2 * np.pi * f * (1 + det) * t
    if forma == 'sin': return np.sin(fase)
    if forma == 'tri': return 2 / np.pi * np.arcsin(np.sin(fase))
    if forma == 'saw': return 2 * ((f * (1 + det) * t) % 1) - 1
    return np.sign(np.sin(fase))

def suaviza(x, k):  # passa-baixa simples (média móvel)
    if k <= 1: return x
    return np.convolve(x, np.ones(k) / k, mode='same')

def poe(sinal, t0, g=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= N: return
    s = sinal[: N - i] * g
    L[i:i + len(s)] += s * (1 - max(pan, 0))
    R[i:i + len(s)] += s * (1 + min(pan, 0))

def eco(sinal, atraso=0.18, fb=0.35, vezes=4):
    out = np.concatenate([sinal, np.zeros(int(SR * atraso * vezes))])
    d = int(SR * atraso)
    for k in range(1, vezes + 1):
        out[k * d:k * d + len(sinal)] += sinal * (fb ** k)
    return out

# ---------- sons ----------
def sino(nota, dur=0.9, g=1.0):
    n = int(SR * dur); f = hz(nota)
    x = osc(f, n) + 0.35 * osc(f * 2, n) + 0.12 * osc(f * 3.01, n)
    return x * env(n, a=0.002, d=dur, s=0) ** 2 * g

def plim(nota, g=1.0):  # notificação curta
    n = int(SR * 0.22); f = hz(nota)
    return (osc(f, n) + 0.3 * osc(f * 2, n)) * env(n, a=0.002, d=0.22, s=0) ** 3 * g

def bolha(f0=700, f1=1100, g=1.0):  # "pop" de mensagem
    n = int(SR * 0.09); t = np.arange(n) / SR
    f = f0 + (f1 - f0) * t / t[-1]
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, a=0.001, d=0.09, s=0) ** 2 * g

def tique(g=1.0, brilho=1):  # relógio / digitando
    n = int(SR * 0.03)
    return suaviza(rng.standard_normal(n), brilho) * env(n, a=0.0005, d=0.03, s=0) ** 4 * g

def bumbo(g=1.0):
    n = int(SR * 0.35); t = np.arange(n) / SR
    f = 50 + 110 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, a=0.001, d=0.35, s=0) ** 2 * g

def palma(g=1.0):
    n = int(SR * 0.18)
    x = suaviza(rng.standard_normal(n), 3) - suaviza(rng.standard_normal(n), 25)
    return x * env(n, a=0.001, d=0.18, s=0) ** 3 * g

def chimbal(g=1.0, aberto=False):
    d = 0.16 if aberto else 0.045
    n = int(SR * d)
    x = rng.standard_normal(n); x = x - suaviza(x, 6)
    return x * env(n, a=0.0005, d=d, s=0) ** 3 * g

def baixo(nota, dur, g=1.0):
    n = int(SR * dur); f = hz(nota)
    x = suaviza(osc(f, n, 'saw'), 30) + 0.6 * osc(f, n)
    return x * env(n, a=0.005, d=0.15, s=0.6, r=0.06, dur=dur * 0.85) * g

def dedilhado(nota, g=1.0):
    n = int(SR * 0.3); f = hz(nota)
    x = osc(f, n, 'tri') + 0.2 * osc(f * 2, n)
    return x * env(n, a=0.002, d=0.3, s=0) ** 2 * g

def pad(notas, dur, g=1.0, brilho=60):
    n = int(SR * dur); x = np.zeros(n)
    for nt in notas:
        for det in (-0.004, 0.0, 0.004):
            x += suaviza(osc(hz(nt), n, 'saw', det), brilho)
    t = np.arange(n) / SR
    return x / (len(notas) * 3) * np.minimum(1, t / 0.8) * np.minimum(1, (dur - t) / 0.6).clip(0) * g

def subida(t0, t1, g=1.0):  # ruído crescendo antes da virada
    n = int(SR * (t1 - t0)); t = np.arange(n) / n
    ruido = rng.standard_normal(n)
    clara = ruido - suaviza(ruido, 40)
    x = (suaviza(ruido, 20) * (1 - t) + clara * t) * t ** 2
    f = 200 + 1400 * t ** 2
    x += 0.4 * np.sin(2 * np.pi * np.cumsum(f) / SR) * t ** 2
    poe(x * g, t0)

def impacto(t0, g=1.0):
    n = int(SR * 1.2); t = np.arange(n) / SR
    f = 38 + 60 * np.exp(-t * 6)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.5)
    x += suaviza(rng.standard_normal(n), 2) * np.exp(-t * 18) * 0.5
    poe(x * g, t0)

# Assinatura sonora da marca: notas subindo (abre e fecha o vídeo)
def assinatura(t0, g=1.0, grande=False):
    notas = ['E5', 'G5', 'C6', 'E6'] if grande else ['E5', 'G5', 'C6']
    for k, nt in enumerate(notas):
        s = sino(nt, 1.4 if grande else 0.7, 0.55)
        poe(eco(s, 0.21, 0.3, 3) if grande else s, t0 + k * 0.085, g, pan=(k - 1) * 0.25)

# ---------- linha do tempo (segundos iguais aos do reel.html) ----------
# A) Problema: tensão (0 a 9,6 s)
assinatura(0.15, 0.5)                                    # marca nos 2 primeiros segundos
poe(pad(['A2', 'C3', 'E3', 'A3'], 9.6, brilho=90), 0.0, 0.22)
for k in range(int((9.45 - 3.0) / 0.5)):                 # relógio a partir de "E a recepção?"
    poe(tique(0.25 + 0.15 * (k % 2 == 0), 4), 3.0 + k * 0.5, pan=0.3 if k % 2 else -0.3)
poe(plim('D#5', 0.18), 5.5)
poe(bolha(650, 500, 0.35), 5.7)                          # mensagens sem resposta: bolhas caindo
poe(bolha(600, 450, 0.35), 6.4)
poe(bolha(520, 380, 0.4), 7.1)
impacto(7.9, 0.45)                                       # "Cada mensagem sem resposta..."
subida(8.4, 9.58, 0.55)

# B) Virada e solução: groove a 112 BPM (9,6 a 30 s)
BPM = 112; batida = 60 / BPM; t_ini = 9.62
impacto(t_ini, 0.9)
poe(sino('C6', 1.2, 0.4), 10.05)                         # brilho no logo
acordes = [(['C3', 'E3', 'G3'], 'C2'), (['G2', 'B2', 'D3'], 'G1'), (['A2', 'C3', 'E3'], 'A1'), (['F2', 'A2', 'C3'], 'F1')]
fim_groove = 29.2
compasso = 0
t = t_ini
while t < fim_groove - 0.01:
    notas, raiz = acordes[compasso % 4]
    dur_c = min(4 * batida, fim_groove - t)
    poe(pad([n[:-1] + str(int(n[-1]) + 1) for n in notas], dur_c + 0.3, brilho=40), t, 0.12)
    for b in range(4):
        tb = t + b * batida
        if tb >= fim_groove: break
        cheia = tb >= 11.8                               # bateria cheia quando o celular aparece
        poe(bumbo(0.75 if cheia else 0.5), tb)
        if cheia and b in (1, 3): poe(palma(0.32), tb, pan=0.1)
        for m in range(2):
            th = tb + m * batida / 2
            if cheia and th < fim_groove: poe(chimbal(0.12 if m else 0.07, aberto=(m == 1 and b == 3)), th, pan=-0.35)
        poe(baixo(raiz, batida * 0.9, 0.32), tb)
        if cheia:
            arp = [notas[0][:-1] + '4', notas[1][:-1] + '4', notas[2][:-1] + '4', notas[1][:-1] + '5']
            for m in range(2):
                th = tb + m * batida / 2
                if th < fim_groove: poe(dedilhado(arp[(b * 2 + m) % 4], 0.09), th, pan=0.35)
    t += 4 * batida
    compasso += 1

# Sons das mensagens no celular
for tb in (12.5, 15.2, 17.9): poe(bolha(800, 1200, 0.32), tb, pan=0.2)    # cliente
for tb in (14.0, 16.6): poe(plim('A5', 0.35), tb, pan=-0.2)               # resposta da IA
for a, b in ((13.0, 13.9), (15.7, 16.5)):                                  # digitando
    k = 0
    while a + k * 0.11 < b:
        poe(tique(0.08, 2), a + k * 0.11); k += 1
poe(plim('E6', 0.25), 13.3)                                                 # selo "em segundos"

# Pico: aula marcada
for k, nt in enumerate(['C5', 'E5', 'G5', 'C6']): poe(eco(sino(nt, 1.0, 0.4), 0.17, 0.3, 3), 19.75 + k * 0.07)
for tb in (21.0, 21.45, 21.9): poe(plim('G5', 0.18), tb)

# Equipe chamada
poe(plim('A5', 0.3), 24.7); poe(plim('F5', 0.3), 24.84)

# Final: assinatura grande e acorde que fica soando
assinatura(26.95, 0.75, grande=True)
poe(pad(['C3', 'E3', 'G3', 'C4'], 3.0, brilho=30), 27.2, 0.22)

# ---------- mixagem ----------
fade = np.ones(N); nf = int(SR * 0.6); fade[-nf:] = np.linspace(1, 0, nf)
fi = int(SR * 0.05); fade[:fi] = np.linspace(0, 1, fi)
L *= fade; R *= fade
pico = max(np.abs(L).max(), np.abs(R).max())
L = np.tanh(L / pico * 1.2) * 0.89; R = np.tanh(R / pico * 1.2) * 0.89   # suaviza picos
st = np.empty(N * 2, dtype=np.int16)
st[0::2] = (L * 32767).astype(np.int16); st[1::2] = (R * 32767).astype(np.int16)
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes())
print('trilha gerada', sys.argv[1])
