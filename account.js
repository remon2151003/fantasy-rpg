/* 名前＋パスワード方式のアカウント管理。Supabase AuthとDatabaseを利用します。 */
(() => {
  const config = window.SUPABASE_CONFIG || {};
  const configured = config.url && config.anonKey && !config.url.includes('YOUR-PROJECT') && !config.anonKey.includes('YOUR_SUPABASE');
  const gate = document.getElementById('accountGate');
  const status = document.getElementById('accountStatus');
  const form = document.getElementById('accountForm');
  const username = document.getElementById('accountName');
  const password = document.getElementById('accountPassword');
  const recovery = document.getElementById('recoveryCode');
  const recoveryWrap = document.getElementById('recoveryWrap');
  const modeButtons = [...document.querySelectorAll('[data-account-mode]')];
  let mode = 'login';
  let supabase = null;
  let session = null;
  let saveQueue = Promise.resolve();

  function message(text, error=false) {
    status.textContent = text;
    status.classList.toggle('error', error);
  }
  function normalizedName(value) { return value.trim().normalize('NFKC').toLowerCase(); }
  async function fakeEmail(value) { const bytes = new TextEncoder().encode(normalizedName(value)); const digest = await crypto.subtle.digest('SHA-256', bytes); const hex = [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2,'0')).join(''); return 'u-' + hex + '@players.rpg.invalid'; }
  async function sha256(value) {
    const bytes = new TextEncoder().encode(value);
    const hash = await crypto.subtle.digest('SHA-256', bytes);
    return [...new Uint8Array(hash)].map(x => x.toString(16).padStart(2,'0')).join('');
  }
  function makeRecoveryCode() {
    const bytes = crypto.getRandomValues(new Uint8Array(12));
    return [...bytes].map(x => x.toString(16).padStart(2,'0')).join('').toUpperCase();
  }
  function showMode(next) {
    mode = next;
    modeButtons.forEach(b => b.classList.toggle('active', b.dataset.accountMode === mode));
    recoveryWrap.hidden = mode !== 'recover';
    document.getElementById('accountSubmit').textContent = mode === 'register' ? 'アカウントを登録' : mode === 'recover' ? 'パスワードを再設定' : 'ログイン';
    document.getElementById('accountIntro').textContent = mode === 'register' ? '新しい冒険者アカウントを作成します。' : mode === 'recover' ? '登録時に発行された復旧コードを入力してください。' : '登録済みの名前とパスワードでログインします。';
    message('');
  }
  async function loadGameScript() {
    gate.hidden = true;
    document.body.classList.remove('account-locked');
    const script = document.createElement('script');
    script.src = 'script.js';
    script.onload = () => window.dispatchEvent(new Event('rpg-account-ready'));
    script.onerror = () => message('ゲーム本体 script.js を読み込めませんでした。', true);
    document.body.appendChild(script);
  }
  async function loadCloudSave() {
    const { data, error } = await supabase.from('player_saves').select('save_data').eq('user_id', session.user.id).maybeSingle();
    if (error) throw error;
    if (data && data.save_data) localStorage.setItem('ffrpg_save', JSON.stringify(data.save_data));
    else localStorage.removeItem('ffrpg_save');
  }
  async function syncPlayerProfile(name) {
    const cleanName = String(name || '').trim();
    if (!session || !cleanName) return;
    window.rpgPlayerName = cleanName;
    localStorage.setItem('ffrpg_username', cleanName);
    const { error } = await supabase.from('player_public_profiles').upsert({ user_id: session.user.id, username: cleanName }, { onConflict: 'user_id' });
    if (error) console.warn('公開プロフィールの保存に失敗しました:', error.message);
  }
  async function login(name, pass) {
    const { data, error } = await supabase.auth.signInWithPassword({ email: await fakeEmail(name), password: pass });
    if (error) throw new Error('名前またはパスワードが正しくありません。');
    session = data.session;
    await syncPlayerProfile(name);
    await loadCloudSave();
    await loadGameScript();
  }
  async function register(name, pass) {
    const code = makeRecoveryCode();
    const recoveryHash = await sha256(code);
    const { error } = await supabase.functions.invoke('register-player', { body: { username: normalizedName(name), password: pass, recovery_hash: recoveryHash } });
    if (error) throw new Error(error.message || '登録に失敗しました。');
    const { error: loginError } = await supabase.auth.signInWithPassword({ email: await fakeEmail(name), password: pass });
    if (loginError) throw loginError;
    session = (await supabase.auth.getSession()).data.session;
    await syncPlayerProfile(name);
    document.getElementById('recoveryCodeValue').textContent = code;
    document.getElementById('recoveryNotice').hidden = false;
    message('登録しました。復旧コードを必ず控えてください。');
    document.getElementById('recoveryAcknowledge').hidden = false;
  }
  async function resetPassword(name, pass, code) {
    const { error } = await supabase.functions.invoke('reset-player-password', { body: { username: normalizedName(name), new_password: pass, recovery_hash: await sha256(code.replace(/\s/g,'')) } });
    if (error) throw new Error('復旧コードを確認できませんでした。');
    showMode('login');
    message('パスワードを再設定しました。新しいパスワードでログインしてください。');
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const name = username.value.trim();
    const pass = password.value;
    if (!/^[\p{L}\p{N}_-]{3,20}$/u.test(name)) return message('名前は3〜20文字。文字・数字・_・- が使えます。', true);
    if (pass.length < 10) return message('パスワードは10文字以上にしてください。', true);
    const button = document.getElementById('accountSubmit');
    button.disabled = true;
    try {
      if (mode === 'register') await register(name, pass);
      else if (mode === 'recover') {
        if (!recovery.value.trim()) throw new Error('復旧コードを入力してください。');
        await resetPassword(name, pass, recovery.value.trim());
      } else await login(name, pass);
    } catch (error) { message(error.message || '処理に失敗しました。', true); }
    finally { button.disabled = false; }
  });
  modeButtons.forEach(b => b.addEventListener('click', () => showMode(b.dataset.accountMode)));
  document.getElementById('recoveryAcknowledge').addEventListener('click', async () => {
    document.getElementById('recoveryNotice').hidden = true;
    document.getElementById('recoveryAcknowledge').hidden = true;
    await loadCloudSave();
    await loadGameScript();
  });
  const legacyLogoutButton = document.getElementById('logoutButton');
  if (legacyLogoutButton) legacyLogoutButton.addEventListener('click', async () => {
    if (!confirm('ログアウトしますか？最新のセーブを保存してからログアウトします。')) return;
    await saveQueue;
    await supabase.auth.signOut();
    location.reload();
  });
 window.cloudSave = function(state) {
  if (!session || !supabase) return Promise.resolve();

  let indicator = document.getElementById('cloudSaveStatus');

  if (!indicator) {
    indicator = document.createElement('div');
    indicator.id = 'cloudSaveStatus';
    indicator.style.cssText = `
      position:fixed;
      right:12px;
      bottom:90px;
      z-index:1000;
      padding:9px 13px;
      border-radius:9px;
      background:#243247;
      color:white;
      font-size:12px;
      box-shadow:0 2px 8px #0003;
    `;
    document.body.appendChild(indicator);
  }

  const snapshot = JSON.parse(JSON.stringify(state));

  indicator.textContent = '保存中...';

  saveQueue = saveQueue.then(async () => {
    const { error } = await supabase
      .from('player_saves')
      .upsert({
        user_id: session.user.id,
        save_data: snapshot,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id'
      });

    if (error) throw error;

    indicator.textContent = '✓ オンライン保存完了';
    indicator.style.background = '#27845c';

  }).catch(error => {
    console.error('オンラインセーブ失敗:', error);

    indicator.textContent = '保存失敗: ' + error.message;
    indicator.style.background = '#c34242';
  });

  return saveQueue;
};
  if (!configured || !window.supabase?.createClient) {
    message('Supabaseの設定がまだ完了していません。READMEの手順でプロジェクト設定を入力してください。', true);
    gate.hidden = false;
    document.body.classList.add('account-locked');
    form.querySelectorAll('input,button').forEach(el => el.disabled = true);
    return;
  }
  supabase = window.supabase.createClient(config.url, config.anonKey);
  window.rpgSupabase = supabase;
  window.rpgSecureApi = async function(body) {
    const { data, error } = await supabase.functions.invoke('rpg-secure', { body });
    if (error) throw new Error(data?.error || error.message || 'サーバー処理に失敗しました。');
    if (data?.error) throw new Error(data.error);
    return data;
  };
  (async () => {
    const { data } = await supabase.auth.getSession();
    session = data.session;
    if (session) {
      try {
        const { data: profile } = await supabase.from('player_public_profiles').select('username').eq('user_id', session.user.id).maybeSingle();
        if (profile?.username) { window.rpgPlayerName = profile.username; localStorage.setItem('ffrpg_username', profile.username); }
        await loadCloudSave(); await loadGameScript();
      }
      catch (error) { message('オンラインセーブを読み込めませんでした。通信状態を確認してください。', true); gate.hidden = false; document.body.classList.add('account-locked'); }
    } else {
      gate.hidden = false;
      document.body.classList.add('account-locked');
    }
  })();
})();
