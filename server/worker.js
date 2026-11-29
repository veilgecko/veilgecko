/* Veilgecko server. It stores counters and one-time sign-in messages. It never writes a question or a reply anywhere. */
const RPCS = ['https://robinhood-rpc.publicnode.com', 'https://robinhood.drpc.org'];
const DEAD = '0x000000000000000000000000000000000000dead';
const ADDR = /^0x[0-9a-fA-F]{40}$/;
const LIMITS = { visitor: 5, free: 5, holder: 40, pro: 150 };
const AI_BIG = '@cf/meta/llama-3.3-70b-instruct-fp8-fast', AI_SMALL = '@cf/meta/llama-3.1-8b-instruct-fast';
const NEURONS = { [AI_BIG]: [26668, 204805], [AI_SMALL]: [4119, 34868] };   // per million tokens: [in, out]
const DAY_BUDGET = 5000, BIG_UNTIL = 2500;                                  // the Cloudflare account's free allowance is shared with other projects
const MAX_CHARS = 9000, MAX_TURNS = 8, SESSION_SEC = 7 * 86400;
const SYSTEM = 'You are a helpful assistant. Some details in the user message were replaced with placeholders such as [EMAIL_1], [PHONE_1], [CARD_1], [SECRET_1] or [WALLET_1]. When you refer to one, copy the placeholder exactly, brackets included. Never guess or invent the value behind a placeholder, and do not comment on the placeholders unless asked. Answer clearly and briefly, in the language of the user.';

const nowS = () => Math.floor(Date.now() / 1000);
const utcDay = () => new Date().toISOString().slice(0, 10);
class HErr extends Error { constructor(status, code, message) { super(message); this.status = status; this.code = code; } }
const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' } });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

const buckets = new Map();
function limit(key, n, ms) {
  const now = Date.now(); let b = buckets.get(key);
  if (!b || now > b.reset) { b = { n: 0, reset: now + ms }; buckets.set(key, b); }
  if (++b.n > n) throw new HErr(429, 'rate_limited', 'Too many requests. Wait a moment and try again.');
  if (buckets.size > 5000) buckets.clear();
}
const ipOf = r => r.headers.get('cf-connecting-ip') || 'local';
function secret(env) { if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) throw new HErr(503, 'not_configured', 'The server is not configured yet.'); return env.SESSION_SECRET; }

/* config.js of this same deployment */
async function siteCfg(env, origin) {
  let s = '';
  try { const r = await env.ASSETS.fetch(new URL('/config.js', origin)); if (r.ok) s = await r.text(); } catch (e) {}
  const str = k => (s.match(new RegExp(k + "\\s*:\\s*'([^']*)'")) || [])[1] || '';
  const num = (k, d) => Number((s.match(new RegExp(k + '\\s*:\\s*([0-9]+)')) || [])[1]) || d;
  const ca = str('contractAddress');
  return { ca: ADDR.test(ca) ? ca : '', holderMin: num('holderMin', 1e6), proMin: num('proMin', 5e6) };
}

/* chain reads */
async function rpc(calls) {
  for (const u of RPCS) {
    try {
      const r = await fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(8000), body: JSON.stringify(calls.map((c, i) => ({ jsonrpc: '2.0', id: i, method: c[0], params: c[1] }))) });
      const j = await r.json(), out = new Array(calls.length).fill(null);
      if (Array.isArray(j)) for (const x of j) if (x && x.result != null) out[x.id] = x.result;
      if (out.every(x => x != null)) return { out, rpc: u };
    } catch (e) {}
  }
  throw new HErr(502, 'rpc', 'Robinhood Chain did not answer. Try again in a minute.');
}
const big = h => (h && h !== '0x' ? BigInt(h) : 0n);
const units = (raw, dec) => Number(raw * 10000n / 10n ** BigInt(dec)) / 10000;
const balData = a => '0x70a08231' + a.toLowerCase().slice(2).padStart(64, '0');
const planMemo = new Map();
async function planOf(env, origin, addr) {
  const cfg = await siteCfg(env, origin);
  if (!cfg.ca) return { tier: 'free', balance: 0, ca: '', live: false, note: 'The token does not exist yet, so every wallet is on Free.' };
  const key = cfg.ca + addr, hit = planMemo.get(key);
  if (hit && Date.now() - hit.t < 60000) return hit.v;
  const call = { to: cfg.ca, data: balData(addr) };
  const { out, rpc: used } = await rpc([['eth_call', [call, 'latest']], ['eth_call', [{ to: cfg.ca, data: '0x313ce567' }, 'latest']], ['eth_blockNumber', []]]);
  const balance = units(big(out[0]), Number(big(out[1])) || 18);
  const v = { tier: balance >= cfg.proMin ? 'pro' : balance >= cfg.holderMin ? 'holder' : 'free', balance, ca: cfg.ca, live: true, block: Number(big(out[2])), rpc: used, call: { method: 'eth_call', ...call } };
  planMemo.set(key, { t: Date.now(), v }); if (planMemo.size > 2000) planMemo.clear();
  return v;
}

