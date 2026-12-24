# -*- coding: utf-8 -*-
# Builds docs.html (the /docs user guide) from formula.html's shell: same head, header, styles and footer.
# Run from the repo root: python -X utf8 scripts/docs-gen.py
import io, re
F = io.open('formula.html', encoding='utf-8').read()
head = F[:F.index('</style>')]
head = head.replace('<title>Formula · Alpha Radar</title>', '<title>Docs · Alpha Radar</title>')
head = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="Alpha Radar user guide: every page, badge, filter, score and bot command explained.">', head)
hdr = F[F.index('<header class="tb">'):F.index('</header>') + 9]
hdr = hdr.replace('<a href="/formula" aria-current="page">', '<a href="/formula">').replace('<a href="/brand">Brand</a></nav>', '<a href="/docs" aria-current="page">Docs</a><a href="/brand">Brand</a></nav>')
foot = F[F.index('<footer>'):F.index('</footer>') + 9].replace('<a href="/brand">Brand</a>', '<a href="/formula"><span lang="en">Formula</span><span lang="vi">Công thức</span></a><a href="/docs">Docs</a><a href="/brand">Brand</a>')

def B(en, vi): return f'<span lang="en">{en}</span><span lang="vi">{vi}</span>'
def P(en, vi, cls=''): return f'<p{(" class=" + chr(34) + cls + chr(34)) if cls else ""}>{B(en, vi)}</p>'
def LI(items): return '<ul class="dots">' + ''.join(f'<li>{B(a, b)}</li>' for a, b in items) + '</ul>'

# components copied from index.html so the samples render exactly as on the site
css = r"""
.smp .bdg{display:inline-block;font:700 10px Inter;border-radius:8px;padding:1px 5px;vertical-align:middle;background:var(--track);color:var(--mute)}
.smp .bdg.l{background:#c6ff3d22;color:var(--lime)}.smp .bdg.r{background:#ff6b5a22;color:var(--coral)}.smp .bdg.y{background:#ffc94d22;color:var(--yel)}
.smp .an{display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;background:var(--red,#ff5a5f);color:#fff;font:700 11px/1 Inter;vertical-align:1px}
.smp .fon{font:600 10.5px Inter;color:var(--ink);background:color-mix(in srgb,var(--lime,#c6f432) 30%,transparent);border-radius:999px;padding:1px 6px;vertical-align:middle}
.smp .live{display:inline-flex;align-items:center;gap:7px;font:500 12px 'JetBrains Mono',monospace;color:var(--ink);border:1px solid var(--line2);border-radius:999px;padding:6px 11px;white-space:nowrap}
.smp .live i{width:7px;height:7px;border-radius:50%;background:var(--grn);animation:pulse 1.6s infinite}
@keyframes pulse{0%{box-shadow:0 0 0 0 #3ddc8488}70%{box-shadow:0 0 0 8px #3ddc8400}100%{box-shadow:0 0 0 0 #3ddc8400}}
.smp .aib{font:600 12px 'JetBrains Mono',monospace;color:var(--lime);background:#c6ff3d1a;border-radius:10px;padding:6px 10px}
.smp .ai{display:inline-grid;place-items:center;min-width:24px;height:22px;padding:0 6px;border-radius:999px;background:var(--lime);color:var(--bg);font:700 11px Inter}
.smp .why{font:500 12px Inter;border:1px solid var(--line2);border-radius:999px;padding:3px 10px;color:var(--ink)}
.smp .rk{font:600 12.5px Inter}.smp .rk.up{color:var(--up)}.smp .rk.y{color:var(--yel)}.smp .rk.dn{color:var(--coral)}
.smp .chip{display:inline-flex;align-items:center;gap:6px;font:600 12.5px Inter;border:1px solid var(--line2);border-radius:999px;padding:4px 10px;background:var(--card)}.smp .chip i{width:9px;height:9px;border-radius:3px;background:#4cc9f0}
.smp .up{color:var(--up)}.smp .dn{color:var(--coral)}.smp .mono{font:600 13px 'JetBrains Mono',monospace}
.smp .warn{color:#d97706;font-size:12.5px}
.smp .pot{font:700 18px 'JetBrains Mono',monospace;color:var(--lime)}.smp .pot small{font-size:11px;color:var(--dim)}
:root{--yel:#ffc94d;--grn:#3ddc84;--up:#2ebd85;--red:#ff5a5f}html[data-theme="light"]{--yel:#8a5a12;--grn:#13773a;--up:#13773a}
table.bt td:first-child{width:150px;white-space:nowrap}table.bt td{vertical-align:middle}
.cmd{font:500 13px 'JetBrains Mono',monospace;white-space:nowrap;color:var(--ink)}
.faq details{border-bottom:1px solid var(--line);padding:10px 0}.faq summary{cursor:pointer;font-weight:600;list-style:none;display:flex;justify-content:space-between;gap:12px}.faq summary::-webkit-details-marker{display:none}.faq summary::after{content:'+';color:var(--dim)}.faq details[open] summary::after{content:'−'}.faq details p{margin:8px 0 2px;color:var(--mute)}
h2 a.anc,h3 a.anc{opacity:0;text-decoration:none;color:var(--dim);font-size:.8em;margin-left:4px}h2:hover a.anc,h3:hover a.anc{opacity:1}
h3{font:600 17px/1.3 'Space Grotesk',sans-serif;margin:22px 0 6px;scroll-margin-top:90px}
.wrap,.tbi{max-width:1760px!important;padding:0 32px!important}
.hero{max-width:none!important;padding:40px 0 22px!important}
.hero .lead{max-width:860px}
.eyebrow{display:inline-flex;align-items:center;gap:10px;font:600 11.5px Inter,sans-serif!important;letter-spacing:.16em!important;color:color-mix(in srgb,var(--lime) 70%,var(--mute))!important}
.eyebrow::before{content:"";width:22px;height:2px;border-radius:2px;background:var(--lime)}
.grid{grid-template-columns:200px minmax(0,1fr)!important;gap:40px!important}
section{margin-bottom:12px}
.fgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px;margin-top:10px}
.fcard{border:1px solid var(--line);border-radius:14px;padding:14px 16px 4px;background:var(--card)}
.fcard h3{margin:0 0 4px!important;font-size:16px!important}
.fcard p{margin:0 0 10px;font-size:14px;line-height:1.55}
.two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,460px),1fr));gap:18px;align-items:start}
.two>div>h3{margin-top:4px}
.two table.bt{table-layout:fixed;width:100%}.two table.bt td:first-child,.two table.bt th:first-child{width:36%;white-space:normal}.two table.bt td:first-child>*{display:inline-block;margin:2px 2px 2px 0}
.faq{columns:2 440px;column-gap:36px}.faq details{break-inside:avoid}
@media(max-width:900px){.grid{grid-template-columns:minmax(0,1fr)!important;gap:0!important}.wrap,.tbi{padding:0 16px!important}}
@media(max-width:640px){table.bt td:first-child{width:32%;white-space:normal}table.bt td:first-child .why,table.bt td:first-child .rk{display:inline-block;margin:2px 0}}
"""

