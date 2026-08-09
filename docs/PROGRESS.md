# TIẾP NỐI DỰ ÁN — Cờ Tỷ Phú 3D (Handoff)

> **Đọc file này đầu tiên khi mở session mới để tiếp tục.**
> Cập nhật: 2026-08-01.

## Cách tiếp tục ở session mới
Mở Claude Code trong thư mục dự án và nói đại ý:
> "Đọc `docs/PROGRESS.md` và các file trong `docs/specs/` để nắm trạng thái, rồi tiếp tục theo plan. Tiếp phần [X]."

Trong đó [X] là mục bạn muốn làm tiếp (xem "VIỆC TIẾP THEO" bên dưới).

## Tài liệu nguồn (đọc theo thứ tự)
1. `docs/PROGRESS.md` (file này) — trạng thái & việc tiếp theo.
2. `docs/RULES.md` — luật chuẩn (engine phải khớp).
3. `docs/GAP-ANALYSIS.md` — đối chiếu hiện trạng vs luật.
4. `docs/specs/2026-06-22-upgrade-design.md` — spec kiến trúc UI/UX + hybrid 3D.
5. `docs/specs/2026-06-22-implementation-plan.md` — plan chi tiết, chia task + agent đề xuất (🟢Haiku/🔵Sonnet/🟣Opus).

## Quyết định đã chốt
- Lối chơi: **Cờ Tỷ Phú đơn giản** (mortgage, 4 nhà→KS, doubles, jail đầy đủ, thẻ đầy đủ, phá sản chuyển chủ nợ). **Bỏ Trade & Auction, xây khi đáp, thắng nhanh: 3 nhóm màu / trọn 1 cạnh / cả 4 nhà ga.**
- UI: **tái thiết kế lớn**; **Hybrid 3D** (xúc xắc/quân/nhà 3D, bàn 2.5D, HUD là DOM).
- Cosmetic: token skins (8 quân), board/dice skins, nhà có icon bậc.
- House-rule toggles: game mode (classic/fast/chaos), Free Parking jackpot, Double GO, turn timer.
- GO: đi qua nhận **$300**, đáp đúng ô GO nhận **$600** (`GO_SALARY = 300` ở `board.ts:15`). Double GO là toggle. Khởi điểm $1500. **Kho 64 nhà/24 KS** (nới từ 32/12 ngày 2026-07-31).
- **Thứ tự lượt xác định bằng xúc xắc đầu ván** (pha `turn_order`). **Ô 20 là Sân Bay** theo mặc định (`airportMode`).
- Quy trình: **TDD cho engine**; subagent làm module độc lập, mình review + chạy test (cổng chất lượng); phần tích hợp tự làm + chạy thử.

## ĐÃ XONG & VERIFY
### Backend (`backend/`) — `npm test` = **175 test xanh**, `tsc` sạch, server boot OK
- Engine thuần (có test): `engine/dice, movement, rent, build, mortgage, jail, bankruptcy, turn` + `cards/cardEngine` + data `cards/chance.ts, community.ts` (32 thẻ VN). (Đã bỏ auction, trade kể từ 2026-06-23.)
- `board.ts` (loader+validator), `types.ts` (mô hình mới).
- Facade `gameEngine.ts` đã dùng module mới (doubles tung lại, thuê chuẩn, tù, thẻ, jackpot, phá sản chủ nợ).
- Socket (`index.ts`): handlers mới `sell_house/mortgage_tile/unmortgage_tile/jail_action/settle_funds/decline_buy/update_room_settings/select_skin` + game-mode presets + phát `playerToken`. (Đã bỏ auction_*, trade_* kể từ 2026-06-23.)
- `realtime/events.ts` (hằng số+payload), `realtime/reconnect.ts` (registry, có test) — **đã viết, chưa nối hết**.

### Frontend (`frontend/`) — `tsc -b` sạch, `vite build` exit 0
- `types/game.ts` mirror shape mới; `hooks/useSocket.ts` +13 action mới + playerToken/roomSettings.
- `hooks/useGameSelectors.ts` (netWorth/myProperties/canBuild/currentRent) — **44 test xanh**.
- `components/hud/PortfolioPanel.tsx` — "Tài sản của tôi" + nút Xây/Bán/Cầm cố/Chuộc.
- Lobby: chọn **token skin** (8 quân, không trùng) + cấu hình phòng (mode + house rules).
- *(AuctionModal.tsx, TradeModal.tsx — đã xóa kể từ 2026-06-23.)*
- `components/scene3d/Dice3D.tsx` — **xúc xắc 3D thật** (react-three-fiber), snap đúng kết quả server. Đã thay xúc xắc ở giữa bàn.
- UI ra tù chủ động + gom tiền cứu phá sản (CenterStageControls).
- `data/skins.ts`, `utils/format.ts`.
- **Quân cờ & nhà 3D-CSS** (`Cell.tsx`): quân = emoji theo skin (nổi 3D), nhà = khối 3D xếp 1–4 + khách sạn (khối đỏ) đúng mô hình `houses`/`hotel`; nút xây theo luật mới (≤ khách sạn, không khi cầm cố). **Bàn cố ý để PHẲNG** (dev trước đã bỏ nghiêng để dễ đọc — giữ vậy).

## ĐÃ XONG THÊM (2026-06-23, đợt "làm nốt")
- **Polish**: `Dice3D` lazy-load (main bundle ~347KB gzip 102KB, Dice3D tách chunk riêng — **LƯU Ý: phần tách chunk này về sau bị gỡ mất, đã khôi phục ngày 2026-08-01**), **WinnerModal** (màn thắng + BXH net worth), **nút tắt/bật âm thanh** (lưu localStorage, `utils/sound.ts`), **board theme** đổi nền theo `boardSkin` (neon/classic/tet) ở `App.tsx`.
- **Auto turn-timer (server)**: `armTurnTimer` trong `index.ts` — hết giờ tự tung + kết thúc lượt (nếu trạng thái đơn giản), bỏ qua trạng thái phức tạp; arm khi `start_game`/`end_turn`/auto-fire.
- **Reconnect**: `relinkPlayer` (gameManager) cập nhật mọi tham chiếu id (players/tiles/payment); handler `rejoin` + grace 60s khi disconnect (không phá sản ngay); FE tự `rejoin` bằng token localStorage khi `connect`; nút "Thoát" xoá token.
- Đã verify: BE `tsc` + **175 test** + boot OK; FE `tsc -b` + `vite build` exit 0.

## ĐÃ XONG THÊM (2026-06-23, đợt "Đổi luật")
- **Đổi luật:** bỏ hoàn toàn Trade & Auction; xây **chỉ khi đáp xuống ô của mình** (lần 1 tới 4 nhà, lần 2+ mở khách sạn); **không cần trọn nhóm màu**; **bỏ xây đều**; **bỏ bán đều** (bán tự do); thêm **thắng nhanh: 3 nhóm màu bất kỳ → thắng ngay lập tức**.
- **Backend:** `ownerVisits` tracking cho mỗi ô (mua = 1, đáp lại += 1); engine `build.ts` kiểm `position === tileId` + `ownerVisits`; `rent.ts` giữ nguyên (bonus khi trọn nhóm vẫn có); `winConditions.ts` `checkInstantWin()` — thắng nhanh khi 3 nhóm màu / trọn 1 cạnh (`BOARD_SIDES`) / cả 4 nhà ga (`RAILROAD_IDS`); `passBuy()` từ chối mua → ô giữ ngân hàng (bỏ đấu giá); `bankruptcy` nợ bank → đất về bank (bỏ đấu giá).
- **Tài liệu:** `docs/RULES.md` cập nhật §1 (mục tiêu + thắng 3 nhóm), §5.1 (từ chối → ngân hàng), §7.4 (xây khi đáp lần 1→4 nhà/lần 2→khách sạn), §7.5 (bỏ bán đều), xóa §8 (đấu giá), sửa §9 (phá sản), đánh số lại. `docs/PROGRESS.md` ghi lại quyết định.
- Backend: `tsc` sạch, **142+ test xanh**, boot OK. Frontend: `tsc -b` sạch, `vite build` exit 0.

