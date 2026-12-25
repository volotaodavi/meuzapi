# Empresa autônoma: mapa e rotinas (ceo-meuzapi, 24/12/2026)

Origem: Reels do @oandrenuneu (86,7 s, transcrito com faster-whisper small, CPU, local). Ideia do vídeo: três camadas. (1) a IA que já usamos, que sozinha é "estagiária sem cargo"; (2) 12 agentes, um por cargo (espião, copywriter, editor, gestor de tráfego, comercial); (3) diretor que divide o trabalho e "Cérebro Mestre" com o que vende, para quem e o jeito de falar. Acima de tudo, o dono: "nada é postado, enviado ou pago sem o seu ok".
O que falta no vídeo e falta aqui: de onde vêm as ideias. Lá, o dono ainda pede. Aqui, as ideias passam a nascer de fontes automáticas e o CEO filtra.
Status: plano. Nenhuma rotina criada. Ativação depois do ok do Davi.

## 1. Mapa da empresa (8 funções)

| função | agente dono | ferramenta grátis | rotina que dispara | o que entrega |
|---|---|---|---|---|
| pesquisar | coord-marketing (espião) + coord-gatilhos (ciência) | Graph API (métricas, comentários, business_discovery), agent-reach (web pública), OpenAlex e PubMed, Google Trends público | R7 Radar (nova, diária) + R5 segunda (já existe) | candidatos em marketing/diretor/BANCO-GANCHOS.md, sempre com fonte |
| planejar | coord-marketing, julgado pelo ceo-meuzapi | BANCO-GANCHOS.md, REPERTORIO.md (rodízio de pilar), content-strategy (pesos) | R8 Pauta (nova, semanal) | marketing/diretor/PAUTA-AAAA-Sww.md: 3 Reels da semana |
| escrever | coord-marketing | ig-reel (hookscore.py), ig-caption, ig-human, FreeLLMAPI só para rascunho sem dado pessoal | R2 (existe; passa a ler a PAUTA) | roteiro + legenda |
| editar | editor-video | Remotion, ffmpeg, faster-whisper (legenda), som livre | R2 | MP4 1080x1920 + folha de quadros |
| desenhar | coord-visual | Remotion, Playwright, ig-carousel, sistema visual em marketing/identidade | R4 (existe) | arte, capa, auditoria |
| postar | Davi (ok) → coord-marketing prepara | pacote de prévia (MP4, legenda, dia e hora) | R6 junta em "PARA O DAVI" | PRECISA DO DAVI |
| anunciar | sem tráfego pago. Vira "distribuir" orgânico: coord-marketing | collab com o Enzo, lista de 10 donos para envio manual, repost em Stories | R8 monta o pacote de distribuição | PRECISA DO DAVI (envio é dele) |
| atender | coord-marketing | scripts/ig-gymates-dm.js (private reply oficial por palavra-chave), rascunhos da R1 | DM a cada hora (existe) + R1 9h e 19h (existe) | DM automática só nas palavras já aprovadas; resposta manual = PRECISA DO DAVI |

Diretor (camada 3 do vídeo): ceo-meuzapi julga, coord-institucional divide em TAREFAS.md.
Agentes: os 8 atuais cobrem as 8 funções. Nenhuma coordenadoria nova. Se a R7 pesar, o coord-marketing pede a contratação de marketing-radar (model: haiku, tools Read, Grep, Bash, Write), aprovada pelo CEO.

## 2. Cérebro Mestre (memória central)

Não é ferramenta nova. São arquivos que já existem, com um dono cada:
- O que vende, para quem, pilares e concorrência: marketing/diretor/BASE.md (coord-marketing).
- Jeito de falar: marketing/diretor/voice-template.md + REGRAS.md (proibidos).
- O que o Davi e o CEO aprovaram ou reprovaram: docs/equipe/DECISOES.md (só a R6 escreve).
- Banco de ganchos com fonte, hookscore e resultado: marketing/diretor/BANCO-GANCHOS.md (novo; criado na 1ª R7).
- Lista negra: temas e formatos reprovados pelo Davi (carrossel 6 semanas, tour de recursos, conteúdo educativo do zero, pergunta de aluno no WhatsApp, fora do horário nos 10 posts após 23/12, legenda que descreve o vídeo, legenda solta sem contexto, emoji, voz sintética Kokoro pf_dora, vídeo com cara de template: brilho difuso com iPhone inclinado). A R7 lê antes de propor. Repetir = DESCARTAR automático. Redação e peça pronta: checklist em marketing/diretor/PORTA-QUALIDADE.md (nota 8 ou mais para chegar ao Davi).
Toda rotina lê só o trecho do Cérebro que precisa (Grep). Nada de dado pessoal no Cérebro: comentário e DM entram sem nome, sem @, só a frase.

## 3. Fontes automáticas de ideia (entrada da R7)

| fonte | como | sinal que vira candidato |
|---|---|---|
| métricas próprias | Graph API, últimos 10 posts | post acima da mediana em envios ou % assistido → variar o gancho; abaixo → não repetir |
| comentários e DMs | Graph API + estado do ig-gymates-dm.js | pergunta ou objeção que aparece 2 vezes ou mais → gancho na palavra do dono |
| referências | business_discovery de contas comerciais públicas do nicho (lista em marketing/referencias/) | post com engajamento 3x ou mais a mediana da própria conta (outlier, mesmo critério do SWIPE.md) |
| ciência | coord-gatilhos (R5 segunda): 2 ganchos com DOI | gancho já vem com fonte |
| trends públicas | Google Trends BR (página pública) via agent-reach | assunto ligado a academia, treino, janeiro, verão ou pequeno negócio |
| banco | BANCO-GANCHOS.md | gancho que ganhou e ainda não teve variação |

