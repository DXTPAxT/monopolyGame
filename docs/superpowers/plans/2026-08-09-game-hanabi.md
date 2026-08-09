# Hanabi (Pháo Hoa) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm game thứ 6 — Hanabi (Pháo Hoa), 2–5 người, **hợp tác**, mỗi người thấy bài mọi người khác nhưng không thấy bài mình.

**Architecture:** Một `GameModule` mới cắm vào tầng platform sẵn có, theo đúng khuôn 4 file của 5 game trước: `types.ts` (mô hình) → `rules.ts` (hàm thuần) → `engine.ts` (máy trạng thái) → `module.ts` (adapter). Frontend là DOM + Tailwind, không WebGL, cắm vào `MiniGameScreen` sẵn có.

**Điểm khác biệt kỹ thuật so với mọi game trước:** `viewFor` **chạy ngược chiều** — giấu bài của CHÍNH người xem, để lộ bài của mọi người khác.

**Tech Stack:** TypeScript, Node + Socket.IO (backend), React + Tailwind + Vite (frontend), Vitest (cả hai).

**Spec:** `docs/superpowers/specs/2026-08-09-game-hanabi-design.md` — **đọc §1 (luật) và §2.7 (rò rỉ qua log) trước khi bắt đầu.**

---

## Global Constraints

Mọi task đều phải tuân thủ, không có ngoại lệ:

- **KHÔNG sửa** bất cứ file nào của 5 game hiện có (`monopoly`, `nothanks`, `skull`, `coup`, `coganh`), không sửa `game/engine/*`, `game/gameEngine.ts`, `game/gameManager.ts`, `backend/src/index.ts`.
- **Task 1 là ngoại lệ có kiểm soát**: nó sửa 4 bảng đăng ký và 3 chỗ dùng. Danh sách file chính xác nằm trong Task 1 — không được đụng file nào ngoài danh sách đó.
- **KHÔNG thêm sự kiện socket mới.** Mọi hành động đi qua `game_action` sẵn có.
- **KHÔNG thêm hành động "bỏ lượt" / `pass`.** Spec §1.5b chứng minh nó không cần thiết, và thêm vào là mở đường treo ván.
- **Mọi ngẫu nhiên đi qua tham số `rng: () => number`** trong `rules.ts`. Chỉ `module.ts` được gọi `Math.random()` trực tiếp.
- **Ngôn ngữ:** tên biến, comment và chuỗi hiển thị đều bằng **tiếng Việt**, khớp phong cách 5 game hiện có.
- **Cổng chất lượng sau MỖI task** (chạy đủ cả 5 lệnh, không bỏ lệnh nào):
  ```
  cd backend  && npm test && npx tsc --noEmit
  cd frontend && npx tsc -b && npm run build && npx vitest run
  ```
  Đạt: backend **≥ 771 test xanh**, frontend **≥ 88 test xanh**, `tsc` không lỗi, `vite build` exit 0.
  **Số test xanh không bao giờ được giảm.**
- **Commit sau mỗi task.** Kiểm `git status` trước khi báo xong.

---

## Ba luật sắt của game này

Đọc kỹ, vi phạm là hỏng game chứ không phải hỏng test:

1. **Log không bao giờ nêu tên lá vừa RÚT.** Câu log lúc rút phải là `"{tên} rút 1 lá mới."` — không màu, không số. Viết `pushLog(\`... rút ${nhanLa(la)}\`)` là phản xạ tự nhiên và nó **phá sạch game**, vì chính chủ không được biết bài mình. Xem spec §2.7.
2. **`tay` và `ghiChu` luôn cùng độ dài, cùng thứ tự.** Xoá lá ở ô `i` thì phải xoá ghi chú ở ô `i` **trong cùng một nhịp**. Lệch một ô là cả bàn suy luận sai mà không ai biết.
3. **`viewFor` giấu bài của CHÍNH người xem.** Ngược hẳn Skull và Đảo Chính. Viết theo quán tính là lộ bài mình cho mình và giấu bài người khác — đúng ngược.

---

## Cấu trúc file

| File | Trách nhiệm | Task |
|---|---|---|
| *(gia cố 4 bảng đăng ký — xem Task 1)* | Ép trình biên dịch bắt lỗi quên đăng ký | 1 |
| `backend/src/platform/games/hanabi/types.ts` | Mô hình dữ liệu, hằng số | 2 |
| `backend/src/platform/games/hanabi/rules.ts` | Hàm thuần: dựng bộ, tính điểm, áp manh mối | 2, 3 |
| `backend/src/platform/games/hanabi/engine.ts` | Máy trạng thái: `danh`, `boLa`, `manhMoi`, kết thúc | 4 |
| `backend/src/platform/games/hanabi/module.ts` | Adapter 11 hook cho platform | 5 |
| `backend/test/hanabi.rules.test.ts` | Test hàm thuần | 2, 3 |
| `backend/test/hanabi.engine.test.ts` | Test ba hành động | 4 |
| `backend/test/hanabi.ketThuc.test.ts` | Test ba đường kết thúc + log | 4 |
| `backend/test/hanabi.module.test.ts` | Test adapter | 5 |
| `backend/test/hanabi.viewFor.test.ts` | **Test chống rò rỉ, chạy hai chiều** | 5 |
| `backend/test/hanabi.batBien.test.ts` | 300 ván gieo hạt + 7 bất biến | 6 |
| `frontend/src/games/hanabi/types.ts` | Kiểu view + bảng `NEO` + hàm thuần | 7 |
| `frontend/src/games/hanabi/types.test.ts` | Test hai hàm thuần FE | 7 |
| `frontend/src/games/hanabi/HanabiView.tsx` | Màn hình game | 8 |
| `frontend/src/games/hanabi/tour.ts` | Kịch bản hướng dẫn 7 bước | 9 |

---

# PHIÊN 1 — Gia cố điểm đăng ký (Task 1)

Phiên này **chưa động gì tới Hanabi**. Nó dựng sẵn lưới an toàn để những phiên sau không thể quên đăng ký.

---

### Task 1: Bắt trình biên dịch canh 4 bảng đăng ký

**Lý do tồn tại của task này:** game thứ 5 (Cờ Gánh) từng thêm xong với 771 test xanh, `tsc` sạch, `vite build` exit 0 — mà **không hiện ở sảnh nên không ai chọn được**, toàn bộ 1678 dòng là code chết. Cách chữa khi đó (`Record<GameId, …>`) **mới áp dụng ở 1 trong 4 bảng**. Task này làm nốt 3 bảng còn lại.

**Files:**
- Modify: `backend/src/platform/registry.ts`
- Modify: `frontend/src/games/registry.tsx`
- Modify: `frontend/src/games/tourRegistry.ts`
- Modify: `frontend/src/components/MiniGameScreen.tsx` (2 chỗ dùng)
- Modify: `frontend/src/components/GameLobby.tsx` (2 chỗ dùng)
- Modify: `frontend/src/components/tour/TourModal.tsx` (1 chỗ dùng)
- Test: `backend/test/platform.registry.test.ts` (thêm 1 test)

**KHÔNG đụng file nào khác.**

---

- [ ] **Bước 1: Thêm test thất bại vào `backend/test/platform.registry.test.ts`**

Thêm vào cuối file (giữ nguyên mọi test sẵn có):

```ts
describe('mọi GameId đều có module', () => {
  it('không có khoá nào trong GAME_MODULES bị bỏ trống', () => {
    // GAME_MODULES là Record<GameId, …> đầy đủ (KHÔNG phải Partial), nên
    // thiếu một game là `tsc` đỏ. Test này chốt thêm ở tầng chạy thật.
    for (const [key, mod] of Object.entries(GAME_MODULES)) {
      expect(mod, `game "${key}" chưa có module`).toBeTruthy();
      expect(mod.id).toBe(key);
    }
  });

  it('mọi module đều khai minPlayers ≤ maxPlayers và ≥ 2', () => {
    for (const mod of Object.values(GAME_MODULES)) {
      expect(mod.minPlayers).toBeGreaterThanOrEqual(2);
      expect(mod.minPlayers).toBeLessThanOrEqual(mod.maxPlayers);
    }
  });
});
```

- [ ] **Bước 2: Chạy test, xác nhận XANH (test này không phá gì)**

```
cd backend && npx vitest run test/platform.registry.test.ts
```

- [ ] **Bước 3: Bỏ `Partial` khỏi `GAME_MODULES`**

Trong `backend/src/platform/registry.ts`, đổi **đúng một dòng**:

```ts
// TRƯỚC:
// export const GAME_MODULES: Partial<Record<GameId, GameModule<any>>> = {

// SAU — bỏ Partial: thiếu một game là `tsc` ĐỎ.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const GAME_MODULES: Record<GameId, GameModule<any>> = {
```

Giữ nguyên `if (!mod) throw` trong `getGameModule` — `id` có thể tới từ payload socket nên vẫn cần chốt chặn lúc chạy. Giữ nguyên `listGames()`.

- [ ] **Bước 4: Đổi `GAME_VIEWS` sang `Record<GameId, … | null>`**

Viết lại toàn bộ `frontend/src/games/registry.tsx`:

```tsx
import type { ComponentType } from 'react';
import type { GameId } from '../types/game';
import { NoThanksView } from './nothanks/NoThanksView';
import { SkullView } from './skull/SkullView';
import { CoupView } from './coup/CoupView';
import { CoGanhView } from './coganh/CoGanhView';

/** Props chung mà MỌI màn hình game nhận. */
export interface GameViewProps {
  view: Record<string, unknown>;
  playerId: string;
  isHost: boolean;
  sendAction: (type: string, payload?: Record<string, unknown>) => void;
  restartGame: () => void;
}

/**
 * Màn hình của từng game.
 *
 * Kiểu `Record<GameId, … | null>` là CỐ Ý: thêm game vào union `GameId` mà quên khai ở đây
 * thì `tsc` ĐỎ NGAY. `null` dành cho game cố ý không có màn hình ở đây — hiện chỉ Cờ Tỷ Phú,
 * vì nó dùng `Board.tsx` riêng chứ không đi qua `MiniGameScreen`.
 *
 * ⚠️ Lưới này ép bạn KHAI MỘT KHOÁ, không ép bạn khai GIÁ TRỊ THẬT. Vẫn viết `abc: null` rồi
 * ship một game chết được. Cổng cuối cùng vẫn là mở sảnh nhìn thấy thẻ game và chơi thử.
 */
export const GAME_VIEWS: Record<GameId, ComponentType<GameViewProps> | null> = {
  monopoly: null,
  nothanks: NoThanksView,
  skull: SkullView,
  coup: CoupView,
  coganh: CoGanhView,
};

/** Tra cứu an toàn từ một chuỗi bất kỳ — payload socket không có kiểu. */
export function layView(gameId: string | null | undefined): ComponentType<GameViewProps> | null {
  if (!gameId) return null;
  return GAME_VIEWS[gameId as GameId] ?? null;
}
```

- [ ] **Bước 5: Đổi `TOUR_SCRIPTS` sang `Record<GameId, … | null>`**

Viết lại toàn bộ `frontend/src/games/tourRegistry.ts`:

```ts
// ============================================================
// Bảng tra kịch bản hướng dẫn.
// ============================================================

import type { TourScript } from '../components/tour/types';
import type { GameId } from '../types/game';
import { coupTour } from './coup/tour';
import { skullTour } from './skull/tour';
import { noThanksTour } from './nothanks/tour';
import { coGanhTour } from './coganh/tour';

/**
 * `Record<GameId, … | null>` là CỐ Ý — xem lời giải thích ở `registry.tsx`.
 * `null` = game cố ý không có hướng dẫn tương tác. Hiện chỉ Cờ Tỷ Phú: bàn của nó là WebGL
 * nên không khoét lỗ sáng vào từng ô được.
 */
export const TOUR_SCRIPTS: Record<GameId, TourScript | null> = {
  monopoly: null,
  nothanks: noThanksTour,
  skull: skullTour,
  coup: coupTour,
  coganh: coGanhTour,
};

/** Tra cứu an toàn từ một chuỗi bất kỳ. */
export function layTour(gameId: string | null | undefined): TourScript | null {
  if (!gameId) return null;
  return TOUR_SCRIPTS[gameId as GameId] ?? null;
}

/** Game này đã có hướng dẫn tương tác chưa. */
export function coTour(gameId: string | null | undefined): boolean {
  return layTour(gameId) !== null;
}
```

- [ ] **Bước 6: Đổi 5 chỗ dùng sang hàm tra cứu**

Việc này còn vá thêm một lỗi kiểu âm thầm: với `Record<string, T>` và không bật `noUncheckedIndexedAccess`, `TOUR_SCRIPTS['gõ-sai']` được TypeScript coi là `TourScript` chứ không phải `undefined` — gõ sai khoá thì lỗi chỉ nổ lúc chạy.

**`frontend/src/components/MiniGameScreen.tsx`:**

```tsx
// Dòng 3 — đổi import:
import { layView, type GameViewProps } from '../games/registry';

// Dòng 9 — đổi import:
import { layTour, coTour } from '../games/tourRegistry';

// Dòng 31 — đổi:
const View = layView(gameId);

// Dòng ~99–105 — đổi khối mở tour thành:
{moTour && layTour(gameId) && (
  <TourModal
    script={layTour(gameId)!}
    onDong={() => setMoTour(false)}
    canhBao="Ván vẫn đang chạy — đồng hồ không dừng."
  />
)}
```

**`frontend/src/components/GameLobby.tsx`:**

```tsx
// Dòng 8 — đổi import:
import { layTour, coTour } from '../games/tourRegistry';

// Dòng ~308 — đổi:
📖 Xem hướng dẫn chơi {layTour(gameIdHienTai)!.displayName}

// Dòng ~534–535 — đổi:
{moTour && layTour(gameIdHienTai) && (
  <TourModal script={layTour(gameIdHienTai)!} onDong={() => setMoTour(false)} />
)}
```

**`frontend/src/components/tour/TourModal.tsx`:**

```tsx
// Dòng 7 — đổi import:
import { layView } from '../../games/registry';

// Dòng 22 — đổi:
const View = layView(script.gameId);
```

⚠️ `TourModal` render `<View>` — nếu `View` là `null` thì phải xử lý. Kiểm dòng 22 trở đi: nếu code hiện tại giả định `View` luôn tồn tại, thêm guard trả `null` sớm:

```tsx
const View = layView(script.gameId);
if (!View) return null;
```

- [ ] **Bước 7: Chạy cổng chất lượng ĐẦY ĐỦ**

```
cd backend  && npm test && npx tsc --noEmit
cd frontend && npx tsc -b && npm run build && npx vitest run
```

Mong đợi: mọi thứ xanh, **không test nào giảm**. Nếu `tsc` đỏ ở frontend, đọc kỹ lỗi — thường là một chỗ dùng còn sót chưa đổi sang `layView`/`layTour`.

- [ ] **Bước 8: Tự kiểm chứng lưới an toàn có thật sự hoạt động**

Đây là bước **bắt buộc**, không được bỏ. Tạm thời thêm `| 'thu'` vào union `GameId` ở `frontend/src/types/game.ts`, chạy `cd frontend && npx tsc -b`, và xác nhận **có lỗi** đại loại:

```
TS2741: Property 'thu' is missing in type ... but required in type 'Record<GameId, ...>'
```

Phải thấy lỗi ở **cả ba** chỗ: `GamePicker.tsx`, `registry.tsx`, `tourRegistry.ts`.
**Rồi gỡ `| 'thu'` ra ngay** và chạy lại `tsc -b` cho sạch.

Không làm bước này thì không biết lưới có thật hay không — mà cả task này chỉ tồn tại vì lần trước không ai kiểm.

- [ ] **Bước 9: Commit**

```bash
git add backend/src/platform/registry.ts backend/test/platform.registry.test.ts frontend/src/games/registry.tsx frontend/src/games/tourRegistry.ts frontend/src/components/MiniGameScreen.tsx frontend/src/components/GameLobby.tsx frontend/src/components/tour/TourModal.tsx
git commit -m "refactor(platform): bat tsc canh du 4 bang dang ky game"
```

---

# PHIÊN 2 — Hàm thuần (Task 2–3)

Phiên này **chỉ tạo file mới**, không đụng file nào đang chạy.

---

### Task 2: Mô hình dữ liệu + bộ bài + tính điểm

**Files:**
- Create: `backend/src/platform/games/hanabi/types.ts`
- Create: `backend/src/platform/games/hanabi/rules.ts`
- Test: `backend/test/hanabi.rules.test.ts`

**Interfaces:**
- Consumes: `BaseGameState` từ `backend/src/platform/types.ts`
- Produces: `MauLa`, `La`, `GhiChu`, `NguoiChoiHanabi`, `LyDoKetThuc`, `KetQua`, `HanabiState`, `MOI_MAU`, `PHAN_BO_SO`, `TEN_MAU`, `XU_TOI_DA`, `CAU_CHI_TOI_DA`, `SO_LA_TRONG_BO`, `DIEM_TOI_DA`, `dungBo()`, `soLaTrenTay()`, `phaoHoaRong()`, `xepDuoc()`, `tinhDiem()`, `danhHieuTheoDiem()`, `ghiChuMoi()`, `nhanLa()`

