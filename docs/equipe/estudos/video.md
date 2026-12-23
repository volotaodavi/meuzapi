# Estudo editor-video: Reels B2B que segura audiência (22/12/2026)

Problema: Reels 40s+ → 7 a 14% assistido. Reels 10s → 43%. Gargalo = retenção, não alcance.

## 1. Assistir até o fim pesa no ranking → corte curto vence
- Fonte: Instagram, "Instagram Ranking Explained" (about.instagram.com/blog/announcements/instagram-ranking-explained). Previsões mais importantes em Reels: compartilhar, assistir até o fim, curtir, ir ao áudio.
- Técnica: versão principal de 8 a 12 s (uma dor, uma prova, um CTA). Filme longo vira série de cortes curtos, cada um fechado.
- Esforço: baixo. Já temos meuzapi-atendimento-curto como molde.

## 2. Duração só ajuda se retenção acompanhar
- Fonte: Buffer, 2,7 mi de Reels (buffer.com/resources/instagram-reels-length, 12/11/2026). Abaixo de 90 s duração quase não muda alcance; 90 a 180 s +4 a 7% alcance, efeito modesto e só correlação. Acima de 3 min não recomenda a não seguidores.
- Técnica: não esticar 40 s "no meio do caminho". Ou 10 s (retenção) ou 90 s+ com roteiro forte (só quando houver história real). Teste A/B nosso decide, não o estudo.
- Esforço: baixo (decisão de roteiro).

## 3. Legenda palavra por palavra sincronizada à fala
- Fonte: @remotion/captions, createTikTokStyleCaptions (MIT, remotion.dev/docs/captions/create-tiktok-style-captions). combineTokensWithinMilliseconds baixo → palavra por palavra; 1200 → página com várias palavras.
- Técnica: componente Legenda único para todos os filmes, palavra ativa destacada na cor da marca, dentro da área segura (y 230 a 1440). Já casa com nossa regra "texto entra palavra por palavra".
- Esforço: médio. Pacote instalado em /home/user/animation-films (4.0.534, versão fixa igual ao Remotion).

## 4. Transcrição grátis local para gerar legendas
- Fonte: remotion-dev/template-tiktok README (Whisper.cpp local; modelo sem ".en" para português). Pacote @remotion/install-whisper-cpp.
- Técnica: narração → whisper.cpp local → JSON de captions → componente do item 3. Zero custo, nada sai da máquina.
- Esforço: médio (download do modelo ~1,5 GB medium; testar "small" primeiro).
- Atenção: Remotion exige licença de empresa acima de 3 pessoas (github.com/remotion-dev/remotion/blob/main/LICENSE.md). Coord-juridico confirmar enquadramento.

## 5. Loop: fim que emenda no começo
- Fonte: mesma página do Instagram (item 1): "assistir até o fim" é sinal principal. Efeito do replay não confirmado em fonte oficial; medir no nosso teste.
- Técnica: último quadro igual ou próximo ao primeiro (mesma cor, mesma frase-gancho), sem tela preta final. CTA entra sobreposto nos últimos 1,5 s, não como cartão separado.
- Esforço: baixo. Ajuste de 1 batida por filme.

Não verificado: GitHub API bloqueada nesta sessão; repos de temas de legenda (ex.: vshukla7/remotion-captions-themes, MIT, 14 estrelas) vistos só na busca, não lidos nem instalados.

# Estudo editor-video: Reels de alcance, rivalidade de parceiro de treino (23/12/2026)
Pedido do Davi: Reels Duelo "solto", fora do esquadro, sem contexto. Objetivo = alcance (gente nova).

## 1. Gancho em 1 a 3 s, entendido sem som
- Fonte: Later, "Instagram Reels in 2026" (later.com/blog/instagram-reels-tips, 21/04/2026): algoritmo prioriza gancho forte nos 3 primeiros segundos; maioria assiste sem som → texto na tela obrigatório.
- Aplicação: quadro 0 já com frase que todo frequentador reconhece ("Seu parceiro de treino: essa semana eu treino mais que você."). Rótulo de contexto + fala, sem depender de áudio.

## 2. Alcance vem de compartilhar
- Fonte: Instagram, "Instagram Ranking Explained" (já citado acima): compartilhar e assistir até o fim estão entre as previsões que mais pesam em Reels.
- Aplicação: tema "parceiro que provoca" é de mandar pro amigo. Legenda faz a ponte ("Ele nunca admite quando perde."). CTA continua um só (Comente DUELO).

## 3. Prova: competir aumenta e sustenta atividade
- Fonte: Patel et al., STEP UP, JAMA Internal Medicine 2019;179(12):1624-1632 (PMID 31498375). 602 adultos, 24 semanas. Grupo competição: +920 passos/dia vs controle (maior efeito entre apoio, colaboração e competição) e único que seguiu acima do controle no acompanhamento.
- Fonte: Feltz, Kerr e Irwin, J Sport Exerc Psychol 2011;33(4):506-26 (PMID 21808077), efeito Köhler: com parceiro melhor, persistência na prancha foi maior que treinando só.
- Aplicação: uma tela de contexto com "602 adultos" e a fonte, ligando a provocação do gancho ao duelo.

## 4. Fio narrativo único (molde do curto ATENDIMENTO)
- Base: meuzapi-atendimento-curto (aprovado). Padrão: uma ideia por cena, número gigante com anéis, cena escura de virada, pílula de CTA; cada cena sai pelo mesmo objeto que a próxima usa.
- Aplicação v4: provocação → estudo (anéis nascem no 602) → os mesmos anéis viram o placar → placar encolhe e vira o cartão real do app → virada escura "ele perdeu" → revanche → CTA. Personagem único (o parceiro) do início ao fim.

## 5. Esquadro
- Eixo único x 540, coluna 230 a 850 (620 px, margens iguais de 230), meio vertical y 835. Escala de texto fixa: 80 / 56 / 36 e números 260. Cartão do app em proporção original (sem achatar).
- Limite: busca web bloqueada para exemplos de Reels específicos (Bing/DDG com captcha); padrões de formato vieram das fontes acima e do curto aprovado, sem métrica de posts de terceiros.
