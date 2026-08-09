# Cờ Gánh — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm game thứ 5 — Cờ Gánh, cờ dân gian Việt Nam, 2 người, bàn 5×5, ăn quân bằng gánh và vây.

**Architecture:** Một `GameModule` mới cắm vào tầng platform sẵn có, theo đúng khuôn 4 file của các game trước: `types.ts` (mô hình) → `rules.ts` (hàm thuần) → `engine.ts` (máy trạng thái) → `module.ts` (adapter). Frontend là DOM + SVG, không WebGL, cắm vào `MiniGameScreen` sẵn có. **Danh sách nước đi hợp lệ do server tính và gửi kèm `viewFor`** — frontend không có bản luật thứ hai.

**Tech Stack:** TypeScript, Node + Socket.IO (backend), React + Tailwind + Vite (frontend), Vitest (cả hai).

**Spec:** `docs/superpowers/specs/2026-08-09-game-coganh-design.md` — đọc §2 (luật) trước khi bắt đầu.

## Global Constraints

Mọi task đều phải tuân thủ, không có ngoại lệ:

- **KHÔNG sửa** bất cứ file nào của 4 game hiện có (`monopoly`, `nothanks`, `skull`, `coup`), không sửa `game/engine/*`, `game/gameEngine.ts`, `game/gameManager.ts`, `backend/src/index.ts`, `frontend/src/components/tour/TourModal.tsx`.
- Chỉ được **thêm** vào 4 chỗ đăng ký, mỗi chỗ **đúng một dòng**: `backend/src/platform/types.ts` (union `GameId`), `backend/src/platform/registry.ts`, `frontend/src/games/registry.tsx`, `frontend/src/games/tourRegistry.ts`.
- **KHÔNG thêm sự kiện socket mới.** Mọi hành động đi qua `game_action` sẵn có.
- **Mọi ngẫu nhiên đi qua tham số `rng: () => number`** trong `rules.ts`. Chỉ `module.ts` được gọi `Math.random()` trực tiếp.
- **Ngôn ngữ:** tên biến, comment và chuỗi hiển thị đều bằng **tiếng Việt**, khớp phong cách 4 game hiện có.
- **Cổng chất lượng sau MỖI task** (chạy đủ cả 5 lệnh, không bỏ lệnh nào):
  ```
  cd backend  && npm test && npx tsc --noEmit
  cd frontend && npx tsc -b && npm run build && npx vitest run
  ```
  Đạt: backend **≥ 705 test xanh**, frontend **≥ 81 test xanh**, `tsc` không lỗi, `vite build` exit 0.
  **Số test xanh không bao giờ được giảm.**
- **Commit sau mỗi task.** Kiểm `git status` trước khi báo xong.

---

## Cấu trúc file

| File | Trách nhiệm | Task |
|---|---|---|
| `backend/src/platform/games/coganh/types.ts` | Mô hình dữ liệu, hằng số | 1 |
| `backend/src/platform/games/coganh/rules.ts` | Hàm thuần: bảng láng giềng, bàn khởi đầu, gánh, vây, gợi ý nước đi | 1, 2 |
| `backend/src/platform/games/coganh/engine.ts` | Máy trạng thái: `diChuyen`, kết thúc ván, hết giờ | 3 |
| `backend/src/platform/games/coganh/module.ts` | Adapter 10 hook cho platform | 4 |
| `backend/test/coganh.rules.test.ts` | Test hàm thuần | 1, 2 |
| `backend/test/coganh.engine.test.ts` | Test luồng chơi | 3 |
| `backend/test/coganh.module.test.ts` | Test adapter | 4 |
| `backend/test/coganh.batBien.test.ts` | 300 ván ngẫu nhiên gieo hạt + 5 bất biến | 5 |
| `frontend/src/games/coganh/types.ts` | Kiểu view (gương của backend) | 6 |
| `frontend/src/games/coganh/hinhHoc.ts` | `toaDo()`, `duongKe()` — hàm thuần | 6 |
| `frontend/src/games/coganh/hinhHoc.test.ts` | Test hình học | 6 |
| `frontend/src/games/coganh/BanCo.tsx` | Bàn cờ: SVG đường kẻ + 25 nút | 7 |
| `frontend/src/games/coganh/CoGanhView.tsx` | Khung quanh bàn, đồng hồ, màn kết | 8 |
| `frontend/src/games/coganh/tour.ts` | Kịch bản hướng dẫn 6 bước | 9 |

---

# PHIÊN 1 — Hàm thuần (Task 1–2)

Phiên này **không đụng vào bất cứ file nào đang chạy**. Chỉ tạo file mới.

---

### Task 1: Mô hình dữ liệu + bảng láng giềng + bàn khởi đầu

**Files:**
- Create: `backend/src/platform/games/coganh/types.ts`
- Create: `backend/src/platform/games/coganh/rules.ts`
- Test: `backend/test/coganh.rules.test.ts`

**Interfaces:**
- Consumes: `BaseGameState` từ `backend/src/platform/types.ts`
- Produces: `Quan`, `BenCo`, `CoGanhPlayer`, `LyDoKetThuc`, `KetThuc`, `GoiYNuoc`, `CoGanhState`, `TRAN_SO_NUOC`, `GIAY_MOI_NUOC`, `CANH`, `SO_DIEM`, `KE`, `dungBangKe()`, `trongBan()`, `coDuongCheo()`, `banKhoiDau()`, `doiBen()`, `demQuan()`, `bamThe()`

---

- [ ] **Bước 1: Tạo `types.ts`**

```ts
// ============================================================
// Mô hình dữ liệu Cờ Gánh.
// Spec: docs/superpowers/specs/2026-08-09-game-coganh-design.md §3
// ============================================================

import { BaseGameState } from '../../types';

/** Nội dung một giao điểm. */
export type Quan = 0 | 1 | 2; // 0 trống · 1 Đen · 2 Trắng

/** Bên cầm quân. Đen (1) luôn đi trước. */
export type BenCo = 1 | 2;

export interface CoGanhPlayer {
  id: string;
  name: string;
  color: string;
  ben: BenCo;
}

/**
 * Lý do kết thúc, dạng MÃ chứ không phải câu chữ.
 * Giao diện tự dịch sang tiếng Việt. TUYỆT ĐỐI không để giao diện so khớp chuỗi hiển thị —
 * chữ hiển thị là thứ sẽ sửa, mã thì không.
 */
export type LyDoKetThuc =
  | 'het_quan'     // đối phương còn 0 quân
  | 'het_gio'      // hết 60 giây
  | 'roi_phong'    // đối phương thoát hẳn
  | 'het_nuoc_di'  // lưới an toàn, xem spec §2.8
  | 'lap_the'      // lặp thế cờ lần thứ 3
  | 'qua_dai';     // chạm 200 nước

export type KetThuc =
  | { loai: 'thang'; winnerId: string; lyDo: LyDoKetThuc }
  | { loai: 'hoa'; lyDo: LyDoKetThuc };

/** Một nước đi được, kèm các ô sẽ đổi màu nếu đi nước đó. */
export interface GoiYNuoc {
  den: number;
  an: number[];
}

export interface CoGanhState extends BaseGameState {
  roomCode: string;
  players: CoGanhPlayer[]; // đúng 2
  ban: Quan[];             // đúng 25 phần tử
  luot: BenCo;
  soNuoc: number;          // TỔNG nước đi của CẢ HAI bên
  /** Băm thế cờ → số lần gặp. KHÔNG BAO GIỜ gửi cho client (xem module.viewFor). */
  lichSuThe: Record<string, number>;
  nuocCuoi: { tu: number; den: number; an: number[] } | null;
  ketThuc: KetThuc | null; // null = đang chơi
  logs: string[];
}

/** Chạm số nước này thì hoà. Đếm cả hai bên, nên mỗi bên 100 nước. */
export const TRAN_SO_NUOC = 200;

/** Đồng hồ mỗi nước đi. Hết giờ thì THUA. */
export const GIAY_MOI_NUOC = 60;
```

- [ ] **Bước 2: Viết test thất bại cho bảng láng giềng và bàn khởi đầu**

Tạo `backend/test/coganh.rules.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import {
  CANH, SO_DIEM, KE, dungBangKe, trongBan, coDuongCheo,
  banKhoiDau, doiBen, demQuan, bamThe,
} from '../src/platform/games/coganh/rules';

/** Đổi (hàng, cột) sang chỉ số phẳng — dùng cho test cho dễ đọc. */
const o = (h: number, c: number) => h * CANH + c;

describe('coDuongCheo', () => {
  it('điểm có (hàng+cột) chẵn thì có đường chéo', () => {
    expect(coDuongCheo(0, 0)).toBe(true);
    expect(coDuongCheo(2, 2)).toBe(true);
    expect(coDuongCheo(1, 3)).toBe(true);
  });

  it('điểm có (hàng+cột) lẻ thì KHÔNG có đường chéo', () => {
    expect(coDuongCheo(0, 1)).toBe(false);
    expect(coDuongCheo(2, 1)).toBe(false);
  });
});

describe('trongBan', () => {
  it('nhận điểm trong bàn, loại điểm ngoài bàn', () => {
    expect(trongBan(0, 0)).toBe(true);
    expect(trongBan(4, 4)).toBe(true);
    expect(trongBan(-1, 0)).toBe(false);
    expect(trongBan(0, 5)).toBe(false);
  });
});

describe('KE — bảng láng giềng', () => {
  it('có đúng 25 mục', () => {
    expect(KE).toHaveLength(SO_DIEM);
  });

  it('góc (0,0) có 3 láng giềng', () => {
    expect(KE[o(0, 0)].sort()).toEqual([o(0, 1), o(1, 0), o(1, 1)].sort());
  });

  it('tâm (2,2) có đủ 8 láng giềng', () => {
    expect(KE[o(2, 2)]).toHaveLength(8);
  });

  it('điểm lẻ (0,1) chỉ có 3 láng giềng, KHÔNG có đường chéo', () => {
    expect(KE[o(0, 1)].sort()).toEqual([o(0, 0), o(0, 2), o(1, 1)].sort());
  });

  it('tổng bậc bằng 112, tức là 56 cạnh', () => {
    // CẢNH BÁO: 56 là số CẠNH của đồ thị, khác với 26 nét vẽ trên SVG
    // (một nét ngang chạy suốt bàn bằng 4 cạnh). Đừng khẳng định 26 ở đây.
    const tongBac = KE.reduce((t, ds) => t + ds.length, 0);
    expect(tongBac).toBe(112);
  });

  it('quan hệ láng giềng đối xứng hai chiều', () => {
    for (let i = 0; i < SO_DIEM; i++) {
      for (const j of KE[i]) expect(KE[j]).toContain(i);
    }
  });

  it('dungBangKe() dựng lại đúng bằng hằng KE', () => {
    expect(dungBangKe()).toEqual(KE);
  });
});

describe('banKhoiDau', () => {
  const ban = banKhoiDau();

  it('có 25 điểm, 8 Đen, 8 Trắng, 9 trống', () => {
    expect(ban).toHaveLength(SO_DIEM);
    expect(demQuan(ban, 1)).toBe(8);
    expect(demQuan(ban, 2)).toBe(8);
    expect(ban.filter((q) => q === 0)).toHaveLength(9);
  });

  it('Trắng giữ trọn hàng 0 và ba điểm cột 4', () => {
    [o(0, 0), o(0, 1), o(0, 2), o(0, 3), o(0, 4), o(1, 4), o(2, 4), o(3, 4)]
      .forEach((i) => expect(ban[i]).toBe(2));
  });

  it('Đen giữ trọn hàng 4 và ba điểm cột 0', () => {
    [o(4, 0), o(4, 1), o(4, 2), o(4, 3), o(4, 4), o(1, 0), o(2, 0), o(3, 0)]
      .forEach((i) => expect(ban[i]).toBe(1));
  });

  it('ô 3×3 ở giữa trống hết', () => {
    for (let h = 1; h <= 3; h++) {
      for (let c = 1; c <= 3; c++) expect(ban[o(h, c)]).toBe(0);
    }
  });
});

describe('doiBen / bamThe', () => {
  it('doiBen đảo qua lại', () => {
    expect(doiBen(1)).toBe(2);
    expect(doiBen(2)).toBe(1);
  });

  it('bamThe phân biệt được bên đi, dù bàn giống hệt nhau', () => {
    const ban = banKhoiDau();
    expect(bamThe(ban, 1)).not.toBe(bamThe(ban, 2));
  });
});
```

