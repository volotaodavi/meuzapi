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

## 2026-12-22 | ceo-meuzapi | Legenda de conexão, corte curto do Reel e plano orgânico de 30 dias
Legenda: escolhi a opção A (história) de docs/equipe/pesquisa/legenda-conexao.md e passei para a 2a pessoa ("você pensa"). Na 1a pessoa, a @meuzapi parece contar um caso dela, o que soa como depoimento inventado. Tirei a frase "aposto que já teve esse diálogo" porque a pergunta já faz o papel dela. A opção C foi descartada porque "eu leio todos" é uma promessa que ninguém garantiu cumprir. Para o pedido de comentário não virar isca, cada comentário recebe resposta de uma pessoa com nova pergunta, além da DM automática. Gravada em marketing/reel/legenda-atendimento.txt.
Vídeo: opção (b). O editor-video faz um corte de 12 a 15 s a partir do filme aprovado (gancho do "10 mins" ou do "concorrente" no quadro 0, a MeuZapi respondendo e o CTA ATENDIMENTO na tela nos 2 últimos segundos), para sair primeiro. O de 40 s continua aprovado e fica para depois. Os dados justificam: 60 s teve 14% assistido, 49 s teve 7% e o único alcance real veio do SUMIU, de 10 s.
Palavra: fica ATENDIMENTO neste Reel, porque foi o CTA que o Davi pediu ao pé da letra. A troca para ZAP fica recomendada para os próximos posts e para a bio, e depende do ok do Davi junto com o perfil.
Plano de 30 dias (marketing/diretor/ESTUDO-METRICAS.md): aprovado com 4 ajustes. Bio sem emoji, porque o Davi reclamou deles. O painel "quem sumiu" leva o aviso "dados fictícios" escrito na tela. As metas são metas e não aparecem em público. A @meuzapi responde todo comentário. Tudo o que é perfil, publicação, arquivamento, collab, rosto e comentário manual depende do Davi ou do Enzo.

## 2026-12-22 | ceo-meuzapi | Corte curto do Reel ATENDIMENTO (15 s): REFAZER só o som (2 pontos de corte)
O vídeo passou: o quadro 0 já abre em "10 mins para responder" com o relógio, os textos ficam dentro da área segura (folha de 2 fps) e o CTA ATENDIMENTO aparece de 12,3 a 15 s. O som não passou. Medi o nível de 20 em 20 ms nos pontos de corte de voz.mp3 e voz2.mp3:
1. voz.mp3 começa em 2,88, mas o "D" de "Dez" já soa em 2,84 a 2,86 (-25 a -13 dB). O corte em 2,88, com 10 ms de fade, come o ataque da primeira palavra do vídeo. Correção: começar em 2,82 (2,06 s ÷ 1,1 = 1,87 s, cabe no trecho de 1,89 s).
2. voz2.mp3 termina em 3,30, no meio de uma respiração (3,30 a 3,34 s, -36 a -42 dB). "sumiu" acaba em 3,02. Correção: terminar em 3,10, que é silêncio (-59 dB).
Os outros cortes batem: 5,12 a 7,12, 14,08 a 17,60, 3,36 a 5,68 e 36,32 a 39,15. O 39,20 da ElevenLabs passa do fim do arquivo, que tem 39,157 s, e "link" termina em 38,97.

## 2026-12-22 | ceo-meuzapi | Corte curto do Reel ATENDIMENTO (15 s): APROVADO, pronto para prévia ao Davi
O quê: marketing/reel/meuzapi-atendimento-curto.mp4 (1080x1920, 15,0 s, -14,7 LUFS, pico real -2,1 dBFS) aprovado, para publicar antes do Reel de 40 s. Vai com a legenda de conexão de marketing/reel/legenda-atendimento.txt. Publicar só com o ok do Davi.
Por quê: os 2 cortes estão no som_curto.py (voz.mp3 a partir de 2,82 e voz2.mp3 até 3,10). Medi de novo com ffmpeg: o som da primeira palavra já sobe em 0,04 s do vídeo, então o ataque do "Dez" ficou inteiro. O fim de "sumiu" cai em cerca de 9,90 s, antes da próxima frase em 10,11. A imagem não mudou e já tinha passado. Limite: no MP4 a voz está misturada com música e efeitos, então a respiração removida foi conferida pelo script e pelo arquivo de voz, não isolada no MP4.

## 2026-12-22 | ceo-meuzapi | Legenda ATENDIMENTO v4: ranking A > C > B, recomendada a A (ajustada), as 3 vão ao Davi
Autocrítica: a história do jantar, que eu escolhi, falhou porque escolhi pela pesquisa acadêmica e não pelo que o Davi pediu nem pelo nicho. Era longa, inventada, não ligava ao vídeo e terminava em anúncio. Daqui em diante, legenda só é aprovada se passar no teste "parece post de dono de academia, não de empresa".
Ranking:
1. A (tapa/opinião): toma posição, segue a ideia do vídeo ("faz tudo") sem repetir e é o padrão do Enzo, que tem a melhor taxa de comentário por seguidor.
2. C (pizzaria): a comparação de fora gera curiosidade, mas parte de uma generalização ("a pizzaria responde na hora") que o dono pode contestar.
3. B (dor na fala do dono): a cena é boa, mas o CTA volta a explicar a função do produto.
Ajustes nas 3:
- "eu te mando" virou "a gente te manda/mostra". A @meuzapi fala no plural nas outras legendas e no vídeo ("enviaremos").
- Na A, "Tem refém" virou "Tem um dono refém": deixa claro que o refém é o dono, como vítima e não como culpado. "Isso não é dedicação" virou "Não é falta de esforço", que reconhece o esforço em vez de diminuí-lo.
- Na B, a 2a linha virou pergunta ("até o depois virar amanhã?").
Checagem: nenhuma descreve o vídeo nem lista funções do produto. Sem travessão, preço, "IA", % ou promessa de resultado. Um pedido só (Comenta ATENDIMENTO), respondido por uma pessoa e não só pela DM automática.
A recomendada A foi gravada em marketing/reel/legenda-atendimento.txt. A escolha final é do Davi.

