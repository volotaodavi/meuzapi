---
name: calendario-reels
description: Monta o calendário semanal de Reels do @meuzapi (seg a sex, 1 vídeo/dia) com gancho, roteiro de 40s, legenda e palavra-chave, e gera a lista pronta para colar no Muse (agenda + lembretes). Use quando o Davi pedir "calendário de conteúdo", "vídeos da semana", "Hack Muse" ou "Passo 1".
---

# Calendário de Reels + Muse

Fluxo: o Claude cria, o Muse (Meta AI, app ou WhatsApp) agenda e cobra. Não há integração oficial: a ponte é copiar e colar.

## Passo 1 · Gerar (Claude)
Nicho padrão: donos e gestores de academia (atendimento no WhatsApp, leads, aula experimental, retenção). Se o Davi citar outro nicho, use o dele.
Regras de voz: português direto, sem travessão, sem "IA"/"Gemini" no texto (diga "assistente"), tom de bastidor/post comum, não de vendedor.

Para cada dia (segunda a sexta), entregue:
- **Tema** e **gancho dos 3 primeiros segundos** (frase falada + texto na tela)
- **Roteiro** de até 40s (fala em blocos curtos, com indicação de corte)
- **Legenda** (até 5 linhas, 3 a 5 hashtags) e **palavra-chave para comentar**

Feche com a lista simples, exatamente neste formato (é o que vai para o Muse):
```
Seg DD/MM · HH:MM · Título
Ter DD/MM · HH:MM · Título
...
```
Datas: a próxima semana a partir de hoje. Horário padrão de gravação: 10:00, se o Davi não disser outro.

## Passo 2 · Agenda (colar no Muse)
```
Coloca na minha agenda cada gravação dessa lista, no dia e horário indicados, com o título do vídeo. Me lembra 30 minutos antes de cada uma.
[cole aqui a lista]
```

## Passo 3 · Cobrança (colar no Muse, uma vez)
```
Toda noite às 21h me pergunta se eu postei o vídeo do dia e anota o que já foi postado. Na sexta, me manda um resumo da semana.
```

## Passo 4 · Edição (Claude)
Com o vídeo bruto enviado: usar a skill `ecc:video-editing` (ffmpeg) para cortar pausas e silêncios, gerar legenda queimada (transcrição) e sugerir 3 opções de capa (frame + texto curto). Formato 1080x1920.
