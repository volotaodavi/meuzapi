-- MeuZapi — banco multi-academia (Supabase/Postgres 15+). Idempotente.

CREATE TABLE IF NOT EXISTS parceiros (
  id          SERIAL PRIMARY KEY,
  nome        TEXT NOT NULL,
  email       TEXT NOT NULL UNIQUE,
  senha_hash  TEXT NOT NULL,
  papel       TEXT NOT NULL DEFAULT 'parceiro' CHECK (papel IN ('admin','parceiro')),
  ativo       BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS academias (
  id            SERIAL PRIMARY KEY,
  parceiro_id   INT NOT NULL REFERENCES parceiros(id) ON DELETE CASCADE,
  nome          TEXT NOT NULL,
  instancia     TEXT NOT NULL UNIQUE,          -- nome da instância no Evolution
  webhook_token TEXT NOT NULL UNIQUE,          -- segredo da URL de entrada do WhatsApp
  config        JSONB NOT NULL DEFAULT '{}',   -- tudo que o parceiro configura no painel
  status        TEXT NOT NULL DEFAULT 'configurando' CHECK (status IN ('configurando','ativa','suspensa')),
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS academias_parceiro ON academias (parceiro_id);

CREATE TABLE IF NOT EXISTS leads (
  id            SERIAL PRIMARY KEY,
  academia_id   INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  telefone      TEXT NOT NULL,
  nome          TEXT,
  objetivo      TEXT,
  etapa         TEXT NOT NULL DEFAULT 'novo',
  bot_ativo     BOOLEAN NOT NULL DEFAULT TRUE,
  pausado_em    TIMESTAMPTZ,
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (academia_id, telefone)
);

CREATE TABLE IF NOT EXISTS mensagens (
  id          SERIAL PRIMARY KEY,
  academia_id INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  lead_id     INT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  direcao     TEXT NOT NULL CHECK (direcao IN ('entrada','saida')),
  autor       TEXT NOT NULL DEFAULT 'cliente',  -- cliente | ia | humano | sistema
  texto       TEXT NOT NULL,
  wa_id       TEXT,                             -- id da mensagem no WhatsApp (evita duplicar)
  acao        TEXT,                             -- decisão da IA: nenhuma | agendar | transbordo
  motivo      TEXT,                             -- por que a IA decidiu isso (mostrado no painel)
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (academia_id, wa_id)
);
CREATE INDEX IF NOT EXISTS mensagens_lead ON mensagens (lead_id, criado_em);

CREATE TABLE IF NOT EXISTS agendamentos (
  id          SERIAL PRIMARY KEY,
  academia_id INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  lead_id     INT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  tipo        TEXT NOT NULL CHECK (tipo IN ('aula_experimental','avaliacao_fisica')),
  inicio      TIMESTAMPTZ NOT NULL,
  fim         TIMESTAMPTZ NOT NULL,
  status      TEXT NOT NULL DEFAULT 'confirmado' CHECK (status IN ('confirmado','compareceu','faltou','cancelado')),
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS agendamentos_academia ON agendamentos (academia_id, inicio);
CREATE INDEX IF NOT EXISTS agendamentos_lead ON agendamentos (lead_id);
CREATE INDEX IF NOT EXISTS mensagens_academia ON mensagens (academia_id);
-- Consultas frequentes: freio da IA, métricas e contagens do dia (por academia e data)
CREATE INDEX IF NOT EXISTS mensagens_academia_criado ON mensagens (academia_id, criado_em DESC);
CREATE INDEX IF NOT EXISTS mensagens_lead_recente ON mensagens (lead_id, criado_em DESC, id DESC);
CREATE INDEX IF NOT EXISTS leads_academia_atualizado ON leads (academia_id, atualizado_em DESC);

-- Endereço atual do Evolution/n8n na VPS (o túnel avisa sozinho quando muda)
CREATE TABLE IF NOT EXISTS ajustes (
  chave         TEXT PRIMARY KEY,
  valor         TEXT NOT NULL,
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- "@" da academia: endereço próprio meuzapi.../@academia
ALTER TABLE academias ADD COLUMN IF NOT EXISTS handle TEXT;
UPDATE academias SET handle = instancia WHERE handle IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS academias_handle ON academias (handle);

-- Equipe da academia: usuário que atende só a própria academia (papel 'academia')
ALTER TABLE parceiros ADD COLUMN IF NOT EXISTS academia_id INT REFERENCES academias(id) ON DELETE CASCADE;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'parceiros_papel_v2') THEN
    ALTER TABLE parceiros DROP CONSTRAINT IF EXISTS parceiros_papel_check;
    ALTER TABLE parceiros ADD CONSTRAINT parceiros_papel_v2 CHECK (papel IN ('admin','parceiro','academia'));
  END IF;
END $$;

-- Convites: link próprio para a equipe da academia criar a senha
CREATE TABLE IF NOT EXISTS convites (
  token       TEXT PRIMARY KEY,
  academia_id INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  nome        TEXT NOT NULL,
  email       TEXT NOT NULL,
  criado_por  INT REFERENCES parceiros(id) ON DELETE SET NULL,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
  expira_em   TIMESTAMPTZ NOT NULL DEFAULT now() + interval '7 days',
  usado_em    TIMESTAMPTZ
);
ALTER TABLE convites ENABLE ROW LEVEL SECURITY;

-- Anotações do atendente sobre o contato
ALTER TABLE leads ADD COLUMN IF NOT EXISTS notas TEXT;

-- Pedidos de credenciamento de novos parceiros (portal público)
CREATE TABLE IF NOT EXISTS credenciamentos (
  id          SERIAL PRIMARY KEY,
  nome        TEXT NOT NULL,
  email       TEXT NOT NULL,
  telefone    TEXT NOT NULL,
  empresa     TEXT,
  cidade      TEXT,
  carteira    TEXT,              -- quantas academias atende / pretende atender
  mensagem    TEXT,
  status      TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','aprovado','recusado')),
  parceiro_id INT REFERENCES parceiros(id) ON DELETE SET NULL,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE credenciamentos ENABLE ROW LEVEL SECURITY;

-- Registro do aceite dos Termos e da Política de Privacidade (LGPD)
ALTER TABLE credenciamentos ADD COLUMN IF NOT EXISTS aceite_em TIMESTAMPTZ;
ALTER TABLE parceiros ADD COLUMN IF NOT EXISTS termos_aceitos_em TIMESTAMPTZ;

-- Freio contra chute de senha (por e-mail e por IP)
CREATE TABLE IF NOT EXISTS login_falhas (
  chave TEXT PRIMARY KEY,
  qtd   INT NOT NULL DEFAULT 0,
  desde TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE login_falhas ENABLE ROW LEVEL SECURITY;

-- Supabase expõe o schema public pela API REST: com RLS ligado e sem políticas,
-- ninguém de fora lê nada. Só o servidor da MeuZapi (conexão direta) acessa.
ALTER TABLE parceiros    ENABLE ROW LEVEL SECURITY;
ALTER TABLE academias    ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads        ENABLE ROW LEVEL SECURITY;
ALTER TABLE mensagens    ENABLE ROW LEVEL SECURITY;
ALTER TABLE agendamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE ajustes      ENABLE ROW LEVEL SECURITY;

-- Pedido de horário que a equipe confirma no painel ("só um minutinho, vou conferir na agenda")
CREATE TABLE IF NOT EXISTS consultas (
  id             SERIAL PRIMARY KEY,
  academia_id    INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  lead_id        INT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  tipo           TEXT NOT NULL CHECK (tipo IN ('aula_experimental','avaliacao_fisica')),
  inicio         TIMESTAMPTZ NOT NULL,
  status         TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','aprovada','recusada','cancelada')),
  personal       BOOLEAN,
  respondido_por TEXT,
  respondido_em  TIMESTAMPTZ,
  criado_em      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS consultas_pendentes ON consultas (academia_id) WHERE status = 'pendente';
CREATE INDEX IF NOT EXISTS consultas_lead ON consultas (lead_id);
ALTER TABLE consultas ENABLE ROW LEVEL SECURITY;
ALTER TABLE agendamentos ADD COLUMN IF NOT EXISTS personal BOOLEAN;
CREATE INDEX IF NOT EXISTS mensagens_academia_id ON mensagens (academia_id, id DESC);

-- Material da academia (regulamento, aulas, políticas) que a IA consulta para responder
CREATE TABLE IF NOT EXISTS conhecimento (
  id            SERIAL PRIMARY KEY,
  academia_id   INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  titulo        TEXT NOT NULL,
  conteudo      TEXT NOT NULL,
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS conhecimento_academia ON conhecimento (academia_id);
CREATE TABLE IF NOT EXISTS conhecimento_trechos (
  id          SERIAL PRIMARY KEY,
  academia_id INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  doc_id      INT NOT NULL REFERENCES conhecimento(id) ON DELETE CASCADE,
  titulo      TEXT NOT NULL,
  conteudo    TEXT NOT NULL,
  busca       tsvector GENERATED ALWAYS AS (to_tsvector('portuguese', titulo || ' ' || conteudo)) STORED
);
CREATE INDEX IF NOT EXISTS conhecimento_trechos_busca ON conhecimento_trechos USING gin (busca);
CREATE INDEX IF NOT EXISTS conhecimento_trechos_academia ON conhecimento_trechos (academia_id);
ALTER TABLE conhecimento ENABLE ROW LEVEL SECURITY;
ALTER TABLE conhecimento_trechos ENABLE ROW LEVEL SECURITY;

-- Etiquetas livres no contato e atendente responsável pela conversa
ALTER TABLE leads ADD COLUMN IF NOT EXISTS etiquetas TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS atendente_id INT REFERENCES parceiros(id) ON DELETE SET NULL;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS atribuido_em TIMESTAMPTZ;
-- Resumo para a equipe quando o robô passa a conversa
ALTER TABLE leads ADD COLUMN IF NOT EXISTS resumo_equipe TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS resumo_em TIMESTAMPTZ;
-- Aluno respondeu SAIR: não recebe mais lembretes nem mensagem pós-aula
ALTER TABLE leads ADD COLUMN IF NOT EXISTS nao_contatar BOOLEAN NOT NULL DEFAULT false;

-- Pedidos de exclusão de conta ou academia: o suporte entra em contato e exclui pelo painel
CREATE TABLE IF NOT EXISTS pedidos_exclusao (
  id                SERIAL PRIMARY KEY,
  solicitante_id    INT REFERENCES parceiros(id) ON DELETE SET NULL,
  solicitante       TEXT,
  alvo              TEXT NOT NULL CHECK (alvo IN ('acesso','academia')),
  alvo_parceiro_id  INT REFERENCES parceiros(id) ON DELETE SET NULL,
  academia_id       INT REFERENCES academias(id) ON DELETE SET NULL,
  descricao         TEXT,
  motivo            TEXT,
  status            TEXT NOT NULL DEFAULT 'aberto' CHECK (status IN ('aberto','feito','recusado')),
  criado_em         TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolvido_em      TIMESTAMPTZ
);
ALTER TABLE pedidos_exclusao ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS leads_atendente ON leads (atendente_id) WHERE atendente_id IS NOT NULL;

-- Lembretes automáticos (cada um só sai uma vez: a marca é gravada antes de enviar)
ALTER TABLE agendamentos ADD COLUMN IF NOT EXISTS lembrete_24h_em TIMESTAMPTZ;
ALTER TABLE agendamentos ADD COLUMN IF NOT EXISTS lembrete_2h_em TIMESTAMPTZ;
ALTER TABLE agendamentos ADD COLUMN IF NOT EXISTS pos_aula_em TIMESTAMPTZ;
-- Resposta do aluno ao lembrete e nota depois da aula
ALTER TABLE agendamentos ADD COLUMN IF NOT EXISTS confirmado_cliente_em TIMESTAMPTZ;
ALTER TABLE agendamentos ADD COLUMN IF NOT EXISTS remarcar_pedido_em TIMESTAMPTZ;
ALTER TABLE agendamentos ADD COLUMN IF NOT EXISTS nota SMALLINT CHECK (nota BETWEEN 1 AND 5);

-- Índices da revisão: espera da equipe, pulso, cascatas
CREATE INDEX IF NOT EXISTS leads_bot_pausado ON leads (academia_id) WHERE NOT bot_ativo;
CREATE INDEX IF NOT EXISTS agendamentos_academia_id ON agendamentos (academia_id, id DESC);
CREATE INDEX IF NOT EXISTS conhecimento_trechos_doc ON conhecimento_trechos (doc_id);
CREATE INDEX IF NOT EXISTS parceiros_academia ON parceiros (academia_id) WHERE academia_id IS NOT NULL;

-- Envio pelo painel sem duplicar (id gerado no navegador) e marca de envio não confirmado
ALTER TABLE mensagens ADD COLUMN IF NOT EXISTS id_envio TEXT;
ALTER TABLE mensagens ADD COLUMN IF NOT EXISTS incerto BOOLEAN NOT NULL DEFAULT false;
CREATE UNIQUE INDEX IF NOT EXISTS mensagens_id_envio ON mensagens (academia_id, id_envio) WHERE id_envio IS NOT NULL;

-- Academias que pediram a MeuZapi pelo site (/solicitar). O admin vê a proposta de preço no painel.
CREATE TABLE IF NOT EXISTS solicitacoes (
  id            SERIAL PRIMARY KEY,
  academia      TEXT NOT NULL,
  responsavel   TEXT,
  whatsapp      TEXT NOT NULL,
  cidade        TEXT,
  instagram     TEXT,
  alunos        INT NOT NULL DEFAULT 0,
  atendentes    INT NOT NULL DEFAULT 1,
  unidades      INT NOT NULL DEFAULT 1,
  mensagens_dia TEXT,
  mensagem      TEXT,
  status        TEXT NOT NULL DEFAULT 'nova' CHECK (status IN ('nova','em_contato','proposta_enviada','fechou','perdida')),
  preco_final   INT,
  notas         TEXT,
  aceite_em     TIMESTAMPTZ,
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE solicitacoes ENABLE ROW LEVEL SECURITY;

-- Notas fiscais (NFS-e) da mensalidade, emitidas pelo emissor nacional (pasta nfse/, roda na Cloudflare)
ALTER TABLE academias ADD COLUMN IF NOT EXISTS cobranca JSONB NOT NULL DEFAULT '{}'; -- tomador e valor da última nota
CREATE TABLE IF NOT EXISTS notas_fiscais (
  id             SERIAL PRIMARY KEY,
  academia_id    INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  id_emissor     TEXT NOT NULL UNIQUE,            -- mz-<academia>-<AAAA-MM>: uma nota por mês, sem duplicar
  competencia    DATE NOT NULL,
  valor_centavos INT NOT NULL CHECK (valor_centavos > 0),
  status         TEXT NOT NULL DEFAULT 'pending', -- pending, unknown, issued, rejected, canceled, replaced
  numero         TEXT,
  chave          TEXT,
  links          JSONB,
  erros          JSONB,
  criado_em      TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notas_fiscais_academia ON notas_fiscais (academia_id, criado_em DESC);
ALTER TABLE notas_fiscais ENABLE ROW LEVEL SECURITY;

-- Follow-up de quem sumiu (24h, 3 dias, 7 dias depois da última resposta da academia). Zera quando o aluno escreve.
ALTER TABLE leads ADD COLUMN IF NOT EXISTS followup_n INT NOT NULL DEFAULT 0;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS followup_em TIMESTAMPTZ;

-- ================= MeuZapi XP: app do aluno (conta própria, separada do painel) =================
CREATE TABLE IF NOT EXISTS xp_alunos (
  id                SERIAL PRIMARY KEY,
  academia_id       INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  nome              TEXT NOT NULL,
  email             TEXT NOT NULL UNIQUE,
  senha_hash        TEXT NOT NULL,
  papel             TEXT NOT NULL DEFAULT 'aluno' CHECK (papel IN ('aluno','personal')),
  bio               TEXT,
  ativo             BOOLEAN NOT NULL DEFAULT TRUE,
  termos_aceitos_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  criado_em         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS xp_alunos_academia ON xp_alunos (academia_id);
ALTER TABLE xp_alunos ADD COLUMN IF NOT EXISTS telefone TEXT; -- opcional: a academia chama quem sumiu no WhatsApp

-- Um "Treinei" por dia (data de Brasília). XP fica gravado no registro.
CREATE TABLE IF NOT EXISTS xp_treinos (
  id          SERIAL PRIMARY KEY,
  aluno_id    INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  academia_id INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  dia         DATE NOT NULL,
  xp          INT NOT NULL DEFAULT 20,
  bonus_foto  BOOLEAN NOT NULL DEFAULT FALSE,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (aluno_id, dia)
);
CREATE INDEX IF NOT EXISTS xp_treinos_academia_dia ON xp_treinos (academia_id, dia);

-- Fotos dos posts (já reduzidas no celular, até ~400 KB)
CREATE TABLE IF NOT EXISTS xp_fotos (
  id        SERIAL PRIMARY KEY,
  aluno_id  INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  mime      TEXT NOT NULL,
  dados     BYTEA NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Feed estilo Instagram
CREATE TABLE IF NOT EXISTS xp_posts (
  id          SERIAL PRIMARY KEY,
  academia_id INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  aluno_id    INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  texto       TEXT,
  foto_id     INT REFERENCES xp_fotos(id) ON DELETE SET NULL,
  treino_id   INT REFERENCES xp_treinos(id) ON DELETE SET NULL,
  oculto      BOOLEAN NOT NULL DEFAULT FALSE,
  denuncias   INT NOT NULL DEFAULT 0,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS xp_posts_feed ON xp_posts (academia_id, id DESC);
CREATE TABLE IF NOT EXISTS xp_curtidas (
  post_id  INT NOT NULL REFERENCES xp_posts(id) ON DELETE CASCADE,
  aluno_id INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, aluno_id)
);
CREATE TABLE IF NOT EXISTS xp_comentarios (
  id        SERIAL PRIMARY KEY,
  post_id   INT NOT NULL REFERENCES xp_posts(id) ON DELETE CASCADE,
  aluno_id  INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  texto     TEXT NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS xp_comentarios_post ON xp_comentarios (post_id, id);
CREATE TABLE IF NOT EXISTS xp_denuncias (
  post_id  INT NOT NULL REFERENCES xp_posts(id) ON DELETE CASCADE,
  aluno_id INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, aluno_id)
);

-- Conversas estilo WhatsApp: grupo da academia + conversa a dois
CREATE TABLE IF NOT EXISTS xp_conversas (
  id          SERIAL PRIMARY KEY,
  academia_id INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  tipo        TEXT NOT NULL CHECK (tipo IN ('grupo','direta')),
  nome        TEXT,
  chave       TEXT UNIQUE,          -- direta: "menorId-maiorId"; grupo geral: "geral-<academia>"
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS xp_membros (
  conversa_id INT NOT NULL REFERENCES xp_conversas(id) ON DELETE CASCADE,
  aluno_id    INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  lido_ate    INT NOT NULL DEFAULT 0,
  PRIMARY KEY (conversa_id, aluno_id)
);
CREATE INDEX IF NOT EXISTS xp_membros_aluno ON xp_membros (aluno_id);
CREATE TABLE IF NOT EXISTS xp_msgs (
  id          SERIAL PRIMARY KEY,
  conversa_id INT NOT NULL REFERENCES xp_conversas(id) ON DELETE CASCADE,
  aluno_id    INT REFERENCES xp_alunos(id) ON DELETE SET NULL,
  texto       TEXT NOT NULL,
  oculto      BOOLEAN NOT NULL DEFAULT FALSE,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS xp_msgs_conversa ON xp_msgs (conversa_id, id);

ALTER TABLE xp_alunos      ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_treinos     ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_fotos       ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_posts       ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_curtidas    ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_comentarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_denuncias   ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_conversas   ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_membros     ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_msgs        ENABLE ROW LEVEL SECURITY;

-- MeuZapi XP: musculação (treino registrado com séries, progresso por exercício, recordes)
CREATE TABLE IF NOT EXISTS xp_exercicios (
  id       SERIAL PRIMARY KEY,
  nome     TEXT NOT NULL,
  grupo    TEXT NOT NULL,
  aluno_id INT REFERENCES xp_alunos(id) ON DELETE CASCADE -- NULL = catálogo; preenchido = criado pelo aluno
);
CREATE UNIQUE INDEX IF NOT EXISTS xp_exercicios_catalogo ON xp_exercicios (lower(nome)) WHERE aluno_id IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS xp_exercicios_proprio ON xp_exercicios (aluno_id, lower(nome)) WHERE aluno_id IS NOT NULL;
INSERT INTO xp_exercicios (nome, grupo) VALUES
  ('Supino reto','Peito'),('Supino inclinado','Peito'),('Supino declinado','Peito'),('Crucifixo','Peito'),('Crossover','Peito'),('Peck deck','Peito'),('Flexão de braço','Peito'),
  ('Puxada frontal','Costas'),('Remada curvada','Costas'),('Remada baixa','Costas'),('Remada unilateral','Costas'),('Barra fixa','Costas'),('Pulldown','Costas'),('Levantamento terra','Costas'),
  ('Agachamento livre','Pernas'),('Leg press','Pernas'),('Cadeira extensora','Pernas'),('Mesa flexora','Pernas'),('Cadeira flexora','Pernas'),('Afundo','Pernas'),('Stiff','Pernas'),('Hack','Pernas'),
  ('Elevação pélvica','Glúteos'),('Cadeira abdutora','Glúteos'),('Glúteo no cabo','Glúteos'),
  ('Panturrilha em pé','Panturrilha'),('Panturrilha sentado','Panturrilha'),
  ('Desenvolvimento','Ombros'),('Elevação lateral','Ombros'),('Elevação frontal','Ombros'),('Crucifixo inverso','Ombros'),('Encolhimento','Ombros'),
  ('Rosca direta','Bíceps'),('Rosca alternada','Bíceps'),('Rosca martelo','Bíceps'),('Rosca scott','Bíceps'),
  ('Tríceps pulley','Tríceps'),('Tríceps testa','Tríceps'),('Tríceps francês','Tríceps'),('Mergulho','Tríceps'),
  ('Abdominal supra','Abdômen'),('Abdominal infra','Abdômen'),('Prancha','Abdômen'),
  ('Esteira','Cardio'),('Bicicleta','Cardio'),('Elíptico','Cardio')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS xp_sessoes (
  id          SERIAL PRIMARY KEY,
  aluno_id    INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  academia_id INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  dia         DATE NOT NULL,
  nome        TEXT,
  duracao_min INT,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS xp_sessoes_aluno ON xp_sessoes (aluno_id, dia DESC);
CREATE TABLE IF NOT EXISTS xp_series (
  id           SERIAL PRIMARY KEY,
  sessao_id    INT NOT NULL REFERENCES xp_sessoes(id) ON DELETE CASCADE,
  exercicio_id INT NOT NULL REFERENCES xp_exercicios(id) ON DELETE CASCADE,
  ordem        INT NOT NULL,
  kg           NUMERIC(6,2) NOT NULL DEFAULT 0 CHECK (kg >= 0 AND kg <= 1000),
  reps         INT NOT NULL CHECK (reps BETWEEN 0 AND 1000),
  descanso_seg INT CHECK (descanso_seg BETWEEN 0 AND 3600)
);
CREATE INDEX IF NOT EXISTS xp_series_sessao ON xp_series (sessao_id, ordem);
CREATE INDEX IF NOT EXISTS xp_series_exercicio ON xp_series (exercicio_id);
ALTER TABLE xp_posts ADD COLUMN IF NOT EXISTS sessao_id INT REFERENCES xp_sessoes(id) ON DELETE SET NULL;
ALTER TABLE xp_treinos ADD COLUMN IF NOT EXISTS bonus_registro BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE xp_exercicios ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_sessoes    ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_series     ENABLE ROW LEVEL SECURITY;

-- ---------- MeuZapi XP: alimentação (foto do prato vira macros pelo assistente) ----------
CREATE TABLE IF NOT EXISTS xp_refeicoes (
  id          SERIAL PRIMARY KEY,
  aluno_id    INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  academia_id INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  dia         DATE NOT NULL,
  tipo        TEXT NOT NULL DEFAULT 'lanche' CHECK (tipo IN ('cafe','almoco','lanche','jantar','ceia')),
  descricao   TEXT,
  foto_id     INT REFERENCES xp_fotos(id) ON DELETE SET NULL,
  itens       JSONB NOT NULL DEFAULT '[]',
  kcal        INT NOT NULL DEFAULT 0,
  prot        NUMERIC(7,1) NOT NULL DEFAULT 0,
  carb        NUMERIC(7,1) NOT NULL DEFAULT 0,
  gord        NUMERIC(7,1) NOT NULL DEFAULT 0,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS xp_refeicoes_aluno_dia ON xp_refeicoes (aluno_id, dia);
CREATE TABLE IF NOT EXISTS xp_metas (
  aluno_id      INT PRIMARY KEY REFERENCES xp_alunos(id) ON DELETE CASCADE,
  peso          NUMERIC(5,1),
  objetivo      TEXT NOT NULL DEFAULT 'manter' CHECK (objetivo IN ('perder','manter','ganhar')),
  kcal          INT NOT NULL,
  prot          INT NOT NULL,
  carb          INT NOT NULL,
  gord          INT NOT NULL,
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS xp_uso_ia (
  aluno_id INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  dia      DATE NOT NULL,
  n        INT NOT NULL DEFAULT 0,
  PRIMARY KEY (aluno_id, dia)
);
ALTER TABLE xp_posts ADD COLUMN IF NOT EXISTS refeicao_id INT REFERENCES xp_refeicoes(id) ON DELETE SET NULL;

-- ---------- MeuZapi XP: clubes (grupos de desafio dentro da academia) ----------
CREATE TABLE IF NOT EXISTS xp_clubes (
  id          SERIAL PRIMARY KEY,
  academia_id INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  nome        TEXT NOT NULL,
  descricao   TEXT,
  desafio     TEXT NOT NULL DEFAULT 'treinos' CHECK (desafio IN ('treinos','xp','volume')),
  fim         DATE,
  criador_id  INT REFERENCES xp_alunos(id) ON DELETE SET NULL,
  conversa_id INT REFERENCES xp_conversas(id) ON DELETE SET NULL,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS xp_clubes_academia ON xp_clubes (academia_id);
CREATE TABLE IF NOT EXISTS xp_clube_membros (
  clube_id INT NOT NULL REFERENCES xp_clubes(id) ON DELETE CASCADE,
  aluno_id INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  entrou_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (clube_id, aluno_id)
);
CREATE INDEX IF NOT EXISTS xp_clube_membros_aluno ON xp_clube_membros (aluno_id);
ALTER TABLE xp_refeicoes     ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_metas         ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_uso_ia        ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_clubes        ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_clube_membros ENABLE ROW LEVEL SECURITY;

-- App do aluno: cada academia escolhe colocar (ou pausar) o app no painel
ALTER TABLE academias ADD COLUMN IF NOT EXISTS xp_ativo BOOLEAN NOT NULL DEFAULT false;

-- Notificações do app do aluno (curtida, comentário, alguém entrou no seu clube)
CREATE TABLE IF NOT EXISTS xp_notificacoes (
  id          SERIAL PRIMARY KEY,
  aluno_id    INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,  -- quem recebe
  autor_id    INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,  -- quem fez
  tipo        TEXT NOT NULL CHECK (tipo IN ('curtida','comentario','clube')),
  post_id     INT REFERENCES xp_posts(id) ON DELETE CASCADE,
  clube_id    INT REFERENCES xp_clubes(id) ON DELETE CASCADE,
  texto       TEXT,
  lida        BOOLEAN NOT NULL DEFAULT false,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS xp_notificacoes_aluno ON xp_notificacoes (aluno_id, id DESC);
ALTER TABLE xp_notificacoes ENABLE ROW LEVEL SECURITY;

-- Aluno escolhe o personal dele (da mesma academia); o personal é avisado
ALTER TABLE xp_alunos ADD COLUMN IF NOT EXISTS personal_id INT REFERENCES xp_alunos(id) ON DELETE SET NULL;
-- Comunidade geral: o aluno escolhe, por post, se todo mundo do app vê (padrão: só a academia)
ALTER TABLE xp_posts ADD COLUMN IF NOT EXISTS publico BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS xp_posts_geral ON xp_posts (id DESC) WHERE publico AND NOT oculto;
ALTER TABLE xp_notificacoes DROP CONSTRAINT IF EXISTS xp_notificacoes_tipo_check;
ALTER TABLE xp_notificacoes ADD CONSTRAINT xp_notificacoes_tipo_check CHECK (tipo IN ('curtida','comentario','clube','personal','seguir','duelo','liga','dupla','passou','nota','destaque','desafio'));

-- @ do aluno no app (aparece no card de compartilhar e no perfil)
ALTER TABLE xp_alunos ADD COLUMN IF NOT EXISTS usuario TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS xp_alunos_usuario ON xp_alunos (usuario);

-- Perfil estilo Instagram: foto, link na bio, selo de verificado (só o admin da MeuZapi dá) e perfil comercial da academia
ALTER TABLE xp_alunos ADD COLUMN IF NOT EXISTS foto_id INT REFERENCES xp_fotos(id) ON DELETE SET NULL;
ALTER TABLE xp_alunos ADD COLUMN IF NOT EXISTS link TEXT;
ALTER TABLE xp_alunos ADD COLUMN IF NOT EXISTS verificado BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE xp_alunos DROP CONSTRAINT IF EXISTS xp_alunos_papel_check;
ALTER TABLE xp_alunos ADD CONSTRAINT xp_alunos_papel_check CHECK (papel IN ('aluno','personal','academia'));

-- Seguidores e seguindo (como no Instagram): quem segue é avisado nas notificações
CREATE TABLE IF NOT EXISTS xp_seguir (
  seguidor_id INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  seguido_id  INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (seguidor_id, seguido_id),
  CHECK (seguidor_id <> seguido_id)
);
CREATE INDEX IF NOT EXISTS xp_seguir_seguido ON xp_seguir (seguido_id);
ALTER TABLE xp_seguir ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_notificacoes DROP CONSTRAINT IF EXISTS xp_notificacoes_tipo_check;
ALTER TABLE xp_notificacoes ADD CONSTRAINT xp_notificacoes_tipo_check CHECK (tipo IN ('curtida','comentario','clube','personal','seguir','duelo','liga','dupla','passou','nota','destaque','desafio'));

-- Esqueci minha senha (sem e-mail por enquanto): o pedido aparece no painel e a equipe manda uma senha provisória no WhatsApp
CREATE TABLE IF NOT EXISTS xp_pedidos_senha (
  id           SERIAL PRIMARY KEY,
  aluno_id     INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  whatsapp     TEXT,
  criado_em    TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolvido_em TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS xp_pedidos_senha_aluno ON xp_pedidos_senha (aluno_id);
ALTER TABLE xp_pedidos_senha ENABLE ROW LEVEL SECURITY;

-- Gymates: ficha de treino (Treino A, B, C) montada pelo personal escolhido ou pelo próprio aluno.
-- itens: [{exercicio_id, series, reps:"8-12", kg, descanso_seg, obs}]
CREATE TABLE IF NOT EXISTS xp_fichas (
  id            SERIAL PRIMARY KEY,
  aluno_id      INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  academia_id   INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  autor_id      INT REFERENCES xp_alunos(id) ON DELETE SET NULL,
  nome          TEXT NOT NULL,
  ordem         INT NOT NULL DEFAULT 0,
  itens         JSONB NOT NULL DEFAULT '[]',
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS xp_fichas_aluno ON xp_fichas (aluno_id, ordem);
ALTER TABLE xp_fichas ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_sessoes ADD COLUMN IF NOT EXISTS ficha_id INT REFERENCES xp_fichas(id) ON DELETE SET NULL;

-- Gymates: notificação no celular (Web Push). Uma linha por aparelho inscrito.
CREATE TABLE IF NOT EXISTS xp_push (
  id         SERIAL PRIMARY KEY,
  aluno_id   INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  endpoint   TEXT NOT NULL UNIQUE,
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL,
  criado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS xp_push_aluno ON xp_push (aluno_id);
ALTER TABLE xp_push ENABLE ROW LEVEL SECURITY;
-- push_em: quando virou push. As antigas nascem marcadas (não dispara aviso velho ao publicar).
ALTER TABLE xp_notificacoes ADD COLUMN IF NOT EXISTS push_em TIMESTAMPTZ DEFAULT now();
ALTER TABLE xp_notificacoes ALTER COLUMN push_em DROP DEFAULT;

-- Gymates: jogo. Duelos 1x1 e bônus (baú do dia, volta, prêmio de duelo). chave evita crédito em dobro.
CREATE TABLE IF NOT EXISTS xp_duelos (
  id            SERIAL PRIMARY KEY,
  academia_id   INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  desafiante_id INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  desafiado_id  INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  tipo          TEXT NOT NULL CHECK (tipo IN ('treinos','xp','volume')),
  dias          INT NOT NULL CHECK (dias BETWEEN 1 AND 30),
  status        TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','ativo','recusado','fim')),
  inicio        DATE,
  fim           DATE,
  vencedor_id   INT REFERENCES xp_alunos(id) ON DELETE SET NULL,
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS xp_duelos_a ON xp_duelos (desafiante_id, status);
CREATE INDEX IF NOT EXISTS xp_duelos_b ON xp_duelos (desafiado_id, status);
ALTER TABLE xp_duelos ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS xp_bonus (
  id        SERIAL PRIMARY KEY,
  aluno_id  INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  chave     TEXT NOT NULL UNIQUE,
  tipo      TEXT NOT NULL,
  xp        INT NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS xp_bonus_aluno ON xp_bonus (aluno_id);
ALTER TABLE xp_bonus ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_notificacoes DROP CONSTRAINT IF EXISTS xp_notificacoes_tipo_check;
ALTER TABLE xp_notificacoes ADD CONSTRAINT xp_notificacoes_tipo_check CHECK (tipo IN ('curtida','comentario','clube','personal','seguir','duelo','liga','dupla','passou','nota','destaque','desafio'));
-- Missão "galera" conta curtidas do dia. As antigas ficam sem data (não contam como hoje).
ALTER TABLE xp_curtidas ADD COLUMN IF NOT EXISTS criado_em TIMESTAMPTZ;
ALTER TABLE xp_curtidas ALTER COLUMN criado_em SET DEFAULT now();
-- Rodada 3 do jogo: aposta de XP no duelo, escudo de sequência, liga semanal, story visto, aulas coletivas
ALTER TABLE xp_duelos ADD COLUMN IF NOT EXISTS aposta INT NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS xp_escudos (
  aluno_id INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  dia      DATE NOT NULL,
  PRIMARY KEY (aluno_id, dia)
);
ALTER TABLE xp_escudos ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS xp_liga (
  aluno_id INT PRIMARY KEY REFERENCES xp_alunos(id) ON DELETE CASCADE,
  divisao  INT NOT NULL DEFAULT 0 CHECK (divisao BETWEEN 0 AND 4)
);
ALTER TABLE xp_liga ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS xp_story_vistos (
  aluno_id INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  autor_id INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  chave    TEXT NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (aluno_id, autor_id, chave)
);
CREATE INDEX IF NOT EXISTS xp_story_vistos_autor ON xp_story_vistos (autor_id, chave);
ALTER TABLE xp_story_vistos ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS xp_aulas (
  id          SERIAL PRIMARY KEY,
  academia_id INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  criador_id  INT REFERENCES xp_alunos(id) ON DELETE SET NULL,
  titulo      TEXT NOT NULL,
  dia_semana  INT NOT NULL CHECK (dia_semana BETWEEN 0 AND 6),
  hora        TEXT NOT NULL CHECK (hora ~ '^[0-2][0-9]:[0-5][0-9]$'),
  ativa       BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS xp_aulas_academia ON xp_aulas (academia_id, dia_semana);
ALTER TABLE xp_aulas ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS xp_aula_vou (
  aula_id  INT NOT NULL REFERENCES xp_aulas(id) ON DELETE CASCADE,
  aluno_id INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  dia      DATE NOT NULL,
  fui      BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (aula_id, aluno_id, dia)
);
ALTER TABLE xp_aula_vou ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_notificacoes DROP CONSTRAINT IF EXISTS xp_notificacoes_tipo_check;
ALTER TABLE xp_notificacoes ADD CONSTRAINT xp_notificacoes_tipo_check CHECK (tipo IN ('curtida','comentario','clube','personal','seguir','duelo','liga','dupla','passou','nota','destaque','desafio'));

-- Rodada 4: dopamina boa. Plano com hora, meta da semana, XP em dobro, reações, duplas, ligas com prêmio.
ALTER TABLE xp_alunos ADD COLUMN IF NOT EXISTS plano_hora TEXT;
ALTER TABLE xp_alunos ADD COLUMN IF NOT EXISTS plano_dia DATE;
ALTER TABLE xp_alunos ADD COLUMN IF NOT EXISTS plano_avisado DATE;
ALTER TABLE xp_alunos ADD COLUMN IF NOT EXISTS meta_semana INT;
ALTER TABLE xp_alunos ADD COLUMN IF NOT EXISTS dobro_ate TIMESTAMPTZ;
ALTER TABLE xp_alunos DROP CONSTRAINT IF EXISTS xp_alunos_plano_hora_check;
ALTER TABLE xp_alunos ADD CONSTRAINT xp_alunos_plano_hora_check CHECK (plano_hora IS NULL OR plano_hora ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');
ALTER TABLE xp_alunos DROP CONSTRAINT IF EXISTS xp_alunos_meta_semana_check;
ALTER TABLE xp_alunos ADD CONSTRAINT xp_alunos_meta_semana_check CHECK (meta_semana IS NULL OR meta_semana BETWEEN 1 AND 7);
ALTER TABLE xp_curtidas ADD COLUMN IF NOT EXISTS reacao TEXT NOT NULL DEFAULT 'coracao';
ALTER TABLE xp_curtidas DROP CONSTRAINT IF EXISTS xp_curtidas_reacao_check;
ALTER TABLE xp_curtidas ADD CONSTRAINT xp_curtidas_reacao_check CHECK (reacao IN ('coracao','forte','fogo','palmas'));
CREATE TABLE IF NOT EXISTS xp_duplas (
  id        SERIAL PRIMARY KEY,
  a_id      INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE, -- quem convidou
  b_id      INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  status    TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','ativa')),
  desde     DATE,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (a_id <> b_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS xp_duplas_par ON xp_duplas (least(a_id, b_id), greatest(a_id, b_id));
ALTER TABLE xp_duplas ENABLE ROW LEVEL SECURITY;
-- Liga oficial Gymates: temporadas abertas e fechadas só pelo admin geral da MeuZapi
CREATE TABLE IF NOT EXISTS xp_temporadas (
  id           SERIAL PRIMARY KEY,
  numero       INT NOT NULL UNIQUE,
  inicio       DATE NOT NULL,
  fim          DATE,            -- data prevista (só aviso); quem fecha é o admin
  encerrada_em TIMESTAMPTZ
);
ALTER TABLE xp_temporadas ENABLE ROW LEVEL SECURITY;
-- Ligas da academia (prêmio escolhido no painel) e ligas de amigos (combinado escrito, sem dinheiro)
CREATE TABLE IF NOT EXISTS xp_ligas (
  id           SERIAL PRIMARY KEY,
  tipo         TEXT NOT NULL CHECK (tipo IN ('academia','amigos')),
  academia_id  INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  criador_id   INT REFERENCES xp_alunos(id) ON DELETE SET NULL,
  nome         TEXT NOT NULL,
  codigo       TEXT UNIQUE,
  inicio       DATE NOT NULL,
  fim          DATE,
  combinado    TEXT,
  tem_premio   BOOLEAN,
  premios      JSONB NOT NULL DEFAULT '[]',
  encerrada_em TIMESTAMPTZ,
  criado_em    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS xp_ligas_uma_ativa ON xp_ligas (academia_id) WHERE tipo = 'academia' AND encerrada_em IS NULL;
ALTER TABLE xp_ligas ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS xp_liga_membros (
  liga_id   INT NOT NULL REFERENCES xp_ligas(id) ON DELETE CASCADE,
  aluno_id  INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  entrou_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (liga_id, aluno_id)
);
CREATE INDEX IF NOT EXISTS xp_liga_membros_aluno ON xp_liga_membros (aluno_id);
ALTER TABLE xp_liga_membros ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS xp_liga_vencedores (
  liga_id     INT NOT NULL REFERENCES xp_ligas(id) ON DELETE CASCADE,
  posicao     INT NOT NULL CHECK (posicao BETWEEN 1 AND 3),
  aluno_id    INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  xp          INT NOT NULL,
  premio      TEXT,
  visto       BOOLEAN NOT NULL DEFAULT FALSE,
  entregue_em TIMESTAMPTZ,
  PRIMARY KEY (liga_id, posicao)
);
CREATE INDEX IF NOT EXISTS xp_liga_vencedores_aluno ON xp_liga_vencedores (aluno_id);
ALTER TABLE xp_liga_vencedores ENABLE ROW LEVEL SECURITY;

-- Rodada 5: o personal no centro da dopamina. Momentos do aluno (recorde, marco, semana perfeita)
-- que o personal comemora com um toque; o aluno vê "seu personal viu".
CREATE TABLE IF NOT EXISTS xp_momentos (
  id             SERIAL PRIMARY KEY,
  aluno_id       INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  tipo           TEXT NOT NULL CHECK (tipo IN ('recorde','marco','semana')),
  texto          TEXT NOT NULL,
  chave          TEXT NOT NULL UNIQUE,
  criado_em      TIMESTAMPTZ NOT NULL DEFAULT now(),
  personal_id    INT REFERENCES xp_alunos(id) ON DELETE SET NULL,
  reacao         TEXT CHECK (reacao IN ('coracao','forte','fogo','palmas')),
  reconhecido_em TIMESTAMPTZ,
  visto          BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE INDEX IF NOT EXISTS xp_momentos_aluno ON xp_momentos (aluno_id, criado_em DESC);
ALTER TABLE xp_momentos ENABLE ROW LEVEL SECURITY;

-- Rodada 6: a academia cadastra o personal pelo e-mail. A conta só nasce quando ele cria a senha
-- com o código de 6 dígitos que a academia manda no WhatsApp (sem código, quem soubesse o e-mail tomaria a conta).
CREATE TABLE IF NOT EXISTS xp_convites_personal (
  id           SERIAL PRIMARY KEY,
  academia_id  INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  email        TEXT NOT NULL UNIQUE,
  nome         TEXT NOT NULL,
  telefone     TEXT,
  codigo_hash  TEXT NOT NULL,
  tentativas   INT NOT NULL DEFAULT 0,
  criado_em    TIMESTAMPTZ NOT NULL DEFAULT now(),
  expira_em    TIMESTAMPTZ NOT NULL DEFAULT now() + interval '7 days'
);
ALTER TABLE xp_convites_personal ENABLE ROW LEVEL SECURITY;

-- Rodada 7: social que leva pro treino. Nota acima da foto ("Treino 19h, quem vai?") vale 24h;
-- "eu vou" avisa o autor. Ultrapassagem no ranking avisa uma vez por semana por par. Destaque do mês escolhido pela academia.
ALTER TABLE xp_alunos ADD COLUMN IF NOT EXISTS nota TEXT;
ALTER TABLE xp_alunos ADD COLUMN IF NOT EXISTS nota_em TIMESTAMPTZ;
CREATE TABLE IF NOT EXISTS xp_nota_vou (
  autor_id  INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  aluno_id  INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (autor_id, aluno_id)
);
CREATE TABLE IF NOT EXISTS xp_passou (
  aluno_id INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  por_id   INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  semana   DATE NOT NULL,
  PRIMARY KEY (aluno_id, por_id, semana)
);
CREATE TABLE IF NOT EXISTS xp_destaques (
  academia_id INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  mes         TEXT NOT NULL CHECK (mes ~ '^\d{4}-\d{2}$'),
  aluno_id    INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  motivo      TEXT,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (academia_id, mes)
);
ALTER TABLE xp_nota_vou ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_passou ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_destaques ENABLE ROW LEVEL SECURITY;

-- Rodada 8: desafios com hashtag criados pela academia (posts marcados formam o feed e o ranking do desafio),
-- "Aceito o desafio" (post-resposta ligado ao original; o autor recebe aviso 'desafio'), parceiros de treino
-- (até 10, ninguém é avisado se entrou ou não) com post só para parceiros, e aberturas do app por dia (métrica de uso).
CREATE TABLE IF NOT EXISTS xp_desafios (
  id          SERIAL PRIMARY KEY,
  academia_id INT NOT NULL REFERENCES academias(id) ON DELETE CASCADE,
  nome        TEXT NOT NULL,
  hashtag     TEXT NOT NULL CHECK (hashtag ~ '^[A-Za-z0-9]{2,30}$'),
  descricao   TEXT,
  inicio      DATE NOT NULL,
  fim         DATE NOT NULL CHECK (fim >= inicio),
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS xp_desafios_academia ON xp_desafios (academia_id, fim DESC);
ALTER TABLE xp_desafios ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_posts ADD COLUMN IF NOT EXISTS desafio_id INT REFERENCES xp_desafios(id) ON DELETE SET NULL;
ALTER TABLE xp_posts ADD COLUMN IF NOT EXISTS resposta_de INT REFERENCES xp_posts(id) ON DELETE SET NULL;
ALTER TABLE xp_posts ADD COLUMN IF NOT EXISTS so_parceiros BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS xp_posts_desafio ON xp_posts (desafio_id, id DESC) WHERE desafio_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS xp_parceiros (
  aluno_id    INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,  -- quem montou a lista
  parceiro_id INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (aluno_id, parceiro_id),
  CHECK (aluno_id <> parceiro_id)
);
CREATE INDEX IF NOT EXISTS xp_parceiros_parceiro ON xp_parceiros (parceiro_id);
ALTER TABLE xp_parceiros ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS xp_aberturas (
  aluno_id INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  dia      DATE NOT NULL,
  n        INT NOT NULL DEFAULT 1,
  PRIMARY KEY (aluno_id, dia)
);
CREATE INDEX IF NOT EXISTS xp_aberturas_dia ON xp_aberturas (dia);
ALTER TABLE xp_aberturas ENABLE ROW LEVEL SECURITY;

-- Gymates: login rápido com digital/Face ID (passkey/WebAuthn). Só a chave PÚBLICA fica aqui; a privada nunca sai do celular.
CREATE TABLE IF NOT EXISTS xp_passkeys (
  id          SERIAL PRIMARY KEY,
  aluno_id    INT NOT NULL REFERENCES xp_alunos(id) ON DELETE CASCADE,
  cred_id     TEXT NOT NULL UNIQUE,
  chave       BYTEA NOT NULL,
  contador    BIGINT NOT NULL DEFAULT 0,
  transportes TEXT[] NOT NULL DEFAULT '{}',
  aparelho    TEXT,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
  usado_em    TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS xp_passkeys_aluno ON xp_passkeys (aluno_id);
ALTER TABLE xp_passkeys ENABLE ROW LEVEL SECURITY;
-- Desafio de uso único da passkey (vale 5 min). Sem guardar em memória: a Vercel roda várias instâncias.
CREATE TABLE IF NOT EXISTS xp_passkey_desafios (
  id        TEXT PRIMARY KEY,
  desafio   TEXT NOT NULL,
  aluno_id  INT REFERENCES xp_alunos(id) ON DELETE CASCADE,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE xp_passkey_desafios ENABLE ROW LEVEL SECURITY;
