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
