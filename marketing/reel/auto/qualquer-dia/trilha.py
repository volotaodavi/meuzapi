# Trilha original do reel "Qualquer dia" (síntese pura, sem amostras de terceiros). Uso: python3 trilha.py saida.wav
# 100 BPM (batida 0,6 s): os cortes 1,8; 4,8; 9,0; 10,8 e 12,6 caem na batida. Buffer circular de 15 s (loop emenda).
import sys, wave
import numpy as np

SR, DUR = 48000, 15.0
N = int(round(SR * DUR))
rng = np.random.default_rng(24)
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
    i = (int(round(t * SR)) + np.arange(len(x))) % N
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
    poe(musica, cama(notas, d), t, g); poe(musica, baixo(raiz, d * .92), t, .26)

B = .6
# harmonia: um acorde por trecho
for t, d, r, ns in ((0, 1.2, 'C2', 'C4 E4 G4'), (1.2, .6, 'A1', 'A3 C4 E4'), (1.8, 3.0, 'F1', 'Ab3 C4 F4'),
                    (4.8, 2.4, 'C2', 'C4 E4 G4'), (7.2, 1.8, 'G1', 'B3 D4 G4'), (9.0, 1.8, 'A1', 'A3 C4 E4'),
                    (10.8, 1.8, 'F1', 'F3 A3 C4 E4'), (12.6, 1.2, 'C2', 'C4 E4 G4'), (13.8, 1.2, 'G1', 'B3 D4 G4')):
    acorde(ns.split(), r, t, d - .03)
for b in range(25):
    t = b * B
    if 1.7 < t < 4.7: poe(musica, chimbal(), t, .2, .3); continue      # cena 2 esvazia
    poe(musica, bumbo(), t, .6)
    if b % 2: poe(musica, palma(), t, .34)
    poe(musica, chimbal(.08), t + .3, .24, .3)
for k, n in enumerate(['G5', 'E5', 'C5', 'E5'] * 2 + ['C5', 'E5', 'G5', 'A5', 'G5', 'E5']): poe(musica, tecla(n), 4.8 + k * .6 + .3, .1, -.3 + .05 * k)
# cena 1: balão bate na agenda e quica
for t, g in ((.53, .8), (1.03, .45), (1.33, .22)): poe(efeitos, batida_seca(), t, g); poe(efeitos, pop(420), t, g * .5)
poe(efeitos, vento(.3), 1.5, .3)
# cena 2: um tique por dia, depois a negativa
poe(efeitos, sub(), 1.8, .6)
for i in range(6): poe(efeitos, clique(900 + 90 * i), 1.9 + i * .27, .34, -.4 + .16 * i)
for t in (3.95, 4.09): poe(efeitos, tecla('Eb3', .25), t, .45)
poe(efeitos, vento(.3), 4.5, .3)
# cena 3: um pop por cartão
poe(efeitos, clique(1300), 4.86, .3)
for t, f, n in ((5.67, 520, 'C5'), (7.15, 680, 'G5')): poe(efeitos, pop(f), t, .75); poe(efeitos, tecla(n, .7), t + .02, .24)
# cena 4: toque, saída, resposta
poe(efeitos, batida_seca(), 9.0, .4); poe(efeitos, clique(1500), 9.45, .7, .2); poe(efeitos, vento(.25, False), 9.48, .4, -.4); poe(efeitos, pop(860), 9.85, .7)
poe(efeitos, vento(.28), 10.52, .4)
# cena 5: encaixe
poe(efeitos, batida_seca(), 10.8, .9)
for k, n in enumerate(('C5', 'E5', 'G5', 'C6')): poe(efeitos, tecla(n, .9), 10.82 + k * .07, .22, -.2 + .13 * k)
poe(efeitos, vento(.25), 12.35, .3)
# cena 6: pílula
poe(efeitos, batida_seca(), 12.6, .8); poe(efeitos, pop(760), 12.65, .6)
for k, n in enumerate(['C5', 'E5', 'G5', 'A5', 'B5', 'D6', 'G5']): poe(musica, tecla(n), 12.9 + k * .3, .1, -.3 + .1 * k)

x = np.tanh((musica + efeitos) * .8)
x = x / np.abs(x).max() * .9
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
