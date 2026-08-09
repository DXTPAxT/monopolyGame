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

      // Bước GIỚI THIỆU (không khai `anchor`): cố ý không tô sáng gì cả — phủ mờ toàn màn,
      // thẻ tự canh giữa. Đây là trạng thái hợp lệ, KHÔNG phải lỗi nên không cảnh báo.
      if (!step.anchor) { setMuc(null); return; }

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
      if (e.key === 'Escape') { onDong(); return; }

      // Bỏ qua mũi tên khi tiêu điểm đang ở ô nhập liệu — nếu không, người dùng vừa di con trỏ
      // trong ô chat của sảnh vừa vô tình nhảy bước tour.
      const el = e.target as HTMLElement | null;
      const tag = el?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el?.isContentEditable) return;

      if (e.key === 'ArrowRight') onSau();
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