- [ ] **Bước 3: Chạy test, xác nhận THẤT BẠI**

```
cd backend && npx vitest run test/coganh.rules.test.ts
```
Mong đợi: FAIL — không tìm thấy module `rules`.

- [ ] **Bước 4: Viết `rules.ts` phần đầu**

```ts
// ============================================================
// Hàm thuần của Cờ Gánh. KHÔNG hàm nào ở đây được gọi Math.random() trực tiếp.
// Spec: docs/superpowers/specs/2026-08-09-game-coganh-design.md §2, §4
// ============================================================

import { BenCo, Quan } from './types';

export const CANH = 5;
export const SO_DIEM = CANH * CANH;

const HUONG_THANG: [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const HUONG_CHEO: [number, number][] = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

export function trongBan(h: number, c: number): boolean {
  return h >= 0 && h < CANH && c >= 0 && c < CANH;
}

/**
 * Điểm (h,c) có đường chéo KHI VÀ CHỈ KHI (h+c) chẵn.
 * Đây là quy tắc tạo ra hình sao đặc trưng của bàn Cờ Gánh, và nó quyết định
 * quân đứng ở đâu thì đi được mấy hướng.
 */
export function coDuongCheo(h: number, c: number): boolean {
  return (h + c) % 2 === 0;
}

/** Bảng láng giềng theo đường kẻ. Dựng một lần, dùng cho cả nước đi lẫn dò liên thông. */
export function dungBangKe(): number[][] {
  const ke: number[][] = [];
  for (let h = 0; h < CANH; h++) {
    for (let c = 0; c < CANH; c++) {
      const huong = coDuongCheo(h, c) ? [...HUONG_THANG, ...HUONG_CHEO] : HUONG_THANG;
      ke[h * CANH + c] = huong
        .filter(([dh, dc]) => trongBan(h + dh, c + dc))
        .map(([dh, dc]) => (h + dh) * CANH + (c + dc));
    }
  }
  return ke;
}

export const KE: number[][] = dungBangKe();

/**
 * Thế cờ khởi đầu: mỗi bên giữ trọn một nửa vành ngoài.
 * Trắng = cả hàng 0 + ba điểm cột 4. Đen = cả hàng 4 + ba điểm cột 0. Giữa trống 3×3.
 */
export function banKhoiDau(): Quan[] {
  const ban: Quan[] = new Array<Quan>(SO_DIEM).fill(0);
  for (let c = 0; c < CANH; c++) {
    ban[c] = 2;                       // hàng 0 → Trắng
    ban[4 * CANH + c] = 1;            // hàng 4 → Đen
  }
  for (let h = 1; h <= 3; h++) {
    ban[h * CANH + 0] = 1;            // cột 0 → Đen
    ban[h * CANH + 4] = 2;            // cột 4 → Trắng
  }
  return ban;
}

export function doiBen(b: BenCo): BenCo {
  return b === 1 ? 2 : 1;
}

export function demQuan(ban: Quan[], b: BenCo): number {
  return ban.reduce<number>((t, q) => (q === b ? t + 1 : t), 0);
}

/**
 * Băm thế cờ để bắt luật lặp. Khoá PHẢI gồm cả bên sắp đi — cùng một bàn nhưng khác
 * lượt là hai thế cờ khác nhau.
 */
export function bamThe(ban: Quan[], luot: BenCo): string {
  return `${ban.join('')}|${luot}`;
}
```

- [ ] **Bước 5: Chạy test, xác nhận TẤT CẢ XANH**

```
cd backend && npx vitest run test/coganh.rules.test.ts
```
Mong đợi: PASS toàn bộ.

- [ ] **Bước 6: Cổng chất lượng + commit**

```bash
cd backend && npm test && npx tsc --noEmit
git add backend/src/platform/games/coganh/ backend/test/coganh.rules.test.ts
git commit -m "feat(coganh): mo hinh du lieu + bang lang gieng + ban khoi dau"
```

---

### Task 2: Gánh, vây, và gợi ý nước đi

**Files:**
- Modify: `backend/src/platform/games/coganh/rules.ts` (thêm vào cuối file)
- Modify: `backend/test/coganh.rules.test.ts` (thêm vào cuối file)

**Interfaces:**
- Consumes: `KE`, `CANH`, `SO_DIEM`, `coDuongCheo`, `doiBen`, `trongBan` (Task 1)
- Produces: `timGanh(ban, den, ben): number[]`, `timNhomBiVay(ban, mau): number[]`, `apDungNuoc(ban, tu, den, ben): number[]`, `tinhGoiY(state): Record<number, GoiYNuoc[]>`

---

- [ ] **Bước 1: Viết test thất bại**

Thêm vào cuối `backend/test/coganh.rules.test.ts` (và bổ sung import ở đầu file):

```ts
// Thêm vào khối import sẵn có ở đầu file:
//   timGanh, timNhomBiVay, apDungNuoc, tinhGoiY
// và thêm dòng này:
// import type { CoGanhState, Quan } from '../src/platform/games/coganh/types';

/** Dựng một bàn trống rồi đặt quân theo mô tả — cho test đọc như hình vẽ. */
function banThu(datQuan: Record<number, Quan>): Quan[] {
  const ban: Quan[] = new Array<Quan>(SO_DIEM).fill(0);
  Object.entries(datQuan).forEach(([i, q]) => { ban[Number(i)] = q; });
  return ban;
}

describe('timGanh', () => {
  it('kẹp hai quân địch theo hàng ngang thì ăn cả hai', () => {
    // Trắng ở (2,1) và (2,3); Đen vừa đi vào (2,2).
    const ban = banThu({ [o(2, 1)]: 2, [o(2, 2)]: 1, [o(2, 3)]: 2 });
    expect(timGanh(ban, o(2, 2), 1).sort()).toEqual([o(2, 1), o(2, 3)].sort());
  });

  it('ăn được nhiều hướng cùng lúc', () => {
    // Đen vào tâm (2,2), Trắng kẹp cả hàng ngang lẫn hàng dọc.
    const ban = banThu({
      [o(2, 1)]: 2, [o(2, 3)]: 2,
      [o(1, 2)]: 2, [o(3, 2)]: 2,
      [o(2, 2)]: 1,
    });
    expect(timGanh(ban, o(2, 2), 1)).toHaveLength(4);
  });

  it('ăn được theo đường chéo khi điểm đến có đường chéo', () => {
    const ban = banThu({ [o(1, 1)]: 2, [o(2, 2)]: 1, [o(3, 3)]: 2 });
    expect(timGanh(ban, o(2, 2), 1).sort()).toEqual([o(1, 1), o(3, 3)].sort());
  });

  it('KHÔNG ăn theo đường chéo ở điểm không có đường chéo', () => {
    // (2,1) có (2+1) lẻ → không có đường chéo, dù hai đầu chéo đều là quân địch.
    const ban = banThu({ [o(1, 0)]: 2, [o(2, 1)]: 1, [o(3, 2)]: 2 });
    expect(timGanh(ban, o(2, 1), 1)).toEqual([]);
  });

  it('chỉ một đầu là quân địch thì KHÔNG ăn', () => {
    const ban = banThu({ [o(2, 1)]: 2, [o(2, 2)]: 1, [o(2, 3)]: 1 });
    expect(timGanh(ban, o(2, 2), 1)).toEqual([]);
  });

  it('KHÔNG dây chuyền — quân vừa đổi màu không gánh tiếp quân khác', () => {
    // Đen vào (2,2) ăn (2,1) và (2,3). Nếu có dây chuyền thì (2,3) vừa thành Đen
    // sẽ kẹp tiếp (2,4). Kết quả phải là 2 quân, không phải 3.
    const ban = banThu({
      [o(2, 0)]: 1, [o(2, 1)]: 2, [o(2, 2)]: 1, [o(2, 3)]: 2, [o(2, 4)]: 2,
    });
    expect(timGanh(ban, o(2, 2), 1)).toHaveLength(2);
  });
});

describe('timNhomBiVay', () => {
  it('nhóm một quân hết khí thì bị bắt — đây chính là "chẹt"', () => {
    // Trắng ở tâm (2,2), Đen bủa kín 8 hướng.
    const dat: Record<number, Quan> = { [o(2, 2)]: 2 };
    KE[o(2, 2)].forEach((i) => { dat[i] = 1; });
    expect(timNhomBiVay(banThu(dat), 2)).toEqual([o(2, 2)]);
  });

  it('còn một điểm trống liền kề thì KHÔNG bị bắt', () => {
    const dat: Record<number, Quan> = { [o(2, 2)]: 2 };
    KE[o(2, 2)].slice(1).forEach((i) => { dat[i] = 1; }); // chừa đúng 1 ô trống
    expect(timNhomBiVay(banThu(dat), 2)).toEqual([]);
  });

  it('bắt cả nhóm nhiều quân liên thông', () => {
    // Hai quân Trắng kề nhau ở (0,0) và (0,1), bị Đen bịt hết lối.
    const dat: Record<number, Quan> = { [o(0, 0)]: 2, [o(0, 1)]: 2 };
    [o(1, 0), o(1, 1), o(0, 2)].forEach((i) => { dat[i] = 1; });
    expect(timNhomBiVay(banThu(dat), 2).sort()).toEqual([o(0, 0), o(0, 1)].sort());
  });

  it('bàn khởi đầu không có nhóm nào bị vây', () => {
    expect(timNhomBiVay(banKhoiDau(), 1)).toEqual([]);
    expect(timNhomBiVay(banKhoiDau(), 2)).toEqual([]);
  });
});

describe('apDungNuoc', () => {
  it('di chuyển quân và trả danh sách ô đổi màu', () => {
    const ban = banThu({ [o(2, 1)]: 2, [o(2, 3)]: 2, [o(4, 2)]: 1, [o(3, 2)]: 0 });
    ban[o(1, 2)] = 1; // để Đen có quân đi xuống tâm
    const an = apDungNuoc(ban, o(1, 2), o(2, 2), 1);
    expect(ban[o(1, 2)]).toBe(0);
    expect(ban[o(2, 2)]).toBe(1);
    expect(an.sort()).toEqual([o(2, 1), o(2, 3)].sort());
    expect(ban[o(2, 1)]).toBe(1);
    expect(ban[o(2, 3)]).toBe(1);
  });

  it('TỰ CHUI vào giữa hai quân địch thì KHÔNG bị ăn', () => {
    // Đen tự đi vào giữa hai quân Trắng. Chỉ người ĐI nước cờ mới ăn được,
    // nên Đen không mất quân nào.
    const ban = banThu({ [o(2, 1)]: 2, [o(2, 3)]: 2, [o(3, 2)]: 1 });
    const an = apDungNuoc(ban, o(3, 2), o(2, 2), 1);
    expect(ban[o(2, 2)]).toBe(1);
    expect(an).toEqual([]);
  });
});

describe('tinhGoiY', () => {
  /** State tối thiểu chỉ để gọi tinhGoiY. */
  function stateThu(ban: Quan[], luot: BenCo): CoGanhState {
    return {
      roomCode: 'T',
      players: [
        { id: 'a', name: 'A', color: '#000', ben: 1 },
        { id: 'b', name: 'B', color: '#fff', ben: 2 },
      ],
      ban, luot, soNuoc: 0, lichSuThe: {}, nuocCuoi: null, ketThuc: null, logs: [],
    };
  }

  it('chỉ liệt kê quân của bên đang tới lượt', () => {
    const goiY = tinhGoiY(stateThu(banKhoiDau(), 1));
    Object.keys(goiY).forEach((i) => expect(banKhoiDau()[Number(i)]).toBe(1));
  });

  it('chỉ liệt kê điểm đến còn trống', () => {
    const ban = banKhoiDau();
    const goiY = tinhGoiY(stateThu(ban, 1));
    Object.values(goiY).flat().forEach((n) => expect(ban[n.den]).toBe(0));
  });

  it('ghi đúng các ô sẽ ăn được', () => {
    const ban = banThu({ [o(2, 1)]: 2, [o(2, 3)]: 2, [o(3, 2)]: 1 });
    // Đen ở (3,2) đi lên (2,2) sẽ gánh được 2 quân.
    const goiY = tinhGoiY(stateThu(ban, 1));
    const nuoc = goiY[o(3, 2)].find((n) => n.den === o(2, 2));
    expect(nuoc?.an.sort()).toEqual([o(2, 1), o(2, 3)].sort());
  });

  it('bên nào cũng có nước đi ở thế cờ khởi đầu', () => {
    expect(Object.keys(tinhGoiY(stateThu(banKhoiDau(), 1))).length).toBeGreaterThan(0);
    expect(Object.keys(tinhGoiY(stateThu(banKhoiDau(), 2))).length).toBeGreaterThan(0);
  });
});
```

