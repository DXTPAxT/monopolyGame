# Hướng đi kiếm tiền — Ra mắt cộng đồng, kiếm tiền theo bậc (Design)

> Ngày: 2026-08-10 (bản 2 — thay bản "A+C trước, sản phẩm sau" cùng ngày sau khi
> chủ dự án chốt lại: sản phẩm + cộng đồng là mũi chính, freelance thành phụ).
> Đây là spec **định hướng**; từng khối việc (link mời, profile khách, deploy…)
> sẽ có brainstorm/plan riêng khi tới lượt.

## 1. Bối cảnh & quyết định

- Nền tảng 6 game online đã chạy tốt local (BE 879 test, FE E2E Playwright) nhưng
  **chưa deploy công khai, chưa có người chơi thật**.
- Mục tiêu: thu nhập phụ; chưa có kênh bán nào sẵn.
- **Quyết định: ra mắt qua cộng đồng.** Chau chuốt web → đăng giới thiệu lên các
  cộng đồng công nghệ (J2TEAM) và nhóm board game Việt, với tư cách **dự án cá nhân
  mời mọi người chơi cùng** (các cộng đồng này ủng hộ sản phẩm tự làm, dị ứng bài
  bán hàng). Kiếm tiền đi theo bậc, gắn mốc người chơi thật (§5).
- Freelance (hướng cũ) **không mất đi mà thành phụ, thụ động**: bài đăng sản phẩm
  tự nó quảng bá tên tuổi; case study/portfolio làm sau, không chặn đường ra mắt.
- **Ràng buộc pháp lý:** tuyệt đối không làm chế độ chơi ăn tiền thật / giải đấu
  thu phí trả thưởng — ở Việt Nam là tổ chức đánh bạc.

## 2. Nguyên tắc ra mắt

1. **Chỉ được ra mắt MỘT lần trên mỗi cộng đồng** — bài đăng lại hầu như không còn
   tương tác. Vì vậy có danh mục chốt ngày đăng (§3), làm xong là đăng, không
   chau chuốt vô hạn.
2. **Sóng viral chỉ kéo dài 1–3 ngày.** Thứ biến sóng thành cộng đồng là: người từ
   bài đăng kéo được nhóm bạn CỦA HỌ vào chơi. Mọi hạng mục §3 phục vụ điều đó.
3. **Vào ván < 30 giây, không bắt đăng ký.** Ma sát khi vào là kẻ giết sóng số một.

## 3. Danh mục chốt ngày đăng (làm xong 5 mục là đăng bài)

1. **Kiểm thử multiplayer thật** — checklist tồn đọng ở `docs/PROGRESS.md` (2 tab:
   xây nhà, cầm cố, reconnect, turn-timer, thắng nhanh; đảo 5 game mini). Sửa bug
   trước khi công khai.
2. **Deploy chịu tải:**
   - Backend (Node + Socket.io): nơi đặt phải **không có "ngủ" free-tier**, hỗ trợ
     WebSocket, chịu được vài trăm kết nối đồng thời (bài J2TEAM nổ là hàng nghìn
     lượt ghé một buổi tối). Ứng viên: VPS nhỏ ($4–6/tháng) hoặc Fly.io; thử tải
     nhẹ trước ngày đăng. Chốt khi làm plan.
   - Frontend: Cloudflare Pages (miễn phí). Domain ~250k đ/năm.
   - Code: tách URL socket ra biến môi trường, HTTPS/WSS, CORS domain thật.
   - Đo lường: Cloudflare Web Analytics (miễn phí, không cookie).
3. **Link mời phòng chia sẻ được** — dán link/mã là vào thẳng phòng. Hạng mục
   quan trọng nhất cho tăng trưởng: đây là cách người lạ kéo bạn bè họ vào.
4. **Profile khách** (không cần tài khoản): tên + avatar (+ quân yêu thích), lưu
   localStorage. KHÔNG làm hệ đăng ký/đăng nhập ở giai đoạn này.
