# Game #3 "Skull" (Sọ & Hoa Hồng) — Plan 3/3

> **Cho agent thực thi:** làm đúng từng bước, theo thứ tự. Các bước dùng checkbox `- [ ]`.
>
> **ĐIỀU KIỆN TIÊN QUYẾT:** Plan 1 (`2026-08-08-platform-refactor.md`) và Plan 2
> (`2026-08-08-game-nothanks.md`) đã xong toàn bộ; Cờ Tỷ Phú và "Không, Cảm Ơn!" đều chơi
> được. Nếu chưa, **dừng lại và báo**.

**Goal:** Thêm game thứ ba — *Skull* — chơi được 2–6 người. Đây là game đầu tiên có **thông
tin bí mật**, nên nó là bài kiểm tra thật cho cơ chế `viewFor()`.

**Architecture:** Giống hệt No Thanks!: `types.ts` (mô hình) → `rules.ts` (hàm thuần) →
`engine.ts` (máy trạng thái) → `module.ts` (adapter). Frontend thêm `SkullView.tsx` cắm vào
`GAME_VIEWS` sẵn có. Điểm khác biệt duy nhất: `viewFor()` phải **giấu loại thẻ** của người
khác.

**Tech Stack:** Node 18+, TypeScript 5.5, Vitest (backend); React 19, Vite, Tailwind (frontend).

**Spec:** `docs/superpowers/specs/2026-08-08-multi-game-platform-design.md` (phần C).

---

## Global Constraints

1. KHÔNG sửa `backend/src/game/*` (toàn bộ thư mục), `backend/src/platform/games/monopoly/*`,
   `backend/src/platform/games/nothanks/*`, `frontend/src/components/Board.tsx`,
   `frontend/src/components/Cell.tsx`.
2. **`cd backend && npm test` phải giữ nguyên hoặc tăng số test xanh.** Chạy `npm test` lấy
   con số mốc TRƯỚC khi bắt đầu. Tụt xuống dưới mốc = đã làm hỏng thứ gì đó → dừng, sửa.
3. Chỉ được **thêm** file mới, và **sửa đúng 3 file** này ở mức thêm-một-dòng:
   `backend/src/platform/registry.ts`, `frontend/src/games/registry.tsx`,
   `frontend/src/components/lobby/GamePicker.tsx`.
4. Comment code bằng **tiếng Việt**.
5. Mọi ngẫu nhiên đi qua tham số `rng: () => number`. **Không gọi `Math.random()` trong
   `rules.ts`.**
6. Không thêm thư viện npm. Không dùng 3D.

**CỔNG CHẤT LƯỢNG** (chạy sau mỗi task):

```bash
cd backend  && npm test && npx tsc --noEmit
cd frontend && npx tsc -b && npm run build
```

## Bài học rút từ đợt thực thi Plan 1 — đọc trước khi bắt đầu

1. **Luôn chạy `npx tsc --noEmit` kèm `npm test`.** TypeScript bắt được cả một lớp lỗi mà
   vitest không thấy. Chỗ hay vướng nhất là `viewFor` phải khớp
   `BaseGameState & Record<string, unknown>` — nếu báo lỗi kiểu thì ép qua `unknown`:
   `viewFor: (state, viewerId) => ({ … }) as unknown as BaseGameState & Record<string, unknown>`.

2. **Test KHÔNG được phụ thuộc ngẫu nhiên thật.** Ở Plan 1 có test dùng xúc xắc thật nên hỏng
   ngẫu nhiên ~1/6 số lần chạy. Trong plan này, chỗ duy nhất có ngẫu nhiên là `loseRandomCard`
   — nó nhận `rng` nên test luôn truyền `() => 0`. **Mọi test khác phải tự dựng state bằng
   tay** (gán thẳng `hand`, `stack`, `phase`…), đừng chơi thật để tới trạng thái cần kiểm.

3. **Nếu bước "viết test cho đỏ" mà test lại xanh ngay**, nói rõ trong báo cáo — thường là dấu
   hiệu test chưa kiểm đúng thứ cần kiểm.

4. **Log là một phần của hành vi.** Khi một hàm vừa đẩy log vừa gọi hàm khác cũng đẩy log, thứ
   tự các dòng có ý nghĩa với người chơi. Ở Plan 1 đã có một lỗi đúng kiểu này lọt qua vì
   không test nào bắt được.

5. **`GameModule` có ĐỦ 10 hook bắt buộc** — thiếu một cái là `tsc` đỏ ngay:
   `init`, `handleAction`, `viewFor`, `isFinished`, `onPlayerLeave`, `shouldAbort`,
   `relinkPlayer`, **`rejoinableName`**, `timerSeconds`, `onTimeout`.
   `rejoinableName` là hook thêm sau khi làm xong Plan 2 — nó trả **tên hiển thị** nếu người
   rớt mạng còn đáng chờ 60s để vào lại, hoặc `null` nếu không (đã bị loại / ván đã xong).
   Có test trong `backend/test/platform.registry.test.ts` quét đủ 10 hook cho mọi module.
   Mở `backend/src/platform/types.ts` đọc chữ ký chính xác trước khi viết module.

---

## File Structure

| File | Trách nhiệm |
|---|---|
| `backend/src/platform/games/skull/types.ts` | `SkullCard`, `SkullPhase`, `SkullPlayer`, `SkullState` |
| `backend/src/platform/games/skull/rules.ts` | Hàm thuần: đếm thẻ, tìm người kế tiếp, mất thẻ, kiểm thắng |
| `backend/src/platform/games/skull/engine.ts` | Các pha: đặt thẻ, đấu giá, lật thẻ, kết vòng |
| `backend/src/platform/games/skull/module.ts` | Adapter + **`viewFor` giấu thẻ** |
| `backend/test/skull.rules.test.ts` | Test hàm thuần |
| `backend/test/skull.bidding.test.ts` | Test pha đặt thẻ + đấu giá |
| `backend/test/skull.reveal.test.ts` | Test pha lật + kết vòng + kết ván |
| `backend/test/skull.viewFor.test.ts` | **Test chống rò rỉ thông tin** |
| `frontend/src/games/skull/types.ts` | Kiểu view phía FE |
| `frontend/src/games/skull/SkullView.tsx` | Giao diện |

---

### Task 1: Mô hình + hàm thuần

**Files:**
- Create: `backend/src/platform/games/skull/types.ts`, `rules.ts`
- Test: `backend/test/skull.rules.test.ts`

**Interfaces:**
- Produces: `SkullState`, `SkullPlayer`, `SkullCard`, `SkullPhase`, `totalOnTable`,
  `alivePlayers`, `nextAliveIndex`, `nextBidderIndex`, `cardCount`, `loseRandomCard`,
  `checkGameOver` — Task 2, 3 dùng.

- [ ] **Bước 1: Viết test thất bại**

Tạo `backend/test/skull.rules.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import {
  totalOnTable, alivePlayers, nextAliveIndex, nextBidderIndex,
  cardCount, loseRandomCard, checkGameOver,
} from '../src/platform/games/skull/rules';
import type { SkullPlayer, SkullState } from '../src/platform/games/skull/types';

function nguoi(id: string, tuy: Partial<SkullPlayer> = {}): SkullPlayer {
  return {
    id, name: id, color: '#fff',
    hand: ['rose', 'rose', 'rose', 'skull'],
    stack: [], revealed: [], wins: 0,
    eliminated: false, hasPassed: false, placedFirst: false,
    ...tuy,
  };
}

function ban(players: SkullPlayer[], tuy: Partial<SkullState> = {}): SkullState {
  return {
    roomCode: 'ROOM', players, phase: 'placing', activePlayerIndex: 0,
    currentBid: 0, highestBidderId: null, revealCount: 0,
    mustRevealOwnStack: false, roundStarterIndex: 0,
    winnerIds: [], finished: false, logs: [],
    ...tuy,
  };
}

describe('totalOnTable', () => {
  it('đếm tổng thẻ đã đặt của mọi người', () => {
    const s = ban([
      nguoi('a', { stack: ['rose', 'rose'] }),
      nguoi('b', { stack: ['skull'] }),
      nguoi('c', {}),
    ]);
    expect(totalOnTable(s)).toBe(3);
  });

  it('không đếm thẻ đã lật', () => {
    const s = ban([nguoi('a', { stack: ['rose'], revealed: ['rose', 'rose'] })]);
    expect(totalOnTable(s)).toBe(1);
  });
});

describe('alivePlayers', () => {
  it('bỏ qua người đã bị loại', () => {
    const s = ban([nguoi('a'), nguoi('b', { eliminated: true }), nguoi('c')]);
    expect(alivePlayers(s).map((p) => p.id)).toEqual(['a', 'c']);
  });
});

describe('nextAliveIndex', () => {
  it('nhảy qua người bị loại', () => {
    const s = ban([nguoi('a'), nguoi('b', { eliminated: true }), nguoi('c')]);
    expect(nextAliveIndex(s, 0)).toBe(2);
  });
  it('quay vòng về đầu', () => {
    const s = ban([nguoi('a'), nguoi('b')]);
    expect(nextAliveIndex(s, 1)).toBe(0);
  });
  it('chỉ còn 1 người thì trả chính người đó', () => {
    const s = ban([nguoi('a'), nguoi('b', { eliminated: true })]);
    expect(nextAliveIndex(s, 0)).toBe(0);
  });
});

describe('nextBidderIndex — bỏ qua cả người đã pass', () => {
  it('nhảy qua người hasPassed', () => {
    const s = ban([nguoi('a'), nguoi('b', { hasPassed: true }), nguoi('c')]);
    expect(nextBidderIndex(s, 0)).toBe(2);
  });
  it('mọi người khác đều pass thì quay lại chính mình', () => {
    const s = ban([
      nguoi('a'),
      nguoi('b', { hasPassed: true }),
      nguoi('c', { hasPassed: true }),
    ]);
    expect(nextBidderIndex(s, 0)).toBe(0);
  });
});

describe('cardCount — bộ thẻ của một người = tay + đã đặt + đã lật', () => {
  it('cộng đủ 3 nơi', () => {
    const p = nguoi('a', { hand: ['rose'], stack: ['skull'], revealed: ['rose', 'rose'] });
    expect(cardCount(p)).toBe(4);
  });
});

describe('loseRandomCard', () => {
  it('giảm đúng 1 thẻ khỏi bộ', () => {
    const p = nguoi('a', { hand: ['rose', 'rose'], stack: ['skull'], revealed: ['rose'] });
    expect(cardCount(p)).toBe(4);
    loseRandomCard(p, () => 0);
    expect(cardCount(p)).toBe(3);
  });

  it('trả về loại thẻ đã mất', () => {
    const p = nguoi('a', { hand: ['skull'], stack: [], revealed: [] });
    expect(loseRandomCard(p, () => 0)).toBe('skull');
    expect(cardCount(p)).toBe(0);
  });

  it('bộ rỗng thì không nổ', () => {
    const p = nguoi('a', { hand: [], stack: [], revealed: [] });
    expect(() => loseRandomCard(p, () => 0)).not.toThrow();
  });
});

describe('checkGameOver', () => {
  it('null khi chưa ai đủ điều kiện thắng', () => {
    expect(checkGameOver(ban([nguoi('a'), nguoi('b')]))).toBe(null);
  });

  it('ai đạt 2 thắng thì thắng ván', () => {
    const s = ban([nguoi('a', { wins: 2 }), nguoi('b')]);
    expect(checkGameOver(s)).toEqual(['a']);
  });

  it('chỉ còn 1 người chưa bị loại thì người đó thắng', () => {
    const s = ban([nguoi('a'), nguoi('b', { eliminated: true }), nguoi('c', { eliminated: true })]);
    expect(checkGameOver(s)).toEqual(['a']);
  });
});
```

