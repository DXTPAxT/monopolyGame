# Game #2 "No Thanks!" — Plan 2/3

> **Cho agent thực thi:** SUB-SKILL BẮT BUỘC: dùng `superpowers:subagent-driven-development`
> hoặc `superpowers:executing-plans`. Các bước dùng checkbox `- [ ]`.
>
> **ĐIỀU KIỆN TIÊN QUYẾT:** Plan 1 (`2026-08-08-platform-refactor.md`) đã xong toàn bộ và
> Cờ Tỷ Phú vẫn chơi được bình thường. Nếu chưa, **dừng lại**.

**Goal:** Thêm game thứ hai — *No Thanks! (Không, Cảm Ơn!)* — chơi được 2–6 người trên nền
tảng vừa dựng, và qua đó chứng minh khung `GameModule` dùng được thật.

**Architecture:** Một module mới đăng ký vào registry. Luật nằm trong hàm thuần
(`rules.ts`), state machine nằm ở `engine.ts`, adapter mỏng ở `module.ts`. Frontend thêm
`MiniGameScreen` (khung chung tái dùng cho mọi game không phải Cờ Tỷ Phú) và `NoThanksView`.

**Tech Stack:** như plan 1. Không thêm thư viện.

**Spec:** `docs/superpowers/specs/2026-08-08-multi-game-platform-design.md` (phần B, A7.2, A7.3).

---

## Global Constraints

1. Giữ nguyên toàn bộ ràng buộc của Plan 1 (không sửa `game/engine/*`, `gameEngine.ts`, …).
2. **`cd backend && npm test` phải ≥ số test cuối Plan 1.** Không được làm đỏ test nào.
3. **Không đụng vào Cờ Tỷ Phú.** Không sửa `Board.tsx`, `Cell.tsx`, `App.tsx` (trừ đúng một
   nhánh rẽ ở Task 5), `platform/games/monopoly/*`.
4. Comment trong code bằng **tiếng Việt**.
5. Không dùng `react-three-fiber` / 3D cho game này.
6. Mọi ngẫu nhiên phải nhận `rng: () => number` để test được tất định. **Không gọi thẳng
   `Math.random()` trong `rules.ts`.**

**CỔNG CHẤT LƯỢNG** (chạy sau mỗi task):

```bash
cd backend  && npm test && npx tsc --noEmit
cd frontend && npx tsc -b && npm run build
```

## Bài học rút từ đợt thực thi Plan 1 — đọc trước khi bắt đầu

Bốn điều này đã thật sự gây mất thời gian ở plan trước. Tránh lặp lại:

1. **Luôn chạy `npx tsc --noEmit` kèm `npm test`, không bao giờ chỉ chạy `npm test`.**
   TypeScript bắt được cả một lớp lỗi mà vitest không thấy — nhất là chỗ `viewFor` phải khớp
   `BaseGameState & Record<string, unknown>`. Nếu `viewFor` báo lỗi kiểu, ép qua `unknown`:
   `viewFor: (state) => ({ … }) as unknown as BaseGameState & Record<string, unknown>`.

2. **Test KHÔNG được phụ thuộc vào ngẫu nhiên thật.** Ở Plan 1 có một test dùng xúc xắc thật
   nên hỏng ngẫu nhiên khoảng 1/6 số lần chạy — mất công điều tra vô ích. Trong plan này:
   `buildDeck` nhận `rng` nên test luôn truyền hàm tất định; **các test về luồng chơi phải tự
   gán thẳng `s.deck` và `s.currentCard`** thay vì dựa vào bài được xáo.

3. **Đừng để lại biến chết.** Khi thay một khối code, xoá luôn các biến phía trên chỉ phục vụ
   khối cũ.

4. **Nếu một bước "viết test cho đỏ" mà test lại xanh ngay**, đừng lờ đi — hãy nói rõ trong
   báo cáo. Nó thường có nghĩa là test chưa kiểm đúng thứ cần kiểm.

---

## File Structure

**Tạo mới:**

| File | Trách nhiệm |
|---|---|
| `backend/src/platform/games/nothanks/types.ts` | `NoThanksState`, `NoThanksPlayer` |
| `backend/src/platform/games/nothanks/rules.ts` | Hàm thuần: dựng bài, tính điểm, xếp hạng |
| `backend/src/platform/games/nothanks/engine.ts` | Xử lý `take` / `pass`, kết thúc ván |
| `backend/src/platform/games/nothanks/module.ts` | Adapter `GameModule` |
| `backend/test/nothanks.rules.test.ts` | Test hàm thuần |
| `backend/test/nothanks.engine.test.ts` | Test luồng chơi |
| `frontend/src/components/MiniGameScreen.tsx` | Khung chung cho game không phải Cờ Tỷ Phú |
| `frontend/src/games/registry.tsx` | `GameId → React component` |
| `frontend/src/games/nothanks/types.ts` | Kiểu view phía FE |
| `frontend/src/games/nothanks/NoThanksView.tsx` | Giao diện game |

**Sửa:** `backend/src/platform/registry.ts` (+1 dòng), `frontend/src/App.tsx` (+1 nhánh rẽ),
`frontend/src/components/lobby/GamePicker.tsx` (+1 phần tử mảng).

---

### Task 1: Kiểu dữ liệu + hàm thuần

**Files:**
- Create: `backend/src/platform/games/nothanks/types.ts`, `rules.ts`
- Test: `backend/test/nothanks.rules.test.ts`

**Interfaces:**
- Produces: `NoThanksState`, `NoThanksPlayer`, `buildDeck`, `startingChips`, `scoreCards`,
  `finalScore`, `decideWinners` — Task 2 và 3 dùng.

- [ ] **Bước 1: Viết test thất bại**