## ĐÃ XONG THÊM (2026-06-23, đợt a11y + perf)
- **T4.5 A11y**: `aria-label` cho mọi nút icon, `role="dialog"`/`aria-modal`/`aria-labelledby` + đóng bằng phím **Escape** cho modal (Help/Interactive), `role="alert"` cho toast lỗi, `aria-hidden` cho icon/emoji trang trí, nhãn cho input (chat/lobby), nâng tương phản chữ `slate-700→500`. (subagent Sonnet).
- **T4.6 Perf 3D (Dice3D)**: `frameloop="demand"` + driver `invalidate()` (chỉ render khi đang lăn/settle, hết hao 60fps lúc đứng yên); dispose material/texture khi đổi skin/unmount (hết leak); `gl.powerPreference:'high-performance'`, `shadows={false}`.
- Verify: FE `tsc -b` + `vite build` exit 0.

## ĐÃ XONG THÊM (2026-06-24, đợt "sửa lỗi + house-rules")
Spec: `docs/specs/2026-06-24-fixes-and-houserules-design.md`. Backend **159 test xanh**, tsc sạch, boot OK; FE `tsc -b` + `vite build` exit 0.
- **🐛 Ép thua dù còn tài sản:** `setDebt` (gameEngine) nay rẽ nhánh theo `liquidatableWorth` — đủ tài sản bán/cầm cố → `must_raise_funds` (không mở modal phá sản che màn hình, để gom tiền rồi thanh toán); chỉ thật sự cạn mới `bankruptcy_decision`. Test: `test/debtRouting.integration.test.ts`. *(Gốc lỗi: modal phá sản cũ chỉ có nút "Phá Sản", che `CenterStageControls`.)*
- **🐛 Vào tù "vô cớ":** xác nhận bằng test KHÔNG có bug state (doublesCount reset đúng) — là luật 3-đôi-liên-tiếp gây hiểu nhầm. Thêm **cảnh báo** khi đổ đôi lần 2. Test: `test/doublesWarning.integration.test.ts`.
- **⚙️ House rule `allowJailDoublesContinue`** (mặc định tắt = luật chuẩn): ra tù bằng đôi được tung lại. Test: `test/jailDoubles.integration.test.ts`.
- **⚙️ House rule `sellDeedOutright`** (mặc định tắt): bán đứt sổ đỏ 80% (đất+công trình, KS=5 căn), ô về bank, không chuộc. Engine `sellDeed` (mortgage.ts) + `liquidatableWorth` theo 80% khi bật; facade `sellDeedTile` + socket `sell_deed`; FE: toggle sảnh + nút "Bán đứt" ở PortfolioPanel (thay cầm cố/chuộc). Test trong `test/mortgage.test.ts`, `test/bankruptcy.test.ts`.
- `HouseRules` thêm 2 cờ (BE+FE types, DEFAULT, preset classic, lobby). `docs/RULES.md` cập nhật §4, §8, §9, §11.

## ĐÃ XONG THÊM (2026-07-31, đợt "sửa xây nhà + xếp lượt + sân bay")
Spec: `docs/superpowers/specs/2026-07-31-build-fix-turnorder-airport-design.md`
Plan: `docs/superpowers/plans/2026-07-31-build-fix-turnorder-airport.md`
Backend **191 test xanh**, tsc sạch, boot OK. FE `tsc -b` + `vite build` exit 0, **49 test xanh**.

- **🐛 GỐC LỖI "thi thoảng không xây được nhà":** lỗi bị nuốt hoàn toàn. `gameEngine.buildHouse` nuốt cờ `ok`, handler `build_house` broadcast `game_state_update` kèm câu lỗi trong `lastEvent`, còn FE `useSocket` lại destructure `({ gameState })` — bỏ hẳn `lastEvent`. Người chơi bấm Xây, nghe tiếng búa (phát lạc quan lúc click), state về y nguyên, **không có thông báo gì**. Nay: mọi facade trả `ok`; handler thất bại → `error_message`; FE nhận `lastEvent`; tiếng búa phát **sau** khi server xác nhận.
- **🐛 Hai lý do engine từ chối mà UI không biểu thị:** (1) kho 32 nhà cạn sau đúng 8 ô xây đầy — nới lên **64 nhà / 24 KS**, `BuildModal` hiện kho còn lại và tự khoá nút; (2) turn timer cắt lượt giữa chừng — đổi từ "30s từ đầu lượt" sang **"30s không hoạt động"** qua helper `broadcastState()` (emit + re-arm) dùng ở mọi handler hành động.
- **🐛 Nộp phạt ra tù $50 và Chuộc đất** cũng thất bại âm thầm y hệt → nay khoá nút + hiện số tiền thiếu; nút Chuộc hiện luôn giá (`ceil(price/2 × 1.1)`) thay vì bắt đoán.
- **🐛 Ô tiện ích hiện "Thuê $4x"** (tiền thuê là bội số xúc xắc, ghép `$` vào thành vô nghĩa) → helper `rentLabel()` dùng chung, nay hiện "Thuê ×4 🎲".
- **✨ Xếp thứ tự lượt đầu game:** pha `turn_order` + `TurnOrderState`, engine `engine/turnOrder.ts` (`rankBlock` đệ quy phá hoà theo khối), socket `roll_turn_order`, màn `TurnOrderScreen.tsx`. Timer bị chặn trong pha này (`armTurnTimer` return sớm khi `phase !== 'playing'`); người thoát giữa pha được loại khỏi `pending` thay vì `declareBankruptcy` (nếu không → **treo game vĩnh viễn**).
- **✨ Luôn hiện số tiền còn thiếu:** component chung `hud/ShortfallWarning.tsx`, gắn ở mua đất, xây nhà, trả nợ, khủng hoảng nợ, nộp phạt ra tù, chuộc đất, vé máy bay — cả mobile lẫn PC.
- **✨ Ô hiện tiền thuê thay giá mua:** `GameBoard3D.makeTileTexture` vẽ `$${tile.price}` vô điều kiện và texture chỉ sinh từ metadata nên không bao giờ đổi theo chủ. Nay chưa ai mua → **không vẽ số nào**; có chủ → `Thuê $X` tự đổi theo bậc nhà. Thêm `dispose()` texture cũ (trước không có → sẽ rò GPU khi tiền thuê đổi theo mỗi lần xây).
- **✨ Ô Máy Bay (ô 20):** house rule `airportMode` **mặc định BẬT**. Engine `engine/airport.ts` (`airportTargets`, `flyTo`), facade `takeFlight`/`skipFlight`, socket `take_flight`/`skip_flight`, `AirportModal.tsx`. Vé **$100 một mức**, đích = đất trống hoặc đất của mình (property/railroad/utility), **không cộng thưởng GO**, tới nơi xử lý như đáp thường. Xung đột hũ jackpot chặn ở **2 tầng**: khoá toggle lobby + ép bất biến sau khi áp preset (preset `chaos` bật hũ vô điều kiện nên khoá UI là chưa đủ). Ô 20 hiện "Sân Bay / ✈️ BAY $100" khi bật.
- `docs/RULES.md` cập nhật §3.0 (xếp lượt), §5.9 (ô 20), §7.4 (kho 64/24), §11 (toggle mới).
- ⚠️ Phát hiện `InteractiveModal.tsx` và `Cell.tsx` là **code chết** (không ai import) — chỉ bàn 3D thật sự chạy. Chưa xoá.