- [ ] **Bước 2: Chạy cho thất bại**

```bash
cd backend && npx vitest run test/skull.rules.test.ts
```

Kỳ vọng: FAIL — không tìm thấy module.

- [ ] **Bước 3: Tạo `backend/src/platform/games/skull/types.ts`**

```ts
// ============================================================
// Mô hình dữ liệu Skull (Sọ & Hoa Hồng)
// Spec: docs/superpowers/specs/2026-08-08-multi-game-platform-design.md §C2
// ============================================================

import { BaseGameState } from '../../types';

export type SkullCard = 'rose' | 'skull';

export type SkullPhase =
  | 'placing_first'   // mọi người đồng thời đặt thẻ đầu tiên
  | 'placing'         // theo lượt: đặt thêm thẻ hoặc mở đấu giá
  | 'bidding'         // đấu giá
  | 'revealing'       // người thắng thầu lật thẻ
  | 'round_end'       // hết vòng, chờ bấm sang vòng mới
  | 'finished';       // hết ván

export interface SkullPlayer {
  id: string;
  name: string;
  color: string;
  /** Thẻ chưa đặt. BÍ MẬT — chỉ chủ nhân được thấy loại. */
  hand: SkullCard[];
  /** Thẻ đã đặt úp. index 0 = đáy, phần tử cuối = trên cùng. BÍ MẬT. */
  stack: SkullCard[];
  /** Thẻ đã lật trong vòng này. CÔNG KHAI. */
  revealed: SkullCard[];
  wins: number;
  eliminated: boolean;
  /** Đã bỏ qua trong pha đấu giá hiện tại. */
  hasPassed: boolean;
  /** Đã đặt thẻ ở pha placing_first của vòng này. */
  placedFirst: boolean;
}

export interface SkullState extends BaseGameState {
  roomCode: string;
  players: SkullPlayer[];
  phase: SkullPhase;
  activePlayerIndex: number;
  currentBid: number;
  highestBidderId: string | null;
  /** Số thẻ đã lật trong pha revealing hiện tại. */
  revealCount: number;
  /** true khi người thắng thầu chưa lật hết chồng của CHÍNH MÌNH. */
  mustRevealOwnStack: boolean;
  /** Vòng mới bắt đầu từ ai. */
  roundStarterIndex: number;
  winnerIds: string[];
  finished: boolean;
  logs: string[];
}
```

- [ ] **Bước 4: Tạo `backend/src/platform/games/skull/rules.ts`**

```ts
// ============================================================
// Hàm thuần của Skull. KHÔNG gọi Math.random() ở đây — mọi ngẫu nhiên qua tham số `rng`.
// ============================================================

import { SkullCard, SkullPlayer, SkullState } from './types';

/** Tổng số thẻ đang úp trên bàn (không tính thẻ đã lật). */
export function totalOnTable(state: SkullState): number {
  return state.players.reduce((tong, p) => tong + p.stack.length, 0);
}

export function alivePlayers(state: SkullState): SkullPlayer[] {
  return state.players.filter((p) => !p.eliminated);
}

/** Chỉ số người còn sống kế tiếp sau `from` (quay vòng). */
export function nextAliveIndex(state: SkullState, from: number): number {
  const n = state.players.length;
  for (let b = 1; b <= n; b++) {
    const i = (from + b) % n;
    if (!state.players[i].eliminated) return i;
  }
  return from;
}

/** Như trên nhưng bỏ qua cả người đã `hasPassed`. */
export function nextBidderIndex(state: SkullState, from: number): number {
  const n = state.players.length;
  for (let b = 1; b <= n; b++) {
    const i = (from + b) % n;
    if (!state.players[i].eliminated && !state.players[i].hasPassed) return i;
  }
  return from;
}

/** Tổng số thẻ một người còn sở hữu (tay + đã đặt + đã lật). */
export function cardCount(p: SkullPlayer): number {
  return p.hand.length + p.stack.length + p.revealed.length;
}

/**
 * Bỏ 1 thẻ NGẪU NHIÊN khỏi bộ của người chơi (vĩnh viễn).
 * Đơn giản hoá có chủ ý so với luật gốc — xem spec §C1.
 * Trả về loại thẻ đã mất, hoặc null nếu bộ đã rỗng.
 */
export function loseRandomCard(p: SkullPlayer, rng: () => number): SkullCard | null {
  const boThe: SkullCard[] = [...p.hand, ...p.stack, ...p.revealed];
  if (boThe.length === 0) return null;

  const idx = Math.floor(rng() * boThe.length);
  const the = boThe[idx];

  // Xoá đúng MỘT thẻ đúng loại đó, ưu tiên lấy từ tay → đã đặt → đã lật.
  const xoaKhoi = (mang: SkullCard[]): boolean => {
    const i = mang.indexOf(the);
    if (i === -1) return false;
    mang.splice(i, 1);
    return true;
  };
  xoaKhoi(p.hand) || xoaKhoi(p.stack) || xoaKhoi(p.revealed);

  return the;
}

/** Danh sách id người thắng ván, hoặc null nếu ván chưa kết thúc. */
export function checkGameOver(state: SkullState): string[] | null {
  const thang2Lan = state.players.filter((p) => p.wins >= 2);
  if (thang2Lan.length > 0) return thang2Lan.map((p) => p.id);

  const song = alivePlayers(state);
  if (song.length === 1) return [song[0].id];

  return null;
}
```

- [ ] **Bước 5: Chạy cho xanh**

```bash
cd backend && npx vitest run test/skull.rules.test.ts && npm test
```

- [ ] **Bước 6: Commit**

```bash
git add backend/src/platform/games/skull/ backend/test/skull.rules.test.ts
git commit -m "feat(skull): mo hinh du lieu va ham thuan"
```

---

### Task 2: Pha đặt thẻ + đấu giá

**Files:**
- Create: `backend/src/platform/games/skull/engine.ts` (phần 1)
- Test: `backend/test/skull.bidding.test.ts`

**Interfaces:**
- Consumes: `rules.ts` (Task 1).
- Produces: `khoiTaoVong`, `placeFirst`, `place`, `bid`, `raise`, `pass` — Task 3 và 4 dùng.

- [ ] **Bước 1: Viết test thất bại**

