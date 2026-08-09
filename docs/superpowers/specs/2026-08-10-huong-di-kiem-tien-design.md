# Hướng đi kiếm tiền — Mũi nhọn "Ai là gián điệp" + nền tảng giữ chân (Design)

> Ngày: 2026-08-10 (bản 3 — bổ sung sau bản 2: chiến lược 1-game-mũi-nhọn, chính sách
> bản quyền, bảng chi phí hạ tầng, quyết định Steam-sau-web).
> Đây là spec **định hướng**; từng khối việc (game mũi nhọn, link mời, deploy…)
> sẽ có brainstorm/plan riêng khi tới lượt.

## 1. Bối cảnh & quyết định

- Nền tảng 6 game online chạy tốt local (BE 879 test, FE E2E Playwright), **chưa deploy
  công khai, chưa có người chơi thật**. Mục tiêu: thu nhập phụ; chưa có kênh bán sẵn.
- **Chiến lược: "1 mũi nhọn + 5 món phụ".** Các ca thành công cùng loại (Gartic Phone,
  skribbl.io, Wolvesville, Colonist) đều thắng nhờ MỘT game — marketing cần một câu
  nói được trong 5 từ. Nền tảng 6 game không phải điểm yếu: nó là **lớp giữ chân**
  (chơi xong ván mũi nhọn, nhóm bạn ở lại thử trò khác) mà các đối thủ 1-game không có.
- **Game mũi nhọn đã chốt: "Ai là gián điệp" (cơ chế Spyfall).** Lý do: party 4–10
  người, ván 5–8 phút, luật hiểu trong 30 giây, cực kỳ xem-sướng (chuẩn viral kiểu
  Gartic — giới trẻ VN đang chơi bằng miệng, từng hot TikTok), chưa có bản web VN nổi
  bật, cơ chế không vướng bản quyền, và là module mới trên kiến trúc GameModule sẵn có.
  → Cần **brainstorm/spec riêng** trước khi code.
- **Trình tự ra mắt đổi theo:** làm xong game mũi nhọn → mới đăng bài (quy tắc chỉ
  ra mắt một lần — bài đăng và branding phải xoay quanh mũi nhọn).
- **Steam: sau, không phải bây giờ.** Web thắng ở VN trước (party game sống chết ở
  ma sát "bấm link là chơi"; Steam thu $100/game + 30%, đòi độ bóng thương phẩm, chìm
  nếu không có streamer). Nếu mũi nhọn chứng minh sức hút → đóng gói bản Steam của
  riêng nó làm kênh thu thêm + cửa ra quốc tế.
- Freelance: mũi phụ thụ động (bài đăng sản phẩm tự quảng bá tên tuổi; case study làm
  sau, không chặn ra mắt).
- **Ràng buộc pháp lý:** tuyệt đối không làm chế độ chơi ăn tiền thật / giải đấu thu
  phí trả thưởng — ở Việt Nam là tổ chức đánh bạc.

## 2. Chính sách bản quyền

Cơ sở: luật chơi/cơ chế KHÔNG được bảo hộ; thứ được bảo hộ là tên thương mại, art,
nguyên văn text, bộ nhận diện. Tiền lệ ngành: Colonist.io (đổi tên từ Katan.io, tự làm
art, sống khỏe công khai nhiều năm) trong khi luật sư Catan nổi tiếng hung hăng.

- Hiện trạng 6 game: **Cờ Gánh public domain (sở hữu trọn — duy nhất)**; Cờ Tỷ Phú
  dùng tên chung VN + bàn tự vẽ + luật sửa sâu → rủi ro thấp; 4 game mini (cơ chế
  No Thanks!/Skull/Coup/Hanabi) đã đổi tên + tự làm giao diện → xám nhưng phòng thủ
  được, cùng vị thế Colonist.
- **Quy tắc:** (1) không bao giờ nhắc tên gốc ở bất kỳ đâu, kể cả bài giới thiệu —
  mô tả bằng cơ chế; (2) rủi ro tỉ lệ thuận với tiền → (3) thứ đem ra kiếm tiền chính
  phải là thứ sở hữu trọn: cosmetic nền tảng (§5) và game mũi nhọn ("Ai là gián điệp"
  là cơ chế hỏi-đáp suy luận, không vướng ai).
- Dài hạn nếu muốn giữ 4 game mini khi đã lớn: xin license kiểu Board Game Arena
  (liên hệ publisher, chia doanh thu).
- Tránh clone game mới đang hot còn publisher đang khai thác mạnh (vd Bomb Busters,
  Blood on the Clocktower — có app chính thức, bảo hộ chặt).

## 3. Nguyên tắc ra mắt

1. **Chỉ ra mắt MỘT lần trên mỗi cộng đồng** (J2TEAM, nhóm board game) — bài đăng lại
   không còn tương tác. Danh mục §4 xong là đăng, không chau chuốt vô hạn.
2. **Sóng viral 1–3 ngày** — thứ biến sóng thành cộng đồng là người từ bài đăng kéo
   được nhóm bạn CỦA HỌ vào (link mời phòng).
3. **Vào ván < 30 giây, không bắt đăng ký.**
4. Tư cách đăng bài: dự án cá nhân mời chơi cùng — các cộng đồng này ủng hộ sản phẩm
   tự làm, dị ứng bài bán hàng.

## 4. Danh mục chốt ngày đăng (xong 6 mục là đăng bài)

