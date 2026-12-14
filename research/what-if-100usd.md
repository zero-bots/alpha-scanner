# What-if: mỗi token bỏ $100 thì lãi bao nhiêu?

Dữ liệu: nến ngày Binance Alpha (cùng nguồn trang alpha.zerobots.network dùng), lấy lúc 2026-12-14 15:01 UTC. Giá đóng cửa hôm nay (2026-12-14) là nến đang chạy. Chỉ dùng giá đóng cửa ngày. Chỉ để tham khảo, không phải lời khuyên đầu tư.

## Tổng

| Kịch bản | Số coin | Vốn | Giá trị cuối | Lãi/lỗ | Bội số |
|---|---:|---:|---:|---:|---:|
| A. Coin trên trang Lịch sử pump: mua ở đáy, bán 90% đỉnh | 68 | $6,800 | $56,762 | $49,962 | 8.35x |
| B1. Mọi token Alpha: mua giá niêm yết, bán 90% đỉnh | 285 | $28,500 | $203,251 | $174,751 | 7.13x |
| B2. Mọi token Alpha: mua giá niêm yết, giữ tới hôm nay | 285 | $28,500 | $68,092 | $39,592 | 2.39x |

- B2: 35/285 coin còn trên giá niêm yết; trung vị còn $19 trên mỗi $100. Lãi tổng đến từ vài coin rất lớn (BTW một mình $51,404).
- B1: 81/285 coin dù bán ở 90% đỉnh vẫn lỗ, vì giá đóng cửa cao nhất chưa từng vượt giá niêm yết quá 11%.
- Không có dữ liệu: A 4 coin (TRUST, VVV, PLAY, MEME); B 95/380 coin trong danh sách Alpha (phần lớn là cổ phiếu token hoá đuôi "on", không có nến Alpha), bị loại khỏi tổng.

## Cách tính
- A: danh sách = "Bảng vàng" (lần pump lớn nhất của từng coin, gồm cả lần đang chạy) + "Đang pump" (24h ≥ +30% hoặc 7 ngày ≥ +80%), bỏ trùng. Mua = giá đóng cửa ngày bắt đầu nhịp pump theo trang (ngày có đáy). Đỉnh = giá đóng cửa cao nhất từ ngày mua đến ngày đỉnh của nhịp. Coin chỉ ở "Đang pump" mà không có nhịp trong bảng vàng: mua ở giá đóng cửa thấp nhất 30 ngày, đỉnh = đóng cửa cao nhất sau đó. Bán = 90% đỉnh.
- B: mua = giá đóng cửa ngày đầu tiên có nến; B1 bán = 90% giá đóng cửa cao nhất từ đó tới nay; B2 = giá đóng cửa hôm nay.
- Giá đóng cửa thấp hơn giá cao nhất trong ngày (râu nến) mà trang dùng cho bội số pump: ví dụ COAI đóng cửa cao nhất $14,90, còn râu lên tới $46,1.
- Chi tiết từng coin: what-if-100usd.csv.

## Vì sao A không thực tế
- Nhìn lại sau khi biết kết quả: danh sách A chỉ gồm coin đã pump, không tính các coin mua vào rồi không pump.
- Mua đúng đáy và bán gần đỉnh gần như không làm được; giá ngày bắt đầu và đỉnh chỉ biết được sau đó.
- Thanh khoản mỏng và trượt giá: coin Alpha nhỏ, lệnh bán sát đỉnh thường khớp thấp hơn nhiều.
- Phí giao dịch/gas không tính. Giá đóng cửa ngày, không phải giá trong ngày.
- B1 cũng nhìn lại (biết đỉnh); B2 là con số "mua đại rồi giữ" trung thực nhất.

## Top 10 của A
| Coin | Mua (ngày, giá) | Đỉnh (ngày, giá) | Giá trị | Lãi |
|---|---|---|---:|---:|
| RAVE | 2026-04-02 · $0.2547 | 2026-04-17 · $22.0744 | $7,801 | $7,701 |
| COAI | 2025-09-26 · $0.1722 | 2025-10-12 · $14.8970 | $7,784 | $7,684 |
| MYX | 2025-07-13 · $0.08117 | 2025-08-08 · $1.6943 | $1,879 | $1,779 |
| VELVET | 2026-06-02 · $0.09283 | 2026-06-28 · $1.8896 | $1,832 | $1,732 |
| EVAA | 2026-11-08 · $1.1383 | 2026-12-02 · $18.9517 | $1,498 | $1,398 |
| AKE | 2026-07-15 · $0.0006756 | 2026-08-14 · $0.01063 | $1,416 | $1,316 |
| FIGHT | 2026-10-18 · $0.002580 | 2026-12-14 · $0.03987 | $1,391 | $1,291 |
| M | 2025-07-04 · $0.05393 | 2025-07-11 · $0.7000 | $1,168 | $1,068 |
| AIN | 2026-10-02 · $0.02432 | 2026-11-01 · $0.2910 | $1,077 | $977 |
| AIOT | 2026-03-29 · $0.01012 | 2026-04-28 · $0.1150 | $1,024 | $924 |

---

# v2 full list: $100 vào MỌI token từng niêm yết trên Binance Alpha, giữ tới 2026-12-14

Dữ liệu lấy lúc 2026-12-14 15:39 UTC. Chỉ dùng giá đóng cửa ngày. Chỉ để tham khảo, không phải lời khuyên đầu tư.

Nguồn:
- Danh sách: API danh sách token Binance Alpha. Gồm cả token đã gỡ (offline). Token bị gỡ trước khi Binance còn giữ trong danh sách này thì không biết được.
- Giá: nến ngày Binance Alpha. Token đã lên Binance Spot thì nối giá Spot sau khi nến Alpha dừng. Token không có nến Binance thì lấy nến DEX từ GeckoTerminal; bản miễn phí chỉ có khoảng 180 ngày gần nhất.
- 165 token không có giá đúng ngày niêm yết: niêm yết trước khi Alpha có nến (trước 04/2025), hoặc chỉ có nến DEX từ sau đó. Các token này được tính mua ở giá đóng cửa sớm nhất tìm được, có ghi rõ ngày trong cột flag của CSV.
- Giá hôm nay: giá đóng cửa mới nhất. Token đã gỡ khỏi Alpha thì dùng giá hiện tại trong danh sách Binance Wallet (giá on-chain).
- Không tìm thấy giá thì tính $100 = $0 (Kevin yêu cầu).
- Từng coin và nguồn giá: what-if-v2.csv. Bản máy đọc: what-if-v2.json.

## 1. Tổng (crypto, không gồm cổ phiếu token hoá)

| Nhóm | Số token | Tính = $0 | Vốn | Giá trị hôm nay | Bội số | Trên giá niêm yết | Trung vị mỗi $100 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Tất cả crypto | 610 | 5 | $61,000 | $71,418 | 1.17x | 41 | $8.19 |
| Đã gỡ khỏi Alpha (delist) | 215 | 5 | $21,500 | $1,749 | 0.08x | 2 | $0.53 |
| Đã lên Binance Spot | 118 | 0 | $11,800 | $3,590 | 0.30x | 8 | $13.03 |
| Còn trên Alpha | 277 | 0 | $27,700 | $66,080 | 2.39x | 31 | $19.52 |
| Cổ phiếu token hoá (riêng) | 80 | 44 | $8,000 | $3,193 | 0.40x | 13 | $0.00 |

