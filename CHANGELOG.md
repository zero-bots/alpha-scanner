# Changelog

## 2026-12-13 (studio 2)
- Studio: 12 new templates (Futures listing, risk alert in red, squeeze watch, token unlock in gold, Top 5 result, hall of fame, market cap ranking, 20-criteria check, holder breakdown, weekly recap, monthly scorecard, bot promo). Live data where the site has it.
- Shared values: `name = value` lines fill `{name}` in every text box and both post texts.
- Red warning while a number is still a sample, a blank "—" or an unfilled `{placeholder}`, in either language.
- Post text: X in English with X's weighted count (Vietnamese letters and emoji count 2, links 23), Telegram in Vietnamese. Both end with "#BinanceAlpha · NFA".
- Footer: Brand kit and Image studio buttons. Fixed a 320px sideways scroll from the score filter button.

## 2026-12-13 (studio)
- Studio BNB Alpha Radar (/studio): 20 image templates (live Top 5, almost Top 5, 24h moves, new listings, market recap, coin spotlight, airdrop, claim, TGE, guides, intro, feature, updates, GM, milestone, tip, safety, poll, cover) in 7 sizes, English or Vietnamese, with theme, background, colour, text size, alignment and show/hide settings, editable text, PNG download and post text to copy. Linked from the menu and footer.
- Brand kit: avatar made from the app icon.

## 2026-12-13 (late)
- One market table: 380 Alpha coins by default; screens or filters that need Futures data switch to the 134 scored coins, with a back button. Old #rank links land on it.
- Top 5 formula v1.2: coins up more than 50% in 7 days are out of Top 5. Backtest (Top 5 ≥ 3× in 30 days): daily 11.6% → 9.8%, weekly 12.3% → 10.4%, monthly 10.0% → 9.4%.
- Brand kit page /brand with downloads, colours (tap to copy), fonts and a .zip; footer link.

## 2026-12-13 (night)
- Chain filter shows each chain's logo.
- Token page: project revenue and fees from DefiLlama (24h / 30d / all time, TVL) and recent DAO votes from Snapshot, matched by exact contract only.
- Token page: freshness line (market numbers, score, audit) so each number shows how old it is.
- Hunt mode (15 min): price, volume, holder and new-listing moves from the live list, kept on this device.
- Coin pages open faster: data is fetched when the pointer rests on a row.
- Accessibility: contrast fixes in both themes; axe reports 0 WCAG A/AA issues on home, token and formula pages.
- Pump hours: which hours of the day Alpha coins jumped or dropped 10%+ in one hour over the last 30 days (daily job).
- Profile before Futures: compares coins without Futures to how listed coins looked the week before their Futures listing.
- Home stat tiles show the change since the daily snapshot.
- Phone: swipe a market row left to watch or unwatch it.
- My wallet: paste a BSC address to see which Alpha coins it holds, their value and the main risks (read-only, one call to the public BNB Chain node from the browser).
- Unknown coin links (moved off Alpha) show a short note instead of an empty page.

## 2026-12-13
- Score formula v1.1: new Signals part (volume waking, test pump, young perp); backtest daily Top 5 hit rate 10.7% → 11.6%.
- Squeeze Top 5 page and a daily squeeze job (data/squeeze.json).
- Home: compact Top 5 cards with an AI panel, one-row market toolbar with grouped filters, stats across all chains.
- "Also watch" cards next to Top 5 (next airdrop, Squeeze #1, newest listing) when the screen is wide enough; in the phone swipe row.
- Heatmap: market cap / 24h volume / by chain, over every Alpha coin.
- Market table: "Showing X of Y", Show more keeps the scroll position.
- How it scores: 2-column accordions. Footer: disclaimer collapsed to one line.
- Token page (one template for every coin): stats strip under the name, Who-holds-it panel on the right, Binance Wallet audit in Safety, website/X/Telegram links, contract copy, Patterns panel (BTC correlation, unusual candles, pump rhythm, same-week listings), share of holders that are not new wallets.
- Chart: one card, OHLC legend, LOG scale, MA/EMA switch, save as image.
- Telegram /drop command (owner only) for airdrop posts with a ✅ before anything is posted.
- Phone: pull down to refresh. Distinct sidebar labels, focus outline, content capped on very wide screens.