Nhớ bổ sung `BenCo` vào dòng `import type` ở đầu file.

- [ ] **Bước 2: Chạy test, xác nhận THẤT BẠI**

```
cd backend && npx vitest run test/coganh.rules.test.ts
```
Mong đợi: FAIL — `timGanh is not a function`.

- [ ] **Bước 3: Viết phần còn lại của `rules.ts`**

Thêm vào cuối `backend/src/platform/games/coganh/rules.ts`. Nhớ mở rộng dòng import đầu file thành:
`import { BenCo, CoGanhState, GoiYNuoc, Quan } from './types';`

```ts
/**
 * Bốn TRỤC đường kẻ, mỗi trục là một cặp hướng đối xứng.
 * Khác `HUONG_THANG`/`HUONG_CHEO` ở trên: ở đây ta cần cặp đối nhau để tìm thế kẹp.
 */
const TRUC_THANG: [number, number][] = [[0, 1], [1, 0]];
const TRUC_CHEO: [number, number][] = [[1, 1], [1, -1]];

/**
 * GÁNH — các ô địch bị kẹp hai đầu khi quân `ben` vừa tới `den`.
 * Tính đồng thời từ một ảnh chụp bàn; KHÔNG dây chuyền.
 */
export function timGanh(ban: Quan[], den: number, ben: BenCo): number[] {
  const h = Math.floor(den / CANH);
  const c = den % CANH;
  const doi = doiBen(ben);
  const truc = coDuongCheo(h, c) ? [...TRUC_THANG, ...TRUC_CHEO] : TRUC_THANG;

  const an: number[] = [];
  for (const [dh, dc] of truc) {
    const h1 = h - dh, c1 = c - dc;
    const h2 = h + dh, c2 = c + dc;
    if (!trongBan(h1, c1) || !trongBan(h2, c2)) continue;
    const a = h1 * CANH + c1;
    const b = h2 * CANH + c2;
    if (ban[a] === doi && ban[b] === doi) an.push(a, b);
  }
  return an;
}

/**
 * VÂY — các ô thuộc nhóm quân màu `mau` không còn điểm trống nào liền kề.
 * Nhóm cỡ 1 chính là "chẹt", không phải luật riêng.
 *
 * Các nhóm độc lập với nhau nên không cần lặp tới khi ổn định: đổi màu một nhóm chỉ biến
 * quân địch thành quân ta, KHÔNG sinh ra điểm trống mới, mà khí đếm theo điểm trống.
 */
export function timNhomBiVay(ban: Quan[], mau: BenCo): number[] {
  const daXet = new Set<number>();
  const ketQua: number[] = [];

  for (let i = 0; i < SO_DIEM; i++) {
    if (ban[i] !== mau || daXet.has(i)) continue;

    const nhom: number[] = [];
    const hangDoi: number[] = [i];
    daXet.add(i);
    let coKhi = false;

    while (hangDoi.length > 0) {
      const u = hangDoi.pop() as number;
      nhom.push(u);
      for (const v of KE[u]) {
        if (ban[v] === 0) coKhi = true;
        else if (ban[v] === mau && !daXet.has(v)) {
          daXet.add(v);
          hangDoi.push(v);
        }
      }
    }

    if (!coKhi) ketQua.push(...nhom);
  }
  return ketQua;
}

/**
 * Áp bước 1–3 của spec §2.6 lên `ban` (MUTATE tại chỗ). Trả danh sách ô vừa đổi màu.
 *
 * Đây là cài đặt DUY NHẤT của luật ăn quân. Nước đi thật và `tinhGoiY` đều gọi hàm này,
 * nên không thể có hai bản luật lệch nhau.
 */
export function apDungNuoc(ban: Quan[], tu: number, den: number, ben: BenCo): number[] {
  // 1 — di chuyển
  ban[den] = ben;
  ban[tu] = 0;

  // 2 — gánh (đồng thời, từ ảnh chụp sau bước 1)
  const anGanh = timGanh(ban, den, ben);
  anGanh.forEach((i) => { ban[i] = ben; });

  // 3 — vây, CHỈ xét nhóm của đối phương (xem spec §2.8)
  const anVay = timNhomBiVay(ban, doiBen(ben));
  anVay.forEach((i) => { ban[i] = ben; });

  return [...anGanh, ...anVay];
}

/**
 * Mọi nước đi hợp lệ của bên đang tới lượt, kèm các ô sẽ đổi màu.
 *
 * Hàm này phục vụ BA việc: gợi ý nước đi cho giao diện, xem trước quân bị ăn, và trả lời
 * "còn nước đi không" (`Object.keys(...).length === 0`).
 */
export function tinhGoiY(state: CoGanhState): Record<number, GoiYNuoc[]> {
  const kq: Record<number, GoiYNuoc[]> = {};
  for (let tu = 0; tu < SO_DIEM; tu++) {
    if (state.ban[tu] !== state.luot) continue;
    for (const den of KE[tu]) {
      if (state.ban[den] !== 0) continue;
      const thu = [...state.ban];
      const an = apDungNuoc(thu, tu, den, state.luot);
      if (!kq[tu]) kq[tu] = [];
      kq[tu].push({ den, an });
    }
  }
  return kq;
}
```

- [ ] **Bước 4: Chạy test, xác nhận XANH**

```
cd backend && npx vitest run test/coganh.rules.test.ts
```

- [ ] **Bước 5: Cổng chất lượng + commit**

```bash
cd backend && npm test && npx tsc --noEmit
git add backend/src/platform/games/coganh/rules.ts backend/test/coganh.rules.test.ts
git commit -m "feat(coganh): luat ganh + vay + goi y nuoc di"
```

---

# PHIÊN 2 — Máy trạng thái và adapter (Task 3–5)

---

### Task 3: Máy trạng thái `engine.ts`

**Files:**
- Create: `backend/src/platform/games/coganh/engine.ts`
- Test: `backend/test/coganh.engine.test.ts`

**Interfaces:**
- Consumes: mọi thứ từ `rules.ts` và `types.ts`
- Produces: `oTen(i): string`, `nguoiTheoBen(state, ben)`, `ketThucThang(state, benThang, lyDo)`, `ketThucHoa(state, lyDo)`, `diChuyen(state, playerId, tu, den): ActionResult`, `xuLyHetGio(state): string | null`

---

- [ ] **Bước 1: Viết test thất bại**

Tạo `backend/test/coganh.engine.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { diChuyen, xuLyHetGio, oTen } from '../src/platform/games/coganh/engine';
import { CANH, SO_DIEM, banKhoiDau, bamThe } from '../src/platform/games/coganh/rules';
import { TRAN_SO_NUOC } from '../src/platform/games/coganh/types';
import type { CoGanhState, Quan } from '../src/platform/games/coganh/types';

const o = (h: number, c: number) => h * CANH + c;

/** Ván tự gán thẳng state — không đi qua init, để test tất định (bài học #2). */
function van(sua: Partial<CoGanhState> = {}): CoGanhState {
  const ban = banKhoiDau();
  return {
    roomCode: 'TEST',
    players: [
      { id: 'den', name: 'Đen', color: '#000', ben: 1 },
      { id: 'trang', name: 'Trắng', color: '#fff', ben: 2 },
    ],
    ban,
    luot: 1,
    soNuoc: 0,
    lichSuThe: { [bamThe(ban, 1)]: 1 },
    nuocCuoi: null,
    ketThuc: null,
    logs: [],
    ...sua,
  };
}

function banThu(datQuan: Record<number, Quan>): Quan[] {
  const ban: Quan[] = new Array<Quan>(SO_DIEM).fill(0);
  Object.entries(datQuan).forEach(([i, q]) => { ban[Number(i)] = q; });
  return ban;
}

describe('oTen', () => {
  it('đặt tên ô kiểu bàn cờ', () => {
    expect(oTen(0)).toBe('A1');
    expect(oTen(24)).toBe('E5');
  });
});

describe('diChuyen — bảy guard', () => {
  it('1. ván đã kết thúc thì từ chối IM LẶNG', () => {
    const s = van({ ketThuc: { loai: 'hoa', lyDo: 'qua_dai' } });
    const r = diChuyen(s, 'den', o(4, 1), o(3, 1));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('');
  });

  it('2. người lạ thì báo lỗi rõ ràng', () => {
    const r = diChuyen(van(), 'nguoi-la', o(4, 1), o(3, 1));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn không ở trong ván này.');
  });

  it('3. chưa tới lượt thì từ chối IM LẶNG', () => {
    const r = diChuyen(van(), 'trang', o(0, 1), o(1, 1));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('');
  });

  it('4. chỉ số ngoài bàn thì báo lỗi', () => {
    const r = diChuyen(van(), 'den', -1, o(3, 1));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Nước đi không hợp lệ.');
  });

  it('5. không phải quân của mình thì báo lỗi', () => {
    const r = diChuyen(van(), 'den', o(0, 1), o(1, 1));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Đó không phải quân của bạn.');
  });

  it('6. điểm đến đã có quân thì báo lỗi', () => {
    const r = diChuyen(van(), 'den', o(4, 1), o(4, 2));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Điểm đến đã có quân.');
  });

  it('7. đi quá một bước thì báo lỗi', () => {
    const r = diChuyen(van(), 'den', o(4, 1), o(2, 1));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Quân chỉ đi một bước theo đường kẻ.');
  });
});

describe('diChuyen — nước đi hợp lệ', () => {
  it('đổi lượt, tăng soNuoc, ghi nuocCuoi', () => {
    const s = van();
    const r = diChuyen(s, 'den', o(4, 1), o(3, 1));
    expect(r.ok).toBe(true);
    expect(s.ban[o(4, 1)]).toBe(0);
    expect(s.ban[o(3, 1)]).toBe(1);
    expect(s.luot).toBe(2);
    expect(s.soNuoc).toBe(1);
    expect(s.nuocCuoi).toEqual({ tu: o(4, 1), den: o(3, 1), an: [] });
  });

  it('ghi đúng các ô ăn được vào nuocCuoi.an', () => {
    const s = van({
      ban: banThu({ [o(2, 1)]: 2, [o(2, 3)]: 2, [o(3, 2)]: 1, [o(0, 0)]: 2 }),
    });
    diChuyen(s, 'den', o(3, 2), o(2, 2));
    expect(s.nuocCuoi?.an.sort()).toEqual([o(2, 1), o(2, 3)].sort());
  });
});

describe('kết thúc ván', () => {
  it('thắng khi đối phương hết sạch quân', () => {
    // Trắng chỉ còn 2 quân, Đen đi vào giữa gánh cả hai.
    const s = van({ ban: banThu({ [o(2, 1)]: 2, [o(2, 3)]: 2, [o(3, 2)]: 1 }) });
    diChuyen(s, 'den', o(3, 2), o(2, 2));
    expect(s.ketThuc).toEqual({ loai: 'thang', winnerId: 'den', lyDo: 'het_quan' });
  });

  it('hoà khi một thế cờ xuất hiện lần thứ 3', () => {
    const s = van();
    // Hai bên đưa qua đưa lại đúng hai quân → thế cờ quay về chỗ cũ sau mỗi 4 nước.
    const chuKy: [string, number, number][] = [
      ['den', o(4, 1), o(3, 1)],
      ['trang', o(0, 3), o(1, 3)],
      ['den', o(3, 1), o(4, 1)],
      ['trang', o(1, 3), o(0, 3)],
    ];
    for (let vong = 0; vong < 3 && !s.ketThuc; vong++) {
      for (const [ai, tu, den] of chuKy) {
        if (s.ketThuc) break;
        diChuyen(s, ai, tu, den);
      }
    }
    expect(s.ketThuc).toEqual({ loai: 'hoa', lyDo: 'lap_the' });
  });

  it('hoà khi chạm trần số nước', () => {
    const s = van({ soNuoc: TRAN_SO_NUOC - 1 });
    diChuyen(s, 'den', o(4, 1), o(3, 1));
    expect(s.ketThuc).toEqual({ loai: 'hoa', lyDo: 'qua_dai' });
  });
});

describe('xuLyHetGio', () => {
  it('người đang tới lượt bị xử THUA', () => {
    const s = van();
    const event = xuLyHetGio(s);
    expect(s.ketThuc).toEqual({ loai: 'thang', winnerId: 'trang', lyDo: 'het_gio' });
    expect(event).toContain('Đen');
  });

  it('ván đã kết thúc thì không làm gì', () => {
    const s = van({ ketThuc: { loai: 'hoa', lyDo: 'qua_dai' } });
    expect(xuLyHetGio(s)).toBeNull();
    expect(s.ketThuc).toEqual({ loai: 'hoa', lyDo: 'qua_dai' });
  });
});

describe('log', () => {
  it('dòng nước đi đứng TRƯỚC dòng kết thúc', () => {
    const s = van({ ban: banThu({ [o(2, 1)]: 2, [o(2, 3)]: 2, [o(3, 2)]: 1 }) });
    diChuyen(s, 'den', o(3, 2), o(2, 2));
    expect(s.logs).toHaveLength(2);
    expect(s.logs[0]).toContain('Đen đi');
    expect(s.logs[1]).toContain('thắng');
  });
});
```