- Bỏ coin lãi nhất (BTW $50,304): $60,900 → $21,114 (0.35x).
- 5 coin đóng góp nhiều nhất: BTW $50,304, PIEVERSE $3,742, M $1,115, BR $457, CAP $444.
- Nhìn lại, bán ở 90% giá đóng cửa cao nhất: $61,000 → $263,470 (4.32x). Không ai làm được vì phải biết trước đỉnh.
- DCA $100 mỗi ngày mỗi token, từ ngày niêm yết tới nay: vốn $21,165,000 → $14,230,542 (0.67x). Coin hết nến thì ngừng mua.

## 2. Phân bố: $100 hôm nay còn bao nhiêu
| Còn lại | Số token |
|---|---:|
| $0–$10 | 326 |
| $10–$50 | 182 |
| $50–$100 | 61 |
| $100–$200 | 29 |
| $200–$1000 | 9 |
| trên $1000 | 3 |

## 3. Theo tháng niêm yết
| Tháng | Số token | Vốn | Giá trị hôm nay | % còn trên giá niêm yết |
|---|---:|---:|---:|---:|
| 2024-12 | 53 | $5,300 | $1,608 | 1.9% |
| 2025-01 | 29 | $2,900 | $591 | 3.4% |
| 2025-02 | 27 | $2,700 | $934 | 7.4% |
| 2025-03 | 16 | $1,600 | $580 | 6.3% |
| 2025-04 | 28 | $2,800 | $539 | 3.6% |
| 2025-05 | 40 | $4,000 | $629 | 5% |
| 2025-06 | 43 | $4,300 | $1,015 | 4.7% |
| 2025-07 | 43 | $4,300 | $1,796 | 4.7% |
| 2025-08 | 43 | $4,300 | $914 | 4.7% |
| 2025-09 | 50 | $5,000 | $556 | 0% |
| 2025-10 | 46 | $4,600 | $605 | 2.2% |
| 2025-11 | 32 | $3,200 | $4,523 | 12.5% |
| 2025-12 | 28 | $2,800 | $1,310 | 14.3% |
| 2026-01 | 37 | $3,700 | $1,304 | 10.8% |
| 2026-02 | 15 | $1,500 | $724 | 20% |
| 2026-03 | 22 | $2,200 | $51,090 | 13.6% |
| 2026-04 | 8 | $800 | $177 | 0% |
| 2026-05 | 9 | $900 | $349 | 22.2% |
| 2026-06 | 6 | $600 | $661 | 33.3% |
| 2026-07 | 4 | $400 | $214 | 25% |
| 2026-08 | 6 | $600 | $274 | 16.7% |
| 2026-09 | 17 | $1,700 | $506 | 0% |
| 2026-10 | 4 | $400 | $175 | 0% |
| 2026-11 | 2 | $200 | $175 | 50% |
| 2026-12 | 2 | $200 | $168 | 50% |

## 4. Top 10 và bottom 10
| Top 10 | $100 còn |  | Bottom 10 (có giá) | $100 còn |
|---|---:|---|---|---:|
| BTW | $50,304 |  | PORT3 | $0.00 |
| PIEVERSE | $3,742 |  | H | $0.00 |
| M | $1,115 |  | YALA | $0.00 |
| BR | $457 |  | SHARDS | $0.00 |
| CAP | $444 |  | MM | $0.00 |
| APX | $377 |  | TAC | $0.00 |
| TAG | $332 |  | MORE | $0.01 |
| UB | $272 |  | SWTCH | $0.01 |
| Q | $259 |  | DARKSTAR | $0.01 |
| ARIA | $239 |  | PLANCK | $0.01 |

## 5. Toàn bộ token đã gỡ khỏi Alpha (215): $100 còn bao nhiêu
Tổng: $21,500 → $1,749. 5 token không tìm thấy giá, tính = $0.

