import type { GameViewProps } from '../registry';
import { gomDay, type NoThanksViewState } from './types';
import { Coins, RotateCcw, Trophy } from 'lucide-react';
import { NEO } from './tour';

export function NoThanksView({ view, playerId, isHost, sendAction, restartGame }: GameViewProps) {
  const s = view as unknown as NoThanksViewState;
  const toi = s.players.find((p) => p.id === playerId);
  const dangToiLuot = s.players[s.activePlayerIndex]?.id === playerId;
  const hetChip = (toi?.chips ?? 0) < 1;

  if (s.finished) {
    const xepHang = [...s.players].sort((a, b) => a.score - b.score);
    return (
      <div className="max-w-2xl mx-auto">
        <h2 className="text-lg font-black text-amber-400 flex items-center gap-2 mb-4">
          <Trophy size={20} aria-hidden="true" /> Kết quả ván
        </h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[10px] uppercase tracking-wider text-slate-500 text-left">
              <th className="py-2">Hạng</th><th>Người chơi</th><th className="text-right">Bài</th>
              <th className="text-right">Chip</th><th className="text-right">Tổng</th>
            </tr>
          </thead>
          <tbody>
            {xepHang.map((p, i) => (
              <tr key={p.id} className={`border-t border-slate-900 ${s.winnerIds.includes(p.id) ? 'text-amber-300 font-extrabold' : 'text-slate-300'}`}>
                <td className="py-2">{i + 1}</td>
                <td>{p.name}{s.winnerIds.includes(p.id) && ' 🏆'}</td>
                <td className="text-right">{p.score + p.chips}</td>
                <td className="text-right">−{p.chips}</td>
                <td className="text-right">{p.score}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {isHost && (
          <button onClick={restartGame} className="mt-6 w-full py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-sm font-bold flex items-center justify-center gap-2">
            <RotateCcw size={16} aria-hidden="true" /> Chơi lại
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col items-center justify-center gap-6">
      <p className="text-[10px] uppercase tracking-widest text-slate-500">
        Còn {s.deckCount} lá · Lượt của <span className="text-cyan-400 font-bold">{s.players[s.activePlayerIndex]?.name}</span>
      </p>

      {/* Lá bài giữa bàn */}
      <div className="relative" data-tour={NEO.laBai}>
        <div className="w-32 h-44 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-300 text-slate-900 flex items-center justify-center shadow-2xl border-4 border-white">
          <span className="text-6xl font-black">{s.currentCard ?? '—'}</span>
        </div>
        {s.chipsOnCard > 0 && (
          <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-amber-500 text-amber-950 text-xs font-black flex items-center gap-1 shadow-lg">
            <Coins size={12} aria-hidden="true" /> {s.chipsOnCard}
          </div>
        )}
      </div>

      {/* Nút hành động */}
      <div className="flex gap-3">
        <button
          onClick={() => sendAction('take')}
          disabled={!dangToiLuot}
          data-tour={NEO.nutLay}
          className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-30 disabled:cursor-not-allowed text-sm font-bold"
        >
          Lấy lá này
        </button>
        <button
          onClick={() => sendAction('pass')}
          disabled={!dangToiLuot || hetChip}
          data-tour={NEO.nutBoQua}
          title={hetChip ? 'Bạn hết chip — bắt buộc phải lấy lá' : undefined}
          className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-sm font-bold"
        >
          {hetChip ? 'Hết chip!' : 'Không, cảm ơn! (−1 chip)'}
        </button>
      </div>

      {/* Người chơi */}
      <div className="w-full grid gap-2 sm:grid-cols-2 lg:grid-cols-3 mt-4">
        {s.players.map((p, i) => (
          <div
            key={p.id}
            className={`p-3 rounded-2xl border ${i === s.activePlayerIndex ? 'border-cyan-500/60 bg-cyan-950/20' : 'border-slate-800 bg-slate-900/40'}`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold" style={{ color: p.color }}>
                {p.name}{p.id === playerId && ' (bạn)'}
              </span>
              <span className="text-[11px] text-amber-400 font-bold flex items-center gap-1" data-tour={p.id === playerId ? NEO.chipCuaToi : undefined}>
                <Coins size={11} aria-hidden="true" /> {p.chips}
              </span>
            </div>
            <div className="flex flex-wrap gap-1 mt-2" data-tour={p.id === playerId ? NEO.dayBai : undefined}>
              {gomDay(p.cards).map((day, di) => (
                <div key={di} className="flex">
                  {day.map((n, ni) => (
                    <span
                      key={n}
                      className={`px-1.5 py-0.5 text-[11px] font-bold border border-slate-700 ${ni === 0 ? 'bg-rose-900/60 text-rose-200' : 'bg-slate-800 text-slate-500'} ${ni === 0 ? 'rounded-l' : ''} ${ni === day.length - 1 ? 'rounded-r' : ''}`}
                      title={ni === 0 ? 'Lá này TÍNH điểm (đầu dãy)' : 'Lá này KHÔNG tính điểm'}
                    >
                      {n}
                    </span>
                  ))}
                </div>
              ))}
              {p.cards.length === 0 && <span className="text-[11px] text-slate-600">chưa có lá nào</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
