# Proposta: próximo Reels (3 conceitos para o CEO escolher)

Data: 23/12/2026 · Autor: coord-marketing · Status: proposta. Nada produzido, nada publicado, sem commit.
Pergunta do Davi: "E o reels, como poderá ser o novo reels?"

Regras usadas (estudos/video.md, estudos/marketing.md, estudos/gatilhos.md, legenda-atendimento-v4.md):
- Entre 8 e 12 s, com uma dor, uma cena e um CTA. Os Reels de 40 s ficaram entre 7 e 14% assistido, e o de 10 s chegou a 43%.
- A dor do dono vem primeiro, e o produto aparece só no desfecho.
- Tela real ou rosto. Nada de print de outra rede.
- Fecha com um motivo para mandar o Reels a quem cuida da recepção, porque o envio é o sinal que leva o vídeo a quem não segue a conta.
- Loop: o último quadro repete o primeiro, sem tela preta no fim. O CTA entra por cima, no último 1,5 s.
- Texto na tela entre y 230 e 1440, com os 230 px da direita livres. Legenda queimada palavra por palavra.
- Só um pedido por Reels. Nada de ansiedade ou escassez, e os horários são cenas de exemplo, não dados.
- O que já foi reprovado e não se repete: descrever o app, cena longa inventada, dois pedidos, "matricular", contador de R$ e "fechou com a outra" repetido na legenda.

Nota sobre o hookscore.py (ig-reel): ele pontua em inglês, então a nota em português serve só para comparar os ganchos entre si. As notas foram C 59,8, A 47,0 e B 27,2. Quem decide é o teste A/B real, medido pela Graph API.

---

## Conceito A · "23h12" (SÓ ANIMAÇÃO, sem gravar o Davi)

**Gancho no quadro 0**
- Falado (narração ou voz sintética grátis já usada): "Seu aluno perguntou às 23h. Você só viu às 7h."
- Na tela: **23:12. Visto às 07:00.**

**Batidas (10 s)**
| Tempo | O que aparece | Texto na tela |
|---|---|---|
| 0,0 a 2,0 | Celular aceso no escuro. Um balão de WhatsApp entra: "Tem aula experimental amanhã?", com o horário 23:12 | 23:12 |
| 2,0 a 4,0 | O relógio do celular corre até 07:00 e a tela clareia. O balão continua sem resposta | Visto às 07:00 |
| 4,0 a 6,0 | Chega um segundo balão do aluno: "deixa pra lá". O check fica azul | Deixa pra lá. |
| 6,0 a 8,5 | Rebobina e volta para 23:12. O mesmo balão, agora respondido na hora: "Tem sim! Às 7h ou às 19h?" | Mesma hora. Outra resposta. |
| 8,5 a 10,0 | Volta ao celular escuro das 23:12, igual ao quadro 0, para o loop. O CTA entra por cima | Manda pra quem cuida da recepção |

- Precisa do Davi? Não. Dá para fazer só com animação, usando o molde do meuzapi-atendimento-curto, os balões do carrossel ZAP e a fonte Onest.
- CTA: Comenta ATENDIMENTO.

**Legenda**
```
A pergunta chegou às 23h. A resposta, só às 7h.
Academia, box, estúdio ou tatame: quem pergunta de noite quer treinar amanhã.
Manda pra quem cuida da sua recepção.
Comenta ATENDIMENTO que a gente te mostra como responder na hora.
```

**Por que deve bater 40% de assistido:** são 10 s com o desfecho escondido até os 6 s, porque o espectador fica para ver o que acontece com a mensagem. A virada (rebobinar) muda o quadro a cada 2 s, e o fim igual ao começo puxa o replay. É a cena que todo dono já viveu, sem descrever o produto.

---

## Conceito B · "Refém" (ROSTO DO DAVI + tela real)

**Gancho no quadro 0**
- Falado (Davi direto para a câmera, já em movimento, andando na academia): "Se o WhatsApp da academia só anda quando você responde, você não tem recepção."
- Na tela: **Você não tem recepção.**

