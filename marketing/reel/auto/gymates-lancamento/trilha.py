# Trilha original do reel "Gymates lançamento" (base: trilha do João Academia) (síntese pura, sem amostras de terceiros). Uso: python3 trilha.py saida.wav
# Buffer circular de 18,3 s: a cauda do fim soa no começo, então o loop emenda. Grade: 120 BPM (batida 0,5 s).
import sys, wave
import numpy as np

SR, DUR = 48000, 18.3
# eventos escritos no tempo da cena (12 s); ANC leva para o tempo da voz (T do gymates-lancamento.html)
ANC = [(0, 0), (2.0, 5.48), (4.4, 8.95), (6.2, 11.58), (8.8, 16.70), (10.0, 19.2), (12.0, 21.3)]
# v4 (25/12) voz Celina: tempo da voz antiga -> voz nova (mesmos T/VELHO do gymates-lancamento.html)
T = [0, 2.65, 4.83, 7.74, 10.31, 12.71, 14.38, 17.46, 18.3]; VELHO = [0, 3.36, 5.51, 9.01, 11.63, 14.74, 16.70, 20.38, 21.3]
def voz(t): return float(np.interp(np.interp(t, *zip(*ANC)), VELHO, T))
N = int(SR * DUR)
rng = np.random.default_rng(14)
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

# Cena 1: batida em 0; 0,7; 1,4 (mesmos pulsos do número)
poe(efeitos, batida_seca(), 0, .95)
acorde(['C4', 'E4', 'G4'], 'C2', 0, .67); acorde(['A3', 'C4', 'E4'], 'A1', .7, .67); acorde(['G3', 'B3', 'D4'], 'G1', 1.4, .57)
for b in (.7, 1.4): poe(efeitos, bumbo(), b, .8); poe(efeitos, clique(1050), b, .25)
for b in (.35, 1.05, 1.75): poe(musica, palma(), b, .36)
for k in range(12):
    if k % 4: poe(musica, chimbal(), k * .175, .16 if k % 2 else .24, .3)
for k, n in enumerate(['G5', 'E5', 'C5', 'E5', 'G5']): poe(musica, tecla(n), .35 + k * .35, .13, -.3 + .12 * k)
# Cena 2: um golpe por nome, tom subindo; tique por número
for i, (t, n, r) in enumerate(zip((2, 2.6, 3.2, 3.8), ('C5', 'E5', 'G5', 'B5'), ('F1', 'G1', 'A1', 'B1'))):
    poe(efeitos, clique(hz(n) * 2), t, .5, -.15 + .1 * i); poe(musica, tecla(n), t, .3); poe(musica, bumbo(), t, .65)
    poe(musica, baixo(r, .54), t, .26); poe(musica, palma(), t + .3, .3)
for i in range(3, 14): poe(efeitos, clique(1500 * 2 ** (i / 14)), 2.06 + (i - 3) * .17, .13, .25)
poe(efeitos, batida_seca(), 3.93, .55)
poe(efeitos, vento(.62), 3.8, .3)
# Cena 3: grave curto, música some 0,3 s, tensão
poe(efeitos, sub(), 4.4, .95)
poe(musica, cama(['C3', 'Eb3', 'Ab3'], 1.5, 700), 4.7, .3)
for k in range(5): poe(efeitos, clique(900), 4.6 + k * .1, .12, -.4 + .2 * k)
for k in range(6): poe(efeitos, clique(700 + 40 * (k % 2)), 5.1 + k * .18, .14, .4 - .16 * k)
poe(efeitos, batida_seca(), 5.28, .6); poe(efeitos, vento(.18), 5.1, .25)
poe(efeitos, vento(.45), 5.75, .4)
# Cena 4: música volta cheia, um pop por pílula
poe(efeitos, batida_seca(), 6.2, .7)
acorde(['F3', 'A3', 'C4', 'E4'], 'F1', 6.2, 1.0); acorde(['G3', 'B3', 'D4'], 'G1', 7.2, 1.0); acorde(['A3', 'C4', 'E4'], 'A1', 8.2, .58)
for b in range(6):
    t = 6.2 + b * .5
    if b: poe(musica, bumbo(), t, .6)
    if b % 2: poe(musica, palma(), t, .42)
    if t + .25 < 8.8: poe(musica, chimbal(.09), t + .25, .28, .3)
for t, f, n in ((6.7, 520, 'A5'), (7.2, 620, 'B5'), (7.7, 780, 'E6')):
    poe(efeitos, pop(f), t, .75); poe(efeitos, tecla(n, .7), t + .02, .24, .2)
poe(efeitos, vento(.3), 8.55, .3)
# Cena 5: acorde aberto
for n in ('C3', 'G3', 'E4', 'G4', 'D5'): poe(musica, tecla(n, 1.3), 8.8, .2)
acorde(['C4', 'G4', 'D4', 'E4'], 'C2', 8.8, 1.15, .24)
poe(efeitos, pop(900), 9.06, .5); poe(efeitos, bumbo(), 8.8, .6)
poe(efeitos, filtro(rng.standard_normal(int(.3 * SR)), 2500, True) * np.hanning(int(.3 * SR)), 9.3, .09, .2)   # traço à mão
# Cena 6: mesmo desenho da cena 1; a próxima batida é o quadro 0 do loop
poe(efeitos, batida_seca(), 10, .95)
acorde(['F3', 'A3', 'C4'], 'F1', 10, .95); acorde(['G3', 'B3', 'D4'], 'G1', 11, .95)
for b in range(1, 4):
    poe(musica, bumbo(), 10 + b * .5, .55)
    if b % 2: poe(musica, palma(), 10 + b * .5, .4)
for k in range(16):
    if k % 4: poe(musica, chimbal(), 10 + k * .125, .16 if k % 2 else .24, .3)
for k, n in enumerate(['C5', 'E5', 'G5', 'A5', 'B5', 'D6']): poe(musica, tecla(n), 10.5 + k * .25, .13, -.3 + .12 * k)
poe(efeitos, vento(.5), 11.5, .16)

# v3 (24/12): cortes secos novos do vídeo, em segundos reais (grade 0,5 s): batida em cada corte, clique em cada toque
def real(t): return float(np.interp(t, *zip(*[(v, c) for c, v in ANC])))   # tempo real -> tempo de cena
for c in (1.5, 3.0, 4.5, 11.5, 14.5, 16.5, 18.5): poe(efeitos, batida_seca(), real(c), .6)
for c in (4.9, 14.9, 19.3): poe(efeitos, clique(1400), real(c + .15), .45); poe(efeitos, pop(700), real(c + .2), .4)
for c in (9.2, 9.6, 10.0, 10.4, 10.8): poe(efeitos, pop(600 + 80 * (c - 9.2) / .4), real(c), .35)

# música cala de 4,4 a 4,7
t = np.arange(N) / SR
musica *= (1 - np.clip((t - voz(4.38)) / .02, 0, 1) * np.clip((voz(4.72) - t) / .02, 0, 1))[:, None]
x = np.tanh((musica * 1.6 + efeitos) * .8)   # v3: cama +4 dB
x = x / np.abs(x).max() * .9
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