Tạo `backend/test/skull.bidding.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { khoiTaoVong, placeFirst, place, bid, raise, pass } from '../src/platform/games/skull/engine';
import type { SkullPlayer, SkullState } from '../src/platform/games/skull/types';

function nguoi(id: string, tuy: Partial<SkullPlayer> = {}): SkullPlayer {
  return {
    id, name: id, color: '#fff',
    hand: ['rose', 'rose', 'rose', 'skull'],
    stack: [], revealed: [], wins: 0,
    eliminated: false, hasPassed: false, placedFirst: false,
    ...tuy,
  };
}

function ban(soNguoi = 3, tuy: Partial<SkullState> = {}): SkullState {
  const players = Array.from({ length: soNguoi }, (_, i) => nguoi(`p${i + 1}`));
  return {
    roomCode: 'ROOM', players, phase: 'placing_first', activePlayerIndex: 0,
    currentBid: 0, highestBidderId: null, revealCount: 0,
    mustRevealOwnStack: false, roundStarterIndex: 0,
    winnerIds: [], finished: false, logs: [],
    ...tuy,
  };
}

/** Cho cả bàn đặt xong thẻ đầu → state chuyển sang pha 'placing'. */
function moiNguoiDatTheDau(s: SkullState) {
  s.players.forEach((p) => placeFirst(s, p.id, 'rose'));
}

describe('placing_first — đặt đồng thời, không theo lượt', () => {
  it('ai cũng đặt được, không cần đúng lượt', () => {
    const s = ban(3);
    expect(placeFirst(s, 'p3', 'rose').ok).toBe(true);
    expect(placeFirst(s, 'p1', 'skull').ok).toBe(true);
    expect(s.players[2].stack).toEqual(['rose']);
    expect(s.players[0].stack).toEqual(['skull']);
  });

  it('không được đặt hai lần', () => {
    const s = ban(3);
    placeFirst(s, 'p1', 'rose');
    const r = placeFirst(s, 'p1', 'rose');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn đã đặt thẻ đầu tiên rồi.');
  });

  it('không có thẻ loại đó trên tay thì bị từ chối', () => {
    const s = ban(2);
    s.players[0].hand = ['rose'];
    const r = placeFirst(s, 'p1', 'skull');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn không còn thẻ loại này trên tay.');
  });

  it('mọi người đặt xong thì sang pha placing và về lượt người mở vòng', () => {
    const s = ban(3, { roundStarterIndex: 1 });
    moiNguoiDatTheDau(s);
    expect(s.phase).toBe('placing');
    expect(s.activePlayerIndex).toBe(1);
  });

  it('người bị loại không phải đặt', () => {
    const s = ban(3);
    s.players[1].eliminated = true;
    placeFirst(s, 'p1', 'rose');
    placeFirst(s, 'p3', 'rose');
    expect(s.phase).toBe('placing');
  });
});

describe('placing — đặt thêm hoặc mở đấu giá', () => {
  it('place đẩy thẻ vào chồng và chuyển lượt', () => {
    const s = ban(3); moiNguoiDatTheDau(s);
    const r = place(s, 'p1', 'rose');
    expect(r.ok).toBe(true);
    expect(s.players[0].stack).toHaveLength(2);
    expect(s.activePlayerIndex).toBe(1);
  });

  it('không phải lượt thì bị từ chối', () => {
    const s = ban(3); moiNguoiDatTheDau(s);
    const r = place(s, 'p2', 'rose');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Không phải lượt của bạn!');
  });

  it('hết thẻ trên tay thì không place được', () => {
    const s = ban(3); moiNguoiDatTheDau(s);
    s.players[0].hand = [];
    const r = place(s, 'p1', 'rose');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn hết thẻ trên tay — phải mở đấu giá.');
  });

  it('bid chuyển sang pha bidding và xoá cờ pass cũ', () => {
    const s = ban(3); moiNguoiDatTheDau(s);
    s.players[2].hasPassed = true;   // rác từ vòng trước
    const r = bid(s, 'p1', 2);
    expect(r.ok).toBe(true);
    expect(s.phase).toBe('bidding');
    expect(s.currentBid).toBe(2);
    expect(s.highestBidderId).toBe('p1');
    expect(s.players.every((p) => !p.hasPassed)).toBe(true);
    expect(s.activePlayerIndex).toBe(1);
  });

  it('bid vượt tổng thẻ trên bàn thì bị từ chối', () => {
    const s = ban(3); moiNguoiDatTheDau(s);   // 3 thẻ trên bàn
    const r = bid(s, 'p1', 4);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Giá tối đa là 3.');
  });

  it('bid nhỏ hơn 1 thì bị từ chối', () => {
    const s = ban(3); moiNguoiDatTheDau(s);
    const r = bid(s, 'p1', 0);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Giá phải từ 1 trở lên.');
  });

  it('bid chạm trần thì thắng thầu NGAY, sang pha revealing', () => {
    const s = ban(3); moiNguoiDatTheDau(s);   // 3 thẻ
    bid(s, 'p1', 3);
    expect(s.phase).toBe('revealing');
    expect(s.highestBidderId).toBe('p1');
    expect(s.revealCount).toBe(0);
    expect(s.mustRevealOwnStack).toBe(true);
  });
});

describe('bidding — nâng giá và bỏ qua', () => {
  function banDangDauGia() {
    const s = ban(3); moiNguoiDatTheDau(s);
    place(s, 'p1', 'rose');   // 4 thẻ trên bàn, lượt sang p2
    bid(s, 'p2', 1);          // p2 khai 1, lượt sang p3
    return s;
  }

  it('raise phải cao hơn giá hiện tại', () => {
    const s = banDangDauGia();
    const r = raise(s, 'p3', 1);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Phải khai cao hơn 1.');
  });

  it('raise hợp lệ thì đổi người giữ giá', () => {
    const s = banDangDauGia();
    expect(raise(s, 'p3', 2).ok).toBe(true);
    expect(s.currentBid).toBe(2);
    expect(s.highestBidderId).toBe('p3');
  });

  it('raise chạm trần thì sang revealing ngay', () => {
    const s = banDangDauGia();   // trần = 4
    raise(s, 'p3', 4);
    expect(s.phase).toBe('revealing');
    expect(s.highestBidderId).toBe('p3');
  });

  it('người đang giữ giá cao nhất KHÔNG được pass', () => {
    const s = banDangDauGia();
    s.activePlayerIndex = 1;   // ép về lượt p2 (đang giữ giá)
    const r = pass(s, 'p2');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn đang giữ giá cao nhất, không thể bỏ qua.');
  });

  it('mọi người khác pass hết thì người giữ giá thắng thầu', () => {
    const s = banDangDauGia();   // p2 giữ giá 1, lượt p3
    pass(s, 'p3');
    pass(s, 'p1');
    expect(s.phase).toBe('revealing');
    expect(s.highestBidderId).toBe('p2');
    expect(s.mustRevealOwnStack).toBe(true);
  });

  it('không pass hai lần được', () => {
    const s = banDangDauGia();
    pass(s, 'p3');
    s.activePlayerIndex = 2;
    const r = pass(s, 'p3');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn đã bỏ qua rồi.');
  });
});
```

- [ ] **Bước 2: Chạy cho thất bại**

```bash
cd backend && npx vitest run test/skull.bidding.test.ts
```

- [ ] **Bước 3: Tạo `backend/src/platform/games/skull/engine.ts`**