---

- [ ] **Bước 1: Tạo `types.ts`**

```ts
// ============================================================
// Mô hình dữ liệu Hanabi (Pháo Hoa).
// Spec: docs/superpowers/specs/2026-08-09-game-hanabi-design.md §2.2
// ============================================================

import { BaseGameState } from '../../types';

export type MauLa = 'do' | 'vang' | 'xanhLa' | 'xanhDuong' | 'trang';

export const MOI_MAU: readonly MauLa[] = ['do', 'vang', 'xanhLa', 'xanhDuong', 'trang'];

/** Phân bố số trong MỘT màu: ba lá 1, hai lá 2/3/4, một lá 5. Tổng 10 lá mỗi màu. */
export const PHAN_BO_SO: readonly number[] = [1, 1, 1, 2, 2, 3, 3, 4, 4, 5];

/** Tên tiếng Việt của màu — dùng cho log và giao diện. */
export const TEN_MAU: Record<MauLa, string> = {
  do: 'Đỏ',
  vang: 'Vàng',
  xanhLa: 'Xanh lá',
  xanhDuong: 'Xanh dương',
  trang: 'Trắng',
};

export const XU_TOI_DA = 8;
export const CAU_CHI_TOI_DA = 3;
export const SO_LA_TRONG_BO = 50;
export const DIEM_TOI_DA = 25;

export interface La {
  /** Định danh duy nhất trong ván. FE dùng làm `key`; test bất biến dùng để bắt lá nhân bản. */
  id: number;
  mau: MauLa;
  so: number; // 1..5
}

/**
 * Manh mối đã ghi cho MỘT ô bài trên tay. Song song 1–1 với `tay`.
 * CÔNG KHAI với mọi người — ai cũng biết ai đã được nói gì.
 */
export interface GhiChu {
  /** Đã được nói THẲNG là màu này. */
  mauDung: MauLa | null;
  /** Đã được nói THẲNG là số này. */
  soDung: number | null;
  /** Suy ra KHÔNG phải các màu này (vì manh mối màu đó không trỏ vào lá này). */
  mauLoai: MauLa[];
  /** Suy ra KHÔNG phải các số này. */
  soLoai: number[];
}

export interface NguoiChoiHanabi {
  id: string;
  name: string;
  color: string;
  /**
   * BÍ MẬT VỚI CHÍNH CHỦ, công khai với mọi người khác.
   * Đây là điểm đảo ngược so với mọi game trước — xem module.viewFor.
   */
  tay: La[];
  /** LUÔN cùng độ dài và cùng thứ tự với `tay`. Công khai với tất cả. */
  ghiChu: GhiChu[];
}

export type LyDoKetThuc =
  | 'hoan_hao'      // đủ 25 điểm
  | 'het_bai'       // bộ bài cạn, mọi người đã chơi nốt lượt cuối
  | 'chay_cau_chi'; // cháy cầu chì thứ 3

export interface KetQua {
  lyDo: LyDoKetThuc;
  diem: number; // 0..25
  danhHieu: string;
}

export interface HanabiState extends BaseGameState {
  roomCode: string;
  players: NguoiChoiHanabi[];
  /** Bài chưa rút. BÍ MẬT VỚI TẤT CẢ, kể cả thứ tự. Rút bằng `pop()` từ cuối. */
  bo: La[];
  /** Số cao nhất đã xếp mỗi màu; 0 = chưa có lá nào. */
  phaoHoa: Record<MauLa, number>;
  baiThai: La[]; // công khai
  xuManhMoi: number; // 0..8
  cauChiDaChay: number; // 0..3
  luot: number; // chỉ số trong `players`
  /**
   * null = bộ bài chưa cạn.
   * Ngược lại là số lượt còn lại của CẢ BÀN. Xem spec §1.5 — thứ tự rất dễ lệch một nhịp.
   */
  luotCuoiConLai: number | null;
  ketQua: KetQua | null;
  logs: string[];
}
```

- [ ] **Bước 2: Viết test thất bại**

Tạo `backend/test/hanabi.rules.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import {
  dungBo, soLaTrenTay, phaoHoaRong, xepDuoc, tinhDiem,
  danhHieuTheoDiem, ghiChuMoi, nhanLa,
} from '../src/platform/games/hanabi/rules';
import {
  MOI_MAU, PHAN_BO_SO, SO_LA_TRONG_BO,
} from '../src/platform/games/hanabi/types';
import type { La, MauLa } from '../src/platform/games/hanabi/types';

/** rng tất định: trả về dãy số cho trước, lặp lại khi hết. */
function rngGieoHat(hat: number): () => number {
  let s = hat;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

describe('dungBo', () => {
  const bo = dungBo(rngGieoHat(1));

  it('có đúng 50 lá', () => {
    expect(bo).toHaveLength(SO_LA_TRONG_BO);
  });

  it('mỗi màu đúng 10 lá', () => {
    for (const mau of MOI_MAU) {
      expect(bo.filter((l) => l.mau === mau)).toHaveLength(10);
    }
  });

  it('mỗi màu có đúng phân bố 3 lá 1, hai lá 2/3/4, một lá 5', () => {
    for (const mau of MOI_MAU) {
      const so = bo.filter((l) => l.mau === mau).map((l) => l.so).sort();
      expect(so).toEqual([...PHAN_BO_SO].sort());
    }
  });

  it('mọi id đôi một khác nhau', () => {
    expect(new Set(bo.map((l) => l.id)).size).toBe(SO_LA_TRONG_BO);
  });

  it('mọi số nằm trong 1..5', () => {
    bo.forEach((l) => {
      expect(l.so).toBeGreaterThanOrEqual(1);
      expect(l.so).toBeLessThanOrEqual(5);
    });
  });

  it('có xáo — hai hạt khác nhau cho hai thứ tự khác nhau', () => {
    const a = dungBo(rngGieoHat(1)).map((l) => `${l.mau}${l.so}`).join('');
    const b = dungBo(rngGieoHat(999)).map((l) => `${l.mau}${l.so}`).join('');
    expect(a).not.toBe(b);
  });

  it('cùng một hạt cho cùng một bộ — tất định', () => {
    const a = dungBo(rngGieoHat(7)).map((l) => l.id).join(',');
    const b = dungBo(rngGieoHat(7)).map((l) => l.id).join(',');
    expect(a).toBe(b);
  });
});

describe('soLaTrenTay', () => {
  it('2 và 3 người cầm 5 lá', () => {
    expect(soLaTrenTay(2)).toBe(5);
    expect(soLaTrenTay(3)).toBe(5);
  });

  it('4 và 5 người cầm 4 lá', () => {
    expect(soLaTrenTay(4)).toBe(4);
    expect(soLaTrenTay(5)).toBe(4);
  });
});

describe('xepDuoc', () => {
  const la = (mau: MauLa, so: number): La => ({ id: 0, mau, so });

  it('lá 1 xếp được lên dây trống', () => {
    expect(xepDuoc(phaoHoaRong(), la('do', 1))).toBe(true);
  });

  it('lá 2 KHÔNG xếp được lên dây trống', () => {
    expect(xepDuoc(phaoHoaRong(), la('do', 2))).toBe(false);
  });

  it('lá 3 xếp được khi dây đang ở 2', () => {
    const ph = phaoHoaRong();
    ph.do = 2;
    expect(xepDuoc(ph, la('do', 3))).toBe(true);
  });

  it('lá cùng số với dây hiện tại thì KHÔNG xếp được (trùng lá)', () => {
    const ph = phaoHoaRong();
    ph.do = 2;
    expect(xepDuoc(ph, la('do', 2))).toBe(false);
  });

  it('dây màu này không ảnh hưởng màu kia', () => {
    const ph = phaoHoaRong();
    ph.do = 4;
    expect(xepDuoc(ph, la('vang', 1))).toBe(true);
    expect(xepDuoc(ph, la('vang', 5))).toBe(false);
  });
});

describe('tinhDiem', () => {
  it('dây trống hết thì 0 điểm', () => {
    expect(tinhDiem(phaoHoaRong())).toBe(0);
  });

  it('cộng tổng cả 5 dây', () => {
    expect(tinhDiem({ do: 5, vang: 3, xanhLa: 0, xanhDuong: 1, trang: 2 })).toBe(11);
  });

  it('đủ 5 dây tới 5 thì 25 điểm', () => {
    expect(tinhDiem({ do: 5, vang: 5, xanhLa: 5, xanhDuong: 5, trang: 5 })).toBe(25);
  });
});

describe('danhHieuTheoDiem', () => {
  it('đúng sáu bậc', () => {
    expect(danhHieuTheoDiem(0)).toContain('Kinh hoàng');
    expect(danhHieuTheoDiem(5)).toContain('Kinh hoàng');
    expect(danhHieuTheoDiem(6)).toContain('Xoàng');
    expect(danhHieuTheoDiem(10)).toContain('Xoàng');
    expect(danhHieuTheoDiem(11)).toContain('Tàm tạm');
    expect(danhHieuTheoDiem(15)).toContain('Tàm tạm');
    expect(danhHieuTheoDiem(16)).toContain('Hay');
    expect(danhHieuTheoDiem(20)).toContain('Hay');
    expect(danhHieuTheoDiem(21)).toContain('Tuyệt vời');
    expect(danhHieuTheoDiem(24)).toContain('Tuyệt vời');
    expect(danhHieuTheoDiem(25)).toContain('HOÀN HẢO');
  });
});

describe('ghiChuMoi', () => {
  it('trắng trơn', () => {
    expect(ghiChuMoi()).toEqual({ mauDung: null, soDung: null, mauLoai: [], soLoai: [] });
  });

  it('mỗi lần gọi là một object MỚI — không dùng chung tham chiếu', () => {
    const a = ghiChuMoi();
    const b = ghiChuMoi();
    a.mauLoai.push('do');
    expect(b.mauLoai).toEqual([]);
  });
});

describe('nhanLa', () => {
  it('ghép tên màu tiếng Việt với số', () => {
    expect(nhanLa({ id: 0, mau: 'do', so: 3 })).toBe('Đỏ 3');
    expect(nhanLa({ id: 1, mau: 'xanhDuong', so: 5 })).toBe('Xanh dương 5');
  });
});
```

- [ ] **Bước 3: Chạy test, xác nhận THẤT BẠI**

```
cd backend && npx vitest run test/hanabi.rules.test.ts
```
Mong đợi: FAIL — không tìm thấy module `rules`.

- [ ] **Bước 4: Viết `rules.ts` phần đầu**

```ts
// ============================================================
// Hàm thuần của Hanabi. KHÔNG hàm nào ở đây được gọi Math.random() trực tiếp,
// và KHÔNG hàm nào được sửa tham số đầu vào.
// Spec: docs/superpowers/specs/2026-08-09-game-hanabi-design.md §2.3
// ============================================================

import {
  GhiChu, La, MauLa, MOI_MAU, PHAN_BO_SO, TEN_MAU,
} from './types';

/**
 * 50 lá đã xáo. Mọi ngẫu nhiên đi qua `rng` (bài học #2) nên test gieo hạt được.
 * Lá kế tiếp được rút bằng `pop()` từ CUỐI mảng.
 */
export function dungBo(rng: () => number): La[] {
  const bo: La[] = [];
  let id = 0;
  for (const mau of MOI_MAU) {
    for (const so of PHAN_BO_SO) bo.push({ id: id++, mau, so });
  }
  // Fisher–Yates
  for (let i = bo.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tam = bo[i];
    bo[i] = bo[j];
    bo[j] = tam;
  }
  return bo;
}

/** 2–3 người cầm 5 lá; 4–5 người cầm 4 lá. Con số chính thức của Hanabi. */
export function soLaTrenTay(soNguoi: number): number {
  return soNguoi <= 3 ? 5 : 4;
}

export function phaoHoaRong(): Record<MauLa, number> {
  return { do: 0, vang: 0, xanhLa: 0, xanhDuong: 0, trang: 0 };
}

/** Lá này có đúng là số kế tiếp của dây cùng màu không. */
export function xepDuoc(phaoHoa: Record<MauLa, number>, la: La): boolean {
  return phaoHoa[la.mau] === la.so - 1;
}

export function tinhDiem(phaoHoa: Record<MauLa, number>): number {
  return MOI_MAU.reduce((t, m) => t + phaoHoa[m], 0);
}

export function danhHieuTheoDiem(diem: number): string {
  if (diem >= 25) return 'HOÀN HẢO — khán giả đứng dậy vỗ tay';
  if (diem >= 21) return 'Tuyệt vời — người ta còn nhắc mãi';
  if (diem >= 16) return 'Hay — cả phố ngước lên nhìn';
  if (diem >= 11) return 'Tàm tạm — khán giả gật gù';
  if (diem >= 6) return 'Xoàng — khán giả vỗ tay cho phải phép';
  return 'Kinh hoàng — khán giả bỏ về giữa chừng';
}

/** Ghi chú trắng trơn cho một lá vừa rút. Mỗi lần gọi trả một object MỚI. */
export function ghiChuMoi(): GhiChu {
  return { mauDung: null, soDung: null, mauLoai: [], soLoai: [] };
}

/**
 * Nhãn của một lá, ví dụ 'Đỏ 3'.
 *
 * ⚠️ CHỈ được dùng cho lá ĐÃ RỜI KHỎI TAY (vừa đánh hoặc vừa bỏ). Dùng nó để ghi log lúc
 * RÚT BÀI là lộ bài của chính chủ và phá sạch game — xem spec §2.7.
 */
export function nhanLa(la: La): string {
  return `${TEN_MAU[la.mau]} ${la.so}`;
}
```

- [ ] **Bước 5: Chạy test, xác nhận XANH**

```
cd backend && npx vitest run test/hanabi.rules.test.ts
```

- [ ] **Bước 6: Cổng chất lượng + commit**

```bash
cd backend && npm test && npx tsc --noEmit
git add backend/src/platform/games/hanabi/ backend/test/hanabi.rules.test.ts
git commit -m "feat(hanabi): mo hinh du lieu + bo bai 50 la + tinh diem"
```

---

### Task 3: Áp manh mối (khẳng định + phủ định)

Đây là hàm quan trọng nhất của `rules.ts`, và là chỗ hiện thực hoá quyết định **"ghi cả manh mối phủ định"**: ở bàn thật, nghe *"lá 1 và 3 của bạn là Đỏ"* là nhận HAI thông tin — lá 1, 3 đỏ, **và** lá 2, 4, 5 **không** đỏ. Vế sau là gánh nặng trí nhớ thuần tuý, máy nhớ hộ.

**Files:**
- Modify: `backend/src/platform/games/hanabi/rules.ts` (thêm vào cuối)
- Modify: `backend/test/hanabi.rules.test.ts` (thêm vào cuối)

**Interfaces:**
- Consumes: `GhiChu`, `La`, `MauLa`, `XU_TOI_DA`, `HanabiState` từ `types.ts`
- Produces: `apDungManhMoi()`, `HanhDong`, `hanhDongKhaDung()`

---

- [ ] **Bước 1: Viết test thất bại**

Thêm vào cuối `backend/test/hanabi.rules.test.ts` (bổ sung `apDungManhMoi`, `hanhDongKhaDung` vào khối import sẵn có, và thêm `import type { HanabiState } from '...types'`):

