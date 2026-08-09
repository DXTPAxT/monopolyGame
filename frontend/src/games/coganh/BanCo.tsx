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
    // Xoá cờ ở ĐẦU mỗi lần nhấn. Nếu lần chạm giữ trước kết thúc ngoài nút (kéo ngón tay ra
    // rồi mới thả) thì onClick của nút đó không chạy, cờ kẹt lại true và sẽ nuốt mất cú chạm
    // hợp lệ tiếp theo. Đặt ở đây thì cờ không bao giờ sống sót qua hai lần nhấn.
    // PHẢI đứng TRƯỚC lệnh return sớm bên dưới — nút không phải điểm đến cũng cần được xoá cờ.
    chanClickRef.current = false;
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
  /** Kéo ngón tay/chuột ra khỏi nút: bỏ luôn phần xem trước để không đọng lại vệt sáng. */
  const roiNut = () => {
    huyGiu();
    setXemTruoc(null);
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
              onPointerLeave={roiNut}
              onPointerCancel={roiNut}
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
