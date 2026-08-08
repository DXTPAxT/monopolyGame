import { useState } from 'react';
import { RotateCcw, Trophy } from 'lucide-react';
import type { GameViewProps } from '../registry';
import { BIEU_TUONG, type SkullCard, type SkullViewState } from './types';
import { NEO } from './tour';

export function SkullView({ view, playerId, isHost, sendAction, restartGame }: GameViewProps) {
  const s = view as unknown as SkullViewState;
  const toi = s.players.find((p) => p.id === playerId);
  const dangToiLuot = s.players[s.activePlayerIndex]?.id === playerId;
  const tongTrenBan = s.players.reduce((t, p) => t + p.stackCount, 0);
  const [giaKhai, setGiaKhai] = useState(1);

  if (s.finished) {
    return (
      <div className="max-w-lg mx-auto text-center">
        <h2 className="text-lg font-black text-amber-400 flex items-center justify-center gap-2 mb-4">
          <Trophy size={20} aria-hidden="true" /> Kết thúc ván
        </h2>
        <p className="text-2xl font-black text-amber-300 mb-6">
          {s.players.filter((p) => s.winnerIds.includes(p.id)).map((p) => p.name).join(', ')} thắng!
        </p>
        <div className="space-y-1 text-sm text-slate-400">
          {s.players.map((p) => (
            <p key={p.id}>{p.name} — {p.wins}/2 lần thắng thầu{p.eliminated && ' (bị loại)'}</p>
          ))}
        </div>
        {isHost && (
          <button onClick={restartGame} className="mt-6 w-full py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-sm font-bold flex items-center justify-center gap-2">
            <RotateCcw size={16} aria-hidden="true" /> Chơi lại
          </button>
        )}
      </div>
    );
  }

  /** Thảm của một người chơi. */
  const Tham = ({ p, index }: { p: typeof s.players[number]; index: number }) => {
    const laToi = p.id === playerId;
    const chonDuoc = s.phase === 'revealing'
      && s.highestBidderId === playerId
      && p.stackCount > 0
      && (!s.mustRevealOwnStack || laToi);

    return (
      <button
        type="button"
        disabled={!chonDuoc}
        onClick={() => chonDuoc && sendAction('reveal', { targetPlayerId: p.id })}
        data-tour={laToi ? NEO.thamCuaToi : undefined}
        className={`text-left p-3 rounded-2xl border transition-all w-full ${
          p.eliminated ? 'opacity-40 border-slate-800' :
          chonDuoc ? 'border-amber-500 bg-amber-950/20 hover:bg-amber-950/40 cursor-pointer animate-pulse' :
          index === s.activePlayerIndex ? 'border-cyan-500/60 bg-cyan-950/20' : 'border-slate-800 bg-slate-900/40'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold" style={{ color: p.color }}>
            {p.name}{laToi && ' (bạn)'}{p.hasPassed && s.phase === 'bidding' && ' · bỏ qua'}
          </span>
          <span className="text-[11px] text-amber-400 font-bold" title="Số lần thắng thầu" data-tour={laToi ? NEO.soLanThang : undefined}>
            {'●'.repeat(p.wins)}{'○'.repeat(Math.max(0, 2 - p.wins))}
          </span>
        </div>

        <div className="flex items-center gap-3 mt-2">
          <div>
            <p className="text-[9px] uppercase tracking-wider text-slate-600">Đã đặt</p>
            <div className="flex gap-0.5 mt-0.5">
              {p.stackCount === 0 && <span className="text-[11px] text-slate-700">—</span>}
              {Array.from({ length: p.stackCount }).map((_, i) => (
                <span key={i} className="w-6 h-8 rounded bg-slate-700 border border-slate-600 flex items-center justify-center text-[10px]">
                  {laToi ? BIEU_TUONG[p.stack[i] as SkullCard] ?? '?' : '🂠'}
                </span>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[9px] uppercase tracking-wider text-slate-600">Đã lật</p>
            <div className="flex gap-0.5 mt-0.5">
              {p.revealed.length === 0 && <span className="text-[11px] text-slate-700">—</span>}
              {p.revealed.map((c, i) => (
                <span key={i} className="w-6 h-8 rounded bg-slate-950 border border-slate-700 flex items-center justify-center text-sm">
                  {BIEU_TUONG[c]}
                </span>
              ))}
            </div>
          </div>
          <div className="ml-auto text-right">
            <p className="text-[9px] uppercase tracking-wider text-slate-600">Trên tay</p>
            <p className="text-sm font-bold text-slate-400">{p.handCount}</p>
          </div>
        </div>
      </button>
    );
  };

  const NutChonThe = ({ loai }: { loai: 'place_first' | 'place' }) => (
    <div className="flex gap-2" data-tour={NEO.nutChonThe}>
      {(['rose', 'skull'] as SkullCard[]).map((c) => {
        const con = (toi?.hand ?? []).includes(c);
        return (
          <button
            key={c}
            disabled={!con}
            onClick={() => sendAction(loai, { card: c })}
            className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-25 disabled:cursor-not-allowed text-2xl"
            title={c === 'rose' ? 'Đặt Hoa Hồng (an toàn)' : 'Đặt Sọ (bẫy)'}
          >
            {BIEU_TUONG[c]}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="h-full flex flex-col gap-4">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" data-tour={NEO.luoiTham}>
        {s.players.map((p, i) => <Tham key={p.id} p={p} index={i} />)}
      </div>

      {/* Thanh điều khiển theo pha */}
      <div className="mt-auto border-t border-slate-900 pt-4" data-tour={NEO.thanhDieuKhien}>
        {s.phase === 'placing_first' && (
          <div className="flex flex-col items-center gap-2">
            <p className="text-xs text-slate-400">
              Chọn 1 thẻ đặt úp · {s.players.filter((p) => p.placedFirst).length}/
              {s.players.filter((p) => !p.eliminated).length} người đã đặt
            </p>
            {toi && !toi.placedFirst ? <NutChonThe loai="place_first" />
              : <p className="text-xs text-emerald-400 font-bold">Đã đặt — chờ người khác…</p>}
          </div>
        )}

        {s.phase === 'placing' && (
          <div className="flex flex-col items-center gap-3">
            <p className="text-xs text-slate-400">
              Lượt của <span className="text-cyan-400 font-bold">{s.players[s.activePlayerIndex]?.name}</span>
              {' · '}{tongTrenBan} thẻ trên bàn
            </p>
            {dangToiLuot && (
              <div className="flex flex-wrap items-center justify-center gap-3">
                {(toi?.handCount ?? 0) > 0 && <NutChonThe loai="place" />}
                <div className="flex items-center gap-2" data-tour={NEO.oKhaiGia}>
                  <input
                    type="number" min={1} max={tongTrenBan} value={giaKhai}
                    onChange={(e) => setGiaKhai(Number(e.target.value))}
                    aria-label="Số thẻ muốn lật"
                    className="w-16 px-2 py-2 rounded-lg bg-slate-900 border border-slate-700 text-center text-sm"
                  />
                  <button
                    onClick={() => sendAction('bid', { amount: giaKhai })}
                    className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-sm font-bold"
                  >
                    Khai lật {giaKhai} thẻ
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {s.phase === 'bidding' && (
          <div className="flex flex-col items-center gap-3">
            <p className="text-xs text-slate-400">
              Giá hiện tại: <span className="text-amber-400 font-black text-base">{s.currentBid}</span> thẻ
              {' · giữ bởi '}
              <span className="text-amber-300 font-bold">
                {s.players.find((p) => p.id === s.highestBidderId)?.name}
              </span>
            </p>
            {dangToiLuot && (
              <div className="flex items-center gap-2" data-tour={NEO.nutDauGia}>
                <input
                  type="number" min={s.currentBid + 1} max={tongTrenBan} value={Math.max(giaKhai, s.currentBid + 1)}
                  onChange={(e) => setGiaKhai(Number(e.target.value))}
                  aria-label="Nâng lên bao nhiêu thẻ"
                  className="w-16 px-2 py-2 rounded-lg bg-slate-900 border border-slate-700 text-center text-sm"
                />
                <button
                  onClick={() => sendAction('raise', { amount: Math.max(giaKhai, s.currentBid + 1) })}
                  className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-sm font-bold"
                >
                  Nâng giá
                </button>
                <button
                  onClick={() => sendAction('pass')}
                  disabled={playerId === s.highestBidderId}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-sm font-bold"
                >
                  Bỏ qua
                </button>
              </div>
            )}
          </div>
        )}

        {s.phase === 'revealing' && (
          <p className="text-center text-xs text-slate-400">
            {s.players.find((p) => p.id === s.highestBidderId)?.name} đang lật —{' '}
            <span className="text-amber-400 font-bold">{s.revealCount}/{s.currentBid}</span>
            {s.highestBidderId === playerId && s.mustRevealOwnStack && (
              <span className="block mt-1 text-amber-300 font-bold">Bạn phải lật hết chồng của mình trước!</span>
            )}
            {s.highestBidderId === playerId && !s.mustRevealOwnStack && (
              <span className="block mt-1 text-slate-500">Bấm vào thảm đang nhấp nháy để lật.</span>
            )}
          </p>
        )}

        {s.phase === 'round_end' && (
          <div className="flex flex-col items-center gap-2">
            <p className="text-xs text-slate-400">{s.logs[s.logs.length - 1]}</p>
            <button
              onClick={() => sendAction('next_round')}
              className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-bold"
            >
              Vòng tiếp theo
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
