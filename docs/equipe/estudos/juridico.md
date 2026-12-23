# Estudo jurídico: riscos LGPD, CDC, Meta (coord-juridico, 22/12/2026)

Não é parecer de advogado. Pontos 1 e 2 pedem advogado antes de escalar.

1. **WhatsApp via ferramenta não oficial (Evolution, src/evolution.js).**
   Regra: Termos do WhatsApp + FAQ "About unofficial WhatsApp apps" → ligar conta a cliente não oficial viola os Termos. Termos nossos já avisam risco (termos.html, seção conexão).
   Risco: ALTO. Ban do número da academia → academia sem canal → reclamação por perda (CC art. 927 / CDC art. 14). Janela 24h + template só valem na API oficial (Cloud API); fora dela, qualquer msg proativa = spam → ban.
   Correção: só responder (nunca iniciar conversa); sem disparo (já em REGRAS). Plano de migração p/ Cloud API oficial. Assistente de academia (escopo específico) é permitida; Business Solution Terms vetam chatbot "uso geral" desde 15/01/2026 → manter escopo fechado.

2. **Dado de saúde e de menor nas conversas (LGPD).**
   Regra: art. 5º II (saúde = sensível); art. 11 I (consentimento específico e destacado); art. 14 §1º (menor: consentimento de pai ou responsável); art. 42 §1º I (operador responde solidário se descumprir lei ou instrução). Conferido no Planalto.
   Risco: MÉDIO. Aluno conta lesão, objetivo, idade → nós operadores, mas solidários se falharmos.
   Correção: assistente não pede saúde (termos.html já proíbe); mascarar/expirar campo "objetivo" com dado de saúde; manter trava de menor (privacidade.html seção 9); contrato operador (DPA) com cada academia.

3. **Transferência internacional (LGPD art. 33 + Resolução CD/ANPD 19/2024).**
   Regra: cláusulas-padrão da ANPD obrigatórias nos contratos desde 23/08/2025. ANPD sinalizou fiscalização.
   Risco: MÉDIO. privacidade.html cita só "garantias contratuais" genéricas (Vercel, Supabase, provedor do assistente fora do Brasil).
   Correção: listar fornecedores estrangeiros e país; conferir se DPA de cada um traz cláusulas ANPD; citar a Resolução 19/2024 na política. Advogado valida.

4. **DM por comentário no Instagram (scripts/ig-gymates-dm.js).**
   Regra: Meta Private Replies → 1 mensagem por comentário, até 7 dias; comentário não abre janela 24h; só segue conversa se usuário responder.
   Risco: MÉDIO. Script manda DM e depois resposta pública; "já atendido" = existe resposta pública. Se DM sai e resposta pública falha → próxima rodada manda 2ª DM → viola "1 mensagem". Fallback `reserva` após erro também pode contar como 2ª.
   Correção: gravar comment_id enviado em tabela antes de seguir; não reenviar nunca. 7 dias já respeitado (JANELA_MS).

5. **Oferta e publicidade (CDC).**
   Regra: art. 30 (oferta precisa vincula); art. 34 (fornecedor responde por preposto); art. 37 §1º (enganosa); art. 49 (7 dias arrependimento, já em termos.html).
   Risco: MÉDIO. Assistente errar preço/promo → academia obrigada a cumprir; nós no regresso. Post nosso com promessa de retenção ou "24h" sem ressalva = enganosa.
   Correção: assistente só cita preço do cadastro, senão chama humano (já em termos.html); posts sem % e sem promessa. Extra: termos.html usa "IA" (linhas 41, 52) → REGRAS manda "assistente".

Fontes: planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm; planalto.gov.br/ccivil_03/leis/l8078compilado.htm; developers.facebook.com/docs/instagram-platform/private-replies; faq.whatsapp.com/1217634902127718; whatsapp.com/legal/business-terms; techcrunch.com/2025/10/18 (veto chatbot geral); mayerbrown.com (fim prazo cláusulas ANPD, 23/08/2025).
