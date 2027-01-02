# Reel A: painel da MeuZapi (29,0 s, 1080x1920, 30 fps)

Pedido do Davi (02/01): Reels parecido com a referência, mostrando as funcionalidades do painel oficial, sem mostrar como a operação funciona por dentro.
Referências (só estilo, nenhum asset copiado): .mov do Davi (promo de SaaS) + Reel DhqSbJputvS.
Telas: painel real rodando local, banco local, "Academia Demo" e alunos "Nome Demo" fictícios. Selo "dados de demonstração" em toda tela.
Proibido na tela (conferido): Evolution, QR, prompt, modelo, n8n, VPS, código, integração, URL interna, chave.

## Estilo herdado
- Texto cinético palavra a palavra com 1 palavra em lima (ref .mov "passa o dia sendo atendente").
- Troca de palavra gigante no gancho (ATENDE, AGENDA, CHAMA A EQUIPE).
- Cartão com tela real, câmera com zoom e pan contínuos, cursor com etiqueta "você" e clique (ref .mov).
- Marcação lima no ponto que importa; cortina de cor cheia na troca de bloco (ref DhqSbJputvS).
- Fim com notebook + celular e logo (ref .mov). Voz do começo ao fim + trilha original (ref .mov).
- Sem brilho difuso e sem celular inclinado (lista negra); a glow da ref .mov ficou de fora.

## Gancho (3 s)
Voz: "Atende, agenda e chama a equipe. Sem você no celular." hookscore 81,4 STRONG.
Quadro 0: "ATENDE," 170 px + tarja lima "sem você no celular" (C15). Tela 1: hookscore do texto na tela = mesma frase.

## Batidas (início da voz, s)
| s | voz | texto na tela | tela real |
|---|---|---|---|
| 0,05 | Atende, agenda e chama a equipe. Sem você no celular. | ATENDE, / AGENDA / CHAMA A EQUIPE + tarja | nenhuma |
| 4,34 | Esse é o painel da MeuZapi. | Esse é o painel + logo | notebook com Visão geral |
| 6,65 | A conversa já chega respondida pelo assistente. | Já chega respondida | conversa da Carla Demo, balões entram um a um |
| 9,54 | A aula experimental cai direto na agenda. | Cai direto na agenda | Agenda, cursor no "Confirmado" |
| 12,13 | Desconto ou cancelamento? Vai pra equipe, com o motivo. | Vai pra sua equipe | fila "precisa de humano" → "Chamou atendente · cancelamento" |
| 16,19 | E o aviso chega no seu WhatsApp. | Aviso no WhatsApp | mensagem de aviso (texto do src/controle.js textoAviso), selo "exemplo" |
| 18,09 | Liga e desliga o assistente num botão. | Liga e desliga | bloco Assistente: clique desliga, clique liga |
| 20,45 | A equipe responde com atalhos prontos. | Atalhos prontos | "/" abre respostas rápidas |
| 22,92 | E o relatório mostra os seus números. | Seus números | Relatório: 18 conversas, 6 agendamentos, 15 s de resposta (zoom, rótulo legível) |
| 25,48 | Comenta atendimento e recebe o link na DM. | Comenta ATENDIMENTO / e recebe o link na DM | notebook + celular + logo |

## Palavra-chave
ATENDIMENTO (DM já roda em scripts/ig-gymates-dm.js: cartão com link do /solicitar).

## Por que deve bater a meta
- Skip < 40%: quadro 0 é texto grande com verbo e tarja (único padrão que segurou, SUMIU), troca de palavra a cada 0,6 s nos 2 primeiros segundos.
- Assistido >= 40%: 10 batidas de 2 a 4 s, nada parado > 1,7 s (freezedetect 0), pergunta implícita "o que mais faz?" a cada corte.
- Envios >= 1 por 100: é o "mostra pro sócio" do dono; tela real, nada de promessa.

## Voz
Provisória: Google Tradutor pt-BR (mesma voz gTTS do Reel de 29/12), 1,42x, sem pagar. Celina (ElevenLabs) = crédito pago → PRECISA DO DAVI.
Trilha: src/trilha.py (síntese própria). Mix -14 LUFS.

## Como regravar
`cd src && node render.js reel-a.html <pasta> && bash montar.sh A <pasta>`