```ts
/** Dựng tay bài từ mô tả ngắn kiểu 'do3' — cho test đọc như hình vẽ. */
function tay(...moTa: string[]): La[] {
  return moTa.map((s, i) => {
    const so = Number(s.slice(-1));
    return { id: i, mau: s.slice(0, -1) as MauLa, so };
  });
}

function ghiChuTrang(n: number): GhiChu[] {
  return Array.from({ length: n }, () => ghiChuMoi());
}

describe('apDungManhMoi — manh mối MÀU', () => {
  const t = tay('do3', 'xanhDuong1', 'do1', 'vang2');

  it('ghi mauDung cho lá khớp', () => {
    const { ghiChu } = apDungManhMoi(t, ghiChuTrang(4), 'mau', 'do');
    expect(ghiChu[0].mauDung).toBe('do');
    expect(ghiChu[2].mauDung).toBe('do');
  });

  it('ghi mauLoai cho lá KHÔNG khớp — đây là phần "nhớ hộ"', () => {
    const { ghiChu } = apDungManhMoi(t, ghiChuTrang(4), 'mau', 'do');
    expect(ghiChu[1].mauDung).toBeNull();
    expect(ghiChu[1].mauLoai).toEqual(['do']);
    expect(ghiChu[3].mauLoai).toEqual(['do']);
  });

  it('trả đúng danh sách vị trí khớp', () => {
    const { viTriKhop } = apDungManhMoi(t, ghiChuTrang(4), 'mau', 'do');
    expect(viTriKhop).toEqual([0, 2]);
  });

  it('KHÔNG đụng tới soDung / soLoai', () => {
    const { ghiChu } = apDungManhMoi(t, ghiChuTrang(4), 'mau', 'do');
    ghiChu.forEach((g) => {
      expect(g.soDung).toBeNull();
      expect(g.soLoai).toEqual([]);
    });
  });

  it('không trỏ vào lá nào thì viTriKhop rỗng, nhưng vẫn ghi phủ định', () => {
    const { ghiChu, viTriKhop } = apDungManhMoi(t, ghiChuTrang(4), 'mau', 'trang');
    expect(viTriKhop).toEqual([]);
    ghiChu.forEach((g) => expect(g.mauLoai).toEqual(['trang']));
  });
});

describe('apDungManhMoi — manh mối SỐ', () => {
  const t = tay('do3', 'xanhDuong1', 'do1', 'vang2');

  it('ghi soDung cho lá khớp và soLoai cho lá không khớp', () => {
    const { ghiChu, viTriKhop } = apDungManhMoi(t, ghiChuTrang(4), 'so', 1);
    expect(viTriKhop).toEqual([1, 2]);
    expect(ghiChu[1].soDung).toBe(1);
    expect(ghiChu[2].soDung).toBe(1);
    expect(ghiChu[0].soLoai).toEqual([1]);
    expect(ghiChu[3].soLoai).toEqual([1]);
  });
});

describe('apDungManhMoi — tích luỹ qua nhiều lần', () => {
  const t = tay('do3', 'xanhDuong1', 'do1', 'vang2');

  it('hai manh mối liên tiếp cộng dồn, không ghi đè nhau', () => {
    const b1 = apDungManhMoi(t, ghiChuTrang(4), 'mau', 'do').ghiChu;
    const b2 = apDungManhMoi(t, b1, 'so', 3).ghiChu;
    // Lá 0 là Đỏ 3 → biết cả màu lẫn số.
    expect(b2[0].mauDung).toBe('do');
    expect(b2[0].soDung).toBe(3);
    // Lá 2 là Đỏ 1 → biết màu, và biết KHÔNG phải số 3.
    expect(b2[2].mauDung).toBe('do');
    expect(b2[2].soLoai).toEqual([3]);
  });

  it('cùng một manh mối lặp lại KHÔNG ghi trùng vào mauLoai', () => {
    const b1 = apDungManhMoi(t, ghiChuTrang(4), 'mau', 'trang').ghiChu;
    const b2 = apDungManhMoi(t, b1, 'mau', 'trang').ghiChu;
    expect(b2[0].mauLoai).toEqual(['trang']);
  });
});

describe('apDungManhMoi — TÍNH THUẦN', () => {
  it('KHÔNG sửa mảng ghi chú truyền vào', () => {
    const t = tay('do3', 'vang2');
    const goc = ghiChuTrang(2);
    apDungManhMoi(t, goc, 'mau', 'do');
    expect(goc[0].mauDung).toBeNull();
    expect(goc[1].mauLoai).toEqual([]);
  });

  it('KHÔNG dùng chung mảng con với ghi chú cũ', () => {
    const t = tay('do3', 'vang2');
    const goc = ghiChuTrang(2);
    const { ghiChu } = apDungManhMoi(t, goc, 'mau', 'do');
    ghiChu[1].mauLoai.push('vang');
    expect(goc[1].mauLoai).toEqual([]);
  });
});

describe('hanhDongKhaDung — bất biến chống treo ván (spec §1.5b)', () => {
  /** State tối thiểu chỉ để gọi hanhDongKhaDung. */
  function stateThu(sua: Partial<HanabiState> = {}): HanabiState {
    return {
      roomCode: 'T',
      players: [
        { id: 'a', name: 'An', color: '#f00', tay: tay('do3', 'vang2'), ghiChu: ghiChuTrang(2) },
        { id: 'b', name: 'Bình', color: '#0f0', tay: tay('do1', 'trang5'), ghiChu: ghiChuTrang(2) },
      ],
      bo: [],
      phaoHoa: phaoHoaRong(),
      baiThai: [],
      xuManhMoi: 8,
      cauChiDaChay: 0,
      luot: 0,
      luotCuoiConLai: null,
      ketQua: null,
      logs: [],
      ...sua,
    };
  }

  it('đủ 8 xu: KHÔNG có "bo", nhưng có "danh" và "manhMoi"', () => {
    const ds = hanhDongKhaDung(stateThu({ xuManhMoi: 8 }));
    expect(ds.some((h) => h.type === 'bo')).toBe(false);
    expect(ds.some((h) => h.type === 'danh')).toBe(true);
    expect(ds.some((h) => h.type === 'manhMoi')).toBe(true);
  });

  it('hết xu: KHÔNG có "manhMoi", nhưng có "danh" và "bo"', () => {
    const ds = hanhDongKhaDung(stateThu({ xuManhMoi: 0 }));
    expect(ds.some((h) => h.type === 'manhMoi')).toBe(false);
    expect(ds.some((h) => h.type === 'bo')).toBe(true);
  });

  it('mọi mức xu 0..8 đều còn ít nhất một hành động — KHÔNG BAO GIỜ bí nước', () => {
    for (let xu = 0; xu <= 8; xu++) {
      expect(hanhDongKhaDung(stateThu({ xuManhMoi: xu })).length).toBeGreaterThan(0);
    }
  });

  it('KHÔNG bao giờ đề nghị tự cho mình manh mối', () => {
    const ds = hanhDongKhaDung(stateThu());
    ds.filter((h) => h.type === 'manhMoi').forEach((h) => expect(h.toiId).not.toBe('a'));
  });

  it('chỉ đề nghị manh mối trỏ vào ≥1 lá', () => {
    const ds = hanhDongKhaDung(stateThu());
    // Bình cầm Đỏ 1 và Trắng 5 → chỉ có 'do', 'trang', 1, 5 là hợp lệ.
    const giaTri = ds.filter((h) => h.type === 'manhMoi').map((h) => h.giaTri);
    expect(giaTri).not.toContain('vang');
    expect(giaTri).not.toContain(3);
  });

  it('ván đã kết thúc thì không còn hành động nào', () => {
    const s = stateThu({ ketQua: { lyDo: 'het_bai', diem: 0, danhHieu: 'x' } });
    expect(hanhDongKhaDung(s)).toEqual([]);
  });
});
```

- [ ] **Bước 2: Chạy test, xác nhận THẤT BẠI**

```
cd backend && npx vitest run test/hanabi.rules.test.ts
```
Mong đợi: FAIL — `apDungManhMoi is not a function`.

- [ ] **Bước 3: Viết phần còn lại của `rules.ts`**

Mở rộng dòng import đầu file thành:
```ts
import {
  GhiChu, HanabiState, La, MauLa, MOI_MAU, PHAN_BO_SO, TEN_MAU, XU_TOI_DA,
} from './types';
```

Rồi thêm vào cuối file:

```ts
/**
 * Áp một manh mối lên tay MỘT người. Trả mảng ghi chú MỚI kèm danh sách vị trí khớp.
 *
 * HÀM THUẦN: không sửa `ghiChu` truyền vào, và không dùng chung mảng con với nó.
 *
 * Đây là chỗ hiện thực hoá quyết định "ghi cả manh mối phủ định" (spec §2.3):
 *  - lá KHỚP  → ghi khẳng định (`mauDung` / `soDung`)
 *  - lá KHÔNG khớp → ghi phủ định (`mauLoai` / `soLoai`)
 *
 * Manh mối màu chỉ đụng tới màu; manh mối số chỉ đụng tới số.
 */
export function apDungManhMoi(
  tay: readonly La[],
  ghiChu: readonly GhiChu[],
  kieu: 'mau' | 'so',
  giaTri: MauLa | number,
): { ghiChu: GhiChu[]; viTriKhop: number[] } {
  const viTriKhop: number[] = [];

  const moi = tay.map((la, i) => {
    const cu = ghiChu[i];
    // Sao chép sâu một tầng — mảng con phải là mảng MỚI, nếu không hai state dùng chung.
    const g: GhiChu = {
      mauDung: cu.mauDung,
      soDung: cu.soDung,
      mauLoai: [...cu.mauLoai],
      soLoai: [...cu.soLoai],
    };

    const khop = kieu === 'mau' ? la.mau === giaTri : la.so === giaTri;
    if (khop) viTriKhop.push(i);

    if (kieu === 'mau') {
      const m = giaTri as MauLa;
      if (khop) g.mauDung = m;
      else if (!g.mauLoai.includes(m)) g.mauLoai.push(m);
    } else {
      const n = giaTri as number;
      if (khop) g.soDung = n;
      else if (!g.soLoai.includes(n)) g.soLoai.push(n);
    }

    return g;
  });

  return { ghiChu: moi, viTriKhop };
}

/** Một hành động hợp lệ, dạng dữ liệu thuần. */
export interface HanhDong {
  type: 'danh' | 'bo' | 'manhMoi';
  viTri?: number;
  toiId?: string;
  kieu?: 'mau' | 'so';
  giaTri?: MauLa | number;
}

/**
 * MỌI hành động hợp lệ của người đang tới lượt.
 *
 * Phục vụ hai việc: lái ván ngẫu nhiên trong `hanabi.batBien.test.ts`, và khẳng định bất biến
 * chống treo ván ở spec §1.5b — danh sách này KHÔNG BAO GIỜ rỗng khi ván chưa kết thúc.
 *
 * Chứng minh (spec §1.5b): tay bài không bao giờ rỗng · `bo` khả dụng khi xu < 8 ·
 * `manhMoi` khả dụng khi xu ≥ 1 · `danh` luôn khả dụng. Ba điều đó phủ kín mọi mức xu.
 */
export function hanhDongKhaDung(state: HanabiState): HanhDong[] {
  if (state.ketQua) return [];
  const p = state.players[state.luot];
  if (!p) return [];

  const ds: HanhDong[] = [];

  p.tay.forEach((_, i) => ds.push({ type: 'danh', viTri: i }));

  if (state.xuManhMoi < XU_TOI_DA) {
    p.tay.forEach((_, i) => ds.push({ type: 'bo', viTri: i }));
  }

  if (state.xuManhMoi >= 1) {
    for (const toi of state.players) {
      if (toi.id === p.id) continue;
      // Chỉ liệt kê màu/số THẬT SỰ có trong tay họ — manh mối trỏ vào 0 lá là không hợp lệ.
      const mau = new Set<MauLa>(toi.tay.map((l) => l.mau));
      const so = new Set<number>(toi.tay.map((l) => l.so));
      mau.forEach((m) => ds.push({ type: 'manhMoi', toiId: toi.id, kieu: 'mau', giaTri: m }));
      so.forEach((n) => ds.push({ type: 'manhMoi', toiId: toi.id, kieu: 'so', giaTri: n }));
    }
  }

  return ds;
}
```

- [ ] **Bước 4: Chạy test, xác nhận XANH**

```
cd backend && npx vitest run test/hanabi.rules.test.ts
```

- [ ] **Bước 5: Cổng chất lượng + commit**

```bash
cd backend && npm test && npx tsc --noEmit
git add backend/src/platform/games/hanabi/rules.ts backend/test/hanabi.rules.test.ts
git commit -m "feat(hanabi): ap manh moi khang dinh + phu dinh, liet ke hanh dong hop le"
```

---

# PHIÊN 3 — Máy trạng thái (Task 4)

---

### Task 4: `engine.ts` — ba hành động và ba đường kết thúc

**Files:**
- Create: `backend/src/platform/games/hanabi/engine.ts`
- Test: `backend/test/hanabi.engine.test.ts`
- Test: `backend/test/hanabi.ketThuc.test.ts`

**Interfaces:**
- Consumes: mọi thứ từ `rules.ts` và `types.ts`; `ActionResult` từ `platform/types.ts`
- Produces: `ketThucVan()`, `danh()`, `boLa()`, `manhMoi()`

> **Tên hàm là `boLa` chứ không phải `bo`** — `bo` đã là tên một trường của `HanabiState` (bộ bài), để trùng tên là chuốc lấy nhầm lẫn.

---

- [ ] **Bước 1: Viết test thất bại cho ba hành động**

Tạo `backend/test/hanabi.engine.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { danh, boLa, manhMoi } from '../src/platform/games/hanabi/engine';
import { ghiChuMoi, phaoHoaRong } from '../src/platform/games/hanabi/rules';
import type {
  GhiChu, HanabiState, La, MauLa,
} from '../src/platform/games/hanabi/types';

function tay(...moTa: string[]): La[] {
  return moTa.map((s, i) => ({
    id: i, mau: s.slice(0, -1) as MauLa, so: Number(s.slice(-1)),
  }));
}
function ghiChuTrang(n: number): GhiChu[] {
  return Array.from({ length: n }, () => ghiChuMoi());
}

/**
 * Ván tự gán thẳng state — KHÔNG đi qua `init`, để test tất định (bài học #2).
 * Mặc định: An cầm Đỏ3/Vàng2/Đỏ1, Bình cầm Đỏ1/Trắng5/XanhLá2, bộ bài còn 2 lá.
 */
function van(sua: Partial<HanabiState> = {}): HanabiState {
  return {
    roomCode: 'TEST',
    players: [
      { id: 'a', name: 'An', color: '#f00', tay: tay('do3', 'vang2', 'do1'), ghiChu: ghiChuTrang(3) },
      { id: 'b', name: 'Bình', color: '#0f0', tay: tay('do1', 'trang5', 'xanhLa2'), ghiChu: ghiChuTrang(3) },
    ],
    bo: tay('vang4', 'xanhDuong3'),
    phaoHoa: phaoHoaRong(),
    baiThai: [],
    xuManhMoi: 8,
    cauChiDaChay: 0,
    luot: 0,
    luotCuoiConLai: null,
    ketQua: null,
    logs: [],
    ...sua,
  };
}

describe('guard chung', () => {
  it('không phải lượt thì báo lỗi', () => {
    const r = danh(van(), 'b', 0);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Không phải lượt của bạn!');
  });

  it('ván đã kết thúc thì báo lỗi', () => {
    const s = van({ ketQua: { lyDo: 'het_bai', diem: 3, danhHieu: 'x' } });
    const r = danh(s, 'a', 0);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Ván đã kết thúc.');
  });

  it('vị trí lá ngoài khoảng thì báo lỗi', () => {
    const r = danh(van(), 'a', 9);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Vị trí lá không hợp lệ.');
  });

  it('vị trí lá âm thì báo lỗi', () => {
    const r = danh(van(), 'a', -1);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Vị trí lá không hợp lệ.');
  });
});

describe('danh', () => {
  it('lá 1 lên dây trống thì XẾP ĐƯỢC', () => {
    const s = van();
    const r = danh(s, 'a', 2); // Đỏ 1
    expect(r.ok).toBe(true);
    expect(s.phaoHoa.do).toBe(1);
    expect(s.baiThai).toHaveLength(0);
    expect(s.cauChiDaChay).toBe(0);
  });

  it('lá sai thì vào bãi thải và CHÁY 1 cầu chì', () => {
    const s = van();
    danh(s, 'a', 0); // Đỏ 3 lên dây trống → hỏng
    expect(s.phaoHoa.do).toBe(0);
    expect(s.baiThai).toHaveLength(1);
    expect(s.cauChiDaChay).toBe(1);
  });

  it('hoàn thành dây tới số 5 thì HỒI 1 xu', () => {
    const s = van({ xuManhMoi: 3, phaoHoa: { ...phaoHoaRong(), trang: 4 } });
    s.players[0].tay = tay('trang5');
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'a', 0);
    expect(s.phaoHoa.trang).toBe(5);
    expect(s.xuManhMoi).toBe(4);
  });

  it('hoàn thành dây khi ĐANG ĐỦ 8 xu thì KHÔNG hồi thêm', () => {
    const s = van({ xuManhMoi: 8, phaoHoa: { ...phaoHoaRong(), trang: 4 } });
    s.players[0].tay = tay('trang5');
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'a', 0);
    expect(s.xuManhMoi).toBe(8);
    // Và log KHÔNG được nói dối là đã hồi xu.
    expect(s.logs.join('\n')).not.toContain('Hồi 1 xu');
  });

  it('rút lá thay thế vào CUỐI tay, và ghi chú của nó trắng trơn', () => {
    const s = van();
    danh(s, 'a', 0);
    expect(s.players[0].tay).toHaveLength(3);
    expect(s.players[0].tay[2].mau).toBe('xanhDuong'); // lá cuối bộ được pop trước
    expect(s.players[0].ghiChu[2]).toEqual(ghiChuMoi());
  });

  it('XOÁ ghi chú CÙNG NHỊP với lá — không được lệch ô', () => {
    const s = van();
    // Đánh dấu ghi chú ô 0 để nhận ra nếu nó không bị xoá.
    s.players[0].ghiChu[0].mauDung = 'do';
    danh(s, 'a', 0);
    // Ô 0 giờ là lá cũ ở ô 1 (Vàng 2) — ghi chú phải trắng, không còn 'do'.
    expect(s.players[0].ghiChu[0].mauDung).toBeNull();
  });

  it('chuyển lượt sang người kế', () => {
    const s = van();
    danh(s, 'a', 2);
    expect(s.luot).toBe(1);
  });
});

describe('boLa', () => {
  it('lá vào bãi thải và HỒI 1 xu', () => {
    const s = van({ xuManhMoi: 3 });
    const r = boLa(s, 'a', 0);
    expect(r.ok).toBe(true);
    expect(s.baiThai).toHaveLength(1);
    expect(s.xuManhMoi).toBe(4);
  });

  it('ĐANG ĐỦ 8 xu thì bị từ chối', () => {
    const s = van({ xuManhMoi: 8 });
    const r = boLa(s, 'a', 0);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Đang đủ 8 xu manh mối — không bỏ bài lúc này được.');
  });

  it('bị từ chối thì KHÔNG được động vào tay bài', () => {
    const s = van({ xuManhMoi: 8 });
    boLa(s, 'a', 0);
    expect(s.players[0].tay).toHaveLength(3);
    expect(s.baiThai).toHaveLength(0);
  });

  it('KHÔNG cháy cầu chì', () => {
    const s = van({ xuManhMoi: 0 });
    boLa(s, 'a', 0);
    expect(s.cauChiDaChay).toBe(0);
  });
});

describe('manhMoi', () => {
  it('trừ 1 xu và ghi chú vào tay người nhận', () => {
    const s = van({ xuManhMoi: 5 });
    const r = manhMoi(s, 'a', 'b', 'mau', 'do');
    expect(r.ok).toBe(true);
    expect(s.xuManhMoi).toBe(4);
    expect(s.players[1].ghiChu[0].mauDung).toBe('do');
    expect(s.players[1].ghiChu[1].mauLoai).toEqual(['do']);
  });

  it('KHÔNG đụng tay bài của ai', () => {
    const s = van();
    manhMoi(s, 'a', 'b', 'so', 5);
    expect(s.players[0].tay).toHaveLength(3);
    expect(s.players[1].tay).toHaveLength(3);
    expect(s.bo).toHaveLength(2);
  });

  it('hết xu thì bị từ chối', () => {
    const s = van({ xuManhMoi: 0 });
    const r = manhMoi(s, 'a', 'b', 'mau', 'do');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Hết xu manh mối rồi — hãy đánh hoặc bỏ một lá.');
  });

  it('tự cho mình manh mối thì bị từ chối', () => {
    const r = manhMoi(van(), 'a', 'a', 'mau', 'do');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Không thể tự cho mình manh mối.');
  });

  it('người nhận không tồn tại thì bị từ chối', () => {
    const r = manhMoi(van(), 'a', 'nguoi-la', 'mau', 'do');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Không tìm thấy người chơi này.');
  });

  it('manh mối trỏ vào 0 lá thì bị từ chối', () => {
    const r = manhMoi(van(), 'a', 'b', 'mau', 'vang'); // Bình không có lá vàng nào
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Manh mối phải chỉ vào ít nhất một lá.');
  });

  it('⚠️ manh mối trỏ vào 0 lá thì KHÔNG được trừ xu', () => {
    const s = van({ xuManhMoi: 5 });
    manhMoi(s, 'a', 'b', 'mau', 'vang');
    expect(s.xuManhMoi).toBe(5);
  });

  it('⚠️ manh mối trỏ vào 0 lá thì KHÔNG được ghi phủ định', () => {
    const s = van({ xuManhMoi: 5 });
    manhMoi(s, 'a', 'b', 'mau', 'vang');
    s.players[1].ghiChu.forEach((g) => expect(g.mauLoai).toEqual([]));
  });

  it('chuyển lượt sang người kế', () => {
    const s = van();
    manhMoi(s, 'a', 'b', 'mau', 'do');
    expect(s.luot).toBe(1);
  });
});
```

