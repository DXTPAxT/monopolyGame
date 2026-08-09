# Mobile cho 5 game mini — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Áp khuôn mobile sẵn có của Cờ Tỷ Phú (thanh tab đáy + tấm trượt) vào `MiniGameScreen`, để cả 5 game mini lấy lại khoảng 30% chiều cao màn hình trên điện thoại.

**Architecture:** Sửa **một** chỗ dùng chung (`MiniGameScreen.tsx`) là cả 5 game hưởng — không đụng file riêng của game nào. Tái dùng nguyên `BottomSheet`, `MobileNavBar`, `useViewport` đã chạy thật từ đợt T4.4 (2026-07-02). Desktop **giữ nguyên tuyệt đối**.

**Tech Stack:** React 19, TypeScript, TailwindCSS 3, Vite, Vitest.

---

## Vì sao có đợt này — số đo thật

Đo bằng Playwright ngày 2026-08-09, 2 người chơi, đã vào ván:

| Máy | Khung game (`main`) | Cột phụ (`aside`) | Game chiếm |
|---|---|---|---|
| iPhone 390×844 | 575px | **165px** | **68%** màn |
| Android nhỏ 360×640 | 371px | **165px** | **58%** màn |

Cột phụ (nhật ký + chat + nút Thoát) bị xếp dọc xuống dưới khung game và **ăn cố định 165px**.
Hậu quả nhìn thấy được:
- **Đảo Chính**: lưới hành động cắt ngang — "Ám sát" / "Cướp" nửa vời, "Đổi bài" khuất hẳn.
- **Không, Cảm Ơn!**: danh sách người chơi bị cắt.
- **Pháo Hoa**: phải cuộn mới tới được tay bài của mình.
- *(Cờ Gánh và Sọ & Hoa Hồng vẫn vừa — nhưng cũng chật.)*

Cờ Tỷ Phú **không** bị vì nó có đợt mobile riêng (T4.4): thanh tab đáy + drawer, không có cột phụ
chiếm chỗ. Đợt này mang đúng khuôn đó sang cho 5 game còn lại.

**Mục tiêu đo được: khung game ≥ 85% chiều cao màn hình trên cả hai máy.**

---

## Global Constraints

Mọi task đều phải tuân thủ, không có ngoại lệ:

- **KHÔNG sửa file riêng của bất kỳ game nào**: `frontend/src/games/**` là vùng cấm tuyệt đối.
  Nếu bạn thấy mình phải sửa một `*View.tsx` để đạt yêu cầu → **DỪNG và báo**, vì như vậy nghĩa
  là thiết kế của plan sai.
- **KHÔNG sửa gì trong `backend/`.**
- **KHÔNG đụng `components/tour/`** — hướng dẫn chơi render view trong `#tour-san-khau`, không
  đi qua `MiniGameScreen`.
- **Desktop phải giống hệt trước.** Mọi thay đổi bố cục chỉ được áp dụng dưới ngưỡng `md`
  (768px). Cách an toàn: dùng `hidden md:flex`, `md:` prefix, hoặc rẽ nhánh bằng `isMobile`.
- **KHÔNG thêm thư viện npm**, không sửa `package.json`.
- **Comment code bằng TIẾNG VIỆT**, khớp phong cách sẵn có.
- **Cổng chất lượng sau MỖI task** (chạy đủ, không bỏ lệnh nào):
  ```
  cd frontend; npx tsc -b
  cd frontend; npm run build
  cd frontend; npx vitest run
  cd backend;  npm test
  ```
  Đạt: frontend **≥ 97 test xanh**, backend **≥ 879 test xanh**, `tsc` không lỗi, build exit 0.
  **Số test xanh không bao giờ được giảm.**
- **Commit sau mỗi task.** Kiểm `git status` trước khi báo xong.

---

## ⚠️ Bài học vừa trả giá hôm nay — đọc trước khi động vào flexbox

Sáng nay chính file `HanabiView.tsx` đã dính đúng cái bẫy này:

> Một bản sửa bố cục làm ĐÚNG cho desktop **đã phá mobile**. Các khối `shrink-0` ăn hết chỗ
> trong khung `main` cao 370–575px, khiến vùng `flex-1` co về **0px và biến mất hoàn toàn**.
> Trên desktop không có triệu chứng gì.

