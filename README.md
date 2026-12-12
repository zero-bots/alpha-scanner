# ZeroBots Alpha Scanner

Live: https://alpha.zerobots.network

Ranks Binance Alpha tokens against 10 criteria and shows each token's pump/dump history with a short comment.

- `lib/scan.mjs` – fetches public APIs (Binance Alpha, Binance Futures/Spot, Upbit, Bithumb, Coinone, Korbit), scores every token and finds pump (+100% in ≤7 days) and dump (−50% in ≤7 days) events.
- `api/scan.js` – Vercel function (Singapore region), cached 15 minutes.
- `index.html` – mobile-first page; falls back to `data/snapshot.json` if the API is down.
- `scripts/snapshot.mjs` – writes `data/snapshot.json` locally.

Research only, not financial advice. Every number comes straight from the APIs listed on the page.