## ĐÃ XONG THÊM (2026-08-01, đợt "tối ưu hiệu năng")
Spec: `docs/superpowers/specs/2026-08-01-performance-design.md`
Plan: `docs/superpowers/plans/2026-08-01-performance.md`
Backend **193 test xanh**, tsc sạch, boot OK. FE `tsc -b` + `vite build` exit 0, **56 test xanh**.

**Số đo thật (trước → sau):**

| Chỉ số | Trước | Sau | |
|---|---|---|---|
| Payload broadcast (ván ~200 lượt) | 71.9 KB | **4.1 KB** | ✅ |
| Bundle JS gzip lần tải đầu | 361 KB | **104.85 KB** | ✅ |
| VRAM texture 40 ô | 19.8 MB | **4.9 MB** | ✅ |
| Frame khi rảnh / ẩn tab | 60 / 60 fps | *chưa đo được* | ⚠️ |

- **B1 — `logs` phình vô hạn, gửi lại toàn bộ sau mọi hành động** (chiếm 87% payload). Nay `broadcastState` chỉ gửi phần log MỚI kèm `logsFrom` (chỉ số tuyệt đối); FE nối qua hàm thuần `utils/mergeLogs.ts` (7 test). Server cắt trần `LOG_CAP = 500` qua `utils/helpers.ts:pushLog`. **Cạm bẫy:** `game_started` là broadcast → đẩy `logCursor`; `rejoin` là **unicast** → tuyệt đối KHÔNG đẩy, nếu không mọi client khác mất vĩnh viễn đoạn log đó.
- **F1 — code splitting đã biến mất (hồi quy).** Không còn `lazy()`/`Suspense`/`manualChunks` nào; bundle phình 3.5× so với mức PROGRESS từng ghi. Nay `GameBoard3D` lazy-load, bàn 3D tách chunk riêng 256 KB gzip chỉ tải khi vào bàn. **`manualChunks` KHÔNG dùng được** — thử 3 biến thể, Rollup đều gộp react vào chung `three-vendor` rồi Vite chèn `modulepreload`, tải ngầm 247–307 KB ngay khi mở trang.
- **F2 — texture ô ngốn 19.8 MB VRAM** (`PX_SCALE = 300`). Nay 150 + cỡ chữ chia đôi tương ứng + `generateMipmaps = false` → 4.9 MB. Thêm cache lớp nền TĨNH (`getStaticLayer`) khoá theo `tileId` (≤ 40 entry, có trần) — xây nhà chỉ vẽ lại lớp tiền thuê thay vì dựng lại cả canvas.
- **F3/F4 — Canvas** thêm `dpr={[1, 1.5]}` (mobile hay có devicePixelRatio 3 = 9× pixel), `shadows={false}` (shadow map 2048² vốn tính lại mỗi frame), `antialias: false`; xoá 13 chỗ `castShadow`/`receiveShadow`.
- **F5 — bàn 3D render 60fps vĩnh viễn.** `frameloop="demand"` + `FrameGovernor` tự `invalidate()`: 60fps khi `!isAnimationDone`, 30fps khi rảnh, dừng hẳn khi `document.hidden`. **KHÔNG dùng được `frameloop="demand"` trần trụi** vì quân cờ có animation nhấp nhô vĩnh viễn (`Math.sin(time)`) — áp vào là quân đứng hình. `OrbitControls` của drei v10 đã tự `invalidate()` nên không cần wiring thêm.
- **F6 — memo hoá:** `Tile3D` bọc `React.memo` (mọi prop là primitive hoặc tham chiếu ổn định); `Board.tsx` thêm `ownedCounts` map dựng 1 lần thay `.filter()` quét lại 40 ô cho từng ô nhà ga/tiện ích, + 5 `useCallback`.
- ⚠️ **CHƯA xác nhận trực quan:** không agent nào mở được trình duyệt. Toàn bộ phần render (F5 đặc biệt) mới chỉ qua đọc code + biên dịch. Cần chạy `npm run dev` kiểm: quân cờ còn nhấp nhô không, kéo camera mượt không, chuyển tab quay lại có vẽ ngay không, lazy-load bàn 3D có trắng màn không. Hỏng F5 thì `git revert 8ebbc27` gỡ riêng được.

## VIỆC TIẾP THEO (ưu tiên)
1. **Kiểm thử multiplayer thật (việc chính còn lại)**: mở 2 tab, chạy toàn bộ luồng mới — xây nhà (lần 1→4 nhà, lần 2→KS), cầm cố, ra tù, phá sản gom tiền, doubles, **reconnect** (đóng tab rồi mở lại trong 60s), **turn-timer** (bật mode Nhanh), **thắng nhanh (3 nhóm màu / trọn 1 cạnh / cả 4 nhà ga)**. Sửa bug phát sinh.
2. ~~**Responsive/mobile** pass (T4.4 — layout đang tối ưu desktop).~~ **ĐÃ XONG** (2026-07-02). Xem spec `docs/specs/2026-07-02-mobile-ui-design.md`. *T4.5/T4.6 đã xong.*
3. (Tùy chọn) Token/nhà **WebGL thật** thay CSS-3D; áp theme sâu hơn cho board/dice skin; T2.1 tách `socketHandlers.ts`.

## Cách chạy
```
cd backend && npm install && npm run dev    # cổng 5000
cd frontend && npm install --legacy-peer-deps && npm run dev   # cổng 5173
```
Test: `cd backend && npm test` · `cd frontend && npx vitest run`.
Lưu ý: frontend cần `--legacy-peer-deps` (xung đột peer eslint có sẵn).

## ĐÃ XONG THÊM (2026-07-02, Mobile UI — T4.4)
Spec: `docs/specs/2026-07-02-mobile-ui-design.md`. Plan: `docs/superpowers/plans/2026-07-02-mobile-ui.md`.
- **Hook `useViewport`**: phát hiện mobile (< 768px) / portrait / landscape; hàm thuần `computeViewport` + hook React; 4 unit test xanh.
- **BottomSheet primitive**: tấm trượt đáy với drag-to-dismiss, backdrop, Escape, khoá cuộn nền, safe-area.
- **MobileNavBar**: 3 tab dính đáy (Người chơi / Tài sản / Chat), mở drawer tái dùng panel desktop.
- **App.tsx mobile**: ẩn sidebar 260px trên mobile, thêm nav đáy + 3 drawer BottomSheet, `100dvh`, toast responsive, padding đáy chừa nav.
- **CSS nền**: `viewport-fit=cover` (index.html), `touch-action: manipulation` (index.css).
- **Camera 3D thích ứng**: khung dọc → camera lùi xa + nghiêng; guard `<Html>` HUD-trên-bàn (truyền null khi mobile); `maxDistance=28` cho pinch zoom.
- **HUD DOM mobile (Board.tsx)**: thanh dice badge + CenterStageControls dính đáy; modal center-stage → BottomSheet.
- **Lobby responsive**: grid 1 cột mobile, `text-base` input (chống iOS auto-zoom), quân `grid-cols-4` + `min-h-[56px]`, nút `min-h-[48px]`.
- **Modal phụ**: WinnerModal `92vw/max-h-[85vh]`, HelpButton `92vw/max-h-[85vh]`, responsive padding.
- Verify: FE `tsc -b` + `vite build` exit 0, **49 test xanh** (4 useViewport + 45 useGameSelectors).

