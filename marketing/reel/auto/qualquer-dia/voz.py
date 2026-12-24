# Narração Ana Alice (ElevenLabs, eleven_multilingual_v2) em narracao.mp3. Corta, encurta pausas, atempo 1,07 e posiciona nas cenas.
# Uso: python3 voz.py saida.wav (precisa de ffmpeg e numpy)
import subprocess, sys, wave, numpy as np
SR, DUR, V = 48000, 15.0, 1.07
r = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'narracao.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
a = np.frombuffer(r, np.float32)
# (início da cena, [(de, até, pausa depois)], fala)
F = [(0, [(.09, 1.69, 0)], 'Qualquer dia não marca aula.'),
     (1.8, [(2.43, 3.45, .15), (3.75, 5.26, 0)], 'Na agenda, esse dia não existe.'),
     (4.8, [(5.69, 6.46, .17), (6.93, 8.39, .12), (8.77, 10.31, 0)], 'Pergunte: terça às sete, ou quinta às vinte?'),
     (9.0, [(10.74, 12.05, 0)], 'A pessoa só escolhe.'),
     (10.8, [(12.59, 13.99, 0)], 'A MeuZapi marca.'),
     (12.6, [(14.46, 15.18, .08), (15.54, 16.70, 0)], 'Comente atendimento.')]
m, fim = np.zeros(int(SR * DUR)), None
for t, seg, txt in F:
    x = []
    for de, ate, pausa in seg:
        s = a[int(de * SR):int(ate * SR)].copy(); k = int(.012 * SR); s[:k] *= np.linspace(0, 1, k); s[-k:] *= np.linspace(1, 0, k)
        x += [s, np.zeros(int(pausa * SR), np.float32)]
    y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'atempo={V}', '-f', 'f32le', '-'], input=np.concatenate(x).tobytes(), capture_output=True, check=True).stdout, np.float32)
    p = int(t * SR); m[p:p + len(y)] += y[:len(m) - p]
    print(f'{t:.2f} a {t + len(y) / SR:.2f}  {txt}'.replace('.', ',', 2)); assert fim is None or t - fim >= .28; fim = t + len(y) / SR
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((m / abs(m).max() * .9 * 32767).astype('<i2').tobytes())