```ts
// ============================================================
// Máy trạng thái Skull. Mọi hàm MUTATE state tại chỗ (quy ước platform).
// Phần 1: đặt thẻ + đấu giá.  (Phần 2 — lật thẻ — thêm ở Task 3.)
// ============================================================

import { ActionResult } from '../../types';
import { SkullCard, SkullState } from './types';
import { totalOnTable, alivePlayers, nextAliveIndex, nextBidderIndex } from './rules';

const LOI_KHONG_PHAI_LUOT = 'Không phải lượt của bạn!';

function timNguoi(state: SkullState, playerId: string) {
  return state.players.find((p) => p.id === playerId);
}

function laNguoiDangLuot(state: SkullState, playerId: string): boolean {
  const p = state.players[state.activePlayerIndex];
  return !!p && p.id === playerId;
}

/** Chuyển vào pha lật thẻ cho người thắng thầu. */
export function vaoPhaLat(state: SkullState): void {
  state.phase = 'revealing';
  state.revealCount = 0;
  const winner = state.players.find((p) => p.id === state.highestBidderId);
  // Bắt buộc lật hết chồng của chính mình trước — chỉ áp dụng khi chồng đó còn thẻ.
  state.mustRevealOwnStack = !!winner && winner.stack.length > 0;
  state.logs.push(`${winner?.name ?? '?'} thắng thầu với ${state.currentBid} thẻ — bắt đầu lật!`);
}

/**
 * Dọn bàn và mở một vòng mới.
 * `batDauTuIndex` = chỉ số người mở vòng (nếu người đó đã bị loại thì tự nhảy sang người kế).
 */
export function khoiTaoVong(state: SkullState, batDauTuIndex: number): void {
  state.players.forEach((p) => {
    // Thẻ trên bàn và thẻ đã lật trở về tay chủ.
    p.hand = [...p.hand, ...p.stack, ...p.revealed];
    p.stack = [];
    p.revealed = [];
    p.hasPassed = false;
    p.placedFirst = false;
    if (p.hand.length === 0) p.eliminated = true;
  });

  const start = state.players[batDauTuIndex]?.eliminated
    ? nextAliveIndex(state, batDauTuIndex)
    : batDauTuIndex;

  state.roundStarterIndex = start;
  state.activePlayerIndex = start;
  state.phase = 'placing_first';
  state.currentBid = 0;
  state.highestBidderId = null;
  state.revealCount = 0;
  state.mustRevealOwnStack = false;
}

export function placeFirst(state: SkullState, playerId: string, card: SkullCard): ActionResult {
  if (state.phase !== 'placing_first') return { ok: false, error: 'Chưa tới lúc đặt thẻ đầu.' };
  const p = timNguoi(state, playerId);
  if (!p || p.eliminated) return { ok: false, error: 'Bạn không còn trong ván.' };
  if (p.placedFirst) return { ok: false, error: 'Bạn đã đặt thẻ đầu tiên rồi.' };

  const i = p.hand.indexOf(card);
  if (i === -1) return { ok: false, error: 'Bạn không còn thẻ loại này trên tay.' };

  p.hand.splice(i, 1);
  p.stack.push(card);
  p.placedFirst = true;

  const event = `${p.name} đã đặt thẻ đầu tiên.`;
  state.logs.push(event);

  // Mọi người còn sống đã đặt xong → sang pha theo lượt.
  if (alivePlayers(state).every((x) => x.placedFirst)) {
    state.phase = 'placing';
    state.activePlayerIndex = state.roundStarterIndex;
    state.logs.push('Tất cả đã đặt thẻ — bắt đầu lượt đặt thêm / đấu giá.');
  }
  return { ok: true, event };
}

export function place(state: SkullState, playerId: string, card: SkullCard): ActionResult {
  if (state.phase !== 'placing') return { ok: false, error: 'Không thể đặt thẻ lúc này.' };
  if (!laNguoiDangLuot(state, playerId)) return { ok: false, error: LOI_KHONG_PHAI_LUOT };

  const p = state.players[state.activePlayerIndex];
  if (p.hand.length === 0) return { ok: false, error: 'Bạn hết thẻ trên tay — phải mở đấu giá.' };

  const i = p.hand.indexOf(card);
  if (i === -1) return { ok: false, error: 'Bạn không còn thẻ loại này trên tay.' };

  p.hand.splice(i, 1);
  p.stack.push(card);
  state.activePlayerIndex = nextAliveIndex(state, state.activePlayerIndex);

  const event = `${p.name} đặt thêm một thẻ.`;
  state.logs.push(event);
  return { ok: true, event };
}

export function bid(state: SkullState, playerId: string, n: number): ActionResult {
  if (state.phase !== 'placing') return { ok: false, error: 'Không thể mở đấu giá lúc này.' };
  if (!laNguoiDangLuot(state, playerId)) return { ok: false, error: LOI_KHONG_PHAI_LUOT };

  const tran = totalOnTable(state);
  if (n < 1) return { ok: false, error: 'Giá phải từ 1 trở lên.' };
  if (n > tran) return { ok: false, error: `Giá tối đa là ${tran}.` };

  const p = state.players[state.activePlayerIndex];
  state.currentBid = n;
  state.highestBidderId = playerId;
  state.phase = 'bidding';
  state.players.forEach((x) => { x.hasPassed = false; });

  const event = `${p.name} khai lật ${n} thẻ.`;
  state.logs.push(event);

  if (n === tran) { vaoPhaLat(state); return { ok: true, event }; }

  state.activePlayerIndex = nextBidderIndex(state, state.activePlayerIndex);
  return { ok: true, event };
}

export function raise(state: SkullState, playerId: string, n: number): ActionResult {
  if (state.phase !== 'bidding') return { ok: false, error: 'Không trong pha đấu giá.' };
  if (!laNguoiDangLuot(state, playerId)) return { ok: false, error: LOI_KHONG_PHAI_LUOT };

  const p = state.players[state.activePlayerIndex];
  if (p.hasPassed) return { ok: false, error: 'Bạn đã bỏ qua rồi.' };

  const tran = totalOnTable(state);
  if (n <= state.currentBid) return { ok: false, error: `Phải khai cao hơn ${state.currentBid}.` };
  if (n > tran) return { ok: false, error: `Giá tối đa là ${tran}.` };

  state.currentBid = n;
  state.highestBidderId = playerId;

  const event = `${p.name} nâng lên ${n} thẻ.`;
  state.logs.push(event);

  if (n === tran) { vaoPhaLat(state); return { ok: true, event }; }

  state.activePlayerIndex = nextBidderIndex(state, state.activePlayerIndex);
  return { ok: true, event };
}

export function pass(state: SkullState, playerId: string): ActionResult {
  if (state.phase !== 'bidding') return { ok: false, error: 'Không trong pha đấu giá.' };
  if (!laNguoiDangLuot(state, playerId)) return { ok: false, error: LOI_KHONG_PHAI_LUOT };

  const p = state.players[state.activePlayerIndex];
  if (p.hasPassed) return { ok: false, error: 'Bạn đã bỏ qua rồi.' };
  if (playerId === state.highestBidderId) {
    return { ok: false, error: 'Bạn đang giữ giá cao nhất, không thể bỏ qua.' };
  }

  p.hasPassed = true;
  const event = `${p.name} bỏ qua.`;
  state.logs.push(event);

  // Chỉ còn đúng 1 người chưa bỏ qua → người đó thắng thầu.
  const conLai = alivePlayers(state).filter((x) => !x.hasPassed);
  if (conLai.length <= 1) {
    if (conLai.length === 1) state.highestBidderId = conLai[0].id;
    vaoPhaLat(state);
    return { ok: true, event };
  }

  state.activePlayerIndex = nextBidderIndex(state, state.activePlayerIndex);
  return { ok: true, event };
}
```

- [ ] **Bước 4: Chạy cho xanh**

```bash
cd backend && npx vitest run test/skull.bidding.test.ts && npm test
```

- [ ] **Bước 5: Commit**

```bash
git add backend/src/platform/games/skull/engine.ts backend/test/skull.bidding.test.ts
git commit -m "feat(skull): pha dat the va dau gia"
```

---

### Task 3: Pha lật thẻ + kết vòng + kết ván

**Files:**
- Modify: `backend/src/platform/games/skull/engine.ts` (thêm hàm)
- Test: `backend/test/skull.reveal.test.ts`

**Interfaces:**
- Consumes: `khoiTaoVong`, `vaoPhaLat` (Task 2), `loseRandomCard`, `checkGameOver` (Task 1).
- Produces: `reveal`, `nextRound` — Task 4 dùng.

- [ ] **Bước 1: Viết test thất bại**

Tạo `backend/test/skull.reveal.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { reveal, nextRound } from '../src/platform/games/skull/engine';
import type { SkullPlayer, SkullState } from '../src/platform/games/skull/types';

function nguoi(id: string, tuy: Partial<SkullPlayer> = {}): SkullPlayer {
  return {
    id, name: id, color: '#fff',
    hand: [], stack: [], revealed: [], wins: 0,
    eliminated: false, hasPassed: false, placedFirst: true,
    ...tuy,
  };
}

/** Bàn đang ở pha lật: p1 thắng thầu, khai `bid` thẻ. */
function banDangLat(bid: number, players: SkullPlayer[], tuy: Partial<SkullState> = {}): SkullState {
  return {
    roomCode: 'ROOM', players, phase: 'revealing', activePlayerIndex: 0,
    currentBid: bid, highestBidderId: 'p1', revealCount: 0,
    mustRevealOwnStack: players[0].stack.length > 0,
    roundStarterIndex: 0, winnerIds: [], finished: false, logs: [],
    ...tuy,
  };
}

describe('reveal — bắt buộc lật chồng của mình trước', () => {
  it('chọn chồng người khác khi chồng mình còn thẻ thì bị từ chối', () => {
    const s = banDangLat(2, [
      nguoi('p1', { hand: ['rose', 'rose'], stack: ['rose'] }),
      nguoi('p2', { hand: ['rose', 'rose'], stack: ['rose'] }),
    ]);
    const r = reveal(s, 'p1', 'p2');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn phải lật hết chồng của mình trước!');
  });

  it('lật hết chồng mình rồi thì mới chọn được người khác', () => {
    const s = banDangLat(2, [
      nguoi('p1', { hand: ['rose', 'rose'], stack: ['rose'] }),
      nguoi('p2', { hand: ['rose', 'rose'], stack: ['rose'] }),
    ]);
    expect(reveal(s, 'p1', 'p1').ok).toBe(true);
    expect(s.mustRevealOwnStack).toBe(false);
    expect(reveal(s, 'p1', 'p2').ok).toBe(true);
  });

  it('không phải người thắng thầu thì không được lật', () => {
    const s = banDangLat(1, [
      nguoi('p1', { hand: ['rose', 'rose', 'rose'], stack: ['rose'] }),
      nguoi('p2', { hand: ['rose', 'rose', 'rose'], stack: ['rose'] }),
    ]);
    const r = reveal(s, 'p2', 'p2');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Chỉ người thắng thầu mới được lật thẻ.');
  });

  it('chồng rỗng thì báo lỗi', () => {
    const s = banDangLat(1, [
      nguoi('p1', { hand: ['rose', 'rose', 'rose', 'rose'] }),
      nguoi('p2', { hand: ['rose', 'rose', 'rose'], stack: ['rose'] }),
    ]);
    // p1 không có chồng → mustRevealOwnStack = false, được chọn p2 ngay
    expect(reveal(s, 'p1', 'p2').ok).toBe(true);
    const r = reveal(s, 'p1', 'p2');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Chồng này không còn thẻ.');
  });
});

describe('reveal — lật trúng Sọ', () => {
  it('mất 1 thẻ và kết thúc vòng', () => {
    const s = banDangLat(2, [
      nguoi('p1', { hand: ['rose', 'rose'], stack: ['skull'] }),
      nguoi('p2', { hand: ['rose', 'rose'], stack: ['rose'] }),
    ]);
    // p1 có 3 thẻ (2 tay + 1 đặt)
    reveal(s, 'p1', 'p1');
    expect(s.phase).toBe('round_end');
    const tongThe = s.players[0].hand.length + s.players[0].stack.length + s.players[0].revealed.length;
    expect(tongThe).toBe(2);   // 3 - 1
    expect(s.players[0].wins).toBe(0);
  });
});

describe('reveal — lật đủ số đã khai', () => {
  it('cộng 1 thắng và kết thúc vòng', () => {
    const s = banDangLat(2, [
      nguoi('p1', { hand: ['rose', 'rose'], stack: ['rose'] }),
      nguoi('p2', { hand: ['rose', 'rose'], stack: ['rose'] }),
    ]);
    reveal(s, 'p1', 'p1');
    reveal(s, 'p1', 'p2');
    expect(s.players[0].wins).toBe(1);
    expect(s.phase).toBe('round_end');
  });

  it('đạt 2 thắng thì kết thúc ván', () => {
    const s = banDangLat(1, [
      nguoi('p1', { hand: ['rose', 'rose'], stack: ['rose'], wins: 1 }),
      nguoi('p2', { hand: ['rose', 'rose'], stack: ['rose'] }),
    ]);
    reveal(s, 'p1', 'p1');
    expect(s.players[0].wins).toBe(2);
    expect(s.phase).toBe('finished');
    expect(s.finished).toBe(true);
    expect(s.winnerIds).toEqual(['p1']);
  });
});

describe('nextRound', () => {
  it('dọn bàn, trả thẻ về tay, mở vòng mới từ người thắng thầu', () => {
    const s = banDangLat(1, [
      nguoi('p1', { hand: ['rose'], stack: [], revealed: ['rose', 'rose'] }),
      nguoi('p2', { hand: ['rose', 'rose'], stack: ['rose'] }),
    ], { phase: 'round_end' });

    const r = nextRound(s);
    expect(r.ok).toBe(true);
    expect(s.phase).toBe('placing_first');
    expect(s.players[0].hand).toHaveLength(3);
    expect(s.players[0].stack).toHaveLength(0);
    expect(s.players[0].revealed).toHaveLength(0);
    expect(s.players.every((p) => !p.placedFirst)).toBe(true);
    expect(s.currentBid).toBe(0);
    expect(s.roundStarterIndex).toBe(0);
  });

  it('người hết sạch thẻ thì bị loại', () => {
    const s = banDangLat(1, [
      nguoi('p1', { hand: ['rose'], stack: ['rose'] }),
      nguoi('p2', { hand: [], stack: [], revealed: [] }),
      nguoi('p3', { hand: ['rose'], stack: ['rose'] }),
    ], { phase: 'round_end' });

    nextRound(s);
    expect(s.players[1].eliminated).toBe(true);
  });

  it('chỉ còn 1 người chưa bị loại thì ván kết thúc', () => {
    const s = banDangLat(1, [
      nguoi('p1', { hand: ['rose'], stack: ['rose'] }),
      nguoi('p2', { hand: [], stack: [], revealed: [] }),
    ], { phase: 'round_end' });

    nextRound(s);
    expect(s.finished).toBe(true);
    expect(s.winnerIds).toEqual(['p1']);
    expect(s.phase).toBe('finished');
  });

  it('chỉ gọi được ở pha round_end', () => {
    const s = banDangLat(1, [nguoi('p1', { stack: ['rose'] }), nguoi('p2')]);
    const r = nextRound(s);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Vòng chưa kết thúc.');
  });
});
```

