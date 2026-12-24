# Agências e players B2B de marketing e vendas: estudo de formato (Radar R7)

Data: 24/12/2026. Fonte: Graph API v23.0, business_discovery (conta 17841472666653774), últimos 30 posts por conta. JSON bruto: /tmp/claude-0/-home-user/2b19bfec-b104-5867-af65-6ca90f9e94b2/scratchpad/ref-agencias/ (rdstation.json, hotmart.json, pipedrive.json, contaazul.json, blingerp.json, wellhub.json).

## Limites do dado (ler antes de usar)
- Views não vêm no business_discovery de conta alheia. Engajamento = curtidas + comentários. O múltiplo é sobre a mediana dessa soma na própria conta. Não é o múltiplo de views do ig-viral.
- 30 posts por conta, em janelas de 12 a 204 dias. Mediana por formato com n menor que 10 é fraca.
- CTA classificado por palavra-chave na legenda. Conferido na amostra, não manualmente em tudo.
- Confirmado business_discovery nas 6 contas. Não foi possível confirmar g4educacao e resultadosdigitais (handle retornou "Invalid user id"). Não chutei handle; troquei.
- Não é prova de causa. É padrão de 6 contas, 180 posts.

## Tabela comparativa

| conta | nicho | seguidores | posts/sem | mediana eng | eng/seguidores | Reels x Feed (mediana) | outliers 3x+ | CTA dominante | padrão de bio |
|---|---|---|---|---|---|---|---|---|---|
| @rdstation | SaaS marketing B2B | 455.550 | 3,0 | 65 | 0,01% | 89,5 x 63 | 3 | link na bio (13 de 30) | o que é: "Plataforma brasileira que conecta marketing, vendas e atendimento" |
| @hotmart | plataforma de vendas digitais | 1.490.337 | 16,4 | 96 | 0,01% | 97 x 50 | 4 | comentar e pergunta (13) | chamada direta: "Venha para a Hotmart" |
| @pipedrive | CRM de vendas B2B (SaaS pequeno) | 33.648 | 1,0 | 31,5 | 0,09% | 24 x 32 | 3 | nenhum (21 de 30) | slogan: "The one platform to grow your business" |
| @contaazul | gestão financeira para PME (SaaS) | 377.037 | 17,6 | 24,5 | 0,01% | 21,5 x 29 | 4 | pergunta (14) e link na bio (12) | o que é + prova: "usado por +100 mil empresas" |
| @blingerp | ERP para PME (SaaS) | 141.892 | 7,6 | 32,5 | 0,02% | 30 x 41 | 2 | varia (nenhum 8, link 4, salvar 4) | slogan com marca |
| @wellhub | bem-estar corporativo (fitness B2B, global) | 131.655 | 2,8 | 19,5 | 0,01% | 39,5 x 18 | 5 | pergunta (16) | o que é, em inglês: "Fitness, Mindfulness, Nutrition & Sleep" |

Notas: @wellhub é global, legendas em inglês. @pipedrive é o único SaaS pequeno da lista (33 mil seguidores). "Cresceram no orgânico" não dá para confirmar pela API. Só o histórico de seguidores mostraria isso.

## Outliers 3x ou mais (1ª linha do gancho, verbatim)

- @contaazul 38,7x REELS: "A partir de 2 de fevereiro, cerveja, cachaça, cigarro e refrigerante passam a pagar o Imposto Seletivo..." (CTA: pergunta)
- @contaazul 22,2x REELS: "Em 2025, a Marvel não emplacou nenhum filme entre as dez maiores bilheterias do mundo..." (CTA: pergunta)
- @contaazul 9,0x REELS: "O Inpe dá 95% de chance de o El Niño chegar a muito forte neste fim de ano..." (CTA: pergunta)
- @contaazul 6,3x FEED: "Será que eu dou conta?"
- @hotmart 9,4x REELS: "Três mudanças no Instagram pra você crescer e vender em 2027"
- @hotmart 7,4x REELS: "Quando eu digo que o trabalho tá me matando, mas na verdade a gente tava era criando um game novo..."
- @hotmart 4,6x REELS e 3,8x REELS: "Enquanto uns montam a árvore, a gente monta..." e "A gente guardou esse segredo por tempo demais."
- @rdstation 9,0x FEED: "Nome novo, identidade renovada!" (CTA: salvar). 5,6x: "Pode deixar que agente faz." 4,6x: "Todo dezembro, o Wrapped toma conta do feed..."
- @wellhub 19,4x FEED: "We're so proud to celebrate becoming the newest sponsor of Miami Open..." (patrocínio). 8,7x REELS: "A scary-good stretch, cardio at zombie pace..." 7,7x REELS: "It's World Mental Health Day..." 4,7x e 3,2x (trocadilho): "There's an athlete in everyone..." e "No jump scares. Just jump stats."
- @pipedrive 4,0x FEED: "Stop breaking [nome] heart with broken automations." 3,6x: "These two weirdos are..." 3,2x: "Nova is live for everybody!!!"
- @blingerp 4,6x FEED: "Vencemos o Prêmio Reclame AQUI 2026 na categoria Software..." 4,2x FEED: "Reforma tributária no Simples Nacional: o que muda para o seu negócio em 2027?"

