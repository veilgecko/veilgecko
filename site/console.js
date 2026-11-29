(function () {
  const { api, esc } = window.VG, $ = s => document.querySelector(s), o = location.origin;
  const store = { get() { try { return sessionStorage.getItem('vg-key') || ''; } catch (e) { return ''; } }, set(v) { try { v ? sessionStorage.setItem('vg-key', v) : sessionStorage.removeItem('vg-key'); } catch (e) {} } };
  let key = store.get(), shown = false, busy = false;
  const walletSession = () => { try { return JSON.parse(sessionStorage.getItem('vg-session'))?.token; } catch (e) { return null; } };
  const say = (t, bad) => { const el = $('#k-msg'); el.textContent = t; el.className = 'result ' + (bad ? 'no' : ''); };
  async function req(path, method, body) {
    const r = await fetch(path, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), authorization: 'Bearer ' + key }, body: body && JSON.stringify(body) });
    let j = null; try { j = await r.json(); } catch (e) {}
    if (!r.ok || !j) { const e = new Error(j?.error?.message || 'The server did not answer (HTTP ' + r.status + ').'); e.status = r.status; throw e; }
    return j;
  }
  function paint() {
    $('#k-val').textContent = key ? (shown ? key : key.slice(0, 9) + '…' + key.slice(-4)) : 'No key in this tab';
    for (const id of ['#k-show', '#k-copy', '#k-forget', '#k-revoke']) $(id).disabled = !key;
    $('#k-show').textContent = shown ? 'Hide' : 'Show'; $('#t-send').disabled = !key || busy; snippet();
  }
  async function load() {
    if (!key) { $('#k-quota').textContent = ''; $('#calls').innerHTML = '<tr><td colspan="6">Make or paste a key to see its calls.</td></tr>'; return; }
    try {
      const d = await req('/api/key', 'GET');
      $('#k-quota').textContent = `${d.quota.used} of ${d.quota.limit} asks used today · ${d.quota.tier}` + (d.key.wallet ? ' · wallet ' + d.key.wallet.slice(0, 6) + '…' + d.key.wallet.slice(-4) : '');
      $('#calls').innerHTML = d.calls.length ? d.calls.map(c => `<tr><td>${new Date(c.ts * 1000).toISOString().slice(5, 19).replace('T', ' ')}</td><td>${esc(c.via)}</td><td>${esc(c.model)}</td><td>${esc(c.status)}</td><td>${esc(c.shield)}</td><td>${esc(c.tokens_in)} + ${esc(c.tokens_out)}<small>${esc(c.id)}</small></td></tr>`).join('') : '<tr><td colspan="6">No calls yet.</td></tr>';
    } catch (e) { say(e.message, true); if (e.status === 401) { key = ''; store.set(''); paint(); load(); } }
  }
  $('#k-new').addEventListener('click', async () => {
    try { const r = await api('/api/keys', {}, walletSession()); key = r.key; shown = true; store.set(key); say('Copy it now. Only a hash of it is stored, so it cannot be shown again after you close this tab.' + (r.wallet ? ' It is linked to your signed-in wallet.' : '')); paint(); load(); }
    catch (e) { say(e.message, true); }
  });
  $('#k-paste').addEventListener('change', e => { const v = e.target.value.trim(); if (/^vg_[0-9a-f]{48}$/.test(v)) { key = v; shown = false; store.set(v); e.target.value = ''; say('Key loaded into this tab.'); paint(); load(); } else if (v) say('That is not a Veilgecko key.', true); });
  $('#k-show').addEventListener('click', () => { shown = !shown; paint(); });
  $('#k-copy').addEventListener('click', () => navigator.clipboard.writeText(key).then(() => say('Key copied.')));
  $('#k-forget').addEventListener('click', () => { key = ''; shown = false; store.set(''); say('The key was removed from this tab. It still works until revoked.'); paint(); load(); });
  $('#k-revoke').addEventListener('click', async () => { if (!confirm('Revoke this key? Apps using it will stop working.')) return; try { await req('/api/key', 'DELETE'); key = ''; store.set(''); say('Revoked.'); paint(); load(); } catch (e) { say(e.message, true); } });

  $('#t-send').addEventListener('click', async () => {
    if (!key || busy) return; busy = true; paint(); $('#t-reply').textContent = 'Calling the API…'; $('#t-sent').textContent = '';
    try {
      const r = await req('/v1/chat/completions', 'POST', { model: $('#t-model').value, messages: [{ role: 'user', content: $('#t-in').value }] });
      $('#t-reply').textContent = r.choices[0].message.content;
      $('#t-sent').textContent = JSON.stringify({ model: r.model, sent_to_model: r.veilgecko.sent_to_model, reply_before_restore: r.veilgecko.reply_before_restore, shield: r.veilgecko.shield, sent_sha256: r.veilgecko.sent_sha256, request_id: r.veilgecko.request_id }, null, 2);
    } catch (e) { $('#t-reply').textContent = e.message; }
    busy = false; paint(); load();
  });

  const SNIP = {
    curl: () => `curl ${o}/v1/chat/completions \\\n  -H "Authorization: Bearer $VEILGECKO_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"model":"auto","messages":[{"role":"user","content":"Draft a reply to veilgecko@example.com"}]}'`,
    openai: () => `from openai import OpenAI\n\nclient = OpenAI(base_url="${o}/v1", api_key=VEILGECKO_KEY)\nr = client.chat.completions.create(model="auto",\n    messages=[{"role": "user", "content": "Draft a reply to veilgecko@example.com"}])\nprint(r.choices[0].message.content)`,
    anthropic: () => `from anthropic import Anthropic\n\nclient = Anthropic(base_url="${o}", api_key=VEILGECKO_KEY)\nr = client.messages.create(model="auto", max_tokens=300,\n    messages=[{"role": "user", "content": "Draft a reply to veilgecko@example.com"}])\nprint(r.content[0].text)   # the format is Anthropic's; the model is an open Llama model`,
    mcp: () => `claude mcp add --transport http veilgecko ${o}/mcp \\\n  --header "Authorization: Bearer $VEILGECKO_KEY"\n\n# Tools: ask_veiled, veil_text, list_models.\n# What you type to your editor's own AI is still read by that AI.\n# Only text passed to these tools reaches Veilgecko.`
  };
  let tab = 'curl';
  function snippet() { $('#snip').textContent = SNIP[tab](); }
  $('#snips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.s; for (const x of $('#snips').children) x.setAttribute('aria-selected', String(x === b)); snippet(); });
  paint(); load();
})();