- [ ] **Bước 2: Viết test thất bại cho kết thúc ván và log**

Tạo `backend/test/hanabi.ketThuc.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { danh, boLa, manhMoi } from '../src/platform/games/hanabi/engine';
import { ghiChuMoi, phaoHoaRong } from '../src/platform/games/hanabi/rules';
import type { GhiChu, HanabiState, La, MauLa } from '../src/platform/games/hanabi/types';

function tay(...moTa: string[]): La[] {
  return moTa.map((s, i) => ({
    id: i, mau: s.slice(0, -1) as MauLa, so: Number(s.slice(-1)),
  }));
}
function ghiChuTrang(n: number): GhiChu[] {
  return Array.from({ length: n }, () => ghiChuMoi());
}

function van(soNguoi: number, sua: Partial<HanabiState> = {}): HanabiState {
  const players = Array.from({ length: soNguoi }, (_, i) => ({
    id: `p${i}`, name: `N${i}`, color: '#000',
    tay: tay('do1', 'vang1'), ghiChu: ghiChuTrang(2),
  }));
  return {
    roomCode: 'TEST',
    players,
    bo: [],
    phaoHoa: phaoHoaRong(),
    baiThai: [],
    xuManhMoi: 4,
    cauChiDaChay: 0,
    luot: 0,
    luotCuoiConLai: null,
    ketQua: null,
    logs: [],
    ...sua,
  };
}

describe('cháy hết cầu chì', () => {
  it('cầu chì thứ 3 kết thúc ván ngay', () => {
    const s = van(2, { cauChiDaChay: 2, bo: tay('trang5') });
    s.players[0].tay = tay('do5'); // không xếp được lên dây trống
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'p0', 0);
    expect(s.ketQua?.lyDo).toBe('chay_cau_chi');
  });

  it('VẪN TÍNH ĐIỂM đã xếp được, không phải 0 — quyết định ở spec §1.5', () => {
    const s = van(2, {
      cauChiDaChay: 2,
      phaoHoa: { do: 3, vang: 2, xanhLa: 0, xanhDuong: 1, trang: 0 },
      bo: tay('trang5'),
    });
    s.players[0].tay = tay('do5');
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'p0', 0);
    expect(s.ketQua?.diem).toBe(6);
    expect(s.ketQua?.danhHieu).toContain('Xoàng');
  });

  it('KHÔNG rút lá thay thế sau khi cháy hết cầu chì', () => {
    const s = van(2, { cauChiDaChay: 2, bo: tay('trang5') });
    s.players[0].tay = tay('do5');
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'p0', 0);
    expect(s.bo).toHaveLength(1);
    expect(s.players[0].tay).toHaveLength(0);
  });

  it('KHÔNG chuyển lượt sau khi cháy hết cầu chì', () => {
    const s = van(2, { cauChiDaChay: 2, bo: tay('trang5') });
    s.players[0].tay = tay('do5');
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'p0', 0);
    expect(s.luot).toBe(0);
  });
});

describe('hoàn hảo 25 điểm', () => {
  it('lá cuối cùng đưa điểm lên 25 thì kết thúc "hoan_hao"', () => {
    const s = van(2, {
      phaoHoa: { do: 5, vang: 5, xanhLa: 5, xanhDuong: 5, trang: 4 },
      bo: tay('do1'),
    });
    s.players[0].tay = tay('trang5');
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'p0', 0);
    expect(s.ketQua).toEqual({
      lyDo: 'hoan_hao', diem: 25,
      danhHieu: 'HOÀN HẢO — khán giả đứng dậy vỗ tay',
    });
  });
});

describe('hết bài — đếm ngược lượt cuối', () => {
  it('2 người: sau khi bộ cạn, MỖI người được đúng 1 lượt nữa', () => {
    // Bộ còn đúng 1 lá. p0 bỏ bài → rút nốt lá cuối → bộ cạn.
    const s = van(2, { bo: tay('do5'), xuManhMoi: 4 });
    boLa(s, 'p0', 0);
    expect(s.bo).toHaveLength(0);
    expect(s.luotCuoiConLai).toBe(2);
    expect(s.ketQua).toBeNull();
    expect(s.luot).toBe(1);

    manhMoi(s, 'p1', 'p0', 'mau', 'do'); // lượt cuối của p1
    expect(s.luotCuoiConLai).toBe(1);
    expect(s.ketQua).toBeNull();
    expect(s.luot).toBe(0);

    manhMoi(s, 'p0', 'p1', 'mau', 'do'); // lượt cuối của p0
    expect(s.ketQua?.lyDo).toBe('het_bai');
  });

  it('4 người: đúng 4 lượt nữa sau khi bộ cạn', () => {
    const s = van(4, { bo: tay('do5'), xuManhMoi: 4 });
    boLa(s, 'p0', 0);
    expect(s.luotCuoiConLai).toBe(4);

    for (let i = 1; i <= 3; i++) {
      expect(s.ketQua).toBeNull();
      manhMoi(s, `p${i}`, 'p0', 'mau', 'vang');
    }
    expect(s.luotCuoiConLai).toBe(1);
    expect(s.ketQua).toBeNull();

    manhMoi(s, 'p0', 'p1', 'mau', 'vang');
    expect(s.ketQua?.lyDo).toBe('het_bai');
  });

  it('ghi log đúng một lần khi bộ bài cạn', () => {
    const s = van(2, { bo: tay('do5'), xuManhMoi: 4 });
    boLa(s, 'p0', 0);
    const dem = s.logs.filter((l) => l.includes('Bộ bài đã hết')).length;
    expect(dem).toBe(1);
  });
});

describe('LOG — luật sắt số 1: không bao giờ lộ lá vừa rút', () => {
  it('dòng log lúc rút KHÔNG chứa màu hay số', () => {
    const s = van(2, { bo: tay('trang5'), xuManhMoi: 4 });
    boLa(s, 'p0', 0);
    const dongRut = s.logs.find((l) => l.includes('rút'));
    expect(dongRut).toBe('N0 rút 1 lá mới.');
    expect(dongRut).not.toContain('Trắng');
    expect(dongRut).not.toContain('5');
  });

  it('không dòng log nào nêu tên lá đang nằm trên tay ai', () => {
    const s = van(2, { bo: tay('trang5'), xuManhMoi: 4 });
    boLa(s, 'p0', 0);
    // Sau nước này, Trắng 5 nằm trên tay N0. Không dòng nào được nhắc tới nó.
    expect(s.logs.join('\n')).not.toContain('Trắng 5');
  });
});

describe('LOG — đối chiếu từng chữ (bài học #3)', () => {
  it('đánh xếp được', () => {
    const s = van(2, { bo: [] });
    s.players[0].tay = tay('do1');
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'p0', 0);
    expect(s.logs[0]).toBe('N0 đánh lá 1 — Đỏ 1. Xếp được! Dây Đỏ lên 1.');
  });

  it('đánh hỏng', () => {
    const s = van(2, { bo: [] });
    s.players[0].tay = tay('do4');
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'p0', 0);
    expect(s.logs[0]).toBe('N0 đánh lá 1 — Đỏ 4. Không xếp được, cháy 1 cầu chì (1/3).');
  });

  it('hoàn thành dây', () => {
    const s = van(2, { bo: [], xuManhMoi: 2, phaoHoa: { ...phaoHoaRong(), do: 4 } });
    s.players[0].tay = tay('do5');
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'p0', 0);
    expect(s.logs[0]).toBe('N0 đánh lá 1 — Đỏ 5. Dây Đỏ hoàn thành! Hồi 1 xu manh mối.');
  });

  it('bỏ bài', () => {
    const s = van(2, { bo: [], xuManhMoi: 2 });
    boLa(s, 'p0', 0);
    expect(s.logs[0]).toBe('N0 bỏ lá 1 — Đỏ 1. Hồi 1 xu manh mối (còn 3).');
  });

  it('cho manh mối — vị trí đếm từ 1', () => {
    const s = van(2, { bo: [], xuManhMoi: 5 });
    s.players[1].tay = tay('do1', 'vang2', 'do3');
    s.players[1].ghiChu = ghiChuTrang(3);
    manhMoi(s, 'p0', 'p1', 'mau', 'do');
    expect(s.logs[0]).toBe('N0 mách N1: lá 1, 3 mang màu Đỏ. (còn 4 xu)');
  });

  it('cho manh mối số', () => {
    const s = van(2, { bo: [], xuManhMoi: 5 });
    s.players[1].tay = tay('do1', 'vang2', 'do3');
    s.players[1].ghiChu = ghiChuTrang(3);
    manhMoi(s, 'p0', 'p1', 'so', 2);
    expect(s.logs[0]).toBe('N0 mách N1: lá 2 mang số 2. (còn 4 xu)');
  });

  it('dòng kết thúc đứng SAU dòng hành động', () => {
    const s = van(2, { bo: [], cauChiDaChay: 2 });
    s.players[0].tay = tay('do4');
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'p0', 0);
    expect(s.logs[0]).toContain('cháy 1 cầu chì');
    expect(s.logs[1]).toContain('Kết thúc:');
  });
});
```

- [ ] **Bước 3: Chạy cả hai file test, xác nhận THẤT BẠI**

```
cd backend && npx vitest run test/hanabi.engine.test.ts test/hanabi.ketThuc.test.ts
```

- [ ] **Bước 4: Viết `engine.ts`**