- [ ] **Bước 2: Chạy test, xác nhận THẤT BẠI**

```
cd backend && npx vitest run test/coganh.engine.test.ts
```

- [ ] **Bước 3: Viết `engine.ts`**

```ts
// ============================================================
// Máy trạng thái Cờ Gánh. Mọi hàm MUTATE state tại chỗ (theo quy ước platform).
// Spec: docs/superpowers/specs/2026-08-09-game-coganh-design.md §2.6, §5
// ============================================================

import { ActionResult } from '../../types';
import {
  BenCo, CoGanhPlayer, CoGanhState, LyDoKetThuc, TRAN_SO_NUOC,
} from './types';
import {
  CANH, SO_DIEM, KE, apDungNuoc, bamThe, demQuan, doiBen, tinhGoiY,
} from './rules';

const MO_TA: Record<LyDoKetThuc, string> = {
  het_quan: 'đối phương hết sạch quân',
  het_gio: 'đối phương hết giờ',
  roi_phong: 'đối phương rời phòng',
  het_nuoc_di: 'đối phương không còn nước đi',
  lap_the: 'thế cờ lặp lại lần thứ 3',
  qua_dai: `ván chạm ${TRAN_SO_NUOC} nước`,
};

/** Tên ô kiểu bàn cờ để ghi log: ô 0 → "A1", ô 24 → "E5". */
export function oTen(i: number): string {
  return `${'ABCDE'[i % CANH]}${Math.floor(i / CANH) + 1}`;
}

export function nguoiTheoBen(state: CoGanhState, ben: BenCo): CoGanhPlayer | undefined {
  return state.players.find((p) => p.ben === ben);
}

export function ketThucThang(state: CoGanhState, benThang: BenCo, lyDo: LyDoKetThuc): void {
  const nguoi = nguoiTheoBen(state, benThang);
  if (!nguoi) return;
  state.ketThuc = { loai: 'thang', winnerId: nguoi.id, lyDo };
  state.logs.push(`🏆 ${nguoi.name} thắng — ${MO_TA[lyDo]}.`);
}

export function ketThucHoa(state: CoGanhState, lyDo: LyDoKetThuc): void {
  state.ketThuc = { loai: 'hoa', lyDo };
  state.logs.push(`🤝 Hoà — ${MO_TA[lyDo]}.`);
}

function laChiSoHopLe(i: unknown): boolean {
  return typeof i === 'number' && Number.isInteger(i) && i >= 0 && i < SO_DIEM;
}

export function diChuyen(
  state: CoGanhState, playerId: string, tu: number, den: number,
): ActionResult {
  // Guard 1 — ván đã xong. TỪ CHỐI IM LẶNG: đây là hệ quả độ trễ mạng (bấm đúng lúc
  // đồng hồ vừa hết), không phải người chơi làm sai. Bắn toast đỏ là oan.
  if (state.ketThuc) return { ok: false, error: '' };

  // Guard 2
  const p = state.players.find((x) => x.id === playerId);
  if (!p) return { ok: false, error: 'Bạn không ở trong ván này.' };

  // Guard 3 — chưa tới lượt. TỪ CHỐI IM LẶNG: giao diện đã khoá bàn, nên tới được đây
  // nghĩa là người chơi bấm hai lần liên tiếp trong lúc chờ mạng.
  if (p.ben !== state.luot) return { ok: false, error: '' };

  // Guard 4–7 — ngược lại, PHẢI kêu to: nếu nổ thì frontend và backend đang bất đồng
  // về luật, đúng thứ cần lộ ra ngay khi kiểm thử tay.
  if (!laChiSoHopLe(tu) || !laChiSoHopLe(den)) {
    return { ok: false, error: 'Nước đi không hợp lệ.' };
  }
  if (state.ban[tu] !== p.ben) return { ok: false, error: 'Đó không phải quân của bạn.' };
  if (state.ban[den] !== 0) return { ok: false, error: 'Điểm đến đã có quân.' };
  if (!KE[tu].includes(den)) {
    return { ok: false, error: 'Quân chỉ đi một bước theo đường kẻ.' };
  }

  // Bước 1–3 của §2.6
  const an = apDungNuoc(state.ban, tu, den, p.ben);
  state.nuocCuoi = { tu, den, an };

  const event = an.length > 0
    ? `${p.name} đi ${oTen(tu)} → ${oTen(den)}, ăn ${an.length} quân.`
    : `${p.name} đi ${oTen(tu)} → ${oTen(den)}.`;
  state.logs.push(event);

  // Bước 4 — thắng vì địch hết quân.
  const doi = doiBen(p.ben);
  if (demQuan(state.ban, doi) === 0) {
    ketThucThang(state, p.ben, 'het_quan');
    return { ok: true, event };
  }

  // Bước 5 — đổi lượt, băm thế, rồi kiểm theo ĐÚNG thứ tự a → b → c.
  state.luot = doi;
  state.soNuoc += 1;

  const khoa = bamThe(state.ban, state.luot);
  state.lichSuThe[khoa] = (state.lichSuThe[khoa] ?? 0) + 1;

  if (state.lichSuThe[khoa] >= 3) {
    ketThucHoa(state, 'lap_the');
  } else if (state.soNuoc >= TRAN_SO_NUOC) {
    ketThucHoa(state, 'qua_dai');
  } else if (Object.keys(tinhGoiY(state)).length === 0) {
    // Lưới an toàn. Theo chứng minh ở spec §2.8, nhánh này không bao giờ chạy —
    // test bất biến ở coganh.batBien.test.ts khẳng định điều đó.
    ketThucThang(state, p.ben, 'het_nuoc_di');
  }

  return { ok: true, event };
}

/** Hết 60 giây: người đang tới lượt THUA. */
export function xuLyHetGio(state: CoGanhState): string | null {
  if (state.ketThuc) return null;
  const thua = nguoiTheoBen(state, state.luot);
  const event = thua ? `⏱️ ${thua.name} hết giờ.` : '⏱️ Hết giờ.';
  state.logs.push(event);
  ketThucThang(state, doiBen(state.luot), 'het_gio');
  return event;
}
```

- [ ] **Bước 4: Chạy test, xác nhận XANH**

```
cd backend && npx vitest run test/coganh.engine.test.ts
```

- [ ] **Bước 5: Cổng chất lượng + commit**

```bash
cd backend && npm test && npx tsc --noEmit
git add backend/src/platform/games/coganh/engine.ts backend/test/coganh.engine.test.ts
git commit -m "feat(coganh): may trang thai — di chuyen, hoa, het gio"
```

---

### Task 4: Adapter `module.ts` + đăng ký vào platform

**Files:**
- Create: `backend/src/platform/games/coganh/module.ts`
- Modify: `backend/src/platform/types.ts` (union `GameId` — **thêm đúng một giá trị**)
- Modify: `backend/src/platform/registry.ts` (**thêm đúng hai dòng**: một import, một mục)
- Test: `backend/test/coganh.module.test.ts`

**Interfaces:**
- Consumes: `diChuyen`, `xuLyHetGio`, `ketThucThang` (Task 3); `banKhoiDau`, `bamThe`, `doiBen`, `tinhGoiY` (Task 1–2)
- Produces: `coGanhModule: GameModule<CoGanhState>`

---

- [ ] **Bước 1: Viết test thất bại**

Tạo `backend/test/coganh.module.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { coGanhModule } from '../src/platform/games/coganh/module';
import { getGameModule, listGames } from '../src/platform/registry';
import { banKhoiDau, bamThe, CANH } from '../src/platform/games/coganh/rules';
import type { CoGanhState } from '../src/platform/games/coganh/types';
import type { Player, RoomSettings } from '../src/game/types';

const o = (h: number, c: number) => h * CANH + c;

function haiNguoi(): Player[] {
  return [
    { id: 'a', name: 'An', color: '#000' } as Player,
    { id: 'b', name: 'Bình', color: '#fff' } as Player,
  ];
}

function van(sua: Partial<CoGanhState> = {}): CoGanhState {
  const ban = banKhoiDau();
  return {
    roomCode: 'TEST',
    players: [
      { id: 'a', name: 'An', color: '#000', ben: 1 },
      { id: 'b', name: 'Bình', color: '#fff', ben: 2 },
    ],
    ban, luot: 1, soNuoc: 0, lichSuThe: { [bamThe(ban, 1)]: 1 },
    nuocCuoi: null, ketThuc: null, logs: [], ...sua,
  };
}

describe('đăng ký vào platform', () => {
  it('registry trả đúng module', () => {
    expect(getGameModule('coganh')).toBe(coGanhModule);
  });

  it('sảnh liệt kê được Cờ Gánh, đúng 2 người', () => {
    const g = listGames().find((x) => x.id === 'coganh');
    expect(g?.minPlayers).toBe(2);
    expect(g?.maxPlayers).toBe(2);
  });
});

describe('init', () => {
  it('chia đúng hai bên, Đen đi trước, ghi thế khởi đầu vào lichSuThe', () => {
    const s = coGanhModule.init('R1', haiNguoi(), {} as RoomSettings);
    expect(s.players).toHaveLength(2);
    expect([...s.players.map((p) => p.ben)].sort()).toEqual([1, 2]);
    expect(s.luot).toBe(1);
    expect(s.lichSuThe[bamThe(s.ban, 1)]).toBe(1);
    expect(s.logs).toHaveLength(1);
  });
});

describe('viewFor', () => {
  it('KHÔNG BAO GIỜ lộ lichSuThe ra client', () => {
    const v = coGanhModule.viewFor(van(), 'a');
    expect('lichSuThe' in v).toBe(false);
    expect(JSON.stringify(v)).not.toContain('lichSuThe');
  });

  it('gửi goiY cho người đang tới lượt', () => {
    const v = coGanhModule.viewFor(van(), 'a') as unknown as { goiY: Record<number, unknown> };
    expect(Object.keys(v.goiY).length).toBeGreaterThan(0);
  });

  it('gửi goiY RỖNG cho người đang chờ', () => {
    const v = coGanhModule.viewFor(van(), 'b') as unknown as { goiY: Record<number, unknown> };
    expect(Object.keys(v.goiY)).toHaveLength(0);
  });

  it('gửi goiY RỖNG khi ván đã kết thúc', () => {
    const s = van({ ketThuc: { loai: 'hoa', lyDo: 'qua_dai' } });
    const v = coGanhModule.viewFor(s, 'a') as unknown as { goiY: Record<number, unknown> };
    expect(Object.keys(v.goiY)).toHaveLength(0);
  });
});

describe('onPlayerLeave', () => {
  it('đối thủ thắng khi một người rời giữa ván', () => {
    const s = van();
    coGanhModule.onPlayerLeave(s, 'a');
    expect(s.ketThuc).toEqual({ loai: 'thang', winnerId: 'b', lyDo: 'roi_phong' });
  });

  it('GIỮ NGUYÊN đủ 2 người để màn kết còn hiện tên', () => {
    const s = van();
    coGanhModule.onPlayerLeave(s, 'a');
    expect(s.players).toHaveLength(2);
  });

  it('KHÔNG ghi đè kết quả đã có — ca đua hai đồng hồ (spec §2.9)', () => {
    // Đồng hồ nước đi đã xử thua 'a' trước, sau đó ân hạn reconnect mới hết.
    const s = van({ ketThuc: { loai: 'thang', winnerId: 'b', lyDo: 'het_gio' } });
    coGanhModule.onPlayerLeave(s, 'a');
    expect(s.ketThuc).toEqual({ loai: 'thang', winnerId: 'b', lyDo: 'het_gio' });
  });
});

describe('các hook còn lại', () => {
  it('shouldAbort false khi ván đã có kết quả', () => {
    expect(coGanhModule.shouldAbort(van({ ketThuc: { loai: 'hoa', lyDo: 'qua_dai' } }))).toBe(false);
  });

  it('relinkPlayer đổi cả id trong players lẫn winnerId', () => {
    const s = van({ ketThuc: { loai: 'thang', winnerId: 'a', lyDo: 'het_gio' } });
    coGanhModule.relinkPlayer(s, 'a', 'a2');
    expect(s.players.find((p) => p.id === 'a2')).toBeDefined();
    expect(s.ketThuc).toEqual({ loai: 'thang', winnerId: 'a2', lyDo: 'het_gio' });
  });

  it('rejoinableName trả tên khi đang chơi, null khi đã xong', () => {
    expect(coGanhModule.rejoinableName(van(), 'a')).toBe('An');
    expect(coGanhModule.rejoinableName(van({ ketThuc: { loai: 'hoa', lyDo: 'qua_dai' } }), 'a')).toBeNull();
  });

  it('timerSeconds 60 khi đang chơi, null khi đã xong', () => {
    expect(coGanhModule.timerSeconds(van())).toBe(60);
    expect(coGanhModule.timerSeconds(van({ ketThuc: { loai: 'hoa', lyDo: 'qua_dai' } }))).toBeNull();
  });

  it('handleAction từ chối hành động lạ', () => {
    const r = coGanhModule.handleAction(van(), 'a', { type: 'bay_len_troi' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Hành động không hợp lệ.');
  });

  it('handleAction chạy được nước đi hợp lệ', () => {
    const s = van();
    const r = coGanhModule.handleAction(s, 'a', { type: 'di_chuyen', tu: o(4, 1), den: o(3, 1) });
    expect(r.ok).toBe(true);
    expect(s.luot).toBe(2);
  });
});
```

