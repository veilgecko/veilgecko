# Veilgecko

Swaps the emails, phone numbers, card numbers, API keys and wallet addresses it recognises for labels before a question goes to an AI model.

Website: https://veilgecko.xyz

## What is here

- `site/` the website. `site/shield.js` is the Shield. The server uses the same file as a second guard.
- `server/worker.js` ask, quota, wallet sign-in and the on-chain balance read.
- `server/api.js` API keys, an OpenAI-format endpoint, an Anthropic-format endpoint, MCP and call records without text.
- `server/tg.js` the Telegram group helper. It stores nothing from the chat.
- `server/schema.sql` the database tables.

It runs as a Cloudflare Pages worker with D1 and Workers AI. The deployed bundle is `noble.js`, `shield.js`, `worker.js`, `api.js` and `tg.js`, in that order.

## API

| Route | Format |
|---|---|
| `POST /v1/chat/completions` | OpenAI |
| `POST /v1/messages` | Anthropic |
| `GET /v1/models` | model list |
| `POST /mcp` | MCP, streamable HTTP |

Text only, no tool calls. Limits are listed on https://veilgecko.xyz/docs.html

## Run the checks (Node 18+)

    cp site/shield.js site/verifier/ && node site/verifier/shield.test.mjs
    node site/verifier/server.mjs
    node site/verifier/api.mjs

## Limits

The Shield matches five fixed kinds. It does not find names, street addresses or anything that needs context. The server sees the text it receives before its own copy of the Shield runs.

## License

MIT. `server/noble.js` has its own MIT notice in `server/noble.LICENSE.txt`.
