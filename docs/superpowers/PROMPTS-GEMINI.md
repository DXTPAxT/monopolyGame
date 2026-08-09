# PROMPT CHO GEMINI — copy từng khối, dán từng phiên

> **Cách dùng:** mỗi mục dưới đây là **một phiên làm việc riêng**. Copy nguyên khối trong ô
> code, dán vào Gemini, đợi nó làm xong và báo cáo, kiểm tra kết quả, rồi mới sang phiên kế.
>
> **KHÔNG gộp hai phiên vào một prompt.** Mỗi phiên là một đơn vị có thể kiểm tra độc lập —
> gộp lại là mất khả năng phát hiện lỗi sớm.
>
> **Trước mỗi phiên:** mở terminal, chạy `cd backend && npm test`, ghi lại số test xanh.
> **Sau mỗi phiên:** chạy lại, con số **không được giảm**. Nếu giảm → bảo Gemini sửa, đừng
> cho nó đi tiếp.

---

## Bản đồ phiên

| Phiên | Nội dung | Plan nguồn | Chơi được sau phiên này? |
|---|---|---|---|
| 1 | Hợp đồng `GameModule` + `RoomSettings.gameId` | `plans/2026-08-08-platform-refactor.md` Task 1 | Cờ Tỷ Phú như cũ |
| 2 | Adapter Monopoly | ⇡ Task 2 | Cờ Tỷ Phú như cũ |
| 3 | Registry + `gameManager` | ⇡ Task 3, 4 | Cờ Tỷ Phú như cũ |
| 4 | `index.ts` — router `game_action` | ⇡ Task 5 | ⚠️ FE tạm hỏng (dự kiến) |
| 5 | Frontend — `useRoom` + sảnh chọn game | ⇡ Task 6, 7, 8 | ✅ Cờ Tỷ Phú chạy lại |
| 6 | No Thanks! — engine | `plans/2026-08-08-game-nothanks.md` Task 1, 2 | Chưa |
| 7 | No Thanks! — giao diện | ⇡ Task 3, 4, 5 | ✅ **Chơi được** |
| 8 | Skull — mô hình + hàm thuần | `plans/2026-08-08-game-skull.md` Task 1 | Chưa |
| 9 | Skull — đặt thẻ + đấu giá | ⇡ Task 2 | Chưa |
| 10 | Skull — lật thẻ + kết vòng | ⇡ Task 3 | Chưa |
| 11 | Skull — module + `viewFor` | ⇡ Task 4 | Chưa |
| 12 | Skull — giao diện + chốt sổ | ⇡ Task 5, 6 | ✅ **Chơi được** |
| **13** | **Coup — mô hình + cửa sổ phản ứng + hàm thuần** | `plans/2026-08-08-game-coup.md` Task 1 | Chưa |
| **14** | **Coup — engine phần A: hành động, thách, chặn** ⚠️ | ⇡ Task 2 | Chưa |
| **15** | **Coup — engine phần B: chọn lá, đổi bài** | ⇡ Task 3 | Chưa |
| **16** | **Coup — module + `viewFor` + registry** | ⇡ Task 4 | Chưa |
| **17** | **Coup — quét chống treo ván + giao diện** | ⇡ Task 5 | ✅ **Chơi được** |
| **18** | **Hướng dẫn chơi — khung tour dùng chung** | `plans/2026-08-09-huong-dan-choi.md` Task 1 | Chưa |
| **19** | **Hướng dẫn chơi — Đảo Chính + nối vào sảnh** | ⇡ Task 2 | ✅ **Xem được** |
| **20** | **Hướng dẫn chơi — Sọ & Hoa Hồng** | ⇡ Task 3 | ✅ |
| **21** | **Hướng dẫn chơi — Không Cảm Ơn! + chốt sổ** | ⇡ Task 4 | ✅ |
| **22** | **Cờ Gánh — hàm thuần: bàn, gánh, vây, gợi ý nước đi** | `plans/2026-08-09-game-coganh.md` Task 1, 2 | Chưa |
| **23** | **Cờ Gánh — engine + module + test bất biến** | ⇡ Task 3, 4, 5 | Chưa |
| **24** | **Cờ Gánh — giao diện bàn cờ** ⚠️ | ⇡ Task 6, 7, 8 | ✅ **Chơi được** |
| **25** | **Cờ Gánh — hướng dẫn chơi + hồi quy** | ⇡ Task 9, 10 | ✅ |
| **26** | **Gia cố điểm đăng ký — bắt `tsc` canh đủ 4 bảng** | `plans/2026-08-09-game-hanabi.md` Task 1 | 5 game như cũ |
| **27** | **Pháo Hoa — hàm thuần: bộ bài, điểm, áp manh mối** | ⇡ Task 2, 3 | Chưa |
| **28** | **Pháo Hoa — máy trạng thái** ⚠️ | ⇡ Task 4 | Chưa |
| **29** | **Pháo Hoa — module + `viewFor` ngược chiều + bất biến** ⚠️ | ⇡ Task 5, 6 | Chưa |
| **30** | **Pháo Hoa — giao diện + đăng ký frontend** | ⇡ Task 7, 8 | ✅ **Chơi được** |
| **31** | **Pháo Hoa — hướng dẫn chơi + kiểm thử trình duyệt** | ⇡ Task 9, 10 | ✅ |

> Phiên 1–25 đã xong (backend 771 test xanh, frontend 88). Làm game thứ sáu thì bắt đầu
> thẳng từ **phiên 26**.
>
> ⚠️ **Phiên 14 là phiên dễ sai nhất của đợt Coup** — nó dựng toàn bộ luồng thách/chặn.
> Sai ở đó thì 15, 16, 17 đều xây trên nền lệch. Kiểm kỹ trước khi cho đi tiếp.
>
> ⚠️ **Phiên 24 là phiên dễ sai nhất của đợt Cờ Gánh** — nhưng vì lý do khác hẳn. Luật đã
> xong và đã được test vét kỹ ở phiên 22–23; phiên 24 nguy hiểm vì nó là **tầng duy nhất
> không có test tự động nào che** (frontend chạy `environment: 'node'`, không render được
> component). Đừng cho đi tiếp phiên 25 khi chưa tự tay chơi thử một ván.
>
> ⚠️ **Đợt Pháo Hoa có HAI phiên dễ sai, và cả hai đều vì cùng một lý do: game này chạy
> ngược chiều mọi game trước.**
> - **Phiên 28** dựng máy trạng thái. Chỗ chết người là **log không bao giờ được nêu tên lá
>   vừa RÚT** — viết `${nhanLa(la)}` vào dòng log lúc rút là phản xạ tự nhiên của bất kỳ ai,
>   và nó **phá sạch game** vì chính chủ không được biết bài mình.
> - **Phiên 29** viết `viewFor`. Skull và Đảo Chính giấu bài NGƯỜI KHÁC; Pháo Hoa giấu bài
>   **của CHÍNH người xem**. Viết theo quán tính là sai đúng 180 độ, và `tsc` không bắt được.
>
> 📌 **Phiên 26 làm trước mọi thứ và không được bỏ.** Nó dựng lưới an toàn để phiên 30 không
> lặp lại lỗi của game thứ 5: thêm xong 1678 dòng, test xanh, build sạch, mà game không hiện
> ở sảnh nên không ai chọn được.

---

## KHỐI DÙNG CHUNG — dán vào ĐẦU mọi phiên

Mọi prompt bên dưới đã bao gồm sẵn khối này. Ghi ra đây để bạn biết vì sao prompt nào cũng dài.

---

## Phiên 1 — Hợp đồng `GameModule`

```
Bạn đang làm trong dự án game Cờ Tỷ Phú (Node + TypeScript + Socket.IO backend, React + Vite frontend) tại thư mục hiện tại. Hệ điều hành Windows.

NHIỆM VỤ: thực hiện **Task 1** trong file `docs/superpowers/plans/2026-08-08-platform-refactor.md`.

CÁCH LÀM:
1. Đọc TOÀN BỘ file `docs/superpowers/plans/2026-08-08-platform-refactor.md`, đặc biệt mục "Global Constraints" và "Task 1".
2. Làm ĐÚNG từng bước theo thứ tự đã ghi. Plan đã viết sẵn code cụ thể — dùng đúng code đó, đừng tự nghĩ cách khác, đừng "cải tiến".
3. Đây là TDD: viết test trước → chạy cho nó ĐỎ → viết code → chạy cho nó XANH. Không được bỏ bước chạy-cho-đỏ.

RÀNG BUỘC TUYỆT ĐỐI:
- KHÔNG sửa: backend/src/game/gameEngine.ts, backend/src/game/engine/*, backend/src/game/board.ts, backend/src/game/cards/*, backend/src/data/board.json. Chỉ được ĐỌC.
- Với backend/src/game/types.ts: chỉ được THÊM trường mới, KHÔNG được đổi tên hay xoá trường cũ.
- KHÔNG sửa gì trong thư mục frontend/ ở phiên này.
- Comment code viết bằng TIẾNG VIỆT.
- Không thêm thư viện npm, không sửa package.json.

TRƯỚC KHI BẮT ĐẦU: chạy `cd backend; npm test` và ghi lại số test xanh (mốc phải là 191). Nếu không phải 191, DỪNG và báo cho tôi.

KHI XONG, BÁO CÁO:
- Số test xanh trước và sau.
- Kết quả `cd backend; npx tsc --noEmit` (plan có ghi rõ chỗ nào được phép còn lỗi tạm, đọc kỹ).
- Bạn đã làm KHÁC plan ở chỗ nào và vì sao. Nói thật.
- Chỗ nào trong plan sai / thiếu / mơ hồ.
```

---

## Phiên 2 — Adapter Monopoly

```
Bạn đang làm trong dự án game Cờ Tỷ Phú (Node + TypeScript + Socket.IO backend, React + Vite frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: Phiên trước đã tạo xong `backend/src/platform/types.ts` (hợp đồng GameModule) và thêm `gameId` vào RoomSettings.

NHIỆM VỤ: thực hiện **Task 2** trong file `docs/superpowers/plans/2026-08-08-platform-refactor.md` — bọc Cờ Tỷ Phú thành module đầu tiên.

CÁCH LÀM:
1. Đọc TOÀN BỘ file plan, đặc biệt "Global Constraints" và "Task 2".
2. Đọc thêm `backend/src/index.ts` để đối chiếu — Task 2 là chuyển logic guard từ các socket handler trong file đó sang một hàm handleAction duy nhất.
3. Làm ĐÚNG từng bước. Plan đã viết sẵn toàn bộ code test và code cài đặt — dùng đúng code đó.
4. TDD: viết test → chạy cho ĐỎ → viết code → chạy cho XANH.

ĐÂY LÀ PHIÊN DỄ SAI NHẤT. Điểm chết người: mỗi hành động có một câu thông báo lỗi tiếng Việt riêng, và chúng KHÔNG nhất quán trong code gốc (ví dụ build_house dùng "Chỉ người đang thực hiện lượt mới được xây nhà!" chứ không phải "Không phải lượt chơi của bạn!"). Bạn phải giữ NGUYÊN TỪNG CHỮ. Bảng ánh xạ đầy đủ nằm ở mục A6.1 trong `docs/superpowers/specs/2026-08-08-multi-game-platform-design.md`.

RÀNG BUỘC TUYỆT ĐỐI:
- KHÔNG sửa: backend/src/game/gameEngine.ts, backend/src/game/engine/*, backend/src/game/board.ts, backend/src/game/cards/*. Chỉ được ĐỌC. Adapter phải GỌI các hàm đó, không được chép logic ra.
- KHÔNG sửa backend/src/index.ts ở phiên này.
- KHÔNG sửa gì trong frontend/.
- Comment code bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: `cd backend; npm test` — ghi số test xanh.

KHI XONG, BÁO CÁO:
- Số test xanh trước và sau.
- Xác nhận đã phủ đủ 20 loại hành động trong bảng A6.1 (liệt kê ra).
- Bạn làm KHÁC plan ở đâu, vì sao.
- Chỗ nào trong plan sai/thiếu/mơ hồ.
```

---

## Phiên 3 — Registry + `gameManager`

