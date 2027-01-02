# Trilha original dos Reels "painel" (síntese pura, sem direitos de terceiros; funções de marketing/reel/auto/confira-janeiro/trilha.py).
# Uso: python3 trilha.py saida.wav DUR "cortes,..." "cliques,..."   Grade 120 BPM; batida seca em cada corte; pop em cada clique/marcação.
import sys, wave
import numpy as np
SR = 48000
DUR = float(sys.argv[2])
CORTES = [float(x) for x in sys.argv[3].split(',') if x]
CLIQUES = [float(x) for x in sys.argv[4].split(',') if x] if len(sys.argv) > 4 else []
def voz(t): return t
N = int(SR * DUR)
rng = np.random.default_rng(31)
musica, efeitos = np.zeros((N, 2)), np.zeros((N, 2))
def hz(n):
    st = {'C': -9, 'D': -7, 'Eb': -6, 'E': -5, 'F': -4, 'G': -2, 'Ab': -1, 'A': 0, 'Bb': 1, 'B': 2}
    return 440 * 2 ** ((st[n[:-1]] + (int(n[-1]) - 4) * 12) / 12)
def tempo(d): return np.arange(int(SR * d)) / SR
def seno(f): return np.sin(2 * np.pi * np.cumsum(f) / SR)
def filtro(x, corte, alta=False):   # filtro por FFT com borda suave
    X, f = np.fft.rfft(x), np.fft.rfftfreq(len(x), 1 / SR)
    g = 1 / (1 + (f / corte) ** 4)
    return np.fft.irfft(X * (1 - g if alta else g), len(x))
def poe(bus, x, t, g=1.0, pan=0.0):
    x = x.copy(); k = min(len(x) // 4, int(.004 * SR)); x[-k:] *= np.linspace(1, 0, k)
    i = (int(round(voz(t) * SR)) + np.arange(len(x))) % N
    np.add.at(bus, (i, 0), x * g * np.cos((pan + 1) * np.pi / 4) * 1.41)
    np.add.at(bus, (i, 1), x * g * np.sin((pan + 1) * np.pi / 4) * 1.41)

def bumbo():
    t = tempo(.32); return np.tanh(1.6 * seno(48 + 130 * np.exp(-t * 34)) * np.exp(-t * 11))
def palma():
    t = tempo(.22); return filtro(filtro(rng.standard_normal(len(t)), 1200, True), 7000) * np.exp(-t * 26)
def chimbal(d=.05):
    t = tempo(d); return filtro(rng.standard_normal(len(t)), 7500, True) * np.exp(-t * 5 / d)
def batida_seca():
    t = tempo(.5); b = seno(44 + 190 * np.exp(-t * 40)) * np.exp(-t * 9)
    return np.tanh(2 * b) + .5 * filtro(rng.standard_normal(len(t)), 3000) * np.exp(-t * 60)
def tecla(n, d=.5):
    t, f = tempo(d), hz(n)
    return (np.sin(2 * np.pi * f * t) + .4 * np.sin(4 * np.pi * f * t) * np.exp(-t * 12) + .15 * np.sin(8 * np.pi * f * t) * np.exp(-t * 25)) * np.exp(-t * 7) * np.minimum(1, t / .002)
def pop(f):
    t = tempo(.13); return seno(f * (.55 + .75 * np.minimum(1, t / .05))) * np.exp(-t * 30) * np.minimum(1, t / .002)
def clique(f):
    t = tempo(.12); return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t * 45) + .35 * chimbal(.12)
def baixo(n, d):
    t, f = tempo(d), hz(n)
    return np.tanh(1.5 * (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t))) * np.minimum(1, t / .006) * np.minimum(1, (d - t) / .05)
def cama(notas, d, corte=1400):
    t = tempo(d); x = sum(2 * ((hz(n) * (1 + det) * t) % 1) - 1 for n in notas for det in (-.004, .003))
    return filtro(x, corte) / len(notas) * np.minimum(1, t / .03) * np.minimum(1, (d - t) / .12)
def vento(d, sobe=True):
    t = tempo(d); k = t / d if sobe else 1 - t / d
    x = rng.standard_normal(len(t)); return (filtro(x, 900) * (1 - k) + filtro(x, 2500, True) * k * .6) * k ** 2
def sub():
    t = tempo(1.1); return np.tanh(1.8 * seno(36 + 50 * np.exp(-t * 7)) * np.exp(-t * 3.2))

def acorde(notas, raiz, t, d, g=.16):
    d = voz(t + d) - voz(t)   # acorde estica junto com a cena
    poe(musica, cama(notas, d), t, g); poe(musica, baixo(raiz, d * .92), t, .26)


PROG = ((['A3', 'C4', 'E4'], 'A1'), (['F3', 'A3', 'C4'], 'F1'), (['C4', 'E4', 'G4'], 'C2'), (['G3', 'B3', 'D4'], 'G1'))
for i in range(int(DUR / 2)):
    n, r = PROG[i % 4]; acorde(n, r, i * 2, 2, .13)
for b in range(int(DUR / .5)):
    t = b * .5
    poe(musica, bumbo(), t, .5)
    if b % 2: poe(musica, palma(), t, .26)
    poe(musica, chimbal(), t + .25, .17, .3)
for c in CORTES:
    poe(efeitos, batida_seca(), c, .7)
    if c > .4: poe(efeitos, vento(.35), c - .35, .22)
for k, t in enumerate(CLIQUES): poe(efeitos, pop(620 + 80 * (k % 4)), t, .5)
for k, n in enumerate(['A4', 'C5', 'E5', 'A5']): poe(musica, tecla(n), DUR - 3.2 + k * .3, .1, -.3 + .2 * k)
fade = np.minimum(1, (N - np.arange(N)) / (SR * .6))[:, None]
x = np.tanh((musica + efeitos) * .8) * fade
x = x / np.abs(x).max() * .9
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