**Nên: sau mỗi thay đổi bố cục, phải đo LẠI CẢ HAI phía — mobile và desktop.** Task 3 làm việc đó
một cách hệ thống. Đừng bỏ.

---

## Cấu trúc file

| File | Trách nhiệm | Task |
|---|---|---|
| `frontend/src/components/mobile/MobileNavBar.tsx` | Thanh tab đáy — **tổng quát hoá** để nhận danh sách tab | 1 |
| `frontend/src/App.tsx` | Truyền bảng tab của Cờ Tỷ Phú (giữ nguyên hành vi) | 1 |
| `frontend/src/components/GameLogs.tsx` | Thêm **một prop tuỳ chọn** `luonMoRong` | 2 |
| `frontend/src/components/MiniGameScreen.tsx` | Bố cục mobile: ẩn cột phụ, thêm nav đáy + 2 tấm trượt | 2 |
| `docs/PROGRESS.md` | Ghi lại đợt này + số đo trước/sau | 3 |

**Không tạo file mới nào.** Toàn bộ mảnh ghép mobile đã tồn tại và đang chạy.

---

# Task 1: Tổng quát hoá `MobileNavBar`

Hiện `MobileNavBar` gõ cứng đúng 3 tab của Cờ Tỷ Phú (`Người chơi` / `Tài sản` / `Chat`). Các game
mini cần bộ tab khác. Cho nó nhận danh sách tab từ ngoài, và khai sẵn hai bảng tab.

**Files:**
- Modify: `frontend/src/components/mobile/MobileNavBar.tsx` (viết lại toàn bộ)
- Modify: `frontend/src/App.tsx` (đúng 2 chỗ: dòng import ~19, và lời gọi `<MobileNavBar>` ~280)

**Interfaces:**
- Produces: `TabMobile<T>`, `MobileNavBarProps<T>`, `MobileNavBar<T>`, `MobilePanel`, `MiniPanel`,
  `TAB_MONOPOLY`, `TAB_MINI`
- Consumes: không có (đây là task đầu)

> **Không có test tự động cho task này.** Frontend chạy `environment: 'node'` và dự án không cài
> testing-library, nên component không render test được. Cổng chất lượng là `tsc` + `build` +
> kiểm mắt ở Task 3. Đây là hạn chế sẵn có của dự án, không phải thiếu sót của bạn.

---

- [ ] **Bước 1: Viết lại `MobileNavBar.tsx`**

Thay TOÀN BỘ nội dung file bằng:

