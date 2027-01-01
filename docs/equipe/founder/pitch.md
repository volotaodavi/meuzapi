MeuZapi, um assistente que responde o WhatsApp da sua academia a qualquer hora, com os preços, horários e respostas que você cadastrou. Pergunta fora do cadastro, desconto, reclamação e cancelamento vão para a sua equipe, com o motivo.
Ele se apresenta como assistente da academia e só marca aula experimental ou avaliação física em horário que está livre na sua agenda. Antes de ligar, você testa as respostas no painel.
Gosta de responder você mesmo? Responda pelo celular, como sempre: naquela conversa o assistente para na hora. No painel também dá para pausar ou devolver qualquer conversa.
Não substitui seu sistema de catraca ou de gestão, nem pede integração: cuida só do WhatsApp, conectado por QR Code.
A conexão não é oficial do WhatsApp e existe risco de bloqueio do número; se acontecer, o número não volta. Para reduzir o risco: chip só da academia, o assistente só fala com quem já mandou mensagem para vocês, sem disparo em massa, e tem limite de respostas por minuto.
Piloto de 14 dias sem custo, com conversas, agendamentos marcados e tempo de resposta no painel. Só continua se quiser: a partir de R$ 97 por mês, cancelamento livre.

<!--
PROVAS (cada afirmação → arquivo:linha)
- responde com o cadastrado → src/logica.js:142 ("Tire dúvidas usando só as informações acima"), :167 ("Nunca invente preços, promoções, horários"); docs/equipe/BASE.md:11. Limite: é instrução ao modelo, não trava de código; erro raro possível → por isso "pergunta fora do cadastro vai para a equipe".
- pergunta fora do cadastro, desconto, reclamação, cancelamento → equipe, com motivo → src/logica.js:35 (padrões true), :155-165; src/motor.js:282 (evento precisa_humano com motivo e resumo).
- se apresenta como assistente, não mente se perguntarem → src/logica.js:117.
- só marca em horário livre → src/logica.js:146-150 e revisarAgendamento (trava de código, "o sistema confere a agenda"); src/logica.js:310 (revisarAgendamento), src/motor.js:262.
- testa antes de ligar → public/app.js:527 (Testar o assistente), :862 ("Configure, teste e ligue").
- responde pelo celular → assistente para naquela conversa → src/motor.js:462-474 (registrarDoCelular: bot_ativo=false); src/app.js:737. Só vale para contato que já está no MeuZapi (motor.js:466).
- pausar/devolver conversa no painel → public/app.js:1065; src/app.js:597-617 (papel da academia pode, soConversas).
- não substitui catraca/gestão, sem integração → nenhuma integração com catraca ou sistema de gestão no código (grep "catraca" em src/ só acha limite de login, src/app.js:85-92).
- conexão não oficial, risco de bloqueio → public/index.html:245; public/app.js:892. Número banido não volta → OPERACAO.md:63.
- chip só da academia → public/app.js:892; public/index.html:245.
- só fala com quem já mandou mensagem → leads só nascem de mensagem recebida: único INSERT INTO leads em src/motor.js:206; lembrete e follow-up só para leads existentes (src/motor.js:382, :437).
- limite de respostas por minuto → src/motor.js:162-170 (freioIA: 30/min por academia, 15 por conversa em 10 min).
- painel: conversas, agendamentos, tempo de resposta → public/app.js:536-544 (conversas hoje, agendamentos marcados), :510-514 (assistente e equipe respondem em); src/app.js:996 (agendamentos_30d).
- piloto 14 dias, R$ 97, cancelamento livre → docs/equipe/BASE.md:29-30.

FORA DO PITCH DE PROPÓSITO (não existe ou não é do dono)
- "desligar tudo": botão Desligar assistente só para admin/parceiro (src/app.js:163, :378) → dono da academia não desliga sozinho.
- aviso ao dono fora do painel: alerta de "precisa de você" é só som e notificação do navegador com painel aberto (public/app.js:199-208); n8n (vps/n8n/fluxo-eventos-meuzapi.json) não manda WhatsApp ao dono.

SUGESTÕES DE FEATURE PARA O TI (não prometer até existir)
1. Botão "Desligar assistente" para o papel academia (dono), não só parceiro (confiança: controle total).
2. Aviso no WhatsApp pessoal do dono quando a conversa vai para a equipe (hoje só painel aberto).
3. Relatório do piloto (dia 14): aulas marcadas, respostas fora do horário, conversas passadas à equipe, em PDF ou mensagem.
4. Modo "rascunho": assistente sugere a resposta e o dono aprova antes de enviar, nos primeiros dias (ataca medo de errar preço).
5. Aquecimento de número novo: limite menor de envios nos primeiros dias e alerta de risco no painel (reduz bloqueio; não elimina).
6. Leitura do cadastro de planos e horários a partir do sistema de gestão/catraca já usado (evita cadastrar duas vezes).
-->