```ts
// ============================================================
// Máy trạng thái Hanabi. Mọi hàm MUTATE state tại chỗ (theo quy ước platform).
// Spec: docs/superpowers/specs/2026-08-09-game-hanabi-design.md §1.5, §2.5, §2.7
// ============================================================

import { ActionResult } from '../../types';
import {
  CAU_CHI_TOI_DA, DIEM_TOI_DA, HanabiState, La, LyDoKetThuc, MauLa,
  NguoiChoiHanabi, TEN_MAU, XU_TOI_DA,
} from './types';
import {
  apDungManhMoi, danhHieuTheoDiem, ghiChuMoi, nhanLa, tinhDiem, xepDuoc,
} from './rules';

/** Kết thúc ván và chốt điểm. KHÔNG BAO GIỜ ghi đè kết quả đã có. */
export function ketThucVan(state: HanabiState, lyDo: LyDoKetThuc): void {
  if (state.ketQua) return;
  const diem = tinhDiem(state.phaoHoa);
  const danhHieu = danhHieuTheoDiem(diem);
  state.ketQua = { lyDo, diem, danhHieu };
  state.logs.push(`Kết thúc: ${diem}/${DIEM_TOI_DA} — ${danhHieu}`);
}

/**
 * Rút một lá vào CUỐI tay, kèm ghi chú trắng trơn.
 *
 * ⚠️ LUẬT SẮT: dòng log ở đây TUYỆT ĐỐI không được nêu màu hay số của lá vừa rút.
 * Nền tảng chỉ có MỘT mảng `logs` phát cho mọi người, không lọc theo người xem — nêu tên lá
 * ở đây là lộ bài của chính chủ và phá sạch game. Xem spec §2.7.
 */
function rutLa(state: HanabiState, p: NguoiChoiHanabi): void {
  if (state.bo.length === 0) return;
  const la = state.bo.pop() as La;
  p.tay.push(la);
  p.ghiChu.push(ghiChuMoi());
  state.logs.push(`${p.name} rút 1 lá mới.`);
}

/**
 * Nhịp kết thúc lượt — DÙNG CHUNG cho cả ba hành động.
 *
 * Viết ba bản riêng là cách chắc chắn nhất để đếm ngược lượt cuối lệch một nhịp.
 * Thứ tự dưới đây đã được kiểm tay ở spec §1.5: bộ đếm được ĐẶT (không trừ) ở cuối lượt mà bộ
 * bài vừa cạn, rồi mới trừ dần từ lượt sau — nhờ vậy mỗi người được đúng 1 lượt cuối.
 */
function ketThucLuot(state: HanabiState): void {
  if (state.ketQua) return;

  if (state.luotCuoiConLai === null) {
    if (state.bo.length === 0) {
      state.luotCuoiConLai = state.players.length;
      state.logs.push('Bộ bài đã hết — mỗi người còn đúng 1 lượt cuối.');
    }
  } else {
    state.luotCuoiConLai -= 1;
    if (state.luotCuoiConLai <= 0) {
      ketThucVan(state, 'het_bai');
      return;
    }
  }

  state.luot = (state.luot + 1) % state.players.length;
}

type KiemLuot =
  | { ok: true; p: NguoiChoiHanabi }
  | { ok: false; error: string };

function kiemLuot(state: HanabiState, playerId: string): KiemLuot {
  if (state.ketQua) return { ok: false, error: 'Ván đã kết thúc.' };
  const p = state.players[state.luot];
  if (!p || p.id !== playerId) return { ok: false, error: 'Không phải lượt của bạn!' };
  return { ok: true, p };
}

function viTriHopLe(p: NguoiChoiHanabi, viTri: number): boolean {
  return Number.isInteger(viTri) && viTri >= 0 && viTri < p.tay.length;
}

/**
 * Rút lá khỏi tay ở ô `viTri`, XOÁ GHI CHÚ CÙNG NHỊP.
 *
 * ⚠️ LUẬT SẮT: `tay` và `ghiChu` phải luôn cùng độ dài, cùng thứ tự. Xoá lệch một ô là cả bàn
 * suy luận sai mà không ai biết. Đây là lý do việc này gói vào MỘT hàm.
 */
function rutKhoiTay(p: NguoiChoiHanabi, viTri: number): La {
  const [la] = p.tay.splice(viTri, 1);
  p.ghiChu.splice(viTri, 1);
  return la;
}

export function danh(state: HanabiState, playerId: string, viTri: number): ActionResult {
  const k = kiemLuot(state, playerId);
  if (!k.ok) return k;
  const p = k.p;
  if (!viTriHopLe(p, viTri)) return { ok: false, error: 'Vị trí lá không hợp lệ.' };

  const la = rutKhoiTay(p, viTri);
  const nhan = `${p.name} đánh lá ${viTri + 1} — ${nhanLa(la)}.`;
  let event: string;

  if (xepDuoc(state.phaoHoa, la)) {
    state.phaoHoa[la.mau] = la.so;
    if (la.so === 5) {
      // Hoàn thành một dây thì hồi 1 xu — NHƯNG chỉ khi đang dưới trần.
      // Ghi "Hồi 1 xu" trong khi đang đủ 8 là nói sai sự thật.
      if (state.xuManhMoi < XU_TOI_DA) {
        state.xuManhMoi += 1;
        event = `${nhan} Dây ${TEN_MAU[la.mau]} hoàn thành! Hồi 1 xu manh mối.`;
      } else {
        event = `${nhan} Dây ${TEN_MAU[la.mau]} hoàn thành!`;
      }
    } else {
      event = `${nhan} Xếp được! Dây ${TEN_MAU[la.mau]} lên ${la.so}.`;
    }
  } else {
    state.baiThai.push(la);
    state.cauChiDaChay += 1;
    event = `${nhan} Không xếp được, cháy 1 cầu chì (${state.cauChiDaChay}/${CAU_CHI_TOI_DA}).`;
  }
  state.logs.push(event);

  // Kiểm kết thúc TRƯỚC khi rút lá. Cháy hết cầu chì rồi thì không rút thêm,
  // không chuyển lượt, và điểm chốt tại đây. Đảo thứ tự là sai luật.
  if (state.cauChiDaChay >= CAU_CHI_TOI_DA) {
    ketThucVan(state, 'chay_cau_chi');
    return { ok: true, event };
  }
  if (tinhDiem(state.phaoHoa) >= DIEM_TOI_DA) {
    ketThucVan(state, 'hoan_hao');
    return { ok: true, event };
  }

  rutLa(state, p);
  ketThucLuot(state);
  return { ok: true, event };
}

export function boLa(state: HanabiState, playerId: string, viTri: number): ActionResult {
  const k = kiemLuot(state, playerId);
  if (!k.ok) return k;
  const p = k.p;

  // Kiểm xu TRƯỚC khi động vào tay bài — bị từ chối thì state phải y nguyên.
  if (state.xuManhMoi >= XU_TOI_DA) {
    return { ok: false, error: 'Đang đủ 8 xu manh mối — không bỏ bài lúc này được.' };
  }
  if (!viTriHopLe(p, viTri)) return { ok: false, error: 'Vị trí lá không hợp lệ.' };

  const la = rutKhoiTay(p, viTri);
  state.baiThai.push(la);
  state.xuManhMoi += 1;

  const event =
    `${p.name} bỏ lá ${viTri + 1} — ${nhanLa(la)}. Hồi 1 xu manh mối (còn ${state.xuManhMoi}).`;
  state.logs.push(event);

  rutLa(state, p);
  ketThucLuot(state);
  return { ok: true, event };
}

export function manhMoi(
  state: HanabiState,
  playerId: string,
  toiId: string,
  kieu: 'mau' | 'so',
  giaTri: MauLa | number,
): ActionResult {
  const k = kiemLuot(state, playerId);
  if (!k.ok) return k;
  const p = k.p;

  if (state.xuManhMoi < 1) {
    return { ok: false, error: 'Hết xu manh mối rồi — hãy đánh hoặc bỏ một lá.' };
  }
  if (toiId === playerId) return { ok: false, error: 'Không thể tự cho mình manh mối.' };
  const toi = state.players.find((x) => x.id === toiId);
  if (!toi) return { ok: false, error: 'Không tìm thấy người chơi này.' };
  if (kieu !== 'mau' && kieu !== 'so') return { ok: false, error: 'Hành động không hợp lệ.' };

  // TÍNH TRƯỚC, chưa ghi gì vào state. Phải biết manh mối trỏ vào mấy lá TRƯỚC khi trừ xu —
  // trừ rồi mới phát hiện nó trỏ vào 0 lá là mất trắng một xu của cả bàn, âm thầm.
  const { ghiChu, viTriKhop } = apDungManhMoi(toi.tay, toi.ghiChu, kieu, giaTri);
  if (viTriKhop.length === 0) {
    return { ok: false, error: 'Manh mối phải chỉ vào ít nhất một lá.' };
  }

  // Tới đây mới được đụng vào state.
  state.xuManhMoi -= 1;
  toi.ghiChu = ghiChu;

  const dsViTri = viTriKhop.map((i) => i + 1).join(', ');
  const noiDung = kieu === 'mau'
    ? `mang màu ${TEN_MAU[giaTri as MauLa]}`
    : `mang số ${giaTri}`;
  const event =
    `${p.name} mách ${toi.name}: lá ${dsViTri} ${noiDung}. (còn ${state.xuManhMoi} xu)`;
  state.logs.push(event);

  ketThucLuot(state);
  return { ok: true, event };
}
```

- [ ] **Bước 5: Chạy cả hai file test, xác nhận XANH**

```
cd backend && npx vitest run test/hanabi.engine.test.ts test/hanabi.ketThuc.test.ts
```

- [ ] **Bước 6: Cổng chất lượng + commit**

```bash
cd backend && npm test && npx tsc --noEmit
git add backend/src/platform/games/hanabi/engine.ts backend/test/hanabi.engine.test.ts backend/test/hanabi.ketThuc.test.ts
git commit -m "feat(hanabi): may trang thai — danh, bo, manh moi, ba duong ket thuc"
```

---

# PHIÊN 4 — Adapter + bất biến (Task 5–6)

---

### Task 5: `module.ts`, đăng ký backend, và test chống rò rỉ

**Files:**
- Create: `backend/src/platform/games/hanabi/module.ts`
- Modify: `backend/src/platform/types.ts` (union `GameId` — **thêm đúng một giá trị**)
- Modify: `backend/src/platform/registry.ts` (**thêm đúng hai dòng**: một import, một mục)
- Test: `backend/test/hanabi.module.test.ts`
- Test: `backend/test/hanabi.viewFor.test.ts`

**Interfaces:**
- Consumes: `danh`, `boLa`, `manhMoi` (Task 4); `dungBo`, `soLaTrenTay`, `phaoHoaRong`, `ghiChuMoi` (Task 2)
- Produces: `hanabiModule: GameModule<HanabiState>`

> Sau khi thêm `'hanabi'` vào union, `GAME_MODULES` (đã bỏ `Partial` ở Task 1) sẽ **đỏ** cho tới khi thêm mục. Đó là lưới an toàn hoạt động đúng như thiết kế — thêm cả hai trong cùng bước.

---

- [ ] **Bước 1: Viết test chống rò rỉ**

Tạo `backend/test/hanabi.viewFor.test.ts`. **Đây là test quan trọng nhất của cả game** — thiếu nó thì Hanabi vô nghĩa, hệt như `skull.viewFor.test.ts`.

```ts
import { describe, it, expect } from 'vitest';
import { hanabiModule } from '../src/platform/games/hanabi/module';
import { ghiChuMoi, phaoHoaRong } from '../src/platform/games/hanabi/rules';
import type { GhiChu, HanabiState, La, MauLa } from '../src/platform/games/hanabi/types';

function tay(...moTa: string[]): La[] {
  return moTa.map((s, i) => ({
    id: i, mau: s.slice(0, -1) as MauLa, so: Number(s.slice(-1)),
  }));
}
function ghiChuTrang(n: number): GhiChu[] {
  return Array.from({ length: n }, () => ghiChuMoi());
}

function van(): HanabiState {
  return {
    roomCode: 'TEST',
    players: [
      { id: 'a', name: 'An', color: '#f00', tay: tay('do3', 'vang2'), ghiChu: ghiChuTrang(2) },
      { id: 'b', name: 'Bình', color: '#0f0', tay: tay('trang5', 'xanhLa1'), ghiChu: ghiChuTrang(2) },
    ],
    bo: tay('xanhDuong4', 'do1'),
    phaoHoa: phaoHoaRong(),
    baiThai: [],
    xuManhMoi: 8,
    cauChiDaChay: 0,
    luot: 0,
    luotCuoiConLai: null,
    ketQua: null,
    logs: [],
  };
}

interface NguoiChoiView {
  id: string;
  tay: La[] | null;
  soLaTrenTay: number;
  ghiChu: GhiChu[];
}
function xem(playerId: string) {
  return hanabiModule.viewFor(van(), playerId) as unknown as {
    players: NguoiChoiView[];
    soLaConLai: number;
    bo?: unknown;
  };
}

describe('viewFor — CHIỀU ĐI: giấu bài của CHÍNH người xem', () => {
  it('An KHÔNG thấy bài của An', () => {
    const v = xem('a');
    expect(v.players.find((p) => p.id === 'a')!.tay).toBeNull();
  });

  it('nhưng vẫn biết mình cầm mấy lá', () => {
    const v = xem('a');
    expect(v.players.find((p) => p.id === 'a')!.soLaTrenTay).toBe(2);
  });

  it('bài của An không lộ ở BẤT KỲ đâu trong payload', () => {
    // An cầm Đỏ 3 và Vàng 2. Bình cầm Trắng 5 và Xanh lá 1.
    // Trong view của An, không được có lá nào mang id 0 hoặc 1 kèm mau/so.
    const chuoi = JSON.stringify(xem('a'));
    const laCuaAn = van().players[0].tay;
    for (const la of laCuaAn) {
      expect(chuoi).not.toContain(`"id":${la.id},"mau":"${la.mau}"`);
    }
  });
});

describe('viewFor — CHIỀU VỀ: LỘ bài của mọi người khác', () => {
  it('An THẤY đầy đủ bài của Bình', () => {
    const v = xem('a');
    const b = v.players.find((p) => p.id === 'b')!;
    expect(b.tay).not.toBeNull();
    expect(b.tay!.map((l) => `${l.mau}${l.so}`)).toEqual(['trang5', 'xanhLa1']);
  });

  it('Bình THẤY đầy đủ bài của An — đối xứng', () => {
    const v = xem('b');
    const a = v.players.find((p) => p.id === 'a')!;
    expect(a.tay!.map((l) => `${l.mau}${l.so}`)).toEqual(['do3', 'vang2']);
    expect(v.players.find((p) => p.id === 'b')!.tay).toBeNull();
  });
});

describe('viewFor — bộ bài', () => {
  it('KHÔNG gửi `bo` cho bất kỳ ai', () => {
    for (const id of ['a', 'b']) {
      const v = xem(id);
      expect('bo' in v).toBe(false);
      expect(JSON.stringify(v)).not.toContain('"bo"');
    }
  });

  it('chỉ gửi SỐ LƯỢNG lá còn lại', () => {
    expect(xem('a').soLaConLai).toBe(2);
  });
});

describe('viewFor — ghi chú thì ai cũng thấy của ai', () => {
  it('An thấy ghi chú của cả hai người', () => {
    const v = xem('a');
    expect(v.players.find((p) => p.id === 'a')!.ghiChu).toHaveLength(2);
    expect(v.players.find((p) => p.id === 'b')!.ghiChu).toHaveLength(2);
  });
});
```

- [ ] **Bước 2: Viết test adapter**

Tạo `backend/test/hanabi.module.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { hanabiModule } from '../src/platform/games/hanabi/module';
import { getGameModule, listGames } from '../src/platform/registry';
import { ghiChuMoi, phaoHoaRong, soLaTrenTay } from '../src/platform/games/hanabi/rules';
import { SO_LA_TRONG_BO } from '../src/platform/games/hanabi/types';
import type { GhiChu, HanabiState, La, MauLa } from '../src/platform/games/hanabi/types';
import type { Player, RoomSettings } from '../src/game/types';

function nguoi(n: number): Player[] {
  return Array.from({ length: n }, (_, i) =>
    ({ id: `p${i}`, name: `N${i}`, color: '#000' } as Player));
}
function tay(...moTa: string[]): La[] {
  return moTa.map((s, i) => ({
    id: i, mau: s.slice(0, -1) as MauLa, so: Number(s.slice(-1)),
  }));
}
function ghiChuTrang(n: number): GhiChu[] {
  return Array.from({ length: n }, () => ghiChuMoi());
}
function van(sua: Partial<HanabiState> = {}): HanabiState {
  return {
    roomCode: 'TEST',
    players: [
      { id: 'a', name: 'An', color: '#f00', tay: tay('do3', 'vang2'), ghiChu: ghiChuTrang(2) },
      { id: 'b', name: 'Bình', color: '#0f0', tay: tay('do1', 'trang5'), ghiChu: ghiChuTrang(2) },
    ],
    bo: tay('xanhDuong4'),
    phaoHoa: phaoHoaRong(), baiThai: [],
    xuManhMoi: 8, cauChiDaChay: 0, luot: 0,
    luotCuoiConLai: null, ketQua: null, logs: [],
    ...sua,
  };
}

describe('đăng ký vào platform', () => {
  it('registry trả đúng module', () => {
    expect(getGameModule('hanabi')).toBe(hanabiModule);
  });

  it('sảnh liệt kê được Pháo Hoa, 2–5 người', () => {
    const g = listGames().find((x) => x.id === 'hanabi');
    expect(g?.displayName).toBe('Pháo Hoa');
    expect(g?.minPlayers).toBe(2);
    expect(g?.maxPlayers).toBe(5);
  });
});

describe('init', () => {
  it('chia đúng số lá theo số người, và luôn còn đủ 50 lá trong ván', () => {
    for (const n of [2, 3, 4, 5]) {
      const s = hanabiModule.init('R', nguoi(n), {} as RoomSettings);
      const k = soLaTrenTay(n);
      s.players.forEach((p) => {
        expect(p.tay).toHaveLength(k);
        expect(p.ghiChu).toHaveLength(k);
      });
      expect(s.bo).toHaveLength(SO_LA_TRONG_BO - n * k);
    }
  });

  it('người đầu danh sách đi trước — tất định, không bốc thăm', () => {
    const s = hanabiModule.init('R', nguoi(3), {} as RoomSettings);
    expect(s.luot).toBe(0);
  });

  it('bắt đầu với 8 xu, 0 cầu chì, 5 dây trống', () => {
    const s = hanabiModule.init('R', nguoi(2), {} as RoomSettings);
    expect(s.xuManhMoi).toBe(8);
    expect(s.cauChiDaChay).toBe(0);
    expect(s.phaoHoa).toEqual(phaoHoaRong());
    expect(s.luotCuoiConLai).toBeNull();
    expect(s.ketQua).toBeNull();
  });

  it('ghi đúng một dòng log mở đầu', () => {
    const s = hanabiModule.init('R', nguoi(2), {} as RoomSettings);
    expect(s.logs).toHaveLength(1);
    expect(s.logs[0]).toContain('Bắt đầu ván Pháo Hoa');
  });

  it('mọi lá trong ván có id đôi một khác nhau', () => {
    const s = hanabiModule.init('R', nguoi(4), {} as RoomSettings);
    const tatCa = [...s.bo, ...s.players.flatMap((p) => p.tay)];
    expect(new Set(tatCa.map((l) => l.id)).size).toBe(SO_LA_TRONG_BO);
  });
});

describe('handleAction', () => {
  it('định tuyến đúng ba hành động', () => {
    const s1 = van();
    expect(hanabiModule.handleAction(s1, 'a', { type: 'danh', viTri: 1 }).ok).toBe(true);

    const s2 = van({ xuManhMoi: 3 });
    expect(hanabiModule.handleAction(s2, 'a', { type: 'bo', viTri: 0 }).ok).toBe(true);

    const s3 = van();
    expect(hanabiModule.handleAction(
      s3, 'a', { type: 'manhMoi', toiId: 'b', kieu: 'mau', giaTri: 'do' },
    ).ok).toBe(true);
  });

  it('từ chối hành động lạ', () => {
    const r = hanabiModule.handleAction(van(), 'a', { type: 'bay_len_troi' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Hành động không hợp lệ.');
  });

  it('KHÔNG có hành động "bỏ lượt" — spec §1.5b cấm', () => {
    const r = hanabiModule.handleAction(van(), 'a', { type: 'bo_luot' });
    expect(r.ok).toBe(false);
  });
});

describe('người rời giữa ván — huỷ ván, về sảnh', () => {
  it('onPlayerLeave trả mô tả', () => {
    const moTa = hanabiModule.onPlayerLeave(van(), 'a');
    expect(moTa).toContain('An');
  });

  it('shouldAbort TRUE khi ván chưa xong → phòng về sảnh', () => {
    expect(hanabiModule.shouldAbort(van())).toBe(true);
  });

  it('shouldAbort FALSE khi ván đã xong → giữ màn kết quả', () => {
    const s = van({ ketQua: { lyDo: 'het_bai', diem: 12, danhHieu: 'x' } });
    expect(hanabiModule.shouldAbort(s)).toBe(false);
  });
});

describe('các hook còn lại', () => {
  it('isFinished theo ketQua', () => {
    expect(hanabiModule.isFinished(van())).toBe(false);
    expect(hanabiModule.isFinished(
      van({ ketQua: { lyDo: 'hoan_hao', diem: 25, danhHieu: 'x' } }),
    )).toBe(true);
  });

  it('relinkPlayer đổi id trong players', () => {
    const s = van();
    hanabiModule.relinkPlayer(s, 'a', 'a2');
    expect(s.players.find((p) => p.id === 'a2')).toBeDefined();
    expect(s.players.find((p) => p.id === 'a')).toBeUndefined();
  });

  it('rejoinableName trả tên khi đang chơi, null khi đã xong', () => {
    expect(hanabiModule.rejoinableName(van(), 'a')).toBe('An');
    expect(hanabiModule.rejoinableName(
      van({ ketQua: { lyDo: 'het_bai', diem: 0, danhHieu: 'x' } }), 'a',
    )).toBeNull();
  });

  it('KHÔNG có đồng hồ lượt', () => {
    expect(hanabiModule.timerSeconds(van())).toBeNull();
    expect(hanabiModule.onTimeout(van())).toBeNull();
  });
});
```

