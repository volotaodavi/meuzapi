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

## 2026-12-23 | ceo-meuzapi | Próximo Reel (proposta-proximo.md): produzir C "3 perguntas depois das 21h", com 5 ajustes
Escolha: C. Tela real, sem o Davi, R$ 0, maior hookscore (59,8). É material útil para copiar e funciona como trailer do carrossel ZAP já aprovado: mesma palavra, mesma DM, um conteúdo distribuído duas vezes (skill content-strategy).
A, "23h12": fila. Usa o mesmo molde e a mesma palavra (ATENDIMENTO) do corte curto de 15 s, que ainda nem saiu, então os dois canibalizam. O balão animado é mock, risco de visual genérico. A 1a linha da legenda ("A pergunta chegou às 23h. A resposta, só às 7h.") descreve o vídeo, coisa que o Davi reprova.
B, "Refém": fila, PRECISA DO DAVI (15 min de rosto). Melhor para seguir depois da C.
Ajustes obrigatórios na C (editor-video e coord-marketing):
1. Dor antes do produto: de 0 a 2 s, as 3 perguntas chegam sem resposta (21h40, 22h15, 23h02, horários de exemplo). A resposta só entra a partir de 2 s, uma por batida.
2. O texto na tela não repete o balão. Sai "1. Abre amanhã?" e entra só "1/3 · 21h40", "2/3 · 22h15", "3/3 · 23h02". O "jiu" sai, fica "Tem aula experimental?".
3. Um pedido só: a tela final diz só "Comenta ZAP", e a legenda perde a linha "Manda pra quem cuida da sua recepção." (dois pedidos já foram reprovados). O envio vem da utilidade, não do pedido.
4. Visual: gravação real do número de teste no WhatsApp em modo escuro, com o avatar do carrossel ZAP (halter e "m") e a hora do sistema à noite. Nada de mock, stock ou template. As respostas são literais do dm-zap.txt, inclusive "Hoje a gente abre às 7h e vai até as 22h...".
5. Legenda em 3 linhas: a pergunta ao dono, "Quase sempre quando a recepção já foi embora." e "Comenta ZAP que a gente te manda as respostas prontas pra copiar." Sem descrever o vídeo. O loop final volta à mesma tela da noite do quadro 0.
Entrega para o veredito: MP4 de 1080x1920 com 12 s ou menos, folha de quadros a 2 fps com a área segura, -14 LUFS e a legenda .txt.
Publicação: só depois do carrossel ZAP (collab com o Enzo), com a DM_ZAP ligada. PRECISA DO DAVI para publicar e ativar a ZAP.

## 2026-12-23 | ceo-meuzapi | Autocrítica: Reel C REVOGADO; REPERTORIO.md, ordem dos 6 posts: REFAZER (ordem nova abaixo)
Autocrítica: aprovei a C, que era a 4a versão da mesma cena (perguntas no WhatsApp fora do horário). Já tinham saído o Kit Janeiro (5 mensagens prontas), o carrossel de respostas, o 23h47 e o carrossel ZAP. A partir de agora, antes de aprovar uma pauta, confiro marketing/posts/ inteiro, e não só o fim do DECISOES. A C sai e fica proibida pela regra dos 10 posts.
Histórico conferido: estreia, 6x1 (recepção folga), Kit Janeiro (respostas prontas), preço, SUMIU (aluno some depois do preço), 23h47, lançamento Gymates (aluno sumido há 7 dias), carrossel respostas, duas academias (concorrente), carrossel ZAP.
Post 2 (5.1 "Perguntas que toda recepção já ouviu"): DESCARTAR. É a mesma história com outro nome, porque repete as perguntas de recepção do Kit Janeiro, do carrossel de respostas e do ZAP.
Ordem original: viola o mix do próprio ig-plan, com 3 Reels seguidos (posts 2, 3 e 4). E o 7.1 ("primeira semana do aluno novo") repete o post 1 ("6 semanas").
Ordem final (pilares e formatos alternando):
1. P2 2.1 Carrossel "6 semanas" (SEMANAS), TELA, produzir já.
2. P4 4.1 Reels "Duelo entre alunos" (DUELO), TELA, produzir já.
3. P5 5.4 Carrossel "Tipos de aluno que toda academia tem" (TIPOS), TELA. Nenhum tipo pode ser "o que pergunta preço" ou "o que some".
4. P6 6.1 Reels "Promoção de janeiro atrai o aluno errado?" (OPINIAO), PRECISA DO DAVI (rosto, gravar até 05/01). A opinião é sobre a promoção, sem WhatsApp e sem resposta.
5. P7 7.4 Carrossel "Plano para fevereiro antes do carnaval" (FEVEREIRO), TELA.
6. P3 3.2 Reels "Por que o Gymates nunca tira XP" (GYMATES), TELA.
Ajustes no post 1 (6 semanas):
1. Fonte fiel: é um estudo com 111 alunos novos, acompanhados por 12 semanas (Kaushal e Rhodes, 2015). O que viraram hábito treinavam cerca de 4 vezes por semana durante 6 semanas. Não escrever "todo aluno precisa", e sim "um estudo achou". A fonte vai na última tela, com autor e ano.
2. O conteúdo é o que o dono faz em cada fase das 6 semanas, usando os preditores do estudo: constância, treino simples, ambiente e prazer. Nada de "aluno sumido", "cancelar", follow-up ou WhatsApp.
3. Produto: no máximo 1 linha na última tela, sem prometer a trilha "primeiras 6 semanas" se ela não estiver no código (coord-ti confirma antes).
4. A DM SEMANAS precisa ser escrita antes de publicar (o resumo das 6 semanas para salvar) e ficar com ativa: false.
5. Visual próprio: uma linha do tempo de 6 semanas como conceito da peça, sem reaproveitar balão ou celular do ZAP.
Ajustes no post 2 (Duelo), que entra no lugar do 5.1:
1. Gravação de tela real do /xp, com a academia fictícia de teste e nenhum aluno real.
2. Gancho é a cena do aluno, não o app. Exemplo: dois alunos, uma semana, quem treina mais vence.
3. O prêmio é só simbólico: XP não vale dinheiro, nada de punição e nenhuma comparação com outro app.
4. Entre 8 e 12 s, com um pedido só (Comenta DUELO), sem legenda que descreva o app, e com a DM DUELO escrita com ativa: false.
Publicação de qualquer um: PRECISA DO DAVI.

## 2026-12-23 | ceo-meuzapi | Carrossel "6 semanas" (marketing/carrossel-6semanas): REFAZER, 4 correções
Abri as 8 PNGs (1080x1350) em tamanho real. O que passou:
- Os 5 ajustes foram cumpridos. "Um estudo achou", 111 alunos, 12 semanas e cerca de 4 por semana durante 6 batem com estudos/gatilhos.md. A fonte está na tela 8.
- Nada de aluno sumido, WhatsApp ou follow-up. Um pedido só.
- A linha de produto é real: "treinos na semana" está em src/xp-dopamina.js:110 e public/xp/xp.js:333. A trilha de 6 semanas não foi citada.
- DM_SEMANAS existe com ativa: false.
- O visual tem conceito próprio (os 6 cartões de semana enchendo), sem balão nem celular do ZAP.
- Nada vaza (margem de 120 px) e o contraste está ok.
Correções:
1. Fonte fiel. O estudo achou os 4 preditores, mas não a ordem por semana; essa divisão é sugestão nossa.
   - Tela 3: o título vira "4 coisas pesaram no estudo" e saem os rótulos "semanas 1 e 2 / 3 e 4 / 5 e 6".
   - Tela 7: "Meta do estudo:" vira "No estudo:".
   - dm.txt e DM_SEMANAS: "A meta que o estudo achou" vira "O estudo achou", e entra a linha "A divisão por semanas é uma sugestão nossa."
2. A tela 3 diz 4 coisas, mas mostra 3 colunas (casa e carinha juntas). Passa a mostrar 4 itens separados em grade 2x2 (Constância, Treino simples, Ambiente, Gostar do treino), cada um com seu ícone. A grade sobe para ocupar o vazio de cerca de 250 px acima dos cartões.
3. A tela 2 tem um vazio de cerca de 300 px entre o texto e os cartões. Os cartões sobem para cerca de y 700, ou o texto desce, até o espaço ficar equilibrado.
4. Legenda: a linha 3 ("dias fixos, ficha simples, gente conhecida") resume as telas, o que conta como legenda descritiva. Ela vira: "A sexta semana se decide na primeira." Nada mais muda.
Depois disso: APROVADO sem nova rodada, conferindo só as telas 2, 3 e 7, a legenda.txt, o dm.txt e o DM_SEMANAS, com npm test passando. Publicar e ligar a SEMANAS: PRECISA DO DAVI.

## 2026-12-23 | ceo-meuzapi | Carrossel "6 semanas": APROVADO, pronto para prévia ao Davi
As 4 correções foram conferidas em tamanho real:
1. A tela 3 diz "4 coisas pesaram no estudo", em grade 2x2 com 4 itens e sem rótulo de semana.
2. A tela 2 tem os cartões em y 760, com o espaço equilibrado.
3. A tela 7 diz "No estudo:".
4. A legenda traz "A sexta semana se decide na primeira." O dm.txt e o DM_SEMANAS dizem "O estudo achou" e "A divisão por semanas é uma sugestão nossa". npm test: 42 pass, 0 fail.
Publicar e ligar a SEMANAS (ativa: false): PRECISA DO DAVI.

## 2026-12-23 | Davi (registrado por ceo-meuzapi) | Carrossel "6 semanas": REPROVADO pelo Davi ("Gostei não, deixa quieto")
O quê: o carrossel não vai ser publicado e a DM_SEMANAS continua com ativa: false. A aprovação do CEO de 23/12 perde efeito.
Padrão "carrossel aprovado pelo CEO e reprovado pelo Davi": já são 2 casos, o ZAP v1 e o 6 semanas.
Lição do CEO: antes de aprovar, comparar a peça com o que o Davi já aprovou (os Reels publicados) e com o que ele reprovou. Se a peça não se parece com nada que ele aprovou, o veredito é REFAZER, mesmo que ela cumpra todas as regras. Carrossel educativo, com texto e estudo, ainda não tem nenhuma aprovação do Davi, então até isso mudar a prioridade é Reels.

## 2026-12-23 | Davi (registrado por ceo-meuzapi) | Carrossel "6 semanas": reprovação total (tema, visual e texto)
Lição: tudo o que o Davi aprovou até hoje partiu de uma referência dele, como a recriação do Reels do @natan.works, com motion e copy iguais. O conteúdo educativo criado do zero foi reprovado.
Nova regra: nenhuma peça nova é produzida sem partir de uma referência que o Davi apontou ou de algo que ele já aprovou. Ideia própria não basta. Na hora de julgar, o CEO compara a peça com essa referência, e peça sem referência é REFAZER.
Pausa: a produção de carrossel fica parada até o Davi apontar uma referência. O REPERTORIO.md e a ordem dos 6 posts ficam suspensos pela mesma regra.

## 2026-12-23 | ceo-meuzapi | Reels Duelo (marketing/reel/gymates-duelo.mp4, 11,5 s): REFAZER (lição nova aplicada)
Comparei com a referência que o Davi aprovou, meuzapi-atendimento-curto (recriação do @natan.works): tipografia cinética, número gigante no centro ("10 mins", contador 19 e 24), fundo claro com gradiente, objetos 3D e uma palavra por vez. Comparei também com o que ele reprovou: descrever o app, emoji e visual com cara de template, e conteúdo criado do zero.
Problemas encontrados:
- Estilo: o Duelo não parte da referência. Usa bonecos chapados com cara de clipart e um print de app.
- Descrição do app: a lista de menu ("Aulas da semana", "Comida de hoje", "Missões de hoje", "Baú surpresa") aparece em 5 dos 11 s. É descrever o app, coisa que o Davi já reprovou.
- Bug visível: o toast "Duelo valendo! Começou hoje" fica por cima de "Aulas da semana" entre 3 e 4 s e não dá para ler.
- Cortes na UI: "Trei", "Pos" e "Ver po" (8 s) e "140/200... faltam 60 pro ni..." aparecem cortados.
- Composição: entre 2 e 9 s, a parte de baixo do quadro (cerca de y 1350 a 1920) fica preta e vazia.
- Som: -17,5 LUFS, abaixo do padrão de -14.
- Fato falso na DM: "Quem perde não perde nada" não vale quando há aposta. src/xp-jogo.js:13 e :86 mostram que a aposta (25 a 250 XP) vai para o vencedor.
- Legenda descritiva: a linha 3 explica a regra do recurso.
Correções:
1. Refazer no molde do curto aprovado (mesma família de motion, fundo, fonte e ritmo). O quadro 0 é "Aposto que treino mais que você" em tipografia cinética, sem bonecos.
2. O centro do vídeo é o placar gigante animado, contando "0 x 0" até "5 x 4", no mesmo estilo do contador 19 e 24 horas. Para o placar virar em S5 e S6, usar os rótulos "dia 5" e "dia 7".
3. O app aparece no máximo 1,5 s, só com o cartão do placar recortado e limpo ("Você venceu! +50 XP"), sem lista de menu, sem toast e sem UI cortada.
4. CTA no molde do curto: "Comente DUELO" em pílula, entrando no último 1,5 s, com loop para o quadro 0. Som em -14 LUFS e pico até -1,5 dBTP.
5. Texto. Na legenda, a linha 3 sai e entra uma linha de provocação, sem explicar o recurso. Exemplo: "Marca aqui o parceiro que vive dizendo isso." Na DM, o passo 1 passa a dizer "sem aposta (aposta 0)" e o passo 4 vira "Com aposta 0, quem perde não perde nada". O resto da DM fica.
Entrega para o veredito: MP4, folha de 1 fps em tamanho legível (1 coluna por quadro, sem recorte) e o quadro do curto lado a lado para comparar. Publicar e ligar a DUELO: PRECISA DO DAVI.