Tạo `backend/test/nothanks.rules.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import {
  buildDeck, startingChips, scoreCards, finalScore, decideWinners,
} from '../src/platform/games/nothanks/rules';
import type { NoThanksPlayer } from '../src/platform/games/nothanks/types';

/** RNG tất định: luôn trả 0 → mọi lựa chọn ngẫu nhiên lấy phần tử đầu. */
const rngZero = () => 0;

function nguoiChoi(id: string, cards: number[], chips: number): NoThanksPlayer {
  return { id, name: id, color: '#fff', chips, cards, score: 0 };
}

describe('buildDeck', () => {
  it('trả đúng 24 lá', () => {
    expect(buildDeck(rngZero)).toHaveLength(24);
  });

  it('mọi lá nằm trong khoảng 3..35 và không trùng nhau', () => {
    const d = buildDeck(Math.random);
    expect(new Set(d).size).toBe(24);
    d.forEach((n) => {
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(35);
    });
  });

  it('hai lần dựng bài khác nhau (thật sự có xáo)', () => {
    const a = buildDeck(Math.random).join(',');
    const b = buildDeck(Math.random).join(',');
    const c = buildDeck(Math.random).join(',');
    expect(a === b && b === c).toBe(false);
  });
});

describe('startingChips', () => {
  it('2..5 người thì 11 chip', () => {
    [2, 3, 4, 5].forEach((n) => expect(startingChips(n)).toBe(11));
  });
  it('6 người thì 9 chip', () => {
    expect(startingChips(6)).toBe(9);
  });
});

describe('scoreCards — mỗi dãy liên tiếp chỉ tính lá nhỏ nhất', () => {
  it('bộ rỗng = 0', () => {
    expect(scoreCards([])).toBe(0);
  });
  it('các lá rời rạc thì cộng hết', () => {
    expect(scoreCards([5, 12, 20])).toBe(37);
  });
  it('một dãy liên tiếp chỉ tính lá đầu', () => {
    expect(scoreCards([5, 6, 7])).toBe(5);
  });
  it('trộn dãy và lá rời', () => {
    expect(scoreCards([5, 6, 7, 12, 20, 21])).toBe(5 + 12 + 20);
  });
  it('không phụ thuộc thứ tự đầu vào', () => {
    expect(scoreCards([21, 6, 20, 5, 12, 7])).toBe(37);
  });
  it('một lá duy nhất', () => {
    expect(scoreCards([35])).toBe(35);
  });
});

describe('finalScore', () => {
  it('trừ số chip còn lại', () => {
    expect(finalScore([5, 6, 7], 4)).toBe(1);
  });
  it('có thể âm', () => {
    expect(finalScore([3], 11)).toBe(-8);
  });
  it('không có bài, còn chip', () => {
    expect(finalScore([], 11)).toBe(-11);
  });
});

describe('decideWinners — điểm THẤP nhất thắng', () => {
  it('một người thắng', () => {
    const ps = [nguoiChoi('a', [3], 5), nguoiChoi('b', [30], 0)];
    ps.forEach((p) => { p.score = finalScore(p.cards, p.chips); });
    expect(decideWinners(ps)).toEqual(['a']);
  });

  it('hoà thì cùng thắng', () => {
    const ps = [nguoiChoi('a', [10], 0), nguoiChoi('b', [10], 0), nguoiChoi('c', [30], 0)];
    ps.forEach((p) => { p.score = finalScore(p.cards, p.chips); });
    expect(decideWinners(ps).sort()).toEqual(['a', 'b']);
  });
});
```

- [ ] **Bước 2: Chạy cho thất bại**

```bash
cd backend && npx vitest run test/nothanks.rules.test.ts
```

Kỳ vọng: FAIL — không tìm thấy module.

- [ ] **Bước 3: Tạo `backend/src/platform/games/nothanks/types.ts`**

```ts
// ============================================================
// Mô hình dữ liệu No Thanks! (Không, Cảm Ơn!)
// Spec: docs/superpowers/specs/2026-08-08-multi-game-platform-design.md §B2
// ============================================================

import { BaseGameState } from '../../types';

export interface NoThanksPlayer {
  id: string;
  name: string;
  color: string;
  chips: number;
  cards: number[];   // LUÔN giữ sắp xếp tăng dần
  score: number;     // chỉ có nghĩa khi state.finished === true
}

export interface NoThanksState extends BaseGameState {
  roomCode: string;
  players: NoThanksPlayer[];
  /** Các lá CHƯA lật. Lá kế tiếp nằm ở CUỐI mảng (lấy bằng pop()). */
  deck: number[];
  /** Lá đang nằm giữa bàn. null = đã hết bài. */
  currentCard: number | null;
  chipsOnCard: number;
  activePlayerIndex: number;
  finished: boolean;
  winnerIds: string[];
  logs: string[];
}
```

- [ ] **Bước 4: Tạo `backend/src/platform/games/nothanks/rules.ts`**