| Coin | Niêm yết | Hết nến Alpha | $100 còn | Trạng thái | Nguồn giá |
|---|---|---|---:|---|---|
| APX | 2024-12-18 | 2025-09-19 | $377 | mua ở giá sớm nhất 2025-04-21 (niêm yết 2024-12-18); hết nến Binance từ 2025-09-19, giá on-chain | binance-alpha |
| TAOCAT | 2025-01-02 | — | $178 | mua ở giá sớm nhất 2025-08-19 (niêm yết 2025-01-02) | geckoterminal |
| GOUT | 2024-12-24 | — | $95 | mua ở giá sớm nhất 2026-06-15 (niêm yết 2024-12-24) | geckoterminal |
| FOGO | 2026-01-15 | 2026-01-15 | $86 | hết nến Binance từ 2026-01-15, giá on-chain; 0 volume 24h, giá có thể cũ | binance-alpha |
| OPUS | 2025-01-06 | — | $71 | mua ở giá sớm nhất 2026-06-12 (niêm yết 2025-01-06) | geckoterminal |
| COCO | 2024-12-30 | — | $71 | mua ở giá sớm nhất 2026-06-08 (niêm yết 2024-12-30) | geckoterminal |
| ELIZA | 2025-01-03 | — | $56 | mua ở giá sớm nhất 2026-06-14 (niêm yết 2025-01-03) | geckoterminal |
| WHALES | 2024-12-23 | — | $51 | mua ở giá sớm nhất 2026-06-14 (niêm yết 2024-12-23) | geckoterminal |
| FAI | 2025-01-09 | — | $50 | mua ở giá sớm nhất 2026-06-15 (niêm yết 2025-01-09) | geckoterminal |
| BSU | 2025-08-09 | 2026-05-14 | $50 | hết nến Binance từ 2026-05-14, giá on-chain; 0 volume 24h, giá có thể cũ | binance-alpha |
| SIREN | 2025-02-19 | 2026-12-14 | $46 | mua ở giá sớm nhất 2025-04-17 (niêm yết 2025-02-19) | binance-alpha |
| MLG | 2025-02-11 | — | $38 | mua ở giá sớm nhất 2026-06-15 (niêm yết 2025-02-11) | geckoterminal |
| LUNAI | 2024-12-19 | — | $31 | mua ở giá sớm nhất 2026-06-15 (niêm yết 2024-12-19) | geckoterminal |
| GAME | 2024-12-24 | — | $29 | mua ở giá sớm nhất 2026-06-15 (niêm yết 2024-12-24) | geckoterminal |
| WMTX | 2026-01-26 | 2026-12-14 | $28 | đang giao dịch | binance-alpha |
| SKI | 2024-12-30 | — | $27 | mua ở giá sớm nhất 2026-06-15 (niêm yết 2024-12-30) | geckoterminal |
| PAIN | 2025-02-26 | 2025-10-28 | $26 | mua ở giá sớm nhất 2025-07-01 (niêm yết 2025-02-26); hết nến Binance từ 2025-10-28, giá on-chain | binance-alpha |
| VERTAI | 2025-01-09 | — | $26 | mua ở giá sớm nhất 2026-06-15 (niêm yết 2025-01-09) | geckoterminal |
| ORDER | 2024-12-23 | 2025-07-17 | $24 | mua ở giá sớm nhất 2025-04-17 (niêm yết 2024-12-23); hết nến Binance từ 2025-07-17, giá on-chain | binance-alpha |
| SPACE | 2026-01-23 | 2026-12-14 | $21 | đang giao dịch | binance-alpha |
| VADER | 2025-01-09 | — | $20 | mua ở giá sớm nhất 2026-06-15 (niêm yết 2025-01-09) | geckoterminal |
| SEKOIA | 2025-01-16 | — | $18 | mua ở giá sớm nhất 2026-03-04 (niêm yết 2025-01-16) | geckoterminal |
| UFD | 2024-12-24 | 2026-01-29 | $18 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2024-12-24); hết nến Binance từ 2026-01-29, giá on-chain | binance-alpha |
| LN | 2025-07-25 | 2026-05-29 | $15 | hết nến Binance từ 2026-05-29, giá on-chain; 0 volume 24h, giá có thể cũ | binance-alpha |
| AIXCB | 2025-01-07 | — | $14 | mua ở giá sớm nhất 2026-06-04 (niêm yết 2025-01-07) | geckoterminal |
| GAIX | 2025-11-29 | 2026-12-14 | $14 | đang giao dịch | binance-alpha |
| GM | 2025-04-17 | 2026-05-14 | $14 | hết nến Binance từ 2026-05-14, giá on-chain; 0 volume 24h, giá có thể cũ | binance-alpha |
| CPOOL | 2025-02-21 | 2026-11-20 | $11 | mua ở giá sớm nhất 2025-04-17 (niêm yết 2025-02-21); hết nến Binance từ 2026-11-20, giá on-chain | binance-alpha |
| ALON | 2025-01-24 | 2025-10-28 | $10 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-01-24); hết nến Binance từ 2025-10-28, giá on-chain | binance-alpha |
| BTX | 2025-12-11 | 2026-12-14 | $10 | đang giao dịch | binance-alpha |
| AICell | 2024-12-19 | 2026-04-30 | $9 | mua ở giá sớm nhất 2025-04-17 (niêm yết 2024-12-19); hết nến Binance từ 2026-04-30, giá on-chain | binance-alpha |
| TERMINUS | 2024-12-19 | 2025-12-19 | $9 | mua ở giá sớm nhất 2025-04-17 (niêm yết 2024-12-19); hết nến Binance từ 2025-12-19, giá on-chain; 0 volume 24h, giá có thể cũ | binance-alpha |
| FROG | 2024-12-19 | 2025-12-19 | $8 | mua ở giá sớm nhất 2025-07-14 (niêm yết 2024-12-19); hết nến Binance từ 2025-12-19, giá on-chain | binance-alpha |
| LYN | 2026-02-25 | 2026-12-14 | $6 | đang giao dịch | binance-alpha |
| Wizard | 2025-04-22 | 2026-01-29 | $6 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-04-22); hết nến Binance từ 2026-01-29, giá on-chain | binance-alpha |
| FWOG | 2024-12-27 | 2026-01-29 | $6 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2024-12-27); hết nến Binance từ 2026-01-29, giá on-chain | binance-alpha |
| vvaifu | 2024-12-30 | 2025-10-28 | $6 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2024-12-30); hết nến Binance từ 2025-10-28, giá on-chain | binance-alpha |
| Shoggoth | 2024-12-20 | 2026-01-29 | $6 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2024-12-20); hết nến Binance từ 2026-01-29, giá on-chain | binance-alpha |
| gork | 2025-05-01 | 2025-12-19 | $6 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-05-01); hết nến Binance từ 2025-12-19, giá on-chain | binance-alpha |
| PERRY | 2025-02-19 | 2025-12-19 | $5 | mua ở giá sớm nhất 2025-04-21 (niêm yết 2025-02-19); hết nến Binance từ 2025-12-19, giá on-chain; 0 volume 24h, giá có thể cũ | binance-alpha |
| HAT | 2025-01-07 | 2025-10-28 | $5 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-01-07); hết nến Binance từ 2025-10-28, giá on-chain | binance-alpha |
| PORT3 | 2025-11-26 | 2026-01-29 | $5 | hết nến Binance từ 2026-01-29, giá on-chain | binance-alpha |
| $RIF | 2024-12-19 | 2025-10-28 | $5 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2024-12-19); hết nến Binance từ 2025-10-28, giá on-chain | binance-alpha |
| $URO | 2024-12-19 | 2025-10-28 | $5 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2024-12-19); hết nến Binance từ 2025-10-28, giá on-chain | binance-alpha |
| VISTA | 2024-12-26 | — | $4 | mua ở giá sớm nhất 2026-03-31 (niêm yết 2024-12-26) | geckoterminal |
| YNE | 2024-12-24 | 2025-10-28 | $4 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2024-12-24); hết nến Binance từ 2025-10-28, giá on-chain | binance-alpha |
| GNON | 2024-12-20 | 2025-07-16 | $4 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2024-12-20); hết nến Binance từ 2025-07-16, giá on-chain | binance-alpha |
| BRIC | 2025-06-21 | 2026-01-29 | $4 | hết nến Binance từ 2026-01-29, giá on-chain | binance-alpha |
| KO | 2025-11-23 | 2026-10-09 | $4 | hết nến Binance từ 2026-10-09, giá on-chain | binance-alpha |
| LUCE | 2024-12-20 | 2025-10-28 | $4 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2024-12-20); hết nến Binance từ 2025-10-28, giá on-chain | binance-alpha |
| LLM | 2025-01-16 | 2025-07-16 | $4 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-01-16); hết nến Binance từ 2025-07-16, giá on-chain | binance-alpha |
| NEUR | 2025-01-07 | 2025-07-16 | $4 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-01-07); hết nến Binance từ 2025-07-16, giá on-chain | binance-alpha |
| HAPPY | 2024-12-27 | 2025-10-28 | $3 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2024-12-27); hết nến Binance từ 2025-10-28, giá on-chain | binance-alpha |
| SHARE | 2026-05-08 | 2026-11-24 | $3 | hết nến Binance từ 2026-11-24, giá on-chain | binance-alpha |
| RESOLV | 2025-06-10 | 2025-06-11 | $3 | hết nến Binance từ 2025-06-11, giá on-chain; 0 volume 24h, giá có thể cũ | binance-alpha |
| PUMPBTC | 2025-04-01 | 2026-12-14 | $3 | mua ở giá sớm nhất 2025-04-17 (niêm yết 2025-04-01) | binance-alpha |
| VINU | 2025-02-26 | 2026-06-30 | $3 | mua ở giá sớm nhất 2025-04-17 (niêm yết 2025-02-26); hết nến Binance từ 2026-06-30, giá on-chain | binance-alpha |
| CDL | 2025-10-11 | 2026-10-09 | $3 | hết nến Binance từ 2026-10-09, giá on-chain | binance-alpha |
| Ghibli | 2025-03-27 | 2026-04-30 | $3 | mua ở giá sớm nhất 2025-07-14 (niêm yết 2025-03-27); hết nến Binance từ 2026-04-30, giá on-chain | binance-alpha |
| ELON | 2026-02-02 | 2026-12-14 | $3 | đang giao dịch | binance-alpha |
| degenai | 2025-01-02 | 2025-10-28 | $3 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-01-02); hết nến Binance từ 2025-10-28, giá on-chain | binance-alpha |
| BUZZ | 2025-01-23 | 2025-12-19 | $3 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-01-23); hết nến Binance từ 2025-12-19, giá on-chain | binance-alpha |
| BNBXBT | 2025-02-19 | 2026-05-29 | $3 | mua ở giá sớm nhất 2025-04-17 (niêm yết 2025-02-19); hết nến Binance từ 2026-05-29, giá on-chain | binance-alpha |
| MIRAI | 2025-05-16 | 2025-12-19 | $3 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-05-16); hết nến Binance từ 2025-12-19, giá on-chain | binance-alpha |
| MAXONSOL | 2025-01-22 | 2025-10-28 | $2 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-01-22); hết nến Binance từ 2025-10-28, giá on-chain | binance-alpha |
| Ghibli | 2025-03-27 | 2026-04-30 | $2 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-03-27); hết nến Binance từ 2026-04-30, giá on-chain | binance-alpha |
| 哭哭马 | 2026-01-20 | 2026-10-23 | $2 | hết nến Binance từ 2026-10-23, giá on-chain | binance-alpha |
| OVL | 2025-08-14 | 2026-04-30 | $2 | hết nến Binance từ 2026-04-30, giá on-chain | binance-alpha |
| ELIZAOS | 2025-11-07 | 2026-10-23 | $2 | hết nến Binance từ 2026-10-23, giá on-chain | binance-alpha |
| LITKEY | 2025-11-02 | 2026-05-14 | $2 | hết nến Binance từ 2026-05-14, giá on-chain; 0 volume 24h, giá có thể cũ | binance-alpha |
| AA | 2025-09-12 | 2026-10-23 | $2 | hết nến Binance từ 2026-10-23, giá on-chain | binance-alpha |
| WHY | 2024-12-27 | 2026-05-14 | $2 | mua ở giá sớm nhất 2025-04-17 (niêm yết 2024-12-27); hết nến Binance từ 2026-05-14, giá on-chain | binance-alpha |
| PLAYSOLANA | 2025-11-14 | 2026-05-29 | $2 | hết nến Binance từ 2026-05-29, giá on-chain | binance-alpha |
| PUNDIAI | 2025-06-12 | 2025-07-25 | $2 | hết nến Binance từ 2025-07-25, giá on-chain; 0 volume 24h, giá có thể cũ | binance-alpha |
| House | 2025-05-01 | 2025-10-28 | $2 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-05-01); hết nến Binance từ 2025-10-28, giá on-chain | binance-alpha |
| Aimonica | 2025-01-15 | 2025-10-28 | $2 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-01-15); hết nến Binance từ 2025-10-28, giá on-chain | binance-alpha |
| DARK | 2025-04-17 | 2025-12-19 | $1 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-04-17); hết nến Binance từ 2025-12-19, giá on-chain | binance-alpha |
| GEL | 2024-12-24 | — | $1 | mua ở giá sớm nhất 2025-08-20 (niêm yết 2024-12-24) | geckoterminal |
| TAT | 2025-03-22 | 2026-03-12 | $1 | mua ở giá sớm nhất 2025-07-14 (niêm yết 2025-03-22); hết nến Binance từ 2026-03-12, giá on-chain | binance-alpha |
| HIPPO | 2025-05-14 | 2026-05-29 | $1 | hết nến Binance từ 2026-05-29, giá on-chain | binance-alpha |
| SKATE | 2025-06-09 | 2026-04-30 | $1 | hết nến Binance từ 2026-04-30, giá on-chain | binance-alpha |
| RFC | 2025-04-08 | 2025-12-19 | $1 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-04-08); hết nến Binance từ 2025-12-19, giá on-chain | binance-alpha |
| GAIA | 2025-07-30 | 2026-10-09 | $1 | hết nến Binance từ 2026-10-09, giá on-chain | binance-alpha |
| TOWNS | 2025-08-05 | 2025-08-05 | $1 | hết nến Binance từ 2025-08-05, giá on-chain | binance-alpha |
| TRISIG | 2025-01-22 | 2025-07-16 | $1 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-01-22); hết nến Binance từ 2025-07-16, giá on-chain | binance-alpha |
| BNB Card | 2025-03-21 | 2026-03-12 | $1 | mua ở giá sớm nhất 2025-04-17 (niêm yết 2025-03-21); hết nến Binance từ 2026-03-12, giá on-chain | binance-alpha |
| GRIFT | 2025-01-15 | 2025-10-28 | $1 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-01-15); hết nến Binance từ 2025-10-28, giá on-chain | binance-alpha |
| BLUM | 2025-08-28 | 2026-10-09 | $1 | hết nến Binance từ 2026-10-09, giá on-chain; 0 volume 24h, giá có thể cũ | binance-alpha |
| WBAI | 2025-10-15 | 2026-04-30 | $1 | hết nến Binance từ 2026-04-30, giá on-chain | binance-alpha |
| EPT | 2025-04-21 | 2026-10-09 | $1 | hết nến Binance từ 2026-10-09, giá on-chain; 0 volume 24h, giá có thể cũ | binance-alpha |
| PAL | 2025-07-07 | 2026-05-29 | $1 | hết nến Binance từ 2026-05-29, giá on-chain | binance-alpha |
| PENGUIN | 2026-01-24 | 2026-09-04 | $1 | hết nến Binance từ 2026-09-04, giá on-chain | binance-alpha |
| SNAI | 2025-01-08 | 2025-12-19 | $1 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-01-08); hết nến Binance từ 2025-12-19, giá on-chain | binance-alpha |
| ECHO | 2025-07-02 | 2026-05-14 | $1 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| SERAPH | 2025-09-28 | 2026-09-04 | $1 | chết (<1% giá niêm yết) | binance-alpha |
| IP | 2026-02-12 | 2026-07-02 | $1 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| VLR | 2025-09-16 | 2026-04-30 | $1 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| gorilla | 2025-05-08 | 2026-05-14 | $1 | chết (<1% giá niêm yết) | binance-alpha |
| BUBB | 2025-03-24 | 2026-04-30 | $1 | mua ở giá sớm nhất 2025-04-17 (niêm yết 2025-03-24); chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| KIN | 2026-01-30 | 2026-10-09 | $1 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| DORA | 2025-08-23 | 2026-10-23 | $1 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| 恶俗企鹅 | 2025-11-25 | 2026-05-29 | $1 | chết (<1% giá niêm yết) | binance-alpha |
| STRDY | 2025-02-11 | 2025-04-28 | $1 | mua ở giá sớm nhất 2025-04-18 (niêm yết 2025-02-11); chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| PUP | 2025-10-09 | 2026-06-30 | $1 | chết (<1% giá niêm yết) | binance-alpha |
| AIA | 2025-09-18 | 2025-12-11 | $1 | chết (<1% giá niêm yết) | binance-alpha |
| PRAI | 2025-05-14 | 2026-05-14 | $1 | chết (<1% giá niêm yết) | binance-alpha |
| EDGEN | 2025-06-02 | 2026-04-30 | $1 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| TOWN | 2025-11-27 | 2026-06-30 | $1 | chết (<1% giá niêm yết) | binance-alpha |
| U | 2025-09-04 | 2026-09-04 | $1 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| OWL | 2026-01-15 | 2026-10-23 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| DONKEY | 2025-05-05 | 2026-05-14 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| TYCOON | 2025-11-04 | 2026-05-29 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| TTD | 2025-12-20 | 2026-06-30 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| FIR | 2025-08-06 | 2026-05-14 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| memes | 2026-01-24 | 2026-10-23 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| CAI | 2026-01-12 | 2026-10-09 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| ODOS | 2024-12-20 | — | $0 | mua ở giá sớm nhất 2026-06-15 (niêm yết 2024-12-20) | geckoterminal |
| RDAC | 2025-05-13 | — | $0 | mua ở giá sớm nhất 2025-07-09 (niêm yết 2025-05-13) | geckoterminal |
| MTP | 2025-09-29 | 2026-09-04 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| TALE | 2025-07-11 | 2026-09-04 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| MIRROR | 2025-09-08 | — | $0 | mua ở giá sớm nhất 2025-11-18 (niêm yết 2025-09-08); chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | geckoterminal |
| DN | 2026-01-09 | 2026-10-09 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| GATA | 2025-09-04 | 2026-05-14 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| DELABS | 2025-07-28 | 2026-05-14 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| BDXN | 2025-06-03 | 2026-09-04 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| BOT | 2025-09-03 | 2026-03-12 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| UPTOP | 2025-07-20 | 2026-01-29 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| COMMON | 2025-10-27 | 2026-05-14 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| PYTHIA | 2025-01-16 | 2026-10-09 | $0 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-01-16); chết (<1% giá niêm yết) | binance-alpha |
| AGON | 2025-03-24 | 2026-03-12 | $0 | mua ở giá sớm nhất 2025-04-19 (niêm yết 2025-03-24); chết (<1% giá niêm yết) | binance-alpha |
| XO | 2025-06-26 | 2026-04-30 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| MAIGA | 2025-09-17 | 2026-09-04 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| LMT | 2025-01-08 | 2025-10-28 | $0 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-01-08); chết (<1% giá niêm yết) | binance-alpha |
| TANSSI | 2025-07-09 | 2026-04-30 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| SUP | 2025-08-05 | 2026-10-09 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| G | 2025-07-18 | 2026-01-29 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| SLAY | 2025-08-11 | 2026-04-30 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| VRA | 2025-07-27 | 2026-10-09 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| PLAY | 2025-07-31 | 2026-03-23 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| PFVS | 2025-07-03 | 2026-03-12 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| LONG | 2025-11-06 | 2026-05-14 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| RVV | 2025-10-18 | 2026-09-04 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| ULTI | 2025-06-16 | 2026-03-12 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| BOS | 2025-10-29 | 2026-09-04 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| SLX | 2025-10-08 | 2026-10-09 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| RCADE | 2025-07-09 | 2026-04-30 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| ai16z | 2024-12-18 | 2025-11-06 | $0 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2024-12-18); chết (<1% giá niêm yết) | binance-alpha |
| STRIKE | 2025-10-01 | 2026-10-09 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| OIK | 2025-07-08 | 2026-06-30 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| AIBOT | 2025-08-14 | 2025-11-25 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| AIO | 2025-08-02 | 2025-09-01 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| NES | 2026-06-24 | 2026-09-05 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| ARIAIP | 2025-11-07 | 2026-05-14 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| ZKWASM | 2025-07-22 | 2026-05-14 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| COA | 2025-07-23 | 2026-03-12 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| FST | 2025-08-24 | 2026-03-12 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| TOWN | 2025-08-26 | 2025-10-27 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| TIMI | 2025-12-29 | 2026-09-04 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| XLAB | 2025-08-29 | 2026-04-30 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| Sight | 2026-01-14 | 2026-04-30 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| Janitor | 2025-06-18 | 2026-05-14 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| JOJO | 2025-09-19 | 2026-05-29 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| BOOM | 2025-07-08 | 2026-05-29 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| CA | 2025-06-04 | 2025-10-28 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| TAKER | 2025-07-18 | 2026-05-14 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| RDO | 2025-05-29 | 2026-03-12 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| CUDIS | 2025-06-05 | 2026-10-09 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| AFT | 2025-03-21 | 2026-03-12 | $0 | mua ở giá sớm nhất 2025-04-17 (niêm yết 2025-03-21); chết (<1% giá niêm yết) | binance-alpha |
| AIAV | 2026-01-02 | 2026-09-04 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| ASRR | 2025-05-30 | 2025-10-28 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| SGC | 2025-06-13 | 2026-03-12 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| REX | 2025-05-17 | 2026-04-30 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| SUBHUB | 2025-10-17 | 2026-03-12 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| K | 2025-08-08 | 2026-05-29 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| WARD | 2026-02-04 | 2026-10-29 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| PHY | 2025-07-26 | 2026-04-30 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| TGT | 2025-05-21 | 2026-03-12 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| CYPR | 2025-10-05 | — | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | geckoterminal |
| BOMB | 2025-06-17 | 2026-01-29 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| MCH | 2025-09-03 | 2025-10-28 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| CELB | 2025-08-29 | 2025-11-25 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| DIGI | 2025-11-22 | 2026-05-29 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| SN3 | 2026-03-11 | 2026-09-04 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| DGRAM | 2025-11-18 | 2026-06-30 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| SSS | 2025-11-24 | 2026-03-12 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| PIGGY | 2025-10-28 | 2026-01-29 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| KLINK | 2025-10-07 | 2026-05-14 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| DGC | 2025-08-20 | 2026-03-12 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| PTB | 2025-09-03 | 2026-10-23 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| PFVS | 2025-05-27 | 2025-07-03 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| MTP | 2025-08-25 | 2025-09-29 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| GAIN | 2025-09-24 | 2025-10-01 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| SVSA | 2025-10-20 | 2026-04-30 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| PINGPONG | 2025-09-11 | 2026-05-14 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| SAROS | 2025-09-07 | 2026-09-04 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| BOOST | 2025-09-05 | 2026-01-29 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| CORL | 2025-10-12 | 2026-05-14 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| OOOO | 2025-12-30 | 2026-03-12 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| XNAP | 2025-10-27 | 2026-01-29 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| ELDE | 2025-05-27 | 2026-03-12 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| PLANCK | 2025-11-13 | 2026-03-12 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| DARKSTAR | 2025-08-04 | 2026-04-30 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| SWTCH | 2025-09-09 | 2026-05-14 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| MORE | 2025-06-27 | 2026-01-29 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| TAC | 2025-07-15 | 2026-09-04 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| MM | 2025-08-03 | 2026-04-30 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| SHARDS | 2025-09-05 | 2026-03-12 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| YALA | 2025-07-22 | 2026-04-30 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| H | 2025-12-03 | 2026-06-17 | $0 | chết (<1% giá niêm yết) | binance-alpha |
| PORT3 | 2025-05-14 | 2025-11-25 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |
| FREYA | 2025-01-06 | — | $0 | không tìm thấy giá → 0 | none |
| METAV | 2025-01-03 | — | $0 | không tìm thấy giá → 0 | none |
| MIRA | 2024-12-30 | — | $0 | không tìm thấy giá → 0 | none |
| EVAN | 2024-12-26 | — | $0 | không tìm thấy giá → 0 | none |
| PSTAKE | 2024-12-20 | — | $0 | không tìm thấy giá → 0 | none |

