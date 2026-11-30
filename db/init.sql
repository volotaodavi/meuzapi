CREATE DATABASE evolution;
CREATE DATABASE n8n;
CREATE DATABASE crm;

\c crm

CREATE TABLE leads (
  id            SERIAL PRIMARY KEY,
  telefone      TEXT UNIQUE NOT NULL,
  nome          TEXT,
  objetivo      TEXT,
  etapa         TEXT NOT NULL DEFAULT 'novo',
  bot_ativo     BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE mensagens (
  id        SERIAL PRIMARY KEY,
  lead_id   INT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  direcao   TEXT NOT NULL CHECK (direcao IN ('entrada','saida')),
  autor     TEXT NOT NULL DEFAULT 'cliente',  -- cliente | ia | humano
  wa_id     TEXT UNIQUE,                      -- id da mensagem no WhatsApp (evita duplicar)
  texto     TEXT NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON mensagens (lead_id, criado_em);

CREATE TABLE agendamentos (
  id        SERIAL PRIMARY KEY,
  lead_id   INT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  tipo      TEXT NOT NULL,  -- aula_experimental | avaliacao_fisica
  inicio    TIMESTAMPTZ NOT NULL,
  fim       TIMESTAMPTZ NOT NULL,
  status    TEXT NOT NULL DEFAULT 'confirmado',
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON agendamentos (inicio);
