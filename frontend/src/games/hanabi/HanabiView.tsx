import { useMemo, useState } from 'react';
import type { GameViewProps } from '../registry';
import {
  docGhiChu, viTriKhop, LOP_MAU, MOI_MAU, NEO, SO_TRONG_BO, TEN_MAU, XU_TOI_DA,
} from './types';
import type { GhiChu, HanabiViewState, La, MauLa, NguoiChoiView } from './types';

/** Một lá ngửa — dùng cho tay đối phương, dây pháo hoa và bãi thải. */
function LaNgua({ la, sang }: { la: La; sang?: boolean }) {
  return (
    <div
      className={`w-11 h-14 rounded-lg border-2 flex items-center justify-center text-xl font-black text-white shadow ${LOP_MAU[la.mau]} ${
        sang ? 'ring-4 ring-yellow-300 scale-110' : ''
      } transition-all`}
      aria-label={`${TEN_MAU[la.mau]} ${la.so}`}
    >
      {la.so}
    </div>
  );
}

/** Câu mô tả cho trình đọc màn hình — phải nói rõ CẢ phần loại trừ, không chỉ phần đã biết chắc.
    Dùng chung cho tay mình (LaUp) lẫn tay đối phương (GhiChuNho) — cùng một GhiChu, cùng luật đọc. */
function moTaGhiChu(ghiChu: GhiChu): string {
  const { mau, so } = docGhiChu(ghiChu);
  const tenMauLoai = ghiChu.mauLoai.map((m) => TEN_MAU[m]);
  const phanMau = mau
    ? TEN_MAU[mau]
    : tenMauLoai.length > 0
      ? `chưa biết màu, không phải ${tenMauLoai.join(', ')}`
      : 'chưa biết màu';
  const phanSo = so
    ? `số ${so}`
    : ghiChu.soLoai.length > 0
      ? `không phải số ${ghiChu.soLoai.join(', ')}`
      : 'chưa biết số';
  return `${phanMau}; ${phanSo}`;
}

/** Phần "nhớ hộ" — chấm màu/chữ số đã bị LOẠI TRỪ. Chỉ hiện khi chưa biết chắc phần đó.
    Dùng chung cho tay mình (LaUp) lẫn tay đối phương (GhiChuNho). */
function PhanLoaiTru({ ghiChu, mau, so }: { ghiChu: GhiChu; mau: MauLa | null; so: number | null }) {
  return (
    <>
      {!mau && ghiChu.mauLoai.length > 0 && (
        <span className="flex items-center gap-0.5 flex-wrap justify-center max-w-full" aria-hidden="true">
          {/* Dấu ✗ là bắt buộc: thiếu nó thì một chấm đỏ nằm cạnh những lá tô đỏ
              (nghĩa là "LÀ đỏ") rất dễ bị đọc ngược thành "là màu này". */}
          <span className="text-[8px] text-white/70 leading-none">✗</span>
          {ghiChu.mauLoai.map((m) => (
            <span
              key={m}
              className={`w-2 h-2 rounded-full opacity-70 ring-1 ring-white/30 ${LOP_MAU[m]}`}
            />
          ))}
        </span>
      )}
      {!so && ghiChu.soLoai.length > 0 && (
        <span className="text-[8px] text-white/60">
          ✗{ghiChu.soLoai.map((n) => n).join('')}
        </span>
      )}
    </>
  );
}

