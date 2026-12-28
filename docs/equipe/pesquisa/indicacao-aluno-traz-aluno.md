# Pesquisa: indicação (aluno traz aluno, dono traz dono)

2026-12-28, coord-gatilhos, rotina R5. Tema novo: grep em pesquisa/, estudos/, ESTUDOS.md, DECISOES.md → sem estudo de indicação.
Por que importa: dono quer matrícula sem anúncio → indicação = canal orgânico dele. Também vale para nós → 1º cliente indica outro dono.

## Achados

| # | Achado | Fonte | Força e amostra | O que li |
|---|---|---|---|---|
| 1 | Prêmio por ida à academia só se fosse com amigo → cerca de 35% mais idas que prêmio individual | Gershon R, Cryder CE, Milkman KL (2024). Friends with Health Benefits: A Field Experiment. Management Science 71(1):584-594. https://doi.org/10.1287/mnsc.2022.01401 | Experimento de campo, n = 774, 4 semanas, em academia | Resumo + nota no EurekAlert (vale de US$ 1 por ida; os 2 grupos tinham par inscrito). Artigo completo não aberto |
| 2 | Cliente indicado saiu menos: 82,0% ativos após 33 meses contra 79,2% dos demais; risco de saída cerca de 18% menor; valor cerca de 16% maior | Schmitt P, Skiera B, Van den Bulte C (2011). Referral Programs and Customer Value. Journal of Marketing 75(1):46-59. https://doi.org/10.1509/jm.75.1.46 | Coorte observacional, 1 banco alemão, 5.181 indicados e 4.633 não indicados | Texto completo, trechos de dados e resultados (PDF na página da Wharton) |
| 3 | Indicado só fica mais enquanto quem indicou também fica: risco de saída cerca de 40% menor com indicador ativo, cerca de 280% maior depois que ele sai | Van den Bulte C, Bayer E, Skiera B, Schmitt P (2018). How Customer Referral Programs Turn Social Capital into Economic Capital. Journal of Marketing Research. https://doi.org/10.1509/jmr.14.0653 | Coorte observacional, mesmo banco do achado 2 (não é réplica independente), 1.800 indicados e 3.663 não indicados | Texto completo, trechos de dados e resultados |
| 4 | Quem indica também sai menos: saída de 19% para 7% em 1 ano; efeito maior em cliente novo | Garnefeld I, Eggert A, Helm SV, Tax SS (2013). Growing Existing Customers' Revenue Streams through Customer Referral Programs. Journal of Marketing. https://doi.org/10.1509/jm.11.0423 | Autores chamam de experimento de campo, com grupo de controle pareado; telefonia celular; n não informado no resumo | Só resumo |
| 5 | Prêmio para o amigo que chega traz mais cliente novo que prêmio para quem indica | Gershon R, Cryder CE, John LK (2019, online). Why Prosocial Referral Incentives Work. Journal of Marketing Research. https://doi.org/10.1177/0022243719888440 | 2 experimentos de campo + 6 experimentos; n não informado no resumo | Só resumo |
| 6 | Brasil: aluno de musculação e o que faz recomendar; autora propõe CRM, eventos e desafios entre alunos | Garcia SMD (2013). Indutores de recomendação e marketing boca a boca: caso Confraria do Corpo. UFRGS. http://hdl.handle.net/10183/87774 | Qualitativo, 15 alunos, 1 academia de Porto Alegre; proposta da autora, efeito não medido | Só resumo (OpenAlex); repositório fora do ar para nós |

## Contra-evidência e limites
- Prêmio público pode reduzir indicação de produto inovador: Dose DB, Walsh G, Beatty SE, Elsner R (2019), J. Acad. Marketing Science, https://doi.org/10.1007/s11747-019-00635-z. 1 experimento de campo + 4 online, n não informado no resumo, só resumo lido. Premiar os dois lados atenua.
- Academia, Portugal, 5.209 sócios: número de indicações entrou no modelo de desistência, mas resumo não o cita entre as variáveis mais relevantes (dias sem ir, tempo de casa, valor pago). Sobreiro P et al. (2021), Predicting Fitness Centre Dropout, https://doi.org/10.3390/ijerph181910465. Só resumo.
- Achados 2 a 4 = banco e telefonia, não academia. 2 e 3 são correlação: indicação não provada como causa.
- Achado 1 não testou indicação nem matrícula nova: testou treino com amigo, com prêmio em dinheiro, 4 semanas. XP do Gymates não vale dinheiro → efeito não transfere direto.
- Nenhum estudo achado mede indicação entre donos de academia.

## Como aplicar
- Post P4 (achado 1): cena de 2 amigos, prêmio só vale se os dois forem. Texto na tela: "experimento, 774 pessoas, 4 semanas".
- Post P2 (achado 2): dono pergunta "quem te indicou?" na matrícula. Texto na tela: "estudo com clientes de um banco alemão, não de academia". Obrigatório.
- Gymates: "Eu vou" já existe (public/xp/social.js) → mostrar treino marcado junto. Não prometer frequência maior.
- MeuZapi, nosso canal: 1º cliente satisfeito → Davi pede, em conversa, 1 dono conhecido. Hoje 0 clientes → só depois do piloto.

## Risco ético: baixo a médio
- Indicação paga sem avisar amigo = engano → prêmio sempre dito aos dois lados.
- Vetado: cobrar quem não indicou, culpar quem treina só, ranking de indicação, prazo falso, disparo para contatos do aluno.
- LGPD: não pedir telefone do amigo → aluno repassa link, amigo escreve se quiser. Menor de idade fora de campanha de indicação.

## 2 ganchos (até 8 palavras)
1. "Prêmio só valia com amigo. Treinaram mais." (P4, hookscore 59,6). Fonte: achado 1, https://doi.org/10.1287/mnsc.2022.01401
2. "5181 clientes indicados. No banco, saíram menos." (P2, hookscore 59,6). Fonte: achado 2, https://doi.org/10.1509/jm.75.1.46

## Proposta: etiqueta "indicado" no CRM do piloto
- O quê: equipe da academia pergunta "alguém te indicou?" e marca etiqueta "indicado" no contato. Etiqueta já existe (src/app.js l.598) → sem código novo. No fim dos 14 dias, comparar matrículas de indicados e demais.
- Prós: dado real de academia (falta na literatura achada); dono vê de onde vem matrícula; serve de prova própria.
- Contras: depende de equipe lembrar; 14 dias = amostra pequena; não prova causa; exige 1º cliente.
- Custo: R$ 0.
