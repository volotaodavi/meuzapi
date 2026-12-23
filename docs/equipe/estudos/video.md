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
