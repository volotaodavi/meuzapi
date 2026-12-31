-- Qualificação automática do lead pela conversa do WhatsApp de vendas (src/qualificacao.js). Aplicar à mão (Davi/CEO),
-- DEPOIS de 2026-12-31-rastreamento.sql (usa qualificado_em). Fora do schema.sql de propósito: não roda sozinho no deploy.
-- Sem esta migração nada quebra: o assistente não marca e o botão "Desfazer" avisa.
-- Ligar: INSERT INTO ajustes (chave, valor) VALUES ('vendas_academia_id', '<id da academia do WhatsApp de vendas>');
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS qualificado_auto BOOLEAN NOT NULL DEFAULT false;            -- marcado pelo assistente (não pelo admin)
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS qualificado_motivo TEXT CHECK (length(qualificado_motivo) <= 200); -- motivo curto e explicável
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS qualificado_criterios TEXT[];                              -- dono, interesse, porte, cidade
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS qualificado_pontos SMALLINT;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS qualificado_desfeito_em TIMESTAMPTZ;                       -- admin desfez: o assistente não marca de novo
