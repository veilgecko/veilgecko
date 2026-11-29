// Calls a live Veilgecko site from your own machine (Node 18+): node server.mjs https://the-site
const site = (process.argv[2] || '').replace(/\/$/, '');
if (!site.startsWith('https://')) { console.error('usage: node server.mjs https://the-site'); process.exit(1); }
const raw = await fetch(site + '/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', content: 'Write to veilgecko@example.com' }] }) });
console.log('unveiled text ->', raw.status, (await raw.json()).error?.code);
console.log('tier of 0x…dEaD ->', await (await fetch(site + '/api/tier?address=0x000000000000000000000000000000000000dead')).json());
console.log('stats ->', await (await fetch(site + '/api/stats')).json());
if (raw.status !== 422) process.exit(1);