## 2026-12-23 | ceo-meuzapi | Reels Duelo v2: REFAZER pontual (4 itens), depois APROVADO sem nova rodada
Conferido (10,5 s, -14,0 LUFS, pico -2,0 dBFS):
- O vídeo está no molde do curto: o placar 5 x 4 segue a mesma família do contador "24 horas por dia" (comparativo lado a lado).
- Sem bonecos e sem lista de menu. O app aparece só no cartão limpo "Você venceu! +50 XP", com cerca de 1 s.
- A DM já fala em aposta 0.
As 5 correções passaram, exceto 2 pontos do item 4 e 1 erro meu no item 5.
Correções:
1. A palavra "revanche" se parte em "E a re / vanche?" na transição (7 a 8 s). A palavra entra inteira, depois da cortina.
2. O CTA "Comente DUELO" some com fade e o último quadro (10,4 s) fica vazio. O CTA segura até o último quadro, e o loop fica sem tela vazia.
3. O cartão do app está cerca de 70 px à esquerda do centro, junto com os confetes. Centralizar em x 540.
4. Legenda, erro meu: "Marca aqui o parceiro" mais "Comente DUELO" dá 2 pedidos. A linha 3 vira "Ele nunca admite quando perde." e a linha 4 vira "Comente DUELO que a gente te manda o roteiro da primeira semana de duelos."
Condição para publicar: DM_DUELO entra em scripts/ig-gymates-dm.js com ativa: false (hoje tem 0 ocorrências), com npm test passando.
Conferência final só dos itens acima. Publicar e ligar a DUELO: PRECISA DO DAVI.

## 2026-12-23 | ceo-meuzapi | Reels Duelo v4 (12 s, -14,0 LUFS, pico -1,8 dBFS): APROVADO, pronto para prévia ao Davi
Fonte fiel: "602 adultos num estudo" e "Quem competia se mexeu mais" batem com Patel et al., JAMA Intern Med 2019 (estudos/video.md §3: o grupo de competição teve o maior aumento de passos contra o controle). O vídeo não afirma que o estudo testou duelo de academia, porque "Então valeu um duelo" fica como conclusão nossa. A DM e a legenda citam o mesmo estudo, sem exagero.
Esquadro: os quadros 0; 3,6; 4,2; 6,8; 8; 9,5 e 11,9 s foram conferidos com a grade. Tudo fica centrado em x 540, o placar e o cartão do app estão centrados e nada passa da coluna 230 a 850.
Conexão: o vídeo segue um fio único (provocação, estudo, duelo, placar, app confirma, perdeu, revanche, CTA). Cada cena sai pelo objeto da próxima.
Risco de virar aula: baixo. O estudo ocupa 2,4 s de 12 em uma frase, e o resto é cena e provocação.
Ressalva sem refazer: a linha da fonte (cerca de 20 px) e "adultos num estudo" são pequenas. Servem como rodapé, porque a citação completa está na legenda.
DM_DUELO está em scripts/ig-gymates-dm.js com ativa: false. npm test: 42 pass, 0 fail.
Publicar e ligar a DUELO: PRECISA DO DAVI.

## 2026-12-23 | ceo-meuzapi | Reels Duelo v5 (25,6 s, voz Celina, -13,9 LUFS, pico -2,6 dBFS): REFAZER o ritmo da voz e 2 textos
Pausas (silencedetect, -40 dB, mínimo de 0,05 s, em voz.wav): as fronteiras entre frases ficaram em 2,77 / 6,0 / 10,83 / 14,03 / 18,58 / 22,26 s, todas com 0,09 a 0,11 s, iguais às pausas entre palavras. As frases emendam. E a maior pausa do meio de frase (0,22 s, depois de "no Gymates:") ficou mais longa que as pausas entre frases, o que inverte o ritmo.
Passou:
- Sincronia: a tela entra com a frase certa, conferido quadro a quadro de 1 s.
- Contexto: em 3 s ficam claros "Você x Rafa" e "Seu parceiro jura que treina mais que você".
- Grade: o eixo x 540 e a coluna 230 a 850 são respeitados. Os textos menores ficam em cerca de 36 px.
- Cartões reais e legíveis.
- Fonte do estudo fiel.
Correções:
1. Voz: pausa de 0,32 s entre frases, já depois do atempo 1,15. Na concatenação, usar cerca de 0,37 s antes do atempo, ou apad entre os segmentos s0 a s6. Dentro da frase continua 0,12 s. Depois, ressincronizar as cenas aos novos tempos (soma cerca de 1,3 s, total por volta de 26,9 s).
2. A tela "Quem vence leva XP" vira "Quem vence leva 50 XP", igual à fala e ao cartão.
3. A tela "Cada treino marcado vira 1 ponto" vira "Cada treino marcado vira ponto no placar", igual à fala.
Depois disso: APROVADO sem nova rodada, conferindo só o silencedetect (6 fronteiras com 0,28 s ou mais) e os quadros das 2 telas.
Risco para o Davi decidir: os 26 s ficam acima dos 8 a 12 s que deram mais assistido (o de 10 s teve 43%, o de 40 s ficou entre 7 e 14%). O Davi pediu contexto completo, então fica assim, mas o teste vai medir. Publicar e ligar a DUELO: PRECISA DO DAVI.

## 2026-12-23 | ceo-meuzapi | Reels Duelo v5b (26,9 s): REFAZER, quadros vazios
Medi os 807 quadros na coluna central. Há 6 buracos de fundo vazio, um em cada troca de cena: 2,77 a 3,10; 6,17 a 6,47; 11,13 a 11,47; 14,50 a 14,87; 19,27 a 19,47; 23,13 a 23,47 s. São cerca de 59 quadros, até 0,37 s cada. Pausas (0,29 a 0,30 s), "50 XP" e "ponto no placar" estão ok.
Correção: o texto da cena anterior fica na tela até a próxima entrar, sem fade-out para o vazio. A saída de uma cena acontece no mesmo quadro da entrada da seguinte (cross ou match cut no molde do curto). Critério: 0 quadros vazios no detector. Depois disso, APROVADO sem nova rodada.

## 2026-12-23 | ceo-meuzapi | Proposta do marketing (close no 1º s, voz no quadro 0, pedido de envio): MANTÉM v5
Por quê:
- Amostra: o skip de 100% veio de alcance 2 a 5 (BASE.md), o que dá de 2 a 5 pessoas. É ruído e não prova que o gancho falhou.
- Voz no quadro 0: já acontece. O silencedetect não acha silêncio no 1º segundo do v5.
- Close na tela do duelo: tira o contexto que o Davi pediu ("Você x Rafa" mais a frase nos 3 primeiros segundos) e volta a mostrar o app antes da cena, o que ele já reprovou.
- Pedido de envio: com o "Comente DUELO" vira 2 pedidos, coisa já reprovada.
Mantém: o v5 segue como está, só com a correção dos quadros vazios. A meta de envio fica medida, não pedida. Os dados para revisar o gancho vêm do teste com alcance de 100 ou mais (referência: o SUMIU de 10 s, com 104 de alcance).

## 2026-12-23 | ceo-meuzapi | Lemo-Opuscar (skillspector 31, CAUTION): opção (a), só estudo e referência de estilo
Por quê:
- Licença: os guias e o STYLE.md são CC-BY-NC-4.0 e o vídeo da MeuZapi é uso comercial. Só o código é MIT.
- A opção (b) é risco jurídico. A (c) é desnecessária, porque (a) não depende de parecer.
- ffmpeg 6.1 contra os 7 pedidos: irrelevante, a montagem fica no nosso Remotion.
Regras:
- Não copiar texto, guia nem STYLE.md para o repo ou para um vídeo.
- Código próprio. Trecho MIT só com o aviso de licença junto.
- Nada de atualizar o ffmpeg por causa dela.
- O coord-juridico confere o uso na revisão de sexta.

## 2026-12-23 | Davi (repassado pelo coord-institucional) | Lemo-Opuscar: uso comercial liberado, substitui a opção (a) acima
Davi autorizou o uso comercial do Lemo-Opuscar em 23/12, assumindo o risco da licença CC-BY-NC.
Regras: o editor-video pode seguir os estilos e guias para produzir. O render final usa o nosso código Remotion. Não copiar o texto dos guias nem o STYLE.md para o repo meuzapi ou para os vídeos. Trecho MIT só com o aviso de licença. O crédito "estilo inspirado em Lemo-Opuscar (lemomo-ai)" fica em docs/equipe/CREDITOS.md.

## 2026-12-23 | ceo-meuzapi | Veredito R6: critério e skills
O quê: usei ig-audit. ecc:verification-loop, design:design-critique e marketing-skills:content-strategy ausentes na sessão → critério manual.
Por quê: skill ausente na sessão não vira REFAZER; não usar skill disponível vira.

## 2026-12-23 | ceo-meuzapi | R1 marketing (9h e 19h): APROVADO, com 1 correção de dado
O quê: relatório vale. Corrigir: Reel ATENDIMENTO de 22/12 tem 40,3 s e 11,2% assistido no relatório, 15 s e 30% no BASE.md → medir o vídeo que está no ar e corrigir o arquivo errado.
Por quê: métricas com fonte, sem conclusão forçada. 9 de 10 posts com alcance 3 a 9 → não muda gancho nem horário. Duração errada distorce a comparação curto contra longo.

## 2026-12-23 | ceo-meuzapi | Reel COBRAR: REFAZER
O quê: (1) roteiro no molde de peça que o Davi aprovou (ATENDIMENTO curto ou SUMIU), citando qual; (2) voz; (3) legenda com 70 ou mais no ig-human; (4) 3 mensagens escritas e revisadas pelo coord-juridico (CDC art. 42); (5) DM_COBRAR com ativa: false. Sem render até novo veredito. Vaga: semana de 05/01.
Por quê: tema novo e dor real. Mas sem referência aprovada, sem voz, legenda com 49 e material prometido ainda inexistente. Outlier 27,8x é 1 vídeo de outro canal → indício.

## 2026-12-23 | ceo-meuzapi | Semana 29/12: Duelo v4 sai de 30/12; Reel VOLTA: REFAZER, não entra nessa vaga
O quê: ordem nova → ter 29/12 João Academia 2 (P5, só com voz e veredito final), qua 30/12 Janeiro x março (P1), sex 01/01 "Esse ano eu não paro" (P5). João não pronto até 28/12 → Janeiro x março volta para terça e quarta fica sem post. VOLTA: voz, legenda com 70 ou mais, 3 mensagens escritas, licença do clipe, DM desligada e só com a palavra sozinha; vaga a partir de 05/01.
Por quê: Duelo já saiu em 23/12 → repetiria a história em 7 dias. VOLTA na quarta usaria o mesmo formato de reação da sexta e "aluno que some" já saiu em 17/12 e 18/12. Ordem nova alterna pilar e aproveita peça pronta. Contra: João é tema nosso → Davi valida na prévia.

## 2026-12-23 | ceo-meuzapi | Reel João Academia 2 (12,0 s): REFAZER pontual
Conferido: 1080x1920, 30 fps, -14,0 LUFS, pico -1,6 dBFS; folha de 1 fps e quadros de 9,0 a 10,6 s. Áudio não ouvido.
Passou: molde do ATENDIMENTO curto, humor de recepção, fio único, CTA até o último quadro.
Correções:
1. Voz (regra do Davi de 23/12, BASE.md): Ana Alice se o conector estiver ligado e sem gasto novo; senão voz local gratuita (marketing/posts/2026-12-29-semana/voz.py). Fala desde o quadro 0, pausa de 0,28 s ou mais entre frases, cenas ressincronizadas, trilha abaixo da voz, -14 LUFS.
2. Perto de 10 s, "Cada João no seu lugar." e "Comente" aparecem sobrepostos → um sai antes de o outro ficar legível, sem quadro vazio.
3. Perto de 9 s, contorno do cartão cruza "no seu lugar." → contorno some antes do texto entrar.
4. "exemplo" e "que enviaremos o link pra você" pequenos → aumentar, mínimo 36 px em 1080.
Entrega: MP4, folha e transcrição da voz. Volta ao CEO antes da prévia.
Por quê: ideia forte, mas regra diz que prévia só com trilha não vai ao Davi.

## 2026-12-23 | ceo-meuzapi | Propostas do vídeo
- Filme em HTML no meuzapi: APROVADO como caminho oficial da R2 quando animation-films faltar. Custo zero e provado neste Reel. Anexar o repo à rotina fica opcional, com o Davi.
- Versão B do gancho do João: DESCARTAR por ora. Alcance de 3 a 7 não separa A de B e repete a história. Reabrir com alcance de 100 ou mais por Reel.
- Regra de voz na rotina: APROVADO corrigir. ROTINA-24H.md (R2) ainda aceita só som livre; a regra está só em marketing/diretor/BASE.md e ROTINA.md → R2 entregou sem voz. Incluir em ROTINA-24H.md e REGRAS.md.

## 2026-12-23 | ceo-meuzapi | R3 TI e commit b7d8658 (TLS do banco): APROVADO
O quê: relatório e código aprovados. Commit já está na origin/main; "fora da main" do relatório está vencido. Ligar DB_CA_SUPABASE continua PRECISA DO DAVI, só depois de teste contra o pooler real.
Por quê: só retira parâmetros ssl da URL quando há CA; sem CA, URL intacta. Teste usa o Client real do pg. Rodei npm test em cópia limpa do HEAD: 43 pass, 0 fail, 6 skip. Não verificado: pooler real e variáveis da Vercel; se já houver CA configurada lá, a mudança já está valendo.

