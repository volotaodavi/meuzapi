# Narração pt-BR local e gratuita (Kokoro-82M, Apache 2.0). Uso: python voz.py <modelo.onnx> <vozes.bin> <pasta de saída> [voz]
import sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
mod, vz, out = sys.argv[1:4]; voz = sys.argv[4] if len(sys.argv) > 4 else 'pf_dora'
k = Kokoro(mod, vz)
# "Batata" vira o fonema de Gymates (GYM); "dairéct" é só a pronúncia de direct.
GYM = 'dʒˈɪmmˌeɪts'; fon = lambda t: k.tokenizer.phonemize(t, 'pt-br'); bat = fon('Batata').strip()
# (início em s, velocidade, fala)
F = {'janeiro': (17.6, [(.1,1.08,'Academia em janeiro.'),(2.0,1.08,'Academia em março. Cadê todo mundo?'),(4.5,1.08,'Ninguém some de um dia pro outro.'),(6.62,1.08,'Quatro treinos.'),(7.72,1.08,'Três.'),(8.28,1.2,'Depois, um.'),(9.12,1.1,'E aí, zero.'),(10.05,1.08,'Dá pra ver antes. O painel da Batata mostra quem não treina há sete dias.'),(14.55,1.08,'Comente Batata, que a gente te mostra no dairéct.')]),
     'duelo': (12.0, [(.03,1.15,'Essa semana eu treino mais que você.'),(2.1,1.15,'Num estudo, quem competia se mexeu mais.'),(4.45,1.08,'Então valeu um duelo!'),(7.2,1.08,'E o app confirma.'),(8.85,1.32,'Ele perdeu. E já pediu revanche!'),(10.6,1.08,'Comente duelo.')]),
     'reacao': (11.6, [(.15,1.08,'Dona de academia em janeiro, quando entra mais um falando: esse ano, eu não paro!'),(7.1,1.0,'Comente janeiro, e receba cinco mensagens prontas pra essa turma.')])}
for nome, (dur, falas) in F.items():
    m = np.zeros(int(24000 * dur)); fim = 0
    for t, v, txt in falas:
        a, sr = k.create(fon(txt).replace(bat, GYM), voice=voz, speed=v, is_phonemes=True); i = np.where(abs(a) > .01)[0]
        a = a[max(0, i[0] - 400):i[-1] + 1200]; p = int(t * sr)
        if t < fim: print('SOBREPOE', nome, txt)
        fim = t + len(a) / sr; assert fim <= dur, (nome, txt, fim)
        m[p:p + len(a)] += a; print(nome, t, round(fim, 2))
    sf.write(f'{out}/voz-{nome}.wav', m, 24000)
