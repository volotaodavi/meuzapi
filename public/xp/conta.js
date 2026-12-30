// Gymates: excluir a própria conta (Configurações). Usa folha, api, toast e $ do xp.js.
function excluirConta() {
  const f = folha(`<h2>Excluir minha conta</h2>
    <p style="margin:0">Isto apaga para sempre, sem como desfazer:</p>
    <ul style="margin:0;padding-left:20px;color:var(--suave);font-size:14px;line-height:1.5">
      <li>seu perfil, foto, nome e @</li>
      <li>treinos, séries, alimentação, metas e XP</li>
      <li>posts, fotos, comentários, curtidas e mensagens</li>
      <li>clubes, ligas, duelos, seguidores e notificações</li>
      <li>login rápido e avisos no celular</li>
    </ul>
    <p style="margin:0;font-size:14px;color:var(--suave)">Seu cadastro na academia (matrícula, plano) não muda; isso é com a recepção.</p>
    <div class="campo"><label for="ex-senha">Digite sua senha para confirmar</label><input id="ex-senha" type="password" autocomplete="current-password"></div>
    <button class="btn total" id="ex-ok" style="background:var(--perigo);color:#fff">Excluir minha conta para sempre</button>
    <button class="btn sec total" id="ex-nao">Cancelar</button>`);
  $('#ex-nao', f).onclick = () => f.remove();
  $('#ex-ok', f).onclick = async (e) => {
    const senha = $('#ex-senha', f).value;
    if (!senha) return toast('Digite sua senha');
    e.target.disabled = true;
    try {
      await api('/api/xp/eu/excluir', { method: 'POST', body: { senha } });
      // Tira o aviso deste aparelho e o "Continuar como..." (o servidor já apagou a inscrição)
      await navigator.serviceWorker?.getRegistration?.().then((r) => r?.pushManager.getSubscription()).then((s) => s?.unsubscribe()).catch(() => 0);
      if (typeof ACESSO !== 'undefined') ACESSO.esquecer();
      location.replace('/xp/entrar?excluida=1');
    } catch (err) { toast(err.message); e.target.disabled = false; }
  };
}