def badges():
    rows = [
        ('<span class="live"><i></i>LIVE</span>', 'LIVE', 'LIVE', 'Prices update every 10 seconds from Binance Alpha. Grey dot = the last update failed; the page keeps the last numbers.', 'Giá cập nhật mỗi 10 giây từ Binance Alpha. Chấm xám = lần cập nhật gần nhất lỗi; trang giữ số cũ.'),
        ('<span class="ai">AI</span> <span class="aib">AI ✦</span>', 'AI', 'AI', 'Ask AI in the search box, or open a short AI read of a Top 6 card. AI text is a summary of the numbers on the page, not advice.', 'Hỏi AI trong ô tìm kiếm, hoặc mở phần AI đọc nhanh trên thẻ Top 6. Nội dung AI chỉ tóm tắt số liệu trên trang, không phải lời khuyên.'),
        ('<span class="bdg r">Pumped</span>', 'Pumped', 'Đã pump', 'Pumped and crashed: once ≥ 5× within 30 days and now far below that peak. Never in the Top 6.', 'Đã pump rồi sập: từng tăng ≥ 5 lần trong 30 ngày và nay thấp hơn nhiều so với đỉnh. Không bao giờ vào Top 6.'),
        ('<span class="bdg r">HOT</span>', 'HOT', 'HOT', 'Binance Alpha marks the coin as hot.', 'Binance Alpha gắn nhãn đang hot.'),
        ('<span class="bdg l">x2</span> <span class="bdg l">x4</span>', '×2 / ×4', '×2 / ×4', 'Alpha Points multiplier: trading volume counts double or more for Alpha Points, so part of the volume is points farming.', 'Hệ số điểm Alpha: volume được tính gấp đôi trở lên, nên một phần volume là cày điểm.'),
        ('<span class="bdg y">1h</span>', '1h / 2h', '1h / 2h', 'Futures funding is paid every 1 or 2 hours (faster than the usual 4–8 h): a sign of a heated market.', 'Funding Futures trả mỗi 1 hoặc 2 giờ (nhanh hơn mức 4–8 giờ thông thường): dấu hiệu thị trường đang nóng.'),
        ('<span class="bdg r">⚠</span>', 'Delist watch', 'Theo dõi gỡ', 'Binance flags the token (off-sell or hidden): it may be delisted.', 'Binance gắn cờ token (ngừng bán hoặc ẩn): có thể bị gỡ niêm yết.'),
        ('<span class="bdg r">Rug risk</span>', 'Rug risk', 'Rủi ro rug', 'Dev, bundlers, snipers and insiders together hold 20% or more.', 'Dev, bundler, sniper và người trong cùng giữ từ 20% trở lên.'),
        ('<span class="bdg r">Dev ↓</span>', 'Dev ↓', 'Dev ↓', 'Dev wallets hold a smaller share than at the last daily snapshot (dev selling).', 'Ví dev giữ ít hơn so với lần lưu hằng ngày trước (dev đang bán).'),
        ('<span class="bdg l">SM +2</span>', 'SM +N', 'SM +N', 'N more smart-money wallets hold it than at the last daily snapshot.', 'Có thêm N ví smart money so với lần lưu hằng ngày trước.'),
        ('<span class="bdg l">7D↑</span>', '7D↑', '7D↑', '7-day breakout: price above the 7-day high with 24h volume at least 2× the 7-day average.', 'Phá đỉnh 7 ngày: giá trên đỉnh 7 ngày, volume 24h gấp ít nhất 2 lần trung bình 7 ngày.'),
        ('<span class="bdg l">Squeeze?</span>', 'Squeeze?', 'Squeeze?', 'Short-squeeze setup: funding ≤ −0.05% and open interest up over 3 days (shorts are crowded).', 'Dấu hiệu short squeeze: funding ≤ −0,05% và OI tăng trong 3 ngày (phe short đông).'),
        ('<span class="bdg l">Early $</span>', 'Early $', 'Tiền sớm', 'Early money: 1h volume ≥ 3× the normal hourly volume (24 h and 7 days) and ≥ $20k, while the price moved less than 3%.', 'Tiền vào sớm: volume 1 giờ ≥ 3 lần mức bình thường (24 giờ và 7 ngày) và ≥ $20k, trong khi giá chạy dưới 3%.'),
        ('<span class="bdg r">Wash?</span>', 'Wash?', 'Wash?', 'Suspected wash trading: 24h volume ≥ 5× the pool liquidity and buys equal sells within 1%. −10 on the potential score.', 'Nghi wash trade: volume 24h ≥ 5 lần thanh khoản và mua bán chênh dưới 1%. Trừ 10 điểm tiềm năng.'),
        ('<span class="bdg l">Futures</span> <span class="bdg l">Spot</span> <span class="bdg l">HODLer</span>', 'News tags', 'Nhãn tin', 'Binance announced a Futures, Spot, HODLer or Alpha listing for the coin in the last 7 days.', 'Binance thông báo niêm yết Futures, Spot, HODLer hoặc Alpha cho coin trong 7 ngày qua.'),
        ('<span class="an">!</span>', 'Anomaly', 'Bất thường', 'Something unusual right now: 1h volume > 3× normal, price > 15% in 1h, Futures vs on-chain gap > 3%, funding beyond ±0.1%, OI +30% in 24h, one-sided flow, new wallets > 10%, or liquidity −20%. Hover for the reason.', 'Có điều bất thường: volume 1 giờ > 3 lần, giá chạy > 15% trong 1 giờ, lệch giá Futures và on-chain > 3%, funding vượt ±0,1%, OI tăng 30% trong 24 giờ, dòng tiền lệch một phía, ví mới > 10%, hoặc thanh khoản giảm 20%. Rê chuột để xem lý do.'),
        ('<span class="fon">ongoing</span>', 'ongoing', 'đang chạy', 'Pump history: the run is still going (no 50% drop from its peak yet).', 'Lịch sử pump: đợt tăng vẫn đang chạy (chưa giảm 50% từ đỉnh).'),
        ('<span class="why">Vol waking</span> <span class="why">Test +30%</span> <span class="why">Perp new</span> <span class="why">Rebound</span>', 'Top 6 reasons', 'Lý do Top 6', 'Why a coin is in the Top 6: volume waking up, a recent +30% test pump, Futures listed ≤ 120 days ago, rebound, Futures volume or momentum.', 'Vì sao coin vào Top 6: volume thức dậy, có nhịp test +30%, Futures mới ≤ 120 ngày, đà hồi, volume Futures hoặc đà tăng.'),
        ('<span class="pot">66<small>/100</small></span>', 'Potential', 'Điểm tiềm năng', 'The Top 6 score (0–100). See How scores work.', 'Điểm Top 6 (0–100). Xem phần Cách chấm điểm.'),
        ('<span class="mono">15/20</span>', 'Score', 'Điểm', '20 criteria: 10 core + 10 strict. Higher = more criteria passed.', '20 tiêu chí: 10 gốc + 10 khắt khe. Cao hơn = đạt nhiều tiêu chí hơn.'),
        ('<span class="rk up">● Low risk</span> <span class="rk y">● Medium risk</span> <span class="rk dn">● High risk</span>', 'Contract risk', 'Rủi ro hợp đồng', 'Safety check of the token contract from Binance’s audit (honeypot, tax, owner rights). Open “Safety” on the token page for the list.', 'Kiểm tra an toàn hợp đồng theo audit của Binance (honeypot, thuế, quyền owner). Mở “An toàn” trên trang coin để xem chi tiết.'),
        ('<span class="up mono">+12.4%</span> <span class="dn mono">−8.3%</span>', 'Colours', 'Màu', 'Green = up, red = down. Market and screener rows get a light green or red tint by their 24h move.', 'Xanh = tăng, đỏ = giảm. Các hàng trong bảng có nền xanh hoặc đỏ nhạt theo biến động 24 giờ.'),
        ('<span class="warn">⚠ MC differs</span>', 'MC differs', 'Vốn hoá lệch', 'Binance Alpha and CoinGecko market caps differ by more than 2× because their circulating supplies differ. Scores use Binance Alpha.', 'Vốn hoá Binance Alpha và CoinGecko lệch hơn 2 lần do lượng lưu hành khác nhau. Điểm dùng số của Binance Alpha.'),
        ('<span class="bdg y">CEX 1.2%</span>', 'To exchanges', 'Lên sàn', 'Estimate: share of supply sent to known exchange wallets in the last 24 h (BSC tokens only). See Supply moved to exchanges.', 'Ước tính: phần nguồn cung chuyển vào ví sàn đã biết trong 24 giờ (chỉ token BSC). Xem mục Nguồn cung chuyển lên sàn.'),
        ('<span class="chip"><i></i>BTW ✕</span>', 'Chips', 'Chip', 'An active filter or a coin in Compare. ✕ removes it.', 'Bộ lọc đang bật hoặc coin trong So sánh. ✕ để bỏ.'),
    ]
    body = ''.join(f'<tr><td class="smp">{s}</td><td><b>{B(n1, n2)}</b><br><span class="mute">{B(m1, m2)}</span></td></tr>' for s, n1, n2, m1, m2 in rows)
    trs = body.split('</tr>')[:-1]; h = (len(trs) + 1) // 2
    tb = lambda r: f'<div class="card tw"><table class="bt"><thead><tr><th>{B("Looks like", "Hình dạng")}</th><th>{B("Meaning", "Ý nghĩa")}</th></tr></thead><tbody>{"".join(x + "</tr>" for x in r)}</tbody></table></div>'
    return f'<div class="two">{tb(trs[:h])}{tb(trs[h:])}</div>'

