/* Veilgecko API (stage 1): keys, OpenAI and Anthropic formats, MCP, call records. Appended after worker.js by build.py.
   Every message is veiled before it is forwarded to a model. Records hold counts and sizes, never message text. */
const API_MODELS = { 'llama-3.3-70b': AI_BIG, 'llama-3.1-8b': AI_SMALL };
const API_MAX_TOKENS = 500, API_MAX_TURNS = 20, KEYS_PER_DAY = 5;
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, DELETE, OPTIONS', 'access-control-allow-headers': 'authorization, content-type, x-api-key, anthropic-version, mcp-protocol-version, mcp-session-id', 'access-control-expose-headers': 'x-request-id, veilgecko-shield, veilgecko-model' };
const rid = p => p + '_' + hex(crypto.getRandomValues(new Uint8Array(10)));
const countsText = c => Object.keys(c).length ? Object.entries(c).map(([k, n]) => k.toLowerCase() + '=' + n).join(',') : 'none';

/* ---------- keys: only a hash is stored ---------- */
async function createKey(env, request, origin) {
  limit('mkkey|' + ipOf(request), 5, 60000);
  const s = await sessionOf(env, request), maker = (await sha(ipOf(request) + '|' + utcDay() + '|' + secret(env))).slice(0, 20);
  if (await bump(env, `keys|${maker}|${utcDay()}`) > KEYS_PER_DAY) throw new HErr(429, 'quota', `You can make ${KEYS_PER_DAY} keys a day. It resets at 00:00 UTC.`);
  const key = 'vg_' + hex(crypto.getRandomValues(new Uint8Array(24))), id = rid('key');
  await env.DB.prepare('INSERT INTO keys (hash, id, prefix, owner, created, revoked) VALUES (?, ?, ?, ?, ?, 0)').bind(await sha(key), id, key.slice(0, 9), s ? s.address : null, nowS()).run();
  return { key, id, prefix: key.slice(0, 9), wallet: s ? s.address : null, note: 'Shown once. Only a hash of it is stored.' };
}
function bearer(request) {
  const k = request.headers.get('x-api-key') || (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  return /^vg_[0-9a-f]{48}$/.test(k) ? k : '';
}
async function keyOf(env, request) {
  const k = bearer(request); if (!k) throw new HErr(401, 'invalid_api_key', 'Send your key as "Authorization: Bearer vg_…". Make one on the Console page.');
  const row = await env.DB.prepare('SELECT hash, id, prefix, owner, created, revoked FROM keys WHERE hash = ?').bind(await sha(k)).first();
  if (!row || row.revoked) throw new HErr(401, 'invalid_api_key', 'This key does not exist or was revoked.');
  return row;
}
/* A key never adds asks. Without a holder wallet behind it, calls count against the caller's address, like a visitor. */
async function callerOf(env, request, origin, key) {
  if (key.owner) {
    const plan = await planOf(env, origin, key.owner);
    if (plan.tier !== 'free') return { id: 'w:' + key.owner, tier: plan.tier };
  }
  return { id: 'v:' + (await sha(ipOf(request) + '|' + utcDay() + '|' + secret(env))).slice(0, 20), tier: 'visitor' };
}
async function keyInfo(env, request, origin) {
  limit('keyinfo|' + ipOf(request), 30, 60000);
  const key = await keyOf(env, request), who = await callerOf(env, request, origin, key);
  const r = await env.DB.prepare('SELECT id, ts, via, model, status, shield, tokens_in, tokens_out, sent_hash FROM calls WHERE key_id = ? ORDER BY ts DESC LIMIT 50').bind(key.id).all();
  return { key: { id: key.id, prefix: key.prefix, wallet: key.owner, created: key.created }, quota: await quotaOf(env, who), calls: r.results };
}
async function revokeKey(env, request) {
  limit('revoke|' + ipOf(request), 10, 60000);
  const key = await keyOf(env, request);
  await env.DB.prepare('UPDATE keys SET revoked = 1 WHERE hash = ?').bind(key.hash).run();
  return { revoked: key.id };
}
async function record(env, key, via, id, model, status, shield, tin, tout, sentHash) {
  await env.DB.prepare('INSERT INTO calls (id, key_id, ts, via, model, status, shield, tokens_in, tokens_out, sent_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(id, key.id, nowS(), via, model, status, shield, tin, tout, sentHash).run();
  await env.DB.prepare('DELETE FROM calls WHERE ts < ?').bind(nowS() - 7 * 86400).run();
}

/* ---------- one shielded completion, used by all three front doors ---------- */
function textOf(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content) && content.length && content.every(p => p && p.type === 'text' && typeof p.text === 'string')) return content.map(p => p.text).join('\n');
  throw new HErr(400, 'unsupported_content', 'Only text is supported. Images, files and tool blocks are not.');
}
/* veil all messages with one swap table, so [EMAIL_1] means the same value in every turn */
function shieldAll(messages) {
  const SEP = '\n␞\n';
  if (messages.some(m => m.content.includes('␞'))) throw new HErr(400, 'bad_request', 'The text contains a reserved character (U+241E).');
  const v = globalThis.Shield.veil(messages.map(m => m.content).join(SEP)), parts = v.text.split(SEP);
  if (parts.length !== messages.length) throw new HErr(400, 'shield_split', 'A private key block spans two messages. Put it in one message.');
  return { sent: messages.map((m, i) => ({ role: m.role, content: parts[i] })), map: v.map, count: v.count };
}
async function complete(env, request, origin, key, via, wanted, raw, maxTokens, temperature) {
  limit('api|' + ipOf(request), 10, 60000);
  if (wanted !== 'auto' && !Object.hasOwn(API_MODELS, wanted)) throw new HErr(404, 'model_not_found', 'Unknown model. Use ' + Object.keys(API_MODELS).join(', ') + ' or auto.');
  if (!raw.length || raw.length > API_MAX_TURNS) throw new HErr(400, 'bad_request', `Send 1 to ${API_MAX_TURNS} messages.`);
  if (raw.some(m => !['system', 'user', 'assistant'].includes(m.role) || !m.content.trim())) throw new HErr(400, 'bad_request', 'A message is not valid.');
  if (raw.reduce((n, m) => n + m.content.length, 0) > MAX_CHARS) throw new HErr(413, 'too_long', `Keep one request under ${MAX_CHARS} characters.`);
  const { sent, map, count } = shieldAll(raw);
  const who = await callerOf(env, request, origin, key), day = utcDay(), spent = await read(env, 'ai|' + day);
  if (spent >= DAY_BUDGET) throw new HErr(503, 'daily_cap', 'The total AI allowance for today is used up. It resets at 00:00 UTC.');
  const quotaKey = `ask|${who.id}|${day}`, used = await bump(env, quotaKey), max = LIMITS[who.tier];
  if (used > max) throw new HErr(429, 'quota', `That is today's ${max} asks for ${who.tier === 'visitor' ? 'visitors' : 'this wallet'}. It resets at 00:00 UTC.`);
  const payload = [{ role: 'system', content: SYSTEM }, ...sent];
  const id = rid('req'), shield = countsText(count), sentHash = await sha(JSON.stringify(sent)), cap = Math.min(API_MAX_TOKENS, Math.max(16, Math.floor(Number(maxTokens)) || API_MAX_TOKENS));
  const temp = Number.isFinite(Number(temperature)) && temperature !== null && temperature !== undefined ? Math.min(1, Math.max(0, Number(temperature))) : 0.4;
  let models = wanted === 'llama-3.1-8b' ? [AI_SMALL] : [AI_BIG, AI_SMALL];
  if (spent >= BIG_UNTIL) models = [AI_SMALL];
  for (const model of models) {
    try {
      const r = await env.AI.run(model, { messages: payload, max_tokens: cap, temperature: temp });
      const out = String((r && r.response) || '').trim(); if (!out) continue;
      const u = r.usage || {}, [pi, po] = NEURONS[model], name = Object.keys(API_MODELS).find(k => API_MODELS[k] === model);
      await bump(env, 'ai|' + day, Math.max(1, Math.round(((u.prompt_tokens || 800) * pi + (u.completion_tokens || 300) * po) / 1e6)));
      await bump(env, 'total|' + day); await bump(env, 'api|' + day);
      for (const [kind, n] of Object.entries(count)) await bump(env, `veiled|${kind}|${day}`, n);
      await record(env, key, via, id, name, 'ok', shield, u.prompt_tokens || 0, u.completion_tokens || 0, sentHash);
      return { id, model: name, text: globalThis.Shield.unveil(out, map), cut: (u.completion_tokens || 0) >= cap, tin: u.prompt_tokens || 0, tout: u.completion_tokens || 0, shield,
        proof: { request_id: id, shield: count, sent_to_model: sent, sent_sha256: sentHash, reply_before_restore: out, model: name, note: 'sent_to_model is what this server forwarded, after the fixed system line shown in the docs. It is our server reporting on itself.' } };
    } catch (e) {}
  }
  await bump(env, quotaKey, -1); await record(env, key, via, id, wanted, 'model_error', shield, 0, 0, sentHash);
  throw new HErr(502, 'model', 'The AI model did not answer. This call was not counted.');
}

