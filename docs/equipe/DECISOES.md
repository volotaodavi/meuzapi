# Decisões da equipe

Formato: data | quem decidiu | o quê | por quê.

## 2026-12-22 | ceo-meuzapi | Reel ATENDIMENTO: REFAZER
O quê: vídeo, locução, legenda e DM do Reel ATENDIMENTO voltam para ajuste. Formato (1080x1920, 40,2 s, -14,5 LUFS), cores, CTA e público estão certos e ficam.
Por quê:
1. Promessa falsa: "matricular automaticamente" (voz, botão "Matricular", legenda "faz a matrícula", DM "matricula sozinho"). No código a matrícula (etapa "ganho") só muda à mão (src/logica.js:416, src/app.js:631). A MeuZapi responde, agenda aula experimental, manda lembrete e faz follow-up de quem parou de responder (src/motor.js:415). "Lembrar quem sumiu" é real e fica.
2. "E sem perder nenhum aluno!" é promessa absoluta de resultado (regra: sem prometer retenção).
3. Contadores "-R$309/-R$623" são valores inventados e ficam fora da área segura (y=90).
4. Foto public/demora/foto.jpg sem origem nem licença registrada.
Ajustes: ver TAREFAS.md (pedido 2026-12-22).

## 2026-12-22 | ceo-meuzapi | Reel ATENDIMENTO (2a rodada): APROVADO
O quê: vídeo marketing/reel/meuzapi-atendimento.mp4 (1080x1920, 40,2 s, -14,6 LUFS), legenda-atendimento.txt e DM ATENDIMENTO aprovados. Pronto para enviar ao Davi como prévia. Publicar no Instagram só com o ok dele.
Por quê: os 4 motivos do REFAZER foram corrigidos e conferidos no MP4, na fonte e nos textos. "Matricular" saiu (pílulas: Responder, Agendar aula, Chamar quem sumiu). "nenhum aluno sem resposta!" entrou no lugar de "sem perder nenhum aluno!". Os contadores "-R$" saíram. A foto é a Pexels 3807738, com licença em animation-films/public/demora/FONTE.txt. Legenda e DM dizem só o que o código faz. npm test: 37 ok. Nenhum travessão, "IA" ou preço visível.
Aceito sem refazer: "nenhum aluno" passa uns 10 px de x 850 e "10 mins" sobe acima de y 230 durante uma transição. Os dois são passageiros e não ficam embaixo dos botões do Instagram.
Ressalva: a locução nova foi conferida pelo relato do editor e pelo texto na tela sincronizado, sem transcrição automática.

## 2026-12-22 | coord-institucional | Reel ATENDIMENTO (3a rodada): reaberto
O quê: o Davi reprovou os emojis, os itens fora do lugar e a legenda. Por isso o "aceito sem refazer" da 2a rodada perde efeito: "10 mins" acima de y 230 e "nenhum aluno" além de x 850 agora têm de ser corrigidos. Tarefas em TAREFAS.md (pedido 2026-12-22 (2)): editor-video (vídeo) e coord-marketing (legenda) em paralelo, porque cada um mexe em arquivos diferentes, e depois veredito do ceo-meuzapi.
Por quê: o pedido veio do Davi. A aprovação anterior não vale mais.
Situação: os agentes não foram disparados. Nesta sessão o coord-institucional só tem Read, Edit, Write, Grep e Glob. Não tem Agent tool nem Bash.

## 2026-12-22 | ceo-meuzapi | Reel ATENDIMENTO (3a rodada, após reclamação do Davi): REFAZER só o vídeo
O quê: legenda nova APROVADA. Vídeo volta para 3 ajustes pontuais (editor-video). Tempos, voz e áudio não mudam.
Por quê (quadros extraídos pelo ceo com ffmpeg, 1 fps e quadros cheios em 1.8, 3.0, 4.5, 14.6, 17.8, 22.3, 28.6 s):
1. As duas barras ao lado de "9" e "10 mins" (0 a 4 s) parecem um sinal de "=" e a tela fica lendo "10 = mins".
2. A lâmpada com cérebro rosa (cerca de 17 a 18 s) ainda tem cara de emoji e a cor sai da paleta. Foi justamente disso que o Davi reclamou.
3. O contador de "24 horas" (cerca de 14 a 15 s) fica encostado à esquerda dentro do círculo enquanto conta ("13 horas") e só centraliza no fim.
O resto passou: os emojis viraram ícones SVG da marca, as 13 correções de posição estão no lugar e nada vaza da área segura. O retângulo preto de 4,5 s é uma transição de 1 quadro e fica.

## 2026-12-22 | ceo-meuzapi | Reel ATENDIMENTO (4a rodada): APROVADO, pronto para prévia ao Davi
O quê: vídeo final marketing/reel/meuzapi-atendimento.mp4 (1080x1920, 40,2 s, -14,6 LUFS, pico real -1,8 dBFS) aprovado. A legenda já tinha sido aprovada na rodada 3, e a DM na rodada 2. O pacote vai ao Davi como prévia. Publicar no Instagram só com o ok dele.
Por quê: o ceo conferiu com ffmpeg (folha de 1 fps com área segura e quadros em 2, 3, 14,3, 14,6, 15 e 17,8 s). As barras "=" saíram de "9" e "10 mins". A lâmpada virou ícone de linha #0B2E2A com raio lima, sem nada rosa nem com cara de emoji. O contador (7, 13, 24) fica centralizado no círculo a contagem toda. Nada novo saiu da área segura.
