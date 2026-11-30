const fs = require('fs');
const path = require('path');
const express = require('express');
const { Pool } = require('pg');
const L = require('./logica');

const env = process.env;
const pool = new Pool({ connectionString: env.DATABASE_URL });
const app = express();
app.use(express.json({ limit: '2mb' }));

const q = (sql, params) => pool.query(sql, params).then((r) => r.rows);
const PROMPT_FILE = path.join(__dirname, 'prompt.txt');

// ---------- Autenticação ----------
// n8n -> CRM: header x-api-key
function exigirChave(req, res, next) {
  if (env.CRM_API_KEY && req.get('x-api-key') === env.CRM_API_KEY) return next();
  res.status(401).json({ erro: 'chave inválida' });
}
// Painel: usuário/senha (Basic Auth)
function exigirLogin(req, res, next) {
  const [tipo, cred] = (req.get('authorization') || '').split(' ');
  if (tipo === 'Basic' && cred) {
    const [u, s] = Buffer.from(cred, 'base64').toString().split(':');
    if (u === env.CRM_USUARIO && s === env.CRM_SENHA) return next();
  }
  res.set('WWW-Authenticate', 'Basic realm="CRM"').status(401).send('Login necessário');
}

async function ocupados() {
  const rows = await q(
    "SELECT inicio, fim FROM agendamentos WHERE status = 'confirmado' AND fim > now()"
  );
  return rows.map((r) => ({ inicio: new Date(r.inicio), fim: new Date(r.fim) }));
}

async function enviarWhatsApp(telefone, texto) {
  const r = await fetch(`${env.EVOLUTION_URL}/message/sendText/${env.EVOLUTION_INSTANCE}`, {
    method: 'POST',
    headers: { apikey: env.EVOLUTION_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ number: telefone, text: texto }),
  });
  if (!r.ok) throw new Error(`Evolution respondeu ${r.status}: ${await r.text()}`);
}

const rota = (fn) => (req, res) =>
  fn(req, res).catch((e) => {
    console.error(e);
    res.status(500).json({ erro: e.message });
  });

// ---------- API usada pelo n8n ----------

// 1) Mensagem chegou: registra e devolve o pedido pronto para o Gemini
app.post('/api/n8n/entrada', exigirChave, rota(async (req, res) => {
  const { telefone, nome, texto, wa_id } = req.body;
  if (!telefone || !texto) return res.status(400).json({ erro: 'telefone e texto são obrigatórios' });

  const [lead] = await q(
    `INSERT INTO leads (telefone, nome) VALUES ($1, $2)
     ON CONFLICT (telefone) DO UPDATE SET nome = COALESCE(leads.nome, EXCLUDED.nome), atualizado_em = now()
     RETURNING *`,
    [telefone, nome || null]
  );

  const ins = await q(
    `INSERT INTO mensagens (lead_id, direcao, autor, texto, wa_id) VALUES ($1, 'entrada', 'cliente', $2, $3)
     ON CONFLICT (wa_id) DO NOTHING RETURNING id`,
    [lead.id, texto, wa_id || null]
  );
  if (!ins.length) return res.json({ responder: false, motivo: 'duplicada', lead });
  if (!lead.bot_ativo) return res.json({ responder: false, motivo: 'humano atendendo', lead });

  const historico = (await q(
    'SELECT direcao, texto FROM mensagens WHERE lead_id = $1 ORDER BY criado_em DESC, id DESC LIMIT 20',
    [lead.id]
  )).reverse();
  const livres = L.horariosLivres(await ocupados());
  const prompt = fs.readFileSync(PROMPT_FILE, 'utf8');

  res.json({ responder: true, lead, gemini_body: L.montarPedidoGemini(prompt, lead, historico, livres) });
}));

