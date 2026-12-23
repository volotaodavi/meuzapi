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