FEAT = [
 ('top6', 'Top 6', 'Top 6',
  'The six coins with the highest potential score today. Coins that already pumped, rose more than 50% in 7 days, or fail a hard gate are left out. Each card shows price, 24h move, a 7-day sparkline, MC, volume, two reason chips and the AI read. “Also watch” lists the next ones. The track record under it shows how earlier picks did after 7 and 30 days.',
  'Sáu coin có điểm tiềm năng cao nhất hôm nay. Coin đã pump, tăng hơn 50% trong 7 ngày hoặc trượt một cổng bắt buộc thì bị loại. Mỗi thẻ có giá, biến động 24 giờ, đường giá 7 ngày, vốn hoá, volume, hai lý do và phần AI đọc nhanh. “Theo dõi thêm” là các coin kế tiếp. Phần kết quả bên dưới cho biết các lượt chọn trước đó sau 7 và 30 ngày ra sao.'),
 ('market', 'Market table', 'Bảng thị trường',
  'Every token listed on Binance Alpha (all chains), live every 10 seconds: price, 24h, 7-day sparkline, MC, volume, liquidity, holders. Click a column to sort; the column menu chooses columns. Click a row to open the token page.',
  'Mọi token trên Binance Alpha (mọi chain), cập nhật mỗi 10 giây: giá, 24 giờ, đường giá 7 ngày, vốn hoá, volume, thanh khoản, holder. Bấm tiêu đề cột để sắp xếp; menu cột để chọn cột hiện. Bấm một hàng để mở trang coin.'),
 ('screener', 'Screener and sidebar', 'Bảng lọc và thanh bên',
  'Coins that have both Binance Alpha and Binance Futures, scored on 20 criteria. The sidebar holds ready-made views: Discover (Top 6, Squeeze Top 5, all coins, TGE, ×2/×4), Signals (Hunt mode, anomalies, Early money, Suspected wash, breakouts, funding, smart money, dev selling, KOLs), Sort (new on Alpha, top market cap, new on Futures, most traded, gainers, losers, biggest and smallest LP), Liquidity, Holders, Safety and My (watchlist, wallet). Each item puts ?s=… in the address bar, so you can share it. The time buttons (1h · 24h · 7d · 30d · 90d · All) change the % column.',
  'Các coin có cả Binance Alpha và Binance Futures, chấm theo 20 tiêu chí. Thanh bên có sẵn các mục: Khám phá (Top 6, Squeeze Top 5, tất cả coin, TGE, ×2/×4), Tín hiệu (Hunt mode, bất thường, Tiền vào sớm, Nghi wash, phá đỉnh, funding, smart money, dev bán, KOL), Sắp xếp (mới lên Alpha, vốn hoá lớn nhất, mới lên Futures, giao dịch nhiều, tăng mạnh, giảm mạnh, LP lớn và nhỏ nhất), Thanh khoản, Holder, An toàn và Của tôi (watchlist, ví). Mỗi mục ghi ?s=… lên thanh địa chỉ để bạn chia sẻ. Các nút thời gian (1h · 24h · 7d · 30d · 90d · All) đổi cột %.'),
 ('filters', 'Filters', 'Bộ lọc',
  'Open Filters for number limits (MC, volume/MC, top 10 holders, holders, potential, funding, open interest, dev share…), chain, criteria that must pass, “Early money only” and the Wash choice (show all / hide suspected wash / only suspected wash). Every active filter shows as a chip with ✕. In the market table, “Filters” opens one window with every filter group, a live match count, Reset and Apply. The link button copies a link to the exact view.',
  'Mở Bộ lọc để đặt giới hạn số (vốn hoá, volume/vốn hoá, top 10 ví, holder, điểm tiềm năng, funding, OI, phần dev…), chain, tiêu chí bắt buộc đạt, “Chỉ coin tiền vào sớm” và ô Wash (hiện tất cả / ẩn nghi wash / chỉ nghi wash). Mỗi bộ lọc đang bật hiện thành chip có ✕. Ở bảng thị trường, “Bộ lọc” mở một cửa sổ có mọi nhóm lọc, số coin khớp cập nhật ngay, Đặt lại và Áp dụng. Nút link sao chép đường dẫn tới đúng góc nhìn này.'),
 ('saved', 'Saved filters and Telegram alerts', 'Bộ lọc đã lưu và báo Telegram',
  '“Save filter” keeps a named filter in this browser; saved filters show as chips you can click. “Alert on Telegram” opens the bot with the same filter: it messages you when a new coin starts to match (checked every 10 minutes). The bot follows number filters and criteria only (not chain, search or a sidebar view).',
  '“Lưu bộ lọc” giữ bộ lọc có tên trong trình duyệt này; bộ lọc đã lưu hiện thành chip để bấm dùng lại. “Báo qua Telegram” mở bot với cùng bộ lọc: bot nhắn khi có coin mới khớp (kiểm tra mỗi 10 phút). Bot chỉ theo bộ lọc số và tiêu chí (không gồm chain, tìm kiếm hay mục ở thanh bên).'),
 ('futures', 'Futures data', 'Dữ liệu Futures',
  'For coins with a Binance perpetual: funding rate and interval, open interest (OI / MC, 1-day and 3-day change), long/short ratio and Futures volume. “Squeeze Top 5” ranks crowded shorts each day, week and month.',
  'Với coin có hợp đồng vĩnh cửu trên Binance: funding và chu kỳ funding, OI (OI / vốn hoá, thay đổi 1 và 3 ngày), tỉ lệ long/short và volume Futures. “Squeeze Top 5” xếp hạng các coin phe short đông theo ngày, tuần và tháng.'),
 ('compare', 'Compare', 'So sánh',
  'Pick 2–20 coins in the Compare section (search with suggestions, or “+ Compare” on a token page). One table shows the numbers side by side; the chart shows % change since the start of the period (7D, 30D, 90D, 1Y). Views: Overlay (with Linear or Log scale), Small multiples (one mini chart per coin, the default from 8 coins) and Candles (daily candles per coin on one shared time axis, with a crosshair that follows across all panels). Hover or tap a coin to highlight it. The optional “CoinGecko MC” column adds CoinGecko’s market cap. “Save image” and “Share to X” first show a preview, where you choose chart + table, chart or table, and copy a link that reopens the same comparison.',
  'Chọn 2–20 coin trong mục So sánh (ô tìm có gợi ý, hoặc “+ So sánh” trên trang coin). Một bảng đặt các chỉ số cạnh nhau; biểu đồ cho thấy % thay đổi từ đầu kỳ (7D, 30D, 90D, 1Y). Các chế độ: Chồng (thang Tuyến tính hoặc Log), Lưới nhỏ (mỗi coin một biểu đồ nhỏ, mặc định từ 8 coin) và Nến (nến ngày từng coin trên cùng một trục thời gian, có crosshair chạy theo mọi ô). Rê chuột hoặc chạm vào coin để làm nổi. Cột tuỳ chọn “Vốn hoá CoinGecko” thêm vốn hoá theo CoinGecko. “Lưu ảnh” và “Chia sẻ lên X” hiện bản xem trước, nơi bạn chọn biểu đồ + bảng, chỉ biểu đồ hoặc chỉ bảng, và sao chép link mở lại đúng phần so sánh này.'),
 ('token', 'Token page', 'Trang coin',
  'Open any coin (click a row or search). You get the market cap (Binance Alpha, plus CoinGecko when it has the coin), price and 24h, safety summary, a one-line summary, key numbers, a candle chart (1H to All, MA/EMA, Bollinger, log), holder breakdown (top 10, dev, bundlers, smart money, KOLs, new wallets), the 20 criteria, the potential score with its parts, supply sent to exchanges (BSC), and buttons to share, watch, compare or set a Telegram alert.',
  'Mở bất kỳ coin nào (bấm một hàng hoặc tìm kiếm). Trang có vốn hoá (Binance Alpha, kèm CoinGecko nếu có), giá và 24 giờ, tóm tắt an toàn, một dòng tóm tắt, các số chính, biểu đồ nến (1H đến All, MA/EMA, Bollinger, log), phân bổ holder (top 10, dev, bundler, smart money, KOL, ví mới), 20 tiêu chí, điểm tiềm năng và các phần của nó, nguồn cung chuyển lên sàn (BSC), cùng các nút chia sẻ, theo dõi, so sánh hoặc đặt báo Telegram.'),
 ('cex', 'Supply moved to exchanges', 'Nguồn cung chuyển lên sàn',
  'For BSC tokens only: the share of total supply sent in the last 24 hours to known exchange wallets (Binance, OKX, Bitget, Gate, MEXC, KuCoin, HTX and a few more, taken from public Etherscan/BscScan name tags and listed in the repo; Bybit has no public tags, so it is not counted). It is read from public BSC transfer logs and refreshed about every hour; when it is over 6 hours old or covers under 20 hours, nothing is shown. It is an estimate: only wallets on our list count, and it cannot tell who sent the tokens (Binance only gives the dev share as a %). The Filters toggle “≥ 1% of supply to exchanges in 24h” and the bot channel /sub cex use it.',
  'Chỉ với token BSC: phần trăm tổng cung được chuyển trong 24 giờ qua vào các ví sàn đã biết (Binance, OKX, Bitget, Gate, MEXC, KuCoin, HTX và vài sàn khác, lấy từ nhãn công khai của Etherscan/BscScan và có danh sách trong repo; Bybit chưa có nhãn công khai nên chưa được tính). Số liệu đọc từ log chuyển token công khai trên BSC, cập nhật khoảng mỗi giờ; nếu số liệu cũ hơn 6 giờ hoặc chưa đủ 20 giờ thì không hiện. Đây là ước tính: chỉ tính ví có trong danh sách, và không biết ai là người gửi (Binance chỉ cho biết phần của dev dưới dạng %). Công tắc “≥ 1% nguồn cung lên sàn trong 24h” trong Bộ lọc và kênh bot /sub cex dùng số này.'),
 ('tge', 'TGE / Airdrop', 'TGE / Airdrop',
  'Upcoming and past Binance Wallet TGEs and Alpha airdrops: time, points needed, amount, claim price and how the price moved since. The Alpha points calculator estimates your points from balance and volume.',
  'TGE trên Binance Wallet và airdrop Alpha sắp tới và đã qua: thời gian, điểm cần, số lượng, giá lúc claim và giá đã đi thế nào sau đó. Máy tính điểm Alpha ước tính điểm của bạn từ số dư và volume.'),
 ('pumps', 'Pump history', 'Lịch sử pump',
  'The biggest runs on Binance Alpha (30-day low to high). “ongoing” marks a run that is still going.',
  'Các đợt tăng lớn nhất trên Binance Alpha (từ đáy 30 ngày lên đỉnh). “đang chạy” đánh dấu đợt tăng vẫn chưa kết thúc.'),
 ('heat', 'Heatmap', 'Bản đồ nhiệt',
  'Every Alpha coin as a tile, sized by market cap or volume and coloured by the move. Share makes an image.',
  'Mỗi coin Alpha là một ô, kích thước theo vốn hoá hoặc volume, màu theo biến động. Nút chia sẻ tạo ảnh.'),
 ('hunt', 'Hunt mode', 'Hunt mode',
  'Coins moving in the last 15 minutes, refreshed live.',
  'Các coin đang chạy trong 15 phút gần nhất, cập nhật liên tục.'),
 ('focus', 'Focus mode', 'Chế độ tập trung',
  'The frame button in the header hides the sidebar and everything except the Top 6 and the tables. Press it again to go back. Desktop only.',
  'Nút khung trên thanh trên cùng ẩn thanh bên và mọi thứ trừ Top 6 và các bảng. Bấm lại để quay về. Chỉ trên máy tính.'),
 ('app', 'Install as an app', 'Cài như ứng dụng',
  'On a phone, use “Add to Home Screen” (Safari) or “Install app” (Chrome). The installed app has a bottom tab bar and opens links in your browser.',
  'Trên điện thoại, dùng “Thêm vào màn hình chính” (Safari) hoặc “Cài đặt ứng dụng” (Chrome). Ứng dụng đã cài có thanh tab dưới cùng và mở link bằng trình duyệt.'),
]