- [ ] **Bước 2: Chạy cho thất bại**

```bash
cd backend && npx vitest run test/skull.reveal.test.ts
```

- [ ] **Bước 3: Thêm vào cuối `backend/src/platform/games/skull/engine.ts`**

Thêm import ở đầu file (bổ sung vào dòng import `./rules` sẵn có):

```ts
import { totalOnTable, alivePlayers, nextAliveIndex, nextBidderIndex,
         loseRandomCard, checkGameOver } from './rules';
```

Thêm các hàm sau vào cuối file:

```ts
/** Chốt ván: đặt cờ finished + winnerIds + log. */
function ketThucVan(state: SkullState, winnerIds: string[]): void {
  state.finished = true;
  state.phase = 'finished';
  state.winnerIds = winnerIds;
  const ten = state.players.filter((p) => winnerIds.includes(p.id)).map((p) => p.name).join(', ');
  state.logs.push(`🏆 ${ten} thắng chung cuộc!`);
}

export function reveal(state: SkullState, playerId: string, targetPlayerId: string): ActionResult {
  if (state.phase !== 'revealing') return { ok: false, error: 'Không trong pha lật thẻ.' };
  if (playerId !== state.highestBidderId) {
    return { ok: false, error: 'Chỉ người thắng thầu mới được lật thẻ.' };
  }
  if (state.mustRevealOwnStack && targetPlayerId !== playerId) {
    return { ok: false, error: 'Bạn phải lật hết chồng của mình trước!' };
  }

  const target = timNguoi(state, targetPlayerId);
  if (!target) return { ok: false, error: 'Không tìm thấy người chơi này.' };
  if (target.stack.length === 0) return { ok: false, error: 'Chồng này không còn thẻ.' };

  const winner = timNguoi(state, playerId)!;
  const card = target.stack.pop() as SkullCard;
  target.revealed.push(card);
  state.revealCount += 1;

  // Lật hết chồng của chính mình → được phép chọn chồng người khác.
  if (targetPlayerId === playerId && winner.stack.length === 0) {
    state.mustRevealOwnStack = false;
  }

  if (card === 'skull') {
    const mat = loseRandomCard(winner, Math.random);
    const event = `💀 ${winner.name} lật trúng Sọ của ${target.name} và mất 1 thẻ${mat ? ` (${mat === 'skull' ? 'Sọ' : 'Hoa'})` : ''}!`;
    state.logs.push(event);
    state.phase = 'round_end';

    const ketQua = checkGameOver(state);
    if (ketQua) ketThucVan(state, ketQua);
    return { ok: true, event };
  }

  // Hoa hồng.
  if (state.revealCount >= state.currentBid) {
    winner.wins += 1;
    const event = `🌹 ${winner.name} lật đủ ${state.currentBid} thẻ Hoa — thắng vòng này! (${winner.wins}/2)`;
    state.logs.push(event);
    state.phase = 'round_end';

    const ketQua = checkGameOver(state);
    if (ketQua) ketThucVan(state, ketQua);
    return { ok: true, event };
  }

  const event = `🌹 ${winner.name} lật được Hoa (${state.revealCount}/${state.currentBid}).`;
  state.logs.push(event);
  return { ok: true, event };
}

export function nextRound(state: SkullState): ActionResult {
  if (state.phase !== 'round_end') return { ok: false, error: 'Vòng chưa kết thúc.' };

  // Vòng mới bắt đầu từ người thắng thầu vòng vừa rồi.
  const idxThangThau = state.players.findIndex((p) => p.id === state.highestBidderId);
  khoiTaoVong(state, idxThangThau === -1 ? state.roundStarterIndex : idxThangThau);

  const ketQua = checkGameOver(state);
  if (ketQua) { ketThucVan(state, ketQua); return { ok: true, event: 'Ván kết thúc.' }; }

  const event = 'Vòng mới bắt đầu — mọi người đặt thẻ đầu tiên.';
  state.logs.push(event);
  return { ok: true, event };
}
```

> ⚠️ `nextRound` gọi `khoiTaoVong` **trước** rồi mới `checkGameOver` — thứ tự này quan trọng,
> vì `khoiTaoVong` mới là chỗ đánh dấu `eliminated` cho người hết thẻ.

- [ ] **Bước 4: Chạy cho xanh**

```bash
cd backend && npx vitest run test/skull.reveal.test.ts && npm test
```

- [ ] **Bước 5: Commit**

```bash
git add backend/src/platform/games/skull/engine.ts backend/test/skull.reveal.test.ts
git commit -m "feat(skull): pha lat the, ket vong va ket van"
```

---

### Task 4: Module + `viewFor` giấu thẻ

**Files:**
- Create: `backend/src/platform/games/skull/module.ts`
- Modify: `backend/src/platform/registry.ts`
- Test: `backend/test/skull.viewFor.test.ts`

**Interfaces:**
- Consumes: toàn bộ `engine.ts`, `rules.ts`.
- Produces: `skullModule`.

- [ ] **Bước 1: Viết test chống rò rỉ (test QUAN TRỌNG NHẤT của plan này)**

