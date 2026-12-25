# ZeroBots Alpha Radar

**Binance Alpha screener** · Live: https://alpharadar.org · English by default, Vietnamese with the EN/VI button (or `?lang=vi`).

Scores every coin that trades on both Binance Alpha and Binance Futures against 20 criteria, shows live prices (Binance Futures WebSocket, 10 s REST fallback), a Top 5 by a public potential formula, pump/dump history and candlestick charts.

- **Core 10** – on Alpha and Futures, no Spot pair, no Korean listing (Upbit, Bithumb, Coinone, Korbit, Gopax), no pump yet, market cap $20M–$100M, volume ≥ 50% of MC, rebound, unlock risk, holder concentration.
- **Strict 10 (S1–S10)** – learned from Alpha coins that pumped hard on Futures (COAI, MYX, ARIA, H, PIPPIN, SKYAI, BAS, RIVER, JCT, BTW): Futures listed ≤ 365 days, ≥ 50% below ATH, top 10 holders ≥ 80%, liquidity ≤ 5% of MC, OI ≥ 20% of MC, funding ≤ 0.005%, Futures volume ≥ 100% of MC, long/short ≤ 1.2, MC ≤ $60M, ≥ 10,000 holders. Holder/liquidity/OI/funding values are today's, so this is a pattern, not proof.
- Watchlist, filters for every criterion, "Share view" links, `?t=SYMBOL` coin links, compare up to 3 coins.

## Files

- `lib/scan.mjs` – fetches the public APIs, scores every token (raw numbers only), picks the Top 5.
- `lib/strict.mjs` – the strict 10 checks.
- `api/scan.js` – Vercel function (Singapore), cached 15 minutes. `api/icon.js` – icon proxy.
- `api/tg.js` – Telegram bot webhook (`/start` asks English or Tiếng Việt, `/top6`, `/token SYMBOL`, `/criteria`, `/lang`, `/help`). Env: `TG_BOT_TOKEN`, `TG_WEBHOOK_SECRET`.
- `scripts/tg-setup.mjs` – sets the webhook, bot name, descriptions and commands (EN + VI).
- `index.html` – the page; falls back to `data/snapshot.json` (`npm run snapshot`).

`npm test` runs the unit tests.

Research only, not financial advice. Every number comes straight from the APIs listed on the page.

## Posting to Telegram and X

`lib/autopost.mjs` does all of it: the clock (`server.mjs` calls `tick()` every 5 minutes), the switches, the `/drop` airdrops and the manual posts used by the team group panel and the admin page. Every post exists in English and Vietnamese and goes to four places: `tg_en`, `tg_vi`, `x_en`, `x_vi`. A place without a channel or keys is skipped.

- Times are Vietnam time: 20:00 top 5 gainers, 20:05 top 5 losers, 22:00 Top 6; plus new tokens and airdrops (the 20-minute reminder replies to the original post in each place).
- State: `autopost.json` in the private data repo. `AUTOPOST_TIMER=off` stops the clock.
- Telegram: `TG_CHANNEL_EN` (default `TG_CHANNEL`, then `@BNBAlphaRadar`), `TG_CHANNEL_VI`. The bot must be an admin of the channel.
- X: one app (`X_API_KEY`, `X_API_SECRET`), one token pair per account: `X_ACCESS_TOKEN`/`X_ACCESS_SECRET` (English), `X_VI_ACCESS_TOKEN`/`X_VI_ACCESS_SECRET` (Vietnamese). Names shown in the panels: `X_NAME`, `X_VI_NAME`. Nothing is sent to X until `X_POST_MODE=live`. `X_MONTHLY_BUDGET_USD` (default 10) covers both accounts.
- X rules for pay-per-use accounts: 1 cashtag per post, replies only under our own posts.

Data posts (`lib/dataposts.mjs`: exchange deposits and withdrawals, unusual moves, net buying, open interest, funding and more) have no time yet, so they go out by hand from the bot or the admin page. To put one on the clock, give it an `at` and a `utc` in `KINDS`. Exchange withdrawals need about 20 hours of collected data after the first deploy.

## Admin page

`/studio/admin` (`studio/admin.html`, `api/admin.js`): every image and post in English and Vietnamese, live figures, posting by hand and the automatic-post switches. `/studio` stays open to everyone.

- `ADMIN_WALLETS`: addresses that may log in, comma separated. Empty = nobody. The wallet signs a text (EIP-4361); the server checks the signature. No transaction, no approval, no key.
- Saved edits are kept in `studio.json` of the data repo (`ALPHA_DATA_TOKEN`).
- New packages: `@noble/curves`, `@noble/hashes`, so run `npm ci --omit=dev` when deploying.
