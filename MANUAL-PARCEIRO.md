# Manual do Parceiro MeuZapi

**Quem vê o quê**
| Pessoa | Vê | Não vê |
|---|---|---|
| Parceiro | Relatório das suas academias (quantas, quais, qual está com erro), configuração, WhatsApp, teste do robô e equipe | Conversas, contatos e agenda das academias |
| Equipe da academia (entra pelo link de convite) | Atendimentos, agenda, configuração e WhatsApp da própria academia | Outras academias |

Com a MeuZapi você coloca um robô com IA pra atender o WhatsApp das academias da sua carteira: ele tira dúvidas, agenda aula experimental ou avaliação física e chama um atendente quando precisa. Tudo é feito pelo navegador, no computador ou no celular, sem instalar nada.

**Você vai precisar de:**
- o link do painel, o e-mail e a senha (enviados pelo administrador da MeuZapi);
- as informações da academia: endereço, horários, planos e preços, modalidades e as perguntas que os clientes mais fazem;
- o celular com o **WhatsApp da academia**. Use um **chip só da academia**, nunca um número pessoal: o WhatsApp pode bloquear números que usam robô.

---

## 1. Entrar
1. Ainda não tem acesso? Faça seu pedido em **/credenciamento** (no site da MeuZapi). Quando for aprovado, você recebe o login.
2. Abra **/entrar** e entre com seu e-mail e senha.
3. Na primeira vez, vá em **Minha conta** (canto de baixo) e **troque a senha**.

## 2. Cadastrar a academia
1. Clique no **+** (no topo, à esquerda) ou em **Cadastrar academia**.
2. Digite o nome e clique em **Cadastrar**. A aba **Visão geral** mostra uma lista do que falta para a academia ficar pronta.

## 3. Configurar (6 passos)
Preencha um passo de cada vez e clique em **Salvar e continuar**. Dá para voltar e mudar quando quiser: o robô usa a versão salva a partir da próxima mensagem.

1. **Dados:** nome, endereço (com ponto de referência), horário de funcionamento e contato.
2. **Planos:** cada plano com nome e preço, mais modalidades e regras da aula experimental e da avaliação. *O robô nunca inventa preço.*
3. **Perguntas:** as dúvidas que mais chegam e a resposta certa (comece pelas 3 mais comuns).
4. **Personalidade:** nome da atendente virtual (ex.: "Bia"), mensagem de boas-vindas, tom de voz, quantidade de emojis e tamanho das respostas.
5. **Atendimento humano:** quando chamar um atendente (desconto, reclamação, cancelamento…) e as **respostas rápidas** da equipe (ex.: `/preco`, `/endereco`, `/pix`). Cumprimentos como "oi" e "boa tarde" nunca chamam atendente.
6. **Agenda:** o que o robô pode marcar, dias, primeiro e último horário, duração e antecedência. Cada horário recebe **1 pessoa**.

## 3.0 O @ da academia (link próprio)
Ao cadastrar, você escolhe o **@ da academia** (ex.: `@forcatotal`). Ele vira o endereço próprio da academia: **meuzapi.vercel.app/@forcatotal**. É por ali que a equipe da academia entra no atendimento. Para copiar ou trocar o @, abra a academia → **Visão geral**.

## 3.1 Dar acesso à equipe da academia
Aba **Equipe** → nome e e-mail de quem vai atender → **Gerar link de acesso** → **Enviar no WhatsApp**. A pessoa abre o link, cria a senha e já cai no atendimento. O link vale 7 dias e funciona uma vez. Dá para tirar o acesso a qualquer momento.

## 4. Testar o robô (antes de ligar)
Na aba **Testar robô**, converse como se fosse um cliente. Nada vai para o WhatsApp e nada fica gravado.

Teste pelo menos isto:
- "Quanto custa?": deve responder com os seus preços;
- "Quero agendar uma aula": deve oferecer horários livres;
- "Tem desconto?": deve chamar um atendente.

Embaixo de cada resposta aparece **o que o robô decidiu e por quê** (ex.: 🔴 *Chamou atendente: pediu desconto*). Se não gostar de alguma resposta, ajuste a configuração e teste de novo.

## 5. Conectar o WhatsApp
1. Aba **WhatsApp** → **Conectar WhatsApp**. Aparece um QR Code.
2. No celular da academia: WhatsApp → **⋮ / Configurações** → **Aparelhos conectados** → **Conectar um aparelho** → aponte a câmera para o QR Code.
3. Quando aparecer 🟢 **Conectado**, está pronto. O QR Code muda a cada 40 segundos e a tela atualiza sozinha.

## 6. Ligar o robô
Ainda na aba **WhatsApp**, clique em **Ligar robô**. A partir daí, toda mensagem que chegar no número da academia é respondida.

## 7. Atendimentos (equipe da academia)
O parceiro acompanha pelo **relatório** na tela inicial. As conversas ficam só com a equipe da academia.

Aba **Atendimentos**: à esquerda a fila de conversas (quem **precisa de humano** aparece primeiro, em vermelho), no meio a conversa e à direita a ficha do contato.

- **Filtros:** Todas, Precisa de humano, Com o robô, Agendados, Matriculados, e busca por nome, telefone ou mensagem.
- **Responder:** escreva embaixo e aperte **Enter** (Shift+Enter pula linha). A mensagem sai pelo WhatsApp e **o robô pausa nessa conversa**.
- **Respostas rápidas:** digite **/** no campo de mensagem, escolha com as setas e aperte Enter.
- **Devolver ao robô:** botão 🤖 no topo da conversa.
- **Ficha do contato:** etapa do funil, botões **Matriculado** e **Perdido**, objetivo, agendamentos e **notas** da equipe.
- **Funil:** o ícone ao lado da busca mostra todos os contatos por etapa.
- **Aviso de atendente:** o painel apita e mostra o número no título da aba quando alguém precisa de humano. Na tela inicial dá para ativar o aviso no computador.
- **Baixar planilha:** exporta os contatos para Excel ou Google Planilhas.

### Atalhos do teclado (aperte ? no painel para ver)
| Tecla | O que faz |
|---|---|
| J / K (ou ↓ ↑) | Próxima / anterior conversa |
| R ou Enter | Ir para o campo de resposta |
| / | Respostas rápidas (no campo de mensagem) |
| P | Pausar robô / devolver ao robô |
| M / X | Marcar como matriculado / perdido |
| N | Escrever nota |
| H | Ver só quem precisa de atendente |
| F ou Ctrl K | Buscar |
| Alt 1…6 | Trocar de aba |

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
| Na conversa aparece "⚠️ A resposta não chegou ao cliente" | O WhatsApp estava desconectado ou fora do ar. Reconecte na aba WhatsApp e responda o cliente pelo painel. |
| O robô falou algo errado | Corrija em **Configurar** (principalmente em Perguntas e Planos), salve e teste de novo. |
| Áudio ou foto do cliente | O robô ignora áudios e fotos sem legenda. Veja no celular e responda pelo painel. |
| Muitas tentativas de login | Por segurança, o login trava por 15 minutos depois de 8 senhas erradas. Espere e tente de novo. |