/* ---------- response shapes ---------- */
const sse = (events, headers) => new Response(events.join(''), { headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', ...headers } });
const headersOf = r => ({ ...CORS, 'x-request-id': r.id, 'veilgecko-shield': r.shield, 'veilgecko-model': r.model });
const withHeaders = (res, h) => { for (const [k, v] of Object.entries(h)) res.headers.set(k, v); return res; };
async function openai(env, request, origin, body) {
  const key = await keyOf(env, request);
  if (!Array.isArray(body.messages)) throw new HErr(400, 'bad_request', 'messages must be a list.');
  if (body.tools || body.functions) throw new HErr(400, 'unsupported', 'Tool calling is not supported.');
  if (body.n && body.n !== 1) throw new HErr(400, 'unsupported', 'Only n = 1 is supported.');
  const msgs = body.messages.map(m => ({ role: m && m.role === 'developer' ? 'system' : m && m.role, content: textOf(m && m.content) }));
  const r = await complete(env, request, origin, key, 'openai', String(body.model || 'auto'), msgs, body.max_completion_tokens || body.max_tokens, body.temperature);
  const created = nowS(), usage = { prompt_tokens: r.tin, completion_tokens: r.tout, total_tokens: r.tin + r.tout }, finish = r.cut ? 'length' : 'stop';
  if (body.stream) {   // valid SSE, sent after the whole reply is ready because placeholders must be restored first
    const base = { id: r.id, object: 'chat.completion.chunk', created, model: r.model }, ev = o => 'data: ' + JSON.stringify(o) + '\n\n';
    return sse([ev({ ...base, choices: [{ index: 0, delta: { role: 'assistant', content: r.text }, finish_reason: null }] }), ev({ ...base, choices: [{ index: 0, delta: {}, finish_reason: finish }], usage }), 'data: [DONE]\n\n'], headersOf(r));
  }
  return withHeaders(J({ id: r.id, object: 'chat.completion', created, model: r.model, choices: [{ index: 0, message: { role: 'assistant', content: r.text }, finish_reason: finish }], usage, veilgecko: r.proof }), headersOf(r));
}
async function anthropic(env, request, origin, body) {
  const key = await keyOf(env, request);
  if (!Array.isArray(body.messages)) throw new HErr(400, 'bad_request', 'messages must be a list.');
  if (body.tools) throw new HErr(400, 'unsupported', 'Tool calling is not supported.');
  const msgs = body.messages.map(m => ({ role: m && m.role, content: textOf(m && m.content) }));
  if (body.system) msgs.unshift({ role: 'system', content: textOf(body.system) });
  const r = await complete(env, request, origin, key, 'anthropic', String(body.model || 'auto'), msgs, body.max_tokens, body.temperature);
  const stop = r.cut ? 'max_tokens' : 'end_turn', usage = { input_tokens: r.tin, output_tokens: r.tout };
  const msg = { id: r.id.replace('req_', 'msg_'), type: 'message', role: 'assistant', model: r.model, content: [{ type: 'text', text: r.text }], stop_reason: stop, stop_sequence: null, usage };
  if (body.stream) {
    const ev = (t, o) => `event: ${t}\ndata: ${JSON.stringify({ type: t, ...o })}\n\n`;
    return sse([ev('message_start', { message: { ...msg, content: [], stop_reason: null, usage: { input_tokens: r.tin, output_tokens: 0 } } }), ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } }), ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: r.text } }), ev('content_block_stop', { index: 0 }), ev('message_delta', { delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: r.tout } }), ev('message_stop', {})], headersOf(r));
  }
  return withHeaders(J({ ...msg, veilgecko: r.proof }), headersOf(r));
}

