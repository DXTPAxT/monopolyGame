# Hướng dẫn chơi tương tác (tour có spotlight) — Plan

> **Cho agent thực thi:** làm ĐÚNG từng bước, theo thứ tự. Các bước dùng checkbox `- [ ]`.
>
> **ĐIỀU KIỆN TIÊN QUYẾT:** 4 game đã chạy được. Kiểm bằng:
> `cd backend; npm test` → **705 test xanh**, và `cd frontend; npx vitest run` → **56 test xanh**.
> Không đúng hai con số này thì **dừng lại và báo**, đừng đoán.

**Goal:** người chơi bấm một nút ở sảnh → hiện màn hình game với từng phần **sáng lên lần
lượt**, có **đường chỉ**, **chú thích**, đi theo **các bước**, có nút **Bỏ qua**.
Phạm vi: **3 game mini** (Đảo Chính, Sọ & Hoa Hồng, Không Cảm Ơn!).

**Spec:** `docs/superpowers/specs/2026-08-09-huong-dan-choi-design.md` — đọc trước khi bắt đầu.

**Architecture:** ba phần tách bạch — khung tour (`components/tour/`, không biết gì về game cụ
thể) + kịch bản mỗi game (`games/<game>/tour.ts`) + điểm neo (`data-tour` gắn vào các
`*View.tsx` sẵn có).

**Tech Stack:** React 19, Vite, TailwindCSS 3, Vitest (`environment: 'node'`, chỉ nhận
`src/**/*.test.ts`), lucide-react. **Không có testing-library và không được thêm.**

---

## Global Constraints

1. **ĐÂY LÀ ĐỢT CHỈ ĐỘNG FRONTEND.** Tuyệt đối KHÔNG sửa gì trong `backend/`.
   `cd backend; npm test` phải giữ nguyên **705 test xanh** từ đầu tới cuối.

2. **KHÔNG sửa một dòng LOGIC nào** trong `CoupView.tsx`, `SkullView.tsx`, `NoThanksView.tsx`.
   Chỉ được **thêm thuộc tính `data-tour={...}`** vào các thẻ JSX có sẵn.
   > Nếu bạn thấy mình cần đổi cấu trúc JSX để gắn được điểm neo — DỪNG và báo.

3. **KHÔNG sửa:** `frontend/src/components/Board.tsx`, `Cell.tsx`,
   `components/scene3d/*`, `hooks/useSocket.ts`, `hooks/useRoom.ts`,
   `components/HelpButton.tsx`, và toàn bộ phần Cờ Tỷ Phú.

4. **KHÔNG thêm thư viện npm.** Không dùng intro.js / shepherd.js / driver.js /
   @testing-library. Không sửa `package.json`.

5. Comment code bằng **TIẾNG VIỆT**.

6. Không dùng 3D. Không đụng `react-three-fiber`.

**CỔNG CHẤT LƯỢNG** (chạy sau MỖI task):

```bash
cd frontend && npx tsc -b && npm run build && npx vitest run
cd backend  && npm test
```

Đạt = `tsc` sạch, `vite build` exit 0, frontend **≥ 56 test xanh**, backend **đúng 705**.

---

## ⚠️ CÁI BẪY LỚN NHẤT CỦA CẢ PLAN — đọc trước khi viết dòng code nào

Tour mở được ở **hai chỗ**: sảnh (chưa vào game) và **giữa ván thật** (nút `?`).

Khi mở giữa ván thật, trên màn hình có **HAI bản** của cùng một component game: ván thật đang
chạy, và ván giả của tour. Cả hai đều chứa phần tử `data-tour="coup-nut-thue"`.

`document.querySelector('[data-tour="..."]')` trả về phần tử **ĐẦU TIÊN theo thứ tự DOM** —
tức là của **ván THẬT**, nằm dưới lớp phủ. Kết quả: lỗ sáng khoét sai chỗ, đường chỉ trỏ ra
ngoài màn hình, tour trông như hỏng — mà chỉ hỏng khi mở giữa ván, nên rất dễ lọt.

**Cách chặn, bắt buộc làm:** `TourModal` bọc ván giả trong một thẻ có `id="tour-san-khau"`, và
`TourOverlay` **luôn** tìm trong phạm vi đó:

```ts
document.querySelector(`#tour-san-khau [data-tour="${step.anchor}"]`)
```

Không bao giờ được `querySelector` trần trụi. Task 1 có test không kiểm được điều này (không có
DOM), nên nó nằm trong danh sách kiểm tay ở Task 4.

---

## Bài học từ 4 đợt trước — đọc luôn

1. **Luôn chạy `npx tsc -b` kèm `npm run build`.** Chạy mỗi test là không đủ.
2. **Test không được phụ thuộc môi trường thật.** `viTri.ts` là hàm thuần, mọi kích thước màn
   hình truyền vào bằng tham số. Không đọc `window` trong đó.
3. **Nếu bước "viết test cho đỏ" mà test lại XANH ngay**, nói rõ trong báo cáo.
4. Plan đã viết sẵn toàn bộ code — **dùng đúng code đó**, đừng cải tiến, đừng đổi tên biến.

---

## File Structure

| File | Trách nhiệm | Task |
|---|---|---|
| `frontend/src/components/tour/types.ts` | `TourStep`, `TourScript`, `HinhChuNhat`, hằng `TOI` | 1 |
| `frontend/src/components/tour/viTri.ts` | Hàm THUẦN: chọn phía, kẹp trong màn, toạ độ đường chỉ | 1 |
| `frontend/src/components/tour/viTri.test.ts` | Test hàm thuần | 1 |
| `frontend/src/components/tour/daXem.ts` | Đọc/ghi `localStorage` "đã xem tour" | 1 |
| `frontend/src/components/tour/TourOverlay.tsx` | Lỗ sáng + đường chỉ + thẻ chú thích + nút | 1 |
| `frontend/src/components/tour/TourModal.tsx` | Modal chứa ván giả + overlay | 1 |
| `frontend/src/games/tourRegistry.ts` | `gameId` → kịch bản | 1 |
| `frontend/src/games/coup/tour.ts` | `NEO` + ván giả + 9 bước | 2 |
| `frontend/src/games/skull/tour.ts` | `NEO` + ván giả + 6 bước | 3 |
| `frontend/src/games/nothanks/tour.ts` | `NEO` + ván giả + 5 bước | 4 |

**File được sửa** (chỉ thêm, không đổi logic): 3 file `*View.tsx`, `GameLobby.tsx`,
`MiniGameScreen.tsx`, `tourRegistry.ts`.

---

# Task 1 — Khung tour (không biết gì về game cụ thể)

**Files:**
- Create: `components/tour/{types.ts, viTri.ts, viTri.test.ts, daXem.ts, TourOverlay.tsx, TourModal.tsx}`,
  `games/tourRegistry.ts`
- Test: `frontend/src/components/tour/viTri.test.ts`

**Interfaces:**
- Produces: `TourStep`, `TourScript`, `TOI`, `TourModal`, `TOUR_SCRIPTS`, `coTour` — Task 2, 3, 4 dùng.

- [ ] **Bước 1.1: Ghi mốc**

```bash
cd frontend && npx vitest run
cd backend && npm test
```

Phải ra **56** và **705**. Không đúng → DỪNG, báo.

- [ ] **Bước 1.2: Tạo `frontend/src/components/tour/types.ts`**

```ts
// ============================================================
// Kiểu dùng chung cho hướng dẫn chơi tương tác.
// Spec: docs/superpowers/specs/2026-08-09-huong-dan-choi-design.md §4
// ============================================================