```ts
// ============================================================
// Hàm thuần của No Thanks!. KHÔNG hàm nào ở đây được gọi Math.random() trực tiếp —
// mọi ngẫu nhiên đi qua tham số `rng` để test được tất định.
// ============================================================

import { NoThanksPlayer } from './types';

/**
 * Dựng bộ bài một ván: số 3..35 (33 lá), xáo, bỏ ra 9 lá → còn 24 lá.
 * Trả về mảng mà `pop()` cho lá lật kế tiếp.
 */
export function buildDeck(rng: () => number): number[] {
  const deck: number[] = [];
  for (let n = 3; n <= 35; n++) deck.push(n);

  // Xáo Fisher-Yates
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  // Bỏ 9 lá (không ai được xem) → còn đúng 24 lá.
  return deck.slice(0, 24);
}

/** Số chip khởi đầu theo số người chơi. */
export function startingChips(playerCount: number): number {
  return playerCount >= 6 ? 9 : 11;
}

/**
 * Điểm phần bài: mỗi dãy số liên tiếp CHỈ tính lá nhỏ nhất.
 * Ví dụ [5,6,7,12,20,21] → 5 + 12 + 20 = 37.
 */
export function scoreCards(cards: number[]): number {
  if (cards.length === 0) return 0;
  const sorted = [...cards].sort((a, b) => a - b);
  let tong = 0;
  for (let i = 0; i < sorted.length; i++) {
    // Chỉ cộng khi lá này KHÔNG nối tiếp lá đứng trước → nó là đầu một dãy.
    if (i === 0 || sorted[i] !== sorted[i - 1] + 1) tong += sorted[i];
  }
  return tong;
}

/** Điểm cuối = điểm bài − số chip còn lại. Thấp nhất thắng. */
export function finalScore(cards: number[], chips: number): number {
  return scoreCards(cards) - chips;
}

/** Danh sách id người thắng (điểm thấp nhất; hoà thì nhiều người cùng thắng). */
export function decideWinners(players: NoThanksPlayer[]): string[] {
  if (players.length === 0) return [];
  const min = Math.min(...players.map((p) => p.score));
  return players.filter((p) => p.score === min).map((p) => p.id);
}
```

- [ ] **Bước 5: Chạy cho xanh**

```bash
cd backend && npx vitest run test/nothanks.rules.test.ts && npm test
```

- [ ] **Bước 6: Commit**

```bash
git add backend/src/platform/games/nothanks/ backend/test/nothanks.rules.test.ts
git commit -m "feat(nothanks): kieu du lieu va ham thuan tinh diem"
```

---

### Task 2: Engine + module

**Files:**
- Create: `backend/src/platform/games/nothanks/engine.ts`, `module.ts`
- Modify: `backend/src/platform/registry.ts`
- Test: `backend/test/nothanks.engine.test.ts`

**Interfaces:**
- Consumes: `rules.ts` (Task 1), `GameModule` từ `platform/types`.
- Produces: `noThanksModule` — registry và FE dùng.

- [ ] **Bước 1: Viết test thất bại**

Tạo `backend/test/nothanks.engine.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { noThanksModule } from '../src/platform/games/nothanks/module';
import type { NoThanksState } from '../src/platform/games/nothanks/types';
import { Player, DEFAULT_ROOM_SETTINGS } from '../src/game/types';

function thanhVien(id: string): Player {
  return {
    id, name: id, money: 0, position: 0, isBankrupt: false, inJail: false,
    jailTurns: 0, color: '#fff', getOutOfJailCards: 0, tokenSkin: 'default',
  };
}

function vanMoi(soNguoi = 3): NoThanksState {
  const ps = Array.from({ length: soNguoi }, (_, i) => thanhVien(`p${i + 1}`));
  return noThanksModule.init('ROOM', ps, DEFAULT_ROOM_SETTINGS);
}

describe('init', () => {
  it('chia đúng chip và lật sẵn lá đầu tiên', () => {
    const s = vanMoi(3);
    expect(s.players).toHaveLength(3);
    s.players.forEach((p) => {
      expect(p.chips).toBe(11);
      expect(p.cards).toEqual([]);
    });
    expect(s.currentCard).not.toBe(null);
    expect(s.chipsOnCard).toBe(0);
    expect(s.deck).toHaveLength(23);   // 24 lá trừ lá đang lật
    expect(s.finished).toBe(false);
  });

  it('6 người thì 9 chip', () => {
    expect(vanMoi(6).players[0].chips).toBe(9);
  });
});

describe('pass', () => {
  it('trừ 1 chip, cộng lên lá, chuyển lượt', () => {
    const s = vanMoi(3);
    const r = noThanksModule.handleAction(s, 'p1', { type: 'pass' });
    expect(r.ok).toBe(true);
    expect(s.players[0].chips).toBe(10);
    expect(s.chipsOnCard).toBe(1);
    expect(s.activePlayerIndex).toBe(1);
  });

  it('lượt quay vòng về đầu', () => {
    const s = vanMoi(3);
    noThanksModule.handleAction(s, 'p1', { type: 'pass' });
    noThanksModule.handleAction(s, 'p2', { type: 'pass' });
    noThanksModule.handleAction(s, 'p3', { type: 'pass' });
    expect(s.activePlayerIndex).toBe(0);
    expect(s.chipsOnCard).toBe(3);
  });

  it('không phải lượt thì bị từ chối', () => {
    const s = vanMoi(3);
    const r = noThanksModule.handleAction(s, 'p2', { type: 'pass' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Không phải lượt của bạn!');
  });

  it('hết chip thì KHÔNG pass được', () => {
    const s = vanMoi(3);
    s.players[0].chips = 0;
    const r = noThanksModule.handleAction(s, 'p1', { type: 'pass' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn hết chip rồi — bắt buộc phải lấy lá này!');
  });
});

describe('take', () => {
  it('lấy lá + toàn bộ chip trên lá, và GIỮ NGUYÊN lượt', () => {
    const s = vanMoi(3);
    const la = s.currentCard!;
    noThanksModule.handleAction(s, 'p1', { type: 'pass' });   // p1 bỏ 1 chip
    noThanksModule.handleAction(s, 'p2', { type: 'pass' });   // p2 bỏ 1 chip
    // giờ tới p3, trên lá có 2 chip
    const chipTruoc = s.players[2].chips;
    const r = noThanksModule.handleAction(s, 'p3', { type: 'take' });

    expect(r.ok).toBe(true);
    expect(s.players[2].cards).toContain(la);
    expect(s.players[2].chips).toBe(chipTruoc + 2);
    expect(s.chipsOnCard).toBe(0);
    expect(s.activePlayerIndex).toBe(2);        // VẪN là p3
    expect(s.currentCard).not.toBe(la);         // đã lật lá mới
  });

  it('bài trên tay luôn được sắp xếp tăng dần', () => {
    const s = vanMoi(2);
    s.deck = [10, 4];        // pop() sẽ cho 4 trước
    s.currentCard = 30;
    noThanksModule.handleAction(s, 'p1', { type: 'take' });  // lấy 30, lật 4
    noThanksModule.handleAction(s, 'p1', { type: 'take' });  // lấy 4,  lật 10
    expect(s.players[0].cards).toEqual([4, 30]);
  });
});

describe('kết thúc ván', () => {
  it('lấy lá cuối cùng thì ván kết thúc và tính điểm', () => {
    const s = vanMoi(2);
    s.deck = [];
    s.currentCard = 20;
    s.players[0].cards = [5];
    s.players[0].chips = 3;
    s.players[1].cards = [6];
    s.players[1].chips = 11;

    const r = noThanksModule.handleAction(s, 'p1', { type: 'take' });
    expect(r.ok).toBe(true);
    expect(s.finished).toBe(true);
    expect(s.currentCard).toBe(null);
    expect(noThanksModule.isFinished(s)).toBe(true);

    // p1: bài {5,20} → 25, chip 3 → 22.  p2: bài {6} → 6, chip 11 → -5.
    expect(s.players[0].score).toBe(22);
    expect(s.players[1].score).toBe(-5);
    expect(s.winnerIds).toEqual(['p2']);
  });

  it('ván đã kết thúc thì mọi hành động bị từ chối', () => {
    const s = vanMoi(2);
    s.finished = true;
    const r = noThanksModule.handleAction(s, 'p1', { type: 'take' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Ván đã kết thúc.');
  });
});

describe('viewFor — không được lộ bộ bài còn lại', () => {
  it('thay deck bằng deckCount', () => {
    const s = vanMoi(3);
    const v = noThanksModule.viewFor(s, 'p1') as Record<string, unknown>;
    expect(v.deck).toBeUndefined();
    expect(v.deckCount).toBe(23);
  });
});

describe('vòng đời', () => {
  it('onPlayerLeave xoá người chơi và không làm hỏng lượt', () => {
    const s = vanMoi(3);
    s.activePlayerIndex = 2;
    noThanksModule.onPlayerLeave(s, 'p1');
    expect(s.players.map((p) => p.id)).toEqual(['p2', 'p3']);
    expect(s.players[s.activePlayerIndex].id).toBe('p3');
  });

  it('shouldAbort khi còn dưới 2 người', () => {
    const s = vanMoi(3);
    expect(noThanksModule.shouldAbort(s)).toBe(false);
    noThanksModule.onPlayerLeave(s, 'p1');
    noThanksModule.onPlayerLeave(s, 'p2');
    expect(noThanksModule.shouldAbort(s)).toBe(true);
  });

  it('không dùng đồng hồ lượt', () => {
    expect(noThanksModule.timerSeconds(vanMoi(3))).toBe(null);
    expect(noThanksModule.onTimeout(vanMoi(3))).toBe(null);
  });

  it('relinkPlayer đổi id', () => {
    const s = vanMoi(2);
    noThanksModule.relinkPlayer(s, 'p1', 'p1_moi');
    expect(s.players[0].id).toBe('p1_moi');
  });
});
```