```tsx
import { Users, Briefcase, MessageSquare, Terminal } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/** Tab của Cờ Tỷ Phú. Giữ nguyên tên kiểu để `App.tsx` không phải đổi gì khác. */
export type MobilePanel = 'players' | 'portfolio' | 'chat';

/** Tab của các game mini (dùng trong `MiniGameScreen`). */
export type MiniPanel = 'log' | 'chat';

export interface TabMobile<T extends string = string> {
  id: T;
  label: string;
  Icon: LucideIcon;
}

/**
 * Bảng tab của Cờ Tỷ Phú — đúng 3 tab như trước khi tổng quát hoá.
 * Nút "Thoát ra Sảnh" CỐ Ý không có tab riêng; nó nằm trong tấm trượt "Người chơi".
 */
export const TAB_MONOPOLY: readonly TabMobile<MobilePanel>[] = [
  { id: 'players', label: 'Người chơi', Icon: Users },
  { id: 'portfolio', label: 'Tài sản', Icon: Briefcase },
  { id: 'chat', label: 'Chat', Icon: MessageSquare },
];

/**
 * Bảng tab của game mini. Chỉ 2 tab vì các game mini không có khái niệm "tài sản",
 * và danh sách người chơi đã nằm sẵn trong màn hình từng game.
 * Nút "Thoát ra Sảnh" nằm trong tấm trượt "Nhật ký" — cùng cách Cờ Tỷ Phú đang làm.
 */
export const TAB_MINI: readonly TabMobile<MiniPanel>[] = [
  { id: 'log', label: 'Nhật ký', Icon: Terminal },
  { id: 'chat', label: 'Chat', Icon: MessageSquare },
];

export interface MobileNavBarProps<T extends string> {
  tabs: readonly TabMobile<T>[];
  active: T | null;
  onOpen: (id: T) => void;
}

/** Thanh tab dính đáy, chỉ hiện trên mobile (`md:hidden`). Mở tấm trượt tương ứng. */
export function MobileNavBar<T extends string>({ tabs, active, onOpen }: MobileNavBarProps<T>) {
  return (
    <nav
      className="md:hidden fixed inset-x-0 bottom-0 z-50 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 flex items-stretch"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label="Điều hướng bảng phụ"
    >
      {tabs.map(({ id, label, Icon }) => {
        const on = active === id;
        return (
          <button
            key={id}
            onClick={() => onOpen(id)}
            aria-label={label}
            aria-pressed={on}
            className={`flex-1 min-h-[52px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
              on ? 'text-cyan-400' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon size={20} aria-hidden="true" />
            <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
```

> Ba điều **giữ nguyên từng chữ** so với bản cũ vì Cờ Tỷ Phú đang phụ thuộc vào chúng:
> class của `<nav>`, `min-h-[52px]` mỗi tab, và `paddingBottom: env(safe-area-inset-bottom)`.

- [ ] **Bước 2: Sửa `App.tsx` — đúng 2 chỗ**

Dòng import (khoảng dòng 19), thêm `TAB_MONOPOLY`:

```tsx
import { MobileNavBar, TAB_MONOPOLY, type MobilePanel } from './components/mobile/MobileNavBar';
```

Lời gọi (khoảng dòng 280), thêm prop `tabs`:

```tsx
<MobileNavBar tabs={TAB_MONOPOLY} active={openPanel} onOpen={(p) => setOpenPanel((cur) => (cur === p ? null : p))} />
```

**KHÔNG đổi gì khác trong `App.tsx`.** Ba `<BottomSheet>` của Cờ Tỷ Phú giữ nguyên hoàn toàn.

- [ ] **Bước 3: Cổng chất lượng**

```
cd frontend; npx tsc -b
cd frontend; npm run build
cd frontend; npx vitest run
```

Nếu `tsc` báo lỗi ở `onOpen` của `App.tsx`, nghĩa là suy luận kiểu tổng quát chưa chạy — kiểm lại
`TAB_MONOPOLY` đã khai `readonly TabMobile<MobilePanel>[]` chưa. **Đừng "chữa" bằng `as any`.**

- [ ] **Bước 4: Commit**

```bash
git add frontend/src/components/mobile/MobileNavBar.tsx frontend/src/App.tsx
git commit -m "refactor(mobile): MobileNavBar nhan danh sach tab tu ngoai"
```

---

# Task 2: Bố cục mobile cho `MiniGameScreen`

**Files:**
- Modify: `frontend/src/components/GameLogs.tsx` (thêm 1 prop tuỳ chọn)
- Modify: `frontend/src/components/MiniGameScreen.tsx`

**Interfaces:**
- Consumes: `MobileNavBar`, `TAB_MINI`, `MiniPanel` (Task 1); `BottomSheet`, `useViewport` (có sẵn)
- Produces: không có gì cho task sau

> `GameLogs` **chỉ được `MiniGameScreen` dùng** (đã kiểm bằng grep toàn bộ `src/`). Cờ Tỷ Phú
> không dùng nó. Nên thêm prop ở đây không thể ảnh hưởng Cờ Tỷ Phú.

---

- [ ] **Bước 1: Thêm prop `luonMoRong` cho `GameLogs`**

`GameLogs` mặc định **thu gọn** và chỉ hiện đúng dòng mới nhất (cao 52px). Trong một tấm trượt
dành riêng cho nhật ký thì như vậy là vô nghĩa — phải mở sẵn.

Trong `frontend/src/components/GameLogs.tsx`:

```tsx
interface GameLogsProps {
  logs: string[];
  /**
   * Luôn mở rộng, và bỏ luôn nút thu gọn ở header.
   * Dùng khi `GameLogs` đã nằm trong một tấm trượt dành riêng cho nó (mobile) — ở đó việc
   * thu gọn không còn ý nghĩa. Mặc định `false` để giữ nguyên hành vi cũ trên desktop.
   */
  luonMoRong?: boolean;
}

export function GameLogs({ logs, luonMoRong = false }: GameLogsProps) {
  const logEndRef = useRef<HTMLDivElement>(null);
  const [tuMoRong, setTuMoRong] = useState(false);
  const expanded = luonMoRong || tuMoRong;
  // ...phần còn lại giữ nguyên...
```

Rồi sửa **ba** chỗ dùng biến cũ:

1. `useEffect` phụ thuộc: đổi `}, [logs, expanded]);` — giữ nguyên, `expanded` vẫn đúng tên.
2. Nút header: chỉ cho bấm khi KHÔNG ở chế độ luôn mở.
   ```tsx
   <button
     onClick={() => setTuMoRong(!tuMoRong)}
     disabled={luonMoRong}
     className="w-full py-1.5 px-3 bg-slate-900/40 border-b border-slate-900/40 hover:bg-slate-900/85 transition-colors flex items-center justify-between shrink-0 select-none disabled:cursor-default"
   >
   ```
3. Khung ngoài cùng: khi luôn mở thì để nó cao theo tấm trượt thay vì cố định 185px.
   ```tsx
   <div className={`flex flex-col bg-slate-950 border border-slate-900/60 rounded-xl overflow-hidden transition-all duration-300 shadow-inner ${
     luonMoRong ? 'h-full' : expanded ? 'h-[185px]' : 'h-[52px]'
   }`}>
   ```

Mọi thứ khác trong `GameLogs.tsx` giữ nguyên, kể cả toàn bộ hàm `getLogEventStyle`.

- [ ] **Bước 2: Viết lại phần bố cục của `MiniGameScreen.tsx`**

Thêm vào khối import ở đầu file:

```tsx
import { useState, useEffect } from 'react';
import { useViewport } from '../hooks/useViewport';
import { BottomSheet } from './mobile/BottomSheet';
import { MobileNavBar, TAB_MINI, type MiniPanel } from './mobile/MobileNavBar';
```

*(File đã `import { useState } from 'react'` — gộp `useEffect` vào dòng đó, đừng thêm dòng import
thứ hai từ `'react'`.)*

Ngay sau `const [moTour, setMoTour] = useState(false);`, thêm:

```tsx
  const { isMobile } = useViewport();
  const [bangMo, setBangMo] = useState<MiniPanel | null>(null);
  // Rời khỏi cỡ mobile thì đóng tấm trượt, nếu không nó kẹt lại vô hình.
  useEffect(() => { if (!isMobile) setBangMo(null); }, [isMobile]);

  /** Thoát về sảnh — dùng chung cho nút desktop và nút trong tấm trượt. */
  const thoatVeSanh = () => {
    try { localStorage.removeItem('ctp_token'); localStorage.removeItem('ctp_room'); } catch { /* ignore */ }
    window.location.reload();
  };
