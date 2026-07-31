# Spec — Tối ưu hiệu năng Frontend + Backend

> Ngày: 2026-08-01 · Trạng thái: đã đo, đã chốt hướng, chờ triển khai
> Nối tiếp: `docs/superpowers/specs/2026-07-31-build-fix-turnorder-airport-design.md`

## Nguyên tắc

Mọi hạng mục dưới đây đều xuất phát từ **số đo thật trên repo này**, không phải mẹo tối ưu chung chung. Mỗi task phải ghi lại số **trước → sau**; task nào không chứng minh được cải thiện thì hoàn tác.

---

## Hiện trạng đo được

### Backend

**B1 — `logs` phình vô hạn và bị gửi lại toàn bộ sau mọi hành động.**

`state.logs` không bao giờ bị cắt (38 chỗ `logs.push` trên toàn backend). Handler nào cũng broadcast **nguyên `gameState`** cho **mọi người trong phòng**.

| gameState sau ~200 lượt | Kích thước |
|---|---|
| Với 600 log | **71.9 KB** |
| Chỉ 50 log gần nhất | 9.6 KB |
| Log chiếm | **87%** |

Phòng 4 người → ~288 KB mỗi lần bấm nút, và **tăng tuyến tính theo độ dài ván**.

### Frontend

**F1 — Code splitting đã biến mất (hồi quy).**

`docs/PROGRESS.md` ghi *"main bundle ~347KB gzip 102KB, Dice3D tách chunk riêng"*. Thực tế:

```
dist/assets/index-*.js   1,322 kB  │ gzip: 361 kB   ← MỘT chunk duy nhất
```

Không còn `lazy()`, không `Suspense`, `vite.config.ts` không có `manualChunks`. **Gzip phình 3.5× so với mức từng ghi nhận.**

**F2 — Texture ô cờ ngốn ~19.8 MB VRAM.**

`PX_SCALE = 300` → ô thường (0.9×1.5 đơn vị) = 270×450 px × 4 byte = **486 KB/ô**; ô góc (1.5×1.5) = 450×450 px = **810 KB/ô**. Tổng 4 góc + 36 ô thường = **~19.8 MB**. Chỉ để vẽ tên ô và tiền thuê.

Tệ hơn: từ đợt 2026-07-31, `rentLabel` nằm trong dep của `useMemo` → **mỗi lần xây nhà là dựng lại + upload gần 500 KB** cho ô đó.

**F3 — Không giới hạn `dpr`.**

`<Canvas>` của `GameBoard3D` không đặt `dpr`. Trên điện thoại `devicePixelRatio` thường là 3 → render **9× số pixel** so với dpr 1.

**F4 — Shadow map 2048×2048 tính lại mỗi frame.**

`<Canvas shadows>` + `directionalLight castShadow` với `shadow-mapSize` 2048². `Dice3D` đã cố ý đặt `shadows={false}` ở đợt T4.6, nhưng bàn chính bị bỏ quên.

**F5 — Bàn 3D render 60fps vĩnh viễn.**

`Dice3D` có `frameloop="demand"`, `GameBoard3D` **không**. Nguyên nhân gốc: mỗi quân cờ có animation nhấp nhô/xoay **vĩnh viễn** khi đứng yên (`Math.sin(time)`), riêng cho từng skin trong 12 nhân vật.

> **Quyết định:** giữ animation (đây là tính năng vừa đầu tư ở commit `73786b2`), nhưng **hạ xuống 30fps khi rảnh**, tự lên 60fps khi có quân di chuyển / xúc xắc lăn / người dùng xoay camera. `frameloop="demand"` **không dùng được** ở đây — áp vào là quân cờ đứng hình.

**F6 — Không có memo hoá nào.**

`Board.tsx` và `App.tsx` có **0** `useMemo`/`useCallback`; `Tile3D` không bọc `React.memo`. Mỗi lần state đổi là toàn bộ 40 ô re-render và mọi callback đổi identity.

---

## Hướng xử lý

### B1 — Log gửi tăng dần