## Táticas que se repetem em 2 ou mais contas (padrão, não acaso)

Cada uma: padrão observado, como aplicar na MeuZapi, custo, agente dono.

1. CTA de pergunta de sim ou não no fim da legenda. Padrão em 5 de 6 contas (rdstation, hotmart, contaazul, wellhub, pipedrive). Aplicar: fechar Reel ou legenda com pergunta sobre a rotina do dono, nunca de aluno no WhatsApp (lista negra). Ex.: "Quem atende o WhatsApp da sua academia hoje?". Custo R$ 0. Dono: marketing-copy.
2. Gancho de notícia do setor com data e fonte. Padrão em contaazul (2 outliers), hotmart (mudanças da plataforma) e blingerp (reforma tributária). Aplicar: P6 (opinião do setor), só com notícia verificada e link oficial. Ex.: "A partir de [data real], [regra que afeta academia] passa a valer. Sua academia já se preparou?". Custo R$ 0. Dono: marketing-radar acha a fonte, marketing-copy escreve.
3. Número ou data na 1ª linha. Padrão em contaazul (2 outliers com data ou ano), hotmart ("Três mudanças") e blingerp ("2027"). Aplicar: "Três coisas que travam a matrícula em janeiro. Qual você já viu acontecer?" (P1, tema JANEIRO). Número só se for real ou forma sem dado. Custo R$ 0. Dono: marketing-copy.
4. Primeira pessoa do dono com dúvida ou cansaço. Padrão em contaazul ("Será que eu dou conta?", 6,3x) e hotmart ("Quando eu digo que o trabalho tá me matando", 7,4x). Aplicar: "Será que eu dou conta de atender todo mundo sozinho?" (P1, dono sem recepção dedicada). Custo R$ 0. Dono: marketing-copy e editor-video.
5. Humor de cena ou trocadilho no 1º segundo. Padrão em pipedrive ("Stop breaking...", 4,0x), wellhub ("No jump scares. Just jump stats.", 3,2x) e hotmart (cena do launch, 7,4x). Aplicar: cena de recepção ou de dono de academia, sem personagem real nem celebridade (P5, animação TELA). Custo R$ 0 com html-motion já instalado. Dono: editor-video, texto de marketing-copy.
6. Link na bio como CTA final. Padrão em rdstation (13 de 30 legendas), contaazul (12) e blingerp (4). Aplicar: legenda termina em "link na bio" só quando o link leva a algo real (piloto de 14 dias). O link da bio é do Davi: PRECISA DO DAVI para trocar. Custo R$ 0. Dono: marketing-copy (texto); PRECISA DO DAVI (bio).
7. Bio com "o que é" em uma frase. Padrão em rdstation e contaazul (sem slogan vazio). Aplicar: "Assistente que responde o WhatsApp da academia 24h." (função real, BASE.md). Sem prova numérica até existir dado nosso. Custo R$ 0. Dono: PRECISA DO DAVI (bio é do Davi).
8. Celebrar fato próprio com prova. Padrão em blingerp (prêmio, 4,6x) e wellhub (patrocínio, 19,4x). Aplicar: só quando existir fato real, como primeiro piloto com academia, primeiro pagamento ou print de aluno com autorização. Hoje: 0 clientes, então não usar. Custo R$ 0. Dono: marketing-copy quando houver fato; PRECISA DO DAVI (autorização e publicação).

## O que não copiar
- Volume: hotmart (16,4 por semana) e contaazul (17,6) têm mediana igual ou menor que rdstation (3,0 por semana). Não há ligação. Nossa cadência segue REPERTORIO.md.
- Formato fixo: Reels acima de Feed em 3 contas (rdstation, hotmart, wellhub), Feed acima de Reels em 3 (pipedrive, contaazul, blingerp). Sem regra. Escolhe-se pelo rodízio de pilar, não por formato de conta grande.
- Prêmio, patrocínio, celebridade e lançamento ("newest sponsor", "Nova is live", Prêmio Reclame AQUI). Não temos.
- Prova social de outra empresa ("+100 mil empresas"). Não é nosso dado.
- Emoji no gancho (rdstation, hotmart, pipedrive). Lista negra e regra da marca.
- Citar IA (rdstation: "como o seu time deveria usar IA"). Proibido em público: dizer "assistente".
- Tema de entretenimento ou geopolítica (contaazul: Marvel, El Niño). Fora do ICP de academia.
- Travessão e aspas de efeito em série. Regra da marca.

## Contas cortadas nesta leitura
- Handle g4educacao e resultadosdigitais: não resolvem na Graph API. Não entram.
- @tecnofit: conta em espanhol, já cortada em CONTAS.md (não é a Tecnofit BR). Não entrou.
- @rdstation já estava cortado em CONTAS.md ("grandes demais"). Entrou aqui por pedido do coord-marketing, para formato, não para referência de cadência.
