// Calls the live Veilgecko API with made-up values and checks what was forwarded to the model.
// Node 18+:  node api.mjs https://the-site        (uses 3 of your daily asks and 1 of your daily keys)
const site = (process.argv[2] || '').replace(/\/$/, '');
if (!site.startsWith('https://')) { console.error('usage: node api.mjs https://the-site'); process.exit(1); }
const raw = ['veilgecko@example.com', '+1 415 555 0136', '4242 4242 4242 4242'];
const prompt = `Reply in one short line that will be sent to ${raw[0]}, phone ${raw[1]}, about card ${raw[2]}. Mention the email address.`;
let failed = 0;
const check = (ok, label) => { console.log((ok ? 'PASS ' : 'FAIL ') + label); if (!ok) failed++; };
const call = async (path, body, headers = {}, method) => {
  const r = await fetch(site + path, { method: method || (body ? 'POST' : 'GET'), headers: { 'content-type': 'application/json', ...headers }, body: body && JSON.stringify(body) });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { status: r.status, json: j, text: t, headers: r.headers };
};
const made = await call('/api/keys', {});
if (!made.json?.key) { console.log('could not make a key:', made.text); process.exit(1); }
const key = made.json.key, auth = { authorization: 'Bearer ' + key };
check((await call('/v1/chat/completions', { messages: [] })).status === 401, 'a call without a key is refused');
const models = await call('/v1/models'); check(models.json?.data?.length >= 1, 'GET /v1/models lists models');

const o = await call('/v1/chat/completions', { model: 'auto', messages: [{ role: 'user', content: prompt }] }, auth);
if (o.status !== 200) console.log(o.status, o.text);
const sent = JSON.stringify(o.json?.veilgecko?.sent_to_model || '');
check(o.status === 200, 'OpenAI format answers');
check(!!sent && raw.every(v => !sent.includes(v)) && sent.includes('[EMAIL_1]') && sent.includes('[CARD_1]'), 'the text forwarded to the model holds placeholders, not the values');
const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(o.json?.veilgecko?.sent_to_model))))].map(b => b.toString(16).padStart(2, '0')).join('');
check(hash === o.json?.veilgecko?.sent_sha256, 'sent_sha256 matches the forwarded messages');
check(o.headers.get('veilgecko-shield') === 'email=1,card=1,phone=1' || /email=1/.test(o.headers.get('veilgecko-shield') || ''), 'veilgecko-shield header: ' + o.headers.get('veilgecko-shield'));
console.log('     reply:', o.json?.choices?.[0]?.message?.content);

const a = await call('/v1/messages', { model: 'llama-3.1-8b', max_tokens: 80, system: 'Be brief.', messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }] }, { 'x-api-key': key });
if (a.status !== 200) console.log(a.status, a.text);
check(a.status === 200 && a.json?.type === 'message' && a.json?.content?.[0]?.type === 'text', 'Anthropic format answers (' + a.json?.model + ')');

const m = (method, params, id = 1) => call('/mcp', { jsonrpc: '2.0', id, method, params }, auth);
check((await m('initialize', { protocolVersion: '2025-06-18' })).json?.result?.serverInfo?.name === 'veilgecko', 'MCP initialize');
check((await m('tools/list')).json?.result?.tools?.length === 3, 'MCP lists 3 tools');
const v = (await m('tools/call', { name: 'veil_text', arguments: { text: prompt } })).json?.result?.content?.[0]?.text || '';
check(v.includes('[PHONE_1]') && raw.every(x => !v.includes(x)), 'MCP veil_text swaps the values');
const q = await m('tools/call', { name: 'ask_veiled', arguments: { question: prompt } });
check(q.json?.result?.isError === false && /veiled: .*email=1/.test(q.json.result.content[0].text), 'MCP ask_veiled answers');

const info = await call('/api/key', null, auth);
check(info.json?.calls?.length === 3, 'the key record shows 3 calls');
check(!raw.some(x => info.text.includes(x)) && !info.text.includes('Reply in one short line'), 'the record holds no message text');
check((await call('/api/key', null, auth, 'DELETE')).json?.revoked, 'the key can be revoked');
check((await call('/v1/chat/completions', { messages: [{ role: 'user', content: 'hi' }] }, auth)).status === 401, 'a revoked key is refused');
console.log(failed ? failed + ' check(s) failed' : 'all checks passed');
process.exitCode = failed ? 1 : 0;