```

Đổi thẻ bọc vùng nội dung — **thêm padding đáy chừa chỗ cho thanh nav** (nav là `fixed` nên nó
đè lên nội dung):

```tsx
{/* pb dưới md: chừa chỗ cho thanh tab đáy (52px) + tai thỏ. Từ md trở lên trả về p-4 như cũ. */}
<div className="flex-1 overflow-hidden flex flex-col md:flex-row gap-4 p-4 pb-[calc(60px+env(safe-area-inset-bottom))] md:pb-4">
```

Đổi `<aside>` thành **chỉ hiện từ md trở lên** (giữ nguyên toàn bộ ruột bên trong):

```tsx
<aside className="hidden md:flex w-[280px] flex-col gap-3 shrink-0 overflow-hidden">
```

*(Bỏ `w-full` vì giờ nó không bao giờ hiện ở cỡ mobile nữa.)*

Nút "Thoát ra Sảnh" trong `<aside>`: đổi `onClick` thành `onClick={thoatVeSanh}`, giữ nguyên class.

Cuối cùng, **thêm khối mobile ngay trước `{moTour && ...}`** ở cuối component:

```tsx
      {/* MOBILE: thanh tab đáy + tấm trượt. Nhờ vậy khung game chiếm gần trọn màn hình. */}
      {isMobile && (
        <>
          <MobileNavBar
            tabs={TAB_MINI}
            active={bangMo}
            onOpen={(p) => setBangMo((cur) => (cur === p ? null : p))}
          />

          <BottomSheet open={bangMo === 'log'} onClose={() => setBangMo(null)} title="Nhật ký trận đấu" heightMode="tall">
            <div className="h-[55vh]">
              <GameLogs logs={logs} luonMoRong />
            </div>
            <button
              onClick={thoatVeSanh}
              className="w-full mt-4 py-3 bg-slate-800 border border-slate-700 text-slate-300 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              <LogOut size={14} aria-hidden="true" /> Thoát ra Sảnh
            </button>
          </BottomSheet>

          <BottomSheet open={bangMo === 'chat'} onClose={() => setBangMo(null)} title="Trò chuyện" heightMode="tall">
            <ChatPanel chats={chats} sendChat={sendChat} />
          </BottomSheet>
        </>
      )}