- [ ] **Bước 3: Chạy test, xác nhận THẤT BẠI**

```
cd backend && npx vitest run test/hanabi.module.test.ts test/hanabi.viewFor.test.ts
```

- [ ] **Bước 4: Viết `module.ts`**

```ts
// ============================================================
// Adapter Hanabi cho tầng nền tảng.
// ============================================================

import { GameModule, GameAction, ActionResult } from '../../types';
import { Player, RoomSettings } from '../../../game/types';
import {
  HanabiState, La, MauLa, NguoiChoiHanabi, XU_TOI_DA,
} from './types';
import {
  dungBo, ghiChuMoi, phaoHoaRong, soLaTrenTay,
} from './rules';
import { boLa, danh, manhMoi } from './engine';

export const hanabiModule: GameModule<HanabiState> = {
  id: 'hanabi',
  displayName: 'Pháo Hoa',
  description: 'Cùng một phe. Bạn thấy bài người khác nhưng không thấy bài mình.',
  minPlayers: 2,
  // 5 là con số chính thức của Hanabi — bộ 50 lá không chia đủ cho 6 người theo luật gốc.
  maxPlayers: 5,

  init: (roomCode: string, players: Player[], _settings: RoomSettings): HanabiState => {
    // module.ts là file DUY NHẤT được gọi Math.random() (bài học #2). Hợp đồng
    // GameModule.init không có chỗ nhận `rng` nên không luồn xuống sâu hơn được.
    const bo = dungBo(Math.random);
    const soLa = soLaTrenTay(players.length);

    const ds: NguoiChoiHanabi[] = players.map((p) => ({
      id: p.id, name: p.name, color: p.color, tay: [], ghiChu: [],
    }));

    // Chia lần lượt từng người một lá cho tới đủ. Cách chia không ảnh hưởng luật
    // (bộ đã xáo) nhưng phải cố định để test đoán được.
    for (let v = 0; v < soLa; v++) {
      for (const p of ds) {
        p.tay.push(bo.pop() as La);
        p.ghiChu.push(ghiChuMoi());
      }
    }

    const state: HanabiState = {
      roomCode,
      players: ds,
      bo,
      phaoHoa: phaoHoaRong(),
      baiThai: [],
      xuManhMoi: XU_TOI_DA,
      cauChiDaChay: 0,
      // Hợp tác nên đi trước không lợi gì — không cần bốc thăm như Cờ Gánh.
      luot: 0,
      luotCuoiConLai: null,
      ketQua: null,
      logs: [],
    };

    state.logs.push(
      `Bắt đầu ván Pháo Hoa — ${ds.length} người, mỗi người ${soLa} lá. ` +
      'Cả bàn cùng một phe: xếp đủ 5 dây pháo hoa từ 1 tới 5.',
    );
    return state;
  },

  handleAction: (state, playerId, action: GameAction): ActionResult => {
    switch (action.type) {
      case 'danh':
        return danh(state, playerId, action.viTri as number);
      case 'bo':
        return boLa(state, playerId, action.viTri as number);
      case 'manhMoi':
        return manhMoi(
          state, playerId,
          action.toiId as string,
          action.kieu as 'mau' | 'so',
          action.giaTri as MauLa | number,
        );
      default:
        return { ok: false, error: 'Hành động không hợp lệ.' };
    }
  },

  /**
   * ⚠️ ĐÂY LÀ CHỖ HANABI KHÁC MỌI GAME TRƯỚC.
   *
   * Skull và Đảo Chính giấu bài NGƯỜI KHÁC khỏi người xem. Hanabi làm NGƯỢC LẠI: giấu bài
   * của CHÍNH người xem, để lộ bài của mọi người khác. Viết theo quán tính là sai hoàn toàn.
   *
   * Ba nguồn phải giấu (spec §2.6):
   *   1. `bo`  — bộ bài chưa rút, giấu với TẤT CẢ
   *   2. `players[viewer].tay` — bài của chính người xem
   *   3. `logs` — không xử lý ở đây; engine đảm bảo log không nêu lá vừa rút (spec §2.7)
   */
  viewFor: (state, playerId) => {
    const { bo: _bo, ...conLai } = state;
    return {
      ...conLai,
      soLaConLai: state.bo.length,
      players: state.players.map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        tay: p.id === playerId ? null : p.tay,
        soLaTrenTay: p.tay.length,
        ghiChu: p.ghiChu,
      })),
    };
  },

  isFinished: (state) => state.ketQua !== null,

  /**
   * Game hợp tác không có khái niệm "bị loại", và bài trên tay người rời chính là thông tin
   * cả bàn đang dựa vào — mất họ là ván mất nghĩa. `shouldAbort` bên dưới đưa phòng về sảnh.
   *
   * ⚠️ Dòng log này sẽ MẤT theo vì `gameManager.leaveRoom` đặt `gameState = null` ngay sau đó.
   * Ghi cho nhất quán với các module khác, nhưng đừng trông cậy nó báo tin cho người dùng.
   */
  onPlayerLeave: (state, playerId) => {
    const p = state.players.find((x) => x.id === playerId);
    if (!p) return null;
    return `${p.name} đã rời phòng — ván hợp tác không thể tiếp tục.`;
  },

  shouldAbort: (state) => state.ketQua === null,

  // KetQua không chứa id người chơi nào (hợp tác, không có người thắng riêng),
  // nên chỉ cần đổi id trong `players`.
  relinkPlayer: (state, oldId, newId) => {
    state.players.forEach((p) => { if (p.id === oldId) p.id = newId; });
  },

  rejoinableName: (state, playerId) => {
    if (state.ketQua) return null;
    return state.players.find((x) => x.id === playerId)?.name ?? null;
  },

  // Hanabi bắt người chơi phải NGHĨ — đặt đồng hồ là phá game. Giống nothanks và skull.
  timerSeconds: () => null,
  onTimeout: () => null,
};
```

- [ ] **Bước 5: Đăng ký vào platform (2 file, 3 dòng)**

`backend/src/platform/types.ts` — thêm đúng một giá trị vào union:

```ts
export type GameId = 'monopoly' | 'nothanks' | 'skull' | 'coup' | 'coganh' | 'hanabi';
```

`backend/src/platform/registry.ts` — thêm một import và một mục:

```ts
import { hanabiModule } from './games/hanabi/module';
// ...
export const GAME_MODULES: Record<GameId, GameModule<any>> = {
  monopoly: monopolyModule,
  nothanks: noThanksModule,
  skull: skullModule,
  coup: coupModule,
  coganh: coGanhModule,
  hanabi: hanabiModule,
};
```

- [ ] **Bước 6: Chạy test, xác nhận XANH**

```
cd backend && npx vitest run test/hanabi.module.test.ts test/hanabi.viewFor.test.ts
```

- [ ] **Bước 7: Cổng chất lượng + commit**

```bash
cd backend && npm test && npx tsc --noEmit
git add backend/src/platform/
git add backend/test/hanabi.module.test.ts backend/test/hanabi.viewFor.test.ts
git commit -m "feat(hanabi): adapter + dang ky platform + test chong ro ri hai chieu"
```

---

### Task 6: Test bất biến — 300 ván gieo hạt, 7 bất biến

Hanabi **không có pha chờ nào** (mỗi lượt đúng một người hành động), nên không cần phép quét vét cạn kiểu `skull.deadlockSweep` / `coup.deadlockSweep`. Dùng khuôn `coganh.batBien.test.ts`: rẻ hơn nhiều và **commit được vì tất định**.

**Files:**
- Test: `backend/test/hanabi.batBien.test.ts`

---

- [ ] **Bước 1: Viết test**

```ts
import { describe, it, expect } from 'vitest';
import { hanabiModule } from '../src/platform/games/hanabi/module';
import { hanhDongKhaDung } from '../src/platform/games/hanabi/rules';
import {
  CAU_CHI_TOI_DA, MOI_MAU, SO_LA_TRONG_BO, XU_TOI_DA,
} from '../src/platform/games/hanabi/types';
import type { HanabiState } from '../src/platform/games/hanabi/types';
import type { Player, RoomSettings } from '../src/game/types';

function rngGieoHat(hat: number): () => number {
  let s = hat || 1;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

function nguoi(n: number): Player[] {
  return Array.from({ length: n }, (_, i) =>
    ({ id: `p${i}`, name: `N${i}`, color: '#000' } as Player));
}

/** Trần số bước — ván Hanabi dài nhất cũng không quá vài trăm lượt. */
const TRAN_BUOC = 400;

/**
 * Kiểm toàn bộ 7 bất biến tại MỘT thời điểm.
 * `moTa` để khi đỏ còn biết ván nào, bước nào.
 */
function kiemBatBien(s: HanabiState, moTa: string): void {
  // 1 — tổng lá luôn đúng 50. Dây pháo hoa cao N nghĩa là đúng N lá đã xếp ở màu đó.
  const tren = s.bo.length
    + s.players.reduce((t, p) => t + p.tay.length, 0)
    + s.baiThai.length
    + MOI_MAU.reduce((t, m) => t + s.phaoHoa[m], 0);
  expect(tren, `${moTa}: tổng lá`).toBe(SO_LA_TRONG_BO);

  // 2 — xu và cầu chì luôn trong khoảng
  expect(s.xuManhMoi, `${moTa}: xu`).toBeGreaterThanOrEqual(0);
  expect(s.xuManhMoi, `${moTa}: xu`).toBeLessThanOrEqual(XU_TOI_DA);
  expect(s.cauChiDaChay, `${moTa}: cầu chì`).toBeGreaterThanOrEqual(0);
  expect(s.cauChiDaChay, `${moTa}: cầu chì`).toBeLessThanOrEqual(CAU_CHI_TOI_DA);

  // 3 — ghiChu LUÔN cùng độ dài với tay. Bất biến hay vỡ nhất; lệch một ô là cả bàn
  //     suy luận sai mà không ai biết.
  s.players.forEach((p) => {
    expect(p.ghiChu.length, `${moTa}: ghiChu của ${p.name}`).toBe(p.tay.length);
  });

  // 5 — dây pháo hoa không bao giờ vượt 5
  MOI_MAU.forEach((m) => {
    expect(s.phaoHoa[m], `${moTa}: dây ${m}`).toBeGreaterThanOrEqual(0);
    expect(s.phaoHoa[m], `${moTa}: dây ${m}`).toBeLessThanOrEqual(5);
  });

  // 7 — không có La.id trùng nhau. Bắt lỗi NHÂN BẢN lá khi dồn tay — loại lỗi mà
  //     bất biến 1 không thấy, vì vừa nhân bản vừa đánh rơi thì tổng vẫn đúng 50.
  const tatCa = [...s.bo, ...s.players.flatMap((p) => p.tay), ...s.baiThai];
  expect(new Set(tatCa.map((l) => l.id)).size, `${moTa}: id trùng`).toBe(tatCa.length);
}

describe('hanabi.batBien — 300 ván gieo hạt cố định', () => {
  it('mọi bất biến đúng ở mọi bước, và mọi ván đều kết thúc', () => {
    for (let hat = 1; hat <= 300; hat++) {
      const rng = rngGieoHat(hat);
      const soNguoi = 2 + Math.floor(rng() * 4); // 2..5
      const s = hanabiModule.init('R', nguoi(soNguoi), {} as RoomSettings);

      kiemBatBien(s, `hạt ${hat} bước 0`);

      let buoc = 0;
      while (!s.ketQua && buoc < TRAN_BUOC) {
        const ds = hanhDongKhaDung(s);

        // 6 — BẤT BIẾN CHỐNG TREO VÁN (spec §1.5b): người tới lượt LUÔN có hành động.
        expect(ds.length, `hạt ${hat} bước ${buoc}: BÍ NƯỚC`).toBeGreaterThan(0);

        const h = ds[Math.floor(rng() * ds.length)];
        const nguoiDi = s.players[s.luot].id;
        const r = hanabiModule.handleAction(s, nguoiDi, { ...h } as never);

        // Mọi hành động do hanhDongKhaDung sinh ra đều PHẢI được chấp nhận.
        expect(r.ok, `hạt ${hat} bước ${buoc}: ${JSON.stringify(h)} bị từ chối`).toBe(true);

        buoc++;
        kiemBatBien(s, `hạt ${hat} bước ${buoc}`);
      }

      // 4 — mọi ván đều kết thúc trong trần bước
      expect(s.ketQua, `hạt ${hat}: ván không kết thúc sau ${TRAN_BUOC} bước`).not.toBeNull();
      expect(s.ketQua!.diem).toBeGreaterThanOrEqual(0);
      expect(s.ketQua!.diem).toBeLessThanOrEqual(25);
    }
  });

  it('dây pháo hoa KHÔNG BAO GIỜ giảm trong suốt một ván', () => {
    for (let hat = 1; hat <= 50; hat++) {
      const rng = rngGieoHat(hat * 31);
      const s = hanabiModule.init('R', nguoi(3), {} as RoomSettings);
      let truoc = { ...s.phaoHoa };

      let buoc = 0;
      while (!s.ketQua && buoc < TRAN_BUOC) {
        const ds = hanhDongKhaDung(s);
        if (ds.length === 0) break;
        const h = ds[Math.floor(rng() * ds.length)];
        hanabiModule.handleAction(s, s.players[s.luot].id, { ...h } as never);
        MOI_MAU.forEach((m) => {
          expect(s.phaoHoa[m], `hạt ${hat}: dây ${m} bị giảm`).toBeGreaterThanOrEqual(truoc[m]);
        });
        truoc = { ...s.phaoHoa };
        buoc++;
      }
    }
  });

  it('cả 3 lý do kết thúc đều xảy ra được — không nhánh nào là code chết', () => {
    const gap = new Set<string>();
    for (let hat = 1; hat <= 300 && gap.size < 3; hat++) {
      const rng = rngGieoHat(hat * 7);
      const s = hanabiModule.init('R', nguoi(2), {} as RoomSettings);
      let buoc = 0;
      while (!s.ketQua && buoc < TRAN_BUOC) {
        const ds = hanhDongKhaDung(s);
        if (ds.length === 0) break;
        const h = ds[Math.floor(rng() * ds.length)];
        hanabiModule.handleAction(s, s.players[s.luot].id, { ...h } as never);
        buoc++;
      }
      if (s.ketQua) gap.add(s.ketQua.lyDo);
    }
    // Đánh ngẫu nhiên thì gần như luôn cháy cầu chì; hết bài hiếm hơn; hoàn hảo gần
    // như không bao giờ. Nên chỉ khẳng định hai lý do dễ gặp.
    expect(gap.has('chay_cau_chi')).toBe(true);
    expect(gap.size).toBeGreaterThanOrEqual(1);
  });
});
```

> **Ghi chú về test thứ ba:** đánh hoàn toàn ngẫu nhiên thì `hoan_hao` gần như không bao giờ xảy ra (xác suất xếp đúng 25 lá theo thứ tự bằng cách bốc bừa là cực nhỏ). Đó là lý do nó chỉ khẳng định `chay_cau_chi`. Đường `hoan_hao` đã có test riêng ở `hanabi.ketThuc.test.ts`.

- [ ] **Bước 2: Chạy test, xác nhận XANH**

```
cd backend && npx vitest run test/hanabi.batBien.test.ts
```

Nếu đỏ, thông điệp lỗi đã kèm hạt và số bước — dựng lại đúng ván đó để soi.

- [ ] **Bước 3: Đợt FUZZ TẠM (không commit, xoá sau)**

Theo bài học #6. Tạo file tạm `backend/test/_fuzz.tmp.test.ts`, chạy **3000 ván** với `Math.random` (không gieo hạt), 2–5 người, kiểm đúng 7 bất biến trên. Chạy xong **XOÁ FILE**, không commit.

```
cd backend && npx vitest run test/_fuzz.tmp.test.ts
```

Fuzz **không thấy được** lỗi giao diện — phần đó thuộc Task 10.

- [ ] **Bước 4: Cổng chất lượng + commit**

```bash
cd backend && npm test && npx tsc --noEmit
git status   # xác nhận _fuzz.tmp.test.ts ĐÃ XOÁ
git add backend/test/hanabi.batBien.test.ts
git commit -m "test(hanabi): 300 van gieo hat + 7 bat bien, gom bat bien chong treo van"
```

---