## 6. Token đã lên Binance Spot (118)
Tổng: $11,800 → $3,590.

| Coin | Niêm yết | Hết nến Alpha | $100 còn | Trạng thái | Nguồn giá |
|---|---|---|---:|---|---|
| BR | 2025-03-20 | 2026-12-14 | $457 | mua ở giá sớm nhất 2025-04-10 (niêm yết 2025-03-20) | binance-alpha |
| jellyjelly | 2025-02-26 | 2026-12-14 | $216 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-02-26) | binance-alpha |
| 币安人生 | 2025-10-07 | 2026-01-07 | $156 | đang giao dịch | binance-alpha+binance-spot |
| MORPHO | 2025-02-13 | 2025-10-03 | $145 | mua ở giá sớm nhất 2025-04-17 (niêm yết 2025-02-13) | binance-alpha+binance-spot |
| MarsCoin | 2026-07-30 | 2026-09-04 | $131 | đang giao dịch | binance-alpha+binance-spot |
| ESP | 2026-02-12 | 2026-02-12 | $126 | đang giao dịch | binance-alpha+binance-spot |
| SKYAI | 2025-04-22 | 2026-12-14 | $125 | đang giao dịch | binance-alpha |
| PREDICT | 2026-12-11 | 2026-12-11 | $109 | đang giao dịch | binance-alpha+binance-spot |
| SENT | 2026-01-22 | 2026-01-22 | $90 | đang giao dịch | binance-alpha+binance-spot |
| ZAMA | 2026-02-02 | 2026-02-02 | $90 | đang giao dịch | binance-alpha+binance-spot |
| KOGE | 2024-12-20 | 2026-12-14 | $88 | mua ở giá sớm nhất 2025-04-17 (niêm yết 2024-12-20) | binance-alpha |
| NIGHT | 2025-12-09 | 2026-03-11 | $88 | đang giao dịch | binance-alpha+binance-spot |
| BANANAS31 | 2024-12-20 | — | $84 | mua ở giá sớm nhất 2025-03-27 (niêm yết 2024-12-20) | binance-spot |
| AERO | 2025-02-13 | — | $79 | mua ở giá sớm nhất 2026-06-15 (niêm yết 2025-02-13) | geckoterminal |
| 牛来 | 2026-08-18 | 2026-09-09 | $78 | đang giao dịch | binance-alpha+binance-spot |
| KITE | 2025-11-03 | 2025-11-03 | $52 | đang giao dịch | binance-alpha+binance-spot |
| SOON | 2025-11-26 | 2026-12-14 | $51 | đang giao dịch | binance-alpha |
| VIRTUAL | 2025-02-13 | — | $50 | mua ở giá sớm nhất 2025-04-11 (niêm yết 2025-02-13) | binance-spot |
| GENIUS | 2026-04-13 | 2026-05-22 | $47 | đang giao dịch | binance-alpha+binance-spot |
| ASTER | 2025-09-19 | 2025-10-06 | $44 | đang giao dịch | binance-alpha+binance-spot |
| SYRUP | 2024-12-18 | 2025-05-06 | $43 | mua ở giá sớm nhất 2025-04-18 (niêm yết 2024-12-18) | binance-alpha+binance-spot |
| C | 2025-07-14 | 2025-07-18 | $39 | đang giao dịch | binance-alpha+binance-spot |
| SPX | 2025-04-21 | 2026-12-14 | $38 | mua ở giá sớm nhất 2025-04-28 (niêm yết 2025-04-21) | binance-alpha |
| RE | 2026-06-18 | 2026-06-18 | $38 | đang giao dịch | binance-alpha+binance-spot |
| Cheems | 2024-12-18 | — | $38 | mua ở giá sớm nhất 2025-02-09 (niêm yết 2024-12-18) | binance-spot |
| OPG | 2026-04-21 | 2026-05-22 | $37 | đang giao dịch | binance-alpha+binance-spot |
| NFT | 2025-07-11 | 2026-12-14 | $36 | đang giao dịch | binance-alpha |
| PUMP | 2025-07-14 | 2025-09-11 | $36 | đang giao dịch | binance-alpha+binance-spot |
| CHIP | 2026-04-21 | 2026-04-21 | $33 | đang giao dịch | binance-alpha+binance-spot |
| MMT | 2025-11-04 | 2025-11-04 | $32 | đang giao dịch | binance-alpha+binance-spot |
| MYX | 2025-10-19 | 2026-12-14 | $32 | đang giao dịch | binance-alpha |
| MERL | 2025-10-18 | 2026-12-14 | $28 | đang giao dịch | binance-alpha |
| MET | 2025-10-23 | 2025-11-13 | $28 | đang giao dịch | binance-alpha+binance-spot |
| GRASS | 2025-04-01 | 2026-12-14 | $28 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-04-01) | binance-alpha |
| mubarak | 2025-03-15 | — | $26 | mua ở giá sớm nhất 2025-03-27 (niêm yết 2025-03-15) | binance-spot |
| BANK | 2025-10-30 | 2025-11-13 | $25 | đang giao dịch | binance-alpha+binance-spot |
| ONDO | 2025-02-13 | — | $24 | mua ở giá sớm nhất 2025-04-11 (niêm yết 2025-02-13) | binance-spot |
| SOMI | 2025-09-02 | 2025-09-02 | $23 | đang giao dịch | binance-alpha+binance-spot |
| CFG | 2026-03-16 | 2026-03-16 | $23 | đang giao dịch | binance-alpha+binance-spot |
| KMNO | 2025-02-13 | — | $23 | mua ở giá sớm nhất 2025-05-06 (niêm yết 2025-02-13) | binance-spot |
| ZKP | 2025-12-19 | 2026-01-07 | $22 | đang giao dịch | binance-alpha+binance-spot |
| AIGENSYN | 2026-04-29 | 2026-05-14 | $21 | đang giao dịch | binance-alpha+binance-spot |
| DOLO | 2025-04-24 | 2025-08-27 | $21 | đang giao dịch | binance-alpha+binance-spot |
| TUT | 2025-03-18 | — | $20 | mua ở giá sớm nhất 2025-03-27 (niêm yết 2025-03-18) | binance-spot |
| GIGGLE | 2025-10-03 | 2025-10-25 | $19 | đang giao dịch | binance-alpha+binance-spot |
| ALLO | 2025-11-11 | 2025-11-11 | $19 | đang giao dịch | binance-alpha+binance-spot |
| F | 2025-06-15 | 2025-10-25 | $18 | đang giao dịch | binance-alpha+binance-spot |
| SAPIEN | 2025-08-20 | 2025-11-06 | $18 | đang giao dịch | binance-alpha+binance-spot |
| SPK | 2025-06-17 | 2025-06-17 | $18 | đang giao dịch | binance-alpha+binance-spot |
| ALCH | 2024-12-30 | 2026-12-14 | $16 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2024-12-30) | binance-alpha |
| Broccoli | 2025-02-19 | — | $15 | mua ở giá sớm nhất 2025-03-27 (niêm yết 2025-02-19) | binance-spot |
| STO | 2025-04-03 | 2025-05-02 | $15 | mua ở giá sớm nhất 2025-04-20 (niêm yết 2025-04-03) | binance-alpha+binance-spot |
| HAEDAL | 2025-04-29 | 2025-05-21 | $15 | đang giao dịch | binance-alpha+binance-spot |
| EDEN | 2025-09-30 | 2025-09-30 | $15 | đang giao dịch | binance-alpha+binance-spot |
| HYPER | 2025-04-22 | — | $14 | đang giao dịch | binance-spot |
| VELO | 2025-06-16 | 2026-12-14 | $14 | đang giao dịch | binance-alpha |
| MOODENG | 2025-05-11 | 2026-12-14 | $14 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-05-11) | binance-alpha |
| DOOD | 2025-05-09 | 2026-12-14 | $13 | đang giao dịch | binance-alpha |
| SIGN | 2025-04-28 | 2025-04-28 | $13 | đang giao dịch | binance-alpha+binance-spot |
| AT | 2025-10-24 | 2025-11-27 | $13 | đang giao dịch | binance-alpha+binance-spot |
| KAT | 2026-03-18 | 2026-03-18 | $13 | đang giao dịch | binance-alpha+binance-spot |
| BREV | 2026-01-06 | 2026-01-06 | $12 | đang giao dịch | binance-alpha+binance-spot |
| OPEN | 2025-09-08 | 2025-09-08 | $12 | đang giao dịch | binance-alpha+binance-spot |
| HEMI | 2025-08-29 | 2025-09-23 | $12 | đang giao dịch | binance-alpha+binance-spot |
| MONKY | 2024-12-19 | — | $11 | mua ở giá sớm nhất 2026-06-15 (niêm yết 2024-12-19) | geckoterminal |
| PROVE | 2025-08-05 | 2025-08-05 | $11 | đang giao dịch | binance-alpha+binance-spot |
| GPS | 2025-02-13 | — | $10 | mua ở giá sớm nhất 2025-03-04 (niêm yết 2025-02-13) | binance-spot |
| TURTLE | 2025-10-22 | 2025-10-22 | $10 | đang giao dịch | binance-alpha+binance-spot |
| ATH | 2025-04-01 | 2026-12-14 | $10 | mua ở giá sớm nhất 2025-04-18 (niêm yết 2025-04-01) | binance-alpha |
| PARTI | 2025-03-25 | — | $10 | đang giao dịch | binance-spot |
| HOME | 2025-06-10 | 2025-06-12 | $10 | đang giao dịch | binance-alpha+binance-spot |
| MEW | 2025-04-01 | 2026-12-14 | $9 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-04-01) | binance-alpha |
| GOAT | 2025-05-11 | 2026-12-14 | $9 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-05-11) | binance-alpha |
| EUL | 2025-10-10 | 2025-10-13 | $9 | đang giao dịch | binance-alpha+binance-spot |
| YB | 2025-10-15 | 2025-10-15 | $8 | đang giao dịch | binance-alpha+binance-spot |
| ENSO | 2025-10-14 | 2025-10-14 | $8 | đang giao dịch | binance-alpha+binance-spot |
| POPCAT | 2025-04-21 | 2026-12-14 | $7 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2025-04-21) | binance-alpha |
| FF | 2025-09-29 | 2025-09-29 | $7 | đang giao dịch | binance-alpha+binance-spot |
| ZBT | 2025-10-17 | 2025-10-17 | $7 | đang giao dịch | binance-alpha+binance-spot |
| SHELL | 2025-02-13 | — | $7 | mua ở giá sớm nhất 2025-02-27 (niêm yết 2025-02-13) | binance-spot |
| ROBO | 2026-03-04 | 2026-03-04 | $6 | đang giao dịch | binance-alpha+binance-spot |
| NEWT | 2025-06-24 | 2025-06-24 | $6 | đang giao dịch | binance-alpha+binance-spot |
| RWA | 2025-05-22 | 2026-12-14 | $6 | đang giao dịch | binance-alpha |
| LINEA | 2025-09-10 | 2025-09-10 | $6 | đang giao dịch | binance-alpha+binance-spot |
| BIGTIME | 2025-04-01 | — | $5 | mua ở giá sớm nhất 2025-04-11 (niêm yết 2025-04-01) | binance-spot |
| OPN | 2026-03-05 | 2026-03-05 | $5 | đang giao dịch | binance-alpha+binance-spot |
| BARD | 2025-09-18 | 2025-09-18 | $5 | đang giao dịch | binance-alpha+binance-spot |
| WAL | 2025-10-09 | 2025-10-10 | $5 | đang giao dịch | binance-alpha+binance-spot |
| SXT | 2025-05-08 | — | $5 | đang giao dịch | binance-spot |
| PLUME | 2025-03-21 | 2025-08-18 | $5 | mua ở giá sớm nhất 2025-04-18 (niêm yết 2025-03-21) | binance-alpha+binance-spot |
| HUMA | 2025-05-26 | 2025-05-26 | $5 | đang giao dịch | binance-alpha+binance-spot |
| BMT | 2025-03-11 | — | $5 | mua ở giá sớm nhất 2025-03-18 (niêm yết 2025-03-11) | binance-spot |
| Fartcoin | 2024-12-18 | 2026-12-14 | $5 | mua ở giá sớm nhất 2025-07-02 (niêm yết 2024-12-18) | binance-alpha |
| TST | 2025-02-08 | — | $5 | đang giao dịch | binance-spot |
| ERA | 2025-07-17 | 2025-07-17 | $5 | đang giao dịch | binance-alpha+binance-spot |
| HOLO | 2025-09-11 | 2025-09-11 | $5 | đang giao dịch | binance-alpha+binance-spot |
| AVNT | 2025-09-09 | — | $4 | mua ở giá sớm nhất 2025-09-15 (niêm yết 2025-09-09) | binance-spot |
| MIRA | 2025-09-26 | 2025-09-26 | $4 | đang giao dịch | binance-alpha+binance-spot |
| LA | 2025-06-04 | 2025-07-09 | $3 | đang giao dịch | binance-alpha+binance-spot |
| NXPC | 2025-05-15 | 2025-05-15 | $3 | đang giao dịch | binance-alpha+binance-spot |
| XPL | 2025-09-25 | 2025-09-25 | $3 | đang giao dịch | binance-alpha+binance-spot |
| CGPT | 2024-12-19 | — | $3 | mua ở giá sớm nhất 2025-01-10 (niêm yết 2024-12-19) | binance-spot |
| ZRC | 2025-06-03 | 2026-12-14 | $3 | đang giao dịch | binance-alpha |
| SAHARA | 2025-06-26 | 2025-06-26 | $3 | đang giao dịch | binance-alpha+binance-spot |
| XTER | 2025-05-19 | 2026-12-14 | $2 | đang giao dịch | binance-alpha |
| XMN | 2026-04-15 | 2026-12-14 | $2 | đang giao dịch | binance-alpha |
| AIXBT | 2024-12-18 | — | $2 | mua ở giá sớm nhất 2025-01-10 (niêm yết 2024-12-18) | binance-spot |
| FAIR3 | 2025-04-14 | 2026-04-30 | $2 | hết nến Binance từ 2026-04-30, giá on-chain; 0 volume 24h, giá có thể cũ | binance-alpha |
| TREE | 2025-07-29 | 2025-07-29 | $2 | đang giao dịch | binance-alpha+binance-spot |
| 0G | 2025-09-22 | 2025-09-22 | $1 | hết nến Binance từ 2025-09-22, giá on-chain | binance-alpha |
| MITO | 2025-08-28 | 2025-08-29 | $1 | đang giao dịch | binance-alpha+binance-spot |
| 2Z | 2025-10-02 | 2025-10-02 | $1 | đang giao dịch | binance-alpha+binance-spot |
| ZKC | 2025-09-15 | 2025-09-15 | $1 | đang giao dịch | binance-alpha+binance-spot |
| COOKIE | 2024-12-23 | — | $1 | mua ở giá sớm nhất 2025-01-10 (niêm yết 2024-12-23) | binance-spot |
| SOPH | 2025-05-28 | 2025-05-28 | $1 | đang giao dịch | binance-alpha+binance-spot |
| ZKJ | 2025-05-07 | 2026-12-14 | $0 | đang giao dịch | binance-alpha |
| AITECH | 2024-12-26 | 2026-04-29 | $0 | mua ở giá sớm nhất 2025-04-17 (niêm yết 2024-12-26); chết (<1% giá niêm yết) | binance-alpha |
| MILK | 2025-04-29 | 2026-03-12 | $0 | chết (<1% giá niêm yết); 0 volume 24h, giá có thể cũ | binance-alpha |