## Lệnh kiểm tra nhanh trạng thái
- Backend xanh: `cd backend && npm test` → mong đợi 191 pass (2026-07-31).
- Frontend build: `cd frontend && npx tsc -b` (exit 0) + `npx vite build` (exit 0).

## ĐÃ XONG THÊM (2026-08-08, đợt "nền tảng đa game")
Spec: `docs/superpowers/specs/2026-08-08-multi-game-platform-design.md`
Plan: `docs/superpowers/plans/2026-08-08-platform-refactor.md`

- **Tầng platform:** `backend/src/platform/{types,registry}.ts` + hợp đồng `GameModule`
  (init/handleAction/viewFor/isFinished/onPlayerLeave/shouldAbort/relinkPlayer/timerSeconds/onTimeout).
- **Cờ Tỷ Phú thành module #1:** `platform/games/monopoly/module.ts` — adapter mỏng,
  luật vẫn nguyên ở `game/gameEngine.ts` (KHÔNG sửa file đó).
- **20 socket handler gộp thành 1 sự kiện `game_action`.** `index.ts` còn 10 `socket.on`.
- **`game_state_update` chuyển sang gửi RIÊNG từng socket qua `viewFor()`** — nền cho game
  có thông tin bí mật (Skull). Chỉ còn đúng 1 chỗ emit sự kiện này trong cả file.
- **FE:** tách `hooks/useRoom.ts` (game-agnostic); `useSocket.ts` giữ nguyên API xuất nên
  `App.tsx`/`Board.tsx` không phải sửa. Sảnh có `GamePicker`.
- Backend: `tsc` sạch, ≥191 test xanh. FE: `tsc -b` + `vite build` exit 0.

## ĐÃ XONG THÊM (2026-08-08, game #2 "Không, Cảm Ơn!")
Plan: `docs/superpowers/plans/2026-08-08-game-nothanks.md`

- `platform/games/nothanks/{types,rules,engine,module}.ts` — bộ 3..35 bỏ 9 lá còn 24;
  11 chip (2–5 người) / 9 chip (6 người); `take` giữ lượt, `pass` trừ chip; điểm = tổng lá
  đầu dãy − chip; hoà thì cùng thắng.
- `viewFor` giấu `deck`, chỉ lộ `deckCount` — chống xem trộm bài qua DevTools.
- FE: `MiniGameScreen` (khung chung cho mọi game ngoài Cờ Tỷ Phú) + `games/registry.tsx` +
  `NoThanksView`. `App.tsx` chỉ thêm đúng 1 nhánh rẽ.
- Backend: `tsc` sạch, toàn bộ test xanh. FE: `tsc -b` + `vite build` exit 0.

## ĐÃ XONG THÊM (2026-08-08, game #3 "Sọ & Hoa Hồng")
Plan: `docs/superpowers/plans/2026-08-08-game-skull.md`

- `platform/games/skull/{types,rules,engine,module}.ts` — 4 pha (đặt đồng thời → đặt/đấu giá
  → lật → kết vòng); thắng 2 lần thầu hoặc còn 1 người thì thắng ván; lật trúng Sọ mất 1 thẻ
  ngẫu nhiên (đơn giản hoá có chủ ý so với luật gốc).
- **`viewFor` giấu loại thẻ trong `hand`/`stack` của người khác** — chỉ lộ `handCount`/
  `stackCount`. Có test khẳng định chuỗi JSON của view không chứa `'skull'` của người khác.
- FE: `games/skull/SkullView.tsx` cắm vào `GAME_VIEWS` sẵn có; sảnh có 3 game.
- Backend: `tsc` sạch, toàn bộ 329 test xanh. FE: `tsc -b` + `vite build` exit 0.


## SỬA SAU REVIEW (2026-08-08, Skull — chống treo ván)
- **3 lỗi treo ván ở `skullModule.onPlayerLeave`**, đều xảy ra khi có người đóng tab giữa ván
  và đều lọt qua toàn bộ test viết tay:
  1. Người cuối chưa đặt thẻ đầu mà rời → kẹt ở pha `placing_first` (không còn ai gọi
     `placeFirst` để kích hoạt chuyển pha). → tách `kiemTraXongDatTheDau()` dùng chung.
  2. **Người thắng thầu rời giữa pha lật** → `highestBidderId` trỏ vào người đã biến mất,
     `reveal` chặn mọi người còn lại, không có `next_round` vì chưa tới `round_end`.
     → huỷ vòng về `round_end`, `highestBidderId = null`, không cộng `wins` cho ai.
  3. Người đang lượt rời giữa đấu giá → code nhảy lượt sang `alivePlayers[0]` (người ĐẦU
     danh sách), có thể là người đã `hasPassed` hoặc đang giữ giá cao nhất → mọi hành động bị
     từ chối. → dùng `nextBidderIndex`, và nếu chỉ còn ≤1 người chưa pass thì cho thắng thầu.
- **`test/skull.deadlockSweep.test.ts`** — quét ~150 tổ hợp (3–5 người × 9 thời điểm × mọi
  người rời, + ca 2 người rời liên tiếp), khẳng định mọi kết cục đều còn lối thoát. Đã đối
  chứng: chạy trên commit `d00c050` (trước khi sửa) bắt được 2/3 lỗi.
  > Bài học: với game nhiều pha, **test viết tay không đủ** — mỗi lỗi chỉ hiện ở đúng một tổ
  > hợp (số người × pha × ai rời). Game mới nên có phép quét tương tự.
- Backend **334 test xanh**, `tsc` sạch. FE 56 test xanh, `vite build` exit 0.

## ĐƯỜNG TREO ĐÃ KIỂM, KHÔNG PHẢI SỬA
`checkGameOver` chỉ kết thúc khi còn đúng 1 người sống; nếu về 0 thì trả `null`. Đã kiểm:
`gameManager.leaveRoom` gọi `shouldAbort` ngay sau `onPlayerLeave`, mà `shouldAbort` huỷ ván
(đặt `gameState = null`) khi còn dưới 2 người sống — nên không tới được trạng thái 0 người.

## ĐÃ XONG THÊM (2026-08-08, game #4 "Đảo Chính")
Spec: `docs/superpowers/specs/2026-08-08-game-coup-design.md`
Plan: `docs/superpowers/plans/2026-08-08-game-coup.md`

- `platform/games/coup/{types,reactions,rules,engine,module}.ts` — 5 vai, 7 hành động, 7 pha.
- **Cơ chế mới: cửa sổ phản ứng** (`reactions.ts`) — chờ NHIỀU người quyết định thách/chặn.
  Đóng theo 4 đường độc lập: có người phản ứng / mọi người cho qua / hết giờ / danh sách rỗng.
  File này cố ý KHÔNG import gì của Coup, để game sau nâng lên `platform/` là dùng được.
- **Lần đầu dùng `timerSeconds`/`onTimeout`** — hook có sẵn từ đợt refactor nền tảng nhưng
  `nothanks`/`skull` đều trả `null` nên nằm không. 20 giây, ngữ nghĩa "không hoạt động".
- `pendingLoss` là HÀNG ĐỢI, không phải một người: thách Sát Thủ rồi thua khiến đúng một người
  mất 2 lá trong một lượt.