def feats():
    return '<div class="fgrid">' + ''.join(f'<div class="fcard"><h3 id="{k}">{B(t1, t2)}<a class="anc" href="#{k}" aria-label="Link">#</a></h3>{P(d1, d2)}</div>' for k, t1, t2, d1, d2 in FEAT) + '</div>'

CMDS = [
 ('/token STAR', 'Quick look-up (or just type STAR)', 'Tra nhanh (hoặc gõ luôn STAR)'),
 ('/coin MYX', 'Full 20-criteria score', 'Điểm đủ 20 tiêu chí'),
 ('/top6', "Today's Top 6 potential coins", 'Top 6 coin tiềm năng hôm nay'),
 ('/criteria', 'How the 20 criteria work', '20 tiêu chí hoạt động thế nào'),
 ('/airdrops', 'Upcoming and past Alpha airdrops', 'Airdrop Alpha sắp tới và đã qua'),
 ('/alerts', 'Coins pumping now + new Futures listings', 'Coin đang pump + coin mới lên Futures'),
 ('/watch STAR', 'Ping me when it moves ±20%', 'Nhắn khi coin chạy ±20%'),
 ('/alert STAR &gt;0.05', 'One-time price alert', 'Báo giá một lần'),
 ('/sub …', 'Reports and signal channels (below)', 'Báo cáo và kênh tín hiệu (bên dưới)'),
 ('/filter · /unfilter N', 'Saved filter from the website (opened by “Alert on Telegram”) · remove one', 'Bộ lọc đã lưu từ web (mở bằng “Báo qua Telegram”) · bỏ một bộ lọc'),
 ('/list', 'What I saved', 'Xem mình đã lưu gì'),
 ('/stop', 'Delete it all', 'Xoá hết'),
 ('/lang · /help', 'Change language · this list', 'Đổi ngôn ngữ · danh sách lệnh'),
]
SUBS = [
 ('weekly', 'Monday report on your watchlist', 'Báo cáo thứ Hai về watchlist của bạn'),
 ('airdrop', 'Airdrop within 24 h, and a claim reminder 15 minutes before', 'Airdrop trong 24 giờ, và nhắc claim trước 15 phút'),
 ('moves', 'Big moves: ±10% in 1 h with ≥ $100k volume; max 1 per coin per 6 h, 3 messages an hour, grouped', 'Biến động lớn: ±10% trong 1 giờ, volume ≥ $100k; mỗi coin tối đa 1 lần/6 giờ, tối đa 3 tin/giờ, gộp tin'),
 ('top6', "This week's Top 6, every Monday", 'Top 6 tuần này, mỗi thứ Hai'),
 ('early', 'Early money: 1h volume ≥ 3× normal, price flat', 'Tiền vào sớm: volume 1 giờ ≥ 3 lần bình thường, giá đi ngang'),
 ('brk', '7-day breakout with 2× volume', 'Phá đỉnh 7 ngày với volume gấp 2'),
 ('fund', 'Funding far from normal (≥ 0.05%)', 'Funding lệch xa bình thường (≥ 0,05%)'),
 ('kol', 'Held by Binance-tagged KOLs', 'Được ví KOL (Binance gắn nhãn) nắm giữ'),
 ('mul', 'Alpha points ×2 / ×4', 'Điểm Alpha ×2 / ×4'),
 ('cex', '≥ 1% of supply moved to exchanges in 24 h (BSC, estimate)', '≥ 1% nguồn cung chuyển lên sàn trong 24 giờ (BSC, ước tính)'),
]
def bot():
    c = ''.join(f'<tr><td class="cmd">{a}</td><td>{B(b, v)}</td></tr>' for a, b, v in CMDS)
    s = ''.join(f'<tr><td class="cmd">/sub {a}</td><td>{B(b, v)}</td></tr>' for a, b, v in SUBS)
    return (P('Open <a href="https://t.me/ZeroBotsAlphaBot" target="_blank" rel="noopener">@ZeroBotsAlphaBot</a> and press Start. Every alert is opt-in, and /stop deletes everything the bot saved about you. Auto news goes to the <a href="https://t.me/BNBAlphaRadar" target="_blank" rel="noopener">@BNBAlphaRadar</a> channel.',
              'Mở <a href="https://t.me/ZeroBotsAlphaBot" target="_blank" rel="noopener">@ZeroBotsAlphaBot</a> và bấm Start. Mọi thông báo đều do bạn tự bật, và /stop xoá mọi thứ bot đã lưu về bạn. Tin tự động đăng ở kênh <a href="https://t.me/BNBAlphaRadar" target="_blank" rel="noopener">@BNBAlphaRadar</a>.')
            + f'<div class="two"><div><div class="card tw"><table><thead><tr><th>{B("Command", "Lệnh")}</th><th>{B("What it does", "Chức năng")}</th></tr></thead><tbody>{c}</tbody></table></div></div><div>'
            + f'<h3 id="sub">{B("/sub options", "Các lựa chọn /sub")}<a class="anc" href="#sub" aria-label="Link">#</a></h3>'
            + P('Turn one on with <code>/sub moves</code>, off with <code>/unsub moves</code>.', 'Bật bằng <code>/sub moves</code>, tắt bằng <code>/unsub moves</code>.')
            + f'<div class="card tw"><table><tbody>{s}</tbody></table></div></div></div>')