## 7. Cổ phiếu token hoá (80, tách riêng)
Tổng: $8,000 → $3,193. 44 token không tìm thấy giá, tính = $0.

| Coin | Niêm yết | Hết nến Alpha | $100 còn | Trạng thái | Nguồn giá |
|---|---|---|---:|---|---|
| MUon | 2026-03-04 | 2026-12-14 | $199 | đang giao dịch | binance-alpha |
| AAPLon | 2026-02-24 | 2026-12-14 | $126 | đang giao dịch | binance-alpha |
| AMZNon | 2026-02-24 | 2026-12-14 | $120 | đang giao dịch | binance-alpha |
| INTCon | 2026-03-04 | 2026-12-14 | $119 | đang giao dịch | binance-alpha |
| PLTRon | 2026-03-04 | 2026-12-14 | $117 | đang giao dịch | binance-alpha |
| KOon | 2026-04-16 | — | $114 | mua ở giá sớm nhất 2026-06-11 (niêm yết 2026-04-16) | geckoterminal |
| SQQQon | 2026-04-09 | — | $113 | mua ở giá sớm nhất 2026-08-03 (niêm yết 2026-04-09) | geckoterminal |
| MSFTon | 2026-02-24 | 2026-12-14 | $113 | đang giao dịch | binance-alpha |
| GMEon | 2026-04-16 | — | $111 | mua ở giá sớm nhất 2026-08-03 (niêm yết 2026-04-16) | geckoterminal |
| PDDon | 2026-04-09 | — | $109 | mua ở giá sớm nhất 2026-09-08 (niêm yết 2026-04-09) | geckoterminal |
| METAon | 2026-02-24 | 2026-12-14 | $109 | đang giao dịch | binance-alpha |
| QQQon | 2026-02-24 | 2026-12-14 | $107 | đang giao dịch | binance-alpha |
| SPYon | 2026-02-24 | 2026-12-14 | $104 | đang giao dịch | binance-alpha |
| LMTon | 2026-04-16 | — | $100 | mua ở giá sớm nhất 2026-07-10 (niêm yết 2026-04-16) | geckoterminal |
| BIDUon | 2026-04-13 | — | $98 | mua ở giá sớm nhất 2026-12-07 (niêm yết 2026-04-13) | geckoterminal |
| COSTon | 2026-04-13 | — | $97 | mua ở giá sớm nhất 2026-11-17 (niêm yết 2026-04-13) | geckoterminal |
| GOOGLon | 2026-02-24 | 2026-12-14 | $88 | đang giao dịch | binance-alpha |
| TSLAon | 2026-02-24 | 2026-12-14 | $87 | đang giao dịch | binance-alpha |
| MRVLon | 2026-04-16 | — | $86 | mua ở giá sớm nhất 2026-07-18 (niêm yết 2026-04-16) | geckoterminal |
| IRENon | 2026-04-10 | — | $85 | mua ở giá sớm nhất 2026-09-28 (niêm yết 2026-04-10) | geckoterminal |
| USOon | 2026-04-10 | — | $84 | mua ở giá sớm nhất 2026-09-14 (niêm yết 2026-04-10) | geckoterminal |
| HOODon | 2026-03-04 | 2026-12-14 | $83 | đang giao dịch | binance-alpha |
| SNOWon | 2026-04-16 | — | $80 | mua ở giá sớm nhất 2026-10-12 (niêm yết 2026-04-16) | geckoterminal |
| CRCLon | 2026-02-24 | 2026-12-14 | $74 | đang giao dịch | binance-alpha |
| IAUon | 2026-03-04 | 2026-12-14 | $73 | đang giao dịch | binance-alpha |
| ORCLon | 2026-03-04 | 2026-12-14 | $68 | đang giao dịch | binance-alpha |
| NVDAon | 2026-02-12 | 2026-12-14 | $67 | mua ở giá sớm nhất 2026-02-24 (niêm yết 2026-02-12) | binance-alpha |
| GLDon | 2026-04-09 | — | $66 | mua ở giá sớm nhất 2026-06-12 (niêm yết 2026-04-09) | geckoterminal |
| BABAon | 2026-03-04 | 2026-12-14 | $66 | đang giao dịch | binance-alpha |
| QBTSon | 2026-04-16 | — | $64 | mua ở giá sớm nhất 2026-10-09 (niêm yết 2026-04-16); hết nến Binance từ 2026-12-10, giá on-chain | geckoterminal |
| REMXon | 2026-04-10 | — | $63 | mua ở giá sớm nhất 2026-10-04 (niêm yết 2026-04-10) | geckoterminal |
| SLVon | 2026-03-04 | 2026-12-14 | $51 | đang giao dịch | binance-alpha |
| COINon | 2026-03-04 | 2026-12-14 | $48 | đang giao dịch | binance-alpha |
| MSTRon | 2026-03-04 | 2026-12-14 | $43 | đang giao dịch | binance-alpha |
| HIMSon | 2026-04-16 | — | $42 | mua ở giá sớm nhất 2026-09-25 (niêm yết 2026-04-16) | geckoterminal |
| IVVon | 2026-04-16 | — | $20 | mua ở giá sớm nhất 2026-04-26 (niêm yết 2026-04-16); hết nến Binance từ 2026-10-07, giá on-chain | geckoterminal |
| XOMon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| VRTon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| UNHon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| UBERon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| TCOMon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| SMCIon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| SHOPon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| RIVNon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| QCOMon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| PSQon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| PFEon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| PBRon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| OKLOon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| NVOon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| MRNAon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| MPon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| MARAon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| LRCXon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| LLYon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| IEMGon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| GRABon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| EEMon | 2026-04-16 | — | $0 | không tìm thấy giá → 0 | none |
| CRMon | 2026-04-13 | — | $0 | không tìm thấy giá → 0 | none |
| COPon | 2026-04-13 | — | $0 | không tìm thấy giá → 0 | none |
| BILIon | 2026-04-13 | — | $0 | không tìm thấy giá → 0 | none |
| ASMLon | 2026-04-13 | — | $0 | không tìm thấy giá → 0 | none |
| APPon | 2026-04-13 | — | $0 | không tìm thấy giá → 0 | none |
| ANETon | 2026-04-13 | — | $0 | không tìm thấy giá → 0 | none |
| ACNon | 2026-04-13 | — | $0 | không tìm thấy giá → 0 | none |
| AMATon | 2026-04-13 | — | $0 | không tìm thấy giá → 0 | none |
| PYPLon | 2026-04-10 | — | $0 | không tìm thấy giá → 0 | none |
| OXYon | 2026-04-10 | — | $0 | không tìm thấy giá → 0 | none |
| ONDSon | 2026-04-10 | — | $0 | không tìm thấy giá → 0 | none |
| NFLXon | 2026-04-10 | — | $0 | không tìm thấy giá → 0 | none |
| CVXon | 2026-04-10 | — | $0 | không tìm thấy giá → 0 | none |
| BMNRon | 2026-04-10 | — | $0 | không tìm thấy giá → 0 | none |
| ARMon | 2026-04-10 | — | $0 | không tìm thấy giá → 0 | none |
| TSMon | 2026-04-09 | — | $0 | không tìm thấy giá → 0 | none |
| TQQQon | 2026-04-09 | — | $0 | không tìm thấy giá → 0 | none |
| PALLon | 2026-04-09 | — | $0 | không tìm thấy giá → 0 | none |
| COPXon | 2026-04-09 | — | $0 | không tìm thấy giá → 0 | none |
| AVGOon | 2026-04-09 | — | $0 | không tìm thấy giá → 0 | none |
| AMDon | 2026-04-09 | — | $0 | không tìm thấy giá → 0 | none |
| ADBEon | 2026-04-09 | — | $0 | không tìm thấy giá → 0 | none |

## Lưu ý
- Ngày "hết nến Alpha" là ngày nến Alpha cuối cùng, gần với ngày bị gỡ nhưng không phải ngày Binance công bố.
- Token có giá DEX: giá ở pool thanh khoản lớn nhất hiện nay, có thể khác giá trên Binance Alpha ngày đó.
- Coin nhỏ thanh khoản mỏng: bán $100 được, nhưng số tiền lớn sẽ trượt giá nhiều.
- Chưa tính phí giao dịch và gas.