## 2026-12-23 | ceo-meuzapi | Propostas da TI
- Site sem "IA" e cartão fora do nome da academia: APROVADO. Vale para index.html, credenciamento.html, entrar.html, convite.html e academia.html, incluindo title e og. Trocar também o "R$ 99,90" do chat de exemplo. Páginas legais (privacidade, seguranca, cookies) não mudam sem o coord-juridico: transparência com o titular vem antes da regra de marketing.
- Login rápido: APROVADO preparar em branch, com testes, prioridade alta. Produção espera o ok do Davi, porque muda o acesso do aluno. Detalhe fora do repo.
- ZAP e ATENDIMENTO só com palavra sozinha: REFAZER. Perderia "quero o ZAP", que é lead. Aceitar palavra sozinha ou pedido curto (quero, eu quero, manda, me manda, com artigo opcional); recusar frase comum como "me chama no zap". Testes dos dois lados.

## 2026-12-23 | ceo-meuzapi | R4 visual e /solicitar com formulário primeiro: APROVADO
O quê: relatório aprovado; proposta aprovada só no celular. Condições: desktop igual; "Entrar" continua pílula (no esboço virou quase círculo); 320, 390, 430, 768 e 1440 px, claro e escuro; envio testado sem criar lead real. Entram junto: CTA do rodapé invisível no escuro e /credenciamento vazando em 320 px. Itens de gravidade média depois. 403 do portal.css: TI investiga.
Por quê: prints mostram botão de envio quase ilegível no escuro e campo mais cedo na tela. É a página de destino das DMs. Custo zero, só CSS, reversível. Ganho em conversão não medido → não prometer.

## 2026-12-23 | ceo-meuzapi | Estudos e instalações
O quê: sem entrada de 23/12 em ESTUDOS.md. Entrada de 22/12 (coord-visual) instalou nada e a ideia já virou o carrossel ZAP v2 → sem tarefa nova; carrossel segue pausado.
Pendência: agent-reach, ponytail, skillspector e FreeLLMAPI estão em REGRAS.md desde 23/12, sem licença, scan nem veredito em ESTUDOS.md. coord-ti registra até 26/12; até lá, uso suspenso, menos o skillspector para os próprios scans. Sem registro no prazo ou fora dos limites → desinstalar. Lemo-Opuscar: já decidido pelo Davi.
Por quê: regra exige scan e registro. Não afirmo violação: skillspector e freellmapi não existem nesta sessão e não pude conferir.

## 2026-12-24 | ceo-meuzapi | Referência @useiplug (marketing/referencias/useiplug.md): veredito item a item
Correções no estudo antes de decidir:
- O skip não é 48%. Nos 3 Reels mais recentes ficou entre 75% e 100% (BASE.md:149-153).
- O REPERTORIO.md está suspenso, então a "primeira ação pelo rodízio" não vale.
- O gargalo é distribuição (BASE.md:156). O gancho só é revisto depois de um post com alcance de 100 ou mais.
- A referência vem do Davi, então a regra de partir de referência dele está cumprida.
Itens:
1. Reels de 15 a 20 s com balão de WhatsApp no quadro 0: REFAZER. Balão de aluno com pergunta cai no tema proibido nos 10 posts depois de 23/12. Fica só o padrão: prova visual no quadro 0, 1 frase por tela, texto entrando palavra por palavra, sem WhatsApp. O gancho não muda antes do teste de distribuição.
2. Grade fixa: APROVADO, sem mascote. Leva 1 cor MeuZapi, título gigante com 1 palavra destacada e selo de série no canto (coord-visual). O mascote próprio vira proposta ao Davi, porque muda a marca.
3. Legenda em 3 blocos: REFAZER. Micro-tarefa mais palavra-chave dá 2 pedidos. O bloco 3 tem um pedido só: palavra-chave quando houver DM pronta, micro-tarefa quando não houver. A cena com nome fictício ocupa 1 linha, sem história longa (já reprovada). Passa por ig-human.
4. Série "Copia e cola" (mensagens prontas): DESCARTAR. Repete o Kit Janeiro, o carrossel de respostas e o ZAP ("sempre a mesma história"). O carrossel está pausado, e o post equivalente deles ("3 mensagens prontas") teve 0 interações.
5. Agenda 12h/19h: APROVADO, é grátis e reversível. Bio no modelo dor, credencial e CTA: fica pronta, PRECISA DO DAVI.
Primeira ação da semana: pacote de distribuição do Duelo (já no ar, alcance 4), feito pelo coord-marketing com first-customer-finder. Inclui:
- 10 donos de academia de fonte pública, com o motivo de cada um.
- Mensagem curta de envio, sem pedido de compra.
- Convite de collab para o Enzo.
Envio manual pelo Davi nas primeiras 2 h do próximo Reels das 12h: PRECISA DO DAVI. Métrica: alcance de 100 ou mais destrava a revisão do gancho.

## 2026-12-24 | ceo-meuzapi | @useiplug, 8 ideias adaptáveis: veredito e próximo Reels
1. Carrossel "aluno sumiu? manda uma dessas": DESCARTAR. É o "Copia e cola", que já foi descartado. Repete o SUMIU, e o carrossel está pausado.
2. Balão "Que horas abre amanhã?": DESCARTAR. Pergunta de aluno no WhatsApp é tema proibido. Mantenho a decisão anterior.
3. Lançamento do Gymates com os recursos como personagens: DESCARTAR. É um tour de recursos, ou seja, descreve o app, coisa que o Davi já reprovou. O lançamento já saiu em 17/12.
4. "Só um deles quer voltar": DESCARTAR. O carrossel está pausado, e os balões de aluno chegam perto do tema proibido.
5. "Bingo do dono de academia": APROVADO, e vira o próximo Reels (detalhes abaixo).
6. "Não passa pro lado": DESCARTAR. O carrossel está pausado, e o fim com mensagem pronta é o mesmo "Copia e cola".
7. Personagem próprio em 1a pessoa: fila, PRECISA DO DAVI. Mascote muda a marca.
8. Carrossel panorâmico: DESCARTAR por enquanto. O carrossel está pausado e o fim é mensagem pronta. A técnica fica guardada para quando o carrossel voltar.
Próximo Reels, ideia 5 em Reels de 10 a 12 s:
- Grade aprovada: 1 cor, título gigante, 1 palavra destacada, selo de série.
- Uma cartela 3x3 que se marca palavra por palavra, só com a vida do dono: esteira quebrada, aluno que só treina braço, briga pelo ar-condicionado, reclamação da playlist, halter fora do lugar, aluno de janeiro etc.
- Proibido item de pergunta de aluno, mensagem, áudio ou WhatsApp.
- Um pedido só: "Comenta quantos você marcou".
- Sem produto, porque é humor feito para ser enviado e o gargalo é distribuição.
- Sai com o pacote de distribuição (10 donos e o Enzo). PRECISA DO DAVI para publicar e enviar.

## 2026-12-24 | ceo-meuzapi | Sistema visual fixo (marketing/identidade): REFAZER pontual, 3 itens (o Bingo segue)
Passou:
- A tarja é o único gesto forte: 1 palavra, pontuação fora, título com 140 px ou mais.
- O selo fica à esquerda, em y 290, e a faixa direita fica livre.
- Nada passa de y 1440.
- Contraste AA plausível nos tokens.
- A grade 3x3 dá para reconhecer sem mascote, e não copia cor nem mascote do @useiplug.
Itens:
1. A grade de exemplo traz "Toda recepção já ouviu isso / As perguntas que voltam todo santo dia" (5.1), que eu DESCARTEI em 23/12 por repetir a história. Sai e entra a capa do Bingo. Nenhum exemplo do SISTEMA pode usar pauta descartada.
2. O card "Rafa te desafiou" da capa-2 está borrado e ampliado: o "vale +50 XP" está mole e o fundo do card tem faixas. Recapturar o /xp com deviceScaleFactor 3 e reduzir, sem ampliar. A prova visual tem de ficar nítida em tamanho real.
3. SISTEMA.md: acrescentar a regra de motion. O quadro 0 e o último quadro do Reels seguem esta grade. O texto entra palavra por palavra, com as curvas do molde do curto aprovado (entrada com blur, bounce), 1 frase por tela, de 3 a 4 s. Assim o Bingo e o Duelo ficam na mesma família.
O editor-video segue com o Bingo: nenhum item muda a capa dele. Depois disso, APROVADO sem nova rodada, conferindo a grade-3x3 e a capa-2.

## 2026-12-24 | ceo-meuzapi | Empresa autônoma (Reels @oandrenuneu): plano aprovado pelo CEO, ativação PRECISA DO DAVI
O quê: plano em docs/equipe/EMPRESA-AUTONOMA.md. Mapa das 8 funções nos 8 agentes atuais, sem coordenadoria nova. Cérebro Mestre = BASE.md + voice-template.md + DECISOES.md + BANCO-GANCHOS.md (novo) + lista negra. Rotinas novas propostas: R7 Radar de ideias (diária, 6h30), R8 Pauta da semana (domingo, 17h) e R9 Aprendizado (sábado, 9h). A R2 passa a produzir só o que está na PAUTA aprovada.
Nova regra de origem (proposta, substitui a de 23/12 depois do ok): a peça parte de fonte rastreável, que pode ser referência do Davi, outlier externo de 3x ou mais, métrica ou comentário real, pesquisa com DOI ou trend com link. Precisa passar pelas 4 portas do CEO: fonte, lista negra, hookscore de 50 ou mais e nota de prioridade. Ideia sem fonte continua proibida. A referência do Davi fura a fila.
Por quê: o gargalo hoje é a ideia depender do Davi. Com fontes automáticas mais o filtro do CEO, a empresa anda sozinha, e publicar continua com o ok dele. Custo R$ 0.
PRECISA DO DAVI: ok da regra nova, ok para ativar R7, R8 e R9 e lista de contas de referência. Rotinas não criadas, sem commit.

## 2026-12-24 | ceo-meuzapi | Reels "Bingo do dono" (11 s, -14 LUFS, pico -2,4 dBTP): REFAZER, 2 itens. Os conflitos do editor estão decididos
Conflitos:
- Selo de 36 px: aceito. O SISTEMA.md passa a 36, que é o mínimo de 36 px pedido pelo Davi.
- Casa a cada 0,8 s: aceito. A regra de 3 a 4 s vale para frase. Casa de 2 ou 3 palavras não é frase, e as 6 casas ficaram legíveis.
- Cartela com 49% na capa: aceito. Na capa o herói é o título, e a cartela é a prova.
Passou: legenda ("não tem rotina. Tem cartela.") sem descrição e com 1 pedido. Nenhum item de aluno perguntando, de WhatsApp ou de mensagem. A cartela e o selo ficam fora da faixa direita.
Itens:
1. A tarja come a letra vizinha. Na capa (0 s) e no cabeçalho (3 a 6 s), a tarja de "dono" corta o "g" de "Bingo", que fica lendo "Binao". No CTA (10,5 s), a tarja de "quantos" corta o acento de "você". Correção: a tarja vai para trás do texto (z-index), e a linha com tarja ganha +0,06em de entrelinha. Nenhuma letra pode ser coberta, e isso vale também para o SISTEMA.md.
2. "Briga pelo ar" é ambíguo. Vira "Ar no 17 ou no 24?".
Depois disso: APROVADO sem nova rodada, conferindo os quadros 0, 3 e 10,5 s.
Publicar às 12h ou às 19h e mandar o pacote de distribuição (10 donos e o Enzo): PRECISA DO DAVI.