**Batidas (11 s)**
| Tempo | O que aparece | Texto na tela |
|---|---|---|
| 0,0 a 2,5 | Davi andando com o celular na mão, em plano médio, com a academia ao fundo e sem marca de academia | Você não tem recepção. |
| 2,5 a 5,0 | Close na tela real do celular: a lista de conversas com bolinhas de não lida | Tem refém. |
| 5,0 a 7,5 | Davi de volta, mais perto: "E o refém é você." | O refém é você. |
| 7,5 a 9,5 | Tela real: uma conversa sendo respondida enquanto o celular está em cima do banco, sem ninguém mexer | Respondeu sem você. |
| 9,5 a 11,0 | Davi aponta para a câmera e o CTA entra por cima | Manda pra quem cuida da recepção |

- Precisa do Davi? Sim: 2 tomadas de rosto, no celular dele e em uns 15 minutos. A tela real é gravação de tela do número de teste, sem dado de aluno real.
- CTA: Comenta ATENDIMENTO.

**Legenda**
```
Academia que só anda quando o dono responde o WhatsApp não tem recepção. Tem um dono refém.
Não é falta de esforço. É o negócio inteiro pendurado no seu celular.
Manda pra quem cuida da sua recepção.
Comenta ATENDIMENTO que a gente te mostra como tirar isso das suas costas.
```

**Por que deve bater 40% de assistido:** o rosto e o movimento no quadro 0 seguram mais que a tela estática. A frase "o refém é você" fica guardada para os 5 s e paga o gancho no meio do vídeo. É o padrão de opinião do Enzo, que teve a melhor taxa de comentário por seguidor na amostra, e a legenda é a A, já aprovada.

---

## Conceito C · "3 perguntas depois das 21h" (TELA REAL; dá para fazer sem o Davi)

**Gancho no quadro 0**
- Falado: "Você recebe essas 3 perguntas no WhatsApp da academia depois das 21h?"
- Na tela: **3 perguntas depois das 21h**

**Batidas (12 s)**
| Tempo | O que aparece | Texto na tela |
|---|---|---|
| 0,0 a 2,0 | Gravação de tela real do WhatsApp à noite, com a rolagem já em movimento | 3 perguntas depois das 21h |
| 2,0 a 4,5 | Balão 1: "Abre amanhã cedo?", respondido na hora | 1. Abre amanhã? |
| 4,5 a 7,0 | Balão 2: "Tem aula experimental de jiu?", respondido na hora | 2. Tem experimental? |
| 7,0 a 9,5 | Balão 3: "Nunca treinei, posso ir?", respondido na hora | 3. Iniciante pode? |
| 9,5 a 12,0 | As 3 conversas empilhadas, todas respondidas, e o CTA por cima. O último quadro tem a mesma noite do primeiro | Manda pra recepção. Comenta ZAP |

- Precisa do Davi? Não. É gravação de tela do número de teste mais a legenda animada, e o editor-video faz sozinho.
- CTA: Comenta ZAP. Entrega as 5 respostas do dm-zap.txt, já aprovado, e o Reels funciona como trailer do carrossel ZAP.

**Legenda**
```
Que horas chega a pergunta "nunca treinei, posso ir?" no WhatsApp da sua academia?
Quase sempre quando a recepção já foi embora.
Manda pra quem cuida da sua recepção.
Comenta ZAP que a gente te manda as respostas prontas pra copiar.
```

**Por que deve bater 40% de assistido:** a lista numerada abre um ciclo, e quem ouve "3 perguntas" espera a terceira. Cada batida dura 2,5 s e o quadro muda a cada pergunta. Como é material útil para copiar, também ajuda na meta de envios: o dono manda para o recepcionista. É o mesmo padrão de troca da Next Fit (109 e 118 comentários).

---

## Recomendação

1. **A**, para produzir já: não precisa do Davi, custa R$ 0, reaproveita o molde curto e testa a tese dos 10 s contra os 15 s do curto atual.
2. **C** sai em seguida, como trailer do carrossel ZAP (mesma palavra, mesmo direct).
3. **B** fica para quando o Davi tiver 15 minutos para gravar.

Teste A/B: publicar A e C em dias diferentes, no mesmo horário, e comparar o skip, o % assistido e os envios por alcance pela Graph API.

Publicar e responder comentários só com o ok do Davi.