- [ ] **Bước 2: Chạy cho thất bại**

```bash
cd backend && npx vitest run test/nothanks.engine.test.ts
```

- [ ] **Bước 3: Tạo `backend/src/platform/games/nothanks/engine.ts`**

```ts
// ============================================================
// Máy trạng thái No Thanks!. Mọi hàm MUTATE state tại chỗ (theo quy ước platform).
// ============================================================

import { ActionResult } from '../../types';
import { NoThanksState } from './types';
import { finalScore, decideWinners } from './rules';

/** Lật lá kế tiếp ra giữa bàn. Nếu hết bài thì kết thúc ván. */
function latLaKeTiep(state: NoThanksState): void {
  const la = state.deck.pop();
  if (la === undefined) {
    state.currentCard = null;
    ketThucVan(state);
    return;
  }
  state.currentCard = la;
  state.chipsOnCard = 0;
}

/** Tính điểm, chốt người thắng, ghi log tổng kết. */
export function ketThucVan(state: NoThanksState): void {
  state.finished = true;
  state.players.forEach((p) => { p.score = finalScore(p.cards, p.chips); });
  state.winnerIds = decideWinners(state.players);

  const tenThang = state.players
    .filter((p) => state.winnerIds.includes(p.id))
    .map((p) => p.name)
    .join(', ');
  state.logs.push(`🏆 Hết bài! ${tenThang} thắng với điểm thấp nhất.`);
}

export function take(state: NoThanksState, playerId: string): ActionResult {
  if (state.finished) return { ok: false, error: 'Ván đã kết thúc.' };
  const p = state.players[state.activePlayerIndex];
  if (!p || p.id !== playerId) return { ok: false, error: 'Không phải lượt của bạn!' };
  if (state.currentCard === null) return { ok: false, error: 'Không còn lá nào trên bàn.' };

  const la = state.currentCard;
  const chipNhan = state.chipsOnCard;

  p.cards.push(la);
  p.cards.sort((a, b) => a - b);
  p.chips += chipNhan;

  const event = chipNhan > 0
    ? `${p.name} lấy lá ${la} và ${chipNhan} chip.`
    : `${p.name} lấy lá ${la}.`;
  state.logs.push(event);

  // Người vừa lấy GIỮ NGUYÊN lượt — họ quyết định luôn cho lá mới.
  latLaKeTiep(state);

  return { ok: true, event };
}

export function pass(state: NoThanksState, playerId: string): ActionResult {
  if (state.finished) return { ok: false, error: 'Ván đã kết thúc.' };
  const p = state.players[state.activePlayerIndex];
  if (!p || p.id !== playerId) return { ok: false, error: 'Không phải lượt của bạn!' };
  if (state.currentCard === null) return { ok: false, error: 'Không còn lá nào trên bàn.' };
  if (p.chips < 1) return { ok: false, error: 'Bạn hết chip rồi — bắt buộc phải lấy lá này!' };

  p.chips -= 1;
  state.chipsOnCard += 1;
  state.activePlayerIndex = (state.activePlayerIndex + 1) % state.players.length;

  const event = `${p.name} nói "Không, cảm ơn!" và bỏ 1 chip.`;
  state.logs.push(event);
  return { ok: true, event };
}
```

