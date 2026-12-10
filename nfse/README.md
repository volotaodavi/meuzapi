# Nota fiscal (NFS-e) da MeuZapi

O painel já tem o cartão **Nota fiscal** (aba WhatsApp da academia, só admin) e a API `GET/POST /api/academias/:id/notas`.
Falta só ligar o emissor, que roda na Cloudflare:
[gabrielbuzziv/emissor-nfse-nacional](https://github.com/gabrielbuzziv/emissor-nfse-nacional) (licença MIT).
Enquanto ele não está ligado, o botão só salva os dados de cobrança da academia.

## O que falta (o "fio")

| Item | Situação |
|---|---|
| Prestador: MEI, CNPJ 54.623.584/0001-80 | ok |
| Código IBGE do município do CNPJ (7 dígitos) | falta |
| Código de tributação nacional do serviço (6 dígitos), confirmado com o contador | falta |
| Confirmar com o contador se a atividade (assinatura de software) cabe no MEI | falta |
| Certificado A1 (e-CNPJ) do MEI: arquivo .pfx e senha | falta |
| Cloudflare no plano Workers Paid (US$ 5/mês) | falta |

## Ligar (quando tiver tudo)

1. Clonar o emissor e preencher os `vars` do `wrangler.jsonc`:

   ```jsonc
   "NFSE_ENVIRONMENT": "restricted",          // depois "production"
   "ISSUER_CNPJ": "54623584000180",
   "ISSUER_CITY_CODE": "<IBGE, 7 dígitos>",
   "ISSUER_MUNICIPAL_SUBSCRIPTION": "",
   "ISSUER_SIMPLES_OPTION": "2",              // 2 = MEI
   "ISSUER_SIMPLES_APURATION": "",            // vazio para MEI
   "ISSUER_SIMPLES_TOTAL_TAX_PERCENT": "",    // vazio para MEI
   "DPS_SERIES": "1"
   ```

2. `pnpm install`, `pnpm run deploy`, `pnpm run migrate` (o deploy monta a imagem com Docker).
3. Certificado: `pnpm run certificate caminho/do/certificado.pfx` na máquina do Davi (o certificado e a senha nunca
   passam pelo chat nem pelo repositório).
4. Token: gerar com `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` e salvar com
   `pnpm wrangler secret put API_TOKEN`.
5. Conferir: `GET /health?deep=1` com `"ok": true`.
6. Na Vercel da MeuZapi, criar as variáveis:
   - `NFSE_URL`: `https://emissor-nfse.<subdominio>.workers.dev`
   - `NFSE_TOKEN`: o mesmo `API_TOKEN`
   - `NFSE_CODIGO_SERVICO`: o código do contador (6 dígitos)
   - `NFSE_CODIGO_NBS`: opcional
7. Emitir uma nota de teste no painel (ambiente `restricted`, sem valor fiscal). Depois apagar as notas de teste no
   emissor (`DELETE FROM notas; DELETE FROM counters;` no D1) e na MeuZapi (`DELETE FROM notas_fiscais;`), mudar para
   `production`, fazer deploy e conferir a primeira nota real na consulta pública.

## Como a MeuZapi usa

- Uma nota por academia por mês: o id é `mz-<academia>-<AAAA-MM>`. Clicar duas vezes devolve a mesma nota.
- Competência: mês passado vai com o último dia do mês; mês atual vai com a data de hoje (Brasília).
- Descrição: "MeuZapi: assistente de atendimento no WhatsApp para academia, mensalidade de MM/AAAA."
- Recusa do governo (422) fica guardada com o erro; corrigir os dados e clicar de novo reaproveita o mesmo id.

## Atenção: reforma tributária

A partir de 1º/1/2027 o Simples também destaca IBS e CBS na nota. O emissor ainda não faz isso; o autor disse que
atualiza até lá. Antes de ir para produção em 2027, atualizar o emissor (`git pull` e `pnpm run deploy`).