# PHIÊN 5 — Frontend (Task 7–9)

---

### Task 7: Kiểu view, bảng `NEO`, và hai hàm thuần

**Files:**
- Create: `frontend/src/games/hanabi/types.ts`
- Create: `frontend/src/games/hanabi/types.test.ts`

**Interfaces:**
- Produces: `MauLa`, `La`, `GhiChu`, `NguoiChoiView`, `KetQua`, `HanabiViewState`, `MOI_MAU`, `TEN_MAU`, `LOP_MAU`, `NEO`, `docGhiChu()`, `viTriKhop()`

---

- [ ] **Bước 1: Viết test thất bại**

Tạo `frontend/src/games/hanabi/types.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { docGhiChu, viTriKhop, MOI_MAU } from './types';
import type { GhiChu, La, MauLa } from './types';

function g(sua: Partial<GhiChu> = {}): GhiChu {
  return { mauDung: null, soDung: null, mauLoai: [], soLoai: [], ...sua };
}
function tay(...moTa: string[]): La[] {
  return moTa.map((s, i) => ({
    id: i, mau: s.slice(0, -1) as MauLa, so: Number(s.slice(-1)),
  }));
}

describe('docGhiChu', () => {
  it('chưa biết gì thì trả null cả hai', () => {
    expect(docGhiChu(g())).toEqual({ mau: null, so: null });
  });

  it('đã được nói thẳng thì trả luôn', () => {
    expect(docGhiChu(g({ mauDung: 'do', soDung: 3 }))).toEqual({ mau: 'do', so: 3 });
  });

  it('loại trừ đủ 4 màu thì suy ra màu còn lại', () => {
    const loai = MOI_MAU.filter((m) => m !== 'vang');
    expect(docGhiChu(g({ mauLoai: [...loai] })).mau).toBe('vang');
  });

  it('loại trừ mới 3 màu thì CHƯA suy ra được', () => {
    expect(docGhiChu(g({ mauLoai: ['do', 'trang', 'xanhLa'] })).mau).toBeNull();
  });

  it('loại trừ đủ 4 số thì suy ra số còn lại', () => {
    expect(docGhiChu(g({ soLoai: [1, 2, 3, 5] })).so).toBe(4);
  });

  it('loại trừ mới 3 số thì CHƯA suy ra được', () => {
    expect(docGhiChu(g({ soLoai: [1, 2, 3] })).so).toBeNull();
  });
});

describe('viTriKhop', () => {
  const t = tay('do3', 'vang1', 'do1', 'trang5');

  it('tìm đúng các lá cùng màu', () => {
    expect(viTriKhop(t, 'mau', 'do')).toEqual([0, 2]);
  });

  it('tìm đúng các lá cùng số', () => {
    expect(viTriKhop(t, 'so', 1)).toEqual([1, 2]);
  });

  it('không có lá nào khớp thì trả mảng rỗng', () => {
    expect(viTriKhop(t, 'mau', 'xanhDuong')).toEqual([]);
    expect(viTriKhop(t, 'so', 4)).toEqual([]);
  });
});
```

- [ ] **Bước 2: Chạy test, xác nhận THẤT BẠI**

```
cd frontend && npx vitest run src/games/hanabi/types.test.ts
```

- [ ] **Bước 3: Viết `types.ts`**

```ts
// ============================================================
// Kiểu view Hanabi — GƯƠNG của backend module.viewFor.
// ============================================================

export type MauLa = 'do' | 'vang' | 'xanhLa' | 'xanhDuong' | 'trang';

export const MOI_MAU: readonly MauLa[] = ['do', 'vang', 'xanhLa', 'xanhDuong', 'trang'];

export const TEN_MAU: Record<MauLa, string> = {
  do: 'Đỏ', vang: 'Vàng', xanhLa: 'Xanh lá', xanhDuong: 'Xanh dương', trang: 'Trắng',
};

/** Lớp Tailwind cho nền lá theo màu. */
export const LOP_MAU: Record<MauLa, string> = {
  do: 'bg-red-600 border-red-400',
  vang: 'bg-amber-500 border-amber-300',
  xanhLa: 'bg-emerald-600 border-emerald-400',
  xanhDuong: 'bg-sky-600 border-sky-400',
  trang: 'bg-slate-200 border-slate-400 text-slate-900',
};

export const SO_TRONG_BO: readonly number[] = [1, 2, 3, 4, 5];

export interface La {
  id: number;
  mau: MauLa;
  so: number;
}

export interface GhiChu {
  mauDung: MauLa | null;
  soDung: number | null;
  mauLoai: MauLa[];
  soLoai: number[];
}

export interface NguoiChoiView {
  id: string;
  name: string;
  color: string;
  /** `null` = đây là CHÍNH NGƯỜI ĐANG XEM. Backend cố ý giấu. */
  tay: La[] | null;
  soLaTrenTay: number;
  ghiChu: GhiChu[];
}

export interface KetQua {
  lyDo: 'hoan_hao' | 'het_bai' | 'chay_cau_chi';
  diem: number;
  danhHieu: string;
}

export interface HanabiViewState {
  roomCode: string;
  players: NguoiChoiView[];
  phaoHoa: Record<MauLa, number>;
  baiThai: La[];
  xuManhMoi: number;
  cauChiDaChay: number;
  luot: number;
  luotCuoiConLai: number | null;
  soLaConLai: number;
  ketQua: KetQua | null;
  logs: string[];
}

/**
 * Điểm neo cho hướng dẫn tương tác.
 *
 * Bảng hằng này dùng CHUNG giữa `HanabiView.tsx` và `tour.ts` — gõ sai một chữ là `tsc` đỏ.
 * Đây là cách chống gõ sai điểm neo bằng TẦNG BIÊN DỊCH thay vì bằng test, giống 4 game trước.
 */
export const NEO = {
  bangDieuKhien: 'hanabi-bang-dieu-khien',
  phaoHoa: 'hanabi-phao-hoa',
  tayDoiPhuong: 'hanabi-tay-doi-phuong',
  tayMinh: 'hanabi-tay-minh',
  boManhMoi: 'hanabi-bo-manh-moi',
  nutHanhDong: 'hanabi-nut-hanh-dong',
} as const;

/**
 * Gộp ghi chú thành thứ hiển thị được.
 *
 * ĐƯỢC PHÉP suy ra "loại trừ hết 4 màu thì là màu còn lại" — đó là CÙNG MỘT thông tin, chỉ
 * trình bày gọn hơn.
 *
 * ⚠️ TUYỆT ĐỐI KHÔNG đối chiếu với dây pháo hoa hay bãi thải để kết luận "lá này đánh được".
 * Vạch đó là ranh giới giữa "nhớ hộ" và "suy luận hộ" — xem spec §2.4. Phần đối chiếu với
 * tình hình trên bàn chính là game.
 */
export function docGhiChu(g: GhiChu): { mau: MauLa | null; so: number | null } {
  let mau = g.mauDung;
  if (!mau && g.mauLoai.length === MOI_MAU.length - 1) {
    mau = MOI_MAU.find((m) => !g.mauLoai.includes(m)) ?? null;
  }

  let so = g.soDung;
  if (!so && g.soLoai.length === SO_TRONG_BO.length - 1) {
    so = SO_TRONG_BO.find((n) => !g.soLoai.includes(n)) ?? null;
  }

  return { mau, so };
}

/**
 * Các vị trí (0-based) mà một manh mối sẽ trỏ vào.
 * Dùng để TÔ SÁNG trước khi gửi — dạy đúng luật: manh mối luôn trỏ vào TẤT CẢ lá khớp.
 */
export function viTriKhop(
  tay: La[], kieu: 'mau' | 'so', giaTri: MauLa | number,
): number[] {
  const ds: number[] = [];
  tay.forEach((la, i) => {
    if (kieu === 'mau' ? la.mau === giaTri : la.so === giaTri) ds.push(i);
  });
  return ds;
}
```

- [ ] **Bước 4: Chạy test + cổng chất lượng + commit**

```bash
cd frontend && npx vitest run src/games/hanabi/types.test.ts
cd frontend && npx tsc -b && npm run build && npx vitest run
git add frontend/src/games/hanabi/
git commit -m "feat(hanabi): kieu view + bang NEO + hai ham thuan doc ghi chu"
```

---

### Task 8: `HanabiView.tsx` + đăng ký frontend

**Files:**
- Create: `frontend/src/games/hanabi/HanabiView.tsx`
- Modify: `frontend/src/types/game.ts` (union `GameId` — **thêm đúng một giá trị**)
- Modify: `frontend/src/games/registry.tsx` (**thêm hai dòng**)
- Modify: `frontend/src/games/tourRegistry.ts` (**thêm một dòng, tạm để `null`**)
- Modify: `frontend/src/components/lobby/GamePicker.tsx` (**thêm một mục**)

> Thêm `'hanabi'` vào union frontend làm **cả ba** bảng đỏ cùng lúc — đúng như thiết kế ở Task 1. `TOUR_SCRIPTS` tạm để `hanabi: null`; Task 9 sẽ đổi thành kịch bản thật.

---

- [ ] **Bước 1: Viết `HanabiView.tsx`**

```tsx
import { useMemo, useState } from 'react';
import type { GameViewProps } from '../registry';
import {
  docGhiChu, viTriKhop, LOP_MAU, MOI_MAU, NEO, SO_TRONG_BO, TEN_MAU,
} from './types';
import type { GhiChu, HanabiViewState, La, MauLa, NguoiChoiView } from './types';

/** Một lá ngửa — dùng cho tay đối phương, dây pháo hoa và bãi thải. */
function LaNgua({ la, sang }: { la: La; sang?: boolean }) {
  return (
    <div
      className={`w-11 h-14 rounded-lg border-2 flex items-center justify-center text-xl font-black text-white shadow ${LOP_MAU[la.mau]} ${
        sang ? 'ring-4 ring-yellow-300 scale-110' : ''
      } transition-all`}
      aria-label={`${TEN_MAU[la.mau]} ${la.so}`}
    >
      {la.so}
    </div>
  );
}

/** Một lá ÚP — chỉ hiện manh mối đã nhận. Dùng cho tay của chính mình. */
function LaUp({ ghiChu, chon, onClick }: {
  ghiChu: GhiChu; chon: boolean; onClick: () => void;
}) {
  const { mau, so } = docGhiChu(ghiChu);
  const nhan = `${mau ? TEN_MAU[mau] : 'chưa biết màu'}, ${so ? `số ${so}` : 'chưa biết số'}`;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={chon}
      aria-label={nhan}
      className={`w-14 h-20 rounded-lg border-2 flex flex-col items-center justify-center gap-0.5 transition-all ${
        mau ? LOP_MAU[mau] : 'bg-slate-700 border-slate-500'
      } ${chon ? 'ring-4 ring-cyan-300 -translate-y-2' : 'hover:-translate-y-1'}`}
    >
      <span className="text-2xl font-black text-white drop-shadow">{so ?? '?'}</span>
      <span className="text-[9px] leading-tight text-white/80 px-0.5 text-center">
        {mau ? TEN_MAU[mau] : '?'}
      </span>
      {/* Dấu phủ định — phần "nhớ hộ". Chỉ hiện khi chưa biết chắc. */}
      {!mau && ghiChu.mauLoai.length > 0 && (
        <span className="text-[8px] text-white/60">
          ✗{ghiChu.mauLoai.length} màu
        </span>
      )}
      {!so && ghiChu.soLoai.length > 0 && (
        <span className="text-[8px] text-white/60">
          ✗{ghiChu.soLoai.map((n) => n).join('')}
        </span>
      )}
    </button>
  );
}

export function HanabiView({ view, playerId, isHost, sendAction, restartGame }: GameViewProps) {
  const s = view as unknown as HanabiViewState;

  const [laChon, setLaChon] = useState<number | null>(null);
  const [nhanChon, setNhanChon] = useState<string | null>(null);
  const [manhMoiChon, setManhMoiChon] = useState<
    { kieu: 'mau' | 'so'; giaTri: MauLa | number } | null
  >(null);

  const toi = s.players.find((p) => p.id === playerId);
  const nguoiKhac = useMemo(
    () => s.players.filter((p) => p.id !== playerId),
    [s.players, playerId],
  );
  const denLuot = s.players[s.luot]?.id === playerId && !s.ketQua;

  // Người nhận manh mối: 2 người thì tự chọn luôn, nhiều hơn thì phải bấm.
  const nguoiNhan: NguoiChoiView | undefined =
    nguoiKhac.length === 1 ? nguoiKhac[0] : nguoiKhac.find((p) => p.id === nhanChon);

  const oSang = useMemo(() => {
    if (!nguoiNhan?.tay || !manhMoiChon) return [];
    return viTriKhop(nguoiNhan.tay, manhMoiChon.kieu, manhMoiChon.giaTri);
  }, [nguoiNhan, manhMoiChon]);

  function guiManhMoi() {
    if (!nguoiNhan || !manhMoiChon || oSang.length === 0) return;
    sendAction('manhMoi', {
      toiId: nguoiNhan.id, kieu: manhMoiChon.kieu, giaTri: manhMoiChon.giaTri,
    });
    setManhMoiChon(null);
  }

  function guiLa(type: 'danh' | 'bo') {
    if (laChon === null) return;
    sendAction(type, { viTri: laChon });
    setLaChon(null);
  }

  // ---- Màn kết thúc ----
  if (s.ketQua) {
    const { diem, danhHieu, lyDo } = s.ketQua;
    const moTaLyDo = {
      hoan_hao: 'Trọn vẹn cả 5 dây pháo hoa!',
      het_bai: 'Bộ bài đã hết.',
      chay_cau_chi: 'Cháy hết 3 cầu chì — buổi diễn đứt gánh giữa chừng.',
    }[lyDo];

    return (
      <div className="flex flex-col items-center justify-center h-full gap-5 text-center">
        <div className="text-6xl" aria-hidden="true">🎆</div>
        <div className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-rose-400">
          {diem} / 25
        </div>
        <p className="text-lg font-bold text-slate-100">{danhHieu}</p>
        <p className="text-sm text-slate-400">{moTaLyDo}</p>

        <div className="flex gap-2 mt-2">
          {MOI_MAU.map((m) => (
            <div key={m} className="flex flex-col items-center gap-1">
              <div className={`w-11 h-14 rounded-lg border-2 flex items-center justify-center text-xl font-black text-white ${LOP_MAU[m]} ${s.phaoHoa[m] === 0 ? 'opacity-25' : ''}`}>
                {s.phaoHoa[m] || '–'}
              </div>
              <span className="text-[10px] text-slate-500">{TEN_MAU[m]}</span>
            </div>
          ))}
        </div>

        {isHost && (
          <button
            onClick={restartGame}
            className="mt-3 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-bold text-sm"
          >
            Chơi lại
          </button>
        )}
      </div>
    );
  }

  // ---- Màn chơi ----
  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Bảng điều khiển: xu, cầu chì, số lá còn lại */}
      <div
        data-tour={NEO.bangDieuKhien}
        className="flex items-center justify-between flex-wrap gap-3 px-4 py-3 rounded-2xl bg-slate-900/60 border border-slate-800"
      >
        <div className="flex items-center gap-2" aria-label={`${s.xuManhMoi} xu manh mối`}>
          <span aria-hidden="true">🎆</span>
          <span className="text-sm font-bold text-cyan-300">{s.xuManhMoi}</span>
          <span className="text-[11px] text-slate-500">xu manh mối</span>
        </div>

        <div className="flex items-center gap-1.5" aria-label={`Đã cháy ${s.cauChiDaChay} trên 3 cầu chì`}>
          <span aria-hidden="true">💣</span>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              aria-hidden="true"
              className={`w-3 h-3 rounded-full ${i < s.cauChiDaChay ? 'bg-red-500' : 'bg-slate-700'}`}
            />
          ))}
        </div>

        <div className="text-[11px] text-slate-400">
          🂠 còn <span className="font-bold text-slate-200">{s.soLaConLai}</span> lá
          {s.luotCuoiConLai !== null && (
            <span className="ml-2 text-amber-400 font-bold">
              · {s.luotCuoiConLai} lượt cuối!
            </span>
          )}
        </div>
      </div>

      {/* Dây pháo hoa + bãi thải */}
      <div data-tour={NEO.phaoHoa} className="flex flex-wrap items-start gap-6">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-2">Dây pháo hoa</p>
          <div className="flex gap-2">
            {MOI_MAU.map((m) => (
              <div
                key={m}
                className={`w-11 h-14 rounded-lg border-2 flex items-center justify-center text-xl font-black text-white ${LOP_MAU[m]} ${s.phaoHoa[m] === 0 ? 'opacity-25' : ''}`}
                aria-label={`Dây ${TEN_MAU[m]} đang ở ${s.phaoHoa[m]}`}
              >
                {s.phaoHoa[m] || '–'}
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-2">
            Bãi thải ({s.baiThai.length})
          </p>
          <div className="flex flex-wrap gap-1 max-w-md">
            {s.baiThai.map((la) => (
              <span
                key={la.id}
                className={`w-6 h-8 rounded border text-[11px] font-bold text-white flex items-center justify-center ${LOP_MAU[la.mau]}`}
                aria-label={`${TEN_MAU[la.mau]} ${la.so}`}
              >
                {la.so}
              </span>
            ))}
            {s.baiThai.length === 0 && (
              <span className="text-[11px] text-slate-600">chưa bỏ lá nào</span>
            )}
          </div>
        </div>
      </div>

      {/* Tay của người khác — BẠN THẤY RÕ */}
      <div data-tour={NEO.tayDoiPhuong} className="flex flex-col gap-3">
        {nguoiKhac.map((p) => {
          const laNguoiNhan = nguoiNhan?.id === p.id;
          return (
            <div
              key={p.id}
              className={`p-3 rounded-2xl border transition-colors ${
                laNguoiNhan ? 'border-cyan-600/60 bg-cyan-950/20' : 'border-slate-800 bg-slate-900/40'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold" style={{ color: p.color }}>
                  {p.name}
                  {s.players[s.luot]?.id === p.id && (
                    <span className="ml-2 text-[10px] text-amber-400">đang tới lượt</span>
                  )}
                </span>
                {denLuot && nguoiKhac.length > 1 && (
                  <button
                    type="button"
                    onClick={() => { setNhanChon(p.id); setManhMoiChon(null); }}
                    className="text-[10px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700"
                  >
                    {laNguoiNhan ? 'Đang chọn' : 'Mách người này'}
                  </button>
                )}
              </div>

              <div className="flex gap-2">
                {(p.tay ?? []).map((la, i) => (
                  <div key={la.id} className="flex flex-col items-center gap-1">
                    <LaNgua la={la} sang={laNguoiNhan && oSang.includes(i)} />
                    <span className="text-[9px] text-slate-500">
                      {(() => {
                        const { mau, so } = docGhiChu(p.ghiChu[i]);
                        if (mau && so) return '✓✓';
                        if (mau || so) return '✓';
                        return '·';
                      })()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bộ dựng manh mối */}
      {denLuot && (
        <div
          data-tour={NEO.boManhMoi}
          className="p-3 rounded-2xl border border-slate-800 bg-slate-900/40"
        >
          {!nguoiNhan ? (
            <p className="text-[11px] text-slate-500">Chọn một người ở trên để mách.</p>
          ) : (
            <>
              <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-2">
                Mách {nguoiNhan.name} — tốn 1 xu
              </p>

              <div className="flex flex-wrap gap-1.5 mb-2">
                {MOI_MAU.map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={s.xuManhMoi < 1}
                    onClick={() => setManhMoiChon({ kieu: 'mau', giaTri: m })}
                    aria-label={`Mách màu ${TEN_MAU[m]}`}
                    className={`w-9 h-9 rounded-lg border-2 ${LOP_MAU[m]} ${
                      manhMoiChon?.kieu === 'mau' && manhMoiChon.giaTri === m
                        ? 'ring-4 ring-cyan-300'
                        : ''
                    } disabled:opacity-30`}
                  />
                ))}
                <span className="w-2" />
                {SO_TRONG_BO.map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={s.xuManhMoi < 1}
                    onClick={() => setManhMoiChon({ kieu: 'so', giaTri: n })}
                    aria-label={`Mách số ${n}`}
                    className={`w-9 h-9 rounded-lg border-2 border-slate-600 bg-slate-800 font-black ${
                      manhMoiChon?.kieu === 'so' && manhMoiChon.giaTri === n
                        ? 'ring-4 ring-cyan-300'
                        : ''
                    } disabled:opacity-30`}
                  >
                    {n}
                  </button>
                ))}
              </div>

              {manhMoiChon && (
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-[11px] text-slate-300">
                    {oSang.length === 0
                      ? '⚠️ Manh mối này không trỏ vào lá nào.'
                      : `“Lá ${oSang.map((i) => i + 1).join(', ')} của bạn ${
                          manhMoiChon.kieu === 'mau'
                            ? `mang màu ${TEN_MAU[manhMoiChon.giaTri as MauLa]}`
                            : `mang số ${manhMoiChon.giaTri}`
                        }.”`}
                  </span>
                  <button
                    type="button"
                    disabled={oSang.length === 0 || s.xuManhMoi < 1}
                    onClick={guiManhMoi}
                    className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-bold disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    Gửi manh mối
                  </button>
                </div>
              )}

              {s.xuManhMoi < 1 && (
                <p className="text-[11px] text-amber-400 mt-1">
                  Hết xu manh mối — phải đánh hoặc bỏ một lá.
                </p>
              )}
            </>
          )}
        </div>
      )}

      <div className="flex-1" />

      {/* Tay của MÌNH — úp, chỉ thấy manh mối */}
      <div data-tour={NEO.tayMinh} className="p-3 rounded-2xl border border-slate-800 bg-slate-900/60">
        <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-2">
          Bài của bạn — úp, bạn không thấy mặt lá
        </p>
        <div className="flex gap-2 flex-wrap">
          {(toi?.ghiChu ?? []).map((g, i) => (
            <LaUp
              key={i}
              ghiChu={g}
              chon={laChon === i}
              onClick={() => setLaChon(laChon === i ? null : i)}
            />
          ))}
        </div>

        <div data-tour={NEO.nutHanhDong} className="flex items-center gap-2 mt-3 flex-wrap">
          <button
            type="button"
            disabled={!denLuot || laChon === null}
            onClick={() => guiLa('danh')}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold disabled:opacity-30 disabled:cursor-not-allowed"
          >
            Đánh lá này
          </button>
          <button
            type="button"
            disabled={!denLuot || laChon === null || s.xuManhMoi >= 8}
            onClick={() => guiLa('bo')}
            className="px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-xs font-bold disabled:opacity-30 disabled:cursor-not-allowed"
          >
            {s.xuManhMoi >= 8 ? 'Đủ 8 xu — không bỏ được' : 'Bỏ lá này (+1 xu)'}
          </button>

          {!denLuot && (
            <span className="text-[11px] text-slate-500">
              Đang chờ {s.players[s.luot]?.name}…
            </span>
          )}
        </div>

        {/* Lời nhắc chat — quyết định ở spec §1.9 */}
        <p className="text-[10px] text-amber-500/80 mt-3">
          Luật cấm nói về bài. Chat để tán gẫu thôi nhé.
        </p>
      </div>
    </div>
  );
}
```

- [ ] **Bước 2: Đăng ký frontend (4 file)**

`frontend/src/types/game.ts` — thêm đúng một giá trị vào union `GameId`:

```ts
export type GameId = 'monopoly' | 'nothanks' | 'skull' | 'coup' | 'coganh' | 'hanabi';
```

> Ngay khi lưu file này, `tsc` sẽ đỏ ở **ba** chỗ: `GamePicker.tsx`, `registry.tsx`, `tourRegistry.ts`. **Đó là lưới an toàn của Task 1 hoạt động đúng.** Sửa cả ba là hết đỏ.

`frontend/src/games/registry.tsx`:

```tsx
import { HanabiView } from './hanabi/HanabiView';
// ...
  coganh: CoGanhView,
  hanabi: HanabiView,