- [ ] **Bước 4: Tạo `backend/src/platform/games/nothanks/module.ts`**

```ts
// ============================================================
// Adapter No Thanks! cho tầng nền tảng.
// ============================================================

import { GameModule, GameAction, ActionResult } from '../../types';
import { Player, RoomSettings } from '../../../game/types';
import { NoThanksState } from './types';
import { buildDeck, startingChips } from './rules';
import { take, pass } from './engine';

export const noThanksModule: GameModule<NoThanksState> = {
  id: 'nothanks',
  displayName: 'Không, Cảm Ơn!',
  description: 'Né lá bài điểm cao. Luật 3 dòng, nghĩ mệt hơn tưởng.',
  minPlayers: 2,
  maxPlayers: 6,

  init: (roomCode: string, players: Player[], _settings: RoomSettings): NoThanksState => {
    const deck = buildDeck(Math.random);
    const chips = startingChips(players.length);
    const state: NoThanksState = {
      roomCode,
      players: players.map((p) => ({
        id: p.id, name: p.name, color: p.color, chips, cards: [], score: 0,
      })),
      deck,
      currentCard: deck.pop() ?? null,
      chipsOnCard: 0,
      activePlayerIndex: 0,
      finished: false,
      winnerIds: [],
      logs: [`Bắt đầu ván Không, Cảm Ơn! — mỗi người ${chips} chip, 24 lá bài.`],
    };
    return state;
  },

  handleAction: (state, playerId, action: GameAction): ActionResult => {
    switch (action.type) {
      case 'take': return take(state, playerId);
      case 'pass': return pass(state, playerId);
      default:     return { ok: false, error: 'Hành động không hợp lệ.' };
    }
  },

  // Không có gì bí mật GIỮA người chơi, nhưng bộ bài chưa lật thì phải giấu.
  viewFor: (state) => {
    const { deck, ...conLai } = state;
    return { ...conLai, deckCount: deck.length };
  },

  isFinished: (state) => state.finished,

  onPlayerLeave: (state, playerId) => {
    const idx = state.players.findIndex((p) => p.id === playerId);
    if (idx === -1) return null;
    const ten = state.players[idx].name;
    state.players.splice(idx, 1);

    // Giữ cho activePlayerIndex vẫn trỏ đúng người sau khi mảng ngắn lại.
    if (state.players.length === 0) {
      state.activePlayerIndex = 0;
    } else if (idx < state.activePlayerIndex) {
      state.activePlayerIndex -= 1;
    } else if (state.activePlayerIndex >= state.players.length) {
      state.activePlayerIndex = 0;
    }
    return `${ten} đã rời ván.`;
  },

  shouldAbort: (state) => state.players.length < 2,

  relinkPlayer: (state, oldId, newId) => {
    state.players.forEach((p) => { if (p.id === oldId) p.id = newId; });
    state.winnerIds = state.winnerIds.map((id) => (id === oldId ? newId : id));
  },

  // Game này không dùng đồng hồ lượt ở phiên bản đầu.
  timerSeconds: () => null,
  onTimeout: () => null,
};
```

- [ ] **Bước 5: Đăng ký vào registry**

`backend/src/platform/registry.ts` — thêm import và 1 dòng:

```ts
import { noThanksModule } from './games/nothanks/module';

export const GAME_MODULES: Partial<Record<GameId, GameModule<any>>> = {
  monopoly: monopolyModule,
  nothanks: noThanksModule,
};
```

- [ ] **Bước 6: Chạy cho xanh**

```bash
cd backend && npx vitest run test/nothanks.engine.test.ts && npm test && npx tsc --noEmit
```

Kỳ vọng: tất cả PASS. Test `platform.registry.test.ts` (Plan 1) tự động kiểm luôn module mới
có `min ≤ max`, có `description`, `id` khớp key.

- [ ] **Bước 7: Commit**

```bash
git add backend/src/platform/games/nothanks/ backend/src/platform/registry.ts backend/test/nothanks.engine.test.ts
git commit -m "feat(nothanks): engine + dang ky module vao registry"
```

---

### Task 3: Khung `MiniGameScreen` + registry frontend

**Files:**
- Create: `frontend/src/games/registry.tsx`, `frontend/src/components/MiniGameScreen.tsx`
- Modify: `frontend/src/App.tsx`

**Interfaces:**
- Consumes: `useRoom()` (Plan 1 Task 6) — `gameId`, `gameView`, `sendAction`.
- Produces: `MiniGameScreen`, `GAME_VIEWS` — Plan 3 (Skull) chỉ cần thêm 1 dòng vào `GAME_VIEWS`.

- [ ] **Bước 1: Tạo `frontend/src/games/registry.tsx`**

```tsx
import type { ComponentType } from 'react';
import { NoThanksView } from './nothanks/NoThanksView';

/** Props chung mà MỌI màn hình game nhận. */
export interface GameViewProps {
  view: Record<string, unknown>;
  playerId: string;
  isHost: boolean;
  sendAction: (type: string, payload?: Record<string, unknown>) => void;
  restartGame: () => void;
}

/** Thêm game mới = thêm 1 dòng vào đây. */
export const GAME_VIEWS: Record<string, ComponentType<GameViewProps>> = {
  nothanks: NoThanksView,
};
```

