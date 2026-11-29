(function () {
  const { api, esc } = window.VG, { veil, unveil } = window.Shield, $ = s => document.querySelector(s);
  const RE = /\[(?:SECRET|EMAIL|WALLET|CARD|PHONE)_\d+\]/g;
  let history = [], busy = false;                       // history holds veiled text only; real values stay in `swaps`
  let swaps = new Map();
  const store = { get() { try { return JSON.parse(sessionStorage.getItem('vg-session')); } catch (e) { return null; } }, set(v) { try { v ? sessionStorage.setItem('vg-session', JSON.stringify(v)) : sessionStorage.removeItem('vg-session'); } catch (e) {} } };
  let session = store.get();

  /* one swap table for the whole chat, so [EMAIL_1] means the same address in every turn */
  function veilTurn(text) {
    const parts = history.filter(m => m.raw !== undefined).map(m => m.raw);
    const SEP = '\n␞\n', all = veil([...parts, text].join(SEP));
    return { sent: all.text.split(SEP).pop(), map: all.map };
  }
  const marked = (s, cls) => esc(s).replace(RE, m => `<mark${cls}>${m}</mark>`);
  const restored = (s, map) => esc(s).replace(RE, m => map.has(m) ? `<mark class="back">${esc(map.get(m))}</mark>` : m);

  function preview() {
    const t = $('#q').value, box = $('#pre');
    if (!t.trim()) { box.innerHTML = '<span class="found">What will be sent appears here as you type.</span>'; return; }
    const v = veilTurn(t);
    box.innerHTML = '<b>Exactly this will be sent</b>' + marked(v.sent, '');
  }
  function bubble(cls, html) { const d = document.createElement('div'); d.className = 'msg ' + cls; d.innerHTML = html; $('#log').append(d); d.scrollIntoView({ block: 'nearest' }); return d; }

  async function send() {
    const text = $('#q').value.trim(); if (!text || busy) return;
    const v = veilTurn(text);
    const turns = [...history.slice(-6).map(m => ({ role: m.role, content: m.sent })), { role: 'user', content: v.sent }];
    busy = true; $('#send').disabled = true;
    const mine = bubble('you', '<b>You</b>' + esc(text)), wait = bubble('ai', '<b>Veilgecko</b><span class="found">Asking with veiled text…</span>');
    try {
      const r = await api('/api/ask', { messages: turns }, session?.token);
      swaps = v.map;
      let back = r.reply; for (const v2 of veil(r.reply).map.values()) back = back.split(v2).join('(removed)');   // details the model made up are not sent back
      history.push({ role: 'user', raw: text, sent: v.sent }, { role: 'assistant', sent: back });
      const kept = [...v.map.keys()].length;
      wait.innerHTML = '<b>Veilgecko · ' + esc(r.model) + '</b>' + restored(r.reply, v.map) +
        '<details><summary>Record: what left your browser</summary><pre>' + marked(JSON.stringify({ messages: turns }, null, 2), '') + '</pre><p>' + kept + ' real value' + (kept === 1 ? '' : 's') + ' held in this tab. The reply as received: ' + marked(r.reply, '') + '</p></details>';
      $('#q').value = ''; preview(); meter(r.quota);
    } catch (e) {
      mine.remove(); wait.innerHTML = '<b>Not sent to the model</b>' + esc(e.message);
      if (e.status === 401) { session = null; store.set(null); account(); }
    }
    busy = false; $('#send').disabled = false;
  }

  const meter = q => { $('#meter').textContent = q ? `${q.used} of ${q.limit} asks used today · ${q.tier}` : ''; };
  async function account() {
    $('#who').textContent = session ? session.address.slice(0, 6) + '…' + session.address.slice(-4) : 'Visitor';
    $('#signin').textContent = session ? 'Sign out' : 'Sign in with wallet';
    try {
      const me = await api('/api/me', null, session?.token); meter(me.quota);
      $('#plan').innerHTML = me.plan ? `Balance read on-chain: <b>${esc(me.plan.balance)}</b> $VGECKO${me.plan.block ? ' at block ' + esc(me.plan.block) : ''}. ${esc(me.plan.note || '')}` + (me.plan.call ? `<details><summary>The call behind this balance</summary><pre>${esc(JSON.stringify({ ...me.plan.call, block: me.plan.block, rpc: me.plan.rpc }, null, 2))}</pre></details>` : '') : 'Signing in is optional. It lets the server read your token balance.';
    } catch (e) {
      if (e.status === 401) { session = null; store.set(null); return account(); }
      $('#plan').textContent = location.protocol === 'file:' ? 'Open the online preview to ask the AI. The Shield works here.' : e.message;
    }
  }
  async function signIn() {
    if (session) { session = null; store.set(null); return account(); }
    if (!window.ethereum) { $('#plan').textContent = 'No wallet was found in this browser. Visitors can still ask.'; return; }
    try {
      const [address] = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const n = await api('/api/auth/nonce', { address });
      const hexMsg = '0x' + [...new TextEncoder().encode(n.message)].map(b => b.toString(16).padStart(2, '0')).join('');
      const signature = await window.ethereum.request({ method: 'personal_sign', params: [hexMsg, address] });
      session = await api('/api/auth/verify', { address, nonce: n.nonce, signature }); store.set(session); account();
    } catch (e) { $('#plan').textContent = e.code === 4001 ? 'Sign-in was cancelled in the wallet.' : e.message; }
  }
  $('#q').addEventListener('input', preview);
  $('#q').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send(); });
  $('#send').addEventListener('click', send);
  $('#signin').addEventListener('click', signIn);
  $('#clear').addEventListener('click', () => { history = []; swaps = new Map(); $('#log').innerHTML = ''; preview(); });
  const TRY = { EMAIL: 'Write a calm reply to veilgecko@example.com about a late order.', PHONE: 'Draft a text message asking +1 415 555 0136 to call back.', CARD: 'Explain to a customer why card 4242 4242 4242 4242 was declined.', SECRET: 'Why would a request fail with the key sk-sampleSAMPLEsample1234?', WALLET: 'List the checks before sending funds to 0x8ba1f109551bD432803012645Ac136ddd64DBA72.' };
  const want = new URLSearchParams(location.search).get('try'); if (Object.hasOwn(TRY, want)) $('#q').value = TRY[want];
  preview(); account();
})();