Tạo `backend/test/skull.viewFor.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { skullModule } from '../src/platform/games/skull/module';
import type { SkullState } from '../src/platform/games/skull/types';
import { Player, DEFAULT_ROOM_SETTINGS } from '../src/game/types';

function thanhVien(id: string): Player {
  return {
    id, name: id, money: 0, position: 0, isBankrupt: false, inJail: false,
    jailTurns: 0, color: '#fff', getOutOfJailCards: 0, tokenSkin: 'default',
  };
}

function vanMoi(soNguoi = 3): SkullState {
  const ps = Array.from({ length: soNguoi }, (_, i) => thanhVien(`p${i + 1}`));
  return skullModule.init('ROOM', ps, DEFAULT_ROOM_SETTINGS);
}

describe('init', () => {
  it('mỗi người 3 Hoa + 1 Sọ, chưa ai đặt thẻ', () => {
    const s = vanMoi(3);
    s.players.forEach((p) => {
      expect(p.hand.filter((c) => c === 'rose')).toHaveLength(3);
      expect(p.hand.filter((c) => c === 'skull')).toHaveLength(1);
      expect(p.stack).toEqual([]);
      expect(p.wins).toBe(0);
    });
    expect(s.phase).toBe('placing_first');
  });
});

describe('viewFor — CHỐNG RÒ RỈ THÔNG TIN', () => {
  it('người khác KHÔNG thấy loại thẻ trên tay và trong chồng của mình', () => {
    const s = vanMoi(3);
    // p1 đặt úp lá Sọ.
    skullModule.handleAction(s, 'p1', { type: 'place_first', card: 'skull' });

    const viewCuaP2 = skullModule.viewFor(s, 'p2');
    const p1TrongMatP2 = (viewCuaP2.players as Array<Record<string, unknown>>)[0];

    expect(p1TrongMatP2.hand).toEqual([]);
    expect(p1TrongMatP2.stack).toEqual([]);
    expect(p1TrongMatP2.handCount).toBe(3);
    expect(p1TrongMatP2.stackCount).toBe(1);
  });

  it('chuỗi JSON của view KHÔNG chứa chữ "skull" khi người khác chưa lật', () => {
    const s = vanMoi(3);
    s.players.forEach((p) => skullModule.handleAction(s, p.id, { type: 'place_first', card: 'skull' }));

    // p2 nhìn: chỉ được thấy Sọ CỦA CHÍNH MÌNH, không thấy của p1/p3.
    const view = skullModule.viewFor(s, 'p2') as unknown as { players: Array<Record<string, unknown>> };
    const nguoiKhac = view.players.filter((p) => p.id !== 'p2');
    expect(JSON.stringify(nguoiKhac)).not.toContain('skull');
  });

  it('chính chủ VẪN thấy thẻ của mình', () => {
    const s = vanMoi(3);
    skullModule.handleAction(s, 'p1', { type: 'place_first', card: 'skull' });

    const view = skullModule.viewFor(s, 'p1') as unknown as { players: Array<Record<string, unknown>> };
    const toi = view.players.find((p) => p.id === 'p1')!;
    expect(toi.stack).toEqual(['skull']);
    expect((toi.hand as string[]).length).toBe(3);
  });

  it('thẻ ĐÃ LẬT thì ai cũng thấy', () => {
    const s = vanMoi(2);
    s.players[0].stack = ['rose'];
    s.players[0].revealed = ['skull'];
    const view = skullModule.viewFor(s, 'p2') as unknown as { players: Array<Record<string, unknown>> };
    expect(view.players[0].revealed).toEqual(['skull']);
  });
});

describe('handleAction định tuyến đúng', () => {
  it('hành động lạ bị từ chối', () => {
    const s = vanMoi(3);
    const r = skullModule.handleAction(s, 'p1', { type: 'khong_ton_tai' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Hành động không hợp lệ.');
  });

  it('place_first thiếu tham số card thì bị từ chối', () => {
    const s = vanMoi(3);
    const r = skullModule.handleAction(s, 'p1', { type: 'place_first' });
    expect(r.ok).toBe(false);
  });
});

describe('vòng đời', () => {
  it('onPlayerLeave loại người rời khỏi ván', () => {
    const s = vanMoi(3);
    skullModule.onPlayerLeave(s, 'p2');
    expect(s.players.find((p) => p.id === 'p2')!.eliminated).toBe(true);
  });

  it('shouldAbort khi còn dưới 2 người chưa bị loại', () => {
    const s = vanMoi(3);
    expect(skullModule.shouldAbort(s)).toBe(false);
    skullModule.onPlayerLeave(s, 'p2');
    skullModule.onPlayerLeave(s, 'p3');
    expect(skullModule.shouldAbort(s)).toBe(true);
  });

  it('không dùng đồng hồ lượt', () => {
    expect(skullModule.timerSeconds(vanMoi(3))).toBe(null);
    expect(skullModule.onTimeout(vanMoi(3))).toBe(null);
  });
});
```

- [ ] **Bước 2: Chạy cho thất bại**

```bash
cd backend && npx vitest run test/skull.viewFor.test.ts
```

- [ ] **Bước 3: Tạo `backend/src/platform/games/skull/module.ts`**

```ts
// ============================================================
// Adapter Skull cho tầng nền tảng.
// ĐIỂM QUAN TRỌNG NHẤT: viewFor() phải giấu loại thẻ của người khác.
// ============================================================

import { GameModule, GameAction, ActionResult } from '../../types';
import { Player, RoomSettings } from '../../../game/types';
import { SkullCard, SkullState } from './types';
import { placeFirst, place, bid, raise, pass, reveal, nextRound } from './engine';
import { alivePlayers, checkGameOver } from './rules';

export const skullModule: GameModule<SkullState> = {
  id: 'skull',
  displayName: 'Sọ & Hoa Hồng',
  description: 'Đặt thẻ úp, đấu giá, rồi lật. Trúng Sọ là mất thẻ.',
  minPlayers: 2,
  maxPlayers: 6,

  init: (roomCode: string, players: Player[], _settings: RoomSettings): SkullState => ({
    roomCode,
    players: players.map((p) => ({
      id: p.id, name: p.name, color: p.color,
      hand: ['rose', 'rose', 'rose', 'skull'] as SkullCard[],
      stack: [], revealed: [], wins: 0,
      eliminated: false, hasPassed: false, placedFirst: false,
    })),
    phase: 'placing_first',
    activePlayerIndex: 0,
    currentBid: 0,
    highestBidderId: null,
    revealCount: 0,
    mustRevealOwnStack: false,
    roundStarterIndex: 0,
    winnerIds: [],
    finished: false,
    logs: ['Bắt đầu ván Sọ & Hoa Hồng — mỗi người 3 Hoa và 1 Sọ. Ai thắng 2 lần thầu thì thắng!'],
  }),

  handleAction: (state, playerId, action: GameAction): ActionResult => {
    switch (action.type) {
      case 'place_first': {
        const card = action.card as SkullCard | undefined;
        if (card !== 'rose' && card !== 'skull') return { ok: false, error: 'Thiếu loại thẻ.' };
        return placeFirst(state, playerId, card);
      }
      case 'place': {
        const card = action.card as SkullCard | undefined;
        if (card !== 'rose' && card !== 'skull') return { ok: false, error: 'Thiếu loại thẻ.' };
        return place(state, playerId, card);
      }
      case 'bid':
        return bid(state, playerId, Number(action.amount));
      case 'raise':
        return raise(state, playerId, Number(action.amount));
      case 'pass':
        return pass(state, playerId);
      case 'reveal':
        return reveal(state, playerId, String(action.targetPlayerId));
      case 'next_round':
        return nextRound(state);
      default:
        return { ok: false, error: 'Hành động không hợp lệ.' };
    }
  },

  /**
   * Lọc thông tin bí mật.
   * - `hand` / `stack`: chỉ CHỦ NHÂN thấy loại thẻ; người khác chỉ biết SỐ LƯỢNG.
   * - `revealed`: đã lật rồi nên ai cũng thấy.
   */
  viewFor: (state, viewerId) => ({
    ...state,
    players: state.players.map((p) => ({
      ...p,
      hand: p.id === viewerId ? p.hand : [],
      handCount: p.hand.length,
      stack: p.id === viewerId ? p.stack : [],
      stackCount: p.stack.length,
      revealed: p.revealed,
    })),
  }),

  isFinished: (state) => state.finished,

  onPlayerLeave: (state, playerId) => {
    const p = state.players.find((x) => x.id === playerId);
    if (!p || p.eliminated) return null;
    p.eliminated = true;
    p.hasPassed = true;

    // Nếu người rời đang giữ lượt, chuyển lượt sang người còn sống kế tiếp.
    if (state.players[state.activePlayerIndex]?.id === playerId) {
      const song = alivePlayers(state);
      if (song.length > 0) {
        state.activePlayerIndex = state.players.findIndex((x) => x.id === song[0].id);
      }
    }

    const ketQua = checkGameOver(state);
    if (ketQua) {
      state.finished = true;
      state.phase = 'finished';
      state.winnerIds = ketQua;
    }
    return `${p.name} đã rời ván.`;
  },

  shouldAbort: (state) => alivePlayers(state).length < 2 && !state.finished,

  rejoinableName: (state, playerId) => {
    // Ván xong hoặc đã bị loại thì không đáng chờ 60s nữa.
    if (state.finished) return null;
    const p = state.players.find((x) => x.id === playerId);
    return p && !p.eliminated ? p.name : null;
  },

  relinkPlayer: (state, oldId, newId) => {
    state.players.forEach((p) => { if (p.id === oldId) p.id = newId; });
    if (state.highestBidderId === oldId) state.highestBidderId = newId;
    state.winnerIds = state.winnerIds.map((id) => (id === oldId ? newId : id));
  },

  timerSeconds: () => null,
  onTimeout: () => null,
};
```

- [ ] **Bước 4: Đăng ký vào registry**

`backend/src/platform/registry.ts` — thêm import và 1 dòng vào `GAME_MODULES`:

```ts
import { skullModule } from './games/skull/module';
// …
  skull: skullModule,
```

- [ ] **Bước 5: Chạy cho xanh**

```bash
cd backend && npx vitest run test/skull.viewFor.test.ts && npm test && npx tsc --noEmit
```

- [ ] **Bước 6: Commit**

```bash
git add backend/src/platform/games/skull/module.ts backend/src/platform/registry.ts backend/test/skull.viewFor.test.ts
git commit -m "feat(skull): module va viewFor giau the up"
```