- [ ] **Bước 2: Tạo `frontend/src/components/MiniGameScreen.tsx`**

```tsx
import { useState } from 'react';
import { AlertCircle, LogOut, Volume2, VolumeX, X } from 'lucide-react';
import { GAME_VIEWS, type GameViewProps } from '../games/registry';
import { ChatPanel } from './ChatPanel';
import { GameLogs } from './GameLogs';
import { isSoundMuted, setSoundMuted } from '../utils/sound';
import type { ChatMessage } from '../types/game';

interface Props extends GameViewProps {
  gameId: string;
  title: string;
  roomCode: string;
  chats: ChatMessage[];
  sendChat: (msg: string) => void;
  errorMsg: string | null;
  clearError: () => void;
}

/**
 * Khung chung cho mọi game KHÔNG phải Cờ Tỷ Phú: header, cột chat/log, và chỗ cắm
 * màn hình riêng của từng game.
 */
export function MiniGameScreen(props: Props) {
  const { gameId, title, roomCode, chats, sendChat, errorMsg, clearError, ...viewProps } = props;
  const [muted, setMuted] = useState(isSoundMuted());
  const toggleMute = () => { const v = !muted; setSoundMuted(v); setMuted(v); };

  const View = GAME_VIEWS[gameId];
  const logs = (viewProps.view.logs as string[]) ?? [];

  return (
    <div className="h-[100dvh] w-screen bg-slate-950 text-slate-100 flex flex-col overflow-hidden select-none">
      {errorMsg && (
        <div role="alert" className="fixed top-4 right-4 left-4 md:left-auto z-[70] max-w-sm bg-red-950/90 border border-red-500/30 text-red-200 px-4 py-3.5 rounded-2xl shadow-2xl flex items-center justify-between gap-3 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="text-red-400 shrink-0" aria-hidden="true" />
            <span className="text-xs font-semibold">{errorMsg}</span>
          </div>
          <button onClick={clearError} aria-label="Đóng thông báo lỗi" className="text-red-400 hover:text-red-200 p-1">
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      <header className="h-14 border-b border-slate-900 flex items-center justify-between px-6 shrink-0 bg-slate-950/80 backdrop-blur-md z-50">
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <h1 className="text-sm font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400 uppercase">
            {title}
          </h1>
        </div>
        <div className="flex items-center gap-4 text-xs font-bold uppercase tracking-wider text-slate-400">
          <button onClick={toggleMute} aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'} className="p-1.5 rounded-lg hover:bg-slate-800">
            {muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
          </button>
          <span>Phòng: <span className="text-cyan-400 font-extrabold">{roomCode}</span></span>
        </div>
      </header>

      <div className="flex-1 overflow-hidden flex flex-col md:flex-row gap-4 p-4">
        <main className="flex-1 overflow-auto rounded-3xl border border-slate-900 bg-slate-950 p-4">
          {View ? <View {...viewProps} /> : (
            <p className="text-slate-400 text-sm">Chưa có giao diện cho game "{gameId}".</p>
          )}
        </main>

        <aside className="w-full md:w-[280px] flex flex-col gap-3 shrink-0 overflow-hidden">
          <div className="flex-[3] overflow-hidden">
            <GameLogs logs={logs} />
          </div>
          <div className="flex-[4] overflow-hidden flex flex-col">
            <ChatPanel chats={chats} sendChat={sendChat} />
          </div>
          <button
            onClick={() => {
              try { localStorage.removeItem('ctp_token'); localStorage.removeItem('ctp_room'); } catch { /* ignore */ }
              window.location.reload();
            }}
            className="w-full py-2.5 shrink-0 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-500 rounded-xl text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-2"
          >
            <LogOut size={12} aria-hidden="true" /> Thoát ra Sảnh
          </button>
        </aside>
      </div>
    </div>
  );
}
```

> ⚠️ Kiểm tra chữ ký thật của `GameLogs` trong `frontend/src/components/GameLogs.tsx` trước khi
> dùng. Nếu prop không phải `logs`, sửa lại cho khớp — **không sửa `GameLogs.tsx`**.

- [ ] **Bước 3: Thêm nhánh rẽ vào `frontend/src/App.tsx`**

Lấy thêm `gameId`, `gameView`, `sendAction` từ `useSocket()` (chúng đã có sẵn nhờ `...room`).
Thêm khối này **ngay trước** khối `if (gameState && gameState.phase === 'turn_order')`:

```tsx
  // Game không phải Cờ Tỷ Phú → dùng khung riêng.
  if (gameStarted && gameId && gameId !== 'monopoly' && gameView) {
    return (
      <MiniGameScreen
        gameId={gameId}
        title={gameId === 'nothanks' ? 'Không, Cảm Ơn!' : gameId}
        roomCode={roomCode}
        view={gameView}
        playerId={playerId}
        isHost={playerId === hostId}
        sendAction={sendAction}
        restartGame={restartGame}
        chats={chats}
        sendChat={sendChat}
        errorMsg={errorMsg}
        clearError={clearError}
      />
    );
  }
```

Thêm import: `import { MiniGameScreen } from './components/MiniGameScreen';`

- [ ] **Bước 4: Biên dịch**

```bash
cd frontend && npx tsc -b
```

Sẽ lỗi vì `NoThanksView` chưa tồn tại — đó là dự kiến, Task 4 tạo nó.

- [ ] **Bước 5: Commit sau khi Task 4 xong** (khung và view phải vào cùng một commit để cây
  luôn biên dịch được).

---

### Task 4: `NoThanksView`

**Files:**
- Create: `frontend/src/games/nothanks/types.ts`, `frontend/src/games/nothanks/NoThanksView.tsx`
- Modify: `frontend/src/components/lobby/GamePicker.tsx`

- [ ] **Bước 1: Tạo `frontend/src/games/nothanks/types.ts`**