Limite: sem login com cookie, sem scraping do Instagram fora da Graph API, sem link com dado de aluno ou cliente no jina.ai.

## 4. Filtro do CEO (sem esperar o Davi)

Cada candidato passa por 4 portas, em ordem. Caiu numa, sai:
1. Fonte rastreável (link, ID do post, DOI ou frase real anonimizada). Sem fonte = DESCARTAR.
2. Lista negra e REGRAS.md (preço, %, "IA", travessão, emoji, tema proibido, rodízio de pilar).
3. hookscore.py (ig-reel) de 50 ou mais. Abaixo disso, reescreve até 3 vezes; se não passar, sai.
4. Nota de prioridade (pesos de content-strategy): dor do dono 40%, encaixe com o produto 30%, potencial de envio e alcance 20%, custo de produção 10%. Entram as 3 maiores da semana.
Aprovado na R8 → R2 produz → R6 julga a peça pronta contra a fonte dela → prévia ao Davi.
Ressalva: hookscore.py foi feito para inglês. A R9 compara a nota com o resultado real e ajusta o limiar. Até lá, a nota é só um indício.

## 5. Nova regra de origem das ideias (substitui a de 23/12 em DECISOES.md)

Antes: "nenhuma peça nova sem referência do Davi ou algo que ele já aprovou".
Agora: toda peça parte de uma fonte rastreável registrada no BANCO-GANCHOS.md: (a) referência do Davi; (b) referência externa medida (outlier de 3x ou mais); (c) dado próprio (métrica ou comentário/DM real); (d) pesquisa citada do coord-gatilhos; (e) trend pública com link. Ideia "da cabeça" do agente continua proibida.
- A referência do Davi fura a fila e é seguida à risca.
- Toda peça precisa passar nas 4 portas do filtro do CEO. O CEO compara a peça pronta com a fonte dela, como hoje faz com a referência do Davi.
- O que o Davi reprovar vai para a lista negra no mesmo dia.
- Publicar continua com o Davi. A regra muda só a origem da ideia, não o ok.

## 6. Rotinas novas (não criadas; ativar depois do ok)

| # | nome | frequência (Brasília) | cron UTC | o que faz | o que entrega |
|---|---|---|---|---|---|
| R7 | Radar de ideias | todo dia 6h30 | `30 9 * * *` | lê as 6 fontes da seção 3; anonimiza comentários e DMs; checa a lista negra; roda hookscore.py; acrescenta até 5 candidatos | linhas novas em marketing/diretor/BANCO-GANCHOS.md (data, gancho, fonte, sinal, hookscore, pilar). Nada novo → silêncio |
| R8 | Pauta da semana | domingo 17h | `0 20 * * 0` | coord-marketing pontua candidatos (seção 4), escolhe 3 com rodízio de pilar e monta o pacote de distribuição; R6 de domingo julga | marketing/diretor/PAUTA-AAAA-Sww.md + veredito em DECISOES.md |
| R9 | Aprendizado | sábado 9h | `0 12 * * 6` | mede os posts com 48 h ou mais contra DIAGNOSTICO-2026-12-11.md; liga cada resultado ao gancho e à fonte de origem; mede quais fontes rendem; recalibra o limiar do hookscore | resultado no BANCO-GANCHOS.md + 3 linhas em "Aprendizados" do BASE.md |

Ajustes nas rotinas atuais (texto, sem custo):
- R2: deixa de inventar o roteiro. Pega o próximo item da PAUTA vigente. Sem PAUTA aprovada, a R2 fica em silêncio.
- R1: junta perguntas e objeções repetidas (sem nome) numa seção "SINAIS", que a R7 lê.
- R5 segunda: os 2 ganchos com DOI vão direto ao BANCO-GANCHOS.md.
- R6: julga a PAUTA no domingo e, todo dia, confere se cada peça pronta tem fonte no banco.
Quem escreve em cada arquivo (nunca dois): BANCO-GANCHOS.md → R7 escreve linhas novas, R9 só preenche a coluna de resultado e roda no sábado, quando a R7 já terminou (6h30 contra 9h). PAUTA → R8. DECISOES e TAREFAS → R6.

## 7. Precisa do Davi

1. Ok para trocar a regra de origem das ideias (seção 5).
2. Ok para ativar R7, R8 e R9 e os ajustes em R1, R2, R5 e R6.
3. Lista inicial de 5 a 10 contas de referência do nicho para o business_discovery (a equipe propõe, ele corta).
4. Continuam com ele: publicar, enviar ao grupo de donos, collab, responder cliente, bio, qualquer gasto.

## 8. Custo

R$ 0. Graph API oficial (grátis), business_discovery (grátis), agent-reach (grátis), OpenAlex e PubMed (grátis), Google Trends público (grátis), faster-whisper local (grátis), Remotion e ffmpeg locais (grátis), FreeLLMAPI só no limite grátis. Sem plano pago, sem anúncio, sem voz paga.
Custo real: tokens. Mitigação: R7 em silêncio sem sinal novo; R8 e R9 semanais; tarefa simples com model: haiku.
