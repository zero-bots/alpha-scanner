# Báo cáo UI/UX Alpha Radar (12/12/2026)

## Lỗi tìm thấy
1. Biểu đồ: tự vẽ, không phóng to/kéo được, không có trục thời gian, không có volume. Đỉnh lúc mới list kéo cả biểu đồ, nên giá gần đây chỉ là một đường phẳng dưới đáy. Trên điện thoại biểu đồ còn nằm dưới một đoạn chữ dài, phải cuộn mới thấy.
2. Bảng coin trên điện thoại: 7 cột, phải kéo ngang, cột giá bị cột tên che mất số.
3. Trang token: thiếu vốn hoá/FDV/thanh khoản ở đầu trang. Điểm và nút X chiếm hẳn một dòng.

## Đã sửa
1. Biểu đồ mới (TradingView Lightweight Charts, tự host, chỉ tải khi mở trang token):
   - nến + volume, khung 1H / 4H / 1D / 1W / Tất cả;
   - con trỏ chữ thập, kéo và chụm 2 ngón để zoom;
   - đánh dấu các đợt pump/dump, tự đổi màu theo nền sáng/tối;
   - mở sẵn 60 nến gần nhất trên điện thoại, 120 nến trên PC.
2. Trang token: biểu đồ nằm ngay dưới đầu trang. Đầu trang có MC, FDV, thanh khoản, holder, vol Futures. Điểm thu gọn sang góc phải. Đoạn tóm tắt chữ dài được thu gọn, bấm mới mở.
3. Bảng coin trên điện thoại: còn 3 cột (Token, Giá, %), vừa màn hình, không kéo ngang, số căn phải.
4. Nút Quay lại vẫn về đúng vị trí cũ. Đổi sáng/tối, đổi ngôn ngữ và đổi khung thời gian đều chạy bình thường. Test 27/27.

Ảnh: qa/before, qa/after, qa/before-after.png

## Đề xuất tiếp (anh duyệt số nào em làm số đó)
1. Trang token chia tab: Tiêu chí / Ví giữ / Lịch sử / Futures / An toàn, thay vì cuộn dài.
2. Bảng coin điện thoại thêm 1 dòng nhỏ dưới tên: vốn hoá + điểm tiềm năng.
3. Thanh lọc trên điện thoại gom lại thành 1 nút "Bộ lọc" mở bảng từ dưới lên.
4. Khung skeleton (khối xám) khi đang tải, thay cho hiệu ứng mờ.
5. Biểu đồ thêm đường MA7/MA30 và nút toàn màn hình.
6. Nút Telegram nổi nhỏ lại trên điện thoại (đang che 1 phần bảng).