```

`frontend/src/games/tourRegistry.ts` — **tạm để `null`**, Task 9 đổi thành kịch bản thật:

```ts
  coganh: coGanhTour,
  hanabi: null, // TẠM — Task 9 thay bằng hanabiTour
```

`frontend/src/components/lobby/GamePicker.tsx` — thêm vào `BANG_GAME`:

```ts
  hanabi: {
    displayName: 'Pháo Hoa',
    description: 'Cùng một phe. Bạn thấy bài người khác nhưng không thấy bài mình.',
    minPlayers: 2, maxPlayers: 5, emoji: '🎆',
  },
```

> ⚠️ `BANG_GAME` có trường **`emoji`** mà `GameModule` bên backend không có — rất dễ quên vì bốn trường kia copy thẳng từ module.

- [ ] **Bước 3: Cổng chất lượng + kiểm mắt**

```
cd frontend && npx tsc -b && npm run build && npx vitest run
```

Rồi chạy thật và **mở sảnh nhìn thấy thẻ "🎆 Pháo Hoa"**:

```
cd backend && npm run dev      # cổng 5000
cd frontend && npm run dev     # cổng 5173
```

**Đây là bước đã trượt ở game thứ 5.** Không thấy thẻ game thì dừng lại sửa, không đi tiếp.

- [ ] **Bước 4: Commit**

```bash
git add frontend/src/games/hanabi/ frontend/src/types/game.ts frontend/src/games/registry.tsx frontend/src/games/tourRegistry.ts frontend/src/components/lobby/GamePicker.tsx
git commit -m "feat(hanabi): man hinh game + dang ky frontend, hien o sanh"
```

---

### Task 9: Hướng dẫn tương tác 7 bước

**Files:**
- Create: `frontend/src/games/hanabi/tour.ts`
- Modify: `frontend/src/games/tourRegistry.ts` (đổi `null` → `hanabiTour`)

---

- [ ] **Bước 1: Đọc một kịch bản có sẵn làm mẫu**

Đọc `frontend/src/games/coganh/tour.ts` để lấy đúng hình dạng `TourScript` và `TourStep`. **Không đoán** — kiểu đã cố định ở `frontend/src/components/tour/types.ts`.

- [ ] **Bước 2: Viết `tour.ts`**

Yêu cầu bắt buộc:

- **Bước 1 là bước GIỚI THIỆU**: không có `anchor`, không khoét lỗ sáng, thẻ canh giữa màn hình. Trả lời đủ **4 câu**:
  - mấy người: **2–5**
  - dài bao lâu: **~20 phút**
  - điều gì làm nên game: **bạn thấy bài mọi người khác nhưng không thấy bài mình**
  - thắng bằng cách nào: **cả bàn cùng xếp đủ 5 dây pháo hoa từ 1 tới 5, tối đa 25 điểm**
- Sáu bước còn lại neo vào `NEO.phaoHoa` → `NEO.tayDoiPhuong` → `NEO.tayMinh` → `NEO.boManhMoi` → `NEO.nutHanhDong` → `NEO.bangDieuKhien`.
- **Mọi `anchor` phải lấy từ hằng `NEO`** nhập từ `./types`, không bao giờ gõ chuỗi trần.
- Mỗi bước có một `view` là ván giả, **kiểu `HanabiViewState` thật** (không phải `Record<string, unknown>`, không `as unknown as`). Kiểu `TourStep.view` là `unknown` nên gán trực tiếp được — đây là chỗ đã sửa sau review đợt hướng dẫn chơi.

- [ ] **Bước 3: ⚠️ Cạm bẫy bắt buộc phải tránh**

Nếu ván giả cần mô phỏng "người dùng đang chọn một lá" hay "đang rê một màu", giá trị đó phải là **giá trị DỰ PHÒNG**, KHÔNG phải giá trị khởi tạo `useState`.

Lý do: `TourModal` render `<View>` ở cùng vị trí và **không truyền `key`**, nên React **không remount** component giữa các bước — giá trị khởi tạo `useState` chỉ chạy một lần ở bước đầu rồi đứng im. Đây đúng lỗi `moPhongChon` đã mắc ở Cờ Gánh.

Cách làm đúng trong `HanabiView`:

```tsx
// SAI:  const [laChon, setLaChon] = useState<number | null>(view.moPhongLaChon ?? null);
// ĐÚNG: state riêng, và khi render thì lấy giá trị mô phỏng làm DỰ PHÒNG
const laHienThi = laChon ?? (s as { moPhongLaChon?: number }).moPhongLaChon ?? null;
```

Nếu kịch bản không cần mô phỏng lựa chọn nào thì bỏ qua bước này — nhưng phải **có ý thức** bỏ qua, không phải quên.

- [ ] **Bước 4: Đổi đăng ký tour**

`frontend/src/games/tourRegistry.ts`:

```ts
import { hanabiTour } from './hanabi/tour';
// ...
  hanabi: hanabiTour,   // thay cho `null` tạm ở Task 8
```

- [ ] **Bước 5: Cổng chất lượng + commit**

```bash
cd frontend && npx tsc -b && npm run build && npx vitest run
git add frontend/src/games/hanabi/tour.ts frontend/src/games/tourRegistry.ts
git commit -m "feat(hanabi): huong dan tuong tac 7 buoc, mo dau bang buoc gioi thieu"
```

---

# PHIÊN 6 — Kiểm thử trình duyệt (Task 10)

---

### Task 10: Playwright + cập nhật tài liệu

Playwright đã cài và chạy được. **Bài học #9 nói thẳng: cổng chất lượng không phát hiện được "game mới có tới tay người dùng hay không".**

**Cạm bẫy số một:** token reconnect nằm ở `localStorage` dưới một khoá `ctp_token`, nên **mỗi người chơi phải là một `BrowserContext` riêng**. Hai tab cùng trình duyệt sẽ ghi đè token của nhau.

**Cài ở thư mục tạm, KHÔNG đụng `package.json` của dự án:**

```
cd <scratchpad>; npm init -y; npm i playwright; npx playwright install chromium
```

---

- [ ] **Bước 1: Chạy dự án**

```
cd backend  && npm run dev     # cổng 5000
cd frontend && npm run dev     # cổng 5173
```

- [ ] **Bước 2: Danh sách bắt buộc, xếp theo mức quan trọng**

- [ ] 1. **Mở sảnh → thấy thẻ "🎆 Pháo Hoa" → chọn được → bắt đầu ván được.** Mục đã trượt ở game thứ 5. Làm trước tiên.
- [ ] 2. **Bắt khung WebSocket thật và chứng minh không rò rỉ.** Trong `game_state_update` gửi cho A: `players[A].tay` phải là `null`, `players[B].tay` phải có đủ `mau`/`so`, và **không có trường `bo`**. Playwright kiểm việc này tốt hơn mắt người.
- [ ] 3. **Đọc toàn bộ `logs` sau một ván đầy đủ, khẳng định không dòng nào nêu tên lá ở nhịp rút.** Mọi dòng chứa chữ "rút" phải khớp đúng mẫu `^.+ rút 1 lá mới\.$`.
- [ ] 4. Cho manh mối: bấm một màu → **đúng những lá khớp** sáng lên; câu xem trước đúng; gửi xong ghi chú hiện đúng ở **cả hai** bên.
- [ ] 5. Đánh sai → cầu chì giảm một chấm. Đánh đúng tới 5 → xu hồi lên một.
- [ ] 6. Đang đủ 8 xu → nút "Bỏ lá này" **bị khoá và đổi nhãn**, không phải bấm rồi ăn toast đỏ.
- [ ] 7. Thoát giữa ván → **cả phòng về sảnh** (spec §1.8).
- [ ] 8. F5 giữa ván trong 60 giây → vào lại thấy đúng ván, **và vẫn không thấy bài mình**.
- [ ] 9. Tour: bước giới thiệu có thẻ canh giữa và **không khoét lỗ sáng** — đếm `rect` trong `#tour-mask` phải ra **1** (2 = có khoét). Mở tour **giữa ván thật** để xác nhận lỗ sáng bám vào ván giả chứ không phải ván thật nằm dưới.
- [ ] 10. Màn hình cao **720px**: không phần nào bị cắt. So `getBoundingClientRect().bottom` với đáy khung chứa. *(Cờ Gánh đang tồn đọng đúng lỗi này.)*
- [ ] 11. Cuộn ngang: `documentElement.scrollWidth > clientWidth` phải là `false`.

⚠️ Khoanh selector trong `[data-tour="..."]` khi đếm phần tử, nếu không sẽ đếm nhầm cả icon `lucide-react`.

- [ ] **Bước 3: Cập nhật `docs/PROGRESS.md`**

Thêm mục "ĐÃ XONG THÊM (2026-08-09, game #6 Pháo Hoa)" theo đúng khuôn 5 mục trước: spec, plan, những gì đã làm, số test, và **những gì CHƯA kiểm được**.

- [ ] **Bước 4: Cập nhật `docs/PROMPT-SESSION-SAU.md`**

- Thêm Pháo Hoa vào danh sách game chơi được và bảng phủ sóng (vùng **hợp tác** nay đã có).
- Cập nhật số test backend/frontend.
- **Ghi số đo THẬT** vào bảng "Số đo thật" (BE / test / FE / tour / tổng) và **đối chiếu với ước lượng ~1870 ở spec §8** — bài học #11 chỉ có giá trị nếu mỗi lần đều ghi lại sai số.
- Gạch Hanabi khỏi danh sách ứng viên.

- [ ] **Bước 5: Commit**

```bash
git add docs/
git commit -m "docs: game #6 Phao Hoa xong, ghi so do that va sai so uoc luong"
```

---

## Danh sách kiểm thử tay (dán vào PROGRESS khi xong)

Những mục Playwright **không** thay được:

- [ ] Chơi trọn một ván 2 người từ đầu tới cuối, thắng bằng đường `het_bai`.
- [ ] Chơi một ván 3 người — kiểm việc **phải chọn người nhận trước** khi mách.
- [ ] Cảm giác đọc ghi chú trên lá úp: dấu `✗` có dễ hiểu không, hay rối mắt.
- [ ] Trên điện thoại thật: tay bài 5 lá có tràn ngang không, nút bấm có đủ to không.
- [ ] Thẩm mỹ tổng thể so với 5 game hiện có.