```

> Nút Thoát nằm **trong tấm trượt Nhật ký**, không chiếm tab riêng — đúng quyết định mà Cờ Tỷ Phú
> đã dùng (nó để nút Thoát trong tấm trượt "Người chơi", `App.tsx` dòng ~289).

- [ ] **Bước 3: Cổng chất lượng**

```
cd frontend; npx tsc -b
cd frontend; npm run build
cd frontend; npx vitest run
cd backend;  npm test
```

- [ ] **Bước 4: Kiểm mắt nhanh trước khi commit**

Chạy `cd backend; npm run dev` và `cd frontend; npm run dev`, mở
`http://localhost:5173`, bật chế độ mô phỏng điện thoại của trình duyệt (390×844), tạo phòng
2 người, chơi thử **một** game mini bất kỳ. Xác nhận:
- Thanh tab đáy có 2 tab **Nhật ký** và **Chat**.
- Bấm **Nhật ký** → tấm trượt mở, nhật ký **đã mở sẵn** (không phải bấm thêm), có nút Thoát ở dưới.
- Bấm **Chat** → tấm trượt chat mở, gõ được.
- Thanh tab **không che** phần cuối của khung game.
- Thu cửa sổ về cỡ desktop → thanh tab biến mất, cột phụ bên phải hiện lại như cũ.

- [ ] **Bước 5: Commit**

```bash
git add frontend/src/components/GameLogs.tsx frontend/src/components/MiniGameScreen.tsx
git commit -m "feat(mobile): nav day + tam truot cho 5 game mini, tra lai chieu cao man hinh"
```

---

# Task 3: Đo lại cả hai phía + chốt sổ

Đây là task **bắt buộc**, không được gộp vào Task 2. Sáng nay một bản sửa bố cục đúng cho desktop
đã âm thầm phá mobile; task này tồn tại để chuyện đó không lặp lại theo chiều ngược lại.

**Files:**
- Modify: `docs/PROGRESS.md`

---

- [ ] **Bước 1: Cài Playwright ở thư mục tạm (KHÔNG đụng `package.json` dự án)**

```
cd <thư mục tạm>; npm init -y; npm i playwright; npx playwright install chromium
```

⚠️ **Cạm bẫy số một:** token vào lại phòng nằm ở `localStorage` dưới **một** khoá `ctp_token`.
Hai tab cùng trình duyệt sẽ ghi đè token của nhau → **mỗi người chơi phải là một `BrowserContext`
riêng**.

- [ ] **Bước 2: Viết kịch bản đo**

Kịch bản phải làm được, cho **cả 6 game** (`monopoly`, `nothanks`, `skull`, `coup`, `coganh`,
`hanabi`) × **4 cỡ màn** (`390×844` mobile, `360×640` mobile, `1280×800` desktop, `1280×720` desktop):

1. Tạo phòng bằng người chơi 1, người chơi 2 vào bằng mã lấy từ `localStorage.getItem('ctp_room')`.
   Selector của sảnh: `input[placeholder="Nhập tên..."]`, `input[placeholder="Mã phòng..."]`,
   `button:has-text("Tạo Phòng")`, `button:has-text("Tham Gia")`.
2. Chọn game bằng `button:has-text("<tên game>")`, rồi `button:has-text("Bắt Đầu")`.
   *(Cờ Tỷ Phú có pha xếp lượt — cả hai người phải bấm `button:has-text("Tung")` trước.)*
3. Với mỗi tổ hợp, ghi lại:
   ```js
   {
     mainCao: main.getBoundingClientRect().height,
     manCao: document.documentElement.clientHeight,
     phanTram: Math.round(mainCao / manCao * 100),
     cuonNgang: document.documentElement.scrollWidth > document.documentElement.clientWidth,
     coNavDay: !!document.querySelector('nav[aria-label="Điều hướng bảng phụ"]'),
     coCotPhu: !!document.querySelector('aside') &&
               document.querySelector('aside').getBoundingClientRect().height > 0,
   }
   ```
4. Chụp ảnh mỗi tổ hợp để nhìn bằng mắt.