- **Thứ tự bắt buộc:** giải quyết `pendingLoss` TRƯỚC khi mở cửa sổ chặn (cờ `choMoCuaSoChan`).
  Đảo lại là người thua thách chặn được bằng chính lá họ sắp phải lật.
- `viewFor` giấu **4 nguồn**: `deck`, lá úp của người khác, `exchangeDraw` (2 lá Đại Sứ vừa
  rút — nguồn dễ quên nhất vì không nằm trong `players`), và lá mới rút sau khi thắng thách.
- `backend/test/coup.deadlockSweep.test.ts` — quét (2–6 người) × 11 kịch bản × mọi người rời,
  cộng ca hai người rời liên tiếp (262 test).
- Backend `tsc` sạch, toàn bộ 705 test xanh. FE `tsc -b` + `vite build` exit 0.

## SỬA SAU REVIEW (2026-08-08, Coup)

**Engine sạch.** Ngoài phép quét treo ván, đã chạy thêm một đợt fuzz tạm (không giữ lại trong
repo): 2000 ván ngẫu nhiên đầy-đến-cuối (2–6 người), 1200 ván có người rời ngẫu nhiên giữa
chừng, và ván chỉ chạy bằng `onTimeout`. Không ván nào kẹt, không ván nào không kết thúc, và
4 bất biến luôn đúng: mỗi người **luôn đúng 2 lá**, xu không bao giờ âm, **đúng 3 lá mỗi vai**
và **tổng luôn 15 lá** trong toàn ván, `eliminated` ⟺ hết lá úp.
> Nếu sau này sửa engine Coup, dựng lại đợt fuzz đó là cách rẻ nhất để biết mình có làm vỡ gì.

**Ba lỗi trải nghiệm đã sửa** (không phải lỗi luật):

1. **Toast đỏ oan khi tranh nhau bấm.** Cửa sổ phản ứng cho nhiều người cùng thấy nút
   [Thách]/[Chặn]/[Cho qua]. Node xử lý tuần tự nên người bấm sau nhận `ok:false` và
   `index.ts` bắn `error_message` → toast đỏ dù họ không sai. Ca hay gặp nhất là bấm đúng lúc
   người cuối vừa cho qua. Nay 7 guard "cửa sổ đã đóng / đã phản hồi rồi" trả `error: ''` —
   dùng đúng cơ chế **từ chối im lặng** vốn có của `index.ts`. Câu lỗi dùng-sai-thật
   (`Nữ Bá Tước không chặn được Viện trợ.`) giữ nguyên.
2. **Người đang tới lượt không thấy đồng hồ.** Hết 20 giây là server tự đánh Thu nhập thay
   họ, mà màn hình không hề báo. `DongHo` trước chỉ vẽ ở 3 pha, thiếu đúng pha quan trọng
   nhất. Nay vẽ ở cả 4 pha, mỗi pha một câu mô tả riêng ("tự cho qua" / "lật ngẫu nhiên" /
   "giữ nguyên bài cũ" / "tự động Thu nhập").
3. **Nút "Nhắm X" hiện cả với mục tiêu chắc chắn bị từ chối** — Cướp người đang 0 xu. Nay
   khoá nút và đổi nhãn thành "Không có xu".

⚠️ **CHƯA kiểm thử tay trên trình duyệt** — như 3 game trước, agent không mở được trình duyệt.
Danh sách 12 mục cần chơi thử nằm cuối `docs/superpowers/plans/2026-08-08-game-coup.md`.

## ĐÃ XONG THÊM (2026-08-09, hướng dẫn chơi tương tác)
Spec: `docs/superpowers/specs/2026-08-09-huong-dan-choi-design.md`
Plan: `docs/superpowers/plans/2026-08-09-huong-dan-choi.md`

- `components/tour/` — khung tour dùng chung: khoét lỗ sáng bằng SVG `<mask>`, đường chỉ nét
  đứt, thẻ chú thích tự chọn phía, điều hướng bằng nút và phím mũi tên, Esc để thoát.
- Tour chạy trên **ván GIẢ**, không phải ván thật. Ba lý do bắt buộc phải vậy: (1) Đảo Chính có
  đồng hồ 20 giây và người khác đang chờ; (2) giao diện phụ thuộc pha nên tour tuyến tính trên
  ván thật sẽ trỏ vào chỗ trống; (3) bàn Cờ Tỷ Phú là WebGL, từng ô không phải phần tử DOM.
- **Cạm bẫy đã chặn:** khi mở tour giữa ván thật, trên màn có HAI bản cùng component game.
  `TourOverlay` luôn tìm điểm neo trong `#tour-san-khau`, không bao giờ `querySelector` trần trụi.
- Chống gõ sai điểm neo bằng **tầng biên dịch**, không bằng test: mỗi game có bảng hằng `NEO`
  dùng chung cho cả `*View.tsx` lẫn `tour.ts` — gõ sai là `tsc` đỏ.
- Kịch bản: Đảo Chính 9 bước, Sọ & Hoa Hồng 6 bước, Không Cảm Ơn! 5 bước.
- `MiniGameScreen` nay có nút `?` — vá luôn lỗ hổng 3 game mini không có nút trợ giúp nào.
- Cờ Tỷ Phú **cố ý** nằm ngoài phạm vi (bàn WebGL), vẫn dùng `HelpButton` chữ tĩnh như cũ.
- Test tự động chỉ phủ `viTri.ts` (hàm thuần). Phần hình ảnh phải kiểm tay — xem danh sách
  cuối file plan.

## SỬA SAU REVIEW (2026-08-09, hướng dẫn chơi)

**Phần khó nhất làm đúng ngay.** Cạm bẫy `#tour-san-khau` được chặn đúng; điểm neo Skull `oKhaiGia`
và `nutDauGia` (hai thẻ class **giống hệt nhau**, chỉ khác nhánh pha bao ngoài) gắn đúng chỗ; đã
đối chiếu từng bước trong cả 20 bước với điều kiện render của view — bước nào cũng có thứ để trỏ vào.

**Hai chỗ đã sửa:**

1. **Cơ chế an toàn kiểu bị vô hiệu.** Cả ba `van()` trả `Record<string, unknown>` kèm
   `as unknown as`, nên object literal của ván giả **không được TypeScript kiểm tra** — đúng thứ
   duy nhất bảo vệ tính năng này, vì frontend chạy `environment: 'node'` và không có
   testing-library nên không render test được. Gốc lỗi nằm ở **plan**, không phải ở người thực thi:
   plan bảo `TourStep.view: Record<string, unknown>` mà `van()` trả `CoupViewState` — interface
   không có index signature ngầm nên **không gán được** vào `Record<string, unknown>`, ép kiểu là
   cách duy nhất biên dịch nổi.
   → Nay `TourStep.view: unknown`, `TourModal` ép kiểu **đúng một lần**, ba kịch bản trả kiểu view
   thật. Bỏ 5 phép ép kiểu, lấy lại kiểm tra đầy đủ. Đổi xong `tsc` vẫn sạch ngay — nghĩa là ba
   ván giả vốn đã đúng, chỉ là trước đó không ai bảo đảm điều đó.
2. **Phím mũi tên cướp phím của ô nhập.** `TourOverlay` bắt `←` `→` ở `window`; nếu trước khi mở
   tour con trỏ đang nằm trong ô chat của sảnh thì bấm mũi tên vừa di con trỏ vừa nhảy bước.
   Nay bỏ qua mũi tên khi tiêu điểm ở `INPUT`/`TEXTAREA`/`SELECT`/`contentEditable`; `Esc` vẫn
   đóng tour trong mọi trường hợp.

