// Theme bàn cờ — đổi đồng bộ nền ngoài, khung bàn, khu trung tâm, và nền/viền/chữ
// của TỪNG ô cờ. Dải màu nhóm đất (brown/blue/pink…) GIỮ NGUYÊN vì là tín hiệu chức năng.
export interface BoardTheme {
  id: string;
  /** Gradient nền radial phía sau bàn (stops của Tailwind, dùng ở App.tsx) */
  appBg: string;
  /** Khung lưới bàn cờ (bg + border) */
  frame: string;
  /** Khu trung tâm "sân khấu" (bg + border) */
  center: string;
  /** Nền ô cờ thường (property/blank chưa tint đặc biệt) */
  cellBg: string;
  /** Viền ô cờ thường */
  cellBorder: string;
  /** Màu chữ tên ô */
  cellText: string;
}

export const BOARD_THEMES: Record<string, BoardTheme> = {
  // Neon Casino — tối, ánh xanh cyan/indigo (mặc định gốc)
  neon: {
    id: 'neon',
    appBg: 'from-indigo-950/20 via-slate-900/40 to-slate-950',
    frame: 'bg-slate-950 border-slate-800/40',
    center: 'bg-slate-950/50 border-slate-900/50',
    cellBg: 'bg-slate-900',
    cellBorder: 'border-slate-800/80',
    cellText: 'text-slate-200',
  },
  // Cổ điển — mặt nỉ xanh sòng bài, chữ kem
  classic: {
    id: 'classic',
    appBg: 'from-emerald-800/30 via-emerald-950/50 to-slate-950',
    frame: 'bg-emerald-950 border-emerald-700/40',
    center: 'bg-emerald-950/70 border-emerald-800/50',
    cellBg: 'bg-emerald-950/85',
    cellBorder: 'border-emerald-800/50',
    cellText: 'text-emerald-50',
  },
  // Tết Việt Nam — đỏ thắm, viền vàng kim, chữ vàng nhạt
  tet: {
    id: 'tet',
    appBg: 'from-red-800/30 via-red-950/50 to-slate-950',
    frame: 'bg-red-950 border-amber-600/40',
    center: 'bg-red-950/70 border-amber-700/40',
    cellBg: 'bg-red-950/85',
    cellBorder: 'border-amber-800/40',
    cellText: 'text-amber-50',
  },
  cyberpunk: {
    id: 'cyberpunk',
    appBg: 'from-fuchsia-950/30 via-violet-950/50 to-slate-950',
    frame: 'bg-violet-950 border-fuchsia-600/40',
    center: 'bg-violet-950/70 border-fuchsia-700/40',
    cellBg: 'bg-violet-950/85',
    cellBorder: 'border-fuchsia-800/40',
    cellText: 'text-fuchsia-100',
  },
  ocean: {
    id: 'ocean',
    appBg: 'from-cyan-950/30 via-blue-950/50 to-slate-950',
    frame: 'bg-blue-950 border-cyan-600/40',
    center: 'bg-blue-950/70 border-cyan-700/40',
    cellBg: 'bg-blue-950/85',
    cellBorder: 'border-cyan-800/40',
    cellText: 'text-cyan-50',
  },
  wukong: {
    id: 'wukong',
    appBg: 'from-amber-900/30 via-yellow-950/50 to-slate-950',
    frame: 'bg-yellow-950 border-amber-500/40',
    center: 'bg-yellow-950/70 border-amber-600/40',
    cellBg: 'bg-yellow-950/85',
    cellBorder: 'border-amber-700/40',
    cellText: 'text-amber-100',
  },
  galaxy: {
    id: 'galaxy',
    appBg: 'from-purple-950/30 via-indigo-950/50 to-black',
    frame: 'bg-indigo-950 border-purple-500/40',
    center: 'bg-indigo-950/70 border-purple-600/40',
    cellBg: 'bg-indigo-950/85',
    cellBorder: 'border-purple-700/40',
    cellText: 'text-purple-100',
  },
  sakura: {
    id: 'sakura',
    appBg: 'from-pink-900/30 via-rose-950/50 to-slate-950',
    frame: 'bg-rose-950 border-pink-400/40',
    center: 'bg-rose-950/70 border-pink-500/40',
    cellBg: 'bg-rose-950/85',
    cellBorder: 'border-pink-600/40',
    cellText: 'text-pink-50',
  },
};

export const DEFAULT_BOARD_THEME = 'neon';

export function getBoardTheme(id?: string): BoardTheme {
  return BOARD_THEMES[id || ''] || BOARD_THEMES[DEFAULT_BOARD_THEME];
}
