# Carrossel ZAP: "O que seu WhatsApp perde depois das 21h"

Data: 22/12/2026. Autor: coord-marketing. Status: prévia. Nada publicado e nada commitado.
Conta: @meuzapi (MeuZapi, sem Gymates). Público: dono de academia, box, estúdio e luta.
Encaixe no plano (ESTUDO-METRICAS 5.2): é o carrossel isca de sexta, de preferência em collab com o Enzo, porque com 3 seguidores um carrossel solo não tem para quem ir (achado 5).

## Ideia
Uma noite do WhatsApp da academia, das 21h12 às 06h05. São 5 mensagens que chegam com a recepção fechada e, para cada uma, o que a pessoa quer de verdade e a resposta pronta para copiar.
- Por que salva: as 5 respostas servem amanhã, e a tela 8 resume tudo num print.
- Por que compartilha: o dono manda o print para quem cuida da recepção.
- Psicologia: aversão à perda no gancho ("perde"), reciprocidade (material útil antes de qualquer pedido), Zeigarnik (a pilha de notificações não lidas na capa) e a troca de baixo esforço no fim (BJ Fogg: digitar 3 letras).
- Os horários e as mensagens são cenas de exemplo, não dados. Nenhum número da conta aparece em público.

## Telas (1080x1350, PNG)
| # | Tela | Texto na tela |
|---|---|---|
| 1 | Capa | **O que seu WhatsApp perde depois das 21h** (8 palavras). Embaixo: "5 mensagens que chegam com a recepção fechada. E a resposta pra cada uma." Pilha de 5 notificações que vão apagando: 21:12, 22:40, 23:47, 00:30, 06:05. |
| 2 | A aposta (tapa) | "Quem manda mensagem às 23h já decidiu treinar." / "Só falta escolher onde." / "Se a resposta sai às 9h do dia seguinte, ele pode já ter escolhido." |
| 3 | 21h12 | Chega: "oi, vcs tem aula experimental?" Ele quer um dia e um horário, não um "temos sim". Responda assim: "Tem sim! Amanhã às 7h ou às 19h. Qual fica melhor pra você?" Nota: "Troque os horários marcados pelos seus." |
| 4 | 22h40 | Chega: "quanto tá o plano?" Ele quer saber se cabe antes de se comprometer. Responda assim: "Te mando os planos agora. Você vai treinar mais de manhã ou à noite? Assim te mostro o que encaixa." (sem valor) |
| 5 | 23h47 | Chega: "tem turma pra iniciante? nunca treinei" Ele quer não passar vergonha no primeiro dia. Responda assim: "Tem, e ninguém começa sabendo. A turma de quinta, 19h, é a mais tranquila pra estrear. Reservo uma vaga?" |
| 6 | 00h30 | Chega: "posso ir com um amigo?" Ele quer companhia pra não desistir sozinho. Responda assim: "Pode! Vocês fazem a aula experimental juntos. Me manda o nome dele que eu já coloco os dois na lista." |
| 7 | 06h05 (amanhecer) | Chega: "abre que horas hoje?" Ele quer ir hoje, antes de mudar de ideia. Responda assim: "Já estamos abertos até as 22h. Que horas você vem? Me fala seu nome que eu aviso a recepção." |
| 8 | Resumo (o print) | "As 5 da noite, num print só": 5 linhas (hora, pergunta, regra). Faixa: "Toda resposta termina com um horário ou com uma pergunta." |
| 9 | CTA | "Comenta **ZAP** e a gente te manda no direct as 5 respostas em texto, prontas pra copiar, e o passo a passo da mensagem de ausência do WhatsApp Business." Ponte: "Quando não tiver ninguém acordado pra responder, a MeuZapi responde o WhatsApp da sua academia 24h." |

Visual: o fundo escurece de tela em tela (21h a 00h30) e amanhece em verde na 06h05. A mensagem recebida fica à esquerda, em balão claro, e a resposta à direita, em lima, como no WhatsApp. Os horários que o dono deve trocar vêm marcados. Fonte Onest (da marca) e paleta #0B2E2A, #00A884, #C6F36B. Sem emoji e sem logo grande, só o @meuzapi e o número da tela.
Alt text da capa: "Tela escura com o título 'O que seu WhatsApp perde depois das 21h' e cinco notificações de WhatsApp empilhadas, das 21:12 às 06:05, perguntando sobre aula experimental, plano, turma para iniciante, levar um amigo e horário de abertura."

## Peça útil do direct (palavra ZAP)
Texto em marketing/carrossel-zap/dm-zap.txt (887 caracteres, cabe no limite de 1.000 da DM). Leva as 5 respostas em texto para copiar, o caminho da mensagem de ausência no WhatsApp Business (Ferramentas comerciais > Mensagem de ausência > Fora do horário comercial) e, por último, o link /solicitar.
**Antes de publicar:** hoje a palavra ZAP está desligada (`ativa: false`) e aponta para o cartão DM_MEUZAPI, que não traz as 5 respostas. Para a legenda dizer a verdade, é preciso criar um DM_ZAP com o texto de dm-zap.txt em scripts/ig-gymates-dm.js e ligar a ZAP, com o ok do Davi. Não mexi no script.

## Por que deve bater as metas
- Envios >= 1 por 100: a tela 8 funciona sozinha como print para a recepção. Até hoje, os únicos envios da conta vieram de cenas de noite (Júlia e 23h47).
- Comentário: a troca segue o padrão do estudo v4 (comentar para receber algo útil, como a Next Fit com 109 e 118 comentários), e ZAP custa 3 letras. Os 9 pedidos anteriores não tinham troca e tiveram 0 comentários.
- Salvos (0 na história da conta): são respostas prontas para usar amanhã.
- Skip e % assistido não se aplicam a carrossel. A medida equivalente é o swipe até a tela 9, ajudado pela numeração 1/9 e pela noite que avança.

## Arquivos
slides.html (fonte), slide-1.png a slide-9.png, legenda.txt, dm-zap.txt e onest-latin.woff2 (cópia da fonte da marca). Para renderizar de novo: Playwright (/opt/node-tools) com Chrome, um screenshot por `section`.