/* sign-in: one personal_sign message, then an HMAC session */
function recoverSigner(msg, sig) {
  const N = globalThis.QHNoble, bytes = new TextEncoder().encode(msg);
  const hash = N.keccak_256(N.concatBytes(new TextEncoder().encode('\x19Ethereum Signed Message:\n' + bytes.length), bytes));
  const s = String(sig).replace(/^0x/, '');
  if (!/^[0-9a-fA-F]{130}$/.test(s)) throw new HErr(400, 'bad_signature', 'The signature must be 65 bytes of hex.');
  let v = parseInt(s.slice(128), 16); if (v >= 27) v -= 27;
  if (v !== 0 && v !== 1) throw new HErr(400, 'bad_signature', 'The signature is not valid.');
  try { return '0x' + N.bytesToHex(N.keccak_256(N.secp256k1.Signature.fromCompact(s.slice(0, 128)).addRecoveryBit(v).recoverPublicKey(hash).toRawBytes(false).slice(1)).slice(-20)); }
  catch (e) { throw new HErr(400, 'bad_signature', 'The signature could not be read.'); }
}
async function mac(env, s) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret(env)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(s)));
}
async function sessionOf(env, request) {
  const h = request.headers.get('authorization'); if (!h) return null;
  const m = h.match(/^Bearer (0x[0-9a-f]{40})\.(\d{10})\.([0-9a-f]{64})$/);
  if (!m || (await mac(env, 'vg1|' + m[1] + '|' + m[2])) !== m[3]) throw new HErr(401, 'unauthorized', 'This session is not valid. Sign in again.');
  if (Number(m[2]) < nowS()) throw new HErr(401, 'expired', 'Your session has expired. Sign in again.');
  return { address: m[1] };
}

/* counters */
async function bump(env, k, n = 1) { const r = await env.DB.prepare('INSERT INTO usage (k, n, day) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET n = n + excluded.n RETURNING n').bind(k, n, utcDay()).first(); return r.n; }
async function read(env, k) { const r = await env.DB.prepare('SELECT n FROM usage WHERE k = ?').bind(k).first(); return r ? r.n : 0; }
/* a wallet counts as itself; a visitor counts as a hash of IP + day + server secret */
async function whoIs(env, request, origin) {
  const s = await sessionOf(env, request), visitor = 'v:' + (await sha(ipOf(request) + '|' + utcDay() + '|' + secret(env))).slice(0, 20);
  if (!s) return { id: visitor, tier: 'visitor', plan: null, address: null };
  const plan = await planOf(env, origin, s.address);
  /* free wallets share the visitor counter, so making new empty wallets gives no extra asks */
  return { id: plan.tier === 'free' ? visitor : 'w:' + s.address, tier: plan.tier, plan, address: s.address };
}
async function quotaOf(env, who) { const used = await read(env, `ask|${who.id}|${utcDay()}`); return { tier: who.tier, used: Math.min(used, LIMITS[who.tier]), limit: LIMITS[who.tier] }; }

