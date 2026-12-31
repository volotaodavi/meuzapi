-- Ponte de sinal para Meta Ads e Google Ads (server-side próprio). Aplicar à mão (Davi/CEO), depois de 2026-12-30-eventos.sql.
-- Fora do schema.sql de propósito: não roda sozinho no deploy. Sem esta migração o site segue funcionando e o painel avisa.
-- Visitante comum continua anônimo: só entra aqui quem ENVIA o formulário com aceite (pedido /solicitar ou cadastro Gymates).
-- Nunca guarda IP nem user agent (vão para a Meta só na hora do envio). Token de API nunca vai para o banco.

-- Lead: e-mail (pedido do Davi) e etapas que viram sinal de qualidade para o anúncio
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS email TEXT CHECK (length(email) <= 200);
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS qualificado_em TIMESTAMPTZ;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS fechou_em TIMESTAMPTZ;

-- Origem de quem virou lead: primeiro e último toque (utm, clique do anúncio, site de origem, página de entrada)
CREATE TABLE IF NOT EXISTS origens (
  id               BIGSERIAL PRIMARY KEY,
  criado_em        TIMESTAMPTZ NOT NULL DEFAULT now(),
  produto          TEXT NOT NULL CHECK (produto IN ('meuzapi', 'gymates')),
  solicitacao_id   INT UNIQUE REFERENCES solicitacoes(id) ON DELETE CASCADE,
  aluno_id         INT UNIQUE REFERENCES xp_alunos(id) ON DELETE CASCADE,
  academia_id      INT REFERENCES academias(id) ON DELETE CASCADE,
  evento_id        TEXT NOT NULL CHECK (length(evento_id) <= 64),   -- mesmo id no pixel/gtag e no servidor (deduplicação)
  visita           TEXT CHECK (length(visita) = 16),                -- id da visita do dia no Rastro (eventos.visitante)
  external_id      TEXT CHECK (length(external_id) = 64),           -- SHA-256 do id primário do navegador (cookie mz_id)
  primeiro         JSONB NOT NULL DEFAULT '{}',                     -- {s,m,c,ct,tm,rf,e,t}
  ultimo           JSONB NOT NULL DEFAULT '{}',
  fbc              TEXT CHECK (length(fbc) <= 300),
  fbp              TEXT CHECK (length(fbp) <= 100),
  gclid            TEXT CHECK (length(gclid) <= 200),
  gbraid           TEXT CHECK (length(gbraid) <= 200),
  wbraid           TEXT CHECK (length(wbraid) <= 200),
  clique_em        TIMESTAMPTZ,                                     -- quando o clique do anúncio chegou (janela de 90 dias)
  consentimento_ads BOOLEAN NOT NULL DEFAULT false,                 -- aceitou "anúncios" no aviso de cookies
  CHECK ((solicitacao_id IS NULL) <> (aluno_id IS NULL))
);
-- Caixa OPCIONAL do /solicitar (jurídico 31/12): sem ela, e-mail, WhatsApp, nome e cidade nunca saem, nem em hash
ALTER TABLE origens ADD COLUMN IF NOT EXISTS consentimento_contato BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE origens ADD COLUMN IF NOT EXISTS consentimento_em TIMESTAMPTZ;           -- quando marcou a caixa
ALTER TABLE origens ADD COLUMN IF NOT EXISTS versao_texto TEXT CHECK (length(versao_texto) <= 40); -- qual texto da caixa foi aceito
ALTER TABLE origens ADD COLUMN IF NOT EXISTS revogado_em TIMESTAMPTZ;                -- retirou o consentimento (rota admin)
-- Prazo da Política: pedido que não virou cliente é apagado 12 meses depois do último contato (com a origem, em cascata)
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS ultimo_contato_em TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS origens_data ON origens (criado_em);
ALTER TABLE origens ENABLE ROW LEVEL SECURITY;

-- Fila de envio para Meta CAPI e Google Ads. Também é o registro do modo simulação.
CREATE TABLE IF NOT EXISTS ponte_fila (
  id          BIGSERIAL PRIMARY KEY,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
  destino     TEXT NOT NULL CHECK (destino IN ('meta', 'google')),
  evento      TEXT NOT NULL CHECK (length(evento) <= 40),
  evento_id   TEXT NOT NULL CHECK (length(evento_id) <= 80),
  origem_id   BIGINT REFERENCES origens(id) ON DELETE CASCADE,
  status      TEXT NOT NULL CHECK (status IN ('simulado', 'sem_consentimento', 'pendente', 'enviado', 'erro', 'descartado')),
  tentativas  SMALLINT NOT NULL DEFAULT 0,
  proxima_em  TIMESTAMPTZ,
  resposta    TEXT CHECK (length(resposta) <= 300),                -- resumo da resposta, nunca o token
  payload     JSONB,                                                -- sem IP e sem user agent; null quando sem_consentimento
  enviado_em  TIMESTAMPTZ,
  UNIQUE (destino, evento, evento_id)                               -- o mesmo evento nunca sai duas vezes
);
CREATE INDEX IF NOT EXISTS ponte_fila_pendente ON ponte_fila (proxima_em) WHERE status = 'pendente';
CREATE INDEX IF NOT EXISTS ponte_fila_data ON ponte_fila (criado_em DESC);
ALTER TABLE ponte_fila ENABLE ROW LEVEL SECURITY;