/* ---------- MCP over streamable HTTP (stateless, JSON replies) ---------- */
const MCP_TOOLS = [
  { name: 'ask_veiled', description: 'Ask an open model through Veilgecko. Known emails, phone numbers, card numbers, API keys and wallet addresses in the question are swapped for placeholders before the model sees it, then restored in the answer. Needs a Veilgecko key.', inputSchema: { type: 'object', properties: { question: { type: 'string' }, model: { type: 'string', enum: ['auto', ...Object.keys(API_MODELS)] } }, required: ['question'] } },
  { name: 'veil_text', description: 'Return the text with known details swapped for placeholders, plus counts. No AI model is called. The text is sent to the Veilgecko server to do this.', inputSchema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] } },
  { name: 'list_models', description: 'List the models Veilgecko can use.', inputSchema: { type: 'object', properties: {} } }
];
async function mcp(env, request, origin, body) {
  const reply = o => withHeaders(J({ jsonrpc: '2.0', id: body.id ?? null, ...o }), CORS);
  if (!body || body.jsonrpc !== '2.0' || typeof body.method !== 'string') return reply({ error: { code: -32600, message: 'Invalid request' } });
  if (body.id === undefined) return new Response(null, { status: 202, headers: CORS });
  const p = body.params || {};
  if (body.method === 'initialize') return reply({ result: { protocolVersion: typeof p.protocolVersion === 'string' ? p.protocolVersion : '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'veilgecko', version: '1.0.0' } } });
  if (body.method === 'ping') return reply({ result: {} });
  if (body.method === 'tools/list') return reply({ result: { tools: MCP_TOOLS } });
  if (body.method !== 'tools/call') return reply({ error: { code: -32601, message: 'Method not found' } });
  const text = (t, isError) => reply({ result: { content: [{ type: 'text', text: t }], isError: !!isError } }), a = p.arguments || {};
  try {
    if (p.name === 'list_models') return text(Object.keys(API_MODELS).join('\n'));
    if (p.name === 'veil_text') {
      limit('veil|' + ipOf(request), 30, 60000);
      if (typeof a.text !== 'string' || !a.text || a.text.length > MAX_CHARS) return text(`Send 1 to ${MAX_CHARS} characters as "text".`, true);
      const v = globalThis.Shield.veil(a.text);
      return text(v.text + '\n\nveiled: ' + countsText(v.count));
    }
    if (p.name === 'ask_veiled') {
      const key = await keyOf(env, request);
      if (typeof a.question !== 'string' || !a.question.trim()) return text('Send the "question".', true);
      const r = await complete(env, request, origin, key, 'mcp', String(a.model || 'auto'), [{ role: 'user', content: a.question }], API_MAX_TOKENS);
      return text(`${r.text}\n\n— ${r.model} · veiled: ${r.shield} · ${r.id}`);
    }
    return reply({ error: { code: -32602, message: 'Unknown tool' } });
  } catch (e) { return text(e instanceof HErr ? e.message : 'Something went wrong on the server.', true); }
}

async function apiRoute(request, env, url) {
  const p = url.pathname, m = request.method;
  if (m === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (p === '/v1/models' && m === 'GET') return withHeaders(J({ object: 'list', data: Object.keys(API_MODELS).map(id => ({ id, object: 'model', owned_by: 'cloudflare-workers-ai', max_output_tokens: API_MAX_TOKENS })) }), CORS);
  if (p === '/mcp' && m !== 'POST') return new Response('Use POST.', { status: 405, headers: { ...CORS, allow: 'POST, OPTIONS' } });
  let body = null;
  if (m === 'POST') {
    const t = await request.text(); if (t.length > 40000) throw new HErr(413, 'too_long', 'The request is too large.');
    try { body = JSON.parse(t); } catch (e) { throw new HErr(400, 'bad_request', 'The body must be JSON.'); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HErr(400, 'bad_request', 'The body must be a JSON object.');
  }
  if (p === '/mcp') return mcp(env, request, url.origin, body);
  if (p === '/v1/chat/completions' && m === 'POST') return openai(env, request, url.origin, body);
  if (p === '/v1/messages' && m === 'POST') return anthropic(env, request, url.origin, body);
  throw new HErr(404, 'not_found', 'No such endpoint.');
}
function apiError(path, e) {
  const known = e instanceof HErr, status = known ? e.status : 500, code = known ? e.code : 'server', message = known ? e.message : 'Something went wrong on the server.';
  return withHeaders(J(path === '/v1/messages' ? { type: 'error', error: { type: code, message } } : { error: { message, type: code, code } }, status), CORS);
}