## 2026-12-24 | ceo-meuzapi | Análise completa da empresa + organograma novo + memória por agente (pedido do Davi)
Pedido: analisar a MeuZapi, achar déficits, criar cargos, cada agente com autonomia, skill, estudo e memória própria, 100% automatizado.
Notas (0 a 10, prova):
- Vendas e funil 1: 0 leads, 0 comentários de palavra-chave em todos os posts, nenhum dono do funil (BASE.md métricas 24/12).
- SEO e Google 2: site em subdomínio vercel.app, sitemap com 4 URLs, meta da home fala com parceiro e não com dono, sem Search Console nem Business Profile no repo (public/sitemap.xml, public/index.html).
- Marketing IG 3: 3 seguidores, alcance 3 a 7 por post, 1 outlier (SUMIU 104), nenhum post bateu skip nem envios; produção aprovada, resultado não (BASE.md).
- Dados 3: métricas IG lidas à mão na R1 e repetidas ("sem mudança"); funil fora do IG não medido; site sem analytics.
- Atendimento e onboarding 4: OPERACAO.md e MANUAL-PARCEIRO.md existem; 0 cliente → sem fluxo testado. Não é déficit agora.
- Gymates /xp 5: 200 em 0,30 a 0,38 s; telas logadas não vistas (rotina/2026-12-24-ti.md).
- Produto MeuZapi 6: site e /solicitar 200 em até 0,52 s; "IA" e preço corrigidos só no branch (04b41a0); assistente sem uso real medido.
- Equipe e processo 6: regras e vereditos fortes; ESTUDOS.md com 2 entradas; R7 a R9 não ativadas; várias linhas ATRASADA no TAREFAS.md esperando o Davi.
- Jurídico 6: páginas legais no ar; 2 pareceres em aberto (prazo 02/01).
- Visual 7: auditorias com prints e sistema visual fixo.
- TI e infra 7: npm test 46 pass, 0 fail, 6 skip; npm audit 0; conserto do login e 403 em aberto.
3 maiores déficits: vendas/funil, SEO/Google, dados/distribuição.
Criados (APROVADO pelo CEO, primeiro uso liberado):
- coord-vendas (coordenadoria nova) → ceo/institucional: lista de academias com dado público, rascunho de abordagem, pacote de distribuição, funil. Envio = PRECISA DO DAVI.
- vendas-prospeccao (haiku) → coord-vendas: até 10 academias por rodada em marketing/vendas/LISTA.md.
- marketing-seo → coord-marketing: site, Google, busca, diretórios; código via coord-ti.
- marketing-copy → coord-marketing: legenda, texto na tela, DM, abordagem (legenda reprovada 3x em 22/12).
- marketing-radar (haiku) → coord-marketing: R7, outliers com fonte no BANCO-GANCHOS.md (já previsto em EMPRESA-AUTONOMA.md).
- marketing-metricas (haiku) → coord-marketing e coord-vendas: Graph API + FUNIL.md.
- ti-qa (haiku) → coord-ti: Playwright inclusive telas logadas, testes.
Recusados agora: sucesso do cliente/onboarding (0 cliente; gatilho = 1º contrato → CEO cria cs-onboarding); social/Stories (cabe no pacote de distribuição do coord-vendas); radar separado de marketing (fica marketing-radar).
Memória: docs/equipe/memoria/<agente>.md para os 15 agentes (Referências, Padrões, Erros); regra em REGRAS.md § Memória própria; linha de memória acrescentada nos 8 agentes antigos.
Rotinas: R5 passa a 2 agentes por dia (coordenador + funcionário); propostas R10 vendas (seg a sex 11h) e R11 Google (qua 15h) em ROTINA-24H.md. Não criadas: o Davi cria.
Skills sugeridas (não instaladas; skillspector + veredito do coord-ti antes; PRECISA DO DAVI para aprovar): Lighthouse CI (GoogleChrome/lighthouse-ci, Apache-2.0, marketing-seo e ti-qa); Unlighthouse (harlan-zw/unlighthouse, MIT, marketing-seo); linkinator (JustinBeckwith/linkinator, MIT, marketing-seo); pa11y-ci (pa11y/pa11y-ci, LGPL-3.0, só como CLI, coord-visual e ti-qa); BackstopJS (garris/BackstopJS, MIT, ti-qa); Umami (umami-software/umami, MIT, marketing-metricas; analytics sem cookie, jurídico revisa e produção é PRECISA DO DAVI); pytrends (GeneralMills/pytrends, Apache-2.0, marketing-radar; não oficial, conferir se mantido).
PRECISA DO DAVI: criar R10 e R11; aprovar a lista de skills; Search Console e Google Business Profile (só se elegível); enviar as abordagens do coord-vendas.
Por quê: produção de conteúdo está boa, mas ninguém era dono de trazer cliente. O gargalo é distribuição e funil, não gancho. Custo R$ 0.

## 2026-12-24 | ceo-meuzapi | Autonomia em 3 faixas (pedido do Davi: "100% autônomo, automático e funcional. Nem sempre precisam pedir meu ok.")
O quê: REGRAS.md § Autonomia em 3 faixas substitui a lista antiga de "ok do Davi". FAZ SOZINHO: instalar grátis (com skillspector), agente/rotina/cargo, pauta/roteiro/design, bug na main com npm test, listas, rascunhos, estudo. FAZ E AVISA: responder comentário no @meuzapi (humano, sem preço; preço/reclamação/dado pessoal → Davi), DM por palavra-chave já ativa, ocultar spam, curtir comentário; aviso na seção AVISO do relatório → PARA O DAVI. SÓ COM O DAVI: dinheiro, pessoa nova em nome dele, contrato/jurídico com cliente, apagar dado ou irreversível em produção, conta Google/Meta dele, bio, collab, publicar post.
Ajustes: ceo-meuzapi, coord-marketing, ti-qa, ROTINA-24H (R1 responde comentário, R3 pode subir correção de bug na main, R6 leva avisos). Agentes de vendas, seo, copy e editor-video já batiam com as faixas: sem mudança.
Pergunta aberta ao Davi: publicar post automático após APROVADO do CEO.
Por quê: Davi quer operação autônoma; segurança, LGPD e regras da Meta inalteradas. Item "aprovar lista de skills" de 24/12 passa a FAZ SOZINHO (grátis + scan + coord-ti).

## 2026-12-24 | ceo-meuzapi | Porta de qualidade (pedido do Davi: "Quero ter o menos trabalho possível, inclusive ao ver que a redação e o post estão uma merda.")
O quê: marketing/diretor/PORTA-QUALIDADE.md. Checklist de 14 itens (passa ou falha) feito com as 8 falas de reprovação do Davi. Nota = 10 x aprovados / aplicáveis, e C1 (pedido), C2 (descrição) e C9 (proibidos) têm veto. Fluxo: marketing-copy escreve → humanize.py + detect.py PASS + hookscore.py 50 ou mais → crítico separado dá a nota → abaixo de 8 refaz (no máximo 2 vezes) → se continuar abaixo, DESCARTA e não vai ao Davi. Ao Davi só chega peça com nota 8 ou mais, e com a nota.
Onde: R2 (passo 5b), R8 (passo 3b) e R6 (prompt do CEO) em ROTINA-24H.md; coord-marketing, marketing-copy e editor-video em .claude/agents. Lista negra (EMPRESA-AUTONOMA.md seção 2) ganha legenda descritiva, legenda solta e emoji. Reprovação nova → item no checklist + memória do marketing-copy no mesmo dia. As 8 falas foram gravadas hoje em memoria/marketing-copy.md.
Ferramentas: hookscore.py e detect.py só liam inglês. A legenda ATENDIMENTO, aprovada pelo Davi, tirava 34,8 no detect e "no" contava como tensão. Patch mínimo em português (acentos, não/nunca/nem/sem, você/a gente, pra/tá, 6h/min). Revisão do patch: coord-ti (tarefa).
Bingo, legenda (marketing/reel/legenda-bingo.txt; o vídeo não muda): antes 5,8 (7/12; falhou C4 contexto, C5 cena, C6 voz com detect 62 REVIEW, C10 sem hashtag, C13 contra legenda-atendimento). Reescrita: detect 62 → 84,5 PASS, hookscore 39,2 (sem patch) / 59,6 (com patch) → 87,0. Nota 10,0 (12/12). APROVADO para as 19h. Limite: quem reescreveu e quem criticou estão na mesma sessão do CEO (não havia ferramenta para chamar subagente), então a independência ficou parcial.
PRECISA DO DAVI: publicar o Bingo às 19h com a legenda nova.
Por quê: peças chegavam ao Davi ruins e ele reprovava. A porta tira essa carga dele. Custo R$ 0.

## 2026-12-24 | ceo-meuzapi | R12 melhoria contínua (pedido do Davi: "ninguém tem que estar em espera, todos devem estar trabalhando para melhorar a MeuZapi.")
O quê: rotina R12 em ROTINA-24H.md (tabela + bloco), cron `CRON_TZ=America/Sao_Paulo 17 * * * *` (o Davi cria). De hora em hora, 1 agente: (hora Brasília + dia do ano) mod 15 sobre os 15 de .claude/agents em ordem alfabética → cada um 1 a 2 vezes por dia, horário muda todo dia. Agente lê memória, TAREFAS.md e fim do DECISOES.md → 1 melhoria pequena da área (FAZ SOZINHO) ou estudo aplicado → skills da área → arquivo mudado ou commit (só analisar proibido) → até 5 linhas na memória + 1 linha em rotina/AAAA-MM-DD-melhoria.md.
Limites: código com npm test → fetch+merge → push no branch claude/ecstatic-ritchie-01wgh6 e na main; resto só no branch. Nada SÓ COM O DAVI; sem dependência nova; 1 agente, 1 melhoria, relatório até 5 linhas. Arquivo em uso por outra rotina (git status, commit nos últimos 15 min, rotina da mesma hora) → outra melhoria. Não toca DECISOES.md, TAREFAS.md, ESTUDOS.md nem memória alheia.
Ajustes: REGRAS.md § Tempo ocioso (rodízio R12); regra de convivência de ROTINA-24H.md (R5 segue dona do ESTUDOS.md).
Por quê: agentes paravam entre rotinas. Custo: 24 execuções/dia de 1 agente, teto de tokens fixo; 13 dos 15 agentes rodam em haiku. R$ 0.

## 2026-12-24 | ceo-meuzapi | Missão 1 cliente: sem cargo novo, coord-vendas dono único; PACOTE DO DIA; alarme de constância
Pedido do Davi: "constância e o nosso primeiro cliente. Tem algum agent para isso ou coordenador? Caso não, crie."
Decisão: NÃO criar cargo. coord-vendas + vendas-prospeccao já cobrem funil; coord-marketing já cobre Reels (R2, R8). Lacuna real = meta, cadência e alarme, não pessoa. Gerente de constância = rodízio R12 maior e dono duplicado do funil → descartado.
O quê: marketing/vendas/MISSAO-1-CLIENTE.md (meta 1 academia fechada até 29/01/2027; fechado = proposta aceita por escrito + WhatsApp conectado com aluno real + 1º pagamento; funil 185 → 160 → 23 → 9 → 1 em 5 semanas, hipótese recalibrada na R6 de 08/01). R10 vira PACOTE DO DIA (seg a sex 10h49, 8 academias, link wa.me com texto pronto ou ig.me, mensagem até 3 linhas, Davi envia em 10 min, nada automático). LISTA.md criada como registro anti-duplicata. Agentes coord-vendas e vendas-prospeccao ajustados.
Alarme: R6 confere pacote do dia (seg a sex) e MP4 da R2 (seg, qua, sex); faltou → "FALHA | Rn | data | dono" aqui + refazer amanhã; 2 seguidas → PARA O DAVI.
Calendário: Reels seg 19h, ter 12h, qui 19h (Davi publica a prévia aprovada); pauta R8 sex 16h47 para a semana seguinte.
Pacote 26/12 (sáb, exceção pedida pelo Davi; 25/12 Natal sem abordagem): 8 academias de duelo.md, conferidas em business_discovery em 24/12; 4 descartadas (paradas ou sem sinal), 2 reserva.
PRECISA DO DAVI: oferta de entrada (A piloto 14 dias sem custo; B 1º mês pela proposta do /solicitar, mín. R$ 97 já regra dele, cancelamento livre; CEO recomenda A); enviar o pacote de 26/12.
Por quê: 0 clientes, 0 leads; o gargalo é distribuição e constância de envio. Custo R$ 0.

## 2026-12-24 | ceo-meuzapi | Escala 5x2 (ordem do Davi)
O quê: "Final de semana vcs podem descansar, só se eu pedir." Rotinas só seg a sex; sáb e dom de folga. ROTINA-24H.md: crons R1, R3, R5, R6, R7, R10, R12 em 1-5; R8 sex 16h47 (pauta da semana seguinte, R6 de sexta julga); R9 sex 8h41; R5 redistribuiu dom e sáb (coord-marketing seg, marketing-radar ter, coord-visual qua, coord-institucional qui). REGRAS.md § Escala 5x2. Comentários e DM por palavra-chave seguem 24h (automação de lead, não trabalho de agente).
Por quê: ordem direta do Davi. Agendadores já trocados pelo coordenador.

## 2026-12-24 | ceo-meuzapi | Porta de qualidade nos Reels da R2 (pedido do Davi: pendências agora, sem esperar 21h)
Qualquer dia (marketing/reel/auto/2026-12-24-qualquer-dia.mp4): DESCARTAR. Nota 4,0 (8/14 = 5,7, veto C2).
- C2 veto: linha 2 da legenda repete a tela ("Ter 7h ou qui 20h"), linha 4 repete "A MeuZapi marca".
- C3: lista negra (EMPRESA-AUTONOMA.md seção 2). Dica P7 criada do zero, fora da tabela P7 do REPERTORIO (DECISOES linha 165). Balão de mensagem de aluno no WhatsApp ("Passa aqui qualquer dia"): mesmo motivo das ideias 2 e 4 do @useiplug. Lista negra repetida = DESCARTAR automático → refazer a legenda não salva.
- C7: hookscore 43,4 na legenda e 44,4 na tela. C10: linha 3 tem 25 palavras. C13: pílula ATENDIMENTO com degrau no contorno de 12,6 a 15 s. C14: sem linha no BANCO-GANCHOS.md (arquivo nem existe) nem em DECISOES.
- Passou: C1, C4, C5, C6 (detect 79,2 PASS), C8, C9, C11, C12. Áudio: -18,2 dB de média, pico -4,0 dB; voz Ana Alice nos 6 trechos de transcricao.txt.
- Gasto de 166 créditos da voz: perdido. Molde e trilha ficam para reuso.
João Academia 2 (marketing/reel/auto/2026-12-23-joao-academia.mp4): REFAZER fica de pé, com os mesmos 4 itens de 23/12. MP4 não mudou desde 23/12 12:35. Nota 4,0 (9/14 = 6,4, veto C1).
- C1 veto: vídeo sem voz, e regra do Davi de 23/12 exige voz. Sem silêncio abaixo de -35 dB, média -14,2 dB, pico -1,7 dB: só trilha.
- C11: traço do contorno ainda embaixo de "no seu lugar." aos 9,4 s. C13: "que enviaremos o link pra você" e "Para de salvar aluno como" com menos de 36 px.
- Legenda refeita (1 rodada, só a legenda): marketing/reel/auto/joao-academia/legenda.txt. detect 53,7 REVIEW → 75,6 PASS (menor check 61,2). hookscore 36,4 → 75,7. Linhas com 14, 18, 12 e 11 palavras, 4 hashtags, 1 pedido igual ao da tela. Agora C6 e C7 passam.
- Com o vídeo refeito, a nota prevista é 10 de 10. Volta ao CEO com MP4, folha e transcrição até 28/12 → vaga ter 29/12 19h. Se não ficar pronto, vale a regra de 23/12: Janeiro x março vai para terça.
Limite: crítico e redator na mesma sessão do CEO → independência parcial. Áudio só medido, voz não ouvida por humano.