// 2) Gemini respondeu: aplica ação (agendar/transbordo), atualiza funil e devolve o texto final
app.post('/api/n8n/saida', exigirChave, rota(async (req, res) => {
  const { lead_id, gemini } = req.body;
  const ia = L.interpretarGemini(gemini);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: [lead] } = await client.query('SELECT * FROM leads WHERE id = $1 FOR UPDATE', [lead_id]);
    if (!lead) throw new Error('lead não encontrado');

    let texto = ia.resposta;
    let agendou = false;

    if (ia.acao === 'agendar' && ia.agendamento) {
      await client.query('SELECT pg_advisory_xact_lock(42)'); // evita 2 pessoas no mesmo horário
      const livres = L.horariosLivres(await ocupados());
      const pedido = L.parseLocal(ia.agendamento.inicio);
      const chave = pedido && L.fmt(pedido);
      if (chave && livres.includes(chave)) {
        const fim = new Date(pedido.getTime() + L.cfg().dur * 60000);
        const tipo = ia.agendamento.tipo === 'avaliacao_fisica' ? 'avaliacao_fisica' : 'aula_experimental';
        await client.query(
          'INSERT INTO agendamentos (lead_id, tipo, inicio, fim) VALUES ($1, $2, $3, $4)',
          [lead.id, tipo, pedido, fim]
        );
        agendou = true;
      } else {
        const opcoes = livres.slice(0, 3).map(L.rotuloHorario).join(', ');
        texto = opcoes
          ? `Poxa, esse horário não está mais disponível. Tenho estes: ${opcoes}. Qual fica melhor?`
          : 'Poxa, a agenda desta semana está cheia. Vou pedir pra equipe te chamar, tá bom?';
      }
    }

    const etapa = L.definirEtapa(lead.etapa, ia.acao, agendou);
    await client.query(
      `UPDATE leads SET etapa = $2, bot_ativo = $3, nome = COALESCE($4, nome), objetivo = COALESCE($5, objetivo),
       atualizado_em = now() WHERE id = $1`,
      [lead.id, etapa, ia.acao === 'transbordo' ? false : lead.bot_ativo, ia.nome, ia.objetivo]
    );
    await client.query(
      "INSERT INTO mensagens (lead_id, direcao, autor, texto) VALUES ($1, 'saida', 'ia', $2)",
      [lead.id, texto]
    );
    await client.query('COMMIT');
    res.json({ telefone: lead.telefone, texto, acao: ia.acao, etapa, agendou });
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}));

// ---------- API do painel ----------
app.use('/api/painel', exigirLogin);

app.get('/api/painel/leads', rota(async (_req, res) => {
  res.json(await q(`
    SELECT l.*,
      (SELECT texto FROM mensagens m WHERE m.lead_id = l.id ORDER BY criado_em DESC, id DESC LIMIT 1) AS ultima_mensagem,
      (SELECT min(inicio) FROM agendamentos a WHERE a.lead_id = l.id AND a.status = 'confirmado' AND a.inicio > now()) AS proximo_agendamento
    FROM leads l ORDER BY l.atualizado_em DESC`));
}));

app.get('/api/painel/leads/:id', rota(async (req, res) => {
  const [lead] = await q('SELECT * FROM leads WHERE id = $1', [req.params.id]);
  if (!lead) return res.status(404).json({ erro: 'não encontrado' });
  lead.mensagens = await q('SELECT * FROM mensagens WHERE lead_id = $1 ORDER BY criado_em, id', [lead.id]);
  lead.agendamentos = await q('SELECT * FROM agendamentos WHERE lead_id = $1 ORDER BY inicio DESC', [lead.id]);
  res.json(lead);
}));

app.patch('/api/painel/leads/:id', rota(async (req, res) => {
  const { etapa, bot_ativo, nome, objetivo } = req.body;
  const [lead] = await q(
    `UPDATE leads SET etapa = COALESCE($2, etapa), bot_ativo = COALESCE($3, bot_ativo),
     nome = COALESCE($4, nome), objetivo = COALESCE($5, objetivo), atualizado_em = now()
     WHERE id = $1 RETURNING *`,
    [req.params.id, etapa ?? null, bot_ativo ?? null, nome ?? null, objetivo ?? null]
  );
  res.json(lead);
}));

// Humano responde pelo painel (e o robô pausa para esse lead)
app.post('/api/painel/leads/:id/enviar', rota(async (req, res) => {
  const texto = String(req.body.texto || '').trim();
  if (!texto) return res.status(400).json({ erro: 'texto vazio' });
  const [lead] = await q('SELECT * FROM leads WHERE id = $1', [req.params.id]);
  if (!lead) return res.status(404).json({ erro: 'não encontrado' });
  await enviarWhatsApp(lead.telefone, texto);
  await q("INSERT INTO mensagens (lead_id, direcao, autor, texto) VALUES ($1, 'saida', 'humano', $2)", [lead.id, texto]);
  await q('UPDATE leads SET bot_ativo = false, atualizado_em = now() WHERE id = $1', [lead.id]);
  res.json({ ok: true });
}));

app.get('/api/painel/agendamentos', rota(async (_req, res) => {
  res.json(await q(`
    SELECT a.*, l.nome, l.telefone FROM agendamentos a JOIN leads l ON l.id = a.lead_id
    WHERE a.inicio > now() - interval '1 day' ORDER BY a.inicio`));
}));

app.patch('/api/painel/agendamentos/:id', rota(async (req, res) => {
  const [a] = await q('UPDATE agendamentos SET status = $2 WHERE id = $1 RETURNING *', [req.params.id, req.body.status]);
  res.json(a);
}));

app.use('/', exigirLogin, express.static(path.join(__dirname, 'public')));

app.listen(3000, () => console.log('CRM rodando na porta 3000'));
