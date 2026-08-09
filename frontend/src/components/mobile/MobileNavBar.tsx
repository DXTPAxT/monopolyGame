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
