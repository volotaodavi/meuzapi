# Reel B: Gymates, app dos alunos + painel do dono (28,7 s, 1080x1920, 30 fps)

Pedido do Davi (02/01): mesmo formato do Reel A, "vale para a Gymates também", sem mostrar como funciona por dentro.
Referências (só estilo): .mov do Davi + Reel DhqSbJputvS. Telas reais do /xp e do painel rodando local, banco local, alunos "Nome Demo" fictícios da "Academia Demo". Selo "dados de demonstração" em toda tela. Sem marca de academia real.

## Estilo herdado
Igual ao Reel A (texto cinético, troca de palavra no gancho, cartão com câmera, cursor "você", marcação lima, cortina verde #22C55E na entrada da marca como na ref DhqSbJputvS, dois celulares no fim).

## Gancho (3 s)
Voz: "Treina, marca e sobe no ranking. Sua academia virou liga." hookscore 77,8 STRONG.
Quadro 0: "TREINA," 170 px + tarja lima "sua academia virou liga" (C15).

## Batidas (início da voz, s)
| s | voz | texto na tela | tela real |
|---|---|---|---|
| 0,05 | Treina, marca e sobe no ranking. Sua academia virou liga. | TREINA, / MARCA / SOBE NO RANKING + tarja | nenhuma |
| 4,52 | Esse é o Gymates, o app dos seus alunos. | Esse é o + marca Gymates / o app dos seus alunos | celular com o feed |
| 7,71 | Treinou, marcou. O foguinho conta os dias seguidos. | Dias seguidos | selo "7 dias seguidos" → mesma aluna: foguinho 7, Nível 2, Liga Ferro |
| 11,35 | A semana vira ranking, com liga e pódio. | Ranking da semana | pódio e lista |
| 14,31 | Um chama o outro pra um duelo de treinos. | Duelo de treinos | "Você 1 x 1 Rafael" → "aceitou seu desafio" |
| 16,87 | Na nota, ele avisa o horário. E a turma responde: eu vou. | A turma diz eu vou | Notas da academia → "vai com você: Perna às 18h" |
| 21,62 | No seu painel, você vê quem sumiu há sete dias. | Quem sumiu há 7 dias | painel do dono com zoom no bloco "4 sumidos há 7 dias" → lista legível (nome, último treino, botão Chamar no WhatsApp) |
| 25,09 | Comenta Gymates e recebe o link na DM. | Comenta GYMATES / e recebe o link na DM | ranking + selo 7 dias seguidos + marca Gymates |

## Palavra-chave
GYMATES (DM já roda em scripts/ig-gymates-dm.js: texto com link do /solicitar).

## Por que deve bater a meta
- Skip < 40%: quadro 0 verbo + tarja; 3 trocas de palavra em 1,8 s.
- Assistido >= 40%: 8 batidas, freezedetect 0, telas que o dono nunca viu (duelo, nota "eu vou").
- Envios >= 1 por 100: dono manda para o professor ou sócio ("olha o ranking").

## Voz
Provisória Google Tradutor pt-BR 1,42x; "Gymates" lido como "Djímeits" (faster-whisper ouviu "Digimates"). Celina paga → PRECISA DO DAVI.

## Como regravar
`cd src && node render.js reel-b.html <pasta> && bash montar.sh B <pasta>`