```ts
export interface NoThanksPlayerView {
  id: string;
  name: string;
  color: string;
  chips: number;
  cards: number[];
  score: number;
}

export interface NoThanksViewState {
  roomCode: string;
  players: NoThanksPlayerView[];
  deckCount: number;
  currentCard: number | null;
  chipsOnCard: number;
  activePlayerIndex: number;
  finished: boolean;
  winnerIds: string[];
  logs: string[];
}

/** Gom các lá liên tiếp thành dãy — dùng để tô màu cho dễ nhìn "đầu dãy". */
export function gomDay(cards: number[]): number[][] {
  const sorted = [...cards].sort((a, b) => a - b);
  const days: number[][] = [];
  sorted.forEach((n) => {
    const cuoi = days[days.length - 1];
    if (cuoi && n === cuoi[cuoi.length - 1] + 1) cuoi.push(n);
    else days.push([n]);
  });
  return days;
}
```

- [ ] **Bước 2: Tạo `frontend/src/games/nothanks/NoThanksView.tsx`**

```tsx
import type { GameViewProps } from '../registry';
import { gomDay, type NoThanksViewState } from './types';
import { Coins, RotateCcw, Trophy } from 'lucide-react';

export function NoThanksView({ view, playerId, isHost, sendAction, restartGame }: GameViewProps) {
  const s = view as unknown as NoThanksViewState;
  const toi = s.players.find((p) => p.id === playerId);
  const dangToiLuot = s.players[s.activePlayerIndex]?.id === playerId;
  const hetChip = (toi?.chips ?? 0) < 1;

  if (s.finished) {
    const xepHang = [...s.players].sort((a, b) => a.score - b.score);
    return (
      <div className="max-w-2xl mx-auto">
        <h2 className="text-lg font-black text-amber-400 flex items-center gap-2 mb-4">
          <Trophy size={20} aria-hidden="true" /> Kết quả ván
        </h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[10px] uppercase tracking-wider text-slate-500 text-left">
              <th className="py-2">Hạng</th><th>Người chơi</th><th className="text-right">Bài</th>
              <th className="text-right">Chip</th><th className="text-right">Tổng</th>
            </tr>
          </thead>
          <tbody>
            {xepHang.map((p, i) => (
              <tr key={p.id} className={`border-t border-slate-900 ${s.winnerIds.includes(p.id) ? 'text-amber-300 font-extrabold' : 'text-slate-300'}`}>
                <td className="py-2">{i + 1}</td>
                <td>{p.name}{s.winnerIds.includes(p.id) && ' 🏆'}</td>
                <td className="text-right">{p.score + p.chips}</td>
                <td className="text-right">−{p.chips}</td>
                <td className="text-right">{p.score}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {isHost && (
          <button onClick={restartGame} className="mt-6 w-full py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-sm font-bold flex items-center justify-center gap-2">
            <RotateCcw size={16} aria-hidden="true" /> Chơi lại
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col items-center justify-center gap-6">
      <p className="text-[10px] uppercase tracking-widest text-slate-500">
        Còn {s.deckCount} lá · Lượt của <span className="text-cyan-400 font-bold">{s.players[s.activePlayerIndex]?.name}</span>
      </p>

      {/* Lá bài giữa bàn */}
      <div className="relative">
        <div className="w-32 h-44 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-300 text-slate-900 flex items-center justify-center shadow-2xl border-4 border-white">
          <span className="text-6xl font-black">{s.currentCard ?? '—'}</span>
        </div>
        {s.chipsOnCard > 0 && (
          <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-amber-500 text-amber-950 text-xs font-black flex items-center gap-1 shadow-lg">
            <Coins size={12} aria-hidden="true" /> {s.chipsOnCard}
          </div>
        )}
      </div>

      {/* Nút hành động */}
      <div className="flex gap-3">
        <button
          onClick={() => sendAction('take')}
          disabled={!dangToiLuot}
          className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-30 disabled:cursor-not-allowed text-sm font-bold"
        >
          Lấy lá này
        </button>
        <button
          onClick={() => sendAction('pass')}
          disabled={!dangToiLuot || hetChip}
          title={hetChip ? 'Bạn hết chip — bắt buộc phải lấy lá' : undefined}
          className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-sm font-bold"
        >
          {hetChip ? 'Hết chip!' : 'Không, cảm ơn! (−1 chip)'}
        </button>
      </div>

      {/* Người chơi */}
      <div className="w-full grid gap-2 sm:grid-cols-2 lg:grid-cols-3 mt-4">
        {s.players.map((p, i) => (
          <div
            key={p.id}
            className={`p-3 rounded-2xl border ${i === s.activePlayerIndex ? 'border-cyan-500/60 bg-cyan-950/20' : 'border-slate-800 bg-slate-900/40'}`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold" style={{ color: p.color }}>
                {p.name}{p.id === playerId && ' (bạn)'}
              </span>
              <span className="text-[11px] text-amber-400 font-bold flex items-center gap-1">
                <Coins size={11} aria-hidden="true" /> {p.chips}
              </span>
            </div>
            <div className="flex flex-wrap gap-1 mt-2">
              {gomDay(p.cards).map((day, di) => (
                <div key={di} className="flex">
                  {day.map((n, ni) => (
                    <span
                      key={n}
                      className={`px-1.5 py-0.5 text-[11px] font-bold border border-slate-700 ${ni === 0 ? 'bg-rose-900/60 text-rose-200' : 'bg-slate-800 text-slate-500'} ${ni === 0 ? 'rounded-l' : ''} ${ni === day.length - 1 ? 'rounded-r' : ''}`}
                      title={ni === 0 ? 'Lá này TÍNH điểm (đầu dãy)' : 'Lá này KHÔNG tính điểm'}
                    >
                      {n}
                    </span>
                  ))}
                </div>
              ))}
              {p.cards.length === 0 && <span className="text-[11px] text-slate-600">chưa có lá nào</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Bước 3: Thêm game vào `GamePicker.tsx`**

Thêm phần tử thứ hai vào `DANH_SACH_GAME`:

```tsx
  {
    id: 'nothanks',
    displayName: 'Không, Cảm Ơn!',
    description: 'Né lá bài điểm cao. Luật 3 dòng, nghĩ mệt hơn tưởng.',
    minPlayers: 2, maxPlayers: 6, emoji: '🙅',
  },