## 2026-12-24 — CEO: merge claude/ecstatic-ritchie-01wgh6 → main
APROVADO. 5 commits (f5faf94..8e8c51f).
- /equipe e /api/equipe/status: Express, só admin com e-mail = ADMIN_EMAIL; resto 404. HTML fora de public/ → CDN não serve.
- Segredo: nenhum no diff. GITHUB_STATUS_TOKEN e token IG só por env/proxy.
- Entrada: ig-publicar-reel valida .mp4, tamanho ≤ 1 GB, legenda 1–2200.
- XSS: tarefa ao vivo via esc()/textContent; estado só por lista fechada.
- Login: contraste #54656F e #036A96 (antes #667781 e #53bdeb).
- status-agente.js: push só no branch; main só pela R6.
- Prova: npm test 50 pass, 0 fail, 6 skip (sem TEST_DATABASE_URL, já existiam).
## 2026-12-24 | davi | oferta de entrada A+B
Piloto de 14 dias sem custo; depois, 1º mês pela proposta do /solicitar (mín. R$ 97), com cancelamento livre.

## 2026-12-24 | CEO: porta de qualidade, Reel Gymates lançamento (pipeline HTML+GSAP, @o.bonatti prompt 03)
REFAZER. Nota 4,0 (teto por veto C1). Peça: marketing/reel/auto/2026-12-24-gymates-lancamento.mp4 (1080x1920, 14 s, folha ao lado).
- Áudio: -17,3 LUFS, pico -1,7 dB, zero silêncio abaixo de -35 dB. Espectrograma = tons sintéticos + batida, sem formante → sem voz. render.mjs usou --audio só trilha. Veto C1 (regra do Davi 23/12, BASE.md).
- 6 quadros (0,4/2,5/5/7,5/10/13 s): 0,4 s só fragmento do logo, sem texto (gancho C7 falha no 1o quadro); foguinho mostra "dias seguidos" sem número (tela vazia de sentido); tela final "Ranking. Duelo. Foguinho. Eu vou." sem pedido (C8). Esquadro ok: texto de y 250 a 1500, margem direita livre.
- Legenda: não existe (C2, C4 a C6, C10 sem prova). Proposta: "Rafa te desafiou às 6h e você ainda tá na cama. / Treinar sozinho é fácil de largar. Com a galera olhando, não. / Marca quem treina com você e chama pro primeiro duelo. / #gymates #academia #treino #treinoemgrupo" → rodar humanize, detect, hookscore antes.
- Refazer (coord-video): 1) voz pt-BR desde o quadro 0 (Ana Alice sem gasto novo ou voz.py local), pausa 0,28 s, trilha abaixo, -14 LUFS; 2) texto-gancho legível no quadro 0; 3) número no foguinho (ex.: 5 + 5 bolinhas); 4) tela final com o mesmo pedido da legenda. Entrega: MP4, folha, transcrição. Pipeline GSAP em si: aprovado como ferramenta.

## 2026-12-24 | ceo-meuzapi | Reel João Academia 2 refeito (23,4 s): APROVADO, nota 9,3
Peça: marketing/reel/auto/2026-12-23-joao-academia.mp4 (1080x1920, 30 fps, 23,4 s). ffmpeg ebur128: -14,0 LUFS, LRA 4,4, true peak -2,0 dBFS. Voz Ana Alice desde 0,00 s (voz-tempos.txt), pausas de 0,28 s ou mais.
Porta: 13/14 = 9,3. Passou C1 (4 itens do REFAZER de 23/12 resolvidos: voz, "Cada João" e "Comente" separados, contorno fora do texto, "exemplo" e CTA maiores), C2, C3, C4 a C7 (detect 75,6 PASS; hookscore 75,7), C8, C9, C10, C11 (texto entre y 230 e 1440, margem direita livre na folha), C13 (molde ATENDIMENTO curto), C14.
Falhou C12: avatares e "Qual deles?" em #FF2B33, fora da paleta. Não exige REFAZER: só na cena da dor (8,4 a 12,5 s), contraste com o verde da solução, sem cara de emoji, e nota fica acima de 8. Próximas peças: vermelho só com linha nova em SISTEMA.md.
"Academia Novo" sem fala: não exige REFAZER. A lista acelera de 4 para 14 nomes e a voz lê 3 de amostra.
"Oi, é o João!" cerca de 1 s antes da fala: não exige REFAZER. Aparece enquanto a voz diz "Aí chega:" (8,44 a 9,5 s), lido como mensagem chegando. Ajuste opcional em peça futura.
Publicação: ter 29/12 19h. PRECISA DO DAVI (publicar post).
Limite: crítico na mesma sessão que julgou a legenda → independência parcial. Áudio medido, voz não ouvida por humano.

## 2026-12-24 | ceo-meuzapi | Reel Gymates lançamento refeito (21,3 s): REFAZER só legenda, nota 4,0 (veto C2)
Vídeo: 4 itens do REFAZER anterior resolvidos (voz Ana Alice desde 0,00 s, gancho legível no quadro 0, foguinho 0→4→5 com bolinhas, tela final = pedido da legenda). -13,9 LUFS, TP -2,6. C11 ok na folha. Vídeo aprovado como está.
Legenda (proposta do próprio CEO, 24/12, erro do CEO): falha C2 (veto) → linha 1 = texto da tela 0 s e voz; linha 2 = texto da tela 12 s e voz; teste de riscar apaga tudo menos o pedido. Falha C6: detect.py 59,1 REVIEW (burstiness 34,8, specificity 41,4). hookscore linha 1: 77,8.
Cena 1 parada 5,5 s: não exige REFAZER. Voz ocupa 0 a 4,97 s; toast "Duelo valendo!" entra em 2 s (mudança dentro de 3 s); cortar dessincroniza a voz. Ajuste opcional em peça futura: 2o evento em 3,5 s.
C12 nota: chama preenchida e coroa âmbar fora da paleta MeuZapi; aceito como identidade Gymates (logo âmbar+verde), sem cara de emoji.
Refazer (marketing-copy, refação 1 de 2): 2 linhas novas sem repetir tela nem voz, cena concreta de aluno (hora, lugar), só função que existe (duelo, ranking, foguinho, Eu vou); linha 3 e hashtags mantidas. detect PASS, hookscore 50+ na linha 1. Volta ao crítico.
Horário após aprovação: seg 28/12 19h (ter 29/12 19h é do João). PRECISA DO DAVI (publicar post).

## 2026-12-24 | ceo-meuzapi | Reel Gymates lançamento, legenda refeita (refação 1 de 2): APROVADO, nota 10,0
Peça: marketing/reel/auto/gymates-lancamento/legenda.txt (marketing-copy), vídeo já aprovado (entrada acima). Crítico separado = CEO, outra chamada.
Porta 14/14. C2: riscar tela (HTML gymates-lancamento) e voz (roteiro-voz.txt) → linhas 1 e 2 ficam inteiras (Bia, sexta 19h, feed, sábado 8h não aparecem); linha 3 = pedido da tela final, exigido pelo C8. C6 detect 83,6 PASS; C7 hookscore 100. C9: 0 emoji ou travessão (grep), funções reais (ranking, feed, Eu vou em nota: REGRAS.md linha 3 e card Notas do vídeo). Bia = nome de exemplo, sem @. C10: 4 linhas, palavras 10/19/10, 4 hashtags. C13: mesmo molde de legenda-atendimento.txt (cena, dor, 1 pedido). C14: DECISOES 24/12 linha 480.
Publicação: seg 28/12 19h. PRECISA DO DAVI (publicar post).

## 2026-12-24 | ceo-meuzapi | BASE.md: memória única do negócio ("Cérebro Mestre", Reel @oandrenuneu)
O quê: docs/equipe/BASE.md (73 linhas, só fato com fonte no repo): 2 produtos e funções reais, público, oferta A+B, voz e proibições, temas vetados, cores e fontes, calendário, meta 1 cliente até 29/01/2027, números reais de 23 e 24/12. Regra "ler BASE.md antes de qualquer peça" em REGRAS.md § Sempre e na linha de memória dos 15 agentes (1 linha cada).
Por quê: cada agente tinha só memória própria; fato do negócio espalhado em 6 arquivos → peça com função inventada ou regra esquecida. Produto pago do autor segue BLOQUEADO; ideia feita em casa, R$ 0. marketing/diretor/BASE.md fica como diário de métricas.

## 2026-12-24 | ceo-meuzapi | Táticas V4 + agências: 4 aprovadas, 2 descartadas
Fontes: marketing/referencias/v4company.md, marketing/referencias/agencias.md (Graph API business_discovery, 24/12).
APROVADO (valem já):
1. Palavra-chave com entrega nomeada (V4 1): palavra PILOTO, não TESTE. TESTE (09/12) prometia teste manual do Davi como aluno → colisão. CTA "Comente PILOTO e receba na DM como funciona o piloto de 14 dias". DM_PILOTO no scripts/ig-gymates-dm.js (texto do piloto + /solicitar, sem preço, sem emoji), `ativa: false`; teste em test/ig-dm.test.js; npm test 50 pass 0 fail. ATENDIMENTO segue com o cartão e o link nos posts antigos. Onde: PORTA C8, R2, ROTINA.md § C. Dono: marketing-copy (texto), coord-ti (script).
2. Quadro 0 com verbo gigante + tarja lima (V4 2): padrão do SUMIU, maior alcance da conta (104). Onde: PORTA C15 (novo, só vídeo), R2 passo editor-video. Dono: editor-video.
3. CTA de pergunta sim/não (agências 1, 5 de 6 contas): só quando não há DM pronta. Palavra-chave + pergunta juntas = 2 pedidos → C8 falha. Substitui a micro-tarefa (DECISOES 23/12). Onde: PORTA C8, R2, R8, legenda. Dono: marketing-copy.
4. Notícia do setor com data e fonte (agências 2, 38,7x): até 1 dos 3 Reels da semana, só com notícia que afeta academia, data real e link oficial; número ou data na 1ª linha vem junto. Onde: R8, PORTA C14. Dono: marketing-radar (fonte), marketing-copy (texto).
DESCARTADO:
- Gancho de perda na tela (V4 3): já vale (memória 24/12, custo no gancho) e beira tema vetado "perdeu para o concorrente" nos 10 posts após 23/12. Não ocupa vaga.
- Número ou data na 1ª linha (agências 3) como regra própria: C5 já pede detalhe checável; a data entra pela notícia do setor (item 4).
PRECISA DO DAVI: ligar PILOTO (apagar `ativa: false`) no dia do 1º post com PILOTO; bio "Assistente que responde o WhatsApp da sua academia | Piloto de 14 dias sem custo | link".
Limite: amostra de contas 30 a 300 mil vezes maior; múltiplo de engajamento, não de views; correlação, não causa. Script feito pelo CEO (sem Agent tool nesta chamada); coord-ti revisa na R3.

## 2026-12-24 | ceo-meuzapi | Reel Gymates lançamento v5 (Davi: "Revise o outro. Chama bom."): APROVADO, nota 8,7 (13/15)
Peça: marketing/reel/auto/2026-12-24-gymates-lancamento.mp4 (21,3 s, voz Ana Alice mantida, legenda inalterada). HTML: /home/user/animation-films/html-motion/films/gymates-lancamento.html. Trilha: gymates-lancamento/trilha.py (batidas nos cortes, cama +4 dB; mix música -17 dB, -14,5 LUFS).
Diagnóstico v2: 17,7 s de 21,3 s sem troca visual, cena 1 parada 5,5 s, título 88 px, glow + iPhone inclinado (template), mock não fiel, tela adiantava a voz, final parado 4,6 s, cama -31 dB.
v5: opção A do CEO; cortes secos 0/1,5/3,0/4,5/5,5/9,0/11,5/14,5/16,5/18,5, maior parado 1,70 s; títulos 140 px; mock fiel /xp (push xp-jogo.js:155, duelo jogo.js:35-36 e 124, notas social.js:118-157). CTA "chama pro primeiro duelo" mantido em 2 telas.
Porta: crítico separado marketing-copy 4,0 → 4,0 → 8,7. Falhas: C3 (duelo repete Reel 23/12) e C15 (quadro 0 sem padrão SUMIU), aceita só nesta peça; próximo vídeo cumpre C15 ou propõe padrão Gymates antes. Prova do CEO só pela folha; medições do coord.
Datas novas (substitui linhas 472, 481 e 486): João Academia 2 seg 28/12 19h; Gymates lançamento ter 29/12 19h (confirmar que João não é P4). Próximo Gymates sem duelo.
PRECISA DO DAVI: ouvir "Gymates" na voz, ok da troca de datas, publicar.