async function ask(env, request, origin, body) {
  limit('ask|' + ipOf(request), 8, 60000);
  const msgs = body && body.messages;
  if (!Array.isArray(msgs) || !msgs.length || msgs.length > MAX_TURNS) throw new HErr(400, 'bad_request', `Send 1 to ${MAX_TURNS} messages.`);
  let chars = 0;
  const clean = msgs.map((m, i) => {
    if (!m || typeof m.content !== 'string' || !m.content.trim() || !['user', 'assistant'].includes(m.role) || (i === msgs.length - 1 && m.role !== 'user')) throw new HErr(400, 'bad_request', 'A message is not valid.');
    chars += m.content.length; return { role: m.role, content: m.content };
  });
  if (chars > MAX_CHARS) throw new HErr(413, 'too_long', `Keep the conversation under ${MAX_CHARS} characters. Start a new chat.`);
  /* second guard: if a detail the Shield knows is still readable, nothing is forwarded to the model */
  const missed = [...new Set(clean.flatMap(m => Object.keys(globalThis.Shield.veil(m.content).count)))];
  if (missed.length) throw new HErr(422, 'unveiled_detail', 'Refused: an unveiled detail was found (' + missed.join(', ') + '). Nothing was sent to the AI model. Veil the text first.');
  const who = await whoIs(env, request, origin), day = utcDay();
  const spent = await read(env, 'ai|' + day);
  if (spent >= DAY_BUDGET) throw new HErr(503, 'daily_cap', 'The total AI allowance for today is used up. It resets at 00:00 UTC. The Shield still works.');
  const key = `ask|${who.id}|${day}`, used = await bump(env, key), max = LIMITS[who.tier];
  if (used > max) throw new HErr(429, 'quota', `That is today's ${max} asks for ${who.tier === 'visitor' ? 'visitors' : 'this wallet'}. It resets at 00:00 UTC.`);
  const messages = [{ role: 'system', content: SYSTEM }, ...clean];
  for (const model of spent >= BIG_UNTIL ? [AI_SMALL] : [AI_BIG, AI_SMALL]) {
    try {
      const r = await env.AI.run(model, { messages, max_tokens: 500, temperature: 0.4 });
      const text = String((r && r.response) || '').trim(); if (!text) continue;
      const u = r.usage || {}, [pi, po] = NEURONS[model];
      await bump(env, 'ai|' + day, Math.max(1, Math.round(((u.prompt_tokens || 800) * pi + (u.completion_tokens || 300) * po) / 1e6)));
      await bump(env, 'total|' + day);
      return { reply: text, model: model.replace('@cf/meta/', ''), quota: { tier: who.tier, used, limit: max } };
    } catch (e) {}
  }
  await bump(env, key, -1);
  throw new HErr(502, 'model', 'The AI model did not answer. This ask was not counted.');
}

async function stats(env, origin) {
  const cfg = await siteCfg(env, origin), day = utcDay();
  const out = { time: nowS(), asksToday: await read(env, 'total|' + day), aiAllowanceUsedPct: Math.min(100, Math.round((await read(env, 'ai|' + day)) / DAY_BUDGET * 100)), token: null };
  out.apiCallsTotal = (await env.DB.prepare("SELECT COALESCE(SUM(n), 0) AS n FROM usage WHERE k LIKE 'api|%'").first()).n;
  const kinds = await env.DB.prepare("SELECT substr(k, 8, instr(substr(k, 8), '|') - 1) AS kind, SUM(n) AS n FROM usage WHERE k LIKE 'veiled|%' GROUP BY kind").all();
  out.veiledByApi = Object.fromEntries(kinds.results.map(r => [r.kind, r.n]));
  const all = await env.DB.prepare("SELECT COALESCE(SUM(n), 0) AS n FROM usage WHERE k LIKE 'total|%'").first(); out.asksTotal = all.n;
  if (cfg.ca) {
    const { out: r, rpc: used } = await rpc([['eth_call', [{ to: cfg.ca, data: '0x18160ddd' }, 'latest']], ['eth_call', [{ to: cfg.ca, data: balData(DEAD) }, 'latest']], ['eth_call', [{ to: cfg.ca, data: '0x313ce567' }, 'latest']], ['eth_blockNumber', []]]);
    const dec = Number(big(r[2])) || 18;
    out.token = { ca: cfg.ca, supply: units(big(r[0]), dec), burnAddress: DEAD, atBurnAddress: units(big(r[1]), dec), block: Number(big(r[3])), rpc: used };
  }
  return out;
}