```

- [ ] **Bước 4: CỔNG CHẤT LƯỢNG**

```bash
cd backend  && npm test && npx tsc --noEmit
cd frontend && npx tsc -b && npm run build
```

- [ ] **Bước 5: KIỂM THỬ TAY — 3 tab**

`cd backend && npm run dev` + `cd frontend && npm run dev`, mở 3 tab.

- [ ] Sảnh hiện 2 thẻ game; chủ phòng chọn "Không, Cảm Ơn!"
- [ ] Bắt đầu → cả 3 tab vào màn No Thanks!, mỗi người 11 chip
- [ ] Bấm "Không, cảm ơn!" → chip giảm 1, chip trên lá tăng 1, lượt sang người kế
- [ ] Bấm "Lấy lá này" → nhận lá + toàn bộ chip, **vẫn là lượt mình**, lá mới hiện ra
- [ ] Người không tới lượt thì 2 nút bị mờ
- [ ] Ép hết chip (bấm pass liên tục) → nút pass đổi thành "Hết chip!" và bị khoá
- [ ] Chơi hết 24 lá → bảng điểm hiện, người điểm thấp nhất có 🏆
- [ ] Chủ phòng bấm "Chơi lại" → cả 3 tab về sảnh
- [ ] F5 giữa ván → vào lại đúng ván, thấy đúng chip và bài của mình
- [ ] Đóng 1 tab giữa ván → 2 tab kia chơi tiếp bình thường, server không sập
- [ ] **Mở DevTools → tab Network → WS**, xem payload `game_state_update`: **không được có
      trường `deck`**, chỉ có `deckCount`
- [ ] Quay lại chọn Cờ Tỷ Phú và chơi thử 1 lượt → **vẫn chạy bình thường**

- [ ] **Bước 6: Commit**

```bash
git add frontend/src/games/ frontend/src/components/MiniGameScreen.tsx frontend/src/App.tsx frontend/src/components/lobby/GamePicker.tsx
git commit -m "feat(nothanks): man hinh game va khung MiniGameScreen dung chung"
```

---

### Task 5: Chốt sổ

- [ ] **Bước 1: CỔNG CHẤT LƯỢNG đầy đủ**

```bash
cd backend  && npm test && npx tsc --noEmit && npm run build
cd frontend && npx tsc -b && npm run build && npm test
```

- [ ] **Bước 2: Cập nhật `docs/PROGRESS.md`**

```markdown
## ĐÃ XONG THÊM (2026-08-08, game #2 "Không, Cảm Ơn!")
Plan: `docs/superpowers/plans/2026-08-08-game-nothanks.md`

- `platform/games/nothanks/{types,rules,engine,module}.ts` — bộ 3..35 bỏ 9 lá còn 24;
  11 chip (2–5 người) / 9 chip (6 người); `take` giữ lượt, `pass` trừ chip; điểm = tổng lá
  đầu dãy − chip; hoà thì cùng thắng.
- `viewFor` giấu `deck`, chỉ lộ `deckCount` — chống xem trộm bài qua DevTools.
- FE: `MiniGameScreen` (khung chung cho mọi game ngoài Cờ Tỷ Phú) + `games/registry.tsx` +
  `NoThanksView`. `App.tsx` chỉ thêm đúng 1 nhánh rẽ.
- Backend: `tsc` sạch, toàn bộ test xanh. FE: `tsc -b` + `vite build` exit 0.
```

- [ ] **Bước 3: Commit**

```bash
git add docs/PROGRESS.md && git commit -m "docs: ghi lai game Khong Cam On"
```

---

## Self-Review

**Spec coverage (phần B + A7.2 + A7.3):**

| Mục spec | Task |
|---|---|
| B1 luật (bộ bài, chip, take/pass, hết chip, tính điểm, hoà) | Task 1 (điểm) + Task 2 (luồng) |
| B2 state | Task 1 |
| B3 hành động + câu lỗi | Task 2 |
| B4 `viewFor` giấu `deck` | Task 2 bước 4 + test bước 1 |
| B5 hàm thuần | Task 1 |
| B6 giao diện | Task 4 |
| A7.2 nhánh rẽ `App.tsx` | Task 3 bước 3 |
| A7.3 `games/`, `MiniGameScreen` | Task 3 |
| A7.4 thêm vào `GamePicker` | Task 4 bước 3 |

**Quét placeholder:** không có "TBD"/"TODO". Một chỗ duy nhất cần agent tự kiểm chứng là chữ
ký prop của `GameLogs` (Task 3 bước 2) — đã ghi rõ phải làm gì nếu lệch.

**Nhất quán kiểu:** `NoThanksState`/`NoThanksPlayer` (Task 1) dùng đúng tên ở Task 2.
`buildDeck(rng)`, `startingChips(n)`, `finalScore(cards, chips)`, `decideWinners(players)` —
khai báo Task 1, gọi đúng chữ ký ở Task 2. `GameViewProps` (Task 3) dùng đúng ở Task 4.
`gomDay` khai báo và dùng trong cùng Task 4.

**Một lỗi đã sửa khi tự soát:** bản nháp đầu để `deck` lọt vào `viewFor` (chỉ trải state ra).
Đã đổi thành huỷ cấu trúc bỏ `deck` và thêm `deckCount`, kèm test khẳng định
`v.deck === undefined`.
