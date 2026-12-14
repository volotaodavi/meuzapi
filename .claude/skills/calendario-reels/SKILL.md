---
name: calendario-reels
description: Monta, produz e publica os Reels da semana do @meuzapi (seg a sex, 1 vídeo/dia) 100% pelo Claude: gancho, roteiro, vídeo pronto sem o Davi aparecer, legenda, publicação agendada pela API oficial depois do ok e conferência pelas métricas. Use quando o Davi pedir "calendário de conteúdo", "vídeos da semana", "Hack Muse" ou "Passo 1".
---

# Calendário de Reels (100% Claude)

Fluxo: o Claude planeja, produz, publica no horário e confere. O Davi só aprova. Nada de Muse nem copiar e colar.

## Passo 1 · Planejar
Nicho padrão: donos e gestores de academia (atendimento no WhatsApp, leads, aula experimental, retenção). Se o Davi citar outro nicho, use o dele.
Regras de voz: português direto, sem travessão, sem "IA"/"Gemini" no texto (diga "assistente"), tom de bastidor, não de vendedor. Dados reais com fonte, nada inventado.

Para cada dia (segunda a sexta): tema, gancho dos 3 primeiros segundos (narração + texto na tela), roteiro de até 40s em blocos curtos com indicação de cena, palavra-chave para comentar (só as pré-aprovadas: QUERO, RESPOSTAS, ESCALA, JANEIRO, TESTE, SUMIU; outra exige ok do Davi e texto da resposta aprovado).
Feche com a grade:
```
Seg DD/MM · 20:00 · Título
...
```
Horário padrão de publicação: 20:00 (Brasília), se o Davi não disser outro.

## Passo 2 · Produzir (o Davi não aparece)
- Visual, só ferramentas grátis: cenas geradas localmente (sd.cpp + Z-Image Turbo, pessoas fictícias), animação em código (skill `animation-styles`, entrada `src/films-only.tsx`) ou telas do produto.
- Voz: ElevenLabs (voz pt-BR) ou só texto na tela. Legenda queimada (ASS), música com ducking, -14 LUFS. Modelo de montagem: `scratchpad/reel6/build.py` (ffmpeg). 1080x1920, sem "Feito com IA" no vídeo.
- Legenda do post: skill `ig-caption` (linha 1 = o pedido, até 5 hashtags) e lint.
- Conferir quadros e loudness antes de mostrar.

## Passo 3 · Aprovar
Mandar ao Davi cada vídeo (SendUserFile) com a legenda e o horário. Nada é publicado sem o "ok" dele nesta conversa.

## Passo 4 · Publicar no horário
Com o ok, agendar com `send_later` (nesta sessão) no dia e hora da grade. Ao disparar: subir o vídeo por URL pública, criar o container REELS (share_to_feed=true) via Graph API v23.0 (usuário 17841472666653774, token injetado pelo proxy, nunca imprimir), esperar FINISHED, publicar, comentar a palavra-chave e registrar em `marketing/diretor/BASE.md` (commit e push no main). Avisar o Davi com o link.

## Passo 5 · Conferir
As tarefas agendadas já cobrem: "Métricas diárias @meuzapi" (9h43, confere o que saiu e compara com as metas), "MeuZapi · comentários" (de hora em hora, responde as palavras-chave) e "MeuZapi · marketing semanal" (domingo, mede a semana e planeja a próxima). Se um post da grade não saiu, avisar o Davi no resumo diário.
