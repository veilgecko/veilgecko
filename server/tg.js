
/* ---------- Telegram group helper (official Bot API, webhook) ----------
   The answer to Telegram is sent as the webhook response, so the server never holds the bot token.
   Nothing from the chat is stored or logged, and nothing is sent to a model. */
const TG_OK_HOSTS = ['veilgecko.xyz', 'ponsfamily.com'];
function tgTexts(origin, cfg) {
  const ca = cfg.ca;
  const caText = ca ? `The official $VGECKO contract address:\n\n<code>${ca}</code>\n\nSame address on ${origin}. Check it there before you buy.`
    : `CA coming soon.\n\nThe only official address will be the one shown on ${origin}. Any address posted before that is not ours.`;
  return {
    start: `Hi, I am the Veilgecko helper.\n\n/ca  contract address\n/web  website\n/shield  what the Shield does\n/api  API key, OpenAI and Anthropic formats, MCP\n/verify  check our claims yourself\n/holders  holder plan\n/buy  how to buy\n/safety  avoid fakes`,
    ca: caText,
    web: `Website: ${origin}\nConsole: ${origin}/console.html\nDocs: ${origin}/docs.html`,
    shield: `The Veilgecko Shield swaps the emails, phone numbers, card numbers, API keys and wallet addresses it recognises for labels before an AI model sees them.\n\nIt does not find names, street addresses or anything that needs context.\n\nTry it: ${origin}/app.html\nPlease do not paste real personal details in this group.`,
    api: `Create a key on ${origin}/console.html\nOpenAI format: ${origin}/v1\nAnthropic format: ${origin}/v1/messages\nMCP: ${origin}/mcp\n\nText only. Limits are listed in the docs: ${origin}/docs.html`,
    verify: `Check it yourself: ${origin}/verify.html\nPublic counters: ${origin}/stats.html`,
    holders: `Holder plans add daily asks. The server reads your balance on Robinhood Chain after you sign a message with your wallet.\nThe Shield is the same for everyone.\n\nDetails: ${origin}/token.html`,
    buy: ca ? `1. Open ${origin} and compare the contract address.\n2. Open https://ponsfamily.com/launchpad/${ca}\n3. Connect your own wallet on Robinhood Chain and swap.\n\nCA:\n<code>${ca}</code>`
      : `The token is not live yet. When it is, the CA and the Pons link will be on ${origin}.`,
    safety: `Admins will not message you first.\nNever share a seed phrase or private key, with anyone.\nThere is no presale and no wallet "verification".\nThe only official CA is the one on ${origin}.`
  };
}
const TG_ALIAS = { help: 'start', contract: 'ca', website: 'web', site: 'web', howtobuy: 'buy', mcp: 'api', holder: 'holders', scam: 'safety' };
function tgIntent(text) {
  const t = text.trim().toLowerCase();
  const cmd = t.match(/^\/([a-z]+)(@[a-z0-9_]+)?(\s|$)/);
  if (cmd) return TG_ALIAS[cmd[1]] || cmd[1];
  if (t.length > 80) return '';
  if (/^(ca|contract|contract address)\s*(\?|pls|please)*$/.test(t) || /\b(what('?s| is)|where('?s| is)|send|drop) (the )?(ca|contract)\b/.test(t)) return 'ca';
  if (/\bhow (to|do i|can i) buy\b/.test(t)) return 'buy';
  if (/^(web|website|site|link)\s*\?*$/.test(t)) return 'web';
  return '';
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
    return !TG_OK_HOSTS.includes(h);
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
  const say = (text) => J({ method: 'sendMessage', chat_id: chat.id, text, parse_mode: 'HTML', link_preview_options: { is_disabled: true }, reply_parameters: { message_id: msg.message_id, allow_sending_without_reply: true } });
  if (msg.new_chat_members) {
    if (!msg.new_chat_members.some(m => !m.is_bot)) return none();
    return say(`Welcome to Veilgecko.\nType /ca for the contract address or /help for everything else.\nAdmins will not message you first.`);
  }
  if (!msg.text) return none();
  const texts = tgTexts(origin, cfg), what = tgIntent(msg.text);
  return Object.prototype.hasOwnProperty.call(texts, what) ? say(texts[what]) : none();
}
