# bo-anh-dien-anh-ai

Skill cho Claude Code: từ **1 tấm ảnh của bạn**, làm nhiều bộ ảnh chân dung kiểu phim điện ảnh mà vẫn giữ nguyên 1 khuôn mặt. Có sẵn 5 bộ, 40 cảnh:

| Bộ | Không khí |
|---|---|
| `A-do-thi-dem` | Mưa neon, tàu điện, quán mì khuya |
| `B-thoi-xua-indochine` | Việt Nam thập niên 1930–1950 |
| `C-su-thi` | Núi, biển bão, tướng quân, hoàng tử |
| `D-lang-man` | Hoa, biển, tuyết và đèn vàng |
| `E-tong-tai` | Văn phòng kính, xe sang, dạ tiệc |

## Cài
```
git clone https://github.com/hungphamwp/bo-anh-dien-anh-ai ~/.claude/skills/bo-anh-dien-anh-ai
```
Mở Claude Code, gửi ảnh của bạn và nói: "làm bộ ảnh điện ảnh từ mặt tôi".

## Cách dùng nhanh nhất: chỉ lấy prompt
Cần Node 22+. Không cần cài gì thêm:
```
node ~/.claude/skills/bo-anh-dien-anh-ai/scripts/ve.mjs E-tong-tai --chi-in
```
Dán từng prompt vào công cụ tạo ảnh có nhận ảnh mẫu, kèm ảnh mặt của bạn.

## Tự vẽ hàng loạt qua Muse
Cần Node 22+, ffmpeg, bash (Windows: dùng WSL hoặc Git Bash) và tài khoản muse.ai của bạn.

1. Mở Chrome bằng hồ sơ riêng, kèm cổng điều khiển, rồi đăng nhập muse.ai. Trên macOS:
   ```
   "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --user-data-dir="$HOME/.chrome-muse" --remote-debugging-port=9222 https://muse.ai/
   ```
2. Trong thư mục làm việc của bạn, chuẩn bị ảnh mặt (4 số là khung cắt quanh mặt: x, y, rộng, cao):
   ```
   S=~/.claude/skills/bo-anh-dien-anh-ai
   bash $S/scripts/chuan-bi-mat.sh anh-cua-toi.jpg 300 150 500 600
   ```
3. Vẽ và soi:
   ```
   node $S/scripts/ve.mjs E-tong-tai 1-van-phong-kinh
   node $S/scripts/ve.mjs E-tong-tai
   bash $S/scripts/soi.sh E-tong-tai
   ```
Cổng khác 9222 thì đặt `CDP_PORT=<cổng>`.

## Sửa theo ý bạn
Chép `config/nhan-vat.json` và `config/bo-canh.json` về thư mục làm việc rồi sửa. Script ưu tiên bản ở thư mục làm việc.
- `nguoi`: `man` hoặc `woman`. 40 cảnh có sẵn viết cho nam (vest, "his"), dùng cho nữ thì sửa lại trang phục và đại từ trong `bo-canh.json`.
- `linh_vat`: con vật đi cùng. Đổi con khác thì sửa cả các cảnh có chữ `horse`.

## Lưu ý
- Chỉ dùng ảnh của chính bạn, hoặc của người trưởng thành đã đồng ý. Bật nhãn "Nội dung AI" khi đăng.
- Ảnh mặt được gửi lên dịch vụ tạo ảnh bên thứ 3. Đọc điều khoản và cách họ lưu ảnh trước khi dùng.
- Cổng điều khiển cho phép chương trình trên máy điều khiển trình duyệt đó. Chỉ mở với hồ sơ riêng, dùng xong thì đóng.
- Muse đổi giao diện thì `scripts/ve.mjs` có thể phải sửa. Cách lấy prompt vẫn dùng được.

Giấy phép: MIT.