## 2026-12-22 | Davi (registrado por coord-institucional) | Autonomia 24h, coordenadorias, contratações, economia de tokens, estudo
O quê: coordenadores propõem com prós e contras, CEO decide e manda executar sem esperar o Davi (prioridade: aquisição orgânica com vídeo, 100% grátis). CEO cria coordenadorias; coordenadores contratam funcionários com aprovação do CEO. Economia de tokens obrigatória. Tempo ocioso = estudo, com instalação grátis liberada dentro de limites. Caveman escrito em cada agente (subagente não enxerga a skill). 6 rotinas em docs/equipe/ROTINA-24H.md.
Por quê: pedido do Davi. Continua com ele: publicar no IG, gastar, bio e perfil, falar com cliente real, irreversível em produção.

## 2026-12-22 | ceo-meuzapi | Carrossel ZAP ("O que seu WhatsApp perde depois das 21h"): APROVADO
Por quê: é material útil (5 respostas para copiar e um print-resumo na tela 8), com troca de baixo esforço (ZAP) e sem pedido de venda. Isso segue o padrão que deu 109 e 118 comentários na Next Fit. A legenda abre com pergunta ao dono e não descreve o post. Sem travessão, preço (a tela 4 desvia do valor), "IA", %, promessa ou dado: os horários são cenas de exemplo. O visual tem conceito próprio (a noite escurece e amanhece na 06h05, os balões são de WhatsApp, as cores e a fonte Onest são da marca) e não parece template. A promessa bate com o direct: a tela 9 e a legenda prometem as 5 respostas, e o dm-zap.txt entrega as 5, o passo a passo da mensagem de ausência e o /solicitar (887 caracteres).
Condição para publicar: criar em scripts/ig-gymates-dm.js uma entrada DM_ZAP com o texto de dm-zap.txt. Hoje a ZAP aponta para DM_MEUZAPI, que não traz as 5 respostas. A entrada fica com ativa: false até o ok do Davi. Sem isso, a legenda promete algo que o direct não entrega.
Saída: em collab com o Enzo, na sexta (o carrossel de isca do plano). Com 3 seguidores, um carrossel solo não chega a ninguém, e o público do Enzo responde a dono de academia. Se o convite de collab de 21/12 continuar pendente, segura até o Enzo aceitar, em vez de sair solo. Publicação e collab dependem do ok do Davi e do Enzo.

## 2026-12-22 | ceo-meuzapi | Carrossel ZAP v2: REFAZER (6 ajustes de acabamento, coord-visual)
Autocrítica: aprovei o v1 olhando só uma folha reduzida. A partir de agora, carrossel só é aprovado depois de abrir cada PNG em tamanho real.
O que passou: a capa tem gancho (celular às 06:05, "+4 sem resposta desde 21:12"), há uma linha do tempo, cada tela chama a próxima no rodapé, a noite escurece e amanhece, a tela 8 funciona como print, o contraste está bom e nada vaza.
O que falta:
1. O avatar das telas 3 a 7 e 9 é um círculo liso, com cara de placeholder.
2. As telas 3 a 6 têm o mesmo layout 4 vezes, o mesmo problema nº 1 do v1.
3. O rodapé da tela 3 diz "o preço", palavra que a regra de copy evita.
4. A linha da tela 5 termina com um "A" sozinho.
5. A tela 9 tem um buraco de cerca de 250 px e 32 palavras, contra o limite de 25.
6. A tela 9 do v2 perde para a do v1 em impacto: o "ZAP" está escuro num campo branco, enquanto no v1 ele era gigante.
Correções exatas: na resposta ao coordenador (TAREFAS.md, pedido 6).

## 2026-12-23 | ceo-meuzapi | Carrossel ZAP v2 (2a passada): REFAZER, 1 frase
Abri as 9 PNGs em tamanho real. As 6 correções estão no lugar: avatar com halter e "m", telas 4 e 6 invertidas, "22h40: quanto tá?", quebra antes de "A turma", tela 9 com 22 palavras e ZAP em lima com borda lima, e "vaga?" inteiro na tela 5. Nada vaza e o contraste está ok.
Erro de conteúdo, que passou por mim no v1 e no v2: na tela 7 o celular diz "abre às 7h" (a capa também), mas a resposta às 06:05 diz "Já estamos abertos até as 22h". Qualquer dono vê a contradição.
Correção: a resposta da tela 7 e o item 5 de dm-zap.txt passam a dizer "Hoje a gente abre às 7h e vai até as 22h. Que horas você vem? Me fala seu nome que eu aviso a recepção." Marcar 7h e 22h. Nada mais muda. Depois disso, APROVADO sem nova rodada, conferindo só a tela 7 e o dm-zap.txt.

## 2026-12-23 | ceo-meuzapi | Carrossel ZAP v2: APROVADO, pronto para prévia ao Davi
A tela 7, o item 5 do dm-zap.txt e o DM_ZAP dizem "Hoje a gente abre às 7h e vai até as 22h...", coerente com a capa. A ZAP aponta para DM_ZAP com ativa: false. npm test: 42 ok, 0 falha. Saída em collab com o Enzo. Publicar e ligar a ZAP dependem do ok do Davi.