- [ ] **Bước 3: Tiêu chí ĐẠT — kiểm từng dòng, không được bỏ qua dòng nào**

| # | Điều kiện | Áp dụng cho |
|---|---|---|
| 1 | `phanTram >= 85` ở màn cao ≥800px · `>= 80` ở màn cao 640px | 5 game mini, cả 2 cỡ mobile |
| 2 | `cuonNgang === false` | **cả 6 game, cả 4 cỡ màn** |
| 3 | `coNavDay === true` và `coCotPhu === false` | 5 game mini, 2 cỡ mobile |
| 4 | `coNavDay === false` và `coCotPhu === true` | 5 game mini, 2 cỡ desktop |
| 5 | Cờ Tỷ Phú ở cả 4 cỡ **giống hệt trước đợt này** | monopoly |

Mốc "trước" để so (đã đo ngày 2026-08-09): mini games được **68%** ở 390×844 và **58%** ở 360×640.

> ⚠️ **Đính chính tiêu chí 1 (sửa sau khi đo thật).** Bản đầu của plan này đặt `>= 85` cho MỌI cỡ
> mobile. Đó là **con số đặt sai**, không phải mục tiêu bị trượt: header cao 56px và thanh tab đáy
> cao 52px đều là thành phần bắt buộc, nên trên màn cao 640px chúng đã chiếm sẵn 17% —
> **trần vật lý chỉ là `(640 − 56 − 52) / 640 = 83%`.** Không cách nào đạt 85% ở đó mà không bỏ
> header. Tiêu chí đã sửa thành `>= 80` cho màn 640px; số đo thật đạt **81%**.

- [ ] **Bước 4: Kiểm riêng thứ Playwright không thấy được**

Với **Pháo Hoa** ở 390×844 và 360×640, khẳng định vùng tay đối thủ vẫn có chiều cao > 0:

```js
document.querySelector('[data-tour="hanabi-tay-doi-phuong"]').getBoundingClientRect().height
```

Sáng nay chỗ này từng co về đúng 0px và làm tay đối thủ biến mất hoàn toàn. Nếu nó lại về 0 →
**DỪNG và báo**, đừng tự chữa bằng cách gỡ `md:` prefix.

- [ ] **Bước 5: Nhìn ảnh bằng mắt**

Playwright không thay được mắt. Mở từng ảnh và kiểm với **cả 5 game mini** ở 360×640:
- Không có nút hay chữ nào bị cắt ngang giữa chừng.
- Nút bấm chính của game đều nằm trong màn, không phải cuộn mới thấy.
- Thanh tab đáy không đè lên nội dung game.
- Với Đảo Chính: **cả 7 hành động** đều nhìn thấy hoặc cuộn tới được dễ dàng.

- [ ] **Bước 6: Cập nhật `docs/PROGRESS.md`**

Thêm mục `## ĐÃ XONG THÊM (2026-08-09, mobile cho 5 game mini)` gồm:
- Bảng số đo **trước → sau** cho cả 6 game × 4 cỡ (con số THẬT bạn đo được, không phải chép lại
  con số trong plan này).
- Ghi rõ Cờ Tỷ Phú không đổi gì.
- Ghi rõ những gì **vẫn chưa kiểm được**: cảm giác chạm trên máy thật, và thẩm mỹ tổng thể.

- [ ] **Bước 7: Commit**

```bash
git add docs/PROGRESS.md
git commit -m "docs: ghi lai dot mobile cho 5 game mini kem so do truoc/sau"
```

---

## Không làm (YAGNI)

Ghi rõ để không ai tự ý thêm:

- **Không** đổi bố cục bên trong bất kỳ `*View.tsx` nào. Đợt này chỉ trả lại chiều cao; việc từng
  game dùng chiều cao đó ra sao là chuyện khác.
- **Không** thêm chỉ báo "có tin nhắn mới" trên tab Chat.
- **Không** thêm hộp xác nhận cho nút Thoát (Cờ Tỷ Phú hiện cũng không có — giữ cho nhất quán).
- **Không** đụng `useViewport`, `BottomSheet` — hai file đó đang chạy tốt cho Cờ Tỷ Phú.
- **Không** làm landscape mobile ở đợt này.
- **Không** sửa việc tồn đọng "đồng hồ Cờ Gánh bị cắt ở 720px" — khác vấn đề, khác đợt.