/** Một lá ÚP — chỉ hiện manh mối đã nhận. Dùng cho tay của chính mình. */
function LaUp({ ghiChu, chon, onClick }: {
  ghiChu: GhiChu; chon: boolean; onClick: () => void;
}) {
  const { mau, so } = docGhiChu(ghiChu);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={chon}
      aria-label={moTaGhiChu(ghiChu)}
      className={`w-14 h-20 rounded-lg border-2 flex flex-col items-center justify-center gap-0.5 transition-all ${
        mau ? LOP_MAU[mau] : 'bg-slate-700 border-slate-500'
      } ${chon ? 'ring-4 ring-cyan-300 -translate-y-2' : 'hover:-translate-y-1'}`}
    >
      <span className="text-2xl font-black text-white drop-shadow">{so ?? '?'}</span>
      <span className="text-[9px] leading-tight text-white/80 px-0.5 text-center">
        {mau ? TEN_MAU[mau] : '?'}
      </span>
      <PhanLoaiTru ghiChu={ghiChu} mau={mau} so={so} />
    </button>
  );
}

/**
 * Ghi chú thu nhỏ dưới MỘT lá của đối phương — lá đã lộ mặt (LaNgua) nên KHÔNG cần nhắc lại
 * đây là lá gì, chỉ cần nói rõ HỌ đã được biết những gì về nó (để tránh mách trùng thông tin).
 * Trước đây chỗ này chỉ có ký hiệu đếm '✓✓'/'✓'/'·', làm mất phần chi tiết "biết chắc cái gì,
 * loại trừ cái gì" mà LaUp vẫn hiện đủ cho tay mình — nay dùng lại đúng cách hiển thị đó.
 */
function GhiChuNho({ ghiChu }: { ghiChu: GhiChu }) {
  const { mau, so } = docGhiChu(ghiChu);
  const rong = !mau && !so && ghiChu.mauLoai.length === 0 && ghiChu.soLoai.length === 0;

  return (
    <div
      className="flex flex-col items-center gap-0.5 min-h-[10px] w-11"
      aria-label={`Người này đã biết: ${moTaGhiChu(ghiChu)}`}
    >
      {/* Phần đã biết chắc. Màu vẽ bằng CHẤM chứ không bằng chữ: lá đối phương đã ngửa nên
          tên màu là thừa, mà "Xanh dương" ở khung 44px thì xuống dòng làm hàng lởm chởm.
          Dấu ✓ đối xứng với dấu ✗ của PhanLoaiTru — thiếu nó thì chấm đậm (đã biết) và chấm
          mờ (bị loại) chỉ khác nhau độ mờ, quá dễ đọc ngược. */}
      {(mau || so) && (
        <span className="flex items-center gap-0.5 leading-none" aria-hidden="true">
          <span className="text-[8px] text-emerald-300">✓</span>
          {mau && <span className={`w-2 h-2 rounded-full ring-1 ring-white/60 ${LOP_MAU[mau]}`} />}
          {so && <span className="text-[8px] font-bold text-slate-200">{so}</span>}
        </span>
      )}
      <PhanLoaiTru ghiChu={ghiChu} mau={mau} so={so} />
      {rong && <span className="text-[9px] text-slate-600 leading-none">·</span>}
    </div>
  );
}