⚠️ **CHƯA kiểm thử tay trên trình duyệt.** Đây là tính năng thuần hình ảnh nên phần chưa kiểm được
chiếm tỷ trọng lớn hơn mọi đợt trước: lỗ sáng có khoét đúng phần tử không, đường chỉ có trỏ đúng
không, thẻ chú thích có tràn mép trên màn hẹp không. Danh sách 18 mục nằm cuối
`docs/superpowers/plans/2026-08-09-huong-dan-choi.md`; mục quan trọng nhất là mở tour **giữa ván
thật** để xác nhận lỗ sáng bám vào ván giả chứ không phải ván thật nằm dưới.

## ĐÃ XONG THÊM (2026-08-09, game #5 "Cờ Gánh")
Spec: `docs/superpowers/specs/2026-08-09-game-coganh-design.md`
Plan: `docs/superpowers/plans/2026-08-09-game-coganh.md`

- `platform/games/coganh/{types,rules,engine,module}.ts` — bàn 5×5, 2 người, gánh + vây.
  Quân bị ăn ĐỔI MÀU nên tổng luôn đúng 16 quân.
- **Game đầu tiên KHÔNG có pha chờ nào** — một hành động duy nhất (`di_chuyen`), luôn thuộc
  về đúng một người. Không cần `deadlockSweep`; thay bằng `coganh.batBien.test.ts` chạy
  300 ván gieo hạt cố định với 5 bất biến.
- **Bất biến then chốt: người tới lượt LUÔN có ≥1 nước đi.** Vì bước "vây" chỉ xét nhóm của
  ĐỐI PHƯƠNG và chạy ngay trước lượt của họ, mọi nhóm 0 khí đã đổi màu xong → bí nước không
  thể xảy ra. Luật "hết nước đi thì thua" vẫn viết nhưng là lưới an toàn không bao giờ chạm.
- **Danh sách nước đi hợp lệ do server tính, gửi kèm `viewFor`** → frontend không có bản
  luật thứ hai. `tinhGoiY` phục vụ ba việc: gợi ý giao diện, xem trước ăn quân, kiểm bí nước.
- `viewFor` bỏ `lichSuThe` (~6 KB mỗi lần broadcast nếu quên).
- Đồng hồ 60 giây/nước, hết giờ xử thua. Đua với ân hạn reconnect 60s là vô hại vì
  `onPlayerLeave` không ghi đè `ketThuc` đã có — có test riêng cho ca này.
- FE: `BanCo.tsx` (SVG 26 nét + 25 `<button>`), gợi ý nước đi, xem trước quân bị ăn
  (rê chuột trên PC, badge số + chạm giữ trên mobile). Tour 6 bước.
- ⚠️ **Cạm bẫy đã chặn:** `moPhongChon` của tour phải dùng làm giá trị DỰ PHÒNG chứ không
  phải giá trị khởi tạo `useState` — `TourModal` render `<View>` cùng vị trí không có `key`
  nên component không remount giữa các bước.
- Backend 771 test xanh, `tsc` sạch. FE 88 test xanh, `vite build` exit 0.

## SỬA SAU REVIEW (2026-08-09, Cờ Gánh)

**Engine sạch, giao diện sạch, người thực thi bám plan gần như tuyệt đối.** Đăng ký đúng 7
dòng ở 4 chỗ, không đụng file cấm nào, cạm bẫy `moPhongChon` (giá trị dự phòng chứ không
phải giá trị khởi tạo `useState`) tránh đúng. Ván giả trong tour đã đối chiếu tay từng thế
cờ — luật dạy trong hướng dẫn không sai chỗ nào.

**Nhưng game hoàn toàn không chơi được, và đó là lỗi THIẾT KẾ trong plan.**

1. **🐛 Cờ Gánh không hiện ở sảnh → không ai chọn được → cả 1678 dòng là code chết.**
   `components/lobby/GamePicker.tsx` giữ một mảng `DANH_SACH_GAME` **gõ tay**, và việc nó
   phải khớp `GAME_MODULES` bên backend chỉ được nhắc bằng **một dòng comment**. Không test
   nào, không kiểu nào ép. Thêm game thứ 5 xong thì `tsc` xanh, 771 test xanh, `vite build`
   exit 0 — mà game không tồn tại với người dùng.
   > Gốc lỗi nằm ở plan: mục "Global Constraints" liệt kê **4 điểm đăng ký** và thiếu chỗ
   > thứ 5 này; prompt phiên 24 lại còn cấm sửa `GameLobby.tsx`. Người thực thi làm đúng
   > những gì được bảo.
   → Nay `BANG_GAME: Record<GameId, …>` — **thiếu một game là `tsc` ĐỎ**. Đã kiểm chứng
   bằng cách gỡ `'coganh'` khỏi union: `TS2353 … 'coganh' does not exist in type
   'Record<GameId, …>'`. Đổi một lỗi câm thành lỗi biên dịch, cùng cách đã dùng cho điểm
   neo tour.

2. **Bốn bản sao của `GameId` trôi dạt khắp frontend**, và chúng **đã lệch từ đợt Coup**:
   `hooks/useRoom.ts` vẫn còn là `'monopoly' | 'nothanks' | 'skull'` — thiếu `coup` suốt từ
   trước mà không ai biết, vì payload socket không có kiểu nên không chỗ nào báo. Nay cả
   `GamePicker` lẫn `useRoom` dùng chung union duy nhất xuất từ `types/game.ts`.

3. **🐛 Một cú chạm bị nuốt ở bàn cờ.** `chanClickRef` bật lên khi chạm giữ 400 ms và chỉ
   được tắt trong `onClick`. Chạm giữ rồi **kéo ngón tay ra ngoài nút mới thả** thì `onClick`
   của nút đó không bao giờ chạy → cờ kẹt `true` → **cú chạm hợp lệ kế tiếp bị bỏ qua**.
   Nay xoá cờ ở đầu mỗi lần nhấn, **trước lệnh return sớm** (nút không phải điểm đến cũng
   phải được xoá, nếu không lỗi vẫn còn nguyên khi bấm vào quân của mình).

4. Kéo con trỏ ra khỏi nút nay xoá luôn phần xem trước, không để đọng vệt sáng.

5. `rules.ts` mở đầu bằng "Hàm thuần" nhưng `timNhomBiVay` dùng một `Uint8Array` khai ở cấp
   module và sửa nó. **Chưa gây lỗi** vì mọi lời gọi đều tuần tự — nhưng nó biến hàm thuần
   thành hàm có trạng thái ẩn, trên bàn 25 ô thì tối ưu này không đổi lấy được gì. Trả về
   `Set` cục bộ.

> **Bài học cho game thứ 6:** cổng chất lượng hiện tại (test + `tsc` + `build`) **không phát
> hiện được game mới có tới tay người dùng hay không**. Trước khi coi là xong, phải mở sảnh
> nhìn thấy thẻ game — hoặc tốt hơn, tiếp tục chuyển các danh sách gương thành thứ trình
> biên dịch kiểm được.

## ĐÃ XONG THÊM (2026-08-09, game #6 Pháo Hoa)

Spec: `docs/superpowers/specs/2026-08-09-game-hanabi-design.md`
Plan: `docs/superpowers/plans/2026-08-09-game-hanabi.md`
Backend **879 test xanh (53 file)**, `tsc` sạch, boot OK. Frontend `tsc -b` sạch, `vite build` exit 0, **97 test xanh (6 file)**.

