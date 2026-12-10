# Nota fiscal (NFS-e) da MeuZapi

O painel já tem o cartão **Nota fiscal** (aba WhatsApp da academia, só admin) e a API `GET/POST /api/academias/:id/notas`.
Falta só ligar o emissor, que roda na Cloudflare:
[gabrielbuzziv/emissor-nfse-nacional](https://github.com/gabrielbuzziv/emissor-nfse-nacional) (licença MIT).
Enquanto ele não está ligado, o botão só salva os dados de cobrança da academia.

## Situação

Tudo pronto, testado e configurado. Falta só o "fio": rodar `nfse/ligar.sh`.

| Item | Situação |
|---|---|
| Prestador: MEI, CNPJ 54.623.584/0001-80 | ok, em `emissor/wrangler.jsonc` |
| Município: Maricá/RJ, IBGE 3302700 | ok, em `emissor/wrangler.jsonc` |
| Código do serviço: 01.03.01 (processamento de dados, aplicativos e sistemas de informação; SaaS) | ok, padrão em `src/nfse.js` |
| Emissor (cópia de `gabrielbuzziv/emissor-nfse-nacional`, commit c3f54e8, MIT) | ok, em `nfse/emissor/`; 88 testes passam |
| Caminho completo MeuZapi > emissor (local, sem o governo) | ok: DPS montada com Maricá e o CNPJ |
| Confirmar com o contador: código 01.03.01 (alternativa 01.05.01) e se o CNAE do MEI permite | falta |
| Certificado A1 (e-CNPJ) do MEI | falta |
| Cloudflare Workers Paid (US$ 5/mês) | falta |

## Ligar (o fio)

Na máquina do Davi, com Docker aberto e Node 22.12+:

```sh
bash nfse/ligar.sh caminho/do/certificado.pfx
```

O script instala, faz login na Cloudflare, publica o emissor no ambiente de testes, cria o banco, envia o
certificado (pede a senha), gera o token e confere no governo. No fim, mostra `NFSE_URL` e `NFSE_TOKEN` para colar
na Vercel da MeuZapi (e fazer redeploy). Opcional: `NFSE_CODIGO_SERVICO` (outro código) e `NFSE_CODIGO_NBS`.

## Ir para produção

1. Emitir uma nota de teste no painel (ambiente `restricted`, sem valor fiscal).
2. Apagar as notas de teste no emissor (`pnpm wrangler d1 execute emissor-nfse --remote --command "DELETE FROM notas;
   DELETE FROM counters;"` dentro de `nfse/emissor`) e na MeuZapi (`DELETE FROM notas_fiscais;`).
3. Em `nfse/emissor/wrangler.jsonc`, `NFSE_ENVIRONMENT` para `production`; `pnpm run deploy`.
4. Emitir a primeira nota real e conferir na consulta pública (link da nota).

## Como a MeuZapi usa

- Uma nota por academia por mês: o id é `mz-<academia>-<AAAA-MM>`. Clicar duas vezes devolve a mesma nota.
- Competência: mês passado vai com o último dia do mês; mês atual vai com a data de hoje (Brasília).
- Descrição: "MeuZapi: assistente de atendimento no WhatsApp para academia, mensalidade de MM/AAAA."
- Recusa do governo (422) fica guardada com o erro; corrigir os dados e clicar de novo reaproveita o mesmo id.

## Atenção: reforma tributária

A partir de 1º/1/2027 o Simples também destaca IBS e CBS na nota. O emissor (commit c3f54e8) ainda não faz isso; o
autor disse que atualiza até lá. Para atualizar: copiar a versão nova do repositório original para `nfse/emissor/`
mantendo o `wrangler.jsonc` daqui, rodar `pnpm test` e `pnpm run deploy`.
