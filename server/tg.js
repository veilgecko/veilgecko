
/* ---------- Telegram group helper (official Bot API, webhook) ----------
   Most answers go back as the webhook response. /veil also removes the original message, which needs the bot
   token (secret TG_TOKEN). Nothing from the chat is stored or logged, and nothing is sent to a model. */
const TG_OK_PATHS = { 'veilgecko.xyz': /^/, 'x.com': /^\/veilgecko(\/|$|\?)/i, 'twitter.com': /^\/veilgecko(\/|$|\?)/i, 't.me': /^\/veilgeckochat(\/|$|\?)/i, 'github.com': /^\/veilgecko(\/|$|\?)/i };
const tgEsc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
async function tgApi(env, method, body) {
  if (!env.TG_TOKEN) return null;
  try { const r = await fetch(`https://api.telegram.org/bot${env.TG_TOKEN}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) }); return await r.json(); }
  catch (e) { return null; }
}
const TG_CARDS = ['start', 'about', 'ca', 'welcome'];
function tgTexts(origin, cfg) {
  const ca = cfg.ca;
  const T = (icon, title, body) => `${icon} <b>${title}</b>\n\n${body}`;
  return {
    start: T('🦎', 'Veilgecko helper', `Ask the AI. Keep your details.\n\n/about  what Veilgecko is\n/ca  contract address\n/buy  how to buy\n/veil  try the Shield right here\n/stats  live counters\n/shield  what the Shield does\n/api  API, OpenAI, Anthropic, MCP\n/privacy  what is stored\n/holders  holder plan\n/limits  what it cannot do\n/verify  check our claims\n/safety  avoid fakes\n/links  official links`),
    about: T('🦎', 'What is Veilgecko?', `A privacy layer for AI, built for Robinhood Chain. The Shield swaps the emails, phone numbers, card numbers, API keys and wallet addresses it recognises for labels such as <code>[EMAIL_1]</code> before an AI model sees them.\n\nWeb chat, an API in OpenAI and Anthropic formats, and an MCP server.`),
    ca: ca ? T('📜', 'Official $VGECKO contract', `<code>${ca}</code>\n\nIt must match the address on veilgecko.xyz. Check before you buy.`)
      : T('📜', 'CA coming soon', `The only official address will be the one shown on veilgecko.xyz.\n\n⚠️ Any address posted before that is not ours.`),
    buy: ca ? T('🛒', 'How to buy $VGECKO', `1. Compare the CA on veilgecko.xyz\n2. Open it on Pons (button below)\n3. Connect your own wallet on Robinhood Chain and swap\n\n<code>${ca}</code>`)
      : T('🛒', 'Not live yet', `When the token is live, the CA and the Pons link will be on veilgecko.xyz.`),
    price: ca ? T('📈', 'Price and chart', `See them on the official Pons page (button below). We do not make price predictions.`)
      : T('📈', 'No chart yet', `The token is not live yet. Any chart posted now is not ours.`),
    shield: T('🛡', 'The Shield', `It swaps five kinds of detail for labels: email, phone, card number, secret key, wallet address.\n\nIn the web app this happens in your browser. With the API it happens on our server, before the model.\n\n<i>Please do not paste real personal details in this group.</i>`),
    api: T('🔌', 'API and MCP', `OpenAI format: <code>${origin}/v1</code>\nAnthropic format: <code>${origin}/v1/messages</code>\nMCP: <code>${origin}/mcp</code>\n\nMake a key in the Console. Text only, limits are in the docs.`),
    privacy: T('🔒', 'What is stored', `API call records hold time, model, counts and token numbers. Our code records no message text.\n\nThis is our server reporting on itself. Cloudflare hosts the server and the models and handles traffic under its own policy.\n\nThis bot stores nothing from the chat.`),
    limits: T('🚧', 'What it cannot do', `• It does not find names, street addresses or anything that needs context\n• A value written in an unusual way can pass\n• API: text only, up to 500 output tokens\n• Everyone shares one daily AI allowance\n• AI replies can be wrong`),
    holders: T('💎', 'Holder plan', `Holding $VGECKO adds daily asks. The server reads your balance on Robinhood Chain after you sign a message with your wallet.\n\nThe Shield is the same for everyone.`),
    verify: T('✅', 'Check it yourself', `Do not take our word for it. The Verify page has worked examples and test scripts. Public counters are on the Stats page.`),
    safety: T('⚠️', 'Stay safe', `• Admins will never DM you first\n• Never share a seed phrase or private key\n• No presale, no airdrop, no wallet "verification"\n• The only official CA is the one on veilgecko.xyz`),
    links: T('🔗', 'Official links', `Website: ${origin}\nX: https://x.com/veilgecko\nTelegram: https://t.me/veilgeckochat\nCode: https://github.com/veilgecko/veilgecko`),
    veilhelp: T('🛡', 'Try the Shield here', `Type <code>/veil</code> and some text, for example:\n<code>/veil mail veilgecko@example.com or call +1 415 555 0136</code>\n\nI reply with the veiled text and remove your message. Please use made-up details.`),
    roadmap: T('🧭', 'What is live', `We do not promise future features. What you can use today is on veilgecko.xyz: Shield chat, Console, API, MCP, Verify and Stats.`),
    gm: `gm 🦎  Type /help to see what I can answer.`
  };
}
const TG_ALIAS = { help: 'start', contract: 'ca', website: 'links', web: 'links', site: 'links', x: 'links', howtobuy: 'buy', chart: 'price', mcp: 'api', holder: 'holders', scam: 'safety', utility: 'about' };
/* short plain messages that are clearly a question about the project; anything else is left alone */
const TG_ASK = [
  ['ca', /^(ca|contract|contract address)( \?)?( pls| please| plz)?$|\b(what('?s| is)|where('?s| is)|send|drop|give) (me )?(the )?(ca|contract)\b/],
  ['buy', /\bhow (to|do i|can i) buy\b|\bwhere (to|can i) buy\b/],
  ['price', /^(price|chart|mc|market ?cap)$|\b(what('?s| is) the|current) (price|chart|market ?cap)\b/],
  ['safety', /\b(is (this|it) (a )?(scam|rug|safe|legit)|airdrop|presale|whitelist)\b/],
  ['about', /\b(what('?s| is) (this|veilgecko|the project|the utility)|utility)\b/],
  ['privacy', /\b(do you (store|save|log|keep)|is my data|what do you store)\b/],
  ['api', /\b(api key|how (to|do i) (use|get) (the )?api|mcp)\b/],
  ['holders', /\b(holder (plan|benefit)s?|benefits? (of|for) hold)/],
  ['roadmap', /\b(road ?map|what('?s| is) next)\b/],
  ['links', /^(web|website|site|link|links|twitter|x)$|\b(official (link|site|website)s?|what('?s| is) the (website|link|twitter))\b/],
  ['buy', /\b(wen|when) (launch|token|ca)\b/],
  ['gm', /^(gm|gm gm|good morning|hello|hi)( all| everyone| guys| fam)?$/]
];
function tgIntent(text) {
  const t = text.trim().toLowerCase();
  const cmd = t.match(/^\/([a-z]+)(@[a-z0-9_]+)?(\s|$)/);
  if (cmd) return TG_ALIAS[cmd[1]] || cmd[1];
  if (t.length > 80) return '';
  const q = t.replace(/\s*\?+/g, ' ?').replace(/[!.,]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/ \?$/, '');
  const hit = TG_ASK.find(([, re]) => re.test(q));
  return hit ? hit[0] : '';
}
function tgButtons(what, origin, cfg) {
  const u = (text, url) => ({ text, url });
  const site = u('🌐 Website', origin), x = u('𝕏 Follow', 'https://x.com/veilgecko'), app = u('🛡 Try the Shield', origin + '/app.html'), con = u('🔌 Console', origin + '/console.html'), docs = u('📖 Docs', origin + '/docs.html'), ver = u('✅ Verify', origin + '/verify.html');
  const pons = cfg.ca ? u('🛒 Open on Pons', 'https://ponsfamily.com/launchpad/' + cfg.ca) : null;
  const copy = cfg.ca ? { text: '📋 Copy CA', copy_text: { text: cfg.ca } } : null;
  const rows = {
    start: [[site, app], [con, ver], [x]], welcome: [[site, app], [x]], links: [[site, x], [u('💻 GitHub', 'https://github.com/veilgecko/veilgecko'), docs]], about: [[app, docs], [site]],
    veilhelp: [[app]], veil: [[app]], stats: [[u('📊 Stats page', origin + '/stats.html'), ver]],
    ca: cfg.ca ? [[copy], [pons, site]] : [[site, x]], buy: cfg.ca ? [[copy], [pons, site]] : [[site, x]], price: cfg.ca ? [[pons]] : [[site]],
    shield: [[app, ver]], api: [[con, docs]], privacy: [[docs, ver]], limits: [[docs]], holders: [[u('💎 Token page', origin + '/token.html')]],
    verify: [[ver, u('📊 Stats', origin + '/stats.html')]], safety: [[site]], roadmap: [[site]]
  }[what];
  return rows ? { inline_keyboard: rows } : undefined;
}
function tgIsBad(msg, cfg) {
  const text = msg.text || msg.caption || '';
  const addresses = text.match(/0x[0-9a-fA-F]{40}(?![0-9a-fA-F])/g) || [];
  if (addresses.some(a => a.toLowerCase() !== cfg.ca.toLowerCase())) return true;
  const links = (text.match(/(?:https?:\/\/|www\.|t\.me\/)[^\s<>()]+/gi) || [])
    .concat((msg.entities || msg.caption_entities || []).filter(e => e.type === 'text_link').map(e => e.url));
  return links.some(l => {
    let h = '';
    try { h = new URL(/^https?:/i.test(l) ? l : 'https://' + l).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return true; }
    if (h === 'ponsfamily.com') return !(cfg.ca && l.toLowerCase().includes(cfg.ca.toLowerCase()));   // only the official token page
    const ok = TG_OK_PATHS[h]; if (!ok) return true;
    let path = '/'; try { path = new URL(/^https?:/i.test(l) ? l : 'https://' + l).pathname; } catch (e) {}
    return !ok.test(path);
  });
}
async function telegram(env, request, url) {
  if (request.method !== 'POST' || !env.TG_SECRET || request.headers.get('x-telegram-bot-api-secret-token') !== env.TG_SECRET) return new Response('Not found.', { status: 404 });
  const none = () => new Response('ok');
  let u = null;
  try { u = await request.json(); } catch (e) { return none(); }
  const msg = u && (u.message || u.edited_message);
  if (!msg || !msg.chat || msg.is_automatic_forward) return none();
  const chat = msg.chat, group = chat.type === 'group' || chat.type === 'supergroup';
  const origin = 'https://veilgecko.xyz', cfg = await siteCfg(env, url.origin);
  /* an anonymous admin posts as the group itself */
  const isAdmin = !!(msg.sender_chat && msg.sender_chat.id === chat.id);
  if (group && !isAdmin && tgIsBad(msg, cfg)) return J({ method: 'deleteMessage', chat_id: chat.id, message_id: msg.message_id });
  if (!u.message) return none();
  /* one answer per update: a banner card for the big ones, a text card for the rest */
  const say = (what, text) => {
    const base = { chat_id: chat.id, parse_mode: 'HTML', reply_parameters: { message_id: msg.message_id, allow_sending_without_reply: true } };
    const markup = tgButtons(what, origin, cfg); if (markup) base.reply_markup = markup;
    if (TG_CARDS.includes(what)) return J({ method: 'sendPhoto', ...base, photo: origin + '/tg-banner.png', caption: text });
    return J({ method: 'sendMessage', ...base, text, link_preview_options: { is_disabled: true } });
  };
  if (msg.new_chat_members) {
    const people = msg.new_chat_members.filter(m => !m.is_bot);
    if (!people.length) return none();
    const name = String(people[0].first_name || 'friend').slice(0, 40).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    return say('welcome', `🦎 <b>Welcome, ${name}</b>\n\nAsk the AI. Keep your details.\n\nType /ca for the contract address or /help for everything else.\n⚠️ Admins will never DM you first.`);
  }
  if (!msg.text) return none();
  const texts = tgTexts(origin, cfg);
  const vm = msg.text.match(/^\/veil(?:@[A-Za-z0-9_]+)?(?:\s+([\s\S]+))?$/);
  if (vm) {
    const raw = (vm[1] || '').trim();
    if (!raw) return say('veilhelp', texts.veilhelp);
    if (raw.length > 1500) return say('veilhelp', '🛡 <b>Too long</b>\n\nKeep it under 1,500 characters here. The web app takes more.');
    const v = Shield.veil(raw), kinds = Object.entries(v.count).map(([k, n]) => k.toLowerCase() + ' ' + n).join(' · ');
    if (!kinds) return say('veil', '🛡 <b>Nothing to veil</b>\n\nThe Shield found no email, phone number, card number, secret key or wallet address in that text.');
    const removed = group && (await tgApi(env, 'deleteMessage', { chat_id: chat.id, message_id: msg.message_id }))?.ok;
    const who = msg.from && !isAdmin ? ' for ' + tgEsc(String(msg.from.first_name || '').slice(0, 40)) : '';
    return say('veil', `🛡 <b>Veiled${who}</b>\n\n<code>${tgEsc(v.text)}</code>\n\nSwapped: ${kinds}\n` + (removed ? 'Your original message was removed from this group.' : (group ? 'Please delete your original message.' : 'This is what an AI model would receive.')));
  }
  const what = tgIntent(msg.text);
  if (what === 'stats') {
    let st = null; try { st = await stats(env, url.origin); } catch (e) {}
    if (!st) return say('stats', '📊 <b>Live counters</b>\n\nThe counters did not load. Try again in a minute.');
    const vk = Object.entries(st.veiledByApi || {}).map(([k, n]) => k.toLowerCase() + ' ' + n).join(' · ') || 'none yet';
    return say('stats', `📊 <b>Veilgecko, live</b>\n\nAsks today: <b>${st.asksToday}</b>\nShared AI allowance used today: <b>${st.aiAllowanceUsedPct}%</b>\nAsks in total: <b>${st.asksTotal}</b>\nAPI calls in total: <b>${st.apiCallsTotal}</b>\nVeiled by the API: ${vk}` + (st.token ? `\n\nToken supply: ${st.token.supply}\nAt the burn address: ${st.token.atBurnAddress}\nRead at block ${st.token.block}` : ''));
  }
  return Object.prototype.hasOwnProperty.call(texts, what) ? say(what, texts[what]) : none();
}