async function route(request, env, url) {
  const p = url.pathname, post = request.method === 'POST';
  let body = null;
  if (post) {
    const o = request.headers.get('origin'); if (o && o !== url.origin) throw new HErr(403, 'origin', 'Cross-site requests are not accepted.');
    const t = await request.text(); if (t.length > 20000) throw new HErr(413, 'too_long', 'The request is too large.');
    try { body = JSON.parse(t); } catch (e) { throw new HErr(400, 'bad_request', 'The body must be JSON.'); }
  }
  if (p === '/api/ask' && post) return J(await ask(env, request, url.origin, body));
  if (p === '/api/keys' && post) return J(await createKey(env, request, url.origin));
  if (p === '/api/key' && !post) { if (request.method === 'DELETE') return J(await revokeKey(env, request)); return J(await keyInfo(env, request, url.origin)); }
  if (p === '/api/me' && !post) { const who = await whoIs(env, request, url.origin); return J({ address: who.address, plan: who.plan, quota: await quotaOf(env, who) }); }
  if (p === '/api/stats' && !post) { limit('stats|' + ipOf(request), 30, 60000); return J(await stats(env, url.origin)); }
  if (p === '/api/tier' && !post) {
    limit('tier|' + ipOf(request), 20, 60000);
    const a = url.searchParams.get('address') || ''; if (!ADDR.test(a)) throw new HErr(400, 'bad_address', 'Send a 0x address.');
    return J({ address: a, ...(await planOf(env, url.origin, a.toLowerCase())) });
  }
  if (p === '/api/auth/nonce' && post) {
    limit('nonce|' + ipOf(request), 12, 60000);
    const a = String(body.address || '').toLowerCase(); if (!ADDR.test(a)) throw new HErr(400, 'bad_address', 'Send a 0x address.');
    const nonce = hex(crypto.getRandomValues(new Uint8Array(16)));
    const message = `${url.host} wants you to sign in to Veilgecko with your wallet.\n\nAddress: ${a}\nNonce: ${nonce}\nIssued at: ${new Date().toISOString()}\n\nSigning proves you own this wallet. It costs nothing and moves nothing.`;
    await env.DB.prepare('DELETE FROM nonces WHERE issued < ?').bind(nowS() - 600).run();
    await env.DB.prepare('INSERT INTO nonces (nonce, address, msg, issued) VALUES (?, ?, ?, ?)').bind(nonce, a, message, nowS()).run();
    return J({ nonce, message });
  }
  if (p === '/api/auth/verify' && post) {
    limit('verify|' + ipOf(request), 12, 60000);
    const a = String(body.address || '').toLowerCase();
    const row = await env.DB.prepare('DELETE FROM nonces WHERE nonce = ? RETURNING address, msg, issued').bind(String(body.nonce || '')).first();
    if (!row || row.address !== a || nowS() - row.issued > 600) throw new HErr(400, 'bad_nonce', 'This sign-in message is unknown or expired. Try again.');
    if (recoverSigner(row.msg, body.signature) !== a) throw new HErr(401, 'wrong_signer', 'The signature does not match this wallet.');
    const exp = nowS() + SESSION_SEC;
    return J({ token: `${a}.${exp}.${await mac(env, 'vg1|' + a + '|' + exp)}`, address: a, expiresAt: exp });
  }
  throw new HErr(404, 'not_found', 'No such endpoint.');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/tg/webhook') {
      try { return await telegram(env, request, url); }
      catch (e) { console.log('error', url.pathname, e && e.name); return new Response('ok'); }
    }
    if (url.pathname === '/mcp' || url.pathname.startsWith('/v1/')) {
      try { return await apiRoute(request, env, url); }
      catch (e) { if (!(e instanceof HErr)) console.log('error', url.pathname, e && e.name); return apiError(url.pathname, e); }
    }
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try { return await route(request, env, url); }
    catch (e) {
      if (e instanceof HErr) return J({ error: { code: e.code, message: e.message } }, e.status);
      console.log('error', url.pathname, e && e.name);   // the request body is never logged
      return J({ error: { code: 'server', message: 'Something went wrong on the server.' } }, 500);
    }
  }
};