Server vẫn giữ đủ log (để người chơi cuộn lại), nhưng broadcast **chỉ gửi phần mới**:

```ts
// Kèm trong payload broadcast
logsFrom: number;      // chỉ số bắt đầu của phần log kèm theo
logs: string[];        // chỉ phần MỚI kể từ lần gửi trước
logsTotal: number;     // tổng số log server đang giữ (để FE phát hiện lệch)
```

FE nối vào mảng cục bộ. Nếu `logsFrom` > độ dài mảng FE đang có (lệch do rớt gói / reconnect) → FE yêu cầu gửi lại toàn bộ.

Kèm theo: server cắt `logs` ở **500 dòng** để chống rò bộ nhớ ở ván siêu dài (giữ 500 là quá đủ cho một ván, không ảnh hưởng trải nghiệm).

### F1 — Khôi phục code splitting

- `manualChunks` trong `vite.config.ts`: tách `three`, `@react-three/*` thành chunk `three-vendor`; `react`/`react-dom` thành `react-vendor`.
- `GameBoard3D` và `Dice3D` bọc `lazy()` + `Suspense` — màn lobby và màn xếp lượt **không cần** three.js, không lý do gì bắt tải trước.

### F2 — Giảm texture

- `PX_SCALE` 300 → **150**. VRAM ~19.8 MB → **~4.9 MB** (giảm 4×).
- Bổ sung `tex.generateMipmaps = false` cho rõ ràng (minFilter đang là `LinearFilter` nên vốn đã không sinh mipmap).
- **Tách texture tĩnh khỏi texture động:** phần nền + tên ô không đổi suốt ván; chỉ tiền thuê là đổi. Cache texture nền theo `tileId` và chỉ vẽ lại lớp tiền thuê — tránh dựng lại toàn bộ canvas mỗi lần xây nhà.

### F3 + F4 — Cấu hình Canvas

```tsx
<Canvas
  dpr={[1, 1.5]}          // trần 1.5 thay vì devicePixelRatio (mobile hay là 3)
  shadows={false}         // bỏ shadow pass; dùng bóng giả bằng mặt phẳng mờ nếu cần
  gl={{ antialias: false, powerPreference: 'high-performance' }}
  ...
```

`antialias: false` đi kèm `dpr` ≥ 1.5 gần như không thấy khác biệt nhưng bỏ hẳn một pass.

### F5 — Khung hình thích ứng

`frameloop="demand"` + một driver tự gọi `invalidate()`:

- **60fps** khi: có quân đang di chuyển, xúc xắc đang lăn, hoặc `OrbitControls` đang được kéo.
- **30fps** khi rảnh (vẫn đủ cho animation nhấp nhô).
- **Dừng hẳn** khi tab bị ẩn (`document.hidden`) — không lý do gì đốt pin khi người dùng chuyển tab.

### F6 — Memo hoá

- `Tile3D` bọc `React.memo`.
- `Board.tsx`: `useCallback` cho các hàm truyền xuống `GameBoard3D`; `useMemo` cho `getCurrentRent` và các map tra cứu.
- Thay các `.filter()` lặp trong `getCurrentRent` bằng **map đếm dựng 1 lần mỗi render** (hiện mỗi ô nhà ga/tiện ích đều quét lại toàn bộ 40 ô).

---

## Mục tiêu số đo

| Chỉ số | Trước | Mục tiêu |
|---|---|---|
| Payload broadcast (ván dài) | 71.9 KB | < 12 KB |
| Bundle gzip lần tải đầu | 361 KB | < 180 KB |
| VRAM texture ô | ~19.8 MB | < 6 MB |
| Frame khi bàn rảnh | 60fps | 30fps |
| Frame khi tab ẩn | 60fps | 0 |

## Ngoài phạm vi

- Không đổi luật chơi, không đổi hình dáng 12 nhân vật.
- Không thay quân/nhà CSS-3D bằng WebGL thật (việc riêng, đã ghi trong PROGRESS).
- Không đụng `Cell.tsx` / `InteractiveModal.tsx` — đã xác định là code chết.