---

### Task 5: Giao diện `SkullView`

**Files:**
- Create: `frontend/src/games/skull/types.ts`, `frontend/src/games/skull/SkullView.tsx`
- Modify: `frontend/src/games/registry.tsx`, `frontend/src/components/lobby/GamePicker.tsx`

- [ ] **Bước 1: Tạo `frontend/src/games/skull/types.ts`**

```ts
export type SkullCard = 'rose' | 'skull';

export type SkullPhase =
  | 'placing_first' | 'placing' | 'bidding' | 'revealing' | 'round_end' | 'finished';

export interface SkullPlayerView {
  id: string;
  name: string;
  color: string;
  /** Chỉ có nội dung thật khi đây là CHÍNH BẠN; người khác luôn là mảng rỗng. */
  hand: SkullCard[];
  handCount: number;
  stack: SkullCard[];
  stackCount: number;
  revealed: SkullCard[];
  wins: number;
  eliminated: boolean;
  hasPassed: boolean;
  placedFirst: boolean;
}

export interface SkullViewState {
  roomCode: string;
  players: SkullPlayerView[];
  phase: SkullPhase;
  activePlayerIndex: number;
  currentBid: number;
  highestBidderId: string | null;
  revealCount: number;
  mustRevealOwnStack: boolean;
  winnerIds: string[];
  finished: boolean;
  logs: string[];
}

export const BIEU_TUONG: Record<SkullCard, string> = { rose: '🌹', skull: '💀' };
```

- [ ] **Bước 2: Tạo `frontend/src/games/skull/SkullView.tsx`**

