-- Painel espelho dos Gerenciadores (docs/equipe/estudos/painel-espelho.md). Aplicar à mão (Davi/CEO), DEPOIS de 2026-12-30-eventos.sql
-- e 2026-12-31-rastreamento.sql. Fora do schema.sql de propósito: não roda sozinho no deploy.
-- Sem esta migração nada quebra: visitas por conjunto e por anúncio ficam em traço e o histórico do Diagnóstico não é gravado.
-- Nada pessoal: só nome e ID de campanha, conjunto e anúncio que vêm no link do anúncio.

-- Visitas por conjunto e por anúncio (utm_term, utm_content) e IDs da Meta/Google (utm_id, mz_cj, mz_an: só dígitos)
ALTER TABLE eventos ADD COLUMN IF NOT EXISTS utm_term TEXT CHECK (length(utm_term) <= 100);
ALTER TABLE eventos ADD COLUMN IF NOT EXISTS utm_content TEXT CHECK (length(utm_content) <= 100);
ALTER TABLE eventos ADD COLUMN IF NOT EXISTS utm_id TEXT CHECK (utm_id ~ '^[0-9]{1,40}$');
ALTER TABLE eventos ADD COLUMN IF NOT EXISTS mz_cj TEXT CHECK (mz_cj ~ '^[0-9]{1,40}$');
ALTER TABLE eventos ADD COLUMN IF NOT EXISTS mz_an TEXT CHECK (mz_an ~ '^[0-9]{1,40}$');

-- Histórico do Diagnóstico ("O que fazer"): uma linha por regra disparada por dia, para o relatório diário do gestor-trafego.
-- Nenhuma escrita na Meta nem no Google nesta fase.
CREATE TABLE IF NOT EXISTS espelho_diagnostico (
  id         BIGSERIAL PRIMARY KEY,
  criado_em  TIMESTAMPTZ NOT NULL DEFAULT now(),
  dia        DATE NOT NULL DEFAULT (now() AT TIME ZONE 'America/Sao_Paulo')::date,
  regra      TEXT NOT NULL CHECK (length(regra) <= 40),
  nivel      TEXT NOT NULL CHECK (nivel IN ('conta', 'campanha', 'conjunto', 'anuncio')),
  nome       TEXT NOT NULL CHECK (length(nome) <= 120),
  numero     TEXT NOT NULL CHECK (length(numero) <= 200),
  fonte      TEXT NOT NULL CHECK (length(fonte) <= 80),
  acao       TEXT NOT NULL CHECK (length(acao) <= 200),
  faixa      TEXT NOT NULL CHECK (length(faixa) <= 30),
  simulado   BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (dia, regra, nivel, nome)
);
ALTER TABLE espelho_diagnostico ENABLE ROW LEVEL SECURITY;