- [ ] **Bước 2: Chạy test, xác nhận THẤT BẠI**

```
cd backend && npx vitest run test/coganh.module.test.ts
```

- [ ] **Bước 3: Viết `module.ts`**

```ts
// ============================================================
// Adapter Cờ Gánh cho tầng nền tảng.
// ============================================================

import { GameModule, GameAction, ActionResult } from '../../types';
import { Player, RoomSettings } from '../../../game/types';
import { BenCo, CoGanhState, GIAY_MOI_NUOC } from './types';
import { banKhoiDau, bamThe, doiBen, tinhGoiY } from './rules';
import { diChuyen, ketThucThang, xuLyHetGio } from './engine';

export const coGanhModule: GameModule<CoGanhState> = {
  id: 'coganh',
  displayName: 'Cờ Gánh',
  description: 'Cờ dân gian Việt Nam. Ăn quân bằng gánh và vây — quân đổi màu chứ không bị loại.',
  minPlayers: 2,
  maxPlayers: 2,

  init: (roomCode: string, players: Player[], _settings: RoomSettings): CoGanhState => {
    // Cầm Đen là đi trước, mà đi trước có lợi. Nền tảng không có chỗ lưu số ván giữa hai
    // lần restart_game nên không luân phiên được → chia ngẫu nhiên là cách công bằng duy nhất.
    const ben: BenCo[] = Math.random() < 0.5 ? [1, 2] : [2, 1];
    const ban = banKhoiDau();

    const state: CoGanhState = {
      roomCode,
      players: players.slice(0, 2).map((p, i) => ({
        id: p.id, name: p.name, color: p.color, ben: ben[i],
      })),
      ban,
      luot: 1,
      soNuoc: 0,
      // Ghi luôn thế khởi đầu — thiếu chỗ này thì thế khởi đầu quay lại cũng chỉ đếm
      // tới 2 và luật lặp-3-lần không bao giờ nổ đúng lúc.
      lichSuThe: { [bamThe(ban, 1)]: 1 },
      nuocCuoi: null,
      ketThuc: null,
      logs: [],
    };

    const den = state.players.find((p) => p.ben === 1);
    const trang = state.players.find((p) => p.ben === 2);
    state.logs.push(
      `Bắt đầu ván Cờ Gánh — ${den?.name} cầm Đen (đi trước), ${trang?.name} cầm Trắng.`,
    );
    return state;
  },

  handleAction: (state, playerId, action: GameAction): ActionResult => {
    if (action.type === 'di_chuyen') {
      return diChuyen(state, playerId, action.tu as number, action.den as number);
    }
    return { ok: false, error: 'Hành động không hợp lệ.' };
  },

  viewFor: (state, playerId) => {
    // BẮT BUỘC bỏ lichSuThe: nó phình tới ~200 mục, khoảng 6 KB gửi lại sau MỖI nước đi.
    // Đúng loại lỗi payload mà đợt tối ưu hiệu năng đã phải sửa. Client không cần nó.
    const { lichSuThe: _bo, ...conLai } = state;
    const p = state.players.find((x) => x.id === playerId);
    const denLuot = !!p && !state.ketThuc && p.ben === state.luot;
    return { ...conLai, goiY: denLuot ? tinhGoiY(state) : {} };
  },

  isFinished: (state) => state.ketThuc !== null,

  onPlayerLeave: (state, playerId) => {
    const p = state.players.find((x) => x.id === playerId);
    if (!p) return null;
    state.logs.push(`${p.name} đã rời phòng.`);

    // TUYỆT ĐỐI không ghi đè kết quả đã có. Khi người đang tới lượt rớt mạng, đồng hồ nước
    // đi (60s) và ân hạn reconnect (60s) đua nhau; hai nhánh cùng kết cục, nhưng chỉ vô hại
    // nếu nhánh chậm hơn không dựng lại kết quả trên ván đã kết thúc. Xem spec §2.9.
    if (state.ketThuc) return null;

    ketThucThang(state, doiBen(p.ben), 'roi_phong');
    return null;
  },

  // Phòng thủ thuần tuý: onPlayerLeave luôn kết ván nên thực tế không bao giờ true.
  // Nhưng nếu người rời không có trong state.players thì đây là đường thoát về sảnh.
  shouldAbort: (state) => state.ketThuc === null,

  relinkPlayer: (state, oldId, newId) => {
    state.players.forEach((p) => { if (p.id === oldId) p.id = newId; });
    if (state.ketThuc?.loai === 'thang' && state.ketThuc.winnerId === oldId) {
      state.ketThuc.winnerId = newId;
    }
    // `ban` lưu MÀU chứ không lưu id nên không phải sửa gì thêm.
  },

  rejoinableName: (state, playerId) => {
    if (state.ketThuc) return null;
    const p = state.players.find((x) => x.id === playerId);
    return p ? p.name : null;
  },

  timerSeconds: (state) => (state.ketThuc ? null : GIAY_MOI_NUOC),
  onTimeout: (state) => xuLyHetGio(state),
};
```

- [ ] **Bước 4: Đăng ký — sửa đúng ba dòng**

Trong `backend/src/platform/types.ts`, đổi dòng `export type GameId = ...` thành:

```ts
export type GameId = 'monopoly' | 'nothanks' | 'skull' | 'coup' | 'coganh';
```

Trong `backend/src/platform/registry.ts`, thêm một dòng import sau dòng import `coupModule`:

```ts
import { coGanhModule } from './games/coganh/module';
```

và thêm một mục vào `GAME_MODULES`, sau dòng `coup: coupModule,`:

```ts
  coganh: coGanhModule,
```

- [ ] **Bước 5: Chạy test, xác nhận XANH**

```
cd backend && npx vitest run test/coganh.module.test.ts
```

- [ ] **Bước 6: Cổng chất lượng + commit**

```bash
cd backend && npm test && npx tsc --noEmit
git add backend/src/platform/
git add backend/test/coganh.module.test.ts
git commit -m "feat(coganh): adapter GameModule + dang ky vao platform"
```

---

### Task 5: Test bất biến — 300 ván ngẫu nhiên gieo hạt

Đây là **thứ thay thế cho `deadlockSweep`** của Sọ & Hoa Hồng và Đảo Chính. Cờ Gánh không có pha chờ nên không có tổ hợp nào để quét; thay vào đó ta khẳng định năm bất biến trên hàng trăm ván thật.

**Files:**
- Test: `backend/test/coganh.batBien.test.ts`

**Interfaces:**
- Consumes: `diChuyen` (Task 3), `tinhGoiY`, `banKhoiDau`, `bamThe`, `demQuan` (Task 1–2)
- Produces: không có gì (chỉ là test)

---

- [ ] **Bước 1: Viết file test**

```ts
import { describe, it, expect } from 'vitest';
import { diChuyen } from '../src/platform/games/coganh/engine';
import { banKhoiDau, bamThe, demQuan, tinhGoiY } from '../src/platform/games/coganh/rules';
import { TRAN_SO_NUOC } from '../src/platform/games/coganh/types';
import type { CoGanhState } from '../src/platform/games/coganh/types';

/**
 * RNG gieo hạt (LCG) — tất định, nên test này KHÔNG BAO GIỜ chập chờn.
 * Đây là lý do file này commit được, khác đợt fuzz vứt đi của Đảo Chính.
 */
function taoRng(hat: number): () => number {
  let s = hat >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function vanMoi(): CoGanhState {
  const ban = banKhoiDau();
  return {
    roomCode: 'FUZZ',
    players: [
      { id: 'a', name: 'A', color: '#000', ben: 1 },
      { id: 'b', name: 'B', color: '#fff', ben: 2 },
    ],
    ban, luot: 1, soNuoc: 0, lichSuThe: { [bamThe(ban, 1)]: 1 },
    nuocCuoi: null, ketThuc: null, logs: [],
  };
}

const SO_VAN = 300;

describe('bất biến qua 300 ván ngẫu nhiên', () => {
  it('năm bất biến luôn đúng, và mọi ván đều kết thúc', () => {
    const rng = taoRng(20260809);

    for (let v = 0; v < SO_VAN; v++) {
      const s = vanMoi();
      let buoc = 0;

      while (!s.ketThuc) {
        buoc += 1;
        // Trần cứng chỉ để test không treo nếu bất biến #3 gãy.
        expect(buoc).toBeLessThanOrEqual(TRAN_SO_NUOC + 5);

        // — Bất biến #1: bàn luôn hợp lệ, tổng quân luôn 16 —
        expect(s.ban).toHaveLength(25);
        s.ban.forEach((q) => expect([0, 1, 2]).toContain(q));
        expect(demQuan(s.ban, 1) + demQuan(s.ban, 2)).toBe(16);

        // — Bất biến #2 (QUAN TRỌNG NHẤT): người tới lượt LUÔN có nước đi —
        // Đây là chứng minh ở spec §2.8 được kiểm bằng máy.
        const goiY = tinhGoiY(s);
        const oNguon = Object.keys(goiY);
        expect(oNguon.length).toBeGreaterThan(0);

        // — Bất biến #4: quân của người vừa đi không bao giờ giảm —
        const benDi = s.luot;
        const truoc = demQuan(s.ban, benDi);

        const tu = Number(oNguon[Math.floor(rng() * oNguon.length)]);
        const cacNuoc = goiY[tu];
        const nuoc = cacNuoc[Math.floor(rng() * cacNuoc.length)];
        const ai = s.players.find((p) => p.ben === benDi)!.id;

        const r = diChuyen(s, ai, tu, nuoc.den);
        expect(r.ok).toBe(true);
        expect(demQuan(s.ban, benDi)).toBeGreaterThanOrEqual(truoc);

        // — Bất biến #5: ketThuc một khi đã đặt thì không đổi nữa —
        if (s.ketThuc) {
          const chot = JSON.stringify(s.ketThuc);
          diChuyen(s, ai, tu, nuoc.den); // nước thừa sau khi ván xong
          expect(JSON.stringify(s.ketThuc)).toBe(chot);
        }
      }

      // — Bất biến #3: mọi ván kết thúc trong trần số nước —
      expect(s.ketThuc).not.toBeNull();
      expect(s.soNuoc).toBeLessThanOrEqual(TRAN_SO_NUOC);
    }
  });

  it('không ván nào kết thúc bằng "hết nước đi" — lưới an toàn không bao giờ chạm tới', () => {
    // Nếu test này đỏ thì chứng minh ở spec §2.8 SAI, và phải xem lại thứ tự bước 3.
    const rng = taoRng(31415926);

    for (let v = 0; v < SO_VAN; v++) {
      const s = vanMoi();
      while (!s.ketThuc) {
        const goiY = tinhGoiY(s);
        const oNguon = Object.keys(goiY);
        const tu = Number(oNguon[Math.floor(rng() * oNguon.length)]);
        const cacNuoc = goiY[tu];
        const nuoc = cacNuoc[Math.floor(rng() * cacNuoc.length)];
        const ai = s.players.find((p) => p.ben === s.luot)!.id;
        diChuyen(s, ai, tu, nuoc.den);
      }
      expect(s.ketThuc?.lyDo).not.toBe('het_nuoc_di');
    }
  });
});
```