FAQ = [
 ('Is this financial advice?', 'Đây có phải lời khuyên đầu tư không?', 'No. Alpha Radar shows public data and a transparent score. It does not tell you to buy or sell.', 'Không. Alpha Radar hiển thị dữ liệu công khai và một điểm số minh bạch. Trang không khuyên bạn mua hay bán.'),
 ('Where does the data come from?', 'Dữ liệu lấy từ đâu?', 'Binance Alpha and Binance Futures public APIs, Binance announcements, CoinGecko (second market cap) and public BSC transfer logs. Sources are listed at the bottom of the main page.', 'API công khai của Binance Alpha và Binance Futures, thông báo của Binance, CoinGecko (vốn hoá thứ hai) và log chuyển token công khai trên BSC. Nguồn được liệt kê ở cuối trang chính.'),
 ('How often does it update?', 'Bao lâu cập nhật một lần?', 'Prices every 10 seconds; scores and Futures data every 15 minutes; CoinGecko market cap every 6 hours; holder snapshots daily.', 'Giá mỗi 10 giây; điểm và dữ liệu Futures mỗi 15 phút; vốn hoá CoinGecko mỗi 6 giờ; ảnh chụp holder mỗi ngày.'),
 ('Why is a coin I like not in the Top 6?', 'Sao coin mình thích không có trong Top 6?', 'It may have no Binance Futures, have already pumped, be up more than 50% in 7 days, or fail a hard gate. Open the token page to see its score and parts.', 'Có thể coin chưa có Futures trên Binance, đã pump, tăng hơn 50% trong 7 ngày hoặc trượt một cổng bắt buộc. Mở trang coin để xem điểm và các phần.'),
 ('Why do two market caps differ?', 'Sao hai con số vốn hoá khác nhau?', 'Binance Alpha and CoinGecko can use different circulating supplies. Scores always use Binance Alpha’s number.', 'Binance Alpha và CoinGecko có thể dùng lượng lưu hành khác nhau. Điểm luôn dùng số của Binance Alpha.'),
 ('Does the site store my data?', 'Trang có lưu dữ liệu của tôi không?', 'Watchlist, saved filters, theme and language stay in your browser. The bot stores only your chat id and what you subscribed to; /stop deletes it.', 'Watchlist, bộ lọc đã lưu, giao diện và ngôn ngữ nằm trong trình duyệt của bạn. Bot chỉ lưu chat id và những gì bạn đăng ký; /stop sẽ xoá.'),
]
def faq():
    return '<div class="faq">' + ''.join(f'<details><summary>{B(q1, q2)}</summary>{P(a1, a2)}</details>' for q1, q2, a1, a2 in FAQ) + '</div>'

