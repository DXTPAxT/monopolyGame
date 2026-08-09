# Hướng đi kiếm tiền — "A+C trước, sản phẩm sau" (Design)

> Ngày: 2026-08-10. Trạng thái: đã chốt hướng với chủ dự án qua brainstorming.
> Đây là spec **định hướng**, không phải spec tính năng — phần code cụ thể (deploy, PWA…)
> sẽ có plan riêng khi tới lượt.

## 1. Bối cảnh & quyết định

- Nền tảng 6 game online đã chạy tốt local (BE 879 test, FE E2E Playwright) nhưng
  **chưa deploy công khai, chưa có người chơi thật**.
- Mục tiêu chủ dự án: **thu nhập phụ sớm**; hiện **chưa có kênh bán nào**
  (không quen HR, chưa có tài khoản freelance, chưa có cộng đồng).
- Đã cân nhắc 4 hướng: quảng cáo/cosmetic (cần cộng đồng, chậm), team-building B2B
  (cần quan hệ hoặc cold outreach), portfolio→freelance (ít phụ thuộc may mắn nhất),
  kênh phân phối có sẵn (Zalo Mini App — công lớn).
- **Quyết định: hướng lai.** Tiền sớm đến từ **freelance** (web làm bằng chứng năng lực);
  song song mỗi tuần dành một phần công cố định phát triển web theo hướng **tăng trưởng
  người chơi** — nếu cộng đồng lớn thật thì mở đường kiếm tiền từ chính sản phẩm sau.
- **Ràng buộc pháp lý:** tuyệt đối không làm chế độ chơi ăn tiền thật / giải đấu thu phí
  trả thưởng tiền — ở Việt Nam là tổ chức đánh bạc.

## 2. Phần A — Deploy công khai (nền của mọi thứ, làm trước)

1. **Kiểm thử tiền-deploy:** chạy hết checklist multiplayer thật (việc #1 tồn đọng trong
   `docs/PROGRESS.md`): 2 tab — xây nhà, cầm cố, ra tù, phá sản, reconnect 60s,
   turn-timer, thắng nhanh; đảo qua 5 game mini. Sửa bug phát sinh trước khi công khai.
2. **Hạ tầng:**
   - Backend (Node + Socket.io, cần chạy liên tục): tiêu chí chọn nơi đặt —
     **không có "ngủ" free-tier** (Render free ngủ 15 phút là loại), hỗ trợ WebSocket,
     chi phí ≤ 150k đ/tháng. Ứng viên: VPS nhỏ ($4–6/tháng) hoặc Fly.io. Chốt khi làm plan.
   - Frontend: Cloudflare Pages (miễn phí).
   - Domain: 1 tên miền (~250k đ/năm).
   - Việc code: tách URL socket ra biến môi trường, HTTPS/WSS, CORS cho domain thật.
3. **Đo lường:** Cloudflare Web Analytics (miễn phí, không cookie) — lấy con số người
   dùng thật cho portfolio và cho quyết định Phần D.
4. **Donate:** nút Momo nhỏ ở sảnh. Không đầu tư thêm, không phải nguồn thu chính.

## 3. Phần C — Portfolio → freelance (nguồn tiền chính giai đoạn này)

1. **Case study song ngữ, tiếng Anh là chính:** một trang (hoặc README dài) về kiến trúc
   platform/GameModule + các con số thật đã có trong PROGRESS: 879 test backend,
   payload broadcast −94% (71.9→4.1 KB), bundle −71% (361→105 KB gzip), quét deadlock
   262 tổ hợp, `viewFor` chống lộ bài server-side, E2E Playwright. Kèm 3–4 GIF gameplay
   và link demo live (kết quả Phần A).
2. **Repo:** mặc định **public** — code đọc được là bằng chứng mạnh nhất với khách
   freelance. Nếu chủ dự án đổi ý thì thay bằng trích đoạn code trong case study.
3. **Hồ sơ & định vị:** Upwork + LinkedIn, ngách *"realtime multiplayer web apps —
   Socket.io / React / three.js"*. Không chào "fullstack chung chung".
4. **Nhịp chạy:** sau khi hồ sơ xong, bid đều mỗi tuần các job realtime/web-game;
   đo bằng số phản hồi, chỉnh cách chào theo dữ liệu.

## 4. Phần D — Nhịp sản phẩm song song (tăng trưởng, không phải thêm nội dung)

- **Nguyên tắc:** doanh thu game = người chơi × tỉ lệ chi tiêu; nút thắt hiện tại là
  phân phối, không phải số lượng game. Vậy ưu tiên tính năng **kéo và giữ người chơi**,
  KHÔNG thêm game mới trong giai đoạn này.
- **Cổng vào:** chỉ bắt đầu Phần D sau khi Phần A live.
- **Backlog theo thứ tự (mỗi mục sẽ có brainstorm/plan riêng khi tới lượt):**
  1. Mời bạn bằng **link phòng chia sẻ được** — kênh phân phối miễn phí duy nhất.
  2. **PWA** (thêm vào màn hình chính) — mobile đã tốt sẵn, công nhỏ.
  3. **Tài khoản người chơi** — nền cho BXH và (xa hơn) bán skin.
  4. **Bảng xếp hạng / thống kê** — lý do quay lại hằng ngày.
  5. (Xa) **Zalo Mini App** — cắm vào nơi có sẵn người dùng Việt.
- **Tín hiệu nâng cấp hướng:** khi có người chơi đều đặn (ví dụ vài trăm lượt/tuần tự
  nhiên), lúc đó mới brainstorm tiếp chuyện tài khoản trả phí/cosmetic + cổng thanh toán.

## 5. Ngoài phạm vi (cố ý chưa làm)

- Cổng thanh toán, bán skin, tài khoản trả phí — chờ tín hiệu ở §4.
- Team-building B2B — để dành; nếu sau này có khách hỏi hoặc có quan hệ thì mở lại
  (đã có phân tích trong lần brainstorm này: bán theo buổi qua đối tác sự kiện).
- Thêm game thứ 7+ — dừng thêm nội dung cho tới khi phân phối có tiến triển.
- Quảng cáo AdSense — không đáng công ở mức traffic hiện tại.

## 6. Tiêu chí thành công & trình tự

- **Trình tự:** A.1 kiểm thử → A.2 deploy → C.1 case study → C.3 hồ sơ → C.4 bid đều,
  song song D theo backlog.
- **A xong khi:** link công khai chơi được 6 game trên điện thoại + analytics chạy.
- **C xong (phần dựng) khi:** case study + hồ sơ live, bắt đầu nhịp bid tuần.
- **Ước lượng công dựng:** ~4–6 buổi. **Chi phí cố định:** ~120–170k đ/tháng.
