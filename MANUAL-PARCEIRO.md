# Manual do Parceiro MeuZapi

Com a MeuZapi você coloca um robô com IA pra atender o WhatsApp das academias da sua carteira: ele tira dúvidas, agenda aula experimental ou avaliação física e chama um atendente quando precisa. Tudo é feito pelo navegador, no computador ou no celular, sem instalar nada.

**Você vai precisar de:**
- o link do painel, o e-mail e a senha (enviados pelo administrador da MeuZapi);
- as informações da academia: endereço, horários, planos e preços, modalidades e as perguntas que os clientes mais fazem;
- o celular com o **WhatsApp da academia**. Use um **chip só da academia**, nunca um número pessoal: o WhatsApp pode bloquear números que usam robô.

---

## 1. Entrar
1. Abra o link do painel e entre com seu e-mail e senha.
2. Na primeira vez, vá em **Minha conta** (canto de baixo) e **troque a senha**.

## 2. Cadastrar a academia
1. Clique no **+** (no topo, à esquerda) ou em **Cadastrar academia**.
2. Digite o nome e clique em **Cadastrar**. Você cai direto na tela de configuração.

## 3. Configurar (6 passos)
Preencha um passo de cada vez e clique em **Salvar e continuar**. Dá para voltar e mudar quando quiser: o robô usa a versão salva a partir da próxima mensagem.

1. **Dados:** nome, endereço (com ponto de referência), horário de funcionamento e contato.
2. **Planos:** cada plano com nome e preço, mais as modalidades e as regras da aula experimental e da avaliação. *O robô nunca inventa preço: o que não estiver aqui, ele não fala.*
3. **Perguntas:** as dúvidas que mais chegam e a resposta certa. Ex.: *"Tem estacionamento?" → "Sim, gratuito para alunos."* Comece pelas 3 mais comuns.
4. **Jeito de falar:**
   - o tom (simpático, descontraído ou formal) e frases que a academia gosta de usar;
   - **quando chamar um atendente**: desconto, reclamação, cancelamento, pedido de falar com pessoa, pergunta fora do cadastro. Dá para incluir outros casos, como *"tem lesão ou problema de saúde"*;
   - se a conversa volta sozinha para o robô depois de algumas horas, ou só quando o atendente clicar.
5. **Agenda:** o que o robô pode marcar (aula experimental e/ou avaliação), os dias da semana, o primeiro e o último horário, a duração e a antecedência mínima. Cada horário recebe **1 pessoa**: o sistema nunca marca duas pessoas no mesmo horário.
6. **Avançado** (opcional): a chave própria do Gemini (aí a cota grátis da IA fica só para essa academia) e um endereço para avisar outro sistema (Google Agenda, planilha etc.).

## 4. Testar o robô (antes de ligar)
Na aba **Testar robô**, converse como se fosse um cliente. Nada vai para o WhatsApp e nada fica gravado.

Teste pelo menos isto:
- "Quanto custa?": deve responder com os seus preços;
- "Quero agendar uma aula": deve oferecer horários livres;
- "Tem desconto?": deve chamar um atendente.

Embaixo de cada resposta aparece **o que o robô decidiu e por quê** (ex.: 🔴 *Chamou atendente — pediu desconto*). Se não gostar de alguma resposta, ajuste a configuração e teste de novo.

## 5. Conectar o WhatsApp
1. Aba **WhatsApp** → **Conectar WhatsApp**. Aparece um QR Code.
2. No celular da academia: WhatsApp → **⋮ / Configurações** → **Aparelhos conectados** → **Conectar um aparelho** → aponte a câmera para o QR Code.
3. Quando aparecer 🟢 **Conectado**, está pronto. O QR Code muda a cada 40 segundos e a tela atualiza sozinha.

## 6. Ligar o robô
Ainda na aba **WhatsApp**, clique em **Ligar robô**. A partir daí, toda mensagem que chegar no número da academia é respondida.

## 7. Acompanhar os atendimentos
Aba **Atendimentos**: o funil com as etapas **Novos → Em atendimento → Agendados → Precisa de humano → Matriculados / Perdidos**.

- Uma bolinha vermelha ao lado da academia mostra quantas conversas estão **esperando atendente**.
- Clique num contato para ver a conversa inteira, com o motivo de cada decisão do robô.
- **Responder como atendente:** escreva embaixo e envie. A mensagem sai pelo WhatsApp da academia e **o robô pausa nessa conversa**.
- **Devolver ao robô:** quando terminar, clique no botão e o robô volta a atender esse cliente.
- **Mudar a etapa:** use a caixinha no topo da conversa (ex.: marque **Matriculado** quando fechar a venda).
- **Baixar planilha:** exporta todos os contatos para Excel ou Google Planilhas.

## 8. Agenda
Aba **Agenda**: todas as aulas experimentais e avaliações marcadas. Depois do horário, marque **Compareceu**, **Faltou** ou **Cancelado**.

## 9. Academia parou de pagar?
- **Suspender:** aba WhatsApp → **Desligar robô / suspender**. O robô para, mas as conversas e os contatos ficam guardados. Para voltar, é só **Ligar robô**.
- **Excluir de vez** (apaga tudo, sem volta): peça ao administrador da MeuZapi.

---

## Problemas comuns
| O que aconteceu | O que fazer |
|---|---|
| Aparece "Servidor do WhatsApp fora do ar" | Avise o administrador da MeuZapi (a VPS pode estar reiniciando). Tente de novo em 5 minutos. |
| O WhatsApp ficou "Desconectado" | Aba WhatsApp → **Conectar WhatsApp** e leia o QR Code de novo. |
| O robô respondeu "Só um instante…" e chamou atendente sem motivo | A IA ficou indisponível (geralmente acabou a cota grátis do dia). A conversa foi para "Precisa de humano": responda pelo painel. |
| Na conversa aparece "⚠️ Resposta não foi entregue" | O WhatsApp estava desconectado ou o servidor estava fora. Reconecte e responda o cliente pelo painel. |
| O robô falou algo errado | Corrija em **Configurar** (principalmente em Perguntas e Planos), salve e teste de novo. |
| Áudio ou foto do cliente | O robô ignora áudios e fotos sem legenda. Veja no celular e responda pelo painel. |
| Muitas tentativas de login | Por segurança, o login trava por 15 minutos depois de 8 senhas erradas. Espere e tente de novo. |
