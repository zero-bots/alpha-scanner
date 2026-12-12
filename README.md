# ZeroBots Alpha Radar

**Binance Alpha screener** · Live: https://alpha.zerobots.network · English by default, Vietnamese with the EN/VI button (or `?lang=vi`).

Scores every coin that trades on both Binance Alpha and Binance Futures against 20 criteria, shows live prices (Binance Futures WebSocket, 10 s REST fallback), a Top 5 by a public potential formula, pump/dump history and candlestick charts.

- **Core 10** – on Alpha and Futures, no Spot pair, no Korean listing (Upbit, Bithumb, Coinone, Korbit, Gopax), no pump yet, market cap $20M–$100M, volume ≥ 50% of MC, rebound, unlock risk, holder concentration.
- **Strict 10 (S1–S10)** – learned from Alpha coins that pumped hard on Futures (COAI, MYX, ARIA, H, PIPPIN, SKYAI, BAS, RIVER, JCT, BTW): Futures listed ≤ 365 days, ≥ 50% below ATH, top 10 holders ≥ 80%, liquidity ≤ 5% of MC, OI ≥ 20% of MC, funding ≤ 0.005%, Futures volume ≥ 100% of MC, long/short ≤ 1.2, MC ≤ $60M, ≥ 10,000 holders. Holder/liquidity/OI/funding values are today's, so this is a pattern, not proof.
- Watchlist, filters for every criterion, "Share view" links, `?t=SYMBOL` coin links, compare up to 3 coins.

## Files

- `lib/scan.mjs` – fetches the public APIs, scores every token (raw numbers only), picks the Top 5.
- `lib/strict.mjs` – the strict 10 checks.
- `api/scan.js` – Vercel function (Singapore), cached 15 minutes. `api/icon.js` – icon proxy.
- `api/tg.js` – Telegram bot webhook (`/start` asks English or Tiếng Việt, `/top5`, `/coin SYMBOL`, `/criteria`, `/lang`, `/help`). Env: `TG_BOT_TOKEN`, `TG_WEBHOOK_SECRET`.
- `scripts/tg-setup.mjs` – sets the webhook, bot name, descriptions and commands (EN + VI).
- `index.html` – the page; falls back to `data/snapshot.json` (`npm run snapshot`).

`npm test` runs the unit tests.

Research only, not financial advice. Every number comes straight from the APIs listed on the page.
