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
