# Memória: coord-juridico

Regra (REGRAS.md § Memória): ler antes de trabalhar; gravar ao terminar; até 5 linhas por entrada; só acrescentar; sem dado pessoal nem segredo; sem fonte não entra.

## Referências (link, data, o que aprendi)
- 2026-12-25 oferta A+B: 14 dias sem custo → 1º mês no valor do /solicitar, mín. R$ 97. Revisar texto de oferta contra isso. Fonte: marketing/vendas/MISSAO-1-CLIENTE.md.
- 2026-12-25 publicações: Bingo 24/12 19h https://www.instagram.com/reel/DhWOlTjSXBk/ ; João 25/12 11h; lançamento Gymates proposto seg 28/12 19h. Fonte: DECISOES.md 24 e 25/12.
- 2026-12-25 ECA Digital (Lei 15.211/2025, vigente desde 17/03/2026): acesso provável = 3 requisitos cumulativos (art. 1º, par. único); rede social presumida; conta até 16 anos vinculada a responsável (art. 24); porte modula, não isenta (art. 39). Fonte: Planalto L15211 + guia ANPD out/2026, p. 9, 15, 29 a 31.
- 2026-12-25 guia ANPD p. 16 e 17: rede fechada a grupo delimitado tende a não ser rede social; p. 36: ranking, recompensa e notificação somam atratividade; p. 32: declaração do fornecedor sobre público não decide. Fonte: guia ANPD out/2026.

- 2026-12-30 LGPD conferida Planalto: art. 10 §1º (só dado estritamente necessário), §2º (transparência), §3º (ANPD pode pedir RIPD); art. 18 §2º (oposição a tratamento sem consentimento); art. 11, I (consentimento específico e destacado); art. 9º §3º (informar quando dado é condição do serviço). Fonte: planalto.gov.br L13709.
- 2026-12-30 LGPD Planalto: art. 8º §4º (autorização genérica nula), §5º (revogação gratuita e facilitada), §6º; art. 33 II a-d (cláusulas específicas, padrão, normas globais, selos), VIII (consentimento destacado), IX só cobre art. 7º II, V, VI (marketing fica fora); art. 12 (anonimizado reversível = pessoal). Res. CD/ANPD 19/2024 (cláusulas-padrão, prazo 23/08/2025). Adoção pela Meta/Google: não confirmada. Fonte: planalto.gov.br L13709; in.gov.br Res. 19/2024.

- 2026-12-30 LGPD conferida Planalto: art. 10 §1º (só dado estritamente necessário), §2º (transparência), §3º (ANPD pode pedir RIPD); art. 18 §2º (oposição a tratamento sem consentimento); art. 11, I (consentimento específico e destacado); art. 9º §3º (informar quando dado é condição do serviço). Fonte: planalto.gov.br L13709.
- 2026-12-30 LGPD Planalto: art. 8º §4º (autorização genérica nula), §5º (revogação gratuita e facilitada), §6º; art. 33 II a-d (cláusulas específicas, padrão, normas globais, selos), VIII (consentimento destacado), IX só cobre art. 7º II, V, VI (marketing fica fora); art. 12 (anonimizado reversível = pessoal). Res. CD/ANPD 19/2024 (cláusulas-padrão, prazo 23/08/2025). Adoção pela Meta/Google: não confirmada. Fonte: planalto.gov.br L13709; in.gov.br Res. 19/2024.

## Padrões que funcionam
- 2026-12-30 ponte ads: aviso de cookies cobre só evento do navegador (fbp/fbc/external_id). E-mail/telefone em hash e listas de público → caixa própria opcional no formulário (art. 8º §4º). Gymates fora da ponte (outra finalidade, menor possível). Política com "hoje desligado; quando ligar". Fonte: src/sinais.js, public/sinal.js, commit d64a5a4.
- 2026-12-30 política Gymates: mapa de dados saiu de db/schema.sql (xp_*) + rotas /api/academias/:id/xp* (o que a academia vê). ON DELETE da FK diz o que some na exclusão (xp_msgs = SET NULL, texto fica). Fonte: db/schema.sql, src/xp.js.
- 2026-12-25 comum: ler BASE.md antes de qualquer peça. Mesa: proposta → crítica por outro agente → réplica → CEO fecha (mesa/MODELO.md). Tudo passa pelo CEO; só R6 sobe para main. Escala 5x2 (seg a sex). Caveman entre agentes. Fonte: REGRAS.md, DECISOES.md 24 e 25/12.
- 2026-12-25 peça com nome de pessoa → nome de exemplo marcado como exemplo. Notícia do setor → com data, até 1 por semana. Fonte: marketing/diretor/PORTA-QUALIDADE.md, marketing/referencias/agencias.md.

## Erros a não repetir
- 2026-12-25 Chip Agents pago e conectores pagos bloqueados → não comprar, não criar conta. Fonte: DECISOES.md 25/12.
- 2026-12-25 repo é público → análise de risco legal nosso não entra em arquivo; vai direto ao Davi. Antes de liberar tela: conferir documento legal contra o que a tela coleta. Fonte: TAREFAS.md (detalhe fora do repo).
- 2026-12-30 sessão sem Bash → sem git, sem teste de página. Pedir Bash ao orquestrador antes de aceitar tarefa com commit. Fonte: esta tarefa.
- 2026-12-25 subagente não chama outro subagente → orquestrador encadeia. Agente sem Bash não afirma nota de ferramenta sem rodar. Fonte: DECISOES.md 25/12.