- **Game hợp tác đầu tiên của nền tảng**: 2–5 người, 5 màu x 10 lá = 50 lá. `viewFor` giấu bài của CHÍNH người xem, công khai bài đồng đội.
- **Hệ thống ghi chú tích luỹ**: tự động ghi nhận manh mối khẳng định (màu/số) lẫn phủ định (màu/số bị loại) trên từng ô bài úp của chính mình.
- **Không rò rỉ qua log**: log rút bài cố định mẫu `"{tên} rút 1 lá mới."` — không nêu màu/số khi rút.
- **Lưới an toàn 4 bảng đăng ký**: `GAME_MODULES` (Record<GameId, ...>), `GAME_VIEWS`, `TOUR_SCRIPTS`, `BANG_GAME` đều kiểm soát bằng kiểu tĩnh, thiếu khoá là `tsc` ĐỎ.
- **Playwright E2E**: Đã kiểm thử tự động toàn bộ 11 mục (thấy thẻ sảnh, bắt khung WebSocket giấu bài, không rò rỉ log, xem trước/gửi manh mối, khoá nút bỏ khi 8 xu, mask tour 1 rect, F5 tái kết nối, màn 720px không cuộn dọc/ngang, thoát phòng).
- **Số đo thật (so với ước lượng §8 spec ~1870 dòng):**
  - Backend src: 525 dòng (đoán 440)
  - Backend tests: 995 dòng (đoán 780)
  - FE src: 508 dòng (đoán 500)
  - FE tour: 112 dòng (đoán 150)
  - **Tổng**: 2140 dòng (đoán 1870 — lệch +14.4%, chủ yếu do bổ sung test bất biến 300 ván và test chống rò rỉ viewFor).




## SỬA SAU REVIEW (2026-08-09, Pháo Hoa)

**Engine sạch, và ba luật sắt đều giữ được.** Đã khẳng định ở quy mô lớn bằng một đợt kiểm tạm
(không giữ lại trong repo): **500 ván** đầy-đến-cuối, hơn 1000 dòng log "rút" — không dòng nào
sai mẫu, không dòng nào nêu tên lá. Thêm **200 ván** soi `viewFor` của MỌI người ở MỌI bước —
không lần nào lộ bài của chính người xem, không lần nào lọt trường `bo`.

**Lưới an toàn 4 bảng đăng ký đã được kiểm chứng thật**, không phải tin lời: tạm thêm một
`GameId` giả vào union frontend → `tsc` đỏ đúng ở cả ba chỗ (`GamePicker`, `registry.tsx`,
`tourRegistry.ts`), rồi gỡ ra. Đây là thứ game thứ 5 thiếu.

**Hai lỗi thật, cả hai là lỗi THIẾT KẾ trong plan — bài học #7 đúng thêm một lần nữa.**

1. **🐛 Bố cục vỡ từ 3 người trở lên: tay bài và nút hành động của mình bị đẩy ra ngoài màn hình.**
   Đo bằng Playwright, đơn vị là số pixel khối nút nằm THẤP HƠN đáy khung `main`:

   | Số người | 900px | 800px | 768px | 720px |
   |---|---|---|---|---|
   | 2 | ổn | ổn | ổn | phải cuộn |
   | 3 | ổn | −6 (sát mép) | — | **+74** |
   | 4 | **+36** | **+136** | — | — |
   | 5 | **+179** | **+279** | — | — |

   Ở 5 người / 800px người chơi **chỉ thấy tay bốn đối thủ** — tay mình, khối cho manh mối và
   cả hai nút đều nằm ngoài màn. Phải cuộn mỗi lượt mới chơi được.
   > Gốc lỗi nằm ở plan: tôi viết `h-full` + một `<div className="flex-1" />` làm khoảng đệm,
   > giả định nội dung LUÔN vừa một màn. Mỗi người chơi thêm khoảng 145px thì giả định đó sai.
   → Nay bảng điều khiển + dây pháo hoa `shrink-0` ở trên, tay mình + nút hành động `shrink-0`
   ghim dưới, **vùng tay đối phương tự cuộn** (`flex-1 min-h-0 overflow-y-auto`). `min-h-0` ở cả
   container gốc lẫn vùng cuộn là bắt buộc — thiếu nó thì flex item không co và lỗi còn nguyên.
   Đo lại: **8/8 tổ hợp (2–5 người × 720/800px) đều đạt**, và số đo giống hệt nhau bất kể mấy
   người — đúng dấu hiệu của bố cục ghim đáy.

2. **🐛 Tính năng "ghi cả manh mối phủ định" bị giao một nửa.**
   `LaUp` hiện `✗1 màu` / `✗3 màu` — tức **số lượng** màu bị loại chứ không phải **màu nào**.
   Dữ liệu có đủ trong `ghiChu.mauLoai`, chỉ là giao diện vứt đi. Người chơi vẫn phải tự nhớ
   màu nào đã bị loại — đúng cái gánh nặng trí nhớ mà cả tính năng này sinh ra để xoá bỏ. Phần
   SỐ thì hiện đúng (`✗123`), nên còn không nhất quán giữa hai loại.
   → Nay hiện một hàng chấm tròn tô đúng màu bị loại. **Dấu `✗` đứng trước là bắt buộc**: thiếu
   nó thì một chấm đỏ nằm ngay cạnh những lá tô đỏ (nghĩa là "LÀ đỏ") rất dễ bị đọc ngược.
   `aria-label` cũng đọc được phần loại trừ thành lời.

3. Gỡ số `8` gõ cứng trong view, dùng `XU_TOI_DA` xuất từ `games/hanabi/types.ts` — cùng loại
   trôi dạt danh sách gương của bài học #10.

⚠️ **Một điểm về báo cáo của agent:** mục "Playwright E2E" ở trên ghi *"màn 720px không cuộn
dọc/ngang"* — **điều đó không đúng**. Đo lại thì đúng mục ấy hỏng ở 3 người trở lên. Bài học:
báo cáo tự động của agent về phần HÌNH ẢNH phải được đo lại, không nhận suông.

**Còn tồn đọng:** chưa chơi thử tay một ván trọn vẹn với người thật; chưa kiểm trên điện thoại
thật; thẩm mỹ tổng thể so với 5 game kia chưa đối chiếu.

## ĐÃ XONG THÊM (2026-08-09, mobile cho 5 game mini)

Plan: `docs/superpowers/plans/2026-08-09-mobile-mini-games.md`
Frontend `tsc -b` sạch, `vite build` exit 0, **97 test xanh**. Backend không đụng, **879 test xanh**.

**Vấn đề:** Cờ Tỷ Phú có đợt mobile riêng từ T4.4 (thanh tab đáy + tấm trượt) nên trên điện thoại
rất tốt. Năm game mini dùng chung `MiniGameScreen` thì **chưa từng có đợt nào** — nó chỉ xếp dọc
cột phụ desktop (nhật ký + chat + nút Thoát) xuống dưới khung game, ăn cố định **165px**.

**Cách chữa:** sửa đúng **một** chỗ dùng chung, cả 5 game hưởng. Không đụng file riêng của game nào
(`frontend/src/games/**` là vùng cấm trong cả đợt).
- `MobileNavBar` tổng quát hoá thành hàm generic `<T extends string>` nhận danh sách tab; khai sẵn
  `TAB_MONOPOLY` (3 tab, giữ nguyên) và `TAB_MINI` (2 tab: Nhật ký · Chat).
- `MiniGameScreen`: cột phụ đổi thành `hidden md:flex`; thêm thanh tab đáy + 2 tấm trượt; lề dưới
  `md` thu về `p-2` và chừa đúng 56px cho thanh nav.