export function HanabiView({ view, playerId, isHost, sendAction, restartGame }: GameViewProps) {
  const s = view as unknown as HanabiViewState;

  const [laChon, setLaChon] = useState<number | null>(null);
  const [nhanChon, setNhanChon] = useState<string | null>(null);
  const [manhMoiChon, setManhMoiChon] = useState<
    { kieu: 'mau' | 'so'; giaTri: MauLa | number } | null
  >(null);

  const toi = s.players.find((p) => p.id === playerId);
  const nguoiKhac = useMemo(
    () => s.players.filter((p) => p.id !== playerId),
    [s.players, playerId],
  );
  const denLuot = s.players[s.luot]?.id === playerId && !s.ketQua;

  // Người nhận manh mối: 2 người thì tự chọn luôn, nhiều hơn thì phải bấm.
  const nguoiNhan: NguoiChoiView | undefined =
    nguoiKhac.length === 1 ? nguoiKhac[0] : nguoiKhac.find((p) => p.id === nhanChon);

  const oSang = useMemo(() => {
    if (!nguoiNhan?.tay || !manhMoiChon) return [];
    return viTriKhop(nguoiNhan.tay, manhMoiChon.kieu, manhMoiChon.giaTri);
  }, [nguoiNhan, manhMoiChon]);

  function guiManhMoi() {
    if (!nguoiNhan || !manhMoiChon || oSang.length === 0) return;
    sendAction('manhMoi', {
      toiId: nguoiNhan.id, kieu: manhMoiChon.kieu, giaTri: manhMoiChon.giaTri,
    });
    setManhMoiChon(null);
  }

  function guiLa(type: 'danh' | 'bo') {
    if (laChon === null) return;
    sendAction(type, { viTri: laChon });
    setLaChon(null);
  }

  // ---- Màn kết thúc ----
  if (s.ketQua) {
    const { diem, danhHieu, lyDo } = s.ketQua;
    const moTaLyDo = {
      hoan_hao: 'Trọn vẹn cả 5 dây pháo hoa!',
      het_bai: 'Bộ bài đã hết.',
      chay_cau_chi: 'Cháy hết 3 cầu chì — buổi diễn đứt gánh giữa chừng.',
    }[lyDo];

    return (
      <div className="flex flex-col items-center justify-center h-full gap-5 text-center">
        <div className="text-6xl" aria-hidden="true">🎆</div>
        <div className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-rose-400">
          {diem} / 25
        </div>
        <p className="text-lg font-bold text-slate-100">{danhHieu}</p>
        <p className="text-sm text-slate-400">{moTaLyDo}</p>

        <div className="flex gap-2 mt-2">
          {MOI_MAU.map((m) => (
            <div key={m} className="flex flex-col items-center gap-1">
              <div className={`w-11 h-14 rounded-lg border-2 flex items-center justify-center text-xl font-black text-white ${LOP_MAU[m]} ${s.phaoHoa[m] === 0 ? 'opacity-25' : ''}`}>
                {s.phaoHoa[m] || '–'}
              </div>
              <span className="text-[10px] text-slate-500">{TEN_MAU[m]}</span>
            </div>
          ))}
        </div>

        {isHost && (
          <button
            onClick={restartGame}
            className="mt-3 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-bold text-sm"
          >
            Chơi lại
          </button>
        )}
      </div>
    );
  }

  // ---- Màn chơi ----
  return (
    // Bố cục ghim đáy CHỈ áp dụng từ `md:` trở lên. Trên điện thoại, khung `main` chỉ cao
    // ~370–575px; nếu ghim đáy ở đó thì các khối `shrink-0` ăn hết chỗ và vùng tay đối
    // phương (`flex-1`) co về 0 — tức là biến mất hẳn, đúng thứ quan trọng nhất phải nhìn.
    // Dưới `md` để mọi thứ trôi tự nhiên và `main` tự cuộn.
    <div className="flex flex-col gap-3 md:h-full md:min-h-0">
      {/* Bảng điều khiển: xu, cầu chì, số lá còn lại */}
      <div
        data-tour={NEO.bangDieuKhien}
        className="md:shrink-0 flex items-center justify-between flex-wrap gap-3 px-4 py-3 rounded-2xl bg-slate-900/60 border border-slate-800"
      >
        <div className="flex items-center gap-2" aria-label={`${s.xuManhMoi} xu manh mối`}>
          <span aria-hidden="true">🎆</span>
          <span className="text-sm font-bold text-cyan-300">{s.xuManhMoi}</span>
          <span className="text-[11px] text-slate-500">xu manh mối</span>
        </div>

        <div className="flex items-center gap-1.5" aria-label={`Đã cháy ${s.cauChiDaChay} trên 3 cầu chì`}>
          <span aria-hidden="true">💣</span>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              aria-hidden="true"
              className={`w-3 h-3 rounded-full ${i < s.cauChiDaChay ? 'bg-red-500' : 'bg-slate-700'}`}
            />
          ))}
        </div>

        <div className="text-[11px] text-slate-400">
          🂠 còn <span className="font-bold text-slate-200">{s.soLaConLai}</span> lá
          {s.luotCuoiConLai !== null && (
            <span className="ml-2 text-amber-400 font-bold">
              · {s.luotCuoiConLai} lượt cuối!
            </span>
          )}
        </div>
      </div>

      {/* Dây pháo hoa + bãi thải */}
      <div data-tour={NEO.phaoHoa} className="md:shrink-0 flex flex-wrap items-start gap-6">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-2">Dây pháo hoa</p>
          <div className="flex gap-2">
            {MOI_MAU.map((m) => (
              <div
                key={m}
                className={`w-11 h-14 rounded-lg border-2 flex items-center justify-center text-xl font-black text-white ${LOP_MAU[m]} ${s.phaoHoa[m] === 0 ? 'opacity-25' : ''}`}
                aria-label={`Dây ${TEN_MAU[m]} đang ở ${s.phaoHoa[m]}`}
              >
                {s.phaoHoa[m] || '–'}
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-2">
            Bãi thải ({s.baiThai.length})
          </p>
          <div className="flex flex-wrap gap-1 max-w-md">
            {s.baiThai.map((la) => (
              <span
                key={la.id}
                className={`w-6 h-8 rounded border text-[11px] font-bold text-white flex items-center justify-center ${LOP_MAU[la.mau]}`}
                aria-label={`${TEN_MAU[la.mau]} ${la.so}`}
              >
                {la.so}
              </span>
            ))}
            {s.baiThai.length === 0 && (
              <span className="text-[11px] text-slate-600">chưa bỏ lá nào</span>
            )}
          </div>
        </div>
      </div>

      {/* Tay của người khác — BẠN THẤY RÕ. Vùng này tự cuộn khi không đủ chỗ,
          để tay của MÌNH và nút hành động luôn ghim ở dưới, không bị đẩy ra ngoài màn hình. */}
      <div data-tour={NEO.tayDoiPhuong} className="md:flex-1 md:min-h-0 md:overflow-y-auto flex flex-col gap-3">
        {nguoiKhac.map((p) => {
          const laNguoiNhan = nguoiNhan?.id === p.id;
          return (
            <div
              key={p.id}
              className={`p-3 rounded-2xl border transition-colors ${
                laNguoiNhan ? 'border-cyan-600/60 bg-cyan-950/20' : 'border-slate-800 bg-slate-900/40'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold" style={{ color: p.color }}>
                  {p.name}
                  {s.players[s.luot]?.id === p.id && (
                    <span className="ml-2 text-[10px] text-amber-400">đang tới lượt</span>
                  )}
                </span>
                {denLuot && nguoiKhac.length > 1 && (
                  <button
                    type="button"
                    onClick={() => { setNhanChon(p.id); setManhMoiChon(null); }}
                    className="text-[10px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700"
                  >
                    {laNguoiNhan ? 'Đang chọn' : 'Mách người này'}
                  </button>
                )}
              </div>

              <div className="flex gap-2">
                {(p.tay ?? []).map((la, i) => (
                  <div key={la.id} className="flex flex-col items-center gap-1">
                    <LaNgua la={la} sang={laNguoiNhan && oSang.includes(i)} />
                    <GhiChuNho ghiChu={p.ghiChu[i]} />
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bộ dựng manh mối */}
      {denLuot && (
        <div
          data-tour={NEO.boManhMoi}
          className="md:shrink-0 p-3 rounded-2xl border border-slate-800 bg-slate-900/40"
        >
          {!nguoiNhan ? (
            <p className="text-[11px] text-slate-500">Chọn một người ở trên để mách.</p>
          ) : (
            <>
              <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-2">
                Mách {nguoiNhan.name} — tốn 1 xu
              </p>

              <div className="flex flex-wrap gap-1.5 mb-2">
                {MOI_MAU.map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={s.xuManhMoi < 1}
                    onClick={() => setManhMoiChon({ kieu: 'mau', giaTri: m })}
                    aria-label={`Mách màu ${TEN_MAU[m]}`}
                    className={`w-9 h-9 rounded-lg border-2 ${LOP_MAU[m]} ${
                      manhMoiChon?.kieu === 'mau' && manhMoiChon.giaTri === m
                        ? 'ring-4 ring-cyan-300'
                        : ''
                    } disabled:opacity-30`}
                  />
                ))}
                <span className="w-2" />
                {SO_TRONG_BO.map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={s.xuManhMoi < 1}
                    onClick={() => setManhMoiChon({ kieu: 'so', giaTri: n })}
                    aria-label={`Mách số ${n}`}
                    className={`w-9 h-9 rounded-lg border-2 border-slate-600 bg-slate-800 font-black ${
                      manhMoiChon?.kieu === 'so' && manhMoiChon.giaTri === n
                        ? 'ring-4 ring-cyan-300'
                        : ''
                    } disabled:opacity-30`}
                  >
                    {n}
                  </button>
                ))}
              </div>

              {manhMoiChon && (
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-[11px] text-slate-300">
                    {oSang.length === 0
                      ? '⚠️ Manh mối này không trỏ vào lá nào.'
                      : `“Lá ${oSang.map((i) => i + 1).join(', ')} của bạn ${
                          manhMoiChon.kieu === 'mau'
                            ? `mang màu ${TEN_MAU[manhMoiChon.giaTri as MauLa]}`
                            : `mang số ${manhMoiChon.giaTri}`
                        }.”`}
                  </span>
                  <button
                    type="button"
                    disabled={oSang.length === 0 || s.xuManhMoi < 1}
                    onClick={guiManhMoi}
                    className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-bold disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    Gửi manh mối
                  </button>
                </div>
              )}

              {s.xuManhMoi < 1 && (
                <p className="text-[11px] text-amber-400 mt-1">
                  Hết xu manh mối — phải đánh hoặc bỏ một lá.
                </p>
              )}
            </>
          )}
        </div>
      )}

      {/* Tay của MÌNH — úp, chỉ thấy manh mối. Ghim ở dưới, luôn nhìn thấy. */}
      <div data-tour={NEO.tayMinh} className="md:shrink-0 p-3 rounded-2xl border border-slate-800 bg-slate-900/60">
        <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-2">
          Bài của bạn — úp, bạn không thấy mặt lá
        </p>
        <div className="flex gap-2 flex-wrap">
          {(toi?.ghiChu ?? []).map((g, i) => (
            <LaUp
              key={i}
              ghiChu={g}
              chon={laChon === i}
              onClick={() => setLaChon(laChon === i ? null : i)}
            />
          ))}
        </div>

        <div data-tour={NEO.nutHanhDong} className="flex items-center gap-2 mt-3 flex-wrap">
          <button
            type="button"
            disabled={!denLuot || laChon === null}
            onClick={() => guiLa('danh')}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold disabled:opacity-30 disabled:cursor-not-allowed"
          >
            Đánh lá này
          </button>
          <button
            type="button"
            disabled={!denLuot || laChon === null || s.xuManhMoi >= XU_TOI_DA}
            onClick={() => guiLa('bo')}
            className="px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-xs font-bold disabled:opacity-30 disabled:cursor-not-allowed"
          >
            {s.xuManhMoi >= XU_TOI_DA ? `Đủ ${XU_TOI_DA} xu — không bỏ được` : 'Bỏ lá này (+1 xu)'}
          </button>

          {!denLuot && (
            <span className="text-[11px] text-slate-500">
              Đang chờ {s.players[s.luot]?.name}…
            </span>
          )}
        </div>

        {/* Lời nhắc chat — quyết định ở spec §1.9 */}
        <p className="text-[10px] text-amber-500/80 mt-3">
          Luật cấm nói về bài. Chat để tán gẫu thôi nhé.
        </p>
      </div>
    </div>
  );
}