SECS = [
 ('start', 'Getting started', 'Bắt đầu', lambda: P('Alpha Radar scores every coin on Binance Alpha that also trades on Binance Futures, and lists every Alpha token live. Start with the Top 6 on the home page, open a coin for details, use Filters or the sidebar to narrow the list, and Compare to put coins side by side. Switch language with EN/VI and the theme with the moon button in the header.',
      'Alpha Radar chấm điểm mọi coin trên Binance Alpha có giao dịch Futures trên Binance, và liệt kê mọi token Alpha theo thời gian thực. Bắt đầu với Top 6 ở trang chủ, mở một coin để xem chi tiết, dùng Bộ lọc hoặc thanh bên để thu hẹp danh sách, và So sánh để đặt các coin cạnh nhau. Đổi ngôn ngữ bằng nút EN/VI và giao diện bằng nút mặt trăng trên thanh trên cùng.')
      + LI([('Search: type a symbol, name or contract; press <code>/</code> to jump to it.', 'Tìm kiếm: gõ mã, tên hoặc địa chỉ hợp đồng; bấm <code>/</code> để nhảy tới ô tìm.'),
            ('Watchlist: ☆ on any row or token page.', 'Watchlist: ☆ trên mỗi hàng hoặc trang coin.'),
            ('Every view has a link you can share (link button next to Filters).', 'Mỗi góc nhìn đều có link để chia sẻ (nút link cạnh Bộ lọc).')])),
 ('badges', 'Icons, tags and badges', 'Biểu tượng, nhãn và huy hiệu', badges),
 ('features', 'Pages and features', 'Các trang và tính năng', feats),
 ('scores', 'How scores work', 'Cách chấm điểm', lambda: P('Two numbers. <b>Score /20</b>: 10 core criteria (on Alpha and Futures, not on Binance Spot or a Korean exchange, no pump-and-crash, MC $10M–$100M, Futures volume, price structure, unlocks, holder concentration) plus 10 strict ones. <b>Potential /100</b>: the Top 6 score, built from hard gates and weighted parts (price structure, volume, signals such as volume waking up or a test pump, funding, concentration, unlocks), minus 10 for suspected wash volume. It is checked against past data and its live track record is published.',
      'Hai con số. <b>Điểm /20</b>: 10 tiêu chí gốc (có trên Alpha và Futures, chưa lên Binance Spot hay sàn Hàn, không pump rồi sập, vốn hoá $10M–$100M, volume Futures, cấu trúc giá, mở khoá, độ tập trung holder) cộng 10 tiêu chí khắt khe. <b>Điểm tiềm năng /100</b>: điểm Top 6, gồm các cổng bắt buộc và các phần có trọng số (cấu trúc giá, volume, tín hiệu như volume thức dậy hoặc nhịp test, funding, độ tập trung, mở khoá), trừ 10 nếu nghi wash volume. Công thức được kiểm tra trên dữ liệu cũ và kết quả thực tế được công khai.')
      + P('<a href="/formula">Read the full formula →</a>', '<a href="/formula">Xem công thức đầy đủ →</a>')),
 ('bot', 'Telegram bot', 'Bot Telegram', bot),
 ('faq', 'FAQ', 'Câu hỏi thường gặp', faq),
 ('disclaimer', 'Disclaimer', 'Miễn trừ trách nhiệm', lambda: f'<div class="card disc">{P("Information only. Not financial advice. Crypto is very risky and Alpha tokens can lose most of their value quickly. Data can be late or wrong. Do your own research.", "Chỉ để tham khảo. Không phải lời khuyên tài chính. Crypto rủi ro rất cao và token Alpha có thể mất phần lớn giá trị rất nhanh. Dữ liệu có thể chậm hoặc sai. Hãy tự tìm hiểu kỹ.")}</div>'),
]
toc = '<ol>' + ''.join(f'<li><a href="#{k}">{B(a, b)}</a></li>' for k, a, b, _ in SECS) + '</ol>'
body = ''.join(f'<section id="{k}"><h2><span class="n">{i+1:02d}</span>{B(a, b)}<a class="anc" href="#{k}" aria-label="Link">#</a></h2>{f()}</section>' for i, (k, a, b, f) in enumerate(SECS))
script = F[F.index('<script>\n(function(){'):]
script = script[:script.index("  const p=v=>v==null?'—':v+'%';")] + '})();\n</script>\n</body>\n</html>\n'
out = (head + css + '</style>\n</head>\n<body>\n' + hdr + '\n<main class="wrap">\n<div class="hero">\n  <div class="eyebrow">Alpha Radar · Docs</div>\n'
       + f'  <h1>{B("User Guide", "Hướng dẫn sử dụng")}</h1>\n'
       + f'  <p class="lead">{B("Everything on the site explained: pages, badges, filters, scores and the Telegram bot.", "Giải thích mọi thứ trên trang: các trang, nhãn, bộ lọc, điểm số và bot Telegram.")}</p>\n</div>\n'
       + f'<div class="grid">\n<aside class="toc"><h4>{B("On this page", "Trong trang")}</h4>{toc}</aside>\n<article>\n<details class="tocm"><summary>{B("On this page", "Trong trang")}</summary>{toc}</details>\n'
       + body + '\n</article>\n</div>\n</main>\n' + foot + '\n' + script)
io.open('docs.html', 'w', encoding='utf-8', newline='\n').write(out)
print(len(out))