- [ ] **Bước 2: Chạy test, xác nhận XANH và NHANH**

```
cd backend && npx vitest run test/coganh.batBien.test.ts
```
Mong đợi: PASS, chạy dưới 5 giây. Nếu bất biến #2 đỏ thì **dừng lại, không đi tiếp** — nghĩa là thứ tự bước 2–3 trong `apDungNuoc` sai.

- [ ] **Bước 3: Commit**

```bash
cd backend && npm test && npx tsc --noEmit
git add backend/test/coganh.batBien.test.ts
git commit -m "test(coganh): 300 van gieo hat + 5 bat bien (thay cho deadlockSweep)"
```

---

# PHIÊN 3 — Giao diện (Task 6–8)

> **Đây là phiên nguy hiểm nhất.** Không phải vì luật, mà vì đây là tầng duy nhất **không có test tự động nào che** — frontend chạy `environment: 'node'` và dự án không có testing-library nên component không render test được. Xong phiên này phải chạy ngay danh sách kiểm tay ở §11 của spec.

---

### Task 6: Kiểu view + hình học bàn cờ

**Files:**
- Create: `frontend/src/games/coganh/types.ts`
- Create: `frontend/src/games/coganh/hinhHoc.ts`
- Test: `frontend/src/games/coganh/hinhHoc.test.ts`

**Interfaces:**
- Produces: `Quan`, `BenCo`, `CoGanhPlayerView`, `LyDoKetThuc`, `KetThuc`, `GoiYNuoc`, `CoGanhViewState`, `MO_TA_KET_THUC`, `GIAY_MOI_NUOC`, `CANH`, `toaDo()`, `duongKe()`, `Net`

---

- [ ] **Bước 1: Tạo `types.ts`**

```ts
// ============================================================
// Kiểu view Cờ Gánh — gương của backend/src/platform/games/coganh/types.ts.
// ============================================================

export type Quan = 0 | 1 | 2;
export type BenCo = 1 | 2;

export interface CoGanhPlayerView {
  id: string;
  name: string;
  color: string;
  ben: BenCo;
}

export type LyDoKetThuc =
  | 'het_quan' | 'het_gio' | 'roi_phong' | 'het_nuoc_di' | 'lap_the' | 'qua_dai';

export type KetThuc =
  | { loai: 'thang'; winnerId: string; lyDo: LyDoKetThuc }
  | { loai: 'hoa'; lyDo: LyDoKetThuc };

export interface GoiYNuoc {
  den: number;
  an: number[];
}

export interface CoGanhViewState {
  roomCode: string;
  players: CoGanhPlayerView[];
  ban: Quan[];
  luot: BenCo;
  soNuoc: number;
  nuocCuoi: { tu: number; den: number; an: number[] } | null;
  ketThuc: KetThuc | null;
  /** Nước đi được, CHỈ có với người đang tới lượt. Người chờ nhận {}. */
  goiY: Record<number, GoiYNuoc[]>;
  logs: string[];
  /**
   * CHỈ hướng dẫn chơi dùng — server KHÔNG BAO GIỜ gửi trường này.
   * "Ô đang được chọn" là state cục bộ trong BanCo, không nằm trong view, nên nếu thiếu
   * trường này thì kịch bản hướng dẫn không có đường nào bảo bàn cờ hiện sẵn chấm đích.
   * PHẢI dùng làm giá trị DỰ PHÒNG, không phải giá trị khởi tạo useState — xem BanCo.tsx.
   */
  moPhongChon?: number;
}

/** Dịch mã lý do sang câu tiếng Việt. Giao diện KHÔNG được so khớp chuỗi hiển thị. */
export const MO_TA_KET_THUC: Record<LyDoKetThuc, string> = {
  het_quan: 'ăn sạch quân đối phương',
  het_gio: 'đối phương hết giờ',
  roi_phong: 'đối phương rời phòng',
  het_nuoc_di: 'đối phương hết nước đi',
  lap_the: 'thế cờ lặp lại 3 lần',
  qua_dai: 'ván chạm 200 nước',
};

export const GIAY_MOI_NUOC = 60;
export const TEN_BEN: Record<BenCo, string> = { 1: 'Đen', 2: 'Trắng' };
```

- [ ] **Bước 2: Viết test thất bại cho hình học**

Tạo `frontend/src/games/coganh/hinhHoc.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { CANH, toaDo, duongKe } from './hinhHoc';

describe('toaDo', () => {
  it('ô 0 nằm ở góc trên trái', () => {
    expect(toaDo(0)).toEqual({ x: 0, y: 0 });
  });

  it('ô 24 nằm ở góc dưới phải', () => {
    expect(toaDo(24)).toEqual({ x: 100, y: 100 });
  });

  it('ô 12 nằm ở tâm', () => {
    expect(toaDo(12)).toEqual({ x: 50, y: 50 });
  });
});

describe('duongKe', () => {
  const nets = duongKe();

  it('có đúng 26 nét: 5 ngang + 5 dọc + 16 chéo', () => {
    // CẢNH BÁO: 26 là số NÉT VẼ, khác 56 cạnh của đồ thị ở backend.
    expect(nets).toHaveLength(26);
  });

  it('mỗi ô vuông nhỏ có đúng một đường chéo', () => {
    const cheo = nets.filter((n) => n.x1 !== n.x2 && n.y1 !== n.y2);
    expect(cheo).toHaveLength((CANH - 1) * (CANH - 1));
  });

  it('ô vuông có góc trên-trái (h+c) chẵn thì lấy chéo CHÍNH (trái-trên → phải-dưới)', () => {
    // Ô vuông (0,0): góc tại (0,0), chéo chính đi từ (0,0) tới (25,25).
    expect(nets).toContainEqual({ x1: 0, y1: 0, x2: 25, y2: 25 });
  });

  it('ô vuông có góc trên-trái (h+c) lẻ thì lấy chéo PHỤ (phải-trên → trái-dưới)', () => {
    // Ô vuông (0,1): góc tại (25,0), chéo phụ đi từ (50,0) tới (25,25).
    expect(nets).toContainEqual({ x1: 50, y1: 0, x2: 25, y2: 25 });
  });
});
```

- [ ] **Bước 3: Chạy test, xác nhận THẤT BẠI**

```
cd frontend && npx vitest run src/games/coganh/hinhHoc.test.ts
```

- [ ] **Bước 4: Viết `hinhHoc.ts`**

```ts
// ============================================================
// Hình học bàn cờ — HÀM THUẦN, và là thứ duy nhất của frontend test tự động được.
//
// Đây là BẢN SAO hình học của backend, và điều đó chấp nhận được vì nó CHỈ dùng để VẼ.
// Mọi quyết định về luật đến từ `goiY` mà server gửi xuống. Hai bên lệch nhau thì hậu quả
// xấu nhất là một nét vẽ sai, KHÔNG BAO GIỜ là một nước đi sai.
// ============================================================

export const CANH = 5;

/** Toạ độ của một giao điểm trong hệ 0..100, dùng cho cả SVG lẫn CSS phần trăm. */
export function toaDo(i: number): { x: number; y: number } {
  return { x: (i % CANH) * 25, y: Math.floor(i / CANH) * 25 };
}

export interface Net {
  x1: number; y1: number; x2: number; y2: number;
}

/**
 * 26 nét vẽ: 5 ngang + 5 dọc + 16 chéo.
 *
 * Mỗi ô vuông nhỏ có ĐÚNG MỘT đường chéo, xen kẽ nhau — đó chính là hình sao đặc trưng
 * của bàn Cờ Gánh. Ô vuông có góc trên-trái (h,c) lấy chéo CHÍNH khi (h+c) chẵn, chéo PHỤ
 * khi lẻ. Quy tắc này suy thẳng ra từ luật "điểm (h,c) có đường chéo khi (h+c) chẵn".
 */
export function duongKe(): Net[] {
  const nets: Net[] = [];

  for (let h = 0; h < CANH; h++) nets.push({ x1: 0, y1: h * 25, x2: 100, y2: h * 25 });
  for (let c = 0; c < CANH; c++) nets.push({ x1: c * 25, y1: 0, x2: c * 25, y2: 100 });

  for (let h = 0; h < CANH - 1; h++) {
    for (let c = 0; c < CANH - 1; c++) {
      const x = c * 25;
      const y = h * 25;
      if ((h + c) % 2 === 0) nets.push({ x1: x, y1: y, x2: x + 25, y2: y + 25 });
      else nets.push({ x1: x + 25, y1: y, x2: x, y2: y + 25 });
    }
  }

  return nets;
}
```

- [ ] **Bước 5: Chạy test, xác nhận XANH**

```
cd frontend && npx vitest run src/games/coganh/hinhHoc.test.ts
```

- [ ] **Bước 6: Cổng chất lượng + commit**

```bash
cd frontend && npx tsc -b && npm run build && npx vitest run
git add frontend/src/games/coganh/
git commit -m "feat(coganh): kieu view + hinh hoc ban co"
```

---

### Task 7: `BanCo.tsx`

**Files:**
- Create: `frontend/src/games/coganh/BanCo.tsx`

**Interfaces:**
- Consumes: `CANH`, `duongKe`, `toaDo`, `Net` (Task 6); `CoGanhViewState`, `BenCo`, `GoiYNuoc` (Task 6); `NEO` (Task 9 — **xem bước 1 bên dưới**)
- Produces: `BanCo` component với props `{ s, benCuaToi, dangToiLuot, onDi }`

---

- [ ] **Bước 1: Tạo file `tour.ts` tối thiểu trước (chỉ bảng `NEO`)**

`BanCo.tsx` cần `NEO` để gắn `data-tour`, mà kịch bản đầy đủ tới Task 9 mới viết. Tạo trước phần hằng để `tsc` xanh — đây là cơ chế chống gõ sai điểm neo bằng tầng biên dịch, giống 3 game trước.

Tạo `frontend/src/games/coganh/tour.ts` với **đúng** nội dung này (Task 9 sẽ viết tiếp vào cuối file):

```ts
// ============================================================
// Kịch bản hướng dẫn Cờ Gánh. Ván ở đây là ván GIẢ.
// ============================================================

/**
 * Điểm neo dùng chung cho cả view lẫn kịch bản tour — gõ sai là `tsc` đỏ,
 * không phải đợi test hay đợi nhìn bằng mắt.
 */
export const NEO = {
  banCo: 'coganh-ban-co',
  oVuaDi: 'coganh-o-vua-di',
  dongHo: 'coganh-dong-ho',
  bangQuan: 'coganh-bang-quan',
} as const;
```

- [ ] **Bước 2: Viết `BanCo.tsx`**

