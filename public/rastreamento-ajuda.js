// Aba "Como funciona" da tela Rastreamento (só admin geral): central de ajuda em linguagem simples,
// tabelas de eventos e variáveis, atalhos, gerador de link com UTM, checklist e problemas comuns.
// Usa esc, $, $$, copiar, toast do app.js. Fonte: docs/equipe/estudos/rastreamento-ads.md.
'use strict';
const AJ_T = (cab, linhas) => `<div style="overflow-x:auto" tabindex="0"><table><thead><tr>${cab.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${
  linhas.map((l) => `<tr>${l.map((v) => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const AJ_L = (url, txt) => `<a href="${url}" target="_blank" rel="noopener">${txt}</a>`;
const AJ_SEC = (titulo, corpo, aberto = false) => `<details class="folha" style="max-width:none"${aberto ? ' open' : ''}><summary><h3 style="display:inline;margin:0">${titulo}</h3></summary>${corpo}</details>`;

// Eventos que enviamos: [nome nosso, nome na Meta, nome no Google, quando dispara, para que o algoritmo usa]
const AJ_EVENTOS = [
  ['PageView', 'PageView (padrão)', 'não vai', 'Abriu qualquer página do site e aceitou cookies de anúncios', 'Conta visitas e monta público de quem já viu o site (remarketing)'],
  ['VisitaEngajada', 'VisitaEngajada (personalizado)', 'não vai', 'Rolou 50% ou 75% da página, ou ficou 30 s ou 90 s com ela aberta', 'Separa curioso de interessado; bom público de remarketing quente'],
  ['ViewContent', 'ViewContent (padrão)', 'não vai', 'Abriu a página /solicitar', 'Mostra intenção: quem chegou no formulário'],
  ['IniciouFormulario', 'IniciouFormulario (personalizado)', 'não vai', 'Clicou no primeiro campo do formulário', 'Mede quem começa e desiste; público para lembrar de terminar'],
  ['Contact', 'Contact (padrão)', 'não vai', 'Clicou num link do WhatsApp no site', 'Contato direto, sinal de interesse'],
  ['Lead', 'Lead (padrão, do site)', 'conversão "Lead MeuZapi"', 'Enviou o pedido em /solicitar', 'Primeiro sinal de conversão; dá volume para a campanha começar'],
  ['LeadQualificado', 'LeadQualificado (personalizado, offline)', 'conversão "Lead qualificado MeuZapi"', 'Admin marcou no pedido ou o assistente confirmou na conversa do WhatsApp (dono, cidade, porte, interesse)', 'Ensina o algoritmo a trazer dono de academia de verdade, não curioso'],
  ['Purchase', 'Purchase (padrão, offline, com valor em R$)', 'conversão "Cliente MeuZapi" com valor', 'Admin pôs o pedido em "Fechou" com o valor final', 'Sinal mais forte: quem paga. O valor permite otimizar por retorno'],
  ['CompleteRegistration', 'não vai', 'não vai', 'Cadastro no Gymates', 'Gymates fora da ponte (jurídico 31/12)'],
];

// Variáveis: [nome, o que é, onde achar (passo a passo)]
const AJ_VARS = [
  ['PONTE_POLITICA_OK=1', 'Trava do jurídico. Sem ela nada sai, mesmo com todos os IDs.', 'Coloque só depois do ok do jurídico na Política de Privacidade e de Cookies.'],
  ['META_PIXEL_ID', 'Número do conjunto de dados (pixel) da Meta.', `${AJ_L('https://business.facebook.com/events_manager2/', 'Gerenciador de Eventos')} > Fontes de dados > escolha o conjunto de dados > o número embaixo do nome (15 ou 16 dígitos).`],
  ['META_CAPI_TOKEN', 'Chave secreta da Conversions API (envio pelo servidor).', 'Gerenciador de Eventos > conjunto de dados > Configurações > API de Conversões > "Gerar token de acesso". Cole direto na Vercel, nunca em mensagem.'],
  ['META_TEST_EVENT_CODE', 'Código de teste (começa com TEST). Só na primeira semana.', 'Gerenciador de Eventos > conjunto de dados > aba "Testar eventos" > código mostrado no topo. Tire depois do teste.'],
  ['META_PIXEL_NAVEGADOR=1', 'Liga também o pixel no navegador (opcional; o servidor já manda).', 'Sem passo na Meta. Use se quiser os dois caminhos com deduplicação.'],
  ['META_PUBLICO_CLIENTES, META_PUBLICO_QUALIFICADOS, META_PUBLICO_LEADS', 'IDs dos públicos personalizados (opcional).', `${AJ_L('https://adsmanager.facebook.com/adsmanager/audiences', 'Públicos')} > Criar público > Público personalizado > Lista de clientes > crie vazio > o ID aparece na lista de públicos.`],
  ['GOOGLE_ADS_TAG_ID', 'Tag do Google Ads no navegador (AW-número).', `${AJ_L('https://ads.google.com/aw/conversions', 'Google Ads > Metas > Conversões')} > Resumo > abra a conversão do site > "Configurar tag" > "Instalar você mesmo" > o AW-... do código.`],
  ['GOOGLE_ADS_ROTULO_LEAD', 'Rótulo da conversão Lead no navegador.', 'Mesma tela da tag: no trecho send_to "AW-123/abcDEF", o rótulo é o que vem depois da barra.'],
  ['GOOGLE_ADS_CLIENTE_ID', 'Número da conta do Google Ads (sem traços).', 'Canto de cima, à direita, no Google Ads: 123-456-7890. Cole sem os traços.'],
  ['GOOGLE_ADS_LOGIN_CLIENTE_ID', 'Conta de administrador (MCC), se a conta for gerida por uma.', 'Mesmo lugar, mas da conta de administrador. Sem MCC, deixe vazio.'],
  ['GOOGLE_ADS_DEV_TOKEN', 'Token de desenvolvedor da API (22 letras e números).', `${AJ_L('https://ads.google.com/aw/apicenter', 'Central de API')} da conta de administrador > Token de desenvolvedor. Precisa pedir acesso.`],
  ['GOOGLE_ADS_OAUTH_CLIENT_ID, GOOGLE_ADS_OAUTH_SECRET, GOOGLE_ADS_OAUTH_REFRESH', 'Login da API (OAuth).', `${AJ_L('https://console.cloud.google.com/apis/credentials', 'Google Cloud > Credenciais')} > Criar ID do cliente OAuth (app para computador) > gere o refresh token com a conta que acessa o Google Ads.`],
  ['GOOGLE_ADS_ACAO_LEAD, GOOGLE_ADS_ACAO_QUALIFICADO, GOOGLE_ADS_ACAO_CLIENTE', 'ID de cada ação de conversão.', 'Google Ads > Conversões > crie "Lead MeuZapi", "Lead qualificado MeuZapi" e "Cliente MeuZapi" (origem: importação, cliques) > abra cada uma > o número ctId= no endereço.'],
  ['GOOGLE_ADS_NOME_LEAD, _QUALIFICADO, _CLIENTE', 'Nome exato da conversão (usado no CSV manual).', 'Opcional. Só se o nome no Google Ads for diferente do padrão.'],
  ['INFRA_KEY', 'Chave do reenvio automático da fila (VPS a cada 10 min).', 'Já existe para os lembretes. Sem ela, evento que falhou não é reenviado.'],
  ['PONTE_DESLIGADA=1', 'Botão de emergência: desliga tudo na hora.', 'Use se algo sair errado. Os eventos voltam a ficar só em simulação.'],
  ['ajuste vendas_academia_id', 'Qual conta do painel é o WhatsApp de vendas da MeuZapi (qualificação automática).', 'Não é variável da Vercel: é um ajuste no banco, depois da migração 2026-12-31-qualificacao.sql.'],
];

const AJ_FAIXA = [
  'Davi aplica as migrações db/migracoes/2026-12-31-rastreamento.sql e depois 2026-12-31-qualificacao.sql.',
  'Jurídico dá o ok na Política. Coloque PONTE_POLITICA_OK=1.',
  'Meta: META_PIXEL_ID, META_CAPI_TOKEN e META_TEST_EVENT_CODE. Publique de novo na Vercel.',
  'Abra /solicitar em modo teste, aceite cookies, envie. Confira em "Testar eventos" e aqui em "Últimos eventos" (situação: enviado).',
  'Deu certo: tire o META_TEST_EVENT_CODE.',
  'Google: crie as 3 conversões, coloque GOOGLE_ADS_TAG_ID, GOOGLE_ADS_ROTULO_LEAD e os GOOGLE_ADS_ACAO_*. Até ter a API, suba o CSV daqui (botão Exportar) toda semana.',
  'Google API (opcional): token de desenvolvedor e OAuth. Antes, confira se o Google pede a Data Manager API para conta nova.',
  'Confira INFRA_KEY e o reenvio da VPS.',
  'Opcional: públicos (META_PUBLICO_*) e o ajuste vendas_academia_id para o assistente qualificar sozinho.',
];

const AJ_ATALHOS = [
  ['https://business.facebook.com/events_manager2/', 'Gerenciador de Eventos (Meta)', 'ver eventos, qualidade e configurações'],
  ['https://business.facebook.com/events_manager2/list/', 'Testar eventos (Meta)', 'escolha o conjunto de dados > aba "Testar eventos"'],
  ['https://business.facebook.com/events_manager2/list/', 'Diagnóstico (Meta)', 'conjunto de dados > aba "Diagnóstico": alertas de evento repetido ou sem correspondência'],
  ['https://adsmanager.facebook.com/adsmanager/audiences', 'Públicos (Meta)', 'personalizado, semelhante e exclusão'],
  ['https://business.facebook.com/settings', 'Configurações do negócio (Meta)', 'contas, pixel, pessoas e parceiros'],
  ['https://ads.google.com/aw/conversions', 'Conversões (Google Ads)', 'criar ação, ver status "Registrando conversões"'],
  ['https://ads.google.com/aw/conversions/uploads', 'Uploads de conversão (Google Ads)', 'subir o CSV de conversões offline'],
  ['https://ads.google.com/aw/audiences/management', 'Gerenciador de públicos (Google Ads)', 'listas de clientes (Customer Match)'],
  ['https://tagassistant.google.com/', 'Tag Assistant (Google)', 'ver se a tag AW dispara no site'],
];

// Padrão de link do painel espelho (seção 2 e 6.4 da espec): Campanha = utm_campaign, Público = utm_term, Anúncio = utm_content, IDs pela junção com a API
const AJ_UTMS = [
  ['Anúncio da Meta (Facebook e Instagram)', 'utm_source=facebook&utm_medium=paid&utm_campaign={{campaign.name}}&utm_term={{adset.name}}&utm_content={{ad.name}}&utm_id={{campaign.id}}&mz_cj={{adset.id}}&mz_an={{ad.id}}', 'Cole uma vez em "Parâmetros de URL" do anúncio (dá para editar vários de uma vez). A Meta troca o que está entre chaves. Nome: minúsculo, sem acento, hífen, até 40 letras.'],
  ['Anúncio do Google', 'utm_source=google&utm_medium=cpc&utm_campaign=NOME-DA-CAMPANHA&utm_id={campaignid}&utm_term={adgroupid}&utm_content={creative}&mz_kw={keyword}&mz_rede={network}', 'No "Sufixo do URL final" da campanha: troque NOME-DA-CAMPANHA pelo nome fixo (ex.: 202601-pesquisa-sistema-academia). Deixe a codificação automática (gclid) ligada.'],
  ['DM por palavra-chave (orgânico)', 'utm_source=instagram&utm_medium=dm&utm_campaign=organico-AAAAMM&utm_content=NOME-DO-REEL', 'Link enviado na DM. NOME-DO-REEL = o mesmo nome do Reel na aba Orgânico (ex.: reel-turma15h).'],
  ['Link da bio do Instagram', 'utm_source=instagram&utm_medium=bio&utm_campaign=perfil', 'Link fixo do perfil.'],
  ['Story', 'utm_source=instagram&utm_medium=story&utm_campaign=organico-AAAAMM&utm_content=NOME-DO-STORY', 'Link no adesivo do story.'],
  ['Status ou lista do WhatsApp', 'utm_source=whatsapp&utm_medium=status&utm_campaign=status-NOME', 'Para saber se o status trouxe pedido.'],
];

const AJ_CHECK = [
  'Dia 1: "Testar eventos" mostra PageView, ViewContent e Lead do teste. Se o pixel do navegador estiver ligado, o Lead aparece uma vez só (deduplicado).',
  'Dia 1: aqui em "Últimos eventos" a situação é "enviado" e a resposta não tem erro.',
  'Dia 1: Diagnóstico da Meta sem alerta vermelho.',
  'Dia 2: Tag Assistant mostra a tag AW no site; a conversão Lead no Google Ads sai de "Inativa".',
  'Dia 3: Qualidade da correspondência (Event Match Quality) do Lead em "Boa" ou melhor. Baixa? veja "Problemas comuns".',
  'Dia 3 a 7: marcar os qualificados (ou deixar o assistente marcar) e ver LeadQualificado chegar na Meta.',
  'Dia 7: tirar o META_TEST_EVENT_CODE; subir o CSV no Google se a API não estiver ligada; criar na Meta a conversão personalizada baseada em LeadQualificado.',
];

const AJ_PROBLEMAS = [
  ['Nada aparece em "Testar eventos"', 'Código de teste errado ou vencido; faixa ainda "aguardando jurídico"; você não aceitou os cookies no aviso.', 'Confira os cartões no topo da aba "Ponte e listas" e a tabela "Para tirar a faixa". Abra /solicitar em modo teste e aceite.'],
  ['Evento aparece duas vezes', 'Navegador e servidor com event_id diferente.', 'Nosso código usa o mesmo id nos dois. Se aparecer, algum pixel antigo foi colado no site: remova.'],
  ['Qualidade da correspondência baixa', 'Poucos leads marcaram a caixa opcional do pedido; visitante sem clique de anúncio (sem fbc).', 'Normal no começo. Veja a tabela "Qualidade do sinal" em "Ponte e listas". Nunca force a caixa: ela é opcional por lei.'],
  ['Google recusa conversão', 'Clique com mais de 90 dias; nome da conversão diferente; conta errada (MCC).', 'Confira GOOGLE_ADS_NOME_* igual ao nome no Google Ads e o GOOGLE_ADS_LOGIN_CLIENTE_ID.'],
  ['Evento com situação "erro"', 'Token vencido ou sem permissão.', 'Veja a coluna Resposta. Gere novo token e troque na Vercel.'],
  ['Evento "descartado"', 'Falhou 5 vezes seguidas.', 'Veja a Resposta, corrija a causa. O evento não volta sozinho.'],
  ['"não sairia: sem aceite"', 'A pessoa não aceitou cookies de anúncios nem marcou a caixa do pedido.', 'Está certo assim. Nada sai dessa pessoa.'],
  ['Lead qualificado não sai', 'Sem aceite; admin desfez; migração de qualificação não aplicada; vendas_academia_id não definido.', 'Desfazer não reenvia. Marcar de novo também não reenvia (mesmo event_id).'],
  ['Cliente (Purchase) não sai', 'Falta o valor final no pedido.', 'Digite o valor final e ponha a situação em "Fechou".'],
  ['Campanha presa em "Aprendizado"', 'Poucas conversões por semana no evento escolhido.', 'Otimize por Lead até ter cerca de 50 qualificados por semana; depois troque para LeadQualificado.'],
  ['Aviso de cookies não aparece', 'Nenhum ID configurado ou faixa desligada.', 'É o esperado antes de tirar a faixa.'],
];

function rtAjuda() {
  const passo = (t) => `<li>${t}</li>`;
  return `<div class="folha" style="max-width:none"><h3 style="margin-top:0">Pra que serve</h3>
    <p>A Meta e o Google escolhem para quem mostrar o anúncio olhando quem fez o que depois do clique. Se eles só sabem "alguém preencheu um formulário", trazem mais gente que preenche formulário, inclusive curioso.
    Esta ponte conta para eles quem virou <b>lead qualificado</b> e quem virou <b>cliente, com o valor</b>. Com isso o algoritmo procura mais donos de academia parecidos com os que fecharam.</p>
    <p class="suave peq-txt">Só sai dado de quem aceitou: cookies de anúncios no aviso (só códigos do navegador) ou a caixa opcional do pedido (e-mail, WhatsApp, nome e cidade em código, nunca em texto).</p></div>
  ${AJ_SEC('Como funciona o caminho', `<ol class="peq-txt">${[
    'A pessoa vê o anúncio e clica. O link chega com uma marca do clique: fbclid (Meta) ou gclid (Google).',
    'Ela chega no site. Se aceitar os cookies de anúncios, nosso próprio servidor grava cookies do nosso domínio (_fbp, _fbc, mz_id).',
    'Enquanto navega, o site manda eventos para o nosso servidor (PageView, VisitaEngajada, Contact...).',
    'Ela envia o pedido em /solicitar: vira o evento Lead, com a origem guardada (campanha, anúncio, clique).',
    'A conversa segue no WhatsApp. Quando fica claro que é dono ou gestor, com cidade, tamanho e interesse real, vira LeadQualificado (pelo admin ou pelo assistente).',
    'Fechou: o admin põe o valor final e vira Purchase (cliente).',
    'Cada etapa volta para a Meta (Conversions API) e para o Google (conversão offline) ligada ao clique original. O algoritmo aprende com isso.',
  ].map(passo).join('')}</ol>`, true)}
  ${AJ_SEC('Do básico ao avançado', `<dl class="peq-txt">
    <dt><b>Pixel</b></dt><dd>Código da Meta no navegador. Ad blocker e Safari cortam parte dele. Aqui ele é opcional.</dd>
    <dt><b>CAPI (Conversions API) no servidor</b></dt><dd>Nosso servidor manda o evento direto para a Meta. Não depende do navegador e permite mandar etapas que acontecem fora do site (qualificado, cliente).</dd>
    <dt><b>Deduplicação (event_id)</b></dt><dd>Se o mesmo evento chega pelo pixel e pelo servidor com o mesmo event_id em até 48 h, a Meta conta uma vez só. No Google o mesmo papel é do order_id.</dd>
    <dt><b>Cookies primários</b></dt><dd>Cookies gravados pelo nosso próprio domínio duram mais no Safari do que cookies de terceiros. É o mesmo efeito de ferramentas pagas de "cookie keeper", sem custo.</dd>
    <dt><b>Event Match Quality (qualidade da correspondência)</b></dt><dd>Nota de 0 a 10 que a Meta dá para cada evento: quanto ela consegue achar a pessoa. Sobe com e-mail, telefone, fbc e fbp em código.</dd>
    <dt><b>Conversão offline</b></dt><dd>Etapa que acontece fora do site (WhatsApp, venda). É o sinal mais valioso porque mostra resultado de verdade.</dd>
    <dt><b>Públicos semelhantes e exclusão</b></dt><dd>Com a lista de clientes, a Meta acha pessoas parecidas (semelhante). Precisa de pelo menos 100 pessoas na origem. A lista de clientes também serve para não gastar anúncio com quem já é cliente (exclusão).</dd>
    <dt><b>Consent Mode v2 (Google)</b></dt><dd>Antes do aceite, tudo começa negado. Só depois do aceite a tag libera anúncios. Na conversão offline mandamos ad_user_data honesto: concedido só se a pessoa aceitou.</dd>
    <dt><b>Fase de aprendizado</b></dt><dd>Quando a campanha começa ou muda muito, o algoritmo testa. Na Meta sai do aprendizado com cerca de 50 eventos de otimização em 7 dias. No Google, o status de aprendizado dura até 7 dias. Evite mexer na campanha nesse período.</dd>
  </dl>`)}
  ${AJ_SEC('Todos os eventos que enviamos', AJ_T(['Nome nosso', 'Nome na Meta', 'Nome no Google', 'Quando dispara', 'Para que o algoritmo usa'], AJ_EVENTOS.map((l) => l.map(esc)))
    + '<p class="suave peq-txt">Na Meta, evento personalizado (VisitaEngajada, IniciouFormulario, LeadQualificado) só vira objetivo de campanha depois de criar uma conversão personalizada baseada nele.</p>')}
  ${AJ_SEC('Códigos e variáveis (onde achar cada um)', AJ_T(['Variável (na Vercel)', 'O que é', 'Onde achar'], AJ_VARS.map(([v, o, a]) => [`<code>${esc(v)}</code>`, esc(o), a]))
    + `<h4>Ordem para tirar a faixa</h4><ol class="peq-txt">${AJ_FAIXA.map((t) => passo(esc(t))).join('')}</ol>`)}
  ${AJ_SEC('Atalhos', AJ_T(['Link', 'Para que'], AJ_ATALHOS.map(([u, n, d]) => [AJ_L(u, esc(n)), esc(d)])))}
  ${AJ_SEC('Links com UTM prontos', `${AJ_T(['Onde usar', 'Parâmetros', 'Como', ''], AJ_UTMS.map(([n, p, c], i) => [esc(n), `<code style="word-break:break-all">${esc(p)}</code>`, esc(c), `<button class="btn neutro peq" data-aj-copiar="${i}">Copiar</button>`]))}
    <h4>Gerador de link</h4>
    <div class="linha" style="flex-wrap:wrap;align-items:flex-end">
      <label class="campo"><span>Página</span><select id="aj-pagina"><option value="/">Início</option><option value="/solicitar">/solicitar</option></select></label>
      <label class="campo"><span>Origem (utm_source)</span><select id="aj-origem"><option>instagram</option><option>facebook</option><option>google</option><option>whatsapp</option><option>email</option><option>parceiro</option></select></label>
      <label class="campo"><span>Meio (utm_medium)</span><select id="aj-meio"><option>dm</option><option>bio</option><option>story</option><option>status</option><option>paid</option><option>cpc</option><option>email</option><option>indicacao</option><option>social</option></select></label>
      <label class="campo"><span>Campanha (utm_campaign)</span><input id="aj-campanha" maxlength="60" placeholder="ex.: 202601-leads-donos"></label>
      <label class="campo"><span>Público (utm_term, opcional)</span><input id="aj-termo" maxlength="60" placeholder="ex.: donos-30a55-reels"></label>
      <label class="campo"><span>Anúncio ou Reel (utm_content, opcional)</span><input id="aj-conteudo" maxlength="60" placeholder="ex.: reel-turma15h-v1"></label>
    </div>
    <p><code id="aj-link" style="word-break:break-all"></code></p>
    <p><button class="btn peq" id="aj-copiar-link">Copiar link</button></p>`)}
  ${AJ_SEC('Checklist da primeira semana', `<ol class="peq-txt">${AJ_CHECK.map((t) => passo(esc(t))).join('')}</ol>`)}
  ${AJ_SEC('Problemas comuns e como resolver', AJ_T(['Sintoma', 'Causa provável', 'O que fazer'], AJ_PROBLEMAS.map((l) => l.map(esc))))}`;
}

// Só letras sem acento, números, - e _ (o mesmo texto vira a mesma campanha no relatório); até 40, limite da captura
const ajLimpo = (v) => String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, '-').replace(/[^a-z0-9_-]/g, '').slice(0, 40);
function ajMontarLink(o) {
  const q = new URLSearchParams({ utm_source: ajLimpo(o.origem), utm_medium: ajLimpo(o.meio), utm_campaign: ajLimpo(o.campanha) || 'sem-nome' });
  if (ajLimpo(o.termo)) q.set('utm_term', ajLimpo(o.termo));
  if (ajLimpo(o.conteudo)) q.set('utm_content', ajLimpo(o.conteudo));
  return `${o.base}${o.pagina === '/solicitar' ? '/solicitar' : '/'}?${q}`;
}

function rtLigarAjuda(C) {
  $$('[data-aj-copiar]', C).forEach((b) => { b.onclick = () => { copiar(AJ_UTMS[Number(b.dataset.ajCopiar)][1]); toast('Parâmetros copiados'); }; });
  const ler = () => ({ base: location.origin, pagina: $('#aj-pagina', C).value, origem: $('#aj-origem', C).value, meio: $('#aj-meio', C).value, campanha: $('#aj-campanha', C).value, termo: $('#aj-termo', C).value, conteudo: $('#aj-conteudo', C).value });
  const atualizar = () => { $('#aj-link', C).textContent = ajMontarLink(ler()); };
  $$('#aj-pagina, #aj-origem, #aj-meio, #aj-campanha, #aj-termo, #aj-conteudo', C).forEach((e) => { e.oninput = atualizar; e.onchange = atualizar; });
  $('#aj-copiar-link', C).onclick = () => { copiar($('#aj-link', C).textContent); toast('Link copiado'); };
  atualizar();
}

if (typeof module !== 'undefined') module.exports = { ajMontarLink, ajLimpo, AJ_EVENTOS, AJ_VARS, AJ_UTMS }; // testes (node)