5. **Chau chuốt mặt tiền + QR donate:** sảnh đẹp, trang "Giới thiệu" nhỏ kể câu
   chuyện tự làm (người ta donate cho câu chuyện, không cho sản phẩm), QR
   VietQR/Momo cá nhân đặt ở trang đó và ở sảnh. QR cá nhân hợp pháp, không cần
   đăng ký kinh doanh.

**Cố ý KHÔNG làm trước ngày đăng:** skin mới, tài khoản thật, thanh toán, game #7.

## 4. Chính sách cosmetic — tầng NỀN TẢNG, không phải tầng game

- **Nỗi lo đã nêu:** skin hiện chỉ có ở Cờ Tỷ Phú; đầu tư mạnh vào skin sẽ kéo web
  thành "web Cờ Tỷ Phú", trái với định vị nền tảng đa game.
- **Lời giải:** thứ đem ra phân bậc miễn phí/đăng nhập/trả phí là **đồ trang trí
  hồ sơ dùng chung mọi game** — avatar + khung avatar, màu tên/danh hiệu, emote
  chat, theme bàn (khung `MiniGameScreen` 5 game mini dùng chung sẵn — đổi một chỗ,
  5 game cùng hưởng). Danh tính người chơi xuyên game nên cosmetic danh tính không
  thiên vị trò nào. Căn cứ thị trường: đội Colonist.io xác nhận cosmetic chủ yếu
  bán được cho người chơi social với bạn bè — đúng phân khúc của web này, và đồ
  "thể hiện mình" (avatar/khung/danh hiệu) là đúng loại đồ họ mua.
- **Bậc thang (ý tưởng gốc của chủ dự án, giữ nguyên cấu trúc):** khách = bộ mặc
  định; **đăng nhập = mở thêm đồ miễn phí** (lý do tồn tại của tài khoản); **mua =
  đồ premium**. Chỉ triển khai khi đã có tài khoản (bậc 3 ở §5).
- Skin Cờ Tỷ Phú hiện có: giữ nguyên như một danh mục con, không đầu tư thêm.

## 5. Bậc thang kiếm tiền (gắn mốc người chơi, không gắn mơ ước)

1. **Ngày ra mắt:** QR donate + trang câu chuyện. Không điều kiện.
2. **Vài nghìn lượt/ngày ổn định:** quảng cáo qua mạng chuyên browser-game
   (AdinPlay — nơi skribbl.io/Gartic Phone treo quảng cáo) hoặc AdSense; chỉ đặt
   ở sảnh/màn chờ, không chèn giữa ván.
3. **Cộng đồng quay lại đều:** làm tài khoản thật + BXH; cosmetic bậc thang §4.
   Cổng thanh toán VN (Momo/ZaloPay/VNPay) lúc này cần **đăng ký hộ kinh doanh**.
4. **(Xa, tuỳ chọn):** gói premium kiểu Board Game Arena — cần thư viện game lớn
   hơn nhiều, chưa bàn.
- Tham chiếu mô hình: skribbl.io/Gartic Phone (thuần quảng cáo), Colonist.io
  (mua lẻ $5–100 + gói $7–25/tháng, cosmetic hợp người chơi social), BGA
  (subscription premium).

## 6. Sau ra mắt (backlog tăng trưởng, mỗi mục brainstorm riêng khi tới lượt)

1. PWA (thêm vào màn hình chính) — mobile đã tốt, công nhỏ.
2. Tài khoản người chơi (khi tín hiệu quay lại đủ) → BXH/thống kê.
3. Cosmetic nền tảng theo §4.
4. (Xa) Zalo Mini App — cắm vào nơi có sẵn người dùng Việt.
5. Portfolio/case study tiếng Anh — nhặt lại khi muốn đẩy mũi freelance.

## 7. Tiêu chí thành công

- **Ra mắt xong khi:** đủ 5 mục §3, đã đăng bài ở ≥2 cộng đồng.
- **Số đo tuần đầu:** lượt ghé (analytics), số phòng tạo, số ván chơi trọn,
  donate đầu tiên.
- **Tín hiệu chuyển bậc:** như mốc ở §5 — không làm bậc sau khi chưa chạm mốc.
