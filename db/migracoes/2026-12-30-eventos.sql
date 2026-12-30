-- Rastro (analytics próprio, sem cookie): visitas, cliques, rolagem e tempo por página.
-- Aplicar à mão no banco (Davi/CEO). Fora do schema.sql de propósito: não roda sozinho no deploy.
-- Sem IP, sem nome, sem e-mail, sem telefone, sem texto digitado. visitante = hash com sal que troca todo dia.
-- Limpeza: o servidor apaga eventos com mais de 13 meses uma vez por dia (troca do sal).
CREATE TABLE IF NOT EXISTS eventos (
  id           BIGSERIAL PRIMARY KEY,
  criado_em    TIMESTAMPTZ NOT NULL DEFAULT now(),
  area         TEXT NOT NULL CHECK (area IN ('site', 'painel', 'xp')),
  tipo         TEXT NOT NULL CHECK (tipo IN ('visita', 'clique', 'saida', 'envio')),
  caminho      TEXT NOT NULL CHECK (length(caminho) <= 200),
  alvo         TEXT CHECK (length(alvo) <= 80),
  texto        TEXT CHECK (length(texto) <= 40),
  ref          TEXT CHECK (length(ref) <= 100),
  utm_source   TEXT CHECK (length(utm_source) <= 60),
  utm_medium   TEXT CHECK (length(utm_medium) <= 60),
  utm_campaign TEXT CHECK (length(utm_campaign) <= 60),
  rolagem      SMALLINT CHECK (rolagem BETWEEN 0 AND 100),
  tempo_s      INT CHECK (tempo_s BETWEEN 0 AND 86400),
  tela         TEXT CHECK (tela IN ('celular', 'desktop')),
  visitante    TEXT NOT NULL CHECK (length(visitante) = 16),
  academia_id  INT REFERENCES academias(id) ON DELETE CASCADE  -- só no Gymates, vem da sessão do aluno (nunca do navegador)
);
CREATE INDEX IF NOT EXISTS eventos_data ON eventos (criado_em);
CREATE INDEX IF NOT EXISTS eventos_area_data ON eventos (area, criado_em);
CREATE INDEX IF NOT EXISTS eventos_academia_data ON eventos (academia_id, criado_em) WHERE academia_id IS NOT NULL;
ALTER TABLE eventos ENABLE ROW LEVEL SECURITY;