```tsx
import { useState } from 'react';
import { RotateCcw, Trophy } from 'lucide-react';
import type { GameViewProps } from '../registry';
import { BIEU_TUONG, type SkullCard, type SkullViewState } from './types';

export function SkullView({ view, playerId, isHost, sendAction, restartGame }: GameViewProps) {
  const s = view as unknown as SkullViewState;
  const toi = s.players.find((p) => p.id === playerId);
  const dangToiLuot = s.players[s.activePlayerIndex]?.id === playerId;
  const tongTrenBan = s.players.reduce((t, p) => t + p.stackCount, 0);
  const [giaKhai, setGiaKhai] = useState(1);

  if (s.finished) {
    return (
      <div className="max-w-lg mx-auto text-center">
        <h2 className="text-lg font-black text-amber-400 flex items-center justify-center gap-2 mb-4">
          <Trophy size={20} aria-hidden="true" /> Kết thúc ván
        </h2>
        <p className="text-2xl font-black text-amber-300 mb-6">
          {s.players.filter((p) => s.winnerIds.includes(p.id)).map((p) => p.name).join(', ')} thắng!
        </p>
        <div className="space-y-1 text-sm text-slate-400">
          {s.players.map((p) => (
            <p key={p.id}>{p.name} — {p.wins}/2 lần thắng thầu{p.eliminated && ' (bị loại)'}</p>
          ))}
        </div>
        {isHost && (
          <button onClick={restartGame} className="mt-6 w-full py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-sm font-bold flex items-center justify-center gap-2">
            <RotateCcw size={16} aria-hidden="true" /> Chơi lại
          </button>
        )}
      </div>
    );
  }

  /** Thảm của một người chơi. */
  const Tham = ({ p, index }: { p: typeof s.players[number]; index: number }) => {
    const laToi = p.id === playerId;
    const chonDuoc = s.phase === 'revealing'
      && s.highestBidderId === playerId
      && p.stackCount > 0
      && (!s.mustRevealOwnStack || laToi);

    return (
      <button
        type="button"
        disabled={!chonDuoc}
        onClick={() => chonDuoc && sendAction('reveal', { targetPlayerId: p.id })}
        className={`text-left p-3 rounded-2xl border transition-all w-full ${
          p.eliminated ? 'opacity-40 border-slate-800' :
          chonDuoc ? 'border-amber-500 bg-amber-950/20 hover:bg-amber-950/40 cursor-pointer animate-pulse' :
          index === s.activePlayerIndex ? 'border-cyan-500/60 bg-cyan-950/20' : 'border-slate-800 bg-slate-900/40'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold" style={{ color: p.color }}>
            {p.name}{laToi && ' (bạn)'}{p.hasPassed && s.phase === 'bidding' && ' · bỏ qua'}
          </span>
          <span className="text-[11px] text-amber-400 font-bold" title="Số lần thắng thầu">
            {'●'.repeat(p.wins)}{'○'.repeat(Math.max(0, 2 - p.wins))}
          </span>
        </div>

        <div className="flex items-center gap-3 mt-2">
          <div>
            <p className="text-[9px] uppercase tracking-wider text-slate-600">Đã đặt</p>
            <div className="flex gap-0.5 mt-0.5">
              {p.stackCount === 0 && <span className="text-[11px] text-slate-700">—</span>}
              {Array.from({ length: p.stackCount }).map((_, i) => (
                <span key={i} className="w-6 h-8 rounded bg-slate-700 border border-slate-600 flex items-center justify-center text-[10px]">
                  {laToi ? BIEU_TUONG[p.stack[i] as SkullCard] ?? '?' : '🂠'}
                </span>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[9px] uppercase tracking-wider text-slate-600">Đã lật</p>
            <div className="flex gap-0.5 mt-0.5">
              {p.revealed.length === 0 && <span className="text-[11px] text-slate-700">—</span>}
              {p.revealed.map((c, i) => (
                <span key={i} className="w-6 h-8 rounded bg-slate-950 border border-slate-700 flex items-center justify-center text-sm">
                  {BIEU_TUONG[c]}
                </span>
              ))}
            </div>
          </div>
          <div className="ml-auto text-right">
            <p className="text-[9px] uppercase tracking-wider text-slate-600">Trên tay</p>
            <p className="text-sm font-bold text-slate-400">{p.handCount}</p>
          </div>
        </div>
      </button>
    );
  };

  const NutChonThe = ({ loai }: { loai: 'place_first' | 'place' }) => (
    <div className="flex gap-2">
      {(['rose', 'skull'] as SkullCard[]).map((c) => {
        const con = (toi?.hand ?? []).includes(c);
        return (
          <button
            key={c}
            disabled={!con}
            onClick={() => sendAction(loai, { card: c })}
            className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-25 disabled:cursor-not-allowed text-2xl"
            title={c === 'rose' ? 'Đặt Hoa Hồng (an toàn)' : 'Đặt Sọ (bẫy)'}
          >
            {BIEU_TUONG[c]}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="h-full flex flex-col gap-4">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {s.players.map((p, i) => <Tham key={p.id} p={p} index={i} />)}
      </div>

      {/* Thanh điều khiển theo pha */}
      <div className="mt-auto border-t border-slate-900 pt-4">
        {s.phase === 'placing_first' && (
          <div className="flex flex-col items-center gap-2">
            <p className="text-xs text-slate-400">
              Chọn 1 thẻ đặt úp · {s.players.filter((p) => p.placedFirst).length}/
              {s.players.filter((p) => !p.eliminated).length} người đã đặt
            </p>
            {toi && !toi.placedFirst ? <NutChonThe loai="place_first" />
              : <p className="text-xs text-emerald-400 font-bold">Đã đặt — chờ người khác…</p>}
          </div>
        )}

        {s.phase === 'placing' && (
          <div className="flex flex-col items-center gap-3">
            <p className="text-xs text-slate-400">
              Lượt của <span className="text-cyan-400 font-bold">{s.players[s.activePlayerIndex]?.name}</span>
              {' · '}{tongTrenBan} thẻ trên bàn
            </p>
            {dangToiLuot && (
              <div className="flex flex-wrap items-center justify-center gap-3">
                {(toi?.handCount ?? 0) > 0 && <NutChonThe loai="place" />}
                <div className="flex items-center gap-2">
                  <input
                    type="number" min={1} max={tongTrenBan} value={giaKhai}
                    onChange={(e) => setGiaKhai(Number(e.target.value))}
                    aria-label="Số thẻ muốn lật"
                    className="w-16 px-2 py-2 rounded-lg bg-slate-900 border border-slate-700 text-center text-sm"
                  />
                  <button
                    onClick={() => sendAction('bid', { amount: giaKhai })}
                    className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-sm font-bold"
                  >
                    Khai lật {giaKhai} thẻ
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {s.phase === 'bidding' && (
          <div className="flex flex-col items-center gap-3">
            <p className="text-xs text-slate-400">
              Giá hiện tại: <span className="text-amber-400 font-black text-base">{s.currentBid}</span> thẻ
              {' · giữ bởi '}
              <span className="text-amber-300 font-bold">
                {s.players.find((p) => p.id === s.highestBidderId)?.name}
              </span>
            </p>
            {dangToiLuot && (
              <div className="flex items-center gap-2">
                <input
                  type="number" min={s.currentBid + 1} max={tongTrenBan} value={Math.max(giaKhai, s.currentBid + 1)}
                  onChange={(e) => setGiaKhai(Number(e.target.value))}
                  aria-label="Nâng lên bao nhiêu thẻ"
                  className="w-16 px-2 py-2 rounded-lg bg-slate-900 border border-slate-700 text-center text-sm"
                />
                <button
                  onClick={() => sendAction('raise', { amount: Math.max(giaKhai, s.currentBid + 1) })}
                  className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-sm font-bold"
                >
                  Nâng giá
                </button>
                <button
                  onClick={() => sendAction('pass')}
                  disabled={playerId === s.highestBidderId}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-sm font-bold"
                >
                  Bỏ qua
                </button>
              </div>
            )}
          </div>
        )}

        {s.phase === 'revealing' && (
          <p className="text-center text-xs text-slate-400">
            {s.players.find((p) => p.id === s.highestBidderId)?.name} đang lật —{' '}
            <span className="text-amber-400 font-bold">{s.revealCount}/{s.currentBid}</span>
            {s.highestBidderId === playerId && s.mustRevealOwnStack && (
              <span className="block mt-1 text-amber-300 font-bold">Bạn phải lật hết chồng của mình trước!</span>
            )}
            {s.highestBidderId === playerId && !s.mustRevealOwnStack && (
              <span className="block mt-1 text-slate-500">Bấm vào thảm đang nhấp nháy để lật.</span>
            )}
          </p>
        )}

        {s.phase === 'round_end' && (
          <div className="flex flex-col items-center gap-2">
            <p className="text-xs text-slate-400">{s.logs[s.logs.length - 1]}</p>
            <button
              onClick={() => sendAction('next_round')}
              className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-bold"
            >
              Vòng tiếp theo
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Bước 3: Đăng ký ở frontend**

`frontend/src/games/registry.tsx`:

```tsx
import { SkullView } from './skull/SkullView';
// …
export const GAME_VIEWS: Record<string, ComponentType<GameViewProps>> = {
  nothanks: NoThanksView,
  skull: SkullView,
};
```

`frontend/src/components/lobby/GamePicker.tsx` — thêm phần tử vào `DANH_SACH_GAME`:

```tsx
  {
    id: 'skull',
    displayName: 'Sọ & Hoa Hồng',
    description: 'Đặt thẻ úp, đấu giá, rồi lật. Trúng Sọ là mất thẻ.',
    minPlayers: 2, maxPlayers: 6, emoji: '💀',
  },
```

`frontend/src/App.tsx` — dòng `title` trong `<MiniGameScreen>` thêm nhánh:

```tsx
title={gameId === 'nothanks' ? 'Không, Cảm Ơn!' : gameId === 'skull' ? 'Sọ & Hoa Hồng' : gameId}
```

- [ ] **Bước 4: CỔNG CHẤT LƯỢNG**

```bash
cd backend  && npm test && npx tsc --noEmit
cd frontend && npx tsc -b && npm run build
```

- [ ] **Bước 5: KIỂM THỬ TAY — 3 tab**

- [ ] Sảnh hiện 3 thẻ game; chọn "Sọ & Hoa Hồng", bắt đầu
- [ ] Cả 3 tab đặt thẻ đầu (đồng thời, không phải chờ lượt) → chuyển sang pha đặt/đấu giá
- [ ] **Xem tab người khác: chồng thẻ của bạn hiện `🂠`, không lộ 🌹/💀**
- [ ] Đặt thêm thẻ, rồi khai giá → chuyển sang pha đấu giá
- [ ] Nâng giá / bỏ qua; người đang giữ giá cao nhất **không bấm được** "Bỏ qua"
- [ ] Mọi người pass hết → người giữ giá vào pha lật
- [ ] Pha lật: chỉ thảm của chính người thắng thầu sáng lên trước; lật hết mới chọn được thảm khác
- [ ] Lật trúng 💀 → mất 1 thẻ, hiện nút "Vòng tiếp theo"
- [ ] Lật đủ số đã khai → `wins` tăng (chấm tròn đầy thêm 1)
- [ ] Ai đạt 2 chấm → màn kết thúc ván, chủ phòng bấm "Chơi lại" được
- [ ] **DevTools → Network → WS → xem payload `game_state_update`: `hand` và `stack` của
      người khác phải là `[]`, chỉ có `handCount`/`stackCount`**
- [ ] F5 giữa ván → vào lại đúng ván, **vẫn thấy đúng thẻ của mình và không thấy thẻ người khác**
- [ ] Đóng 1 tab → 2 tab kia chơi tiếp, server không sập
- [ ] Quay lại chơi thử Cờ Tỷ Phú và Không, Cảm Ơn! → **cả hai vẫn chạy bình thường**

- [ ] **Bước 6: Commit**

```bash
git add frontend/src/games/skull/ frontend/src/games/registry.tsx frontend/src/components/lobby/GamePicker.tsx frontend/src/App.tsx
git commit -m "feat(skull): man hinh game va dang ky vao sanh"
```

---

### Task 6: Chốt sổ

- [ ] **Bước 1: CỔNG CHẤT LƯỢNG đầy đủ**

```bash
cd backend  && npm test && npx tsc --noEmit && npm run build
cd frontend && npx tsc -b && npm run build && npm test
```

- [ ] **Bước 2: Cập nhật `docs/PROGRESS.md` và `README.md`**

Thêm vào `docs/PROGRESS.md`:

```markdown
## ĐÃ XONG THÊM (2026-08-08, game #3 "Sọ & Hoa Hồng")
Plan: `docs/superpowers/plans/2026-08-08-game-skull.md`

- `platform/games/skull/{types,rules,engine,module}.ts` — 4 pha (đặt đồng thời → đặt/đấu giá
  → lật → kết vòng); thắng 2 lần thầu hoặc còn 1 người thì thắng ván; lật trúng Sọ mất 1 thẻ
  ngẫu nhiên (đơn giản hoá có chủ ý so với luật gốc).
- **`viewFor` giấu loại thẻ trong `hand`/`stack` của người khác** — chỉ lộ `handCount`/
  `stackCount`. Có test khẳng định chuỗi JSON của view không chứa `'skull'` của người khác.
- FE: `games/skull/SkullView.tsx` cắm vào `GAME_VIEWS` sẵn có; sảnh có 3 game.
- Backend: `tsc` sạch, toàn bộ test xanh. FE: `tsc -b` + `vite build` exit 0.
```

Trong `README.md`, đổi dòng mô tả đầu thành:

```markdown
Dự án này là một **nền tảng game bàn cờ trực tuyến** chạy trên web, chơi 2–6 người qua mã
phòng thời gian thực. Hiện có 3 game: **Cờ Tỷ Phú**, **Không, Cảm Ơn!**, **Sọ & Hoa Hồng**.
```

- [ ] **Bước 3: Commit**

```bash
git add docs/PROGRESS.md README.md
git commit -m "docs: ghi lai game So va Hoa Hong"
```

---

## Self-Review

**Spec coverage (phần C):**

| Mục spec | Task |
|---|---|
| C1 luật — chuẩn bị ván (3 Hoa + 1 Sọ) | Task 4 (`init`) |
| C1 pha `placing_first` đồng thời | Task 2 |
| C1 pha `placing` (place / bid, hết thẻ buộc bid) | Task 2 |
| C1 pha `bidding` (raise / pass, chạm trần, còn 1 người) | Task 2 |
| C1 pha `revealing` (lật chồng mình trước, Sọ, đủ Hoa) | Task 3 |
| C1 kết vòng (trả thẻ, loại người hết thẻ, người mở vòng mới) | Task 3 (`nextRound` + `khoiTaoVong`) |
| C1 kết ván (2 thắng / còn 1 người) | Task 1 (`checkGameOver`) + Task 3 |
| C2 state | Task 1 |
| C3 bảng hành động + câu lỗi | Task 2, 3, 4 |
| C4 chi tiết `reveal` | Task 3 |
| C5 `viewFor` + test chống rò rỉ | Task 4 |
| C6 hàm thuần | Task 1 |
| C7 giao diện theo pha | Task 5 |

**Quét placeholder:** không có "TBD"/"TODO"/"tương tự Task N". Mọi bước có lệnh chạy được và
kỳ vọng cụ thể.

**Nhất quán kiểu:**
- `SkullState`, `SkullPlayer`, `SkullCard`, `SkullPhase` (Task 1) — dùng đúng tên ở Task 2–5.
- `khoiTaoVong(state, batDauTuIndex)`, `vaoPhaLat(state)` — khai báo Task 2, gọi đúng ở Task 3.
- `loseRandomCard(p, rng)`, `checkGameOver(state)` — khai báo Task 1, gọi đúng ở Task 3, 4.
- `nextBidderIndex` — khai báo Task 1, dùng ở Task 2.
- `GameViewProps` (Plan 2 Task 3) — dùng đúng ở Task 5.
- `handCount`/`stackCount` — sinh ở `viewFor` (Task 4), tiêu thụ ở `SkullPlayerView` (Task 5).

**Ba lỗi đã sửa khi tự soát:**
1. `nextRound` ban đầu gọi `checkGameOver` trước `khoiTaoVong` → không bao giờ phát hiện được
   người vừa hết thẻ, vì cờ `eliminated` chỉ được đặt bên trong `khoiTaoVong`. Đã đảo thứ tự
   và ghi chú cảnh báo.
2. `pass` ban đầu cho phép người giữ giá cao nhất bỏ qua → vòng đấu giá có thể không bao giờ
   kết thúc. Đã chặn kèm câu lỗi rõ ràng và test tương ứng.
3. `vaoPhaLat` ban đầu luôn đặt `mustRevealOwnStack = true`, kể cả khi người thắng thầu không
   có thẻ nào trên bàn → họ bị kẹt, không lật được gì. Đã đổi thành kiểm tra
   `winner.stack.length > 0`, kèm test "chồng rỗng thì báo lỗi".
