# Quốc hội bóng tối (Shadow Parliament) — v2

Phiên bản dựng lại hoàn toàn theo Bản Đặc tả Game (GDD) chính thức:
- **60 đại biểu pixel art** trên hội trường bán nguyệt 3 hàng (12 VIP / 20 Cốt cán / 28 Phổ thông), 4 Ủy ban chuyên môn.
- **Bục Chủ tọa** với micro, búa gỗ tương tác, chồng hồ sơ, và **bảng 60 đèn LED** đồng bộ thời gian thực với bảng điện tử trung tâm.
- **Đồng hồ cơ cổ điển** tự nhích theo giai đoạn (08:00 Sáng / 14:00 Chiều / 17:30–20:30 Tối) đổi ánh sáng cửa sổ & đèn bàn chao xanh.
- **Vòng lặp 1 kỳ họp:** Văn phòng sáng (chọn 2 dự luật, giao Ủy ban, tiếp khách mật) → Phiên chiều (4 quyền lực Chủ tọa + thao túng VIP kéo theo 4–5 ghế) → Biểu quyết công thức động (>50% hoặc ≥2/3 số người có mặt) → Nhật báo pixel cuối ngày.
- **Đa kết cục sau 4 năm nhiệm kỳ (16 kỳ)** hoặc thua nếu bị bãi nhiệm ≥2/3 / Bất ổn chạm 100%.

## Cách đưa lên GitHub Pages (quan trọng!)
Giải nén file zip trước khi tải lên GitHub để giữ nguyên cấu trúc thư mục:
```
index.html
README.md
css/
  style.css
js/
  data.js
  audio.js
  renderer.js
  game.js
```
Vào **Settings → Pages → Branch: main → /(root) → Save** để lấy link chơi trực tiếp.
