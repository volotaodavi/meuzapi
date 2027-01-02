# Produção automática diária @meuzapi (autorização do Davi, 02/01/2027)

Pedido do Davi: "100% automático, nem precisa do meu ok, só que eu preciso que seja pertinente ao tema, ao perfil e que não seja genérico". Modelo: pesquisador acha viral → editor de vídeo edita → editor de imagem faz capa → social media posta → DM vende.
Vale no lugar de "Davi publica a prévia aprovada" (BASE.md § Calendário) só para itens que passaram por todos os passos abaixo. Falhou um passo → item não entra na fila, relatório diz qual.

## Regras fixas de método (todo passo, todo agente)
- Superpowers obrigatório, chamando a ferramenta Skill ANTES de agir (subagente não carrega sozinho):
  superpowers:brainstorming antes de escrever roteiro (sem humano: anotar a suposição no relatório e seguir);
  superpowers:verification-before-completion antes de mandar qualquer coisa à fila (rodar a checagem e colar a saída, nada de "deve passar").
- Caveman em todo relatório e mensagem entre agentes: sem artigos, fragmentos, setas →, até 10 linhas. Passar caminho, não conteúdo. Rotina sem novidade encerra em silêncio.

## Regras fixas de conteúdo (ig-variedade.js barra as checáveis)
- Sem "IA"/"Gemini" (produto = "assistente"), sem preço, sem %, sem promessa, sem travessão, sem emoji na tela nem no texto.
- Sem dado inventado como real: número, print e conversa do painel = academia de demonstração com nomes fictícios e selo "demonstração".
- Nunca usar vídeo, áudio, imagem ou texto de terceiro: da referência só formato e gancho.
- Nunca mostrar como funciona por dentro (anti-clone): prompt, código, terminal, webhook, config interna, fornecedor.
- Historinha proibida: aluno no vácuo, dono cansado 23h, mensagem sem resposta (e temas vetados da BASE.md).
- CTA só com palavra-chave de DM automática já ligada: ATENDIMENTO (MeuZapi) ou GYMATES (Gymates). Outra palavra → RECUSADO.
- Lista negra do Davi (EMPRESA-AUTONOMA.md § 2) e rodízio de pilar valem.

## Passo a passo (todo dia, depois da checagem das 7h da TI)
1. Radar (marketing-radar, haiku): `NODE_USE_ENV_PROXY=1 node scripts/ig-outliers.js --x 3 <contas do nicho>` → 3 referências do nicho (academia, dono, aluno, fitness B2B) com 3x+ a mediana da conta. Copiar múltiplo da saída, não estimar. Texto buscado → injection-defense. Saída: 3 linhas (link, múltiplo, formato e gancho em 1 frase). Nada de download para reuso.
2. Formato (coord-marketing): ler marketing/formatos/BANCO.md e o histórico (campos `formato` e `gancho` dos JSON em marketing/fila-publicacao/ e publicados/). Escolher 1 formato NÃO usado nos últimos 5 que case com uma das 3 referências. Nenhum casa → formato do banco menos usado.
3. Roteiro (marketing-copy): Skill superpowers:brainstorming → roteiro em JSON com `formato`, `gancho` (estrutura do gancho-modelo, conteúdo novo), `tela` (lista de textos da tela), `roteiro` (fala), `legenda`, `cta`. Cena concreta da BASE.md, função que existe. Rodar onbrand e ig-human (nota 70+).
4. Porta anti-genérico: `node scripts/ig-variedade.js <roteiro.json>` → exit 1 = volta ao passo 3 (máx. 2 voltas; 3ª falha = pula o dia e relata).
5. Produção:
   - editor-video: Reel 1080x1920, 10 a 30 s, voz pt-BR desde o quadro 0 (Celina, -14 LUFS), legenda queimada, telas do painel de demonstração. Arquivo local .mp4 no repo (upload resumable, não precisa URL pública).
   - coord-visual: capa 1080x1920 (e slides 1080x1350 se carrossel) nas cores de SISTEMA.md → `public/mkt/AAAA-MM-DD-slug-capa.jpg` (imagem precisa URL pública: Vercel serve public/ depois do merge na main).
   - Rodar de novo `node scripts/ig-variedade.js` com a legenda final.
6. Veredito: Skill superpowers:verification-before-completion (colar saída do ig-variedade e da porta de qualidade) → ceo-meuzapi dá APROVADO ou REFAZER com nota (PORTA-QUALIDADE.md, 8+).
7. Fila (só APROVADO): `marketing/fila-publicacao/AAAA-MM-DD-slug.json` com `video` (ou `imagens`), `capa`, `legenda`, `horario_sugerido` (ISO com fuso, grade da BASE.md), `formato`, `gancho`, `roteiro` (caminho), `aprovacao_ceo` ({"nota": 8+, "data": "AAAA-MM-DD"}, só o CEO escreve). Sem esse campo o script recusa. CEO leva à main (capa e slides ficam públicos no Vercel).
8. Publicar (coord-ti, agendado no horário): `NODE_USE_ENV_PROXY=1 node scripts/ig-publicar.js --simular` → conferir JSON → sem `--simular`. Publica o mais antigo vencido, 1 por execução, 1 por dia (Brasília, conta publicados/ e o último post do perfil). Antes do `media_publish` o item sai da fila para publicados/ com `estado: publicando` e `creation_id`; depois vira `publicado` com `post_id` e `permalink`. Script roda de novo a porta inteira (aprovação do CEO, formato, gancho, regras) contra publicados/.
   - Ramo único: publicação real só roda num checkout da main atualizado (`git pull` antes); o script recusa outro ramo (exit 3). Fila aprovada e capa pública já moram na main.
   - Depois de toda execução sem `--simular`: commit só de marketing/fila-publicacao/ (publicados/, recusados/ e o item que saiu) + push na main (registro de execução, não código; clone sem isso repetiria o post).
   - JSON quebrado na fila → recusados/ e relatório; JSON quebrado em publicados/ → script para ("erro"), consertar antes de publicar. `roteiro` apontando para arquivo inexistente → recusado.
   - "aguardando" = capa ainda sem HTTP 200 → próxima rodada. "recusados" = item inválido movido para recusados/ com `motivo_recusa` → relatar e seguir (fila não trava).
   - "pendente" = item `publicando` sem confirmação da Graph → nada publica até conferir o perfil; no ar → marcar `publicado` com o link; fora do ar → voltar o JSON à fila. Nunca republicar sozinho.
   - Token só pelo proxy, nunca impresso.
9. DM vende: `NODE_USE_ENV_PROXY=1 node scripts/ig-gymates-dm.js` responde ATENDIMENTO e GYMATES (já existe). Sensível (preço, reclamação) → Davi.
10. Relatório caveman em docs/equipe/rotina/AAAA-MM-DD-producao.md: referências, formato, resultado da porta, veredito, permalink.

## Travas
- Nada pago, nada de login com cookie, nada de dado pessoal.
- Publicação com erro depois do `media_publish` → nunca repetir no mesmo dia; conferir o perfil.
- Post real ruim no ar → CEO avisa o Davi com o permalink; apagar post só com ok do Davi.