/** Hình chữ nhật của phần tử được trỏ tới, theo toạ độ khung nhìn. */
export interface HinhChuNhat {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type PhiaDat = 'tren' | 'duoi' | 'trai' | 'phai';

export interface TourStep {
  /** Giá trị `data-tour` của phần tử cần tô sáng. Luôn lấy từ bảng NEO của game. */
  anchor: string;
  title: string;
  body: string;
  /**
   * Ván GIẢ dùng cho riêng bước này — truyền thẳng vào component game.
   * Nhờ mỗi bước có ván riêng mà tour dạy được cả những pha hiếm gặp.
   */
  view: Record<string, unknown>;
}

export interface TourScript {
  gameId: string;
  displayName: string;
  steps: TourStep[];
}

/** Id của "người xem" trong MỌI ván giả. Kịch bản nào cũng phải dùng hằng này. */
export const TOI = 'ban';
```

- [ ] **Bước 1.3: Viết test thất bại cho `viTri.ts`**

Tạo `frontend/src/components/tour/viTri.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import {
  LE, KHOANG_CACH, ganTrongKhoang, chonPhia, tinhViTriThe, tinhDuongChi,
} from './viTri';
import type { HinhChuNhat } from './types';

const MAN_W = 1000;
const MAN_H = 800;
const THE_W = 320;
const THE_H = 180;

function hcn(x: number, y: number, w = 100, h = 40): HinhChuNhat {
  return { x, y, width: w, height: h };
}

describe('ganTrongKhoang', () => {
  it('giữ nguyên khi đã nằm trong khoảng', () => {
    expect(ganTrongKhoang(50, 0, 100)).toBe(50);
  });
  it('kéo về cận dưới', () => {
    expect(ganTrongKhoang(-20, 0, 100)).toBe(0);
  });
  it('kéo về cận trên', () => {
    expect(ganTrongKhoang(200, 0, 100)).toBe(100);
  });
  it('khoảng rỗng (max < min) thì trả min, KHÔNG trả NaN', () => {
    expect(ganTrongKhoang(50, 100, 0)).toBe(100);
  });
});

describe('chonPhia', () => {
  it('mục tiêu ở trên cao → đặt thẻ BÊN DƯỚI', () => {
    expect(chonPhia(hcn(400, 50), THE_W, THE_H, MAN_W, MAN_H)).toBe('duoi');
  });

  it('mục tiêu sát đáy → đặt thẻ BÊN TRÊN', () => {
    expect(chonPhia(hcn(400, 760), THE_W, THE_H, MAN_W, MAN_H)).toBe('tren');
  });

  it('mục tiêu cao gần hết màn, còn chỗ bên phải → đặt BÊN PHẢI', () => {
    // cao 780 nên trên/dưới đều không đủ 180+16+8; bên phải còn 1000-(100+100)=800
    expect(chonPhia(hcn(100, 10, 100, 780), THE_W, THE_H, MAN_W, MAN_H)).toBe('phai');
  });

  it('mục tiêu cao gần hết màn và nằm sát phải → đặt BÊN TRÁI', () => {
    expect(chonPhia(hcn(600, 10, 380, 780), THE_W, THE_H, MAN_W, MAN_H)).toBe('trai');
  });

  it('mục tiêu phủ kín màn hình thì vẫn trả về một phía hợp lệ', () => {
    const p = chonPhia(hcn(0, 0, MAN_W, MAN_H), THE_W, THE_H, MAN_W, MAN_H);
    expect(['tren', 'duoi', 'trai', 'phai']).toContain(p);
  });
});

describe('tinhViTriThe — KHÔNG BAO GIỜ tràn ra ngoài màn hình', () => {
  const cacViTri: HinhChuNhat[] = [
    hcn(0, 0), hcn(950, 0), hcn(0, 770), hcn(950, 770),
    hcn(500, 400), hcn(-50, -50), hcn(990, 790),
    hcn(0, 0, MAN_W, MAN_H), hcn(400, 50, 10, 10),
  ];

  cacViTri.forEach((muc, i) => {
    it(`vị trí #${i} nằm trọn trong màn hình`, () => {
      const v = tinhViTriThe(muc, THE_W, THE_H, MAN_W, MAN_H);
      expect(v.left).toBeGreaterThanOrEqual(LE);
      expect(v.top).toBeGreaterThanOrEqual(LE);
      expect(v.left + THE_W).toBeLessThanOrEqual(MAN_W - LE);
      expect(v.top + THE_H).toBeLessThanOrEqual(MAN_H - LE);
      expect(Number.isNaN(v.top)).toBe(false);
      expect(Number.isNaN(v.left)).toBe(false);
    });
  });

  it('đặt bên dưới thì thẻ nằm dưới mục tiêu đúng khoảng cách', () => {
    const muc = hcn(400, 50);
    const v = tinhViTriThe(muc, THE_W, THE_H, MAN_W, MAN_H);
    expect(v.phia).toBe('duoi');
    expect(v.top).toBe(muc.y + muc.height + KHOANG_CACH);
  });

  it('thẻ được canh giữa theo mục tiêu khi còn đủ chỗ', () => {
    const muc = hcn(400, 50);
    const v = tinhViTriThe(muc, THE_W, THE_H, MAN_W, MAN_H);
    expect(v.left).toBe(muc.x + muc.width / 2 - THE_W / 2);
  });

  it('màn hình hẹp hơn cả thẻ thì vẫn không sinh giá trị âm', () => {
    const v = tinhViTriThe(hcn(10, 10), THE_W, THE_H, 200, 300);
    expect(v.left).toBeGreaterThanOrEqual(0);
    expect(v.top).toBeGreaterThanOrEqual(0);
  });
});

describe('tinhDuongChi — nối đúng mép theo phía đã chọn', () => {
  it('phía dưới: đi từ mép TRÊN của thẻ tới mép DƯỚI của mục tiêu', () => {
    const muc = hcn(400, 50);
    const v = tinhViTriThe(muc, THE_W, THE_H, MAN_W, MAN_H);
    const d = tinhDuongChi(muc, v, THE_W, THE_H);
    expect(d.y1).toBe(v.top);
    expect(d.y2).toBe(muc.y + muc.height);
    expect(d.x2).toBe(muc.x + muc.width / 2);
  });

  it('phía trên: đi từ mép DƯỚI của thẻ tới mép TRÊN của mục tiêu', () => {
    const muc = hcn(400, 760);
    const v = tinhViTriThe(muc, THE_W, THE_H, MAN_W, MAN_H);
    const d = tinhDuongChi(muc, v, THE_W, THE_H);
    expect(d.y1).toBe(v.top + THE_H);
    expect(d.y2).toBe(muc.y);
  });

  it('phía phải: đi từ mép TRÁI của thẻ tới mép PHẢI của mục tiêu', () => {
    const muc = hcn(100, 10, 100, 780);
    const v = tinhViTriThe(muc, THE_W, THE_H, MAN_W, MAN_H);
    const d = tinhDuongChi(muc, v, THE_W, THE_H);
    expect(v.phia).toBe('phai');
    expect(d.x1).toBe(v.left);
    expect(d.x2).toBe(muc.x + muc.width);
  });

  it('không sinh NaN ở bất kỳ phía nào', () => {
    [hcn(0, 0), hcn(950, 770), hcn(500, 400), hcn(100, 10, 100, 780)].forEach((muc) => {
      const v = tinhViTriThe(muc, THE_W, THE_H, MAN_W, MAN_H);
      const d = tinhDuongChi(muc, v, THE_W, THE_H);
      [d.x1, d.y1, d.x2, d.y2].forEach((n) => expect(Number.isNaN(n)).toBe(false));
    });
  });
});
```

- [ ] **Bước 1.4: Chạy cho thất bại**

```bash
cd frontend && npx vitest run src/components/tour/viTri.test.ts
```

Kỳ vọng: FAIL — không tìm thấy module.

- [ ] **Bước 1.5: Tạo `frontend/src/components/tour/viTri.ts`**

```ts
// ============================================================
// Hàm THUẦN tính chỗ đặt thẻ chú thích và toạ độ đường chỉ.
// KHÔNG đọc `window` ở đây — mọi kích thước truyền vào bằng tham số, để test được.
// ============================================================

import type { HinhChuNhat, PhiaDat } from './types';

/** Chừa mép màn hình. */
export const LE = 8;
/** Khoảng hở giữa thẻ chú thích và vùng sáng. */
export const KHOANG_CACH = 16;
/** Bề rộng thẻ chú thích (bị thu lại khi màn hẹp). */
export const RONG_THE = 320;

export interface ViTriThe {
  top: number;
  left: number;
  phia: PhiaDat;
}

export interface DoanThang {
  x1: number; y1: number; x2: number; y2: number;
}

/** Kẹp `v` vào [min, max]. Khoảng rỗng (max < min) thì trả min — tránh sinh NaN. */
export function ganTrongKhoang(v: number, min: number, max: number): number {
  if (max < min) return min;
  if (v < min) return min;
  if (v > max) return max;
  return v;
}

/** Chọn phía còn đủ chỗ để đặt thẻ. Ưu tiên dưới → trên → phải → trái. */
export function chonPhia(
  muc: HinhChuNhat, theW: number, theH: number, manW: number, manH: number,
): PhiaDat {
  const duoi = manH - (muc.y + muc.height);
  const tren = muc.y;
  const phai = manW - (muc.x + muc.width);
  const trai = muc.x;

  const canDoc = theH + KHOANG_CACH + LE;
  const canNgang = theW + KHOANG_CACH + LE;

  if (duoi >= canDoc) return 'duoi';
  if (tren >= canDoc) return 'tren';
  if (phai >= canNgang) return 'phai';
  if (trai >= canNgang) return 'trai';

  // Không phía nào đủ chỗ (mục tiêu quá to) — chọn phía rộng hơn rồi để bước kẹp lo phần còn lại.
  return duoi >= tren ? 'duoi' : 'tren';
}

export function tinhViTriThe(
  muc: HinhChuNhat, theW: number, theH: number, manW: number, manH: number,
): ViTriThe {
  const phia = chonPhia(muc, theW, theH, manW, manH);

  let top = 0;
  let left = 0;
  if (phia === 'duoi') {
    top = muc.y + muc.height + KHOANG_CACH;
    left = muc.x + muc.width / 2 - theW / 2;
  } else if (phia === 'tren') {
    top = muc.y - KHOANG_CACH - theH;
    left = muc.x + muc.width / 2 - theW / 2;
  } else if (phia === 'phai') {
    left = muc.x + muc.width + KHOANG_CACH;
    top = muc.y + muc.height / 2 - theH / 2;
  } else {
    left = muc.x - KHOANG_CACH - theW;
    top = muc.y + muc.height / 2 - theH / 2;
  }

  return {
    phia,
    top: ganTrongKhoang(top, LE, manH - theH - LE),
    left: ganTrongKhoang(left, LE, manW - theW - LE),
  };
}

/** Đoạn thẳng nối mép thẻ chú thích tới mép gần nhất của vùng sáng. */
export function tinhDuongChi(
  muc: HinhChuNhat, the: ViTriThe, theW: number, theH: number,
): DoanThang {
  const tamMucX = muc.x + muc.width / 2;
  const tamMucY = muc.y + muc.height / 2;
  const tamTheX = the.left + theW / 2;
  const tamTheY = the.top + theH / 2;

  if (the.phia === 'duoi') {
    return { x1: tamTheX, y1: the.top, x2: tamMucX, y2: muc.y + muc.height };
  }
  if (the.phia === 'tren') {
    return { x1: tamTheX, y1: the.top + theH, x2: tamMucX, y2: muc.y };
  }
  if (the.phia === 'phai') {
    return { x1: the.left, y1: tamTheY, x2: muc.x + muc.width, y2: tamMucY };
  }
  return { x1: the.left + theW, y1: tamTheY, x2: muc.x, y2: tamMucY };
}
```

- [ ] **Bước 1.6: Chạy cho xanh**

```bash
cd frontend && npx vitest run src/components/tour/viTri.test.ts
```

- [ ] **Bước 1.7: Tạo `frontend/src/components/tour/daXem.ts`**

```ts
// ============================================================
// Ghi nhớ "đã xem hướng dẫn game này chưa" — CHỈ để ẩn chấm báo ở sảnh.
// Tuyệt đối KHÔNG dùng để tự động mở tour.
// ============================================================

function khoa(gameId: string): string {
  return `huongdan-daxem-${gameId}`;
}

export function daXemTour(gameId: string): boolean {
  try {
    return localStorage.getItem(khoa(gameId)) === '1';
  } catch {
    return false;   // trình duyệt chặn localStorage thì coi như chưa xem
  }
}

export function danhDauDaXem(gameId: string): void {
  try {
    localStorage.setItem(khoa(gameId), '1');
  } catch {
    /* chặn thì thôi, không phải lỗi đáng báo */
  }
}
```

- [ ] **Bước 1.8: Tạo `frontend/src/components/tour/TourOverlay.tsx`**

```tsx
// ============================================================
// Lớp phủ tour: khoét lỗ sáng quanh phần tử, vẽ đường chỉ, hiện thẻ chú thích.
//
// QUAN TRỌNG: luôn tìm phần tử TRONG `#tour-san-khau`. Khi tour mở giữa ván thật,
// trên màn có HAI bản của cùng component game — querySelector trần trụi sẽ bắt nhầm
// phần tử của ván THẬT. Xem mục "CÁI BẪY LỚN NHẤT" trong plan.
// ============================================================

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { HinhChuNhat, TourStep } from './types';
import { RONG_THE, tinhDuongChi, tinhViTriThe } from './viTri';

interface Props {
  steps: TourStep[];
  buoc: number;
  onTruoc: () => void;
  onSau: () => void;
  onDong: () => void;
  /** Dòng cảnh báo hiện ở đầu thẻ (dùng khi mở tour giữa ván thật). */
  canhBao?: string;
}

/** Nới lỗ sáng ra vài pixel cho dễ nhìn. */
const NOI = 6;

export function TourOverlay({ steps, buoc, onTruoc, onSau, onDong, canhBao }: Props) {
  const step = steps[buoc];
  const theRef = useRef<HTMLDivElement>(null);
  const [muc, setMuc] = useState<HinhChuNhat | null>(null);
  const [caoThe, setCaoThe] = useState(180);
  const [man, setMan] = useState({ w: 1024, h: 768 });

  // Đo phần tử được trỏ tới. PHẢI đợi một khung hình để ván giả của bước mới render xong —
  // đo ngay lập tức sẽ bắt được vị trí của bước TRƯỚC ĐÓ.
  useLayoutEffect(() => {
    let huy = false;
    const doLai = () => {
      if (huy) return;
      setMan({ w: window.innerWidth, h: window.innerHeight });
      const el = document.querySelector(`#tour-san-khau [data-tour="${step.anchor}"]`);
      if (!el) {
        console.warn(`[tour] Không tìm thấy điểm neo "${step.anchor}" — bỏ phần tô sáng.`);
        setMuc(null);
        return;
      }
      const r = el.getBoundingClientRect();
      setMuc({ x: r.x, y: r.y, width: r.width, height: r.height });
    };
    const id = requestAnimationFrame(doLai);
    window.addEventListener('resize', doLai);
    return () => {
      huy = true;
      cancelAnimationFrame(id);
      window.removeEventListener('resize', doLai);
    };
  }, [step.anchor, buoc]);

  // Đo chiều cao thật của thẻ — nội dung mỗi bước dài ngắn khác nhau.
  useLayoutEffect(() => {
    if (theRef.current) setCaoThe(theRef.current.offsetHeight);
  }, [buoc, step.body, step.title]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDong();
      else if (e.key === 'ArrowRight') onSau();
      else if (e.key === 'ArrowLeft') onTruoc();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDong, onSau, onTruoc]);