0. **Game mũi nhọn "Ai là gián điệp"** — brainstorm/spec/plan riêng, làm như module
   GameModule mới. Branding trang chủ + bài đăng xoay quanh game này.
1. **Kiểm thử multiplayer thật** — checklist tồn đọng ở `docs/PROGRESS.md`.
2. **Deploy chịu tải** — backend không "ngủ", WebSocket, chịu vài trăm kết nối; thử
   tải nhẹ trước ngày đăng. FE: Cloudflare Pages. Domain. Biến môi trường URL socket,
   HTTPS/WSS, CORS. Analytics: Cloudflare Web Analytics.
3. **Link mời phòng chia sẻ được** — hạng mục tăng trưởng quan trọng nhất.
4. **Profile khách** (tên + avatar, localStorage). KHÔNG làm đăng ký/đăng nhập.
5. **Mặt tiền + QR donate** — sảnh đẹp, trang "Giới thiệu" kể chuyện tự làm, QR
   VietQR/Momo cá nhân (hợp pháp, không cần đăng ký kinh doanh).

**Cố ý KHÔNG làm trước ngày đăng:** skin mới, tài khoản thật, thanh toán, game thứ 8.

## 5. Chính sách cosmetic — tầng NỀN TẢNG, không phải tầng game

- Không đầu tư skin riêng Cờ Tỷ Phú (tránh web lệch về một trò). Thứ phân bậc là
  **đồ trang trí hồ sơ dùng chung mọi game**: avatar + khung, màu tên/danh hiệu,
  emote chat, theme bàn (`MiniGameScreen` dùng chung sẵn).
- Bậc thang: khách = bộ mặc định; **đăng nhập = mở thêm miễn phí** (lý do tồn tại
  của tài khoản); **mua = premium**. Chỉ triển khai khi có tài khoản (bậc 3 §7).
- Căn cứ thị trường: đội Colonist xác nhận cosmetic chủ yếu bán được cho người chơi
  social với bạn bè — đúng phân khúc web này; đồ "thể hiện mình" là đúng loại họ mua.

## 6. Chi phí hạ tầng (đã tính đến mốc bắt tay mạng quảng cáo)

| Giai đoạn | Đồng thời | Hạ tầng | đ/tháng |
|---|---|---|---|
| Ra mắt | 0–300 | VPS 1vCPU/2GB + CF Pages + domain | ~150–180k |
| Sóng viral | 300–1.000 | VPS 2vCPU/4GB | ~300–500k |
| Mốc quảng cáo (vài nghìn lượt/ngày) | 200–500 cao điểm | như trên | ~300–500k |

- Game turn-based, payload 4.1KB/hành động → **tiền hạ tầng không phải rào cản;
  kéo người mới là rào cản.**
- Tường kỹ thuật thật: scale ngang Socket.io (Redis adapter + sticky session) chỉ
  cần khi vượt ~3.000–5.000 đồng thời — lúc đó quảng cáo đã nuôi được server.
- AdinPlay không công bố ngưỡng traffic, liên hệ trực tiếp; AdSense không có ngưỡng.

## 7. Bậc thang kiếm tiền (gắn mốc người chơi)

1. **Ngày ra mắt:** QR donate + trang câu chuyện.
2. **Vài nghìn lượt/ngày ổn định:** quảng cáo (AdinPlay — nơi skribbl/Gartic treo,
   hoặc AdSense); chỉ ở sảnh/màn chờ, không chèn giữa ván.
3. **Cộng đồng quay lại đều:** tài khoản thật + BXH; cosmetic bậc thang §5. Cổng
   thanh toán VN lúc này cần đăng ký hộ kinh doanh.
4. **(Xa):** bản Steam của game mũi nhọn (nếu đã chứng minh sức hút); gói premium
   kiểu BGA cần thư viện lớn — chưa bàn.
- Tham chiếu: skribbl/Gartic Phone (thuần quảng cáo, quy mô chục triệu lượt/tháng,
  lớn nhờ streamer/VTuber — game "xem sướng" là đòn bẩy); Colonist ($5–100 lẻ +
  $7–25/tháng); BGA (subscription + license chính thức).

## 8. Sau ra mắt (backlog, mỗi mục brainstorm riêng)

1. PWA (thêm vào màn hình chính).
2. Tài khoản người chơi → BXH/thống kê.
3. Cosmetic nền tảng theo §5.
4. Game ứng viên tiếp theo nếu cần mở rộng: Cá ngựa chơi nhóm qua link (nostalgia
   Tết; ngách web-với-bạn mà Ludo King bỏ trống). Tránh: cờ úp (hệ sinh thái mạnh
   sẵn), ma sói (Wolvesville thống trị), ô ăn quan (đã có nhiều bản).
5. (Xa) Zalo Mini App; bản Steam mũi nhọn; portfolio/case study tiếng Anh khi muốn
   đẩy mũi freelance.

## 9. Tiêu chí thành công

- **Ra mắt xong khi:** đủ 6 mục §4, đã đăng ≥2 cộng đồng.
- **Số đo tuần đầu:** lượt ghé, số phòng tạo, số ván trọn, tỉ lệ chơi mũi nhọn vs
  5 game phụ, donate đầu tiên.
- **Tín hiệu chuyển bậc:** đúng mốc §7 — không làm bậc sau khi chưa chạm mốc.