```tsx
import { useRef, useState } from 'react';
import { CANH, duongKe, toaDo } from './hinhHoc';
import type { BenCo, CoGanhViewState, GoiYNuoc } from './types';
import { NEO } from './tour';

interface Props {
  s: CoGanhViewState;
  benCuaToi: BenCo | null;
  dangToiLuot: boolean;
  onDi: (tu: number, den: number) => void;
}

/** Dựng một lần, không phụ thuộc props. */
const NET = duongKe();

const MAU_QUAN: Record<1 | 2, string> = {
  1: 'bg-slate-900 border-slate-500',
  2: 'bg-slate-100 border-slate-400',
};

export function BanCo({ s, benCuaToi, dangToiLuot, onDi }: Props) {
  const [chonTay, setChonTay] = useState<number | null>(null);
  const [xemTruoc, setXemTruoc] = useState<number | null>(null);

  const giuRef = useRef<number | null>(null);
  const chanClickRef = useRef(false);

  /**
   * DỰ PHÒNG, KHÔNG phải giá trị khởi tạo useState.
   * TourModal render <View> ở cùng vị trí trong cây React qua mọi bước và không có `key`,
   * nên component không remount — `useState(x)` chỉ đọc `x` ở lần mount đầu tiên và
   * `moPhongChon` của bước 2 sẽ không bao giờ có tác dụng.
   * Cách này an toàn tuyệt đối vì sân khấu tour có `pointer-events-none`: trong tour không
   * ai bấm được nên `chonTay` luôn null; ngoài tour thì `moPhongChon` luôn undefined.
   */
  const dangChon = chonTay ?? s.moPhongChon ?? null;

  const nuocTuO: GoiYNuoc[] = dangChon === null ? [] : (s.goiY[dangChon] ?? []);
  const nuocToi = (i: number) => nuocTuO.find((n) => n.den === i);
  const oSeDoiMau = xemTruoc === null ? [] : (nuocToi(xemTruoc)?.an ?? []);

  const bam = (i: number) => {
    if (!dangToiLuot) return;
    const nuoc = nuocToi(i);
    if (dangChon !== null && nuoc) {
      onDi(dangChon, i);
      setChonTay(null);
      setXemTruoc(null);
      return;
    }
    if (s.ban[i] === benCuaToi) {
      setChonTay(dangChon === i ? null : i);
      setXemTruoc(null);
    }
  };

  // — Chạm giữ 400ms trên mobile: hiện xem trước mà KHÔNG đi nước đó —
  const batDauGiu = (i: number) => {
    if (!nuocToi(i)) return;
    giuRef.current = window.setTimeout(() => {
      chanClickRef.current = true;   // chặn đúng một cú click ngay sau đó
      setXemTruoc(i);
    }, 400);
  };
  const huyGiu = () => {
    if (giuRef.current !== null) {
      clearTimeout(giuRef.current);
      giuRef.current = null;
    }
  };
  const khiClick = (i: number) => {
    huyGiu();
    if (chanClickRef.current) {
      chanClickRef.current = false;
      setXemTruoc(null);
      return;                        // vừa chạm giữ xong → không đi
    }
    bam(i);
  };

  const nhan = (i: number) => {
    const h = Math.floor(i / CANH) + 1;
    const c = (i % CANH) + 1;
    const q = s.ban[i] === 0 ? 'trống' : s.ban[i] === 1 ? 'quân Đen' : 'quân Trắng';
    const nuoc = nuocToi(i);
    const them = nuoc
      ? `, đi được${nuoc.an.length > 0 ? `, ăn ${nuoc.an.length} quân` : ''}`
      : '';
    return `Hàng ${h} cột ${c}, ${q}${them}`;
  };

  return (
    <div
      className="relative w-full max-w-[min(80vw,520px)] aspect-square mx-auto p-[8%]"
      data-tour={NEO.banCo}
    >
      <div className="relative w-full h-full">
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full overflow-visible"
          aria-hidden="true"
        >
          {NET.map((n, i) => (
            <line
              key={i}
              x1={n.x1} y1={n.y1} x2={n.x2} y2={n.y2}
              stroke="#475569" strokeWidth={0.8} strokeLinecap="round"
            />
          ))}
        </svg>

        {s.ban.map((q, i) => {
          const { x, y } = toaDo(i);
          const nuoc = nuocToi(i);
          const laChon = dangChon === i;
          const vuaDoiMau = s.nuocCuoi?.an.includes(i) ?? false;
          const seDoiMau = oSeDoiMau.includes(i);

          return (
            <button
              key={i}
              type="button"
              onClick={() => khiClick(i)}
              onPointerDown={() => batDauGiu(i)}
              onPointerUp={huyGiu}
              onPointerLeave={huyGiu}
              onPointerCancel={huyGiu}
              onMouseEnter={() => { if (nuoc) setXemTruoc(i); }}
              onMouseLeave={() => setXemTruoc(null)}
              disabled={!dangToiLuot}
              aria-label={nhan(i)}
              data-tour={s.nuocCuoi?.den === i ? NEO.oVuaDi : undefined}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-[16%] h-[16%] min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center disabled:cursor-default"
              style={{ left: `${x}%`, top: `${y}%` }}
            >
              {q !== 0 && (
                <span
                  className={`w-full h-full rounded-full border-2 shadow-lg transition-all ${MAU_QUAN[q]} ${
                    laChon ? 'ring-4 ring-cyan-400 scale-110' : ''
                  } ${vuaDoiMau ? 'ring-4 ring-amber-400' : ''} ${
                    seDoiMau ? 'ring-4 ring-amber-300 animate-pulse' : ''
                  }`}
                />
              )}

              {q === 0 && nuoc && (
                <span className="relative w-1/2 h-1/2 rounded-full bg-cyan-400/70 ring-2 ring-cyan-300">
                  {nuoc.an.length > 0 && (
                    <span className="absolute -top-2 -right-2 px-1 min-w-[16px] rounded-full bg-amber-400 text-amber-950 text-[10px] font-black leading-4">
                      {nuoc.an.length}
                    </span>
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
```

- [ ] **Bước 3: Cổng chất lượng + commit**

```bash
cd frontend && npx tsc -b && npm run build && npx vitest run
git add frontend/src/games/coganh/BanCo.tsx frontend/src/games/coganh/tour.ts
git commit -m "feat(coganh): ban co SVG + 25 nut, goi y nuoc di, xem truoc an quan"
```

---

### Task 8: `CoGanhView.tsx` + đăng ký vào `GAME_VIEWS`

**Files:**
- Create: `frontend/src/games/coganh/CoGanhView.tsx`
- Modify: `frontend/src/games/registry.tsx` (**thêm đúng hai dòng**)

**Interfaces:**
- Consumes: `BanCo` (Task 7); `CoGanhViewState`, `MO_TA_KET_THUC`, `TEN_BEN`, `GIAY_MOI_NUOC` (Task 6); `GameViewProps` từ `frontend/src/games/registry.tsx`
- Produces: `CoGanhView` component

---

- [ ] **Bước 1: Viết `CoGanhView.tsx`**

```tsx
import { useEffect, useState } from 'react';
import { RotateCcw, Timer, Trophy, Handshake } from 'lucide-react';
import type { GameViewProps } from '../registry';
import { BanCo } from './BanCo';
import {
  GIAY_MOI_NUOC, MO_TA_KET_THUC, TEN_BEN, type CoGanhViewState,
} from './types';
import { NEO } from './tour';

export function CoGanhView({ view, playerId, isHost, sendAction, restartGame }: GameViewProps) {
  const s = view as unknown as CoGanhViewState;
  const toi = s.players.find((p) => p.id === playerId) ?? null;
  const benCuaToi = toi?.ben ?? null;
  const dangToiLuot = !s.ketThuc && benCuaToi === s.luot;

  const demQuan = (ben: 1 | 2) => s.ban.filter((q) => q === ben).length;

  // Đồng hồ đếm ngược: khởi động lại mỗi khi nhận state mới từ server (server re-arm
  // cùng lúc). Phụ thuộc `view` chứ không phải `soNuoc` — vì broadcast do người khác
  // vào lại phòng cũng re-arm đồng hồ ở server mà không đổi số nước.
  const [conLai, setConLai] = useState(GIAY_MOI_NUOC);
  useEffect(() => {
    setConLai(GIAY_MOI_NUOC);
    const id = setInterval(() => setConLai((v) => (v > 0 ? v - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [view]);

  // — Màn kết —
  if (s.ketThuc) {
    // Gán ra biến trước khi dùng: TypeScript không giữ được phép thu hẹp kiểu của
    // `s.ketThuc` bên trong callback của `.find()`.
    const ket = s.ketThuc;
    const thang = ket.loai === 'thang'
      ? s.players.find((p) => p.id === ket.winnerId)
      : null;
    // Đối thủ đã rời phòng thì không đủ 2 người để chơi lại → giấu nút.
    const choChoiLai = isHost && ket.lyDo !== 'roi_phong';

    return (
      <div className="h-full flex flex-col items-center justify-center gap-4 text-center">
        {ket.loai === 'thang' ? (
          <>
            <Trophy size={40} className="text-amber-400" aria-hidden="true" />
            <h2 className="text-xl font-black text-amber-300">
              {thang?.name ?? 'Người thắng'} thắng!
            </h2>
          </>
        ) : (
          <>
            <Handshake size={40} className="text-slate-400" aria-hidden="true" />
            <h2 className="text-xl font-black text-slate-300">Hoà</h2>
          </>
        )}
        <p className="text-sm text-slate-400">{MO_TA_KET_THUC[ket.lyDo]}.</p>
        <p className="text-xs text-slate-600">Ván dài {s.soNuoc} nước.</p>

        {choChoiLai && (
          <button
            onClick={restartGame}
            className="mt-4 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-sm font-bold flex items-center gap-2"
          >
            <RotateCcw size={16} aria-hidden="true" /> Chơi lại
          </button>
        )}
      </div>
    );
  }

  // — Đang chơi —
  return (
    <div className="h-full flex flex-col items-center justify-center gap-4">
      <div className="flex items-center gap-6" data-tour={NEO.bangQuan}>
        {s.players.map((p) => (
          <div
            key={p.id}
            className={`px-4 py-2 rounded-2xl border text-center ${
              p.ben === s.luot ? 'border-cyan-500/60 bg-cyan-950/20' : 'border-slate-800'
            }`}
          >
            <p className="text-xs font-bold" style={{ color: p.color }}>
              {p.name}{p.id === playerId && ' (bạn)'}
            </p>
            <p className="text-[11px] text-slate-400">
              {TEN_BEN[p.ben]} · {demQuan(p.ben)} quân
            </p>
          </div>
        ))}
      </div>

      <p className="text-[11px] uppercase tracking-widest text-slate-500">
        {dangToiLuot ? 'Tới lượt bạn' : `Đang chờ ${s.players.find((p) => p.ben === s.luot)?.name}`}
      </p>

      <BanCo
        s={s}
        benCuaToi={benCuaToi}
        dangToiLuot={dangToiLuot}
        onDi={(tu, den) => sendAction('di_chuyen', { tu, den })}
      />

      <p
        className="text-[11px] text-slate-500 flex items-center justify-center gap-1"
        data-tour={NEO.dongHo}
      >
        <Timer size={11} aria-hidden="true" />
        còn {conLai}s — hết giờ thì xử thua
      </p>
    </div>
  );
}
```

- [ ] **Bước 2: Đăng ký vào `GAME_VIEWS` — thêm đúng hai dòng**

Trong `frontend/src/games/registry.tsx`, thêm một dòng import sau dòng import `CoupView`:

```ts
import { CoGanhView } from './coganh/CoGanhView';
```

và thêm một mục vào `GAME_VIEWS`, sau dòng `coup: CoupView,`:

```ts
  coganh: CoGanhView,
```

- [ ] **Bước 3: Cổng chất lượng + commit**

```bash
cd frontend && npx tsc -b && npm run build && npx vitest run
git add frontend/src/games/
git commit -m "feat(coganh): man hinh game + dang ky GAME_VIEWS — choi duoc"
```

- [ ] **Bước 4: CHƠI THỬ NGAY — không đợi tới cuối**

```
cd backend && npm run dev        # cổng 5000
cd frontend && npm run dev       # cổng 5173
```

Mở **hai tab**, tạo phòng, chọn Cờ Gánh ở sảnh, chơi hết một ván. Chạy tối thiểu 8 mục đầu trong danh sách §11 của spec. **Có mục nào hỏng thì dừng và sửa, không đi tiếp Task 9.**

