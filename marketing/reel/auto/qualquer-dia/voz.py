# Narração pt-BR local e gratuita (Kokoro-82M, Apache 2.0). Uso: python voz.py <modelo.onnx> <vozes.bin> <saida.wav>
# Imprime início e fim reais de cada frase; as cenas de reel.html e trilha.py seguem esses tempos.
import sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
mod, vz, out = sys.argv[1:4]
k, DUR = Kokoro(mod, vz), 13.8
# (início em s, velocidade, fala)
FALAS = [(0, .95, 'Qualquer dia não marca aula.'), (2.4, 1.0, 'Na agenda, esse dia não existe.'),
         (4.8, .95, 'Pergunte: terça às sete, ou quinta às vinte?'), (7.8, .95, 'A pessoa só escolhe.'),
         (9.6, .95, 'A MeuZapi marca.'), (11.4, .95, 'Comente atendimento.')]
m, fim = np.zeros(int(24000 * DUR)), -1
for t, v, txt in FALAS:
    fon = k.tokenizer.phonemize(txt, 'pt-br').replace('zapˈi', 'zˈapi')   # Zapi como em "zap", tônica no "za"
    a, sr = k.create(fon, voice='pf_dora', speed=v, is_phonemes=True)
    i = np.where(abs(a) > .01)[0]; a = a[i[0]:i[-1] + 600].copy(); a[-600:] *= np.linspace(1, 0, 600)
    p = int(t * sr); ini, ant, fim = t, fim, t + len(a) / sr
    print(f'{ini:5.2f} a {fim:5.2f} | pausa antes {ini - ant if ant > 0 else 0:.2f} | {txt} | {fon}')
    assert fim <= DUR and ini - ant >= .28
    m[p:p + len(a)] += a[:max(0, len(m) - p)]
    # pausas internas maiores que 60 ms: ajudam a achar a palavra
    e = np.array([np.sqrt(np.mean(a[j:j + 240] ** 2)) for j in range(0, len(a) - 240, 240)]) < .012
    j = 0
    while j < len(e):
        n = j
        while n < len(e) and e[n]: n += 1
        if n - j >= 5: print(f'        silêncio {ini + j * .01:.2f} a {ini + n * .01:.2f}')
        j = max(n, j + 1)
sf.write(out, m, 24000)