  const rongThe = Math.min(RONG_THE, man.w - 2 * 8);
  const viTri = muc ? tinhViTriThe(muc, rongThe, caoThe, man.w, man.h) : null;
  const duong = muc && viTri ? tinhDuongChi(muc, viTri, rongThe, caoThe) : null;
  const cuoiCung = buoc === steps.length - 1;

  return (
    <div
      className="fixed inset-0 z-[9999]"
      role="dialog"
      aria-modal="true"
      aria-label="Hướng dẫn chơi"
    >
      <svg className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
        <defs>
          <mask id="tour-mask">
            {/* Trắng = tối đi, đen = khoét thủng. */}
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            {muc && (
              <rect
                x={muc.x - NOI} y={muc.y - NOI}
                width={muc.width + NOI * 2} height={muc.height + NOI * 2}
                rx="12" fill="black"
              />
            )}
          </mask>
        </defs>
        <rect x="0" y="0" width="100%" height="100%" fill="rgba(2,6,23,0.82)" mask="url(#tour-mask)" />
        {muc && (
          <rect
            x={muc.x - NOI} y={muc.y - NOI}
            width={muc.width + NOI * 2} height={muc.height + NOI * 2}
            rx="12" fill="none" stroke="rgb(34,211,238)" strokeWidth="2"
          />
        )}
        {duong && (
          <>
            <line
              x1={duong.x1} y1={duong.y1} x2={duong.x2} y2={duong.y2}
              stroke="rgb(34,211,238)" strokeWidth="2" strokeDasharray="5 4"
            />
            <circle cx={duong.x2} cy={duong.y2} r="4" fill="rgb(34,211,238)" />
          </>
        )}
      </svg>

      <div
        ref={theRef}
        style={
          viTri
            ? { top: viTri.top, left: viTri.left, width: rongThe }
            : { top: '50%', left: '50%', width: rongThe, transform: 'translate(-50%, -50%)' }
        }
        className="absolute bg-slate-900 border border-cyan-500/40 rounded-2xl p-4 shadow-2xl"
      >
        {canhBao && (
          <p className="text-[10px] font-bold text-amber-400 mb-2">⚠️ {canhBao}</p>
        )}

        <div className="flex items-start justify-between gap-2 mb-1.5">
          <h3 className="text-sm font-black text-cyan-300">{step.title}</h3>
          <button
            onClick={onDong}
            aria-label="Đóng hướng dẫn"
            className="text-slate-500 hover:text-slate-200 shrink-0 p-0.5"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">{step.body}</p>

        <div className="flex items-center justify-between mt-4 gap-2">
          <button
            onClick={onDong}
            className="text-[11px] text-slate-500 hover:text-slate-300 underline"
          >
            Bỏ qua
          </button>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-500 tabular-nums">
              {buoc + 1}/{steps.length}
            </span>
            <button
              onClick={onTruoc}
              disabled={buoc === 0}
              aria-label="Bước trước"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30"
            >
              <ChevronLeft size={14} aria-hidden="true" />
            </button>
            <button
              onClick={onSau}
              className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-bold flex items-center gap-1"
            >
              {cuoiCung ? 'Xong' : 'Tiếp theo'}
              {!cuoiCung && <ChevronRight size={14} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Bước 1.9: Tạo `frontend/src/components/tour/TourModal.tsx`**

```tsx
// ============================================================
// Modal hướng dẫn: render component THẬT của game với một ván GIẢ, rồi phủ overlay lên.
// Ván giả chỉ để nhìn — `pointer-events-none` nên bấm nhầm không làm gì.
// ============================================================

import { useState } from 'react';
import { GAME_VIEWS } from '../../games/registry';
import { TOI, type TourScript } from './types';
import { TourOverlay } from './TourOverlay';
import { danhDauDaXem } from './daXem';

interface Props {
  script: TourScript;
  onDong: () => void;
  /** Cảnh báo hiện ở đầu thẻ chú thích (dùng khi mở giữa ván thật). */
  canhBao?: string;
}

export function TourModal({ script, onDong, canhBao }: Props) {
  const [buoc, setBuoc] = useState(0);
  const step = script.steps[buoc];
  const View = GAME_VIEWS[script.gameId];

  const dong = () => {
    danhDauDaXem(script.gameId);
    onDong();
  };
  const sau = () => (buoc >= script.steps.length - 1 ? dong() : setBuoc(buoc + 1));
  const truoc = () => setBuoc((b) => Math.max(0, b - 1));

  return (
    <div className="fixed inset-0 z-[9990] bg-slate-950 overflow-hidden">
      {/*
        id="tour-san-khau" là BẮT BUỘC: TourOverlay chỉ tìm điểm neo bên trong thẻ này.
        Không có nó thì khi mở tour giữa ván thật, overlay sẽ bắt nhầm phần tử của ván thật.
      */}
      <div
        id="tour-san-khau"
        className="absolute inset-0 p-4 overflow-hidden pointer-events-none select-none"
        aria-hidden="true"
      >
        {View ? (
          <View
            view={step.view}
            playerId={TOI}
            isHost={false}
            sendAction={() => {}}
            restartGame={() => {}}
          />
        ) : (
          <p className="text-slate-500 text-sm">Chưa có giao diện cho game "{script.gameId}".</p>
        )}
      </div>

      <TourOverlay
        steps={script.steps}
        buoc={buoc}
        onTruoc={truoc}
        onSau={sau}
        onDong={dong}
        canhBao={canhBao}
      />
    </div>
  );
}
```

- [ ] **Bước 1.10: Tạo `frontend/src/games/tourRegistry.ts`**

Ở task này để RỖNG. Mỗi task sau thêm đúng 1 dòng.

```ts
// ============================================================
// Bảng tra kịch bản hướng dẫn. Thêm game mới = thêm đúng 1 dòng vào TOUR_SCRIPTS.
// ============================================================

import type { TourScript } from '../components/tour/types';

export const TOUR_SCRIPTS: Record<string, TourScript> = {
  // coup: coupTour,          ← Task 2 thêm
  // skull: skullTour,        ← Task 3 thêm
  // nothanks: noThanksTour,  ← Task 4 thêm
};

/** Game này đã có hướng dẫn tương tác chưa. */
export function coTour(gameId: string | null | undefined): boolean {
  return !!gameId && !!TOUR_SCRIPTS[gameId];
}
```

- [ ] **Bước 1.11: Cổng chất lượng**

```bash
cd frontend && npx tsc -b && npm run build && npx vitest run
cd backend && npm test
```

Frontend phải **> 56 test xanh**, backend **đúng 705**.

> `TourModal` và `TourOverlay` chưa ai dùng nên `vite build` có thể loại chúng khỏi bundle —
> điều đó bình thường ở task này.

- [ ] **Bước 1.12: Commit**

```bash
git add frontend/src/components/tour frontend/src/games/tourRegistry.ts
git commit -m "feat(tour): khung huong dan choi tuong tac dung chung"
```

---

# Task 2 — Kịch bản Đảo Chính + nối dây vào sảnh và vào game

Đây là task đầu tiên **nhìn thấy kết quả**, cũng là task phát hiện khung tour ở Task 1 có sai gì không.

**Files:**
- Create: `frontend/src/games/coup/tour.ts`
- Modify: `frontend/src/games/coup/CoupView.tsx` (**chỉ thêm `data-tour`**),
  `frontend/src/games/tourRegistry.ts` (+1 dòng),
  `frontend/src/components/GameLobby.tsx`, `frontend/src/components/MiniGameScreen.tsx`

- [ ] **Bước 2.1: Tạo `frontend/src/games/coup/tour.ts`**

```ts
// ============================================================
// Kịch bản hướng dẫn Đảo Chính.
// Ván ở đây là ván GIẢ — chỉ để nhìn, không nối với server.
// Spec: docs/superpowers/specs/2026-08-09-huong-dan-choi-design.md §8
// ============================================================

import { TOI, type TourScript } from '../../components/tour/types';
import type { CoupPlayerView, CoupRole, CoupViewState } from './types';

/**
 * Tên các điểm neo. CoupView.tsx và file này đều dùng bảng này, nên gõ sai là `tsc` đỏ ngay —
 * đó là lý do không cần test runtime cho phần điểm neo.
 */
export const NEO = {
  luoiNguoiChoi: 'coup-luoi-nguoi-choi',
  theCuaToi: 'coup-the-cua-toi',
  xuCuaToi: 'coup-xu-cua-toi',
  luoiHanhDong: 'coup-luoi-hanh-dong',
  nutThue: 'coup-nut-thue',
  nutPhanUng: 'coup-nut-phan-ung',
  chonLa: 'coup-chon-la',
  dongHo: 'coup-dong-ho',
} as const;

/**
 * Một người chơi giả.
 * Lá của NGƯỜI KHÁC phải để `role: null` — đúng như `viewFor` bên server làm. Nếu để lộ vai
 * thật thì ván giả dạy sai: người học tưởng mình nhìn được bài đối thủ.
 */
function nguoi(
  id: string, name: string, color: string, coins: number, vai: [CoupRole, CoupRole],
): CoupPlayerView {
  const cuaToi = id === TOI;
  return {
    id, name, color, coins,
    eliminated: false,
    influences: vai.map((r) => ({ role: cuaToi ? r : null, revealed: false })),
    hiddenCount: 2,
  };
}

function banChoi(): CoupPlayerView[] {
  return [
    nguoi(TOI, 'Bạn', '#38bdf8', 3, ['duke', 'contessa']),
    nguoi('an', 'An', '#f472b6', 5, ['assassin', 'captain']),
    nguoi('binh', 'Bình', '#a3e635', 2, ['ambassador', 'duke']),
  ];
}

function van(tuy: Partial<CoupViewState> = {}): CoupViewState {
  return {
    roomCode: 'DEMO',
    players: banChoi(),
    phase: 'awaiting_action',
    activePlayerIndex: 0,
    pending: null,
    reaction: null,
    pendingLoss: [],
    exchangeDraw: [],
    exchangeDrawCount: 0,
    exchangePlayerId: null,
    deckCount: 9,
    winnerIds: [],
    finished: false,
    logs: ['Bắt đầu ván Đảo Chính — mỗi người 2 lá úp và 2 xu.'],
    ...tuy,
  };
}

/** An khai Thuế, cả bàn đang được quyền thách. Bình đã cho qua, còn chờ bạn. */
const VAN_DANG_THACH = van({
  activePlayerIndex: 1,
  phase: 'awaiting_challenge',
  pending: {
    kind: 'tax', actorId: 'an', targetId: null,
    claimedRole: 'duke', blockerId: null, blockRole: null,
  },
  reaction: { kind: 'challenge', eligibleIds: [TOI, 'binh'], respondedIds: ['binh'] },
});

/** An Ám sát bạn; chỉ bạn (mục tiêu) được quyền chặn. */
const VAN_DANG_CHAN = van({
  activePlayerIndex: 1,
  phase: 'awaiting_block',
  pending: {
    kind: 'assassinate', actorId: 'an', targetId: TOI,
    claimedRole: 'assassin', blockerId: null, blockRole: null,
  },
  reaction: { kind: 'block', eligibleIds: [TOI], respondedIds: [] },
});

export const coupTour: TourScript = {
  gameId: 'coup',
  displayName: 'Đảo Chính',
  steps: [
    {
      anchor: NEO.luoiNguoiChoi,
      title: 'Mục tiêu: còn lại sau cùng',
      body: 'Không tính điểm, không đếm xu. Ai còn bài trên bàn cuối cùng thì thắng. Một ván thường xong trong khoảng 10 phút.',
      view: van(),
    },
    {
      anchor: NEO.theCuaToi,
      title: 'Hai lá úp là hai mạng',
      body: 'Chỉ bạn thấy vai của mình, người khác chỉ thấy mặt sau. Mỗi lần bị phạt bạn phải lật một lá cho cả bàn xem. Lật hết hai lá là bị loại.',
      view: van(),
    },
    {
      anchor: NEO.xuCuaToi,
      title: 'Xu dùng để mua đòn mạnh',
      body: 'Ám sát tốn 3 xu, Đảo chính tốn 7 xu và không ai cản được. Từ 10 xu trở lên bạn BẮT BUỘC phải Đảo chính, không được làm gì khác.',
      view: van(),
    },
    {
      anchor: NEO.luoiHanhDong,
      title: 'Bảy hành động',
      body: 'Ba hành động an toàn không cần vai gì: Thu nhập, Viện trợ, Đảo chính. Bốn hành động còn lại đòi bạn phải có đúng vai — hoặc dám nói là có.',
      view: van(),
    },
    {
      anchor: NEO.nutThue,
      title: 'Điểm mấu chốt: bạn được phép BỊA',
      body: 'Bấm Thuế nghĩa là tuyên bố "tôi có Công Tước", kể cả khi bạn không có. Không ai được xem bài bạn. Toàn bộ game xoay quanh đúng chỗ này.',
      view: van(),
    },
    {
      anchor: NEO.nutPhanUng,
      title: 'Nhưng ai cũng được thách',
      body: 'An vừa tự nhận là Công Tước. Nếu bạn nghĩ An bịa thì bấm Thách — An sẽ phải lật bài ra chứng minh, và nếu bịa thật thì An mất một lá.',
      view: VAN_DANG_THACH,
    },
    {
      anchor: NEO.chonLa,
      title: 'Thách hụt thì chính bạn trả giá',
      body: 'An có Công Tước thật, nên người mất lá là bạn: chọn một lá để lật bỏ. Thách bừa rất đắt — đó là thứ khiến việc bịa vẫn có lời.',
      view: van({ phase: 'awaiting_lose_influence', pendingLoss: [TOI] }),
    },
    {
      anchor: NEO.nutPhanUng,
      title: 'Bị nhắm thì vẫn còn cửa chặn',
      body: 'An định Ám sát bạn. Bạn có thể tự nhận là Nữ Bá Tước để chặn — thật hay bịa đều được. Nhưng An lại có quyền thách ngược lại lời chặn đó.',
      view: VAN_DANG_CHAN,
    },
    {
      anchor: NEO.dongHo,
      title: 'Hai mươi giây cho mỗi lượt',
      body: 'Hết giờ là máy quyết thay bạn: đang chờ phản ứng thì tính là cho qua, đang tới lượt thì tự Thu nhập. Đừng cân nhắc quá lâu.',
      view: VAN_DANG_CHAN,
    },
  ],
};
```

- [ ] **Bước 2.2: Gắn 8 điểm neo vào `CoupView.tsx`**

> **CHỈ THÊM THUỘC TÍNH.** Không đổi class, không đổi cấu trúc, không đổi logic.

Thêm import ở đầu file:

```tsx
import { NEO } from './tour';
```

Rồi thêm `data-tour` vào đúng 8 chỗ sau:

| # | Tìm thẻ JSX | Thêm |
|---|---|---|
| 1 | `<div className="grid grid-cols-2 sm:grid-cols-3 gap-2">` (bọc `s.players.map(...TheNguoiChoi...)`, gần cuối file) | `data-tour={NEO.luoiNguoiChoi}` |
| 2 | Trong `TheNguoiChoi`: thẻ `<div className={\`p-3 rounded-2xl border transition-all ...\`}>` ngoài cùng | `data-tour={laToi ? NEO.theCuaToi : undefined}` |
| 3 | Trong `TheNguoiChoi`: `<span className="text-[11px] text-amber-400 font-bold flex items-center gap-0.5 shrink-0">` (hiện số xu) | `data-tour={laToi ? NEO.xuCuaToi : undefined}` |
| 4 | `<div className="grid grid-cols-2 sm:grid-cols-4 gap-2">` (lưới 7 nút hành động) | `data-tour={NEO.luoiHanhDong}` |
| 5 | `<button key={kind} type="button" disabled={biKhoa} ...>` (nút hành động trong `.map`) | `data-tour={kind === 'tax' ? NEO.nutThue : undefined}` |
| 6 | `<div className="flex gap-2 justify-center flex-wrap">` (hàng nút Thách/Chặn/Cho qua trong nhánh cửa sổ phản ứng) | `data-tour={NEO.nutPhanUng}` |
| 7 | `<div className="flex gap-3 justify-center">` (hai nút chọn lá trong nhánh `toiPhaiChonLa`) | `data-tour={NEO.chonLa}` |
| 8 | Trong component `DongHo`: thẻ `<p className="text-[11px] text-slate-500 flex items-center justify-center gap-1 mt-2">` | `data-tour={NEO.dongHo}` |

> Chỗ #8: `DongHo` được gọi ở 4 nhánh khác nhau nhưng mỗi lúc chỉ có một nhánh render, nên
> dùng chung một điểm neo là đúng, không phải lỗi.

- [ ] **Bước 2.3: Đăng ký vào `frontend/src/games/tourRegistry.ts`**

```ts
import type { TourScript } from '../components/tour/types';
import { coupTour } from './coup/tour';

export const TOUR_SCRIPTS: Record<string, TourScript> = {
  coup: coupTour,
  // skull: skullTour,        ← Task 3 thêm
  // nothanks: noThanksTour,  ← Task 4 thêm
};
```

(Giữ nguyên hàm `coTour` bên dưới.)

- [ ] **Bước 2.4: Thêm nút vào sảnh — `frontend/src/components/GameLobby.tsx`**

Thêm import (đặt cạnh các import sẵn có):

```tsx
import { TourModal } from './tour/TourModal';
import { TOUR_SCRIPTS, coTour } from '../games/tourRegistry';
import { daXemTour } from './tour/daXem';
```

Trong thân component, thêm hai dòng cạnh các `useState` sẵn có:

```tsx
const [moTour, setMoTour] = useState(false);
const gameIdHienTai = roomSettings?.gameId ?? 'monopoly';
```

> Nếu trong file đã có biến tính `roomSettings?.gameId ?? 'monopoly'` ở nhiều chỗ thì **cứ để
> nguyên chúng**, chỉ thêm biến mới này. Đừng dọn dẹp — ngoài phạm vi task.

Ngay **sau** khối `{/* Chọn game ... */}` (khối `<div className="mb-5">` bọc `<GamePicker .../>`),
thêm:

```tsx
{/* Hướng dẫn chơi tương tác — chỉ hiện với game đã có kịch bản */}
{coTour(gameIdHienTai) && (
  <div className="mb-5">
    <button
      type="button"
      onClick={() => setMoTour(true)}
      className="w-full py-2.5 rounded-xl border border-cyan-500/30 bg-cyan-950/20 hover:bg-cyan-950/40 text-cyan-300 text-xs font-bold flex items-center justify-center gap-2 transition"
    >
      📖 Xem hướng dẫn chơi {TOUR_SCRIPTS[gameIdHienTai].displayName}
      {!daXemTour(gameIdHienTai) && (
        <span
          className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"
          title="Bạn chưa xem hướng dẫn game này"
        />
      )}
    </button>
  </div>
)}
```

Và ngay **trước** thẻ đóng ngoài cùng của component (cuối phần `return`), thêm:

```tsx
{moTour && coTour(gameIdHienTai) && (
  <TourModal script={TOUR_SCRIPTS[gameIdHienTai]} onDong={() => setMoTour(false)} />
)}
```

- [ ] **Bước 2.5: Thêm nút `?` vào `frontend/src/components/MiniGameScreen.tsx`**

Đây cũng là chỗ vá lỗ hổng "3 game mini không có nút trợ giúp nào".

Thêm import:

```tsx
import { useState } from 'react';           // nếu file chưa import useState thì thêm
import { HelpCircle } from 'lucide-react';  // thêm vào danh sách icon sẵn có
import { TourModal } from './tour/TourModal';
import { TOUR_SCRIPTS, coTour } from '../games/tourRegistry';
```

Thêm state cạnh `const [muted, setMuted] = useState(isSoundMuted());`:

```tsx
const [moTour, setMoTour] = useState(false);
```

Trong `<header>`, ngay **trước** nút tắt/bật âm thanh, thêm:

```tsx
{coTour(gameId) && (
  <button
    onClick={() => setMoTour(true)}
    aria-label="Mở hướng dẫn chơi"
    title="Hướng dẫn chơi"
    className="p-1.5 rounded-lg hover:bg-slate-800"
  >
    <HelpCircle size={16} aria-hidden="true" />
  </button>
)}
```

Và ngay **trước** thẻ đóng ngoài cùng của component, thêm:

```tsx
{moTour && coTour(gameId) && (
  <TourModal
    script={TOUR_SCRIPTS[gameId]}
    onDong={() => setMoTour(false)}
    canhBao="Ván vẫn đang chạy — đồng hồ không dừng."
  />
)}
```

- [ ] **Bước 2.6: Cổng chất lượng**

```bash
cd frontend && npx tsc -b && npm run build && npx vitest run
cd backend && npm test
```

- [ ] **Bước 2.7: Commit**

```bash
git add frontend/src/games/coup/tour.ts frontend/src/games/coup/CoupView.tsx frontend/src/games/tourRegistry.ts frontend/src/components/GameLobby.tsx frontend/src/components/MiniGameScreen.tsx
git commit -m "feat(tour): kich ban huong dan Dao Chinh va noi vao sanh"
```

---

# Task 3 — Kịch bản Sọ & Hoa Hồng

Từ đây trở đi chỉ còn lặp lại khuôn mẫu của Task 2: viết kịch bản, gắn điểm neo, thêm 1 dòng
vào registry. **Không đụng gì tới khung tour, sảnh, hay MiniGameScreen nữa.**

**Files:**
- Create: `frontend/src/games/skull/tour.ts`
- Modify: `frontend/src/games/skull/SkullView.tsx` (**chỉ thêm `data-tour`**),
  `frontend/src/games/tourRegistry.ts` (+1 dòng)

- [ ] **Bước 3.1: Tạo `frontend/src/games/skull/tour.ts`**

```ts
// ============================================================
// Kịch bản hướng dẫn Sọ & Hoa Hồng. Ván ở đây là ván GIẢ.
// ============================================================

import { TOI, type TourScript } from '../../components/tour/types';
import type { SkullCard, SkullPlayerView, SkullViewState } from './types';

export const NEO = {
  luoiTham: 'skull-luoi-tham',
  thamCuaToi: 'skull-tham-cua-toi',
  soLanThang: 'skull-so-lan-thang',
  thanhDieuKhien: 'skull-thanh-dieu-khien',
  nutChonThe: 'skull-nut-chon-the',
  oKhaiGia: 'skull-o-khai-gia',
  nutDauGia: 'skull-nut-dau-gia',
} as const;

/**
 * Cả bàn, ai cũng đã đặt `soTheDat` thẻ xuống chồng.
 * Thẻ của NGƯỜI KHÁC để `hand: []` và `stack: []` — đúng như `viewFor` bên server, chỉ lộ
 * số lượng. Để lộ loại thẻ là dạy sai người học.
 */
function banChoi(soTheDat = 0): SkullPlayerView[] {
  const lam = (id: string, name: string, color: string): SkullPlayerView => {
    const cuaToi = id === TOI;
    const conTay = 4 - soTheDat;
    return {
      id, name, color,
      hand: cuaToi ? (['rose', 'rose', 'skull', 'rose'] as SkullCard[]).slice(0, conTay) : [],
      handCount: conTay,
      stack: cuaToi ? (Array(soTheDat).fill('rose') as SkullCard[]) : [],
      stackCount: soTheDat,
      revealed: [],
      wins: 0,
      eliminated: false,
      hasPassed: false,
      placedFirst: soTheDat > 0,
    };
  };
  return [
    lam(TOI, 'Bạn', '#38bdf8'),
    lam('an', 'An', '#f472b6'),
    lam('binh', 'Bình', '#a3e635'),
  ];
}

function van(tuy: Partial<SkullViewState> = {}): SkullViewState {
  return {
    roomCode: 'DEMO',
    players: banChoi(0),
    phase: 'placing_first',
    activePlayerIndex: 0,
    currentBid: 0,
    highestBidderId: null,
    revealCount: 0,
    mustRevealOwnStack: false,
    winnerIds: [],
    finished: false,
    logs: ['Bắt đầu ván Sọ & Hoa Hồng — mỗi người 3 Hoa và 1 Sọ.'],
    ...tuy,
  };
}

/** Bạn đã thắng thầu 1 lần — để thấy hai chấm tròn đếm thắng. */
const VAN_MOT_LAN_THANG = van({
  players: banChoi(0).map((p) => (p.id === TOI ? { ...p, wins: 1 } : p)),
});

export const skullTour: TourScript = {
  gameId: 'skull',
  displayName: 'Sọ & Hoa Hồng',
  steps: [
    {
      anchor: NEO.soLanThang,
      title: 'Thắng hai lần thầu là thắng ván',
      body: 'Hai chấm tròn này đếm số lần bạn khai lật và lật trót lọt. Đủ hai chấm là thắng cả ván — hoặc thắng luôn nếu mọi người khác đã hết thẻ.',
      view: VAN_MOT_LAN_THANG,
    },
    {
      anchor: NEO.nutChonThe,
      title: 'Ba Hoa Hồng và một Sọ',
      body: 'Mở đầu mỗi vòng, cả bàn cùng lúc đặt úp một thẻ — không theo lượt. Đặt Hoa là an toàn, đặt Sọ là gài bẫy người sau này lật phải chồng của bạn.',
      view: van(),
    },
    {
      anchor: NEO.luoiTham,
      title: 'Không ai thấy thẻ của ai',
      body: 'Bạn chỉ thấy được thẻ trong chồng của chính mình. Chồng người khác chỉ hiện số lượng — cả game là suy đoán xem ai đã giấu Sọ ở đâu.',
      view: van({ players: banChoi(1), phase: 'placing', activePlayerIndex: 1 }),
    },
    {
      anchor: NEO.oKhaiGia,
      title: 'Đặt thêm, hoặc khai lật',
      body: 'Tới lượt, bạn chọn: đặt thêm một thẻ úp nữa, hoặc khai "tôi lật được N thẻ Hoa liên tiếp". Khai xong là mở đấu giá — hết thẻ trên tay thì buộc phải khai.',
      view: van({ players: banChoi(1), phase: 'placing', activePlayerIndex: 0 }),
    },
    {
      anchor: NEO.nutDauGia,
      title: 'Đấu giá: nâng lên hoặc bỏ qua',
      body: 'An đang giữ giá 2. Bạn nâng cao hơn để giành quyền lật, hoặc bỏ qua và đứng ngoài vòng này. Ai còn lại một mình thì được lật.',
      view: van({
        players: banChoi(2), phase: 'bidding', activePlayerIndex: 0,
        currentBid: 2, highestBidderId: 'an',
      }),
    },
    {
      anchor: NEO.thanhDieuKhien,
      title: 'Lật trúng Sọ là mất một thẻ',
      body: 'Người thắng thầu phải lật hết chồng của MÌNH trước, rồi mới được chọn chồng người khác. Lật đủ số đã khai thì thắng vòng; trúng Sọ là hỏng ngay và mất vĩnh viễn một thẻ.',
      view: van({
        players: banChoi(2), phase: 'revealing', activePlayerIndex: 0,
        currentBid: 3, highestBidderId: TOI, revealCount: 1, mustRevealOwnStack: true,
      }),
    },
  ],
};
```

- [ ] **Bước 3.2: Gắn 7 điểm neo vào `SkullView.tsx`**

Thêm import: `import { NEO } from './tour';`

| # | Tìm thẻ JSX | Thêm |
|---|---|---|
| 1 | `<div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">` (bọc `s.players.map(...Tham...)`) | `data-tour={NEO.luoiTham}` |
| 2 | Trong `Tham`: thẻ `<button type="button" disabled={!chonDuoc} ...>` ngoài cùng | `data-tour={laToi ? NEO.thamCuaToi : undefined}` |
| 3 | Trong `Tham`: `<span className="text-[11px] text-amber-400 font-bold" title="Số lần thắng thầu">` | `data-tour={laToi ? NEO.soLanThang : undefined}` |
| 4 | `<div className="mt-auto border-t border-slate-900 pt-4">` (thanh điều khiển theo pha) | `data-tour={NEO.thanhDieuKhien}` |
| 5 | Trong `NutChonThe`: `<div className="flex gap-2">` ngoài cùng | `data-tour={NEO.nutChonThe}` |
| 6 | Trong nhánh `s.phase === 'placing'`: `<div className="flex items-center gap-2">` (chứa ô nhập số + nút "Khai lật … thẻ") | `data-tour={NEO.oKhaiGia}` |
| 7 | Trong nhánh `s.phase === 'bidding'`: `<div className="flex items-center gap-2">` (chứa ô nhập + "Nâng giá" + "Bỏ qua") | `data-tour={NEO.nutDauGia}` |

> ⚠️ Chỗ #6 và #7 có class **giống hệt nhau**. Phân biệt bằng nhánh pha bao ngoài: #6 nằm
> trong `{s.phase === 'placing' && (...)}`, #7 nằm trong `{s.phase === 'bidding' && (...)}`.
> Gắn nhầm thì tour vẫn chạy nhưng trỏ sai chỗ ở hai bước — kiểm tay sẽ thấy.

- [ ] **Bước 3.3: Thêm 1 dòng vào `tourRegistry.ts`**

```ts
import { skullTour } from './skull/tour';
// …
export const TOUR_SCRIPTS: Record<string, TourScript> = {
  coup: coupTour,
  skull: skullTour,
  // nothanks: noThanksTour,  ← Task 4 thêm
};
```

- [ ] **Bước 3.4: Cổng chất lượng + commit**

```bash
cd frontend && npx tsc -b && npm run build && npx vitest run
cd backend && npm test
git add frontend/src/games/skull frontend/src/games/tourRegistry.ts
git commit -m "feat(tour): kich ban huong dan So va Hoa Hong"
```

---

# Task 4 — Kịch bản Không Cảm Ơn! + chốt sổ

**Files:**
- Create: `frontend/src/games/nothanks/tour.ts`
- Modify: `frontend/src/games/nothanks/NoThanksView.tsx` (**chỉ thêm `data-tour`**),
  `frontend/src/games/tourRegistry.ts` (+1 dòng), `docs/PROGRESS.md`

- [ ] **Bước 4.1: Tạo `frontend/src/games/nothanks/tour.ts`**

```ts
// ============================================================
// Kịch bản hướng dẫn Không, Cảm Ơn!. Ván ở đây là ván GIẢ.
// ============================================================

import { TOI, type TourScript } from '../../components/tour/types';
import type { NoThanksPlayerView, NoThanksViewState } from './types';

export const NEO = {
  laBai: 'nothanks-la-bai',
  nutLay: 'nothanks-nut-lay',
  nutBoQua: 'nothanks-nut-bo-qua',
  chipCuaToi: 'nothanks-chip-cua-toi',
  dayBai: 'nothanks-day-bai',
} as const;

function van(tuy: Partial<NoThanksViewState> = {}): NoThanksViewState {
  return {
    roomCode: 'DEMO',
    players: [
      { id: TOI, name: 'Bạn', color: '#38bdf8', chips: 11, cards: [], score: 0 },
      { id: 'an', name: 'An', color: '#f472b6', chips: 9, cards: [14, 15], score: 0 },
      { id: 'binh', name: 'Bình', color: '#a3e635', chips: 11, cards: [30], score: 0 },
    ],
    deckCount: 20,
    currentCard: 23,
    chipsOnCard: 3,
    activePlayerIndex: 0,
    finished: false,
    winnerIds: [],
    logs: [],
    ...tuy,
  };
}

/** Ván giống trên nhưng sửa riêng người chơi của bạn. */
function vanVoiToi(
  sua: Partial<NoThanksPlayerView>, them: Partial<NoThanksViewState> = {},
): NoThanksViewState {
  const goc = van(them);
  return { ...goc, players: goc.players.map((p) => (p.id === TOI ? { ...p, ...sua } : p)) };
}

export const noThanksTour: TourScript = {
  gameId: 'nothanks',
  displayName: 'Không, Cảm Ơn!',
  steps: [
    {
      anchor: NEO.laBai,
      title: 'Lá giữa bàn là điểm TRỪ',
      body: 'Bộ bài từ 3 đến 35. Lá nào vào tay bạn thì cộng đúng bằng đó điểm — mà điểm THẤP nhất mới thắng. Nói cách khác, ai cũng đang né lá này.',
      view: van(),
    },
    {
      anchor: NEO.nutLay,
      title: 'Lấy lá — và lấy luôn chỗ chip trên nó',
      body: 'Mỗi lần có người từ chối, một chip lại chồng lên lá. Lấy lá là ăn trọn số chip đó, mỗi chip trừ đi một điểm. Lấy xong bạn VẪN GIỮ LƯỢT và lật lá mới.',
      view: van(),
    },
    {
      anchor: NEO.nutBoQua,
      title: 'Không, cảm ơn — trả một chip để né',
      body: 'Đặt một chip của mình lên lá rồi đẩy sang người kế. Chip vừa là tiền mua đường thoát, vừa là điểm trừ khi tính sổ — tiêu hết là hết đường.',
      view: van(),
    },
    {
      anchor: NEO.chipCuaToi,
      title: 'Hết chip là hết quyền từ chối',
      body: 'Khi bạn về 0 chip, nút từ chối khoá lại và bạn BẮT BUỘC phải nhận lá đang nằm giữa bàn, dù nó là 35 điểm. Người giỏi luôn để dành chip cho đúng lúc này.',
      view: vanVoiToi({ chips: 0 }),
    },
    {
      anchor: NEO.dayBai,
      title: 'Dãy liên tiếp chỉ tính lá nhỏ nhất',
      body: 'Bạn đang có 5-6-7 và 20-21, nhưng chỉ phải trả 5 + 12 + 20 = 37 điểm. Đây là chỗ lật ngược ván đấu: gom lá liền kề thì một lá to bỗng thành gần như miễn phí.',
      view: vanVoiToi({ cards: [5, 6, 7, 12, 20, 21] }),
    },
  ],
};
```

- [ ] **Bước 4.2: Gắn 5 điểm neo vào `NoThanksView.tsx`**

Thêm import: `import { NEO } from './tour';`

| # | Tìm thẻ JSX | Thêm |
|---|---|---|
| 1 | `<div className="relative">` (bọc lá bài và chồng chip giữa bàn) | `data-tour={NEO.laBai}` |
| 2 | `<button onClick={() => sendAction('take')} ...>` ("Lấy lá này") | `data-tour={NEO.nutLay}` |
| 3 | `<button onClick={() => sendAction('pass')} ...>` ("Không, cảm ơn!") | `data-tour={NEO.nutBoQua}` |
| 4 | Trong `s.players.map`: `<span className="text-[11px] text-amber-400 font-bold flex items-center gap-1">` (số chip) | `data-tour={p.id === playerId ? NEO.chipCuaToi : undefined}` |
| 5 | Trong `s.players.map`: `<div className="flex flex-wrap gap-1 mt-2">` (dãy lá) | `data-tour={p.id === playerId ? NEO.dayBai : undefined}` |

- [ ] **Bước 4.3: Thêm 1 dòng vào `tourRegistry.ts`**

```ts
import { noThanksTour } from './nothanks/tour';
// …
export const TOUR_SCRIPTS: Record<string, TourScript> = {
  coup: coupTour,
  skull: skullTour,
  nothanks: noThanksTour,
};
```

- [ ] **Bước 4.4: Cổng chất lượng đầy đủ**

```bash
cd frontend && npx tsc -b && npm run build && npx vitest run
cd backend && npm test
```

- [ ] **Bước 4.5: Cập nhật `docs/PROGRESS.md`**

Thêm vào cuối file:

```markdown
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
```

- [ ] **Bước 4.6: Commit**

```bash
git add frontend/src/games/nothanks frontend/src/games/tourRegistry.ts docs/PROGRESS.md
git commit -m "feat(tour): kich ban huong dan Khong Cam On va chot so"
```

---

# Kiểm thử tay (người thật làm — agent không mở được trình duyệt)

```bash
cd backend && npm run dev       # cổng 5000
cd frontend && npm run dev      # cổng 5173
```

Mở 1 tab, tạo phòng. Với **từng game trong ba game**:

- [ ] Chọn game ở sảnh → nút "📖 Xem hướng dẫn chơi …" hiện đúng tên game, có chấm xanh nhấp nháy.
- [ ] Bấm nút → tour mở, **bước 1 khoét đúng lỗ sáng quanh phần cần trỏ**.
- [ ] **Đường chỉ nối từ thẻ chú thích tới đúng vùng sáng**, không trỏ ra ngoài màn hình.
- [ ] Bấm "Tiếp theo" qua hết các bước — **mọi bước đều có vùng sáng**, không bước nào thẻ chú
      thích rơi ra giữa màn (rơi giữa màn = không tìm thấy điểm neo, xem Console).
- [ ] Mở Console (F12): **không có dòng `[tour] Không tìm thấy điểm neo`** nào.
- [ ] Bấm "Quay lại" — về đúng bước trước, vùng sáng nhảy lại đúng chỗ.
- [ ] Phím `←` `→` đi lại được, phím `Esc` đóng tour.
- [ ] Bấm "Bỏ qua" → tour đóng, quay lại sảnh, **chấm xanh biến mất**.
- [ ] Bấm lại nút hướng dẫn → mở lại được từ bước 1.

Sau đó **bắt đầu ván thật** và kiểm phần dễ hỏng nhất:

- [ ] Trong game, header có nút `?`. Bấm vào → tour mở.
- [ ] **QUAN TRỌNG NHẤT:** vùng sáng phải khoét đúng phần tử của **ván giả**, không phải của ván
      thật nằm dưới. Nếu lỗ sáng nhảy ra chỗ vô lý → `#tour-san-khau` bị làm sai, xem mục
      "CÁI BẪY LỚN NHẤT" ở đầu plan.
- [ ] Thẻ chú thích có dòng cảnh báo **"Ván vẫn đang chạy — đồng hồ không dừng."**
- [ ] Đóng tour → ván thật vẫn chạy bình thường, không mất state.
- [ ] Bấm loạn vào ván giả trong lúc tour mở → **không có gì xảy ra** (không gửi hành động lên server).

Cuối cùng:

- [ ] Thu nhỏ cửa sổ trình duyệt còn khoảng 400px ngang → thẻ chú thích **không tràn ra ngoài**.
- [ ] Vào Cờ Tỷ Phú ở sảnh → **không** có nút hướng dẫn tương tác (đúng như thiết kế), nút trợ
      giúp chữ cũ vẫn còn trong game.
