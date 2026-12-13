# ZeroBots + BNB Alpha Radar: bộ nhận diện chính thức (chốt 13/12/2026)

Chỉ dùng file trong thư mục này. Logo cũ đã chuyển hết vào /mnt/project-files/_LUU_TRU_logo_cu_13-12/ (không dùng nữa).

## Font
| Dùng cho | Font | Ghi chú |
|---|---|---|
| **Chữ pixel trong logo** (ZEROBOTS, ALPHA RADAR, BUILT BY ZEROBOTS) | **Silkscreen** (Google Fonts, Regular 400) | chữ IN HOA, giãn chữ rộng (~0.036 em). Trong file logo chữ đã vẽ thành ô vuông, không cần cài font |
| Tiêu đề | Space Grotesk 700 | |
| Nội dung, nút | Inter 400-700 | |
| Nhãn nhỏ, địa chỉ ví, số | JetBrains Mono 400/500 | |
| Nút/nhãn kiểu pixel (vd. "ZEROBOTS.NETWORK") | Silkscreen | |

## Màu chủ đạo
| Tên | Mã | Dùng |
|---|---|---|
| Lime (màu thương hiệu) | #C6FF3D | điểm nhấn, nút chính, radar, mắt robot |
| Đen nền | #0B0E11 (nền web #0B0D10) | nền chính |
| Trắng | #F2F4F7 | chữ trên nền tối |
| Lime đậm | #6FA300 | điểm nhấn trên nền sáng |
| Xám chữ phụ | #8A93A0 (nền tối) / #6B7380 (nền sáng) | "Built by ZeroBots", mô tả |
| Xám nhạt | #A3ABB8 | đoạn văn phụ trên nền tối |
| Nền sáng | #F4F5F7 | theme sáng |

## Logo: chọn bản màu theo nền
| Thư mục | Nền | Màu logo |
|---|---|---|
| nen-toi | đen/tối | trắng + lime |
| nen-sang | trắng/sáng | đen + lime đậm |
| nen-lime | lime | đen |
| trang | ảnh/nền màu tối bất kỳ | toàn trắng |
| den | ảnh/nền màu sáng bất kỳ | toàn đen |

ZeroBots: zerobots-logo_* (robot + chữ), zerobots-icon_* (robot).
Alpha Radar: alpha-radar-logo_* (1 dòng), -vuong (icon khung vuông bo góc như app), -2dong (thêm dòng "BUILT BY ZEROBOTS"), alpha-radar-icon[-vuong]_* (chỉ icon).
Tỉ lệ: icon cao 40 : chữ hoa cao 17.5 : khoảng cách 14. Chữ ZEROBOTS căn giữa phần đầu robot (không tính ăng-ten).

## Ảnh bìa
ZeroBots: /mnt/project-files/brand/cover/ · Alpha Radar: /mnt/project-files/brand/cover-alpha-radar/
Tạo lại: build_logo_final.py, build_cover_pixel.py cover, build_cover_alpha.py cover-alpha-radar (trong /mnt/project-files/brand/).