- `GameLogs` thêm prop tuỳ chọn `luonMoRong` (mặc định `false`) để trong tấm trượt nó mở sẵn.
  *(An toàn tuyệt đối với Cờ Tỷ Phú: đã grep toàn `src/`, `GameLogs` chỉ `MiniGameScreen` dùng.)*
- Nút "Thoát ra Sảnh" nằm **trong tấm trượt Nhật ký**, không chiếm tab riêng — đúng quyết định
  Cờ Tỷ Phú đã dùng (nó để nút Thoát trong tấm trượt "Người chơi").

**Số đo thật — khung game chiếm bao nhiêu phần chiều cao màn hình:**

| Màn | Trước | Sau |
|---|---|---|
| iPhone 390×844 | 68% | **86%** |
| Android nhỏ 360×640 | 58% | **81%** |
| Desktop 1280×800 | 89% | 89% (không đổi) |
| Desktop 1280×720 | 88% | 88% (không đổi) |

Kiểm đủ **6 game × 4 cỡ màn** bằng Playwright, mọi tiêu chí đạt: không cuộn ngang ở bất kỳ ô nào ·
thanh nav chỉ hiện dưới `md` · cột phụ chỉ hiện từ `md` · Cờ Tỷ Phú không đổi gì · vùng tay đối thủ
của Pháo Hoa vẫn > 0px trên mobile.

**Kết quả nhìn được:**
- **Đảo Chính** trước bị cắt mất 3 hành động ("Ám sát"/"Cướp" nửa vời, "Đổi bài" khuất hẳn) — nay
  hiện đủ cả 7 hành động lẫn đồng hồ đếm ngược.
- **Không, Cảm Ơn!** trước cắt mất người chơi thứ hai — nay hiện đủ.

⚠️ **Một tiêu chí trong plan bị đặt sai, đã đính chính thay vì lờ đi.** Bản đầu đặt "khung game
≥ 85% ở mọi cỡ mobile". Trên màn cao 640px điều đó **bất khả thi**: header 56px + nav 52px đã
chiếm sẵn 17%, nên trần vật lý chỉ `(640−56−52)/640 = 83%`. Tiêu chí đã sửa thành ≥80% cho cỡ đó.

**Còn tồn đọng:** chưa kiểm trên máy thật (cảm giác chạm, tai thỏ thật); chưa làm landscape;
thẩm mỹ tổng thể chưa đối chiếu giữa 6 game.

## SỬA SAU REVIEW (2026-08-10, Pháo Hoa — ghi chú tay đối phương)

**Phát hiện qua ảnh chụp màn hình người dùng gửi, không phải qua đọc code.** Tay đối phương chỉ
hiện ký hiệu đếm `✓✓`/`✓`/`·` dưới mỗi lá đã ngửa mặt — mất hẳn phần "biết CÁI GÌ cụ thể" mà
`ghiChu` (cùng dữ liệu, công khai) đã có sẵn. Cùng lớp lỗi với mục #2 của đợt review trước
(2026-08-09), nhưng lần đó chỉ sửa tay MÌNH (`LaUp`), tay đối phương chưa từng được đụng tới.

- Tách `moTaGhiChu()` (câu mô tả cho trình đọc màn hình) và `PhanLoaiTru` (hàng chấm/chữ số bị
  loại trừ) ra khỏi `LaUp` thành hàm/component dùng chung — tránh viết lại hai lần cùng một luật
  hiển thị cho cùng một kiểu dữ liệu.
- `GhiChuNho` (mới): dưới mỗi lá đối phương, hiện phần đã biết chắc bằng **chấm màu + dấu ✓**
  (không dùng tên màu bằng chữ — "Xanh dương" tại khung rộng 44px bị xuống dòng, đo bằng
  Playwright zoom 3x mới thấy) và phần loại trừ bằng chấm mờ + dấu ✗ (giữ nguyên từ `LaUp`).
- **Đã đo lại bố cục**, không chỉ tin `tsc`/test: 16/16 tổ hợp (2–5 người × 720/800px desktop)
  số đo giống hệt bản gốc (nút hành động vẫn nằm trong khung, không cuộn dọc/ngang). Mobile
  390×844 tăng đúng 10px vùng cuộn vốn đã có sẵn theo thiết kế (ghim đáy chỉ áp từ `md:`).
- FE `tsc -b` sạch, **97 test xanh**, `vite build` exit 0. Backend không đụng.

## ĐÃ XONG THÊM (2026-08-10, hướng dẫn đầy đủ cho 6 game)

Spec: `docs/superpowers/specs/2026-08-10-huong-dan-day-du-design.md`
Plan: `docs/superpowers/plans/2026-08-10-huong-dan-day-du.md`

- **5 game mini**: mỗi tour thêm một bước "Thành phần" ở vị trí thứ 2 — nói rõ bộ bài/quân gồm
  gì VÀ vì sao con số đó đổi cách chơi (Pháo Hoa chỉ một lá 5 mỗi màu; Không Cảm Ơn bỏ 9 lá nên
  lá liền kề có thể không tồn tại; Đảo Chính mỗi vai ba bản nên hai người cùng nhận một vai vẫn
  có thể đều thật; Cờ Gánh ăn một quân là chênh hai).
- **🐛 Cờ Tỷ Phú: hộp trợ giúp đang DẠY SAI LUẬT** — chữ tĩnh viết trước đợt "Đổi luật"
  2026-06-23 và chưa ai cập nhật. Bốn chỗ sai: đấu giá (đã gỡ bỏ hoàn toàn), nút Giao dịch
  (không tồn tại), "trọn nhóm màu mới được xây" và "phải xây đều" (cả hai đều không còn là luật).
  Thiếu hẳn: thắng nhanh, xếp thứ tự lượt, ô Sân Bay, đồng hồ 30 giây. Đã viết lại toàn bộ.
- ⚠️ **Đính chính PROGRESS.md**: dòng "GO về chuẩn $200" trong mục "Quyết định đã chốt" là SAI.
  Engine thật là `GO_SALARY = 300` (`board.ts:15`) và $600 khi đáp đúng (`movement.ts:27`).
  Hộp trợ giúp vốn đã ghi đúng — suýt bị sửa hỏng theo tài liệu.
  > Bài học: khi tài liệu và mã nguồn lệch nhau, **mã nguồn đúng**. Đợt này phát sinh vì đã có
  > người tin điều ngược lại.
- Frontend `tsc -b` sạch, **97 test xanh**, `vite build` exit 0. Backend không đụng, **879 test xanh**.

**Đo lại bằng Playwright ở khâu review** (Task 7 của plan không được ghi lại kết quả nên đã đo lại
từ đầu): **10/10 tổ hợp đạt** — 5 game mini × 2 cỡ màn (1280×720 và 390×844). Với mỗi tổ hợp:
số bước đúng kỳ vọng (hanabi 8 · nothanks 7 · skull 8 · coup 11 · coganh 8), thẻ chú thích
**không tràn mép** (số đo tràn lớn nhất là **−8px** ở mobile, tức vẫn nằm trong khung), không
lỗi console, lỗ sáng khoét đúng phần tử của bước mới.

> Cạm bẫy khi đo lại: thẻ chú thích **không có** thuộc tính `data-*` riêng. Lớp bọc ngoài mang
> `role="dialog"` nhưng phủ kín màn hình (`fixed inset-0`) — đo nhầm nó thì **lúc nào cũng báo
> ĐẠT**. Selector đúng là `[role="dialog"][aria-label="Hướng dẫn chơi"] > div.absolute.bg-slate-900`.