```
Bạn đang làm trong dự án game Cờ Tỷ Phú (Node + TypeScript + Socket.IO backend, React + Vite frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: đã có `backend/src/platform/types.ts` (hợp đồng GameModule) và `backend/src/platform/games/monopoly/module.ts` (adapter Cờ Tỷ Phú).

NHIỆM VỤ: thực hiện **Task 3 và Task 4** trong `docs/superpowers/plans/2026-08-08-platform-refactor.md`.
- Task 3: tạo registry tra cứu game.
- Task 4: cho `gameManager.ts` đi qua registry thay vì gọi thẳng Cờ Tỷ Phú.

CÁCH LÀM:
1. Đọc TOÀN BỘ file plan, đặc biệt "Global Constraints", "Task 3", "Task 4".
2. Làm Task 3 xong hẳn (kể cả commit) rồi mới sang Task 4.
3. TDD cho cả hai: viết test → chạy cho ĐỎ → viết code → chạy cho XANH.

ĐIỂM DỄ SAI Ở TASK 4: hàm `leaveRoom` trong `gameManager.ts` hiện gọi thẳng `declareBankruptcy()` của Cờ Tỷ Phú (khoảng dòng 188) và đọc `gameState.phase` (khoảng dòng 196). Cả hai đều là logic riêng của Cờ Tỷ Phú và phải chuyển sang gọi qua module (`onPlayerLeave`, `shouldAbort`). Nếu bỏ sót, sau này thêm game khác vào là server sập khi có người thoát giữa ván.

RÀNG BUỘC TUYỆT ĐỐI:
- KHÔNG sửa: backend/src/game/gameEngine.ts, backend/src/game/engine/*, backend/src/game/board.ts, backend/src/game/cards/*.
- KHÔNG sửa backend/src/index.ts ở phiên này.
- KHÔNG sửa gì trong frontend/.
- Comment code bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: `cd backend; npm test` — ghi số test xanh.

KHI XONG, BÁO CÁO:
- Số test xanh trước và sau.
- Kết quả `cd backend; npx tsc --noEmit`.
- Xác nhận `gameManager.ts` KHÔNG còn import gì từ `./gameEngine` (chạy: `cd backend; Select-String "gameEngine" src/game/gameManager.ts` — phải không ra kết quả nào).
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 4 — `index.ts`: router `game_action`

```
Bạn đang làm trong dự án game Cờ Tỷ Phú (Node + TypeScript + Socket.IO backend, React + Vite frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: tầng platform đã xong (types, registry, module Monopoly, gameManager đã đi qua registry). Còn lại `index.ts` vẫn dùng cách cũ.

NHIỆM VỤ: thực hiện **Task 5** trong `docs/superpowers/plans/2026-08-08-platform-refactor.md`.

ĐÂY LÀ PHIÊN NGUY HIỂM NHẤT CỦA CẢ DỰ ÁN. File `backend/src/index.ts` dài 725 dòng và KHÔNG có test nào bảo vệ. Làm chậm, làm đúng thứ tự, đừng nhảy cóc.

CÁCH LÀM:
1. Đọc TOÀN BỘ file plan, đặc biệt "Global Constraints" và "Task 5" (9 bước).
2. Đọc thêm mục A5.1 trong `docs/superpowers/specs/2026-08-08-multi-game-platform-design.md` — bảng liệt kê chính xác 4 chỗ đang phát state thô cần diệt.
3. Làm ĐÚNG từng bước theo thứ tự 1→9. KHÔNG được làm bước 4 (xoá 20 handler) trước bước 3 (thêm router mới).

BA LỆNH XÁC MINH BẮT BUỘC sau khi xong (chạy trong thư mục backend):
  Select-String -Pattern "socket.on\(" src/index.ts | Measure-Object          → phải ra 10
  Select-String -Pattern "emit\('game_state_update'" src/index.ts | Measure-Object → phải ra 1
  Select-String -Pattern "from './game/gameEngine'" src/index.ts | Measure-Object  → phải ra 0
Nếu con số nào lệch, bạn chưa xong. Sửa cho đúng.

DỰ KIẾN: sau phiên này frontend SẼ HỎNG vì nó vẫn gửi các sự kiện cũ đã bị xoá. Đó là bình thường, plan có ghi rõ. ĐỪNG cố sửa frontend ở phiên này.

RÀNG BUỘC TUYỆT ĐỐI:
- KHÔNG sửa: backend/src/game/gameEngine.ts, backend/src/game/engine/*, backend/src/game/board.ts, backend/src/game/cards/*.
- KHÔNG sửa gì trong frontend/.
- Comment code bằng TIẾNG VIỆT.
- 191 test cũ phải vẫn xanh.

TRƯỚC KHI BẮT ĐẦU: `cd backend; npm test` — ghi số test xanh.

KHI XONG, BÁO CÁO:
- Số test xanh trước và sau.
- Kết quả cả 3 lệnh xác minh ở trên (dán con số ra).
- Kết quả `cd backend; npx tsc --noEmit` và `npm run build`.
- Server có khởi động được không (`node dist/index.js`, đợi thấy dòng "Server is running on port 5000" rồi tắt).
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 5 — Frontend: `useRoom` + sảnh chọn game

```
Bạn đang làm trong dự án game Cờ Tỷ Phú (Node + TypeScript + Socket.IO backend, React 19 + Vite + TailwindCSS 3 frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: backend đã refactor xong — 20 sự kiện socket riêng của Cờ Tỷ Phú đã bị gộp thành một sự kiện chung `game_action`. Frontend hiện đang HỎNG vì vẫn gửi sự kiện cũ. Phiên này sửa frontend cho khớp.

NHIỆM VỤ: thực hiện **Task 6, Task 7, Task 8** trong `docs/superpowers/plans/2026-08-08-platform-refactor.md`.

CÁCH LÀM:
1. Đọc TOÀN BỘ file plan, đặc biệt "Global Constraints", "Task 6", "Task 7", "Task 8".
2. Làm xong hẳn Task 6 (kể cả kiểm thử tay ở Bước 5) rồi mới sang Task 7.

Ý TƯỞNG CỐT LÕI CỦA TASK 6, hiểu sai là hỏng: `useSocket.ts` phải GIỮ NGUYÊN 100% danh sách tên hàm mà nó đang `return` (rollDice, buyProperty, buildHouse, endTurn, ...). Chỉ đổi phần RUỘT của từng hàm: thay vì `emit('roll_dice', ...)` thì gọi `sendAction('roll_dice')`. Nhờ giữ nguyên tên, hai file `App.tsx` (301 dòng) và `Board.tsx` (901 dòng) KHÔNG phải sửa. Nếu bạn thấy mình đang phải sửa Board.tsx thì bạn đã làm sai — quay lại.

RÀNG BUỘC TUYỆT ĐỐI:
- KHÔNG sửa: frontend/src/components/Board.tsx, Cell.tsx, PlayerList.tsx, hay bất kỳ component Cờ Tỷ Phú nào.
- App.tsx: chỉ được sửa ở Task 7 và chỉ ở mức thêm import + thêm nhánh rẽ.
- KHÔNG sửa gì trong backend/.
- Comment code bằng TIẾNG VIỆT.
- Không thêm thư viện npm.

KIỂM THỬ TAY LÀ BẮT BUỘC (Task 6 Bước 5). Bạn phải tự chạy `cd backend; npm run dev` và `cd frontend; npm run dev`, mở trình duyệt, và đi hết danh sách 13 mục trong plan. Nếu bạn không tự mở được trình duyệt, hãy nói rõ và liệt kê 13 mục đó ra để tôi tự kiểm.

KHI XONG, BÁO CÁO:
- Kết quả `cd frontend; npx tsc -b` và `npm run build`.
- Kết quả `cd backend; npm test` (số test xanh).
- Kết quả từng mục trong danh sách kiểm thử tay 13 mục — mục nào bạn tự kiểm được, mục nào không.
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 6 — No Thanks!: engine

```
Bạn đang làm trong dự án game Cờ Tỷ Phú (Node + TypeScript + Socket.IO backend, React + Vite frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: dự án đã có tầng nền tảng đa game (`backend/src/platform/`) với Cờ Tỷ Phú là module đầu tiên. Giờ thêm game thứ hai: "No Thanks!" (tiếng Việt: "Không, Cảm Ơn!").

LUẬT GAME tóm tắt: bộ bài số 3..35, xáo rồi bỏ ngẫu nhiên 9 lá còn 24 lá. Mỗi người 11 chip (hoặc 9 chip nếu có 6 người). Lật 1 lá ra giữa bàn; người đến lượt chọn LẤY lá đó (kèm toàn bộ chip đang nằm trên lá, rồi lật lá mới và VẪN GIỮ LƯỢT) hoặc BỎ QUA (đặt 1 chip lên lá, chuyển lượt). Hết chip thì bắt buộc phải lấy. Hết bài thì tính điểm: mỗi dãy số liên tiếp chỉ tính lá nhỏ nhất, cộng lại, rồi trừ số chip còn. Điểm thấp nhất thắng.

NHIỆM VỤ: thực hiện **Task 1 và Task 2** trong `docs/superpowers/plans/2026-08-08-game-nothanks.md`.

CÁCH LÀM:
1. Đọc TOÀN BỘ file plan, đặc biệt "Global Constraints", "Task 1", "Task 2".
2. Trước khi viết code, đọc `backend/src/platform/types.ts` để nắm hợp đồng GameModule, và đọc `backend/src/platform/games/monopoly/module.ts` để thấy một module mẫu trông như thế nào.
3. Làm Task 1 xong hẳn (kể cả commit) rồi mới sang Task 2.
4. TDD: viết test → chạy cho ĐỎ → viết code → chạy cho XANH.

RÀNG BUỘC TUYỆT ĐỐI:
- Chỉ được TẠO FILE MỚI trong `backend/src/platform/games/nothanks/` và `backend/test/`. File duy nhất được SỬA là `backend/src/platform/registry.ts`, và chỉ ở mức thêm 1 import + 1 dòng.
- KHÔNG đụng vào Cờ Tỷ Phú: không sửa backend/src/game/*, không sửa platform/games/monopoly/*.
- KHÔNG sửa gì trong frontend/ ở phiên này.
- Trong `rules.ts` KHÔNG được gọi `Math.random()` trực tiếp — mọi ngẫu nhiên phải đi qua tham số `rng: () => number` để test được tất định.
- Comment code bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: `cd backend; npm test` — ghi số test xanh.

KHI XONG, BÁO CÁO:
- Số test xanh trước và sau.
- Kết quả `cd backend; npx tsc --noEmit`.
- Xác nhận `viewFor` KHÔNG lộ bộ bài chưa lật (trường `deck` phải biến mất, thay bằng `deckCount`).
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 7 — No Thanks!: giao diện

```
Bạn đang làm trong dự án game Cờ Tỷ Phú (Node + TypeScript + Socket.IO backend, React 19 + Vite + TailwindCSS 3 frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: engine game "Không, Cảm Ơn!" đã xong ở backend và đã đăng ký vào registry. Giờ làm giao diện cho nó.

NHIỆM VỤ: thực hiện **Task 3, Task 4, Task 5** trong `docs/superpowers/plans/2026-08-08-game-nothanks.md`.

LƯU Ý VỀ THỨ TỰ: Task 3 tạo khung `MiniGameScreen` nhưng chưa commit được (vì nó import `NoThanksView` chưa tồn tại). Task 4 tạo `NoThanksView`. Hai task này commit CHUNG một lần ở cuối Task 4 — plan có ghi rõ. Đừng commit giữa chừng khi cây chưa biên dịch được.

CÁCH LÀM:
1. Đọc TOÀN BỘ file plan, đặc biệt "Global Constraints", "Task 3", "Task 4", "Task 5".
2. Ở Task 3 Bước 2, plan có cảnh báo: phải mở `frontend/src/components/GameLogs.tsx` xem chữ ký prop THẬT của nó rồi mới dùng. Đừng đoán. Nếu tên prop khác, sửa chỗ gọi cho khớp — KHÔNG sửa GameLogs.tsx.

RÀNG BUỘC TUYỆT ĐỐI:
- KHÔNG sửa: frontend/src/components/Board.tsx, Cell.tsx, GameLogs.tsx, ChatPanel.tsx, hay bất kỳ component Cờ Tỷ Phú nào.
- `App.tsx` chỉ được thêm 1 import + 1 khối `if` rẽ nhánh. Không đụng phần còn lại.
- KHÔNG sửa gì trong backend/.
- Không dùng react-three-fiber / 3D cho game này.
- Không thêm thư viện npm.
- Comment code bằng TIẾNG VIỆT.

KIỂM THỬ TAY LÀ BẮT BUỘC (Task 4 Bước 5) — cần mở 3 tab trình duyệt. Nếu bạn không tự mở được trình duyệt, nói rõ và liệt kê đầy đủ 12 mục cần kiểm để tôi tự làm.

KHI XONG, BÁO CÁO:
- Kết quả `cd frontend; npx tsc -b` và `npm run build`.
- Kết quả `cd backend; npm test`.
- Xác nhận Cờ Tỷ Phú VẪN chơi được bình thường sau thay đổi này.
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 8 — Skull: mô hình + hàm thuần

```
Bạn đang làm trong dự án game Cờ Tỷ Phú (Node + TypeScript + Socket.IO backend, React + Vite frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: dự án đã là nền tảng đa game, hiện có 2 game chạy được (Cờ Tỷ Phú, "Không, Cảm Ơn!"). Giờ thêm game thứ ba: "Skull" (tiếng Việt: "Sọ & Hoa Hồng"). Đây là game ĐẦU TIÊN có thông tin bí mật — thẻ đặt úp không được để người khác nhìn thấy.

LUẬT GAME tóm tắt: mỗi người có 4 thẻ (3 Hoa Hồng + 1 Sọ). Đầu mỗi vòng, tất cả ĐỒNG THỜI đặt úp 1 thẻ. Sau đó theo lượt: đặt thêm thẻ úp, hoặc mở đấu giá bằng cách khai "tôi lật được N thẻ mà không dính Sọ". Đấu giá: nâng giá hoặc bỏ qua. Ai thắng thầu phải lật thẻ — BẮT BUỘC lật hết chồng của chính mình trước, rồi mới được chọn chồng người khác. Lật trúng Sọ là hỏng, mất 1 thẻ vĩnh viễn. Lật đủ N thẻ Hoa thì thắng vòng đó. Thắng 2 vòng là thắng cả ván.

NHIỆM VỤ: thực hiện **Task 1** trong `docs/superpowers/plans/2026-08-08-game-skull.md`.

CÁCH LÀM:
1. Đọc TOÀN BỘ file plan, đặc biệt "Global Constraints" và "Task 1".
2. Trước khi viết code, đọc `backend/src/platform/types.ts` (hợp đồng GameModule) và `backend/src/platform/games/nothanks/rules.ts` (một file hàm thuần mẫu — Skull làm theo cùng kiểu).
3. TDD: viết test → chạy cho ĐỎ → viết code → chạy cho XANH.

RÀNG BUỘC TUYỆT ĐỐI:
- Chỉ được TẠO FILE MỚI trong `backend/src/platform/games/skull/` và `backend/test/`.
- KHÔNG sửa: backend/src/game/* (cả thư mục), platform/games/monopoly/*, platform/games/nothanks/*.
- KHÔNG sửa gì trong frontend/ ở phiên này.
- Trong `rules.ts` KHÔNG được gọi `Math.random()` trực tiếp — mọi ngẫu nhiên qua tham số `rng: () => number`.
- Comment code bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: `cd backend; npm test` — ghi số test xanh.

KHI XONG, BÁO CÁO:
- Số test xanh trước và sau.
- Kết quả `cd backend; npx tsc --noEmit`.
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 9 — Skull: đặt thẻ + đấu giá

```
Bạn đang làm trong dự án game Cờ Tỷ Phú (Node + TypeScript + Socket.IO backend, React + Vite frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: đang làm game "Sọ & Hoa Hồng" (Skull). Phiên trước đã tạo xong `backend/src/platform/games/skull/types.ts` và `rules.ts`. Giờ làm máy trạng thái cho hai pha đầu: đặt thẻ và đấu giá.

NHIỆM VỤ: thực hiện **Task 2** trong `docs/superpowers/plans/2026-08-08-game-skull.md`.

BỐN CHỖ DỄ SAI, đọc kỹ trước khi gõ code:
1. Pha `placing_first`: mọi người đặt thẻ ĐỒNG THỜI, KHÔNG theo lượt. Đừng kiểm tra "có phải lượt của bạn không" ở pha này.
2. Khi mở đấu giá (`bid`), phải xoá cờ `hasPassed` của TẤT CẢ mọi người — nếu không, rác từ vòng trước sẽ làm vòng đấu giá mới kết thúc sai.
3. Người đang giữ giá cao nhất KHÔNG được phép bỏ qua (`pass`). Nếu cho phép, vòng đấu giá có thể không bao giờ kết thúc.
4. Khai giá bằng đúng tổng số thẻ trên bàn thì thắng thầu NGAY LẬP TỨC, không cần hỏi ai nữa.

CÁCH LÀM:
1. Đọc TOÀN BỘ file plan, đặc biệt "Global Constraints" và "Task 2".
2. Làm ĐÚNG từng bước. Plan đã viết sẵn toàn bộ code test và code cài đặt.
3. TDD: viết test → chạy cho ĐỎ → viết code → chạy cho XANH.

RÀNG BUỘC TUYỆT ĐỐI:
- Chỉ được TẠO FILE MỚI trong `backend/src/platform/games/skull/` và `backend/test/`.
- KHÔNG sửa: backend/src/game/*, platform/games/monopoly/*, platform/games/nothanks/*.
- KHÔNG sửa gì trong frontend/.
- Comment code bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: `cd backend; npm test` — ghi số test xanh.

KHI XONG, BÁO CÁO:
- Số test xanh trước và sau.
- Kết quả `cd backend; npx tsc --noEmit`.
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 10 — Skull: lật thẻ + kết vòng

```
Bạn đang làm trong dự án game Cờ Tỷ Phú (Node + TypeScript + Socket.IO backend, React + Vite frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: đang làm game "Sọ & Hoa Hồng" (Skull). Đã xong `types.ts`, `rules.ts`, và phần đặt thẻ + đấu giá trong `engine.ts`. Giờ làm nốt pha lật thẻ và kết thúc vòng/ván.

NHIỆM VỤ: thực hiện **Task 3** trong `docs/superpowers/plans/2026-08-08-game-skull.md`.

BA CHỖ DỄ SAI, đọc kỹ trước khi gõ code:
1. Người thắng thầu BẮT BUỘC lật hết chồng của CHÍNH MÌNH trước rồi mới được chọn chồng người khác. Nhưng nếu chồng của họ vốn đã rỗng thì cờ `mustRevealOwnStack` phải là false ngay từ đầu — nếu không họ bị kẹt, không lật được gì.
2. Trong hàm `nextRound`, phải gọi `khoiTaoVong` TRƯỚC rồi mới `checkGameOver`. Vì cờ `eliminated` (người hết sạch thẻ bị loại) chỉ được đặt bên trong `khoiTaoVong`. Làm ngược thứ tự là không bao giờ phát hiện được ai vừa bị loại.
3. Lật trúng Sọ thì người thắng thầu mất 1 thẻ NGẪU NHIÊN trong bộ 4 của mình (bộ 4 = thẻ trên tay + thẻ đã đặt + thẻ đã lật, gộp lại). Đây là bản đơn giản hoá có chủ ý so với luật gốc — đừng "sửa lại cho đúng luật thật".

CÁCH LÀM:
1. Đọc TOÀN BỘ file plan, đặc biệt "Global Constraints" và "Task 3".
2. Làm ĐÚNG từng bước. Plan đã viết sẵn toàn bộ code.
3. TDD: viết test → chạy cho ĐỎ → viết code → chạy cho XANH.

RÀNG BUỘC TUYỆT ĐỐI:
- Chỉ được sửa `backend/src/platform/games/skull/engine.ts` (thêm hàm vào cuối) và tạo file test mới.
- KHÔNG sửa: backend/src/game/*, platform/games/monopoly/*, platform/games/nothanks/*.
- KHÔNG sửa gì trong frontend/.
- Comment code bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: `cd backend; npm test` — ghi số test xanh.

KHI XONG, BÁO CÁO:
- Số test xanh trước và sau.
- Kết quả `cd backend; npx tsc --noEmit`.
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 11 — Skull: module + `viewFor` giấu thẻ

```
Bạn đang làm trong dự án game Cờ Tỷ Phú (Node + TypeScript + Socket.IO backend, React + Vite frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: đang làm game "Sọ & Hoa Hồng" (Skull). Toàn bộ luật đã xong trong `engine.ts` và `rules.ts`. Giờ bọc lại thành module và — QUAN TRỌNG NHẤT — viết hàm lọc thông tin bí mật.

NHIỆM VỤ: thực hiện **Task 4** trong `docs/superpowers/plans/2026-08-08-game-skull.md`.

ĐÂY LÀ PHẦN QUAN TRỌNG NHẤT CỦA CẢ GAME. Server gửi state cho từng người chơi qua hàm `viewFor(state, viewerId)`. Nếu hàm này để lọt thông tin, người chơi mở DevTools là thấy hết thẻ úp của đối thủ, và cả game trở nên vô nghĩa.

Quy tắc lọc:
- `hand` (thẻ trên tay) và `stack` (thẻ đã đặt úp): CHỈ chủ nhân được thấy loại thẻ. Người khác chỉ được biết SỐ LƯỢNG (`handCount`, `stackCount`), còn mảng phải là rỗng `[]`.
- `revealed` (thẻ đã lật): ai cũng thấy, không lọc.

LƯU Ý: `GameModule` có ĐỦ 10 hook bắt buộc, thiếu một cái là tsc đỏ ngay: init, handleAction, viewFor, isFinished, onPlayerLeave, shouldAbort, relinkPlayer, rejoinableName, timerSeconds, onTimeout. Mở `backend/src/platform/types.ts` đọc chữ ký chính xác trước khi viết. Có test trong `backend/test/platform.registry.test.ts` quét đủ 10 hook cho mọi module.

Plan có một bộ test riêng để kiểm chuyện này, trong đó có một test khẳng định chuỗi JSON của view KHÔNG chứa chữ "skull" ở phần dữ liệu người khác. Test đó phải xanh.

CÁCH LÀM:
1. Đọc TOÀN BỘ file plan, đặc biệt "Global Constraints" và "Task 4".
2. Đọc `backend/src/platform/games/nothanks/module.ts` để thấy một module mẫu.
3. TDD: viết test → chạy cho ĐỎ → viết code → chạy cho XANH.

RÀNG BUỘC TUYỆT ĐỐI:
- Chỉ được TẠO `backend/src/platform/games/skull/module.ts` + file test mới. File duy nhất được SỬA là `backend/src/platform/registry.ts`, chỉ ở mức thêm 1 import + 1 dòng.
- KHÔNG sửa: backend/src/game/*, platform/games/monopoly/*, platform/games/nothanks/*.
- KHÔNG sửa gì trong frontend/.
- Comment code bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: `cd backend; npm test` — ghi số test xanh.

KHI XONG, BÁO CÁO:
- Số test xanh trước và sau.
- Kết quả `cd backend; npx tsc --noEmit`.
- Dán ra kết quả cụ thể của các test trong `backend/test/skull.viewFor.test.ts` — đây là test chống rò rỉ, tôi muốn thấy nó xanh.
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 12 — Skull: giao diện + chốt sổ

```
Bạn đang làm trong dự án game Cờ Tỷ Phú (Node + TypeScript + Socket.IO backend, React 19 + Vite + TailwindCSS 3 frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: game "Sọ & Hoa Hồng" (Skull) đã xong hoàn toàn ở backend và đã đăng ký vào registry. Giờ làm giao diện — phiên cuối của cả dự án.

NHIỆM VỤ: thực hiện **Task 5 và Task 6** trong `docs/superpowers/plans/2026-08-08-game-skull.md`.

GIAO DIỆN ĐỔI THEO 6 PHA, đây là chỗ dễ làm thiếu:
- `placing_first`: hiện 2 nút 🌹 / 💀 để chọn thẻ đặt úp, kèm đếm "3/5 người đã đặt".
- `placing`: nút đặt thêm thẻ + ô nhập số và nút khai giá.
- `bidding`: hiện giá hiện tại + ai đang giữ, nút nâng giá và bỏ qua.
- `revealing`: hiện "đã lật x/n"; thảm nào bấm lật được thì phải nhấp nháy nổi bật.
- `round_end`: hiện kết quả vòng + nút "Vòng tiếp theo".
- `finished`: hiện người thắng + nút "Chơi lại" cho chủ phòng.

CÁCH LÀM:
1. Đọc TOÀN BỘ file plan, đặc biệt "Global Constraints", "Task 5", "Task 6".
2. Đọc `frontend/src/games/nothanks/NoThanksView.tsx` để thấy một màn hình game mẫu và cách nó nhận props.
3. Làm ĐÚNG từng bước. Plan đã viết sẵn toàn bộ code.

RÀNG BUỘC TUYỆT ĐỐI:
- Chỉ được TẠO file mới trong `frontend/src/games/skull/`. Ba file được SỬA, mỗi file chỉ vài dòng: `frontend/src/games/registry.tsx` (+1 dòng), `frontend/src/components/lobby/GamePicker.tsx` (+1 phần tử mảng), `frontend/src/App.tsx` (+1 nhánh trong biểu thức `title`).
- KHÔNG sửa: Board.tsx, Cell.tsx, MiniGameScreen.tsx, NoThanksView.tsx, hay bất kỳ component nào khác.
- KHÔNG sửa gì trong backend/.
- Không dùng react-three-fiber / 3D.
- Không thêm thư viện npm.
- Comment code bằng TIẾNG VIỆT.

KIỂM THỬ TAY LÀ BẮT BUỘC (Task 5 Bước 5) — cần 3 tab trình duyệt, 15 mục. Mục quan trọng nhất: mở DevTools → tab Network → WS, xem payload `game_state_update`, xác nhận `hand` và `stack` của người khác là mảng rỗng. Nếu bạn không tự mở được trình duyệt, nói rõ và liệt kê đủ 15 mục để tôi tự kiểm.

KHI XONG, BÁO CÁO:
- Kết quả `cd frontend; npx tsc -b` và `npm run build`.
- Kết quả `cd backend; npm test` (số test xanh cuối cùng).
- Xác nhận CẢ BA game vẫn chơi được: Cờ Tỷ Phú, Không Cảm Ơn!, Sọ & Hoa Hồng.
- Kết quả từng mục kiểm thử tay.
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 13 — Coup: mô hình + cửa sổ phản ứng + hàm thuần

```
Bạn đang làm trong dự án nền tảng game bàn cờ online (Node + TypeScript + Socket.IO backend, React 19 + Vite + TailwindCSS 3 frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: nền tảng đã có 3 game chạy được (Cờ Tỷ Phú, Không Cảm Ơn!, Sọ & Hoa Hồng). Giờ thêm game thứ tư: Coup (Đảo Chính). Đây là phiên ĐẦU TIÊN của 5 phiên, chỉ làm phần dữ liệu và hàm thuần, chưa có gì chơi được.

NHIỆM VỤ: thực hiện **Task 1** trong `docs/superpowers/plans/2026-08-08-game-coup.md`.

CÁCH LÀM:
1. Đọc TOÀN BỘ file plan, đặc biệt mục "Global Constraints", "Bài học đã trả giá", và "Task 1".
2. Đọc thêm `docs/superpowers/specs/2026-08-08-game-coup-design.md` mục 4 (luật) và mục 6 (cửa sổ phản ứng).
3. Làm ĐÚNG từng bước theo thứ tự. Plan đã viết sẵn TOÀN BỘ code test và code cài đặt — dùng đúng code đó, đừng tự nghĩ cách khác, đừng "cải tiến", đừng đổi tên biến.
4. Đây là TDD: viết test trước → chạy cho nó ĐỎ → viết code → chạy cho nó XANH. Không được bỏ bước chạy-cho-đỏ.

ĐIỂM DỄ SAI CỦA PHIÊN NÀY:
- File `reactions.ts` TUYỆT ĐỐI KHÔNG được import bất kỳ kiểu nào của Coup. Nó là cơ chế dùng chung, cố ý viết độc lập. Nếu bạn thấy mình cần import `CoupState` vào đó thì bạn đang làm sai.
- Hàm `daDayDu()` phải trả `true` khi danh sách `eligibleIds` RỖNG. Đây không phải chi tiết vụn — đó là đường thoát chống treo ván khi mọi người rời phòng. Có test riêng cho nó.
- Trong `rules.ts`, KHÔNG được gọi `Math.random()` trong thân hàm. Chỉ được dùng làm giá trị mặc định của tham số (`rng: () => number = Math.random`).

RÀNG BUỘC TUYỆT ĐỐI:
- Chỉ được TẠO file mới trong `backend/src/platform/games/coup/` và `backend/test/`.
- KHÔNG sửa bất kỳ file nào đang có ở phiên này — kể cả registry. Việc đăng ký để phiên 16.
- KHÔNG sửa gì trong `frontend/`.
- Comment code bằng TIẾNG VIỆT.
- Không thêm thư viện npm, không sửa package.json.

TRƯỚC KHI BẮT ĐẦU: chạy `cd backend; npm test` và ghi lại số test xanh. Mốc phải là **334**. Nếu không phải 334, DỪNG và báo cho tôi, đừng đoán.

KHI XONG, BÁO CÁO:
- Số test xanh trước và sau (phải TĂNG, không được giảm).
- Kết quả `cd backend; npx tsc --noEmit`.
- Xác nhận `reactions.ts` không import gì từ Coup — chạy: `cd backend; Select-String "types" src/platform/games/coup/reactions.ts` và dán kết quả (phải KHÔNG ra dòng import nào).
- Bạn đã làm KHÁC plan ở chỗ nào và vì sao. Nói thật.
- Chỗ nào trong plan sai / thiếu / mơ hồ.
```

---

## Phiên 14 — Coup: engine phần A (hành động, thách, chặn) ⚠️ PHIÊN DỄ SAI NHẤT

```
Bạn đang làm trong dự án nền tảng game bàn cờ online (Node + TypeScript + Socket.IO backend, React 19 + Vite frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: phiên trước đã tạo xong `backend/src/platform/games/coup/{types,reactions,rules}.ts` và test cho chúng. Giờ dựng máy trạng thái.

NHIỆM VỤ: thực hiện **Task 2** trong `docs/superpowers/plans/2026-08-08-game-coup.md`.

ĐÂY LÀ PHIÊN DỄ SAI NHẤT CỦA CẢ ĐỢT. Nó dựng toàn bộ luồng thách/chặn của game. Sai ở đây thì 3 phiên sau đều xây trên nền lệch. Làm chậm, đọc kỹ.

CÁCH LÀM:
1. Đọc TOÀN BỘ file plan. Mục "§2.0 Đọc trước: luồng một lượt" có sơ đồ luồng — ĐỌC KỸ MỤC ĐÓ TRƯỚC KHI VIẾT DÒNG CODE NÀO.
2. Làm ĐÚNG từng bước. Plan đã viết sẵn toàn bộ code — dùng đúng code đó.
3. TDD: viết test → chạy cho ĐỎ → viết code → chạy cho XANH.

BỐN QUY TẮC PHẢI NHỚ, đây là 4 chỗ dễ làm sai nhất:
1. Xu Ám sát (3 xu) và Đảo chính (7 xu) trừ NGAY khi tuyên bố và KHÔNG BAO GIỜ hoàn lại — kể cả khi bị chặn, bị thách thắng, hay hành động thất bại. Có test riêng cho điều này.
2. Sau khi có người thách hành động NHƯNG THÁCH HỤT (người bị thách có vai thật), hành động đó VẪN CÒN CỬA SỔ CHẶN nếu nó chặn được (Ám sát, Cướp). Rất dễ quên bước này. Test tên là "Ám sát bị thách hụt thì VẪN còn cửa sổ chặn của Nữ Bá Tước".
3. Hàng đợi `pendingLoss` phải được giải quyết TRƯỚC khi mở cửa sổ chặn. Đó là lý do tồn tại cờ `choMoCuaSoChan`. Lý do: lá bị lật quyết định người đó có THẬT SỰ giữ vai định chặn hay không. Nếu bạn thấy cờ này thừa và định bỏ đi — đừng, nó không thừa.
4. Ai phải mất ảnh hưởng mà chỉ còn ĐÚNG 1 lá úp thì lật luôn, không đẩy vào hàng đợi. Không có gì để chọn, và nó bỏ được một đường treo ván.

RÀNG BUỘC TUYỆT ĐỐI:
- Chỉ được TẠO `backend/src/platform/games/coup/engine.ts` và `backend/test/coup.challenge.test.ts`.
- KHÔNG sửa `types.ts`, `reactions.ts`, `rules.ts` đã viết ở phiên trước. Nếu bạn thấy cần sửa chúng, DỪNG và báo cho tôi trước.
- KHÔNG sửa `backend/src/index.ts`. Nếu bạn thấy mình CẦN sửa nó thì nghĩa là bạn đã làm sai — dừng và báo.
- KHÔNG sửa gì trong `frontend/`.
- Comment code bằng TIẾNG VIỆT.
- Không thêm thư viện npm.

TRƯỚC KHI BẮT ĐẦU: `cd backend; npm test` — ghi số test xanh.

KHI XONG, BÁO CÁO:
- Số test xanh trước và sau.
- Kết quả `cd backend; npx tsc --noEmit`.
- Dán ra kết quả CHI TIẾT của `cd backend; npx vitest run test/coup.challenge.test.ts` — tôi cần thấy tên từng test và trạng thái của nó, không cần bạn tóm tắt.
- Xác nhận riêng 4 test này XANH, ghi rõ từng cái: "Ám sát bịa: xu VẪN mất, không hoàn lại" / "Ám sát bị thách hụt thì VẪN còn cửa sổ chặn của Nữ Bá Tước" / "cú chặn BỊA bị vạch trần → hành động gốc vẫn thành công" / "cú chặn THẬT bị thách hụt → hành động gốc thất bại".
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 15 — Coup: engine phần B (chọn lá để lật, đổi bài)

```
Bạn đang làm trong dự án nền tảng game bàn cờ online (Node + TypeScript + Socket.IO backend, React 19 + Vite frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: `backend/src/platform/games/coup/engine.ts` đã có phần A (chọn hành động, cửa sổ thách/chặn/thách-chặn). Giờ thêm hai pha còn lại.

NHIỆM VỤ: thực hiện **Task 3** trong `docs/superpowers/plans/2026-08-08-game-coup.md`.

CÁCH LÀM:
1. Đọc TOÀN BỘ file plan, đặc biệt "Global Constraints" và "Task 3".
2. Đọc lại `engine.ts` hiện có để nắm các hàm sẵn có (`tienToiPhaTiepTheo`, `latLa`, `laUp`, `timNguoi`, `xaoBai`) — Task 3 dùng lại chúng, KHÔNG viết lại.
3. TDD: viết test → chạy cho ĐỎ → viết code → chạy cho XANH.

QUAN TRỌNG: bạn chỉ được THÊM hàm vào CUỐI file `engine.ts`. TUYỆT ĐỐI KHÔNG sửa phần đã có từ phiên trước. Nếu một test đỏ khiến bạn muốn sửa phần cũ, DỪNG và báo cho tôi — nhiều khả năng phiên 14 có lỗi cần xử lý riêng.

ĐIỂM DỄ SAI:
- `chonBaiDoi` phải bắt giữ ĐÚNG SỐ LÁ CÒN ÚP, không phải luôn luôn 2. Người đã mất 1 ảnh hưởng thì chỉ giữ 1 lá.
- `chonBaiDoi` phải xử lý được trường hợp kho có HAI LÁ TRÙNG VAI (ví dụ 2 lá Công Tước) — dùng mảng trừ dần (`indexOf` + `splice`), đừng dùng `includes` để kiểm, vì `includes` không đếm được số lượng.
- Lá ĐÃ LẬT không bao giờ bị đổi vai khi đổi bài.
- Có một test tên "CA KINH ĐIỂN — thách Sát Thủ rồi thua thì mất 2 lá trong một lượt". Test này kiểm cả chuỗi: thách hụt → chọn lá → cửa sổ chặn mở ra SAU đó → cho qua → mất nốt lá cuối. Nếu nó đỏ, đọc lại quy tắc 3 của phiên 14.

RÀNG BUỘC TUYỆT ĐỐI:
- Chỉ THÊM vào cuối `backend/src/platform/games/coup/engine.ts` và TẠO `backend/test/coup.resolve.test.ts`.
- KHÔNG sửa `types.ts`, `reactions.ts`, `rules.ts`.
- KHÔNG sửa `backend/src/index.ts`. KHÔNG sửa gì trong `frontend/`.
- Comment code bằng TIẾNG VIỆT. Không thêm thư viện npm.

TRƯỚC KHI BẮT ĐẦU: `cd backend; npm test` — ghi số test xanh.

KHI XONG, BÁO CÁO:
- Số test xanh trước và sau.
- Kết quả `cd backend; npx tsc --noEmit`.
- Xác nhận bạn KHÔNG sửa dòng nào của phần cũ trong `engine.ts` — chạy `git diff --stat` và dán kết quả.
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 16 — Coup: module + `viewFor` + đăng ký registry

```
Bạn đang làm trong dự án nền tảng game bàn cờ online (Node + TypeScript + Socket.IO backend, React 19 + Vite frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: engine Coup đã xong hoàn toàn. Giờ bọc nó thành một `GameModule` để nền tảng dùng được, và đăng ký vào registry.

NHIỆM VỤ: thực hiện **Task 4** trong `docs/superpowers/plans/2026-08-08-game-coup.md`.

CÁCH LÀM:
1. Đọc TOÀN BỘ file plan, đặc biệt "Task 4".
2. Mở `backend/src/platform/types.ts` đọc chữ ký chính xác của `GameModule` — nó có ĐỦ 10 hook bắt buộc, thiếu một cái là `tsc` đỏ ngay: init, handleAction, viewFor, isFinished, onPlayerLeave, shouldAbort, relinkPlayer, rejoinableName, timerSeconds, onTimeout.
3. Đọc `backend/src/platform/games/skull/module.ts` để thấy một module mẫu có thông tin bí mật.
4. TDD: viết test → chạy cho ĐỎ → viết code → chạy cho XANH.

ĐIỂM QUAN TRỌNG NHẤT: `viewFor()` phải giấu ĐỦ BỐN nguồn rò rỉ. Ba nguồn đầu ai cũng nghĩ ra, nguồn thứ ba là chỗ dễ quên nhất vì nó KHÔNG nằm trong mảng `players` nên vòng `map` không chạm tới:
1. `deck` — bộ bài chưa chia. Xoá hẳn, thay bằng `deckCount`.
2. Lá còn úp của người khác — trả `role: null`. Lá ĐÃ LẬT thì ai cũng thấy.
3. `exchangeDraw` — 2 lá Đại Sứ vừa rút. CHỈ chủ nhân thấy.
4. Lá mới rút sau khi thắng thách — nó rơi vào `influences` nên nguồn 2 đã che.

Có test tên "chuỗi JSON view của người khác KHÔNG chứa BẤT KỲ tên vai nào trong 5 vai". Nếu test này đỏ thì cả game Coup vô nghĩa — người chơi mở DevTools là thấy hết bài. Đừng đi tiếp khi nó còn đỏ.

ĐIỂM DỄ SAI THỨ HAI — `onPlayerLeave`: nó phải xử lý đủ 5 tình huống. Plan viết sẵn, làm đúng theo:
- Xoá người rời khỏi `pendingLoss`.
- Trả 2 lá về bộ nếu họ đang giữ pha đổi bài.
- Nếu họ là `actorId` hoặc `blockerId` của hành động đang treo → HUỶ hành động và sang lượt kế.
- Nếu họ đang trong cửa sổ phản ứng → xoá khỏi `eligibleIds`, và nếu hết người chờ thì ĐÓNG cửa sổ.
- Nếu họ đang tới lượt → đẩy lượt đi.

RÀNG BUỘC TUYỆT ĐỐI:
- Chỉ TẠO `backend/src/platform/games/coup/module.ts` và `backend/test/coup.module.test.ts`.
- Được sửa ĐÚNG 2 file, mỗi file 1–2 dòng: `backend/src/platform/types.ts` (thêm 'coup' vào union GameId) và `backend/src/platform/registry.ts` (1 import + 1 dòng).
- KHÔNG sửa engine/rules/reactions/types của Coup.
- KHÔNG sửa `backend/src/index.ts` và `backend/src/game/gameManager.ts`. Nếu bạn thấy CẦN sửa, DỪNG và báo — nghĩa là làm sai chỗ nào đó.
- KHÔNG sửa gì trong `frontend/` ở phiên này.
- Comment code bằng TIẾNG VIỆT. Không thêm thư viện npm.

TRƯỚC KHI BẮT ĐẦU: `cd backend; npm test` — ghi số test xanh.

KHI XONG, BÁO CÁO:
- Số test xanh trước và sau.
- Kết quả `cd backend; npx tsc --noEmit`.
- Xác nhận `test/platform.registry.test.ts` vẫn xanh (nó tự quét đủ 10 hook cho mọi module, kể cả module mới).
- Dán kết quả riêng của nhóm test "viewFor — CHỐNG RÒ RỈ THÔNG TIN", từng test một.
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 17 — Coup: quét chống treo ván + giao diện + chốt sổ

```
Bạn đang làm trong dự án nền tảng game bàn cờ online (Node + TypeScript + Socket.IO backend, React 19 + Vite + TailwindCSS 3 frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: game Coup (Đảo Chính) đã xong hoàn toàn ở backend và đã đăng ký vào registry. Giờ làm phép quét chống treo ván và giao diện — phiên cuối.

NHIỆM VỤ: thực hiện **Task 5** trong `docs/superpowers/plans/2026-08-08-game-coup.md`. Làm phần 5A (phép quét) XONG HẲN rồi mới sang 5B (giao diện).

VÌ SAO PHẦN 5A QUAN TRỌNG: game Skull trước đây có 3 lỗi treo ván khi người chơi đóng tab giữa chừng, và cả 3 lọt qua TOÀN BỘ test viết tay, vì mỗi lỗi chỉ hiện ở đúng một tổ hợp (số người × pha đang chơi × ai là người rời). Phép quét vét cạn là thứ đã bắt được chúng. Coup có nhiều pha hơn Skull nên càng cần.

QUY TẮC SẮT CỦA PHẦN 5A: nếu có ca đỏ, bạn sửa `onPlayerLeave` trong `module.ts` cho tới khi xanh. TUYỆT ĐỐI KHÔNG được sửa phép quét cho nhẹ đi, không được xoá kịch bản, không được thêm điều kiện bỏ qua. Nếu bạn thấy một ca đỏ mà bạn cho là "không thực tế", DỪNG lại và báo cho tôi kèm lý do — đừng tự quyết.

GIAO DIỆN ĐỔI THEO 6 PHA, đây là chỗ dễ làm thiếu:
- `awaiting_action` (lượt mình): 7 nút hành động; nút nào không đủ xu thì khoá và hiện số xu còn thiếu; từ 10 xu trở lên chỉ còn Đảo chính bấm được. Hành động có mục tiêu (Đảo chính / Ám sát / Cướp) thì bấm xong phải hiện nút chọn người ở từng thẻ người chơi.
- `awaiting_challenge` và `awaiting_block_challenge`: hiện câu tuyên bố + nút [Thách!] / [Cho qua] + đồng hồ + ai đã cho qua rồi.
- `awaiting_block`: hiện một nút "Chặn bằng ..." cho MỖI vai chặn được (Cướp có 2 vai chặn được, phải ra 2 nút) + nút [Cho qua].
- `awaiting_lose_influence`: nếu mình đứng đầu hàng đợi thì hiện 2 nút chọn lá; không thì hiện đang chờ ai.
- `awaiting_exchange`: nếu là mình thì hiện kho lá để chọn giữ, kèm đếm "đã chọn x/n"; nút xác nhận khoá cho tới khi chọn đủ.
- `finished`: người thắng + nút "Chơi lại" cho chủ phòng.

CÁCH LÀM:
1. Đọc TOÀN BỘ file plan, đặc biệt "Global Constraints" và "Task 5".
2. Đọc `frontend/src/games/skull/SkullView.tsx` để thấy một màn hình game nhiều pha và cách nó nhận props.
3. Làm ĐÚNG từng bước. Plan đã viết sẵn toàn bộ code.

RÀNG BUỘC TUYỆT ĐỐI:
- Chỉ được TẠO file mới trong `frontend/src/games/coup/` và `backend/test/coup.deadlockSweep.test.ts`.
- Bốn file được SỬA, mỗi file vài dòng: `frontend/src/games/registry.tsx` (+1 import +1 dòng), `frontend/src/types/game.ts` (+1 giá trị union), `frontend/src/components/lobby/GamePicker.tsx` (+1 giá trị union, +1 phần tử mảng), `frontend/src/App.tsx` (+1 import, SỬA đúng 1 dòng `title`).
- Ở `App.tsx` chỉ được đổi ĐÚNG dòng `title=...` theo hướng dẫn trong plan Bước 5.7. Không đụng dòng nào khác.
- KHÔNG sửa: Board.tsx, Cell.tsx, MiniGameScreen.tsx, SkullView.tsx, NoThanksView.tsx, useSocket.ts, useRoom.ts.
- KHÔNG sửa gì khác trong backend/ ngoài file test mới.
- Không dùng react-three-fiber / 3D. Không thêm thư viện npm.
- Comment code bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: `cd backend; npm test` — ghi số test xanh.

KHI XONG, BÁO CÁO:
- Số test xanh trước và sau. Phép quét sẽ thêm rất nhiều test — nói rõ con số cuối.
- Nếu phép quét bắt được lỗi treo ván: liệt kê TỪNG ca đỏ (số người, kịch bản, ai rời) và bạn đã sửa gì trong `onPlayerLeave` để chữa. Đây là phần báo cáo giá trị nhất, đừng bỏ qua.
- Kết quả `cd backend; npx tsc --noEmit`.
- Kết quả `cd frontend; npx tsc -b` và `npm run build`.
- Xác nhận CẢ BỐN game vẫn chơi được: Cờ Tỷ Phú, Không Cảm Ơn!, Sọ & Hoa Hồng, Đảo Chính.
- Xác nhận đã cập nhật `docs/PROGRESS.md` theo Bước 5.9.
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 18 — Hướng dẫn chơi: khung tour dùng chung

```
Bạn đang làm trong dự án nền tảng game bàn cờ online (Node + TypeScript + Socket.IO backend, React 19 + Vite + TailwindCSS 3 frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: nền tảng đã có 4 game chạy được. Giờ làm HƯỚNG DẪN CHƠI TƯƠNG TÁC: người chơi bấm nút ở sảnh, màn hình game hiện lên với từng phần sáng lên lần lượt, có đường chỉ, chú thích, các bước và nút Bỏ qua. Đây là phiên ĐẦU TIÊN của 4 phiên, chỉ làm khung dùng chung — chưa nhìn thấy gì trên màn hình.

NHIỆM VỤ: thực hiện **Task 1** trong `docs/superpowers/plans/2026-08-09-huong-dan-choi.md`.

CÁCH LÀM:
1. Đọc TOÀN BỘ file plan, đặc biệt "Global Constraints", mục "⚠️ CÁI BẪY LỚN NHẤT CỦA CẢ PLAN", và "Task 1".
2. Đọc thêm `docs/superpowers/specs/2026-08-09-huong-dan-choi-design.md` mục 3, 5, 6.
3. Làm ĐÚNG từng bước. Plan đã viết sẵn TOÀN BỘ code — dùng đúng code đó, đừng cải tiến, đừng đổi tên biến, đừng đổi class Tailwind.
4. TDD cho phần hàm thuần: viết test trước → chạy cho ĐỎ → viết code → chạy cho XANH.

ĐIỂM DỄ SAI CỦA PHIÊN NÀY:
- Trong `TourOverlay.tsx`, câu lệnh tìm phần tử PHẢI là `document.querySelector(\`#tour-san-khau [data-tour="${step.anchor}"]\`)`. TUYỆT ĐỐI KHÔNG được viết `querySelector('[data-tour=...]')` trần trụi. Lý do nằm ở mục "CÁI BẪY LỚN NHẤT" trong plan — bỏ phần `#tour-san-khau` thì tour sẽ hỏng, nhưng CHỈ hỏng khi mở giữa ván thật, nên rất dễ lọt.
- Việc đo vị trí phải nằm trong `requestAnimationFrame`. Đo ngay lập tức sẽ bắt được vị trí của bước TRƯỚC ĐÓ vì ván giả của bước mới chưa render xong.
- `viTri.ts` KHÔNG được đọc `window`. Mọi kích thước màn hình truyền vào bằng tham số — đó là lý do nó test được.
- `tourRegistry.ts` ở phiên này để RỖNG (chỉ có comment). Đừng import kịch bản game nào, chúng chưa tồn tại.

RÀNG BUỘC TUYỆT ĐỐI:
- ĐÂY LÀ ĐỢT CHỈ ĐỘNG FRONTEND. KHÔNG sửa bất cứ thứ gì trong `backend/`.
- Chỉ TẠO file mới trong `frontend/src/components/tour/` và `frontend/src/games/tourRegistry.ts`.
- KHÔNG sửa file nào đang có ở phiên này.
- KHÔNG thêm thư viện npm. Cấm dùng intro.js / shepherd.js / driver.js / @testing-library. Không sửa package.json.
- Comment code bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: chạy `cd frontend; npx vitest run` (phải ra 56) và `cd backend; npm test` (phải ra 705). Không đúng hai con số này thì DỪNG và báo.

KHI XONG, BÁO CÁO:
- Số test frontend trước và sau (phải TĂNG), số test backend (phải vẫn đúng 705).
- Kết quả `cd frontend; npx tsc -b` và `npm run build`.
- Dán ra dòng code `querySelector` trong TourOverlay.tsx để tôi xác nhận có `#tour-san-khau`.
- Bạn làm KHÁC plan ở chỗ nào, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 19 — Hướng dẫn chơi: Đảo Chính + nối vào sảnh

```
Bạn đang làm trong dự án nền tảng game bàn cờ online (React 19 + Vite + TailwindCSS 3 frontend, Node + TypeScript backend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: phiên trước đã tạo xong khung tour dùng chung trong `frontend/src/components/tour/`. Giờ viết kịch bản cho game Đảo Chính và nối nút vào sảnh — đây là phiên ĐẦU TIÊN nhìn thấy kết quả trên màn hình.

NHIỆM VỤ: thực hiện **Task 2** trong `docs/superpowers/plans/2026-08-09-huong-dan-choi.md`.

CÁCH LÀM:
1. Đọc TOÀN BỘ file plan, đặc biệt "Global Constraints" và "Task 2".
2. Mở `frontend/src/games/coup/CoupView.tsx` và `frontend/src/games/coup/types.ts` đọc kỹ TRƯỚC KHI viết — bạn cần biết chính xác tên trường của `CoupViewState` và `CoupPlayerView`, và cấu trúc JSX để gắn điểm neo.
3. Làm ĐÚNG từng bước. Plan đã viết sẵn toàn bộ code kịch bản và bảng 8 điểm neo cần gắn.

ĐIỂM DỄ SAI NHẤT — GẮN ĐIỂM NEO:
Bảng ở Bước 2.2 liệt kê 8 chỗ, mỗi chỗ chỉ THÊM MỘT THUỘC TÍNH `data-tour={...}` vào thẻ JSX có sẵn. TUYỆT ĐỐI KHÔNG đổi class, KHÔNG đổi cấu trúc thẻ, KHÔNG đổi logic, KHÔNG bọc thêm thẻ div mới. Nếu bạn thấy phải đổi cấu trúc JSX mới gắn được — DỪNG và báo cho tôi.

ĐIỂM DỄ SAI THỨ HAI — VÁN GIẢ PHẢI GIẤU BÀI ĐÚNG NHƯ SERVER:
Trong hàm `nguoi()` của `tour.ts`, lá của NGƯỜI KHÁC phải để `role: null`, chỉ lá của chính người xem mới có vai thật. Đây là cách `viewFor` bên server làm. Nếu bạn để lộ vai thật của đối thủ thì ván giả dạy sai — người học tưởng mình nhìn được bài đối thủ.

RÀNG BUỘC TUYỆT ĐỐI:
- KHÔNG sửa gì trong `backend/`. `cd backend; npm test` phải vẫn đúng 705.
- KHÔNG sửa gì trong `frontend/src/components/tour/` (đã xong ở phiên trước). Nếu bạn thấy khung tour có lỗi, DỪNG và báo — đừng tự sửa.
- Với `CoupView.tsx`: CHỈ được thêm 1 dòng import và 8 thuộc tính `data-tour`. Không gì khác.
- Với `GameLobby.tsx` và `MiniGameScreen.tsx`: chỉ thêm import, thêm state, thêm khối JSX như plan ghi. KHÔNG dọn dẹp code sẵn có, KHÔNG refactor.
- KHÔNG thêm thư viện npm.
- Comment code bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: `cd frontend; npx vitest run` và `cd backend; npm test` — ghi lại hai con số.

KHI XONG, BÁO CÁO:
- Số test frontend và backend trước/sau (backend phải vẫn đúng 705).
- Kết quả `cd frontend; npx tsc -b` và `npm run build`.
- Chạy `cd frontend; Select-String -Pattern "data-tour" -Path src\games\coup\CoupView.tsx` và dán kết quả — tôi cần thấy đủ 8 dòng.
- Chạy `git diff --stat` và dán kết quả, để tôi xác nhận bạn không sửa file ngoài danh sách.
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 20 — Hướng dẫn chơi: Sọ & Hoa Hồng

```
Bạn đang làm trong dự án nền tảng game bàn cờ online (React 19 + Vite + TailwindCSS 3 frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: khung tour và kịch bản Đảo Chính đã xong, nút hướng dẫn ở sảnh đã chạy. Giờ chỉ lặp lại đúng khuôn mẫu đó cho game Sọ & Hoa Hồng.

NHIỆM VỤ: thực hiện **Task 3** trong `docs/superpowers/plans/2026-08-09-huong-dan-choi.md`.

CÁCH LÀM:
1. Đọc "Global Constraints" và "Task 3" trong plan.
2. Đọc `frontend/src/games/coup/tour.ts` để thấy khuôn mẫu một kịch bản đã hoàn chỉnh.
3. Mở `frontend/src/games/skull/SkullView.tsx` và `frontend/src/games/skull/types.ts` đọc kỹ trước khi viết.
4. Làm ĐÚNG từng bước. Plan đã viết sẵn toàn bộ code và bảng 7 điểm neo.

ĐIỂM DỄ SAI NHẤT CỦA PHIÊN NÀY:
Điểm neo số 6 (`oKhaiGia`) và số 7 (`nutDauGia`) nằm ở hai thẻ có class GIỐNG HỆT NHAU: `<div className="flex items-center gap-2">`. Phân biệt bằng nhánh pha bao ngoài — số 6 nằm trong `{s.phase === 'placing' && (...)}`, số 7 nằm trong `{s.phase === 'bidding' && (...)}`. Gắn nhầm thì `tsc` vẫn xanh, build vẫn chạy, chỉ có tour trỏ sai chỗ ở hai bước. Đọc kỹ trước khi gắn.

ĐIỂM DỄ SAI THỨ HAI: trong hàm `banChoi()` của `tour.ts`, thẻ của NGƯỜI KHÁC phải để `hand: []` và `stack: []`, chỉ lộ `handCount`/`stackCount`. Đó là cách `viewFor` bên server làm. Để lộ loại thẻ là dạy sai người học.

RÀNG BUỘC TUYỆT ĐỐI:
- KHÔNG sửa gì trong `backend/`. Con số 705 test phải giữ nguyên.
- KHÔNG sửa gì trong `frontend/src/components/tour/`, `GameLobby.tsx`, `MiniGameScreen.tsx`, hay bất cứ file nào của Đảo Chính. Ba file đó đã xong.
- Với `SkullView.tsx`: CHỈ thêm 1 dòng import và 7 thuộc tính `data-tour`.
- Với `tourRegistry.ts`: chỉ thêm 1 import và 1 dòng.
- KHÔNG thêm thư viện npm. Comment bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: `cd frontend; npx vitest run` và `cd backend; npm test` — ghi lại hai con số.

KHI XONG, BÁO CÁO:
- Hai con số test trước/sau.
- Kết quả `cd frontend; npx tsc -b` và `npm run build`.
- Chạy `cd frontend; Select-String -Pattern "data-tour" -Path src\games\skull\SkullView.tsx` và dán kết quả — phải đủ 7 dòng.
- Nói rõ bạn phân biệt điểm neo #6 và #7 bằng cách nào.
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 21 — Hướng dẫn chơi: Không Cảm Ơn! + chốt sổ

```
Bạn đang làm trong dự án nền tảng game bàn cờ online (React 19 + Vite + TailwindCSS 3 frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: khung tour và kịch bản của Đảo Chính, Sọ & Hoa Hồng đã xong. Đây là phiên cuối — làm nốt game thứ ba rồi chốt sổ tài liệu.

NHIỆM VỤ: thực hiện **Task 4** trong `docs/superpowers/plans/2026-08-09-huong-dan-choi.md`.

CÁCH LÀM:
1. Đọc "Global Constraints" và "Task 4" trong plan.
2. Đọc `frontend/src/games/skull/tour.ts` để thấy khuôn mẫu.
3. Mở `frontend/src/games/nothanks/NoThanksView.tsx` và `types.ts` đọc kỹ trước khi viết.
4. Làm ĐÚNG từng bước. Plan đã viết sẵn toàn bộ code, bảng 5 điểm neo, và nội dung cần thêm vào `docs/PROGRESS.md`.

LƯU Ý: hai điểm neo cuối (`chipCuaToi`, `dayBai`) nằm bên trong `s.players.map(...)`, nên phải gắn có điều kiện `p.id === playerId ? NEO.x : undefined` — nếu gắn vô điều kiện thì cả ba người chơi đều mang cùng một `data-tour` và tour sẽ trỏ vào người đầu danh sách thay vì vào bạn.

RÀNG BUỘC TUYỆT ĐỐI:
- KHÔNG sửa gì trong `backend/`. Con số 705 test phải giữ nguyên.
- KHÔNG sửa gì trong `frontend/src/components/tour/`, `GameLobby.tsx`, `MiniGameScreen.tsx`, hay file của hai game đã làm.
- Với `NoThanksView.tsx`: CHỈ thêm 1 dòng import và 5 thuộc tính `data-tour`.
- KHÔNG thêm thư viện npm. Comment bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: `cd frontend; npx vitest run` và `cd backend; npm test` — ghi lại hai con số.

KHI XONG, BÁO CÁO:
- Hai con số test trước/sau (backend phải vẫn đúng 705).
- Kết quả `cd frontend; npx tsc -b` và `npm run build`.
- Chạy `cd frontend; Select-String -Pattern "data-tour" -Path src\games\nothanks\NoThanksView.tsx` và dán kết quả — phải đủ 5 dòng.
- Xác nhận đã cập nhật `docs/PROGRESS.md`.
- Xác nhận `TOUR_SCRIPTS` giờ có đủ 3 game: coup, skull, nothanks.
- KIỂM THỬ TAY: plan có danh sách ở cuối, cần trình duyệt. Nếu bạn không tự mở được trình duyệt thì nói rõ và liệt kê đủ danh sách đó ra để tôi tự kiểm.
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 22 — Cờ Gánh: hàm thuần

```
Bạn đang làm trong dự án nền tảng game bàn cờ online (Node + TypeScript + Socket.IO backend, React + Vite frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: nền tảng đã có 4 game chạy được (Cờ Tỷ Phú, Không Cảm Ơn!, Sọ & Hoa Hồng, Đảo Chính). Đây là phiên đầu của game thứ năm — Cờ Gánh, cờ dân gian Việt Nam, 2 người, bàn 5×5. Phiên này CHỈ tạo file mới, không đụng vào bất cứ file nào đang chạy.

NHIỆM VỤ: thực hiện **Task 1 và Task 2** trong `docs/superpowers/plans/2026-08-09-game-coganh.md`.

CÁCH LÀM:
1. Đọc "Global Constraints" trong plan.
2. Đọc mục §2 (luật chơi) trong `docs/superpowers/specs/2026-08-09-game-coganh-design.md` — nhất là §2.4 gánh, §2.5 vây, §2.8 vì sao không bí nước.
3. Đọc `backend/src/platform/games/nothanks/rules.ts` để thấy khuôn mẫu hàm thuần.
4. Làm ĐÚNG từng bước theo thứ tự: viết test → chạy cho ĐỎ → viết code → chạy cho XANH → commit. Plan đã viết sẵn toàn bộ code lẫn test.

BA CHỖ DỄ SAI NHẤT — đọc kỹ trước khi gõ:

1. **56 và 26 là hai con số KHÁC NHAU, đừng lẫn.** Bàn có 56 CẠNH (tổng bậc của bảng KE là 112) nhưng chỉ 26 NÉT VẼ trên giao diện — vì một nét ngang chạy suốt bàn bằng 4 cạnh. Test ở phiên này khẳng định 112. Con số 26 là của phiên 24, đừng dùng ở đây.

2. **Gánh KHÔNG dây chuyền.** Quân vừa đổi màu không tiếp tục gánh quân khác. Phải tính đồng thời từ một ảnh chụp bàn, không được lặp cho tới khi ổn định. Có test riêng cho ca này.

3. **Vây CHỈ xét nhóm của ĐỐI PHƯƠNG, tuyệt đối không xét nhóm của người vừa đi.** Nghe có vẻ thiếu đối xứng nhưng đó là chủ ý: nhờ vậy mà khi tới lượt ai thì mọi nhóm quân của người đó chắc chắn còn đường thở, tức là "bí nước" không thể xảy ra. Thêm phần xét nhóm mình vào là phá vỡ tính chất đó và tạo ra luật tự sát không có trong cờ dân gian.

RÀNG BUỘC TUYỆT ĐỐI:
- KHÔNG sửa bất cứ file nào đang có. Phiên này chỉ TẠO 3 file mới: `backend/src/platform/games/coganh/types.ts`, `.../rules.ts`, `backend/test/coganh.rules.test.ts`.
- KHÔNG đụng vào `platform/types.ts` hay `platform/registry.ts` — việc đăng ký là của phiên 23.
- KHÔNG gọi `Math.random()` trong `rules.ts`.
- KHÔNG thêm thư viện npm. Tên biến và comment bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: `cd backend; npm test` — ghi lại số test xanh (phải là 705).

KHI XONG, BÁO CÁO:
- Số test trước/sau (phải TĂNG, không được giảm).
- Kết quả `cd backend; npx tsc --noEmit`.
- Dán output của `cd backend; npx vitest run test/coganh.rules.test.ts`.
- Xác nhận `git status` sạch và bạn đã commit ĐỦ 2 lần (một cho Task 1, một cho Task 2).
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 23 — Cờ Gánh: engine + module + test bất biến

```
Bạn đang làm trong dự án nền tảng game bàn cờ online (Node + TypeScript + Socket.IO backend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: phiên trước đã viết xong toàn bộ hàm thuần của Cờ Gánh trong `backend/src/platform/games/coganh/rules.ts`. Phiên này dựng máy trạng thái, adapter cho nền tảng, và bộ test bất biến.

NHIỆM VỤ: thực hiện **Task 3, Task 4 và Task 5** trong `docs/superpowers/plans/2026-08-09-game-coganh.md`.

CÁCH LÀM:
1. Đọc "Global Constraints" trong plan.
2. Đọc `backend/src/platform/games/coganh/rules.ts` (bạn hoặc phiên trước vừa viết) và `backend/src/platform/games/nothanks/module.ts` để thấy khuôn mẫu adapter.
3. Đọc §2.6, §2.9, §5, §6, §7 trong `docs/superpowers/specs/2026-08-09-game-coganh-design.md`.
4. Làm ĐÚNG từng bước, commit sau mỗi task (3 commit).

BỐN CHỖ DỄ SAI NHẤT:

1. **Guard 1 và guard 3 trả về chuỗi lỗi RỖNG, không phải câu tiếng Việt.** `{ ok: false, error: '' }` là cơ chế TỪ CHỐI IM LẶNG sẵn có của `index.ts`. Hai ca đó ("ván đã kết thúc" và "chưa tới lượt") là hệ quả độ trễ mạng — người chơi bấm hai lần hoặc bấm đúng lúc đồng hồ vừa hết — nên bắn toast đỏ vào mặt họ là oan. Guard 4 đến 7 thì ngược lại, PHẢI có câu lỗi rõ ràng. Đừng "sửa cho nhất quán".

2. **Thứ tự kiểm ở bước 5 của `diChuyen` phải đúng a → b → c:** lặp thế 3 lần → chạm 200 nước → hết nước đi. Đảo thứ tự thì cùng một ván ra hai kết cục khác nhau.

3. **`viewFor` BẮT BUỘC loại bỏ `lichSuThe`.** Trường đó phình tới ~200 mục, khoảng 6 KB gửi lại sau MỖI nước đi. Đây đúng là loại lỗi payload mà dự án đã phải tốn một đợt tối ưu để sửa. Có test khẳng định chuỗi JSON của view không chứa `lichSuThe`.

4. **`onPlayerLeave` KHÔNG được ghi đè `ketThuc` đã có.** Khi người đang tới lượt rớt mạng, đồng hồ nước đi (60s) và ân hạn reconnect (60s) khởi động cùng lúc và đua nhau. Hai nhánh cùng kết cục nên vô hại — nhưng chỉ khi nhánh chậm hơn không dựng lại kết quả trên ván đã xong. Có test riêng tên "KHÔNG ghi đè kết quả đã có".

VỀ VIỆC ĐĂNG KÝ: chỉ được thêm ĐÚNG 1 giá trị vào union `GameId` trong `backend/src/platform/types.ts`, và ĐÚNG 2 dòng vào `backend/src/platform/registry.ts` (một import, một mục). Không sửa gì khác trong hai file đó.

VỀ TEST BẤT BIẾN (Task 5): file này THAY THẾ cho phép quét chống treo ván của Sọ & Hoa Hồng và Đảo Chính. Nếu bất biến số 2 ("người tới lượt luôn có ít nhất một nước đi") ĐỎ thì DỪNG LẠI NGAY, đừng sửa test — nó có nghĩa là thứ tự bước 2–3 trong `apDungNuoc` sai. Báo cho tôi.

RÀNG BUỘC TUYỆT ĐỐI:
- KHÔNG sửa `backend/src/index.ts`, `backend/src/game/gameManager.ts`, hay file của 4 game cũ.
- KHÔNG sửa `rules.ts` và `types.ts` của Cờ Gánh trừ khi plan bảo thế.
- KHÔNG sửa test cho nó xanh. Test là cổng chất lượng, không phải thứ để chiều.
- KHÔNG thêm thư viện npm. Comment bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: `cd backend; npm test` — ghi lại số test xanh.

KHI XONG, BÁO CÁO:
- Số test trước/sau.
- Kết quả `cd backend; npx tsc --noEmit`.
- Dán output của `cd backend; npx vitest run test/coganh.batBien.test.ts` kèm THỜI GIAN chạy (phải dưới 5 giây).
- Chạy `cd backend; Select-String -Pattern "coganh" -Path src\platform\registry.ts` và dán kết quả — phải đúng 2 dòng.
- Xác nhận `git status` sạch và đã commit ĐỦ 3 lần.
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 24 — Cờ Gánh: giao diện bàn cờ ⚠️

```
Bạn đang làm trong dự án nền tảng game bàn cờ online (React 19 + Vite + TailwindCSS 3 frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: toàn bộ luật Cờ Gánh đã xong và đã có test vét kỹ ở backend. Phiên này dựng giao diện. ĐÂY LÀ PHIÊN NGUY HIỂM NHẤT CỦA CẢ ĐỢT — không phải vì khó, mà vì frontend chạy `environment: 'node'` và dự án không có testing-library, nên KHÔNG có test tự động nào che tầng này. Mọi lỗi ở đây chỉ lộ ra khi có người mở trình duyệt.

NHIỆM VỤ: thực hiện **Task 6, Task 7 và Task 8** trong `docs/superpowers/plans/2026-08-09-game-coganh.md`.

CÁCH LÀM:
1. Đọc "Global Constraints" trong plan.
2. Đọc §9 trong `docs/superpowers/specs/2026-08-09-game-coganh-design.md`.
3. Đọc `frontend/src/games/nothanks/NoThanksView.tsx` để thấy khuôn mẫu một màn hình game.
4. Làm ĐÚNG từng bước, commit sau mỗi task (3 commit).

CHỖ DỄ SAI NHẤT — CÁI NÀY QUAN TRỌNG HƠN CẢ:

**`moPhongChon` phải dùng làm GIÁ TRỊ DỰ PHÒNG, tuyệt đối KHÔNG phải giá trị khởi tạo của `useState`.**

```
const [chonTay, setChonTay] = useState<number | null>(null);
const dangChon = chonTay ?? s.moPhongChon ?? null;          // ĐÚNG

const [dangChon] = useState(s.moPhongChon ?? null);          // SAI
```

Lý do: `TourModal.tsx` render component game ở cùng một vị trí trong cây React qua mọi bước hướng dẫn và KHÔNG có `key`, nên React giữ nguyên instance — mà `useState(x)` chỉ đọc `x` ở lần mount đầu tiên. Viết kiểu sai thì bước 2 của hướng dẫn ra một bàn cờ trống trơn, và lỗi này ẩn hiện thất thường (mở thẳng bước 2 thì lại chạy) nên rất khó lần ra.

BA CHỖ DỄ SAI TIẾP THEO:

1. **26 nét vẽ, không phải 56.** Backend có 56 cạnh đồ thị; frontend vẽ 26 nét (5 ngang + 5 dọc + 16 chéo, mỗi ô vuông nhỏ đúng một đường chéo, xen kẽ). Test ở phiên này khẳng định 26.

2. **Chạm giữ 400ms không được nuốt mất cú chạm thường.** Chạm nhanh phải đi được nước cờ; chỉ khi giữ đủ 400ms mới hiện xem trước và chặn đúng MỘT cú click ngay sau đó. Plan đã viết sẵn cơ chế `chanClickRef`.

3. **Frontend có bản sao hình học đường kẻ, và đó là CHỦ Ý.** Nó chỉ dùng để VẼ; mọi quyết định về luật đến từ `goiY` server gửi xuống. Đừng tự viết lại logic tính nước đi ở frontend — làm thế là tạo ra bản luật thứ hai, đúng thứ thiết kế này cố tránh.

RÀNG BUỘC TUYỆT ĐỐI:
- KHÔNG sửa gì trong `backend/`. Con số test backend phải giữ nguyên.
- KHÔNG sửa `frontend/src/components/tour/TourModal.tsx` để thêm `key` — đó cũng chữa được lỗi trên, nhưng file đó là hạ tầng chung của 3 tour đang chạy, không có test nào che.
- KHÔNG sửa `MiniGameScreen.tsx`, `GameLobby.tsx`, hay file của 4 game cũ.
- Với `frontend/src/games/registry.tsx`: CHỈ thêm 1 dòng import và 1 dòng trong `GAME_VIEWS`.
- KHÔNG thêm thư viện npm (kể cả thư viện vẽ bàn cờ hay kéo thả). Comment bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: `cd frontend; npx vitest run` và `cd backend; npm test` — ghi lại hai con số.

KHI XONG, BÁO CÁO:
- Hai con số test trước/sau (backend phải KHÔNG ĐỔI, frontend phải TĂNG).
- Kết quả `cd frontend; npx tsc -b` và `npm run build`.
- Dán nguyên dòng code tính `dangChon` trong `BanCo.tsx` ra cho tôi xem.
- Chạy `cd frontend; Select-String -Pattern "coganh" -Path src\games\registry.tsx` và dán kết quả — phải đúng 2 dòng.
- KIỂM THỬ TAY: Task 8 bước 4 yêu cầu mở 2 tab chơi thử một ván. Nếu bạn không tự mở được trình duyệt thì NÓI RÕ, và liệt kê đủ 8 mục đầu của danh sách §11 trong spec ra để tôi tự kiểm.
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 25 — Cờ Gánh: hướng dẫn chơi + hồi quy

```
Bạn đang làm trong dự án nền tảng game bàn cờ online (React 19 + Vite + TailwindCSS 3 frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: Cờ Gánh đã chơi được. Đây là phiên cuối — viết kịch bản hướng dẫn tương tác rồi chốt sổ toàn bộ đợt.

NHIỆM VỤ: thực hiện **Task 9 và Task 10** trong `docs/superpowers/plans/2026-08-09-game-coganh.md`.

CÁCH LÀM:
1. Đọc "Global Constraints" trong plan.
2. Đọc `frontend/src/games/nothanks/tour.ts` để thấy khuôn mẫu kịch bản.
3. Đọc §10 trong `docs/superpowers/specs/2026-08-09-game-coganh-design.md`.
4. Làm ĐÚNG từng bước, commit sau mỗi task (2 commit).

BỐN CHỖ DỄ SAI:

1. **Ba dòng `import` mới phải đặt ở ĐẦU `tour.ts`, không phải cuối.** File đã có sẵn khối `NEO` từ phiên 24; bạn viết tiếp phần kịch bản vào cuối, nhưng import thì lên đầu — ESLint có quy tắc `import/first`.

2. **Hàm `van()` phải trả kiểu `CoGanhViewState` thật, KHÔNG được ép kiểu** kiểu `as unknown as` hay khai `Record<string, unknown>`. Đây là cơ chế an toàn duy nhất của tính năng này: frontend không render test được, nên việc TypeScript kiểm tra từng object literal của ván giả chính là thứ duy nhất bắt lỗi. Đợt hướng dẫn chơi trước đã mất phần bảo vệ đó vì một phép ép kiểu và phải sửa lại sau review.

3. **Ở Task 10 bước 4, nhớ ĐỔI LẠI `SO_VAN` về 300 trước khi commit.** Bạn tạm nâng lên 5000 để soi kỹ một lần, nhưng để nguyên 5000 thì bộ test hằng ngày chậm hẳn.

4. **Trong `docs/PROGRESS.md`, thay `N` và `M` bằng CON SỐ THẬT** bạn đo được ở bước 1, đừng chép nguyên chữ N và M.

RÀNG BUỘC TUYỆT ĐỐI:
- KHÔNG sửa gì trong `backend/src/`. Chỉ được sửa `backend/test/coganh.batBien.test.ts` đúng một con số, và phải trả lại 300.
- KHÔNG sửa `frontend/src/components/tour/`, `MiniGameScreen.tsx`, hay file của 4 game cũ.
- KHÔNG sửa `BanCo.tsx` và `CoGanhView.tsx` — hai file đó xong ở phiên 24. Nếu bạn thấy mình PHẢI sửa để gắn điểm neo thì nghĩa là phiên 24 làm thiếu; dừng lại và báo cho tôi.
- Với `tourRegistry.ts`: chỉ thêm 1 import và 1 dòng.
- KHÔNG thêm thư viện npm. Comment bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: `cd frontend; npx vitest run` và `cd backend; npm test` — ghi lại hai con số.

KHI XONG, BÁO CÁO:
- Hai con số test trước/sau.
- Kết quả `cd frontend; npx tsc -b` và `npm run build`.
- Dán output đợt fuzz 5000 ván, VÀ xác nhận đã đổi lại về 300.
- Xác nhận `TOUR_SCRIPTS` giờ có đủ 4 game: coup, skull, nothanks, coganh.
- Dán đoạn bạn vừa thêm vào `docs/PROGRESS.md` — tôi sẽ kiểm xem N và M có phải số thật không.
- Xác nhận đã mở được một ván cho CẢ 4 GAME CŨ (Task 10 bước 2).
- KIỂM THỬ TAY: liệt kê đủ 16 mục §11 của spec, đánh dấu mục nào bạn kiểm được và mục nào cần trình duyệt.
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 26 — Gia cố điểm đăng ký (làm TRƯỚC khi thêm game thứ 6)

```
Bạn đang làm trong dự án nền tảng game bàn cờ online (Node + TypeScript + Socket.IO backend, React 19 + Vite + TailwindCSS 3 frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: nền tảng có 5 game chạy được. Sắp thêm game thứ 6. Trước đó phải dựng một lưới an toàn.

VÌ SAO PHIÊN NÀY TỒN TẠI: game thứ 5 (Cờ Gánh) từng thêm xong với 771 test xanh, tsc sạch, vite build exit 0 — mà KHÔNG hiện ở sảnh nên không ai chọn được, toàn bộ 1678 dòng thành code chết. Cách chữa khi đó (dùng `Record<GameId, …>` để trình biên dịch ép đủ khoá) chỉ được áp dụng ở 1 trong 4 bảng đăng ký. Phiên này làm nốt 3 bảng còn lại.

NHIỆM VỤ: thực hiện **Task 1** trong `docs/superpowers/plans/2026-08-09-game-hanabi.md`.

CÁCH LÀM:
1. Đọc "Global Constraints" và "Task 1" trong plan. Plan đã viết sẵn TOÀN BỘ code — dùng đúng code đó.
2. Làm đúng thứ tự 9 bước.

PHIÊN NÀY KHÔNG ĐỘNG GÌ TỚI GAME MỚI. Không tạo thư mục hanabi, không thêm 'hanabi' vào union nào.

ĐIỂM DỄ SAI:
1. `GAME_VIEWS` và `TOUR_SCRIPTS` KHÔNG thể là `Record<GameId, X>` đầy đủ, vì Cờ Tỷ Phú CỐ Ý vắng mặt ở cả hai (nó dùng Board.tsx riêng, và hướng dẫn của nó bị bỏ qua có chủ ý vì bàn là WebGL). Phải là `Record<GameId, X | null>` với `monopoly: null`. Đừng cố nhét một giá trị giả vào cho đủ.
2. Sau khi đổi kiểu, các chỗ đánh chỉ số thẳng vào bảng sẽ hỏng kiểu. Phải đổi sang hàm `layView()` / `layTour()` như plan ghi — có 5 chỗ, ở 3 file. Bỏ sót một chỗ là tsc đỏ; đọc kỹ thông báo lỗi thay vì đoán.
3. Trong `TourModal.tsx`, `layView()` giờ có thể trả `null`. Nếu code hiện tại giả định View luôn tồn tại, thêm `if (!View) return null;` như plan ghi.

BƯỚC 8 LÀ BẮT BUỘC, KHÔNG ĐƯỢC BỎ: tạm thêm `| 'thu'` vào union `GameId` ở `frontend/src/types/game.ts`, chạy `cd frontend; npx tsc -b`, xác nhận CÓ lỗi ở CẢ BA file (GamePicker.tsx, registry.tsx, tourRegistry.ts), rồi GỠ `| 'thu'` ra và chạy lại cho sạch. Không làm bước này thì không ai biết lưới an toàn có thật hay không — mà cả phiên này chỉ tồn tại vì lần trước không ai kiểm.

RÀNG BUỘC TUYỆT ĐỐI:
- CHỈ được sửa đúng 7 file trong danh sách "Files" của Task 1. Không file nào khác.
- KHÔNG sửa file của 5 game hiện có (monopoly, nothanks, skull, coup, coganh).
- KHÔNG đổi hành vi, chỉ đổi KIỂU và cách tra cứu.
- KHÔNG thêm thư viện npm. Comment bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: `cd backend; npm test` (phải ra 771) và `cd frontend; npx vitest run` (phải ra 88). Không đúng hai con số này thì DỪNG và báo.

KHI XONG, BÁO CÁO:
- Hai con số test trước/sau (backend phải TĂNG vì thêm 2 test, frontend giữ nguyên 88).
- Kết quả `cd backend; npx tsc --noEmit` và `cd frontend; npx tsc -b`, `npm run build`.
- DÁN NGUYÊN output của Bước 8 — tôi cần thấy đủ ba thông báo lỗi TS, và thấy bạn đã gỡ `| 'thu'` ra.
- `git diff --stat` để tôi xác nhận đúng 7 file.
- Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 27 — Pháo Hoa: hàm thuần

```
Bạn đang làm trong dự án nền tảng game bàn cờ online (Node + TypeScript + Socket.IO backend, React + Vite frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: nền tảng có 5 game. Giờ thêm game thứ 6 — **Hanabi (Pháo Hoa)**: 2–5 người, HỢP TÁC, cả bàn cùng thắng hoặc cùng thua. Điều đặc biệt: mỗi người cầm bài quay mặt ra ngoài — thấy bài mọi người khác, KHÔNG thấy bài mình. Cả bàn xếp 5 dây pháo hoa từ 1 tới 5, tối đa 25 điểm.

Phiên này chỉ làm hàm thuần, chưa nối vào đâu cả.

NHIỆM VỤ: thực hiện **Task 2 và Task 3** trong `docs/superpowers/plans/2026-08-09-game-hanabi.md`.

CÁCH LÀM:
1. Đọc "Global Constraints", "Ba luật sắt của game này", "Task 2", "Task 3" trong plan.
2. Đọc §1 (luật) và §2.3 trong `docs/superpowers/specs/2026-08-09-game-hanabi-design.md`.
3. Làm Task 2 xong hẳn (kể cả commit) rồi mới sang Task 3.
4. TDD cho cả hai: viết test → chạy cho ĐỎ → viết code → chạy cho XANH. Không bỏ bước chạy-cho-đỏ.
5. Plan đã viết sẵn TOÀN BỘ code test và code cài đặt — dùng đúng code đó, đừng cải tiến, đừng đổi tên biến.

HÀM QUAN TRỌNG NHẤT LÀ `apDungManhMoi`. Nó phải ghi CẢ HAI VẾ:
- lá KHỚP manh mối  → ghi khẳng định (`mauDung` / `soDung`)
- lá KHÔNG khớp     → ghi phủ định  (`mauLoai` / `soLoai`)
Vế phủ định là chủ ý thiết kế, không phải thừa: ở bàn thật, nghe "lá 1 và 3 của bạn là Đỏ" là bạn biết luôn lá 2, 4, 5 KHÔNG đỏ. Đó là gánh nặng trí nhớ thuần tuý nên máy nhớ hộ.

`apDungManhMoi` PHẢI THUẦN: không được sửa mảng `ghiChu` truyền vào, và mảng con (`mauLoai`, `soLoai`) phải là mảng MỚI chứ không dùng chung tham chiếu. Plan có test riêng cho cả hai điều này.

RÀNG BUỘC TUYỆT ĐỐI:
- CHỈ tạo file mới: `backend/src/platform/games/hanabi/types.ts`, `rules.ts`, và `backend/test/hanabi.rules.test.ts`. KHÔNG sửa file nào đang có.
- KHÔNG đăng ký gì vào registry ở phiên này. KHÔNG thêm 'hanabi' vào union GameId. Chưa tới lúc.
- KHÔNG gọi `Math.random()` trong `rules.ts`. Mọi ngẫu nhiên đi qua tham số `rng: () => number`.
- KHÔNG thêm thư viện npm. Comment bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: `cd backend; npm test` — ghi số test xanh.

KHI XONG, BÁO CÁO:
- Số test xanh trước và sau (phải TĂNG).
- Kết quả `cd backend; npx tsc --noEmit`.
- Xác nhận đã commit 2 lần (một cho Task 2, một cho Task 3).
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 28 — Pháo Hoa: máy trạng thái ⚠️ PHIÊN DỄ SAI

```
Bạn đang làm trong dự án nền tảng game bàn cờ online (Node + TypeScript + Socket.IO backend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: phiên trước đã xong `types.ts` và `rules.ts` của game Pháo Hoa (Hanabi). Giờ dựng máy trạng thái: ba hành động (đánh bài / bỏ bài / cho manh mối) và ba đường kết thúc ván.

NHIỆM VỤ: thực hiện **Task 4** trong `docs/superpowers/plans/2026-08-09-game-hanabi.md`.

CÁCH LÀM:
1. Đọc "Global Constraints", "Ba luật sắt của game này", "Task 4" trong plan.
2. Đọc §1.5, §1.5b, §2.5, §2.7, §2.8 trong `docs/superpowers/specs/2026-08-09-game-hanabi-design.md`.
3. TDD: viết CẢ HAI file test trước → chạy cho ĐỎ → viết `engine.ts` → chạy cho XANH.
4. Plan đã viết sẵn toàn bộ code — dùng đúng code đó.

ĐÂY LÀ PHIÊN DỄ SAI NHẤT CỦA ĐỢT NÀY. Bốn chỗ chết người:

1. ⚠️ **LOG KHÔNG BAO GIỜ ĐƯỢC NÊU TÊN LÁ VỪA RÚT.** Dòng log trong hàm `rutLa` phải đúng là `"{tên} rút 1 lá mới."` — không màu, không số. Viết `pushLog(\`... rút ${nhanLa(la)}\`)` là phản xạ tự nhiên của bất kỳ ai, VÀ NÓ PHÁ SẠCH GAME: nền tảng chỉ có MỘT mảng logs phát cho mọi người, không lọc theo người xem, nên nêu tên lá ở đó là lộ bài của chính chủ. Có test riêng bắt lỗi này.

2. ⚠️ **`tay` và `ghiChu` phải xoá CÙNG MỘT NHỊP.** Xoá lá ở ô i thì phải xoá ghi chú ở ô i ngay lập tức. Plan gói việc này vào một hàm `rutKhoiTay` — dùng đúng hàm đó, đừng viết `splice` rải rác. Lệch một ô là cả bàn suy luận sai mà không ai biết.

3. ⚠️ **Đếm ngược lượt cuối rất dễ lệch một nhịp.** Khi bộ bài cạn, bộ đếm được ĐẶT (không trừ) ở cuối lượt đó, rồi mới trừ dần từ lượt sau. Nhờ vậy mỗi người được đúng 1 lượt cuối. Plan có ví dụ kiểm tay cho 2 người và test riêng cho cả 2 lẫn 4 người. Cả ba hành động phải dùng CHUNG hàm `ketThucLuot` — viết ba bản riêng là cách chắc chắn nhất để lệch.

4. ⚠️ **Thứ tự trong `manhMoi`: phải biết manh mối trỏ vào mấy lá TRƯỚC khi trừ xu.** Trừ xu rồi mới phát hiện nó trỏ vào 0 lá là mất trắng một xu của cả bàn, âm thầm, không ai nhận ra tới cuối ván. Tương tự, `boLa` phải kiểm "đang đủ 8 xu" TRƯỚC khi động vào tay bài.

CŨNG QUAN TRỌNG: trong `danh`, việc kiểm kết thúc ván phải nằm TRƯỚC việc rút lá thay thế. Cháy hết cầu chì rồi thì không rút thêm lá, không chuyển lượt, và điểm chốt tại đó.

TUYỆT ĐỐI KHÔNG thêm hành động "bỏ lượt" / "pass". Game này không có, và spec §1.5b chứng minh nó không cần thiết (người tới lượt LUÔN có ít nhất một hành động hợp lệ ở mọi mức xu). Thêm vào là mở đường treo ván.

RÀNG BUỘC TUYỆT ĐỐI:
- CHỈ tạo `backend/src/platform/games/hanabi/engine.ts`, `backend/test/hanabi.engine.test.ts`, `backend/test/hanabi.ketThuc.test.ts`.
- KHÔNG sửa `types.ts` và `rules.ts` đã xong ở phiên trước. Nếu thấy phải sửa, DỪNG và báo cho tôi.
- KHÔNG đăng ký vào registry ở phiên này.
- Tên hàm bỏ bài là `boLa`, KHÔNG phải `bo` — `bo` đã là tên trường bộ bài trong state.
- Câu thông báo lỗi phải giữ NGUYÊN TỪNG CHỮ theo bảng trong plan.
- KHÔNG thêm thư viện npm. Comment bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: `cd backend; npm test` — ghi số test xanh.

KHI XONG, BÁO CÁO:
- Số test xanh trước và sau.
- Kết quả `cd backend; npx tsc --noEmit`.
- DÁN NGUYÊN thân hàm `rutLa` của bạn ra đây — tôi cần tự mắt xác nhận dòng log không nêu tên lá.
- Xác nhận cả ba hành động đều gọi cùng một hàm `ketThucLuot` (dán 3 dòng gọi đó).
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 29 — Pháo Hoa: module + `viewFor` NGƯỢC CHIỀU + bất biến ⚠️

```
Bạn đang làm trong dự án nền tảng game bàn cờ online (Node + TypeScript + Socket.IO backend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: engine Pháo Hoa đã xong. Giờ viết adapter cắm vào nền tảng, đăng ký vào registry, và viết bộ test bất biến.

NHIỆM VỤ: thực hiện **Task 5 và Task 6** trong `docs/superpowers/plans/2026-08-09-game-hanabi.md`.

CÁCH LÀM:
1. Đọc "Global Constraints", "Task 5", "Task 6" trong plan.
2. Đọc §2.6 trong `docs/superpowers/specs/2026-08-09-game-hanabi-design.md` — mục quan trọng nhất của cả spec.
3. Mở `backend/src/platform/games/coganh/module.ts` đọc trước để thấy khuôn 11 hook.
4. Làm Task 5 xong hẳn (kể cả commit) rồi mới sang Task 6.
5. TDD: viết test → ĐỎ → viết code → XANH.

⚠️ ĐIỂM CHẾT NGƯỜI CỦA PHIÊN NÀY — `viewFor` CHẠY NGƯỢC CHIỀU MỌI GAME TRƯỚC:

Skull và Đảo Chính giấu bài NGƯỜI KHÁC khỏi người xem.
Pháo Hoa giấu bài **CỦA CHÍNH NGƯỜI XEM** và để lộ bài của mọi người khác.

  tay: p.id === playerId ? null : p.tay      ← ĐÚNG
  tay: p.id === playerId ? p.tay : null      ← SAI, ngược 180 độ

Viết theo quán tính là sai, và `tsc` KHÔNG bắt được vì hai kiểu giống hệt nhau. Chỉ có test bắt được. Plan có `hanabi.viewFor.test.ts` khẳng định CẢ HAI CHIỀU — chạy nó xong hãy tin.

Ba nguồn phải giấu:
  1. `bo` (bộ bài chưa rút) — giấu với TẤT CẢ, thay bằng `soLaConLai`
  2. `players[người xem].tay` — bài của chính người xem
  3. `logs` — đã lo ở phiên 28, không xử lý ở đây

ĐIỂM DỄ SAI THỨ HAI: thêm `'hanabi'` vào union `GameId` trong `backend/src/platform/types.ts` sẽ làm `GAME_MODULES` ĐỎ ngay, vì phiên 26 đã bỏ `Partial` khỏi nó. ĐÓ LÀ LƯỚI AN TOÀN HOẠT ĐỘNG ĐÚNG — đừng "sửa" bằng cách thêm `Partial` lại. Thêm mục `hanabi: hanabiModule` vào bảng là hết đỏ.

VỀ TASK 6 — TEST BẤT BIẾN:
Hanabi KHÔNG có pha chờ nào (mỗi lượt đúng một người hành động), nên KHÔNG cần phép quét chống treo ván kiểu skull/coup. Dùng khuôn `backend/test/coganh.batBien.test.ts`: 300 ván gieo hạt cố định, 7 bất biến. Bất biến quan trọng nhất là số 3 (`ghiChu.length === tay.length` ở MỌI thời điểm) và số 6 (người tới lượt luôn còn hành động).

Ở Bước 3 của Task 6 có đợt FUZZ TẠM 3000 ván. Chạy xong PHẢI XOÁ FILE `backend/test/_fuzz.tmp.test.ts`, không commit nó.

RÀNG BUỘC TUYỆT ĐỐI:
- Chỉ sửa `backend/src/platform/types.ts` (thêm ĐÚNG một giá trị vào union) và `backend/src/platform/registry.ts` (thêm ĐÚNG hai dòng).
- KHÔNG sửa `engine.ts`, `rules.ts`, `types.ts` của hanabi đã xong. Nếu thấy phải sửa, DỪNG và báo.
- KHÔNG sửa gì trong `frontend/` ở phiên này.
- KHÔNG sửa file của 5 game cũ.
- Chỉ `module.ts` được gọi `Math.random()`.
- KHÔNG thêm thư viện npm. Comment bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: `cd backend; npm test` — ghi số test xanh.

KHI XONG, BÁO CÁO:
- Số test xanh trước và sau.
- Kết quả `cd backend; npx tsc --noEmit`.
- DÁN NGUYÊN hàm `viewFor` của bạn ra đây — tôi cần tự mắt kiểm chiều giấu bài.
- Dán output đợt fuzz 3000 ván, VÀ chạy `git status` xác nhận `_fuzz.tmp.test.ts` đã xoá.
- Xác nhận 5 game cũ vẫn chạy: mở một ván cho mỗi game.
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 30 — Pháo Hoa: giao diện + đăng ký frontend

```
Bạn đang làm trong dự án nền tảng game bàn cờ online (React 19 + Vite + TailwindCSS 3 frontend, Node + TypeScript backend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: backend Pháo Hoa đã xong và đã đăng ký. Giờ làm màn hình để chơi thật. Sau phiên này game CHƠI ĐƯỢC.

NHIỆM VỤ: thực hiện **Task 7 và Task 8** trong `docs/superpowers/plans/2026-08-09-game-hanabi.md`.

CÁCH LÀM:
1. Đọc "Global Constraints", "Task 7", "Task 8" trong plan.
2. Mở `frontend/src/games/coganh/CoGanhView.tsx` đọc trước để thấy phong cách và cách nhận props.
3. Làm Task 7 xong hẳn (kể cả commit) rồi mới sang Task 8.
4. Task 7 có TDD (hai hàm thuần); Task 8 không test được nên phải chơi thử.
5. Plan đã viết sẵn TOÀN BỘ code — dùng đúng code đó, đừng đổi class Tailwind, đừng đổi tên biến.

PHIÊN NÀY LÀ TẦNG DUY NHẤT KHÔNG CÓ TEST TỰ ĐỘNG NÀO CHE — frontend chạy `environment: 'node'` nên không render được component. Luật đã đúng và đã test vét kỹ ở phiên 27–29; nguy hiểm ở đây là thứ chỉ nhìn mới thấy.

BỐN ĐIỂM DỄ SAI:

1. **Thêm `'hanabi'` vào union `GameId` ở `frontend/src/types/game.ts` sẽ làm tsc ĐỎ ở BA chỗ cùng lúc**: `GamePicker.tsx`, `registry.tsx`, `tourRegistry.ts`. ĐÓ LÀ LƯỚI AN TOÀN CỦA PHIÊN 26 HOẠT ĐỘNG ĐÚNG. Sửa cả ba là hết đỏ. Đừng nới lỏng kiểu để cho hết đỏ.

2. **`tourRegistry.ts` ở phiên này để `hanabi: null`** kèm comment "TẠM — Task 9 thay bằng hanabiTour". Đừng import kịch bản tour, nó chưa tồn tại.

3. **`BANG_GAME` trong `GamePicker.tsx` có trường `emoji`** mà `GameModule` bên backend KHÔNG có. Rất dễ quên vì bốn trường kia copy thẳng từ module. Dùng `emoji: '🎆'`.

4. **Ranh giới "nhớ hộ" vs "suy luận hộ"** — hàm `docGhiChu` ĐƯỢC PHÉP suy ra "loại trừ hết 4 màu thì là màu còn lại" (cùng một thông tin, chỉ gọn hơn). NHƯNG TUYỆT ĐỐI KHÔNG được đối chiếu với dây pháo hoa hay bãi thải để kết luận "lá này đánh được". Phần đối chiếu với tình hình trên bàn CHÍNH LÀ GAME — làm hộ là hỏng game. Xem spec §2.4.

BƯỚC 3 CỦA TASK 8 LÀ BẮT BUỘC: chạy `cd backend; npm run dev` và `cd frontend; npm run dev`, mở trình duyệt, VÀO SẢNH VÀ NHÌN THẤY THẺ "🎆 Pháo Hoa", bấm chọn được, bắt đầu ván được. Đây chính là bước đã trượt ở game thứ 5. Không thấy thẻ thì DỪNG và sửa, đừng đi tiếp.

RÀNG BUỘC TUYỆT ĐỐI:
- KHÔNG sửa gì trong `backend/`. `cd backend; npm test` phải giữ nguyên con số.
- KHÔNG sửa `frontend/src/components/tour/`, `MiniGameScreen.tsx`, `App.tsx`, hay file của 5 game cũ.
- Với `types/game.ts`, `registry.tsx`, `tourRegistry.ts`, `GamePicker.tsx`: chỉ THÊM, không dọn dẹp, không refactor.
- KHÔNG thêm thư viện npm. Comment bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: `cd frontend; npx vitest run` và `cd backend; npm test` — ghi lại hai con số.

KHI XONG, BÁO CÁO:
- Hai con số test trước/sau (backend phải KHÔNG ĐỔI).
- Kết quả `cd frontend; npx tsc -b` và `npm run build`.
- Xác nhận đã tự mắt nhìn thấy thẻ "Pháo Hoa" ở sảnh và bắt đầu được một ván. Mô tả bạn thấy gì trên màn hình.
- `git diff --stat` để tôi xác nhận không sửa file ngoài danh sách.
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Phiên 31 — Pháo Hoa: hướng dẫn chơi + kiểm thử trình duyệt + chốt sổ

```
Bạn đang làm trong dự án nền tảng game bàn cờ online (React 19 + Vite + TailwindCSS 3 frontend) tại thư mục hiện tại. Hệ điều hành Windows.

BỐI CẢNH: Pháo Hoa đã chơi được. Đây là phiên cuối — viết kịch bản hướng dẫn tương tác, kiểm thử bằng Playwright, rồi chốt sổ.

NHIỆM VỤ: thực hiện **Task 9 và Task 10** trong `docs/superpowers/plans/2026-08-09-game-hanabi.md`.

CÁCH LÀM:
1. Đọc "Global Constraints", "Task 9", "Task 10" trong plan.
2. Đọc `frontend/src/games/coganh/tour.ts` để thấy khuôn mẫu kịch bản và kiểu `TourScript`.
3. Đọc §4.7 trong `docs/superpowers/specs/2026-08-09-game-hanabi-design.md`.
4. Làm ĐÚNG từng bước, commit sau mỗi task.

BỐN CHỖ DỄ SAI:

1. **Bước 1 của tour phải là bước GIỚI THIỆU**: không có `anchor`, không khoét lỗ sáng, thẻ canh giữa màn hình. Phải trả lời đủ 4 câu: mấy người (2–5) · dài bao lâu (~20 phút) · điều gì làm nên game (bạn thấy bài mọi người khác nhưng không thấy bài mình) · thắng bằng cách nào (cả bàn xếp đủ 5 dây từ 1 tới 5, tối đa 25 điểm).

2. **Mọi `anchor` phải lấy từ hằng `NEO`** nhập từ `./types`, KHÔNG BAO GIỜ gõ chuỗi trần. Đó là cách chống gõ sai bằng tầng biên dịch.

3. **Hàm dựng ván giả phải trả kiểu `HanabiViewState` THẬT, KHÔNG được ép kiểu** `as unknown as` hay khai `Record<string, unknown>`. Frontend không render test được, nên việc TypeScript kiểm tra từng object literal của ván giả là cơ chế an toàn DUY NHẤT của tính năng này. Đợt hướng dẫn chơi trước đã mất phần bảo vệ đó vì một phép ép kiểu và phải sửa lại sau review.

4. **CẠM BẪY `moPhongChon`**: nếu ván giả cần mô phỏng "đang chọn một lá" hay "đang rê một màu", giá trị đó phải là giá trị DỰ PHÒNG khi render, KHÔNG phải giá trị khởi tạo `useState`. Lý do: `TourModal` render `<View>` ở cùng vị trí và KHÔNG truyền `key`, nên React không remount component giữa các bước — giá trị khởi tạo `useState` chỉ chạy một lần ở bước đầu rồi đứng im. Đây đúng lỗi đã mắc ở Cờ Gánh. Nếu kịch bản không cần mô phỏng lựa chọn nào thì bỏ qua, nhưng phải CÓ Ý THỨC bỏ qua.

VỀ TASK 10 — KIỂM THỬ BẰNG PLAYWRIGHT:
Cài ở thư mục tạm, KHÔNG đụng `package.json` của dự án. Cạm bẫy số một: token reconnect nằm ở `localStorage` dưới một khoá `ctp_token`, nên MỖI NGƯỜI CHƠI PHẢI LÀ MỘT `BrowserContext` RIÊNG — hai tab cùng trình duyệt sẽ ghi đè token của nhau.

Ba mục quan trọng nhất trong 11 mục:
  1. Mở sảnh, thấy thẻ "🎆 Pháo Hoa", chọn được, bắt đầu được. (Mục đã trượt ở game thứ 5.)
  2. Bắt khung WebSocket thật: trong `game_state_update` gửi cho A, `players[A].tay` phải là `null`, `players[B].tay` phải có đủ mau/so, và KHÔNG có trường `bo`.
  3. Đọc toàn bộ `logs` sau một ván đầy đủ: mọi dòng chứa chữ "rút" phải khớp đúng mẫu `^.+ rút 1 lá mới\.$`.

Ở Bước 4, trong `docs/PROMPT-SESSION-SAU.md` phải GHI SỐ ĐO THẬT (backend / test / frontend / tour / tổng) và ĐỐI CHIẾU với ước lượng ~1870 dòng ở §8 của spec. Bài học về sai số ước lượng chỉ có giá trị nếu mỗi lần đều ghi lại — đừng bỏ qua phần đối chiếu.

RÀNG BUỘC TUYỆT ĐỐI:
- KHÔNG sửa gì trong `backend/src/`.
- KHÔNG sửa `frontend/src/components/tour/`, `MiniGameScreen.tsx`, hay file của 5 game cũ.
- KHÔNG sửa `HanabiView.tsx` trừ khi phải THÊM thuộc tính `data-tour` còn thiếu. Nếu phải đổi cấu trúc JSX mới gắn được điểm neo thì nghĩa là phiên 30 làm thiếu — DỪNG và báo cho tôi.
- Với `tourRegistry.ts`: chỉ đổi `hanabi: null` thành `hanabi: hanabiTour` và thêm 1 import.
- KHÔNG thêm thư viện npm vào dự án. Comment bằng TIẾNG VIỆT.

TRƯỚC KHI BẮT ĐẦU: `cd frontend; npx vitest run` và `cd backend; npm test` — ghi lại hai con số.

KHI XONG, BÁO CÁO:
- Hai con số test trước/sau.
- Kết quả `cd frontend; npx tsc -b` và `npm run build`.
- Xác nhận `TOUR_SCRIPTS` giờ có đủ 5 kịch bản: coup, skull, nothanks, coganh, hanabi (và `monopoly: null` cố ý).
- Đi qua ĐỦ 11 mục Playwright của Task 10, đánh dấu mục nào ĐẠT, mục nào HỎNG, mục nào chưa kiểm được. Với mục 2 và 3, dán bằng chứng thật (khung WebSocket, dòng log).
- Dán đoạn bạn vừa thêm vào `docs/PROGRESS.md` và `docs/PROMPT-SESSION-SAU.md` — tôi sẽ kiểm số đo có phải số thật không.
- Xác nhận 5 game cũ vẫn mở được ván.
- Bạn làm KHÁC plan ở đâu, vì sao. Chỗ nào plan sai/thiếu/mơ hồ.
```

---

## Khi Gemini làm sai — câu nói để kéo nó về

Dán nguyên câu, đừng giải thích dài:

| Triệu chứng | Câu nói |
|---|---|
| Nó tự "cải tiến" code khác plan | `Plan đã ghi sẵn code cụ thể cho bước này. Hãy hoàn tác thay đổi của bạn và dùng ĐÚNG code trong plan. Không cải tiến, không tối ưu, không đổi tên biến.` |
| Nó bỏ qua bước chạy-cho-đỏ | `Bạn đã bỏ bước chạy test cho nó ĐỎ trước khi viết code. Hãy quay lại: xoá phần cài đặt vừa viết, chạy test, dán kết quả ĐỎ ra cho tôi xem, rồi mới viết lại.` |
| Nó sửa file bị cấm | `Bạn vừa sửa file nằm trong danh sách cấm ở mục Global Constraints. Hãy chạy git checkout trên file đó để hoàn tác, rồi làm lại theo cách không đụng vào nó.` |
| Test cũ chuyển đỏ | `Số test xanh đã tụt so với mốc đầu phiên. Đừng làm gì thêm. Hãy tìm test nào đỏ, dán tên và thông báo lỗi ra, rồi sửa cho xanh trước khi tiếp tục.` |
| Nó báo xong mà chưa chạy verify | `Hãy chạy lại đầy đủ các lệnh trong mục "KHI XONG, BÁO CÁO" và dán nguyên kết quả ra. Tôi cần thấy output thật, không cần bạn tóm tắt.` |
| Nó sửa Board.tsx | `Board.tsx nằm trong danh sách cấm. Nếu bạn thấy mình PHẢI sửa nó thì nghĩa là bạn đã làm sai ở bước trước — hãy đọc lại Task 6 của plan platform-refactor, đặc biệt đoạn nói useSocket.ts phải giữ nguyên tên hàm xuất.` |
| **(Coup)** Nó sửa phép quét cho test xanh | `Phép quét chống treo ván là cổng chất lượng, không phải code để chiều test. Hãy git checkout backend/test/coup.deadlockSweep.test.ts để khôi phục nguyên bản, rồi sửa onPlayerLeave trong module.ts cho tới khi mọi ca xanh.` |
| **(Pháo Hoa)** Log nêu tên lá vừa rút | `Dòng log lúc rút bài đang nêu màu và số của lá. Nền tảng chỉ có MỘT mảng logs phát cho tất cả mọi người, không lọc theo người xem — nên bạn vừa lộ bài của chính người rút và phá sạch game. Sửa lại thành đúng chuỗi "{tên} rút 1 lá mới." rồi chạy lại hanabi.ketThuc.test.ts.` |
| **(Pháo Hoa)** `viewFor` giấu ngược chiều | `viewFor của Pháo Hoa chạy NGƯỢC với Skull và Đảo Chính: nó giấu bài của CHÍNH người xem và để lộ bài của mọi người khác. Dòng đúng là "tay: p.id === playerId ? null : p.tay". Sửa rồi chạy hanabi.viewFor.test.ts — file đó khẳng định cả hai chiều.` |
| **(Pháo Hoa)** Nó thêm hành động "bỏ lượt" | `Hanabi không có hành động bỏ lượt. Spec §1.5b chứng minh người tới lượt LUÔN có ít nhất một hành động hợp lệ ở mọi mức xu, nên nó không cần thiết — và thêm vào là mở đường cho cả bàn bỏ lượt vô hạn. Hãy gỡ bỏ.` |
| **(Pháo Hoa)** Nó nới lỏng kiểu cho hết đỏ | `Việc tsc đỏ ở GamePicker/registry/tourRegistry sau khi bạn thêm 'hanabi' vào union là LƯỚI AN TOÀN HOẠT ĐỘNG ĐÚNG, không phải lỗi. Đừng thêm Partial<> hay đổi về Record<string, ...>. Hãy khai đủ khoá hanabi ở cả ba bảng.` |
| **(Pháo Hoa)** Máy suy luận hộ "lá này đánh được" | `docGhiChu chỉ được gộp thứ ĐÃ ĐƯỢC NÓI RA (loại trừ đủ 4 màu thì suy ra màu còn lại). Đối chiếu với dây pháo hoa hay bãi thải để kết luận lá nào an toàn là làm hộ người chơi đúng cái phần tạo nên game. Xem spec §2.4 và gỡ phần đó.` |
| **(Coup)** Nó bỏ cờ `choMoCuaSoChan` vì tưởng thừa | `Cờ choMoCuaSoChan không thừa. Nó tồn tại để hàng đợi pendingLoss được giải quyết TRƯỚC khi mở cửa sổ chặn — nếu không, người thua thách sẽ chặn được bằng chính lá họ sắp phải lật. Hãy khôi phục nó và chạy lại test "CA KINH ĐIỂN".` |
| **(Coup)** `viewFor` lộ bài | `Test chống rò rỉ đang đỏ nghĩa là người chơi mở DevTools là thấy hết bài đối thủ — game mất sạch ý nghĩa. Đừng làm gì khác cho tới khi nó xanh. Kiểm đủ 4 nguồn: deck, lá úp người khác, exchangeDraw, và lá mới rút sau khi thắng thách.` |
| **(Tour)** Nó bỏ `#tour-san-khau` trong querySelector | `Bạn đã viết querySelector trần trụi. Khi tour mở giữa ván thật, trên màn có HAI bản cùng component game, và câu lệnh đó sẽ bắt nhầm phần tử của ván THẬT nằm dưới lớp phủ. Hãy đổi lại thành querySelector('#tour-san-khau [data-tour="..."]') đúng như plan.` |
| **(Tour)** Nó đổi cấu trúc JSX để gắn điểm neo | `Plan ghi rõ chỉ được THÊM thuộc tính data-tour vào thẻ JSX có sẵn. Bạn vừa đổi cấu trúc. Hãy git checkout file đó rồi làm lại: nếu thật sự không gắn được mà không đổi cấu trúc, dừng lại và báo cho tôi chứ đừng tự quyết.` |
| **(Tour)** Ván giả lộ bài đối thủ | `Ván giả phải giấu bài đúng như viewFor bên server: lá của người khác để role null (Coup) hoặc hand/stack rỗng (Skull). Bạn đang để lộ vai thật, tức là dạy sai — người học sẽ tưởng trong game thật họ nhìn được bài đối thủ.` |
| **(Tour)** Nó cài thêm thư viện tour | `Plan cấm thêm thư viện npm, kể cả intro.js, shepherd.js, driver.js. Hãy gỡ nó khỏi package.json, hoàn tác package-lock, và dùng đúng code trong plan.` |
| **(Cờ Gánh)** Nó thêm phần xét vây cho nhóm quân của chính người vừa đi | `Vây CHỈ xét nhóm của đối phương, và đó là chủ ý chứ không phải thiếu sót. Nhờ nó mà khi tới lượt ai thì mọi nhóm quân của người đó chắc chắn còn đường thở, tức là bí nước không thể xảy ra. Bạn vừa phá vỡ tính chất đó và tạo ra luật tự sát không có trong cờ dân gian. Hãy hoàn tác và chạy lại coganh.batBien.test.ts.` |
| **(Cờ Gánh)** Nó cho gánh chạy dây chuyền | `Gánh KHÔNG dây chuyền. Quân vừa đổi màu không gánh tiếp quân khác — phải tính đồng thời từ một ảnh chụp bàn, không lặp cho tới khi ổn định. Test "KHÔNG dây chuyền" đang đỏ vì lý do đó.` |
| **(Cờ Gánh)** Nó đổi `error: ''` thành câu lỗi tiếng Việt cho "nhất quán" | `Hai guard đó cố ý trả chuỗi rỗng — đó là cơ chế từ chối im lặng của index.ts. Cả hai ca đều do độ trễ mạng (bấm hai lần, hoặc bấm đúng lúc đồng hồ vừa hết), không phải người chơi làm sai. Bắn toast đỏ vào mặt họ là oan. Hãy trả lại error rỗng.` |
| **(Cờ Gánh)** `viewFor` vẫn gửi `lichSuThe` | `lichSuThe phình tới ~200 mục, khoảng 6 KB gửi lại sau MỖI nước đi — đúng loại lỗi payload mà dự án đã tốn cả một đợt tối ưu để sửa. Client không cần nó. Hãy loại bỏ bằng phép destructure như trong plan.` |
| **(Cờ Gánh)** Nó sửa test bất biến cho xanh | `coganh.batBien.test.ts là cổng chất lượng, nó thay thế cho phép quét chống treo ván của Skull và Coup. Hãy git checkout file đó. Nếu bất biến "người tới lượt luôn có nước đi" đỏ thì lỗi nằm ở thứ tự bước 2-3 trong apDungNuoc, không nằm ở test.` |
| **(Cờ Gánh)** `moPhongChon` dùng làm giá trị khởi tạo `useState` | `TourModal render component game ở cùng vị trí trong cây React qua mọi bước và không có key, nên React giữ nguyên instance — useState(x) chỉ đọc x ở lần mount đầu tiên. Viết kiểu này thì bước 2 của hướng dẫn ra bàn cờ trống trơn, và lỗi ẩn hiện thất thường nên rất khó lần. Hãy đổi thành giá trị dự phòng: chonTay ?? s.moPhongChon ?? null.` |
| **(Cờ Gánh)** Nó tự tính nước đi hợp lệ ở frontend | `Danh sách nước đi do SERVER tính và gửi trong goiY. Bạn vừa tạo ra bản luật thứ hai ở frontend, đúng thứ thiết kế này cố tránh — hai bản sẽ lệch nhau vào đúng lúc không ai để ý. Hãy xoá phần đó và chỉ đọc s.goiY.` |
