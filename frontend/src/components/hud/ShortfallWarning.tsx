import { AlertCircle } from 'lucide-react';

interface ShortfallWarningProps {
  /** Số tiền cần có */
  need: number;
  /** Số tiền đang có */
  have: number;
  /** Nhãn phụ, ví dụ "để mua" / "để xây" */
  label?: string;
}

/**
 * Cảnh báo thiếu tiền, luôn kèm SỐ TIỀN CÒN THIẾU.
 * Không render gì khi đã đủ tiền. Dùng chung cho cả desktop lẫn mobile.
 */
export function ShortfallWarning({ need, have, label }: ShortfallWarningProps) {
  if (have >= need) return null;
  const missing = need - have;

  return (
    <div
      role="alert"
      className="flex items-center gap-2 text-[11px] sm:text-xs font-bold text-rose-300 bg-rose-950/40 border border-rose-800/50 rounded-lg px-2.5 py-2"
    >
      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>
        Không đủ tiền{label ? ` ${label}` : ''} — thiếu ${missing.toLocaleString()}
      </span>
    </div>
  );
}
