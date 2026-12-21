// Login (Supabase) + sincronização do progresso do curso na nuvem.
(function () {
  const CHAVE = 'cursoSql';
  const sb = supabase.createClient(window.SUPABASE_URL, window.SUPABASE_KEY);
  let usuario = null, timer = null;
  const setOrig = Storage.prototype.setItem;

  const tela = document.createElement('div');
  tela.style.cssText = 'position:fixed;inset:0;background:#0f1420;display:flex;align-items:center;justify-content:center;z-index:99;font-family:sans-serif';
  tela.innerHTML = `<form style="background:#1a2133;padding:28px;border-radius:14px;width:300px;color:#fff;display:grid;gap:10px">
    <h2 style="margin:0">🗄 Curso de SQL</h2>
    <input id="nvEmail" type="email" placeholder="E-mail" required style="padding:10px;border-radius:8px;border:0">
    <input id="nvSenha" type="password" placeholder="Senha (mín. 6)" required minlength="6" style="padding:10px;border-radius:8px;border:0">
    <button id="nvEntrar" style="padding:10px;border:0;border-radius:8px;background:#58cc02;color:#fff;font-weight:bold">Entrar</button>
    <button id="nvCriar" type="button" style="padding:10px;border:0;border-radius:8px;background:#2b3550;color:#fff">Criar conta</button>
    <div id="nvMsg" style="font-size:13px;min-height:16px;color:#ffb4b4"></div></form>`;
  const msg = t => tela.querySelector('#nvMsg').textContent = t;
  const cred = () => ({ email: tela.querySelector('#nvEmail').value.trim(), password: tela.querySelector('#nvSenha').value });

  // tutor online: chama a função "tutor" do Supabase (a chave da IA fica escondida lá)
  window.chamarTutor = async corpo => {
    const { data, error } = await sb.functions.invoke('tutor', { body: corpo });
    if (error) return { ok: false, erro: 'O tutor online não respondeu (' + (error.message || error) + ').' };
    return data;
  };

  async function enviar() {
    if (!usuario) return;
    const dados = JSON.parse(localStorage.getItem(CHAVE) || '{}');
    await sb.from('progresso').upsert({ user_id: usuario.id, dados, atualizado: new Date().toISOString() });
  }

  async function iniciar(user) {
    usuario = user;
    const { data } = await sb.from('progresso').select('dados').eq('user_id', user.id).maybeSingle();
    const local = JSON.parse(localStorage.getItem(CHAVE) || '{}');
    if (data && (data.dados.xp || 0) >= (local.xp || 0)) setOrig.call(localStorage, CHAVE, JSON.stringify(data.dados));
    else if (local.xp) await enviar();
    Storage.prototype.setItem = function (k, v) {
      setOrig.call(this, k, v);
      if (k === CHAVE) { clearTimeout(timer); timer = setTimeout(enviar, 1500); }
    };
    tela.remove();
    const s = document.createElement('script'); s.src = 'curso.js'; document.body.appendChild(s);
    const sair = document.createElement('a');
    sair.href = '#'; sair.textContent = '⎋'; sair.title = 'Sair';
    sair.onclick = async () => { await enviar(); await sb.auth.signOut(); localStorage.removeItem(CHAVE); location.reload(); };
    document.getElementById('placar').appendChild(sair);
  }

  tela.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const { data, error } = await sb.auth.signInWithPassword(cred());
    if (error) return msg('E-mail ou senha incorretos.');
    iniciar(data.user);
  };
  tela.querySelector('#nvCriar').onclick = async () => {
    const c = cred();
    if (!c.email || c.password.length < 6) return msg('Preencha o e-mail e uma senha de pelo menos 6 caracteres.');
    const { data, error } = await sb.auth.signUp(c);
    if (error) return msg(error.message);
    if (data.session) iniciar(data.user); else msg('Conta criada. Confirme o e-mail e entre.');
  };

  document.addEventListener('DOMContentLoaded', async () => {
    document.body.appendChild(tela);
    const { data } = await sb.auth.getSession();
    if (data.session) iniciar(data.session.user);
  });
})();