---

# PHIÊN 4 — Hướng dẫn chơi và hồi quy (Task 9–10)

---

### Task 9: Kịch bản hướng dẫn 6 bước

**Files:**
- Modify: `frontend/src/games/coganh/tour.ts` (viết tiếp vào cuối, giữ nguyên bảng `NEO`)
- Modify: `frontend/src/games/tourRegistry.ts` (**thêm đúng hai dòng**)

**Interfaces:**
- Consumes: `TOI`, `TourScript` từ `frontend/src/components/tour/types`; `CoGanhViewState` (Task 6)
- Produces: `coGanhTour: TourScript`

---

- [ ] **Bước 1: Viết tiếp `tour.ts`**

**Ba dòng `import` phải đặt ở ĐẦU file, ngay dưới khối comment tiêu đề và TRƯỚC khối `NEO`** — ESLint có quy tắc `import/first`, đặt import ở giữa file là lỗi lint:

```ts
import { TOI, type TourScript } from '../../components/tour/types';
import { CANH } from './hinhHoc';
import type { CoGanhViewState, Quan } from './types';
```

Phần còn lại dưới đây thêm vào **cuối file**, giữ nguyên khối `NEO` đã có ở Task 7:

```ts
const o = (h: number, c: number) => h * CANH + c;

/** Dựng bàn từ mô tả — đọc như hình vẽ. */
function ban(datQuan: Record<number, Quan>): Quan[] {
  const b: Quan[] = new Array<Quan>(CANH * CANH).fill(0);
  Object.entries(datQuan).forEach(([i, q]) => { b[Number(i)] = q; });
  return b;
}

/**
 * Ván giả. Trả kiểu view THẬT (không phải Record<string, unknown>) để TypeScript kiểm tra
 * đầy đủ — đây là cơ chế an toàn duy nhất cho tính năng này, vì frontend chạy
 * environment: 'node' và không có testing-library nên không render test được.
 */
function van(sua: Partial<CoGanhViewState> = {}): CoGanhViewState {
  return {
    roomCode: 'DEMO',
    players: [
      { id: TOI, name: 'Bạn', color: '#38bdf8', ben: 1 },
      { id: 'doi', name: 'An', color: '#f472b6', ben: 2 },
    ],
    ban: ban({
      [o(0, 0)]: 2, [o(0, 1)]: 2, [o(0, 2)]: 2, [o(0, 3)]: 2, [o(0, 4)]: 2,
      [o(1, 4)]: 2, [o(2, 4)]: 2, [o(3, 4)]: 2,
      [o(4, 0)]: 1, [o(4, 1)]: 1, [o(4, 2)]: 1, [o(4, 3)]: 1, [o(4, 4)]: 1,
      [o(1, 0)]: 1, [o(2, 0)]: 1, [o(3, 0)]: 1,
    }),
    luot: 1,
    soNuoc: 0,
    nuocCuoi: null,
    ketThuc: null,
    goiY: {},
    logs: [],
    ...sua,
  };
}

export const coGanhTour: TourScript = {
  gameId: 'coganh',
  displayName: 'Cờ Gánh',
  steps: [
    {
      anchor: NEO.banCo,
      title: 'Bàn 5×5, và những đường chéo xen kẽ',
      body: 'Quân đi MỘT bước theo đường kẻ, sang điểm trống. Nhìn kỹ: không phải điểm nào cũng có đường chéo. Điểm ở tâm đi được 8 hướng, điểm ngay bên cạnh nó chỉ đi được dọc và ngang. Đây là thứ quyết định cả ván cờ.',
      view: van(),
    },
    {
      anchor: NEO.banCo,
      title: 'Bấm quân của mình để xem đi được đâu',
      body: 'Các chấm xanh là những điểm quân này tới được. Chấm nào ăn được quân sẽ có thêm con số vàng — rê chuột vào đó (hoặc chạm giữ trên điện thoại) là thấy đúng những quân sắp đổi màu.',
      view: van({
        moPhongChon: o(4, 1),
        goiY: { [o(4, 1)]: [{ den: o(3, 1), an: [] }] },
      }),
    },
    {
      anchor: NEO.oVuaDi,
      title: 'GÁNH — đi vào giữa hai quân địch',
      body: 'Bạn vừa đưa quân Đen vào chính giữa hai quân Trắng thẳng hàng. Cả hai lập tức ĐỔI MÀU thành quân của bạn. Quân bị ăn không rời bàn, nên thế cờ lật ngược liên tục — đang thua vẫn có thể gỡ trong một nước.',
      view: van({
        ban: ban({
          [o(2, 1)]: 1, [o(2, 2)]: 1, [o(2, 3)]: 1,
          [o(0, 0)]: 2, [o(0, 1)]: 2, [o(4, 4)]: 1,
        }),
        nuocCuoi: { tu: o(3, 2), den: o(2, 2), an: [o(2, 1), o(2, 3)] },
        luot: 2,
      }),
    },
    {
      anchor: NEO.oVuaDi,
      title: 'Nhưng TỰ chui vào giữa thì không sao',
      body: 'Chỉ người ĐI nước cờ mới ăn được quân. Ở đây quân Đen tự bước vào giữa hai quân Trắng và vẫn an toàn — Trắng muốn ăn thì phải tự tay đi một nước tạo ra thế kẹp. Nhớ điều này thì bàn cờ hết đáng sợ.',
      view: van({
        ban: ban({
          [o(2, 1)]: 2, [o(2, 2)]: 1, [o(2, 3)]: 2,
          [o(0, 0)]: 2, [o(4, 4)]: 1,
        }),
        nuocCuoi: { tu: o(3, 2), den: o(2, 2), an: [] },
        luot: 2,
      }),
    },
    {
      anchor: NEO.oVuaDi,
      title: 'VÂY — bịt hết đường thở là ăn cả nhóm',
      body: 'Một nhóm quân dính liền nhau mà không còn điểm trống nào bên cạnh thì đổi màu TOÀN BỘ, dù đông tới đâu. Vây một quân lẻ thì dân gian gọi là "chẹt" — vẫn là một luật. Đây là lý do đừng bao giờ dồn quân co cụm vào góc.',
      view: van({
        ban: ban({
          [o(0, 0)]: 1, [o(0, 1)]: 1,
          [o(1, 0)]: 1, [o(1, 1)]: 1, [o(0, 2)]: 1,
          [o(4, 4)]: 2, [o(4, 3)]: 2,
        }),
        nuocCuoi: { tu: o(0, 3), den: o(0, 2), an: [o(0, 0), o(0, 1)] },
        luot: 2,
      }),
    },
    {
      anchor: NEO.dongHo,
      title: 'Mỗi nước 60 giây — hết giờ là thua',
      body: 'Bạn thắng khi ăn sạch quân đối phương. Ván lằng nhằng quá thì hoà: thế cờ lặp lại 3 lần, hoặc chạm 200 nước. Và đừng rời máy — hết 60 giây mà chưa đi là xử thua ngay.',
      view: van(),
    },
  ],
};
```

- [ ] **Bước 2: Đăng ký vào `TOUR_SCRIPTS` — thêm đúng hai dòng**

Trong `frontend/src/games/tourRegistry.ts`, thêm một dòng import:

```ts
import { coGanhTour } from './coganh/tour';
```

và thêm một mục vào `TOUR_SCRIPTS`:

```ts
  coganh: coGanhTour,
```

- [ ] **Bước 3: Cổng chất lượng + commit**

```bash
cd frontend && npx tsc -b && npm run build && npx vitest run
git add frontend/src/games/
git commit -m "feat(coganh): huong dan choi tuong tac 6 buoc"
```

---

### Task 10: Hồi quy toàn bộ + cập nhật tài liệu

**Files:**
- Modify: `docs/PROGRESS.md` (thêm một mục ở cuối)
- Modify: `README.md` (thêm Cờ Gánh vào danh sách game, nếu README có danh sách đó)

---

- [ ] **Bước 1: Chạy đầy đủ cổng chất lượng**

```
cd backend  && npm test && npx tsc --noEmit
cd frontend && npx tsc -b && npm run build && npx vitest run
```

Ghi lại **con số thật**: backend bao nhiêu test xanh, frontend bao nhiêu. Phải **≥ 705** và **≥ 81**.

- [ ] **Bước 2: Kiểm 4 game cũ vẫn chạy**

Mở `npm run dev` cả hai bên, tạo phòng và **bắt đầu được một ván** cho mỗi game: Cờ Tỷ Phú, Không Cảm Ơn!, Sọ & Hoa Hồng, Đảo Chính. Không cần chơi hết, chỉ cần vào được bàn và đi được một nước.

- [ ] **Bước 3: Chạy hết danh sách kiểm tay §11 của spec**

16 mục trong `docs/superpowers/specs/2026-08-09-game-coganh-design.md` §11. Đánh dấu từng mục. **Ghi lại mục nào hỏng** thay vì im lặng bỏ qua.

- [ ] **Bước 4: Fuzz tạm 5000 ván rồi XOÁ**

Tạm sửa `SO_VAN` trong `backend/test/coganh.batBien.test.ts` từ `300` thành `5000`, chạy:

```
cd backend && npx vitest run test/coganh.batBien.test.ts
```

Xanh thì **đổi lại về `300`** trước khi commit. Con số 300 là để bộ test chạy nhanh hằng ngày; 5000 là để soi kỹ một lần.

- [ ] **Bước 5: Cập nhật `docs/PROGRESS.md`**

Thêm mục mới vào cuối file, theo đúng khuôn các mục trước:

```markdown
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
- Backend N test xanh, `tsc` sạch. FE M test xanh, `vite build` exit 0.
```

Thay `N` và `M` bằng **con số thật** đo ở bước 1.

- [ ] **Bước 6: Commit**

```bash
git add docs/ README.md
git commit -m "docs(coganh): cap nhat PROGRESS + README cho game #5"
git status    # phải sạch
```

---

## Tự soát plan

**1. Phủ spec.** Đối chiếu từng mục spec với task:

| Spec | Task |
|---|---|
| §2.1 bàn, §2.2 đường kẻ | 1 |
| §2.3 nước đi, §2.4 gánh, §2.5 vây | 2 |
| §2.6 thứ tự giải quyết, §2.7 kết thúc | 3 |
| §2.8 chứng minh không bí nước | 3 (lưới an toàn) + 5 (bất biến #2) |
| §2.9 đồng hồ + đua hai đồng hồ | 3 (`xuLyHetGio`) + 4 (`onPlayerLeave` không ghi đè) |
| §3 mô hình | 1 |
| §4 hàm thuần | 1, 2 |
| §5 bảy guard | 3 |
| §6 `viewFor` | 4 |
| §7 mười hook | 4 |
| §8 kiểm thử | 1, 2, 3, 4, 5, 6 |
| §9 frontend | 6, 7, 8 |
| §10 tour | 9 |
| §11 kiểm tay | 8 (bước 4, sớm) + 10 (bước 3, đầy đủ) |
| §12 YAGNI | ràng buộc toàn cục |
| §13 lộ trình | 4 phiên |

Không có mục nào thiếu task.

**2. Placeholder.** Không có "TBD"/"TODO"/"tương tự Task N". Mọi bước có code đều có code thật. Hai chỗ duy nhất chừa giá trị là `N`/`M` trong PROGRESS — cố ý, vì đó là số đo phải chạy mới biết, và bước 1 của Task 10 nói rõ cách lấy.

**3. Nhất quán kiểu.** `tinhGoiY` trả `Record<number, GoiYNuoc[]>` ở Task 2, dùng đúng thế ở Task 3 (`Object.keys(...).length`), Task 4 (`viewFor`), Task 5 và Task 7. `KetThuc` union nhất quán giữa backend (Task 1) và frontend (Task 6). `NEO` khai ở Task 7 bước 1, dùng lại nguyên vẹn ở Task 9. `apDungNuoc` mutate và trả `number[]` — dùng thống nhất ở `diChuyen` và `tinhGoiY`.

**4. Thứ tự phụ thuộc.** Task 7 cần `NEO` mà Task 9 mới viết kịch bản → đã tách bảng `NEO` ra thành bước riêng ở đầu Task 7 để `tsc` không đỏ giữa chừng.
