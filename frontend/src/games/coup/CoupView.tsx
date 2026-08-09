import { useEffect, useState } from 'react';
import { RotateCcw, Trophy, Coins, Timer } from 'lucide-react';
import type { GameViewProps } from '../registry';
import {
  BIEU_TUONG_VAI, CAC_HANH_DONG, MO_TA_HANH_DONG, TEN_HANH_DONG, TEN_VAI,
  VAI_CHAN_DUOC, canMucTieu,
  type CoupActionKind, type CoupRole, type CoupViewState,
} from './types';
import { NEO } from './tour';

const GIAY_CHO = 20;

export function CoupView({ view, playerId, isHost, sendAction, restartGame }: GameViewProps) {
  const s = view as unknown as CoupViewState;
  const toi = s.players.find((p) => p.id === playerId);
  const dangToiLuot = s.players[s.activePlayerIndex]?.id === playerId;

  const [chonHanhDong, setChonHanhDong] = useState<CoupActionKind | null>(null);
  const [chonGiuLai, setChonGiuLai] = useState<number[]>([]);

  // Đồng hồ đếm ngược: khởi động lại mỗi khi nhận state mới (server cũng re-arm cùng lúc).
  const [conLai, setConLai] = useState(GIAY_CHO);
  useEffect(() => {
    setConLai(GIAY_CHO);
    const t = setInterval(() => setConLai((x) => (x > 0 ? x - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [s.phase, s.logs.length]);

  // Đổi pha thì bỏ lựa chọn dở dang.
  useEffect(() => { setChonHanhDong(null); setChonGiuLai([]); }, [s.phase]);

  if (s.finished) {
    const thang = s.players.filter((p) => s.winnerIds.includes(p.id));
    return (
      <div className="max-w-lg mx-auto text-center">
        <h2 className="text-lg font-black text-amber-400 flex items-center justify-center gap-2 mb-4">
          <Trophy size={20} aria-hidden="true" /> Kết thúc ván
        </h2>
        <p className="text-2xl font-black text-amber-300 mb-6">
          {thang.map((p) => p.name).join(', ') || 'Không ai'} thắng!
        </p>
        <div className="space-y-1 text-sm text-slate-400">
          {s.players.map((p) => (
            <p key={p.id}>
              {p.name} — {p.coins} xu{p.eliminated && ' (bị loại)'}
            </p>
          ))}
        </div>
        {isHost && (
          <button
            onClick={restartGame}
            className="mt-6 w-full py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-sm font-bold flex items-center justify-center gap-2"
          >
            <RotateCcw size={16} aria-hidden="true" /> Chơi lại
          </button>
        )}
      </div>
    );
  }

  const duocPhanUng = !!s.reaction
    && s.reaction.eligibleIds.includes(playerId)
    && !s.reaction.respondedIds.includes(playerId);
  const toiPhaiChonLa = s.phase === 'awaiting_lose_influence' && s.pendingLoss[0] === playerId;
  const toiDangDoiBai = s.phase === 'awaiting_exchange' && s.exchangePlayerId === playerId;

  const tenNguoi = (id: string | null) => s.players.find((p) => p.id === id)?.name ?? '?';

  /** Một lá bài: úp (không rõ vai), đã lật, hoặc lá của chính mình. */
  const La = ({ vai, daLat }: { vai: CoupRole | null; daLat: boolean }) => (
    <span
      className={`w-14 h-[4.5rem] rounded-lg border flex flex-col items-center justify-center text-center px-1 ${
        daLat
          ? 'bg-rose-950/40 border-rose-800 opacity-60 line-through'
          : vai
            ? 'bg-slate-700 border-slate-500'
            : 'bg-slate-800 border-slate-700'
      }`}
    >
      <span className="text-lg" aria-hidden="true">{vai ? BIEU_TUONG_VAI[vai] : '🂠'}</span>
      <span className="text-[9px] leading-tight text-slate-300">
        {vai ? TEN_VAI[vai] : 'úp'}
      </span>
    </span>
  );

  const TheNguoiChoi = ({ p, index }: { p: CoupViewState['players'][number]; index: number }) => {
    const laToi = p.id === playerId;
    const daChoQua = !!s.reaction?.respondedIds.includes(p.id);
    const dangChoHo = !!s.reaction?.eligibleIds.includes(p.id) && !daChoQua;
    const chonLamMucTieu = !!chonHanhDong && canMucTieu(chonHanhDong) && !p.eliminated && !laToi;
    // Cướp mà mục tiêu đã hết xu thì chắc chắn bị engine từ chối — khoá nút trước thay vì để ăn toast đỏ.
    const khongCuopDuoc = chonHanhDong === 'steal' && p.coins === 0;

    return (
      <div
        data-tour={laToi ? NEO.theCuaToi : undefined}
        className={`p-3 rounded-2xl border transition-all ${
          p.eliminated ? 'opacity-40 border-slate-800' :
          index === s.activePlayerIndex ? 'border-cyan-500/60 bg-cyan-950/20' :
          dangChoHo ? 'border-amber-600/50 bg-amber-950/10' :
          'border-slate-800 bg-slate-900/40'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold truncate" style={{ color: p.color }}>
            {p.name}{laToi && ' (bạn)'}
          </span>
          <span className="text-[11px] text-amber-400 font-bold flex items-center gap-0.5 shrink-0" data-tour={laToi ? NEO.xuCuaToi : undefined}>
            <Coins size={11} aria-hidden="true" />{p.coins}
          </span>
        </div>

        <div className="flex gap-1 mt-2">
          {p.influences.map((inf, i) => (
            <La key={i} vai={inf.role} daLat={inf.revealed} />
          ))}
        </div>

        {s.reaction && !p.eliminated && (
          <p className="text-[10px] mt-1.5 text-slate-500">
            {daChoQua ? '✓ đã cho qua' : dangChoHo ? '… đang chờ' : ''}
          </p>
        )}

        {chonLamMucTieu && (
          <button
            type="button"
            disabled={khongCuopDuoc}
            onClick={() => {
              if (khongCuopDuoc) return;
              sendAction('act', { kind: chonHanhDong, targetId: p.id }); setChonHanhDong(null);
            }}
            className={`mt-2 w-full py-1.5 rounded-lg text-[11px] font-bold ${
              khongCuopDuoc
                ? 'bg-slate-800 text-slate-600 cursor-not-allowed'
                : 'bg-rose-600 hover:bg-rose-500'
            }`}
          >
            {khongCuopDuoc ? 'Không có xu' : `Nhắm ${p.name}`}
          </button>
        )}
      </div>
    );
  };

  /** Câu mô tả hành động đang treo, dùng ở mọi pha phản ứng. */
  const CauTuyenBo = () => {
    if (!s.pending) return null;
    const { kind, actorId, targetId, claimedRole, blockerId, blockRole } = s.pending;
    return (
      <p className="text-sm text-slate-200 text-center mb-3">
        <strong style={{ color: s.players.find((p) => p.id === actorId)?.color }}>
          {tenNguoi(actorId)}
        </strong>
        {' '}dùng <strong>{TEN_HANH_DONG[kind]}</strong>
        {targetId && <> nhắm <strong>{tenNguoi(targetId)}</strong></>}
        {claimedRole && <> — tự nhận là <strong>{TEN_VAI[claimedRole]}</strong></>}
        {blockerId && blockRole && (
          <>
            <br />
            <strong>{tenNguoi(blockerId)}</strong> chặn, tự nhận là <strong>{TEN_VAI[blockRole]}</strong>
          </>
        )}
      </p>
    );
  };

  const DongHo = ({ moTa = 'hết giờ thì tự cho qua' }: { moTa?: string }) => (
    <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1 mt-2" data-tour={NEO.dongHo}>
      <Timer size={11} aria-hidden="true" />
      còn {conLai}s — {moTa}
    </p>
  );

  /** Thanh điều khiển dưới cùng, đổi theo pha. */
  const ThanhDieuKhien = () => {
    // — Chọn lá để lật —
    if (toiPhaiChonLa && toi) {
      return (
        <div className="text-center">
          <p className="text-sm font-bold text-rose-300 mb-3">Bạn phải lật 1 lá — chọn lá nào?</p>
          <div className="flex gap-3 justify-center" data-tour={NEO.chonLa}>
            {toi.influences.map((inf, i) =>
              inf.revealed || !inf.role ? null : (
                <button
                  key={i}
                  type="button"
                  onClick={() => sendAction('lose_influence', { role: inf.role })}
                  className="px-4 py-3 bg-rose-700 hover:bg-rose-600 rounded-xl text-sm font-bold"
                >
                  {BIEU_TUONG_VAI[inf.role]} {TEN_VAI[inf.role]}
                </button>
              ),
            )}
          </div>
          <DongHo moTa="hết giờ thì server lật ngẫu nhiên" />
        </div>
      );
    }

    // — Đổi bài (Đại Sứ) —
    if (toiDangDoiBai && toi) {
      const kho: CoupRole[] = [
        ...toi.influences.filter((i) => !i.revealed && i.role).map((i) => i.role as CoupRole),
        ...s.exchangeDraw,
      ];
      const soCanGiu = toi.influences.filter((i) => !i.revealed).length;
      return (
        <div className="text-center">
          <p className="text-sm font-bold text-cyan-300 mb-1">
            Chọn đúng {soCanGiu} lá để giữ lại
          </p>
          <p className="text-[11px] text-slate-500 mb-3">
            Đã chọn {chonGiuLai.length}/{soCanGiu}
          </p>
          <div className="flex gap-2 justify-center flex-wrap">
            {kho.map((vai, i) => {
              const daChon = chonGiuLai.includes(i);
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setChonGiuLai((cu) =>
                    daChon ? cu.filter((x) => x !== i)
                      : cu.length < soCanGiu ? [...cu, i] : cu,
                  )}
                  className={`px-3 py-3 rounded-xl text-xs font-bold border ${
                    daChon ? 'bg-cyan-700 border-cyan-400' : 'bg-slate-800 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  {BIEU_TUONG_VAI[vai]}<br />{TEN_VAI[vai]}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            disabled={chonGiuLai.length !== soCanGiu}
            onClick={() => sendAction('exchange_keep', { keep: chonGiuLai.map((i) => kho[i]) })}
            className="mt-3 px-6 py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 disabled:text-slate-600 rounded-xl text-sm font-bold"
          >
            Xác nhận
          </button>
          <DongHo moTa="hết giờ thì giữ nguyên bài cũ" />
        </div>
      );
    }

    // — Cửa sổ phản ứng —
    if (s.reaction) {
      const laChan = s.reaction.kind === 'block';
      return (
        <div className="text-center">
          <CauTuyenBo />
          {duocPhanUng ? (
            <div className="flex gap-2 justify-center flex-wrap" data-tour={NEO.nutPhanUng}>
              {laChan && s.pending
                ? VAI_CHAN_DUOC[s.pending.kind].map((vai) => (
                    <button
                      key={vai}
                      type="button"
                      onClick={() => sendAction('block', { role: vai })}
                      className="px-4 py-2.5 bg-sky-700 hover:bg-sky-600 rounded-xl text-sm font-bold"
                    >
                      🛡️ Chặn bằng {TEN_VAI[vai]}
                    </button>
                  ))
                : (
                    <button
                      type="button"
                      onClick={() => sendAction('challenge')}
                      className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 rounded-xl text-sm font-bold"
                    >
                      ⚔️ Thách!
                    </button>
                  )}
              <button
                type="button"
                onClick={() => sendAction('allow')}
                className="px-5 py-2.5 bg-slate-700 hover:bg-slate-600 rounded-xl text-sm font-bold"
              >
                Cho qua
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              Đang chờ:{' '}
              {s.reaction.eligibleIds
                .filter((id) => !s.reaction!.respondedIds.includes(id))
                .map(tenNguoi)
                .join(', ') || '—'}
            </p>
          )}
          <DongHo />
        </div>
      );
    }

    // — Lượt của mình: chọn hành động —
    if (s.phase === 'awaiting_action' && dangToiLuot && toi) {
      const batBuocDaoChinh = toi.coins >= 10;
      return (
        <div>
          {batBuocDaoChinh && (
            <p className="text-xs text-amber-400 text-center mb-2 font-bold">
              Bạn có {toi.coins} xu — luật bắt buộc phải Đảo chính.
            </p>
          )}
          {chonHanhDong && canMucTieu(chonHanhDong) && (
            <p className="text-xs text-cyan-300 text-center mb-2">
              Chọn mục tiêu cho <strong>{TEN_HANH_DONG[chonHanhDong]}</strong> ở thẻ người chơi phía trên —{' '}
              <button type="button" onClick={() => setChonHanhDong(null)} className="underline">huỷ</button>
            </p>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" data-tour={NEO.luoiHanhDong}>
            {CAC_HANH_DONG.map((kind) => {
              const gia = kind === 'coup' ? 7 : kind === 'assassinate' ? 3 : 0;
              const thieuXu = toi.coins < gia;
              const biKhoa = (batBuocDaoChinh && kind !== 'coup') || thieuXu;
              return (
                <button
                  key={kind}
                  type="button"
                  data-tour={kind === 'tax' ? NEO.nutThue : undefined}
                  disabled={biKhoa}
                  onClick={() =>
                    canMucTieu(kind) ? setChonHanhDong(kind) : sendAction('act', { kind })
                  }
                  className={`p-2.5 rounded-xl text-left border transition-colors ${
                    biKhoa
                      ? 'bg-slate-900 border-slate-800 text-slate-600'
                      : chonHanhDong === kind
                        ? 'bg-cyan-800 border-cyan-500'
                        : 'bg-slate-800 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  <span className="text-xs font-bold block">{TEN_HANH_DONG[kind]}</span>
                  <span className="text-[10px] text-slate-400 block leading-tight">
                    {thieuXu ? `thiếu ${gia - toi.coins} xu` : MO_TA_HANH_DONG[kind]}
                  </span>
                </button>
              );
            })}
          </div>
          <DongHo moTa="hết giờ thì tự động Thu nhập" />
        </div>
      );
    }

    // — Đang chờ người khác —
    const choAi =
      s.phase === 'awaiting_lose_influence' ? tenNguoi(s.pendingLoss[0] ?? null) :
      s.phase === 'awaiting_exchange' ? tenNguoi(s.exchangePlayerId) :
      tenNguoi(s.players[s.activePlayerIndex]?.id ?? null);

    return (
      <p className="text-sm text-slate-500 text-center">
        Đang chờ <strong className="text-slate-300">{choAi}</strong>…
      </p>
    );
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center justify-between text-[11px] text-slate-500">
        <span>Bộ bài còn {s.deckCount} lá</span>
        <span>{s.players.filter((p) => !p.eliminated).length} người còn trong ván</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2" data-tour={NEO.luoiNguoiChoi}>
        {s.players.map((p, i) => <TheNguoiChoi key={p.id} p={p} index={i} />)}
      </div>

      <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800">
        <ThanhDieuKhien />
      </div>
    </div>
  );
}