## 2026-12-24 | ceo-meuzapi | R6: reconta da porta. Gymates APROVADO 8,7; João Academia 2 volta a REFAZER, 7,3
Gymates lançamento v5: 13/15 = 8,7 confirmado (falham C3 e C15, já aceitas). Conferido: 1080x1920, 21,3 s, -14,5 LUFS, pico -1,5 dBFS; legenda detect 83,6 PASS; gancho na tela 51,8. Linha de fonte acrescentada no BANCO-GANCHOS.md.
João Academia 2: 11/15 = 7,3. Substitui o APROVADO 9,3 de 24/12. Falham:
- C7: 1º texto na tela ("Para de salvar aluno como João Academia 2.") tira 43,4 no hookscore, corte 50. Veredito anterior só mediu a legenda (75,7) → erro do CEO.
- C12: vermelho fora da paleta (já registrado). C15: sem verbo gigante nem tarja (regra posterior à aprovação).
- C14: sem linha no BANCO-GANCHOS.md; DECISOES 23/12 diz "João é tema nosso → Davi valida", e a validação não veio.
Refazer (editor-video, 28/12 12h, R$ 0, mesma voz): (1) quadro 0 com "PARA." gigante + tarja lima; "PARA. Você tem 14 Joãos no celular." tirou 81,4; (2) trocar vermelho por cor da paleta; (3) fonte rastreável no banco ou ok do Davi no tema. Sem 1 a 3 → Janeiro x março na terça, se passar na porta.
Ordem: Gymates (P4) seg 28/12 19h; ter 29/12 João ou Janeiro x março. Cancela a troca de datas da v5: João é P5 e o último post (Bingo, 24/12) também → dois P5 seguidos, proibido.

## 2026-12-24 | ceo-meuzapi | R6: commits do branch para a main
APROVADO, menos scripts/pub-joao.mjs: DESCARTAR, removido. Publicava João (agora REFAZER) de um commit fixo e duplicava scripts/ig-publicar-reel.js, sem validar a resposta do publish. Agendamento que o chame tem de ser cancelado.
DM_PILOTO: APROVADO, `ativa: false`, sem preço, teste cobre palavra e frase comum. Resto = docs, mídia e registros de agente. Busca por padrão de segredo no diff: 0 achados.
.claude-flow/policy e docs/equipe/.claude-flow = estado de execução versionado, sem segredo achado → coord-ti tira do git e põe no .gitignore (28/12).
Prova: npm test 56 testes, 50 pass, 0 fail, 6 skip.

## 2026-12-24 | ceo-meuzapi | R6: R1 marketing APROVADO; Reel "Turma das 15h" (GRADE) REFAZER
R1: métricas com fonte, amostra pequena declarada, 0 comentário respondido. APROVADO. Leitura (ig-audit): alcance 3 a 7 não separa gancho bom de ruim → distribuição segue prioridade.
GRADE, REFAZER (coord-marketing, 30/12; candidata à R8 de 01/01): (1) linha no BANCO-GANCHOS.md com link e múltiplo dos vídeos do SWIPE.md; (2) quadro 0 no C15; (3) CTA com entrega nomeada: "Comente GRADE e receba 5 perguntas para revisar seus horários"; (4) 5 perguntas + DM com `ativa: false`; (5) linha 2 da legenda tem 21 palavras, máximo 20; (6) licença do clipe de reação. Pauta 1.4 (AGENDA) sai se GRADE entrar.
Por quê: tema novo, custo concreto, gancho 58,4. Falta fonte e material prometido.

## 2026-12-24 | ceo-meuzapi | R6: R3 TI APROVADO; 3 propostas APROVADAS
1. 403 no site: APROVADO, baixa prioridade. 17/200 em rajada de curl, 0/20 no navegador. Olhar Firewall da Vercel = PRECISA DO DAVI.
2. DUELO sem disparo errado: APROVADO, coord-ti, 28/12 12h, condição para publicar Gymates. Reel pede "Marca quem treina com você e chama pro primeiro duelo" → "@amigo bora pro duelo" dispara hoje roteiro de dono para aluno. pedidoCurto sozinho não resolve: aceita @menção antes ("@amigo duelo"). Fazer: palavra sozinha ou pedido curto, sem @menção de terceiro; mesmo teste para GYMATES, que usa regex solta igual.
3. Cartão da home em 768 px: APROVADO, coord-visual, 30/12, print antes/depois.
Também: contraste do rodapé 3,08:1 → 4,5:1 (coord-visual, 30/12); TBT da home, empresa.js (coord-ti, 04/01, mediana de 5 medições); BackstopJS na R3 APROVADO, prints fora do repo.
Conserto do login: repo é público (API do GitHub, 24/12) → nenhum detalhe em commit, relatório ou branch. Preparar só depois de o Davi deixar o repo privado; produção segue com ok dele.

## 2026-12-24 | ceo-meuzapi | R6: propostas da R2 vídeo DESCARTADAS
1. Pronomes pt-BR no detect.py: DESCARTAR. Já entrou no patch de 24/12; falta só a revisão do coord-ti (28/12).
2. Comentário fixado "Manda pra quem cuida da sua recepção": DESCARTAR. Vira segundo pedido (C8), efeito sem medida.
Reel Qualquer dia: DESCARTAR de 24/12 mantido.
Voz: Davi reprovou Kokoro ("horrível, tem que ser mais feminina") → C15 e lista negra. Gymates v2 com cara de template → C13 e lista negra. marketing-copy grava as duas na memória (28/12).

## 2026-12-24 | ceo-meuzapi | R6: estudos e instalações
Estudos → tarefa:
- Busca no Instagram: APROVADO. 1 frase natural de busca ("WhatsApp da academia") na legenda e alt_text em toda imagem; marketing-copy, a partir da pauta de 04/01; marketing-seo anota posição antes e depois.
- agencias.md 5 (humor de cena): APROVADO como candidato da R8, com fonte já no banco.
- agencias.md 8 (fato próprio com prova): APROVADO, gatilho = 1º piloto real, com autorização.
- agencias.md 4 ("dou conta de atender todo mundo sozinho?") e gancho "Sábado 8h: 3 pedidos de aula experimental": DESCARTAR por ora, encostam no tema vetado.
- agencias.md 6 (link na bio como CTA): DESCARTAR, concorre com palavra-chave.
Instalações:
- 6 ferramentas de QA e SEO: OK (grátis, licença registrada, scan, veredito). Ressalva: dependências transitivas sem scan.
- GSAP: REFAZER. Grátis e licença ok, mas scan parcial e sem veredito do coord-ti → uso novo suspenso até o veredito (28/12); reprovado → desinstalar. MP4 do Gymates já renderizado segue.
- agent-reach, ponytail, FreeLLMAPI: suspensos. Prazo 26/12 cai no sábado → 28/12; sem registro → desinstalar.
- skillspector, animation-films e CLIs de QA não existem nesta sessão → coord-ti registra como recriar o ambiente (30/12).

## 2026-12-24 | ceo-meuzapi | R6: pacote 26/12 e alarme de constância
Pacote 26/12: 8 academias, APROVADO após conserto do CEO. Mensagem prometia vídeo de 1 minuto que só existe em 28/12 → virou "Posso te mostrar como ficaria aí?" (8 textos, 3 links wa.me) e follow-up com link do site. Envio = PRECISA DO DAVI.
Alarme: sem FALHA hoje. Regra e pacote nasceram em 24/12 às 15h58, depois da hora da R10 (10h49); a missão conta de 26/12. 25/12 = Natal, sem abordagem → sem cobrança de pacote. Primeira cobrança: seg 28/12.
Vídeo demo de 1 min: coord-marketing + editor-video, 28/12, prioridade 1 depois do João.

## 2026-12-24 | ceo-meuzapi | R6: HyperFrames e yt-dlp (commit 1060e20, coord-ti, 21h04)
HyperFrames 0.10.69: APROVADO para teste. Apache-2.0, grátis, scan e veredito registrados, telemetria desligada, nuvem e login proibidos. Não troca pipeline das peças de 28 e 29/12; editor-video compara com GSAP em 1 peça até 04/01 e fica um só.
Conector social: BLOQUEADO mantido (conta em SaaS, não identificado).
yt-dlp: REFAZER. Usado para baixar Reel público, sem linha em § Ferramentas, sem scan registrado, e a fonte permitida para Instagram é a Graph API → suspenso; coord-ti registra licença, scan e parecer do coord-juridico até 30/12, senão desinstala.

## 2026-12-25 | ceo-meuzapi | Mesa: agentes debatem cada peça (proposta coord-ti, ESTUDOS.md 25/12)
APROVADO, faixa FAZ SOZINHO. Pedido do Davi: agentes "conversando entre si para trazer o melhor resultado".
O quê: docs/equipe/mesa/MODELO.md (cabeçalho, Proposta, Crítica com nota + 3 falhas com prova, Réplica, Fecho do CEO). R2 (crítico coord-visual), R8 (crítico marketing-metricas, 1 mesa por item) e R12 (crítico = próximo da lista) passam pela mesa; orquestrador chama em sequência proponente → crítico → proponente → CEO, cada um lê o arquivo inteiro antes. R12 deixa o Fecho para a R6 (custo: 24 chamadas/dia a menos). R6 fecha mesas abertas; peça sem mesa = REFAZER. Regra em REGRAS.md § Mesa; passos em ROTINA-24H.md.
Por quê: crítico único hoje (marketing-copy na porta) só vê texto; mesa põe 2ª área com prova, custo R$ 0, por arquivo → sem dois escritores ao mesmo tempo.
Experimento: R6 seg 28/12 tenta time real com SendMessage (proponente ↔ crítico); registrar funcionou/falhou. Falhou → segue por arquivo.
/equipe: última mesa na página NÃO é simples (página estática + /api/equipe/status; precisa endpoint novo lendo docs/equipe/mesa/) → tarefa coord-ti, R3, até 30/12, com teste.

## 2026-12-25 | ceo-meuzapi | Redesign do site (coord-visual, commit 29f7933): REFAZER
Prova: Playwright /, /solicitar, /entrar, /termos em 320/390/1440, claro e escuro (24 prints). npm test 50 pass, 0 fail, 6 skip.
Falha 1: home 320 px → scrollWidth 66 px além da tela; botão "Entrar" novo (44 px) empurra "Quero na minha academia" para fora do header (cortado). 9c078b5 tinha 1 px → regressão do commit.
Falha 2: /entrar botão submit 41 px de altura → promessa "alvos de 44 px" não cumprida.
Ok: contraste escuro em /solicitar, chat sem emoji nem verde WhatsApp, selo "Assistente" cabe em 390.
Refazer: header 320 sem overflow (CTA encolhe, quebra ou some < 360 px) + submit /entrar ≥ 44 px → reenviar com print 320 claro/escuro e scrollWidth = innerWidth. Não subiu para main.
CEO fez (FAZ SOZINHO): "robô" → "assistente" no texto visível de public/index.html (11) e public/termos.html (1); classes mantidas. Pendente: public/app.js (painel logado) ainda diz "robô" em ~40 textos → tarefa coord-visual junto do refazer.

## 2026-12-25 | ceo-meuzapi | Redesign do site, refazer (coord-visual, commit 775cf6b): APROVADO
Prova: Playwright / e /entrar em 320/360/390/1440, claro e escuro (16 casos): scrollWidth = innerWidth em todos; submit /entrar 44 px; nenhum alvo < 44 px no topo; "robô" fora do texto visível (2 restos só em comentário de app.js). npm test 50 pass, 0 fail, 6 skip.
Barra fixa 109 px < 390 px: ~17% de 640 px de altura. Aceito: quebra em 2 linhas era opção do REFAZER anterior; marca + 2 alvos de 44 px não cabem em 1 linha. Backlog coord-visual: < 390 px esconder CTA do topo enquanto CTA do hero visível (volta a 1 linha).
Subiu para main (merge já fast-forward; main era ancestral). ?v= do CSS novo: 2f7c79e9.

