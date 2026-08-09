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