## 2026-12-25 | ceo-meuzapi | Rejulgamento João Academia 2 (editor-video, commit 67930c1): APROVADO, nota 9,3 (14/15)
Prova do CEO: ffprobe 1080x1920, 30 fps, 23,4 s. ebur128: -14,0 LUFS, LRA 4,4, true peak -2,0 dBFS. hookscore 1º texto "PARA. Você tem 14 Joãos no celular." 81,4; legenda 1ª linha 75,7; detect 75,6 PASS. Quadro 0 extraído: "PARA." 160 px em tarja lima + linha curta, esquadro ok. Paleta: grep de cores no reel.html, 0 vermelho (#FF2B33 e #A30008 fora). Folha 1 fps sem texto fora de y 230 a 1440. Avatar sobre "Não" só em quadro de transição (< 0,1 s), igual à versão aprovada antes.
Itens R6: (1) e (2) cumpridos. (3) C14 falha: "Aprovo o do João" (24/12) não está registrado no repo e valeu para a versão anterior → não bloqueia o APROVADO; bloqueia a publicação. Basta o ok do Davi no tema na hora de publicar (ele publica de qualquer jeito); registrar a fala aqui.
Data: hoje 25/12 NÃO (12h ou 20h). Último post = Bingo 24/12 (P5); João é P5 → dois P5 seguidos, proibido. Story de Natal não conta como post. Fica: Gymates (P4) seg 28/12 19h → João ter 29/12 12h (calendário ter 12h). Gymates não sai → João espera post de outro pilar.
Ajuste opcional (peça futura, não exige refazer): gancho na tela 0,9 s para 7 palavras é curto; próximo quadro 0 fica 1,5 s ou mais.
scripts/pub-joao.mjs recriado: chama main() do scripts/ig-publicar-reel.js (upload resumable, valida publish sem id → erro, não repete). Ele não aceita video_url → bytes locais, travados no blob e2c77a1 do 67930c1 (git hash-object). Exige --validar ou --publicar. Raw do 67930c1: HTTP 200, 6293945 bytes = local. Testes offline: argv errado → rc 1; entrada() ok; npm test 57, 51 pass, 0 fail, 6 skip. --validar não rodado (cria container na conta Meta do Davi).
PRECISA DO DAVI: ok no tema João + publicar ter 29/12 12h (NODE_USE_ENV_PROXY=1 node scripts/pub-joao.mjs --publicar).

## 2026-12-28 | Davi (registro ceo-meuzapi) | Lançamento Gymates segurado; João Academia 2 DESCARTADO
Gymates lançamento (Celina, nota 8,7): Davi no chat, seg 28/12: "Não, segura". Não sai hoje 19h. Fica guardado, sem data. Peça e MP4 ficam no repo; não reprocessar.
João Academia 2 (nota 9,3): Davi no chat, seg 28/12: "Não publicar o João". Tema não vale como post → DESCARTADO, com agendamentos (ter 29/12 12h). scripts/pub-joao.mjs não roda. Fila de BASE.md atualizada.
Lição: tema próprio sem fonte → perguntar ao Davi antes de produzir (memória do CEO).

## 2026-12-28 | ceo-meuzapi | Próximo post: pauta "Confira 3 coisas antes de janeiro" (P1), APROVADO como pauta 8,5
Mesa docs/equipe/mesa/2026-12-28-proximo.md: coord-marketing propôs Janeiro x março refeito → marketing-metricas nota 5 (C3 repete "aluno que some"; gancho sem fonte, 1ª fala 30,0; voz não cabe) → réplica troca para BANCO-GANCHOS.md:13 (@hotmart, P1) → CEO fecha com 2 ajustes (fonte fora do carrossel vetado; item 3 vira avaliação física).
Hookscore rodado pelo CEO: tela 59,6; 1ª fala 52,2. Último post = Bingo (P5) → P1 ok. Sem preço, %, promessa, "IA"; quadro 0 CONFIRA + tarja lima (C15).
PRECISA DO DAVI: ok no tema antes de produzir. Janeiro x março: fora da fila (C3).
Agentes chamados via `claude -p --agent` (sem ferramenta Agent nesta sessão); experimento SendMessage não feito.

## 2026-12-28 | ceo-meuzapi | coord-ti: .claude-flow fora do git + status-agente.js (commit 4f45ccf): APROVADO
Causa: todo agente reescrevia docs/equipe/status/index.json (versionado) → conflito entre clones. Fix: índice derivado dos arquivos por agente; no merge, conflito só no index.json → refaz e conclui; outro conflito → aborta. .claude-flow/policy e docs/equipe/.claude-flow fora do git e no .gitignore. Prova: npm test 60, 54 pass, 0 fail, 6 skip (CEO rodou), teste novo com 2 clones.
Risco aceito: clone com policy modificado trava no pull que remove os arquivos → git checkout neles antes.

## 2026-12-29 | ceo-meuzapi | coord-ti: /solicitar UX do Reel @jorgedaweb (commit dcee97d): APROVADO 9,0
Entrega: WhatsApp aceita qualquer formato → (21) 99999-0000; valida no blur; botão "Enviando..."; "Recebemos!" com scrollIntoView no celular.
Prova: coord-ti Playwright 390x844 + desktop 0 erro; CEO testou fmtZap (+55, 0 inicial, fixo 10 dígitos, curto → null); npm test em origin/main + arquivo: 50 pass, 0 fail, 6 skip.
Risco aceito: estrangeiro sem 55 com 12+ dígitos bloqueado → ICP é academia no Brasil (BASE.md) e painel (app.js wa.me) já assume BR. +1 com 11 dígitos vira formato BR errado → fora do ICP, ignorar.
Main: só public/solicitar.html (commit traz docs junto) → 17ed7f1. Produção /solicitar 200 com versão nova. Main local está parada em c2a72b1 → comparar sempre com origin/main.

## 2026-12-29 | ceo-meuzapi | Reel "Confira 3 coisas antes de janeiro" (P1): APROVADO 8,6 para prévia ao Davi
Origem: SIM do Davi ao tema, recebido pelo coord-marketing via ordem do orquestrador 29/12 (fala literal não veio por escrito; registrar quando o Davi confirmar).
MP4 marketing/reel/auto/2026-12-29-confira-janeiro.mp4: 19,2 s, -14,1 LUFS, TP -2,6, 0 texto fora da área segura, freezedetect 1,7 s = 0. Porta: crítico R1 4,0 → R2 9,3. Hookscore tela 59,6, 1ª fala 59,6, legenda 55,8; detect 71,6.
Voz provisória gTTS pt-BR feminina: ElevenLabs sem acesso na sessão (API 401, conector não carregado), edge-tts bloqueado (WebSocket no proxy). PRECISA DO DAVI: ouvir, decidir voz, ok de publicação. Sem voz aprovada → não sai 19h.
Publicação pronta em scripts/pub-confira.mjs (trava de blob), sem agendamento. Não publicado.

## 2026-12-29 | ceo-meuzapi | Reel "Confira" no ar com voz Celina (commits b35236f e e75baa5): registro APROVADO com ressalva; processo REFAZER
Fato: publicado 29/12 22:02:06 UTC (19h02 Brasília), https://www.instagram.com/reel/DhjGl12sSOK/ (Graph API lida pelo CEO; legenda igual ao legenda.txt). P1 ocupado → próximo post não pode ser P1.
Ok do Davi: única fonte no repo = commit b35236f + scripts/pub-confira.mjs ("Davi aprovou para publicar às 19h"; ok do Davi 29/12, "Chama bom"). É relato de agente, não fala registrada aqui no dia. Não confirmo além disso.
Prova da troca: MD5 da imagem igual antes e depois, só áudio mudou; blob 30445b5 = travado nos 2 scripts; 19,2 s, 1080x1920, 30 fps, pico -2,1 dBFS.
Ressalvas: (1) MP4 novo não voltou ao CEO antes de publicar, como o próprio script mandava; (2) -15,0 LUFS, alvo -14 → 1 LU baixo, não justifica apagar; (3) origem da Celina (crédito ElevenLabs) sem registro; crédito pago = SÓ COM O DAVI → coord-marketing registra custo. Nota 8,6 valeu para a versão gTTS; voz nova sem nota.
Por quê: post fiel à imagem aprovada, irreversível sem ganho. Regra nova na PORTA (fluxo 7): mudou depois da nota → volta. C15 corrigido: Ana Alice → Celina.

## 2026-12-29 | ceo-meuzapi | Alarme de constância
FALHA | R10 | 2026-12-28 | coord-vendas (sem pacote-2026-12-28.md; não havia sido registrada, R6 de 28/12 não rodou)
FALHA | R10 | 2026-12-29 | coord-vendas (sem pacote-2026-12-29.md) → 2 seguidas → PARA O DAVI
FALHA | R2 | 2026-12-28 | coord-marketing (sem MP4 nem 2026-12-28-video.md; atenuante: Davi segurou e descartou a fila no dia; MP4 do Confira saiu 29/12)
FALHA | R6 | 2026-12-28 | ceo-meuzapi (sem 2026-12-28-ceo.md; vereditos do dia são da madrugada)
R2 de 29/12: terça, não cobrada. R3 de 29/12: sem 2026-12-29-ti.md, fora do alarme → coord-ti explica na próxima.
Causa provável R10: agendamento nunca criado (24/12: "Não criadas: o Davi cria"); nenhum commit nem status R10 no repo, último status do coord-vendas 25/12 (R5). Não vejo os agendamentos daqui → hipótese.
Refazer: coord-vendas qua 30/12, 1 pacote de 8 academias por dia que faltou + o do dia = 3 arquivos, sem repetir LISTA.md. Se 24 não couberem com qualidade → pacote do dia primeiro.

## 2026-12-29 | ceo-meuzapi | R1 marketing: relatório APROVADO; Reel "Juiz do supino" (P5) REFAZER
Contas refeitas: 1,985/11,1 = 17,9%; 11.819/2.843 = 4,2x; hookscore tela 84,4, legenda 57,2; detect 86,7 (relatório 87,5, texto quebrado diferente); onbrand 98. ig-audit: alcance 2 a 10 fora o SUMIU → sem padrão provado; gargalo segue distribuição.
Prós: cena real de dono, pilar diferente do Confira, fonte acima de 3x, abre com pessoa (ESTUDOS 28/12), testa envio. Contras: produto não aparece, pode atrair aluno, clipe pode ficar com cara de banco.
Mudar: (1) linha 2 da legenda tem 24 palavras, máx. 20 (C10); (2) quadro 0 sem verbo gigante + tarja lima (C15); (3) tirar "né?" → 1 pedido só (C8); (4) linha da fonte no BANCO-GANCHOS.md (C14); (5) licença do clipe registrada; (6) mesa + nota do crítico.
Exceção de teste, só nesta peça: pedido "manda pro professor" aceito no lugar da pergunta sim/não do C8. Por quê: 0 envios em 10 posts, é o sinal a testar. Medir envios em 72 h.
Tema: Davi dá ok antes do render (lição do João). Vaga seg 04/01 19h. Qui 31/12 fica sem Reel: véspera de Ano-Novo, sem peça pronta → não improvisar.

## 2026-12-29 | ceo-meuzapi | R4 visual (painel do dono): relatório APROVADO; 4 bugs ALTA APROVADOS para já; redesign APROVADO em fase 2
Conferido no código e em trecho montado com o CSS real (Chrome, 320/360/390):
1. app.js:1098-1101: rola antes de montar compositor → faltam 67 px (relatório 68). Fix: rolar depois do compositor e do rascunho.
2. estilo.css:158 e app.js:606: barra sem quebra, .btn nowrap → botão fora 105 px em 320, 35 em 390, barra 189 px (relatório 98, 28, 189). Fix: empilhar em 820 px ou menos.
3. estilo.css:287: 1fr sem minmax → fila mais larga que a tela; com minmax(0,1fr) volta a 320, 360, 390. Fix: essa linha.
4. app.js:399: objeto cita telaXP direto → sem xp-painel.js, ReferenceError derruba todas as abas. Fix: typeof + aviso só na aba do app. Causa da falha de carga em produção: desconhecida.
Dono: coord-ti (branch, npm test, prints 320/360/390 antes e depois); CEO leva à main. Junto: "Material da IA" e "Regras da IA" → "do assistente".
Redesign "conversa primeiro": prós: +59 px de mensagens em 390, resolve parte dos MÉDIA; contras: Sair muda de lugar, não traz cliente. Só depois dos 4 bugs e do /solicitar + /credenciamento atrasados (28/12). Exigências: Sair visível em Minha conta; botão salvar em até 2 linhas em 320; passos com 40 px ou mais; contraste 4,5:1.

## 2026-12-29 | ceo-meuzapi | Mesa "Antes / Depois": REFAZER, segue aberta
Rodadas 1 e 2 pendentes → sem nota. Prazo 31/12; fecho 01/01. Sem Rodada 1 → DESCARTAR. Por quê: não invento fala de agente; insumo não é Proposta.

## 2026-12-29 | ceo-meuzapi | Estudos e propostas de 28 e 29/12
- gaphunter (instalação): APROVADO, fica. MIT com LICENSE no repo, commit fixo, só texto + template, sem script, registrado em ESTUDOS e REGRAS. Ressalva: skillspector 37 MEDIUM; os 2 HIGH aceitos com revisão manual do coord-ti; scan não repetido (CLI ausente nesta sessão).
- gaphunter 1x por mês nos concorrentes: APROVADO, marketing-radar, 1ª rodada 08/01. 15 contras de 1 site = indício, nunca citar concorrente em peça.
- Playwright: login salvo contra produção: DESCARTAR (sessão é segredo, desafio da Vercel). No lugar, 1 script só versionado, com dados simulados: 5 páginas públicas + painel (junta a proposta 3 da R3 de 28/12): APROVADO, ti-qa.
- axe-core: DESCARTAR, pa11y-ci já cobre, dependência a mais.
- "Professor sai e leva aluno" (@pushpress, 227/53,5 = 4,2x): APROVADO como candidato à R8 de 01/01, não como peça. Post anterior será P5 → P1 cabe.
- /solicitar "mostrar aos poucos": APROVADO, dentro da tarefa atrasada "formulário primeiro" (mesmo arquivo). Esqueleto no /xp: DESCARTAR por ora, não traz cliente.
- Equipe IA e review-analysis-kit: bloqueio mantido.
- R3 28/12, apagar scripts/pub-joao.mjs: APROVADO; incluir pub-confira.mjs e pub-confira-url.mjs (post já no ar → rodar de novo duplica).
Main: nada a levar hoje. Fora da main há só scripts internos, skills, docs e testes; nenhum muda o site.
## 2026-12-30 | ceo-meuzapi | Pacote segurança, LGPD, exclusão de conta e analytics (coord-ti e coord-juridico): APROVADO, subiu para main
Prova: worktree em origin/main + cherry-pick dos 7 commits (só docs em conflito, juntados). npm test 63/63 com banco local. Site local: /, /solicitar, /privacidade, /cookies, /xp/entrar, /xp 200; POST /api/rastro 204.
1. a5d2a92 esqueci a senha: APROVADO. Pedido aberto não troca WhatsApp; painel avisa número diferente do cadastro; cron com chaveIgual. Teste cobre troca do destino.
2. a64b589 a11y /privacidade e /cookies: APROVADO. th herda cor do texto (4,37:1 → normal), tabela rola por teclado (tabindex).
3. 74566bf política: APROVADO com ajuste do CEO. Texto dizia "guardamos o número interno da sua conta"; src/rastro.js grava só academia_id (da sessão), nunca id do aluno → texto corrigido. Foi ao ar junto de 4 e 5.
4. 4e316f0 excluir conta (aluno): APROVADO. Senha, trava 5/15 min, transação, apaga fotos, mensagens, push; registro sem dado pessoal. Exclusão da conta da academia: fora deste pacote, PRECISA DO DAVI decidir.
5. 7e43ea9 analytics próprio: APROVADO. Sem cookie, IP vira hash com sal diário, DNT/GPC respeitado, texto de botão só no site público. Migração db/migracoes/2026-12-30-eventos.sql NÃO aplicada: PRECISA DO DAVI (sem ela coleta some em silêncio e painel avisa).
6. d455e94 skill icm-architect (MIT, skillspector 14/100 LOW) e b2b43f9 scripts/ig-outliers.js (Graph pública, teste 3/3): APROVADO.
Ficou fora da main: commits anteriores do branch (Reel Confira, pub-joao, prospectar-osm, status-agente) não fazem parte deste pacote.

## 2026-12-31 | ceo-meuzapi | Agente gestor-trafego (pedido do Davi): APROVADO, criado
Pedido: "performar de acordo com os anúncios, 100% automático... rastreie os bons compradores... traga pessoas do mesmo perfil... nada genérico, coisa estudada."
- Criado .claude/agents/gestor-trafego.md + docs/equipe/memoria/gestor-trafego.md. Responde ao coord-marketing; trabalha com coord-ti (ponte) e coord-vendas (etapas no painel). Sem model haiku: tarefa de raciocínio.
- Regras com fonte oficial lida em 31/12 (Meta Business Help: aprendizado, edição significativa, aprendizado limitado, fadiga, semelhante; Marketing API: insights, ad set, leads de conversão; Google Ads Help e API: tCPA, tROAS, status Aprendizado, offline). Links na memória do agente.
- Faixas: FAZ SOZINHO = ler, diagnosticar, pausar anúncio acima do CPL limite combinado (gasto mínimo 2x limite sem lead ou 3x com CPL alto, 72 h), redistribuir entre conjuntos sem subir total, até 20% por conjunto por dia (regra da casa, não número da Meta). SÓ COM O DAVI = campanha nova, subir total, público grande, evento de otimização, criativo novo, ligar ponte.
- Ponte desligada → modo simulação (zero chamada de escrita). Sem rotina agendada: rotinas de férias por ordem do Davi; fora do rodízio R12 até voltarem.
- Achado (bloqueia ligar a ponte): src/sinais.js aoCadastroXp manda CompleteRegistration do Gymates com e-mail, telefone e nome do aluno; política de 30/12 (f9ac678) diz "Gymates fica de fora". Ordem ao coord-ti: tirar o Gymates da ponte antes de PONTE_POLITICA_OK=1. CEO não editou src (TI mexendo).
- Proposta ao coord-ti: rota agregada GET com INFRA_KEY para o agente ler o painel sem login (só números) e agrupar também por conjunto (utm_term).
- PRECISA DO DAVI: 12 itens no fim de docs/equipe/memoria/gestor-trafego.md (conta, teto de verba, CPL limite, tokens, públicos, Google, migração, critério de qualificado).

## 2026-12-31 | ceo-meuzapi | Pacote "central de rastreamento próprio": APROVADO com 3 correções do CEO, na main
Prova: npm test 72/72 (TEST_DATABASE_URL local); 4 cenários com fetch espionado (scratchpad e2e/cenarios.js): A sem migração e sem variáveis → páginas 200, /solicitar 201, sem e-mail 400, painel avisa "migração não aplicada", zero saída externa; B migração + IDs sem PONTE_POLITICA_OK → status "aguardando jurídico", fila só simulado/sem_consentimento, zero saída; C política + IDs sem consentimento → fila sem_consentimento payload null, zero saída (depois da correção); D controle com consentimento → sai para Meta e Google (mock). scripts/ponte-e2e.js passou (1ª rodada falhou por espera de hash no script, 2ª passou, erros []).
- d64a5a4 ponte desligada + painel + nome/e-mail obrigatórios: APROVADO. f9ac678 política/cookies: APROVADO (Gymates fora e caixa opcional batem com src/sinais.js e teste 7). 70466f6 gestor-trafego: APROVADO (já julgado 31/12). c83c824, aaca6b0: APROVADO.
- ca38833 revogação: REFAZER corrigido pelo CEO → revogar quem nunca marcou a caixa mandava o hash do e-mail/WhatsApp à Meta (DELETE /users) com a ponte ligada. Agora só chama a Meta se origens.consentimento_em existe; público vazio não chama a Meta; lista sem tabela → 409 (antes 500). Teste novo em test/ponte.test.js.
- ae15d04 qualificação automática: REFAZER corrigido pelo CEO → política não contava que um sistema lê a conversa de vendas para marcar qualificado. Frase nova na linha /solicitar de public/privacidade.html (art. 20, revisão). Inerte até ajuste vendas_academia_id.
- Migrações aplicadas em produção pelo coordenador com fala do Davi relatada ("Pode criar a tabela nova no banco"); CEO não aplicou. Código roda com tabelas existindo (cenário B). Efeito: limpeza de 12 meses do /solicitar fica ativa no cron diário.

## 2026-12-31 | ceo-meuzapi | Painel espelho dos Gerenciadores (842a818, e7fdb63, b1c9e03): APROVADO nota 9,0, na main
Prova: npm test 77/77 com TEST_DATABASE_URL local (espelho: ponte desligada → colunas 2 a 15 em "-"; totais x count(*); dedup event_id; pouco dado fora do Diagnóstico; só admin). Playwright scripts/espelho-e2e.js 390 e 1440 sem erro no console; lead do critério 1 aparece em 1 s em TesteA/ConjA/AnuncioA; "Fechou" muda funil (R$ 197,00); dono 403 nas 4 rotas. fetch espionado (NODE_OPTIONS preload): só GET graph.facebook.com /media e /insights do próprio @meuzapi (Orgânico); zero POST, zero ads/conversões, zero Google. Prints olhados: denso, abas Campanhas/Públicos/Anúncios, trilha de navegação, bloco Gerenciador recolhido em traço = cara de Gerenciador, nada inventado.
- Levado à main só o pacote espelho (checkout dos 3 commits em worktree de origin/main); resto do branch (Reels, João, pub-*.mjs, prospectar-osm) fica fora, não julgado aqui.
- Pausar anúncio com 0 pedido x critério 7: exceção aceita e escrita na espec (gasto sem pedido é o sinal de corte, não comparação). Hoje não dispara: depende de gasto da API.
- Histórico a cada abertura: aceito. UNIQUE(dia, regra, nivel, nome) + ON CONFLICT DO NOTHING → no máximo 1 linha por regra por dia; grava só "disparou".
- Rastro com nome de campanha com data: aceito. semPessoalUtm tira e-mail e sequência de 8+ dígitos; política já cobre "parâmetros de campanha, como utm".
- Correção do CEO: "1 pedidos bons" → singular/plural em src/espelho-diag.js.
- Pendente (não bloqueia): src/app.js 1121 linhas (antigo, regra de 500); Davi preencher CPL limite e custo alvo na aba "O que fazer"; colunas Meta/Google seguem em traço até ads_read e ponte ligada (PRECISA DO DAVI).
- Migração 2026-12-31-espelho.sql aplicada em produção pelo coordenador com ok do Davi; CEO não aplicou nem mexeu em variáveis.

## 2027-01-01 CEO: controle do dono (6 pedidos pós painel Founder) APROVADO 8,8 após correção
- Commits 6ecf3ad, 6c1eb28, 38b1473, 9a97b66 (cherry-pick na main, só estes). Prova: npm test 79/79 banco local (main tem menos testes que o branch), controle.test.js 2/2 com casos novos. Sem migração (academias.config.controle).
- Conferido: rotas por minhaAcademia (B não vê rascunho de A); aviso só ao número cadastrado pela academia, 10/h, conta no freio; resposta do dono não vira conversa (ehDono em processarEntrada e registrarDoCelular); follow-up parado no aquecimento; texto do FAQ e painel diz "reduz, não elimina".
- Corrigido pelo CEO: (a) rascunho reservava vaga antes da aprovação → descartado deixava aula fantasma com lembrete ao aluno; agora rascunho força confirmar_equipe (vira pedido na Agenda). (b) celular BR sem o 9 no JID → dono virava aluno; compara sem o 9. (c) LGPD minimização: aviso leva só primeiro nome ou final do telefone. (d) troca do número do aviso entra no histórico e aparece no painel.
- Ponto 1 (qualquer conta da equipe troca o número): aceito por ora. Sistema não tem papel dono x atendente; toda conta academia já mexe em tudo. Troca agora registrada com nome. Tarefa: papel "dono" na equipe quando houver 2ª conta em academia real.
- Ponto 2 (vaga reservada no rascunho): recusado → corrigido em (a).
## 2027-01-01 | ceo-meuzapi | be6ff67 superpowers nos 16 agentes (coord-ti): REFAZER
- Prova conferida: diff só acrescenta bloco Método + `skills:` (nada mais mudou); verification-before-completion 3.646 B ≈ 900 tokens/chamada, aceitável; TEST_DATABASE_URL local → 91/91, 0 skip.
- Mudar 1: linha brainstorming nos 12 agentes → "ler pedido e BASE.md; perguntar só o que muda a peça; rotina sem humano → suposição no relatório e seguir". Motivo: texto atual manda perguntar objetivo e público (já fixo em BASE.md) → agente headless da rotina 24h para em pergunta, sem entrega.
- Mudar 2: tirar brainstorming de marketing-radar e vendas-prospeccao (haiku, coleta R7/lista; não fazem peça; skill 17,7 KB ≈ 4,4k tokens sem ganho).
- Mudar 3: receiving-code-review em coord-juridico e marketing-copy → "conferir na fonte (código, texto legal, BASE.md)", não "no código".
- Não subiu para main. Rejulgamento com mesmo critério.

## 2027-01-01 | ceo-meuzapi | 49d7e83 rejulgamento superpowers (coord-ti): APROVADO 9,0, na main
- 3 ajustes conferidos por grep: brainstorming novo em 11, fora de radar e prospecção, "conferir na fonte" em jurídico e copy. Diff só nessas linhas. ceo-meuzapi mantém "no código" (papel revisa código).
- Main: 7d50399 + 33159d6. Conflito em 6 arquivos (branch tem onbrand, gaphunter, founder, ponytail fora da main) → levadas só linhas superpowers; nada de outro pacote subiu. npm test na main 79/79 com TEST_DATABASE_URL.
- Sobra (não trava): linha brainstorming perdeu gatilho "antes de peça nova"; cabeçalho Método cobre.

## 2027-01-02 | ceo-meuzapi | 41b9375 publicação automática + porta anti-genérico (coord-ti): REFAZER 7,0, fora da main
- Autorização do Davi conferida na sessão (02/01 00:45 UTC, fala dele): "100% automático, nem precisa do meu ok, só que eu preciso que seja pertinente ao tema, ao perfil e que não seja genérico". Ideia, banco de 19 formatos e porta: aceitos. Veredito do CEO continua obrigatório.
- Prova (API falsa, nada publicado): media_publish cai depois de publicar → item fica na fila → dia seguinte publica o MESMO item (2x). Item inválido na frente → fila parada todo dia. Item sem aprovação do CEO → publica.
- Mudar 1: gravar estado "publicando" (com creation_id) antes do media_publish; falha ou estado pendente → conferir o perfil, nunca republicar sozinho. Passo 8 de PRODUCAO-AUTO.md manda commit e push de publicados/ (hoje não manda; clone novo repete o post).
- Mudar 2: item inválido → separar com motivo no relatório e seguir para o próximo.
- Mudar 3: publicar só com campo de aprovação do CEO (nota 8+ e data) e rodar checar() inteiro (formato, gancho, roteiro), não só regras() na legenda.
- Mudar 4: teste para cada caso acima; alinhar REGRAS.md § SÓ COM O DAVI (linha "publicar post") e TAREFAS.md à autorização, limitada à fila aprovada pelo CEO.

## 2027-01-02 | ceo-meuzapi | 41b9375 + 34594a0 rejulgamento publicação automática (coord-ti): APROVADO 9,0, na main
- Main: e93cd6f + 1e0c57a. Conflito só em docs (memória coord-ti, REGRAS, TAREFAS) → lado da main + linhas do pacote. npm test na main: 103/103, 0 skip (branch 115: 12 testes de pacotes fora da main).
- Prova do CEO (API falsa, nada publicado), 34594a0 x 41b9375: queda no media_publish + dias seguintes → 1 publish (antes 2); publish sem id → 1 (antes 2); sem aprovação, nota 7,9, nota texto, sem data → 0 publish (antes publicava). Item inválido não trava fila.
- Fila vazia: nada publica até CEO aprovar 1º item. Publicação real pela Graph ainda não testada.
- Sobra, coord-ti antes do 1º item: (1) PRODUCAO-AUTO passo 8 não diz branch → rodar e gravar publicados/ sempre no mesmo branch de trabalho; clone da main sem esse registro repetiria post; (2) `roteiro` apontando arquivo inexistente passa sem checar → recusar; (3) JSON quebrado na fila, em publicados/ some em silêncio → relatar (em publicados/, parar).

## 02/01/2027 · ceo-meuzapi · publicador automático, 2 pontos finais (9faf09b): APROVADO 9,3
- Main: 61867c4 (cherry-pick só de 9faf09b, sem conflito, 3 arquivos). npm test sobre a main: 107/107, 0 skip (branch 119: 12 testes de pacotes fora da main).
- Prova do CEO: script velho com testes novos → 4 falham; novo → passam. CLI real fora da main (branch e HEAD destacado) → exit 3, nada publicado.
- Decisão: registro de execução (só marketing/fila-publicacao/) vai direto à main pelo coord-ti após publicar. Exceção estreita a "main só pela R6"; código segue pela R6. Motivo: clone sem registro repetiria post.
- Sobra (não trava 1º item): script checa nome do ramo, não se main local = origin/main. Main local velha passa → `git pull` do passo 8 é obrigatório; coord-ti automatiza (fetch + comparar hash, diferente → exit 3).
- Publicação real pela Graph segue sem teste. Fila vazia.
