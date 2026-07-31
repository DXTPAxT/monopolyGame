import { Dices, Crown } from 'lucide-react';
import type { GameState } from '../types/game';

interface TurnOrderScreenProps {
  gameState: GameState;
  playerId: string;
  rollTurnOrder: () => void;
}

/**
 * Pha tiền trận: mọi người tung xúc xắc để xếp thứ tự lượt.
 * Cao nhất đi đầu; hoà thì chỉ nhóm hoà tung lại.
 */
export function TurnOrderScreen({ gameState, playerId, rollTurnOrder }: TurnOrderScreenProps) {
  const to = gameState.turnOrder;
  if (!to) return null;

  const myTurnToRoll = to.pending.includes(playerId);
  const rollOf = (id: string) =>
    to.rolls.filter((r) => r.playerId === id).sort((a, b) => b.round - a.round)[0];

  return (
    <div className="min-h-[100dvh] flex items-center justify-center p-4 bg-slate-950">
      <div className="w-full max-w-md bg-slate-900 border border-indigo-700/40 rounded-2xl shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-4 flex items-center gap-3">
          <Dices className="w-6 h-6 text-white" aria-hidden="true" />
          <div>
            <h2 className="text-base font-black text-white">Xác định thứ tự chơi</h2>
            <p className="text-[11px] text-white/70 font-medium">
              Điểm cao nhất đi trước{to.round > 1 ? ` · Vòng ${to.round} (phá hoà)` : ''}
            </p>
          </div>
        </div>

        <div className="p-4 space-y-2">
          {gameState.players.map((p) => {
            const r = rollOf(p.id);
            const waiting = to.pending.includes(p.id);
            return (
              <div
                key={p.id}
                className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
                  waiting ? 'border-slate-700 bg-slate-950/40' : 'border-emerald-800/40 bg-emerald-950/20'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: p.color }} />
                <span className="text-sm font-bold text-slate-200 flex-1 truncate">
                  {p.name}
                  {p.id === playerId && <span className="text-[11px] text-indigo-400 ml-1">(bạn)</span>}
                </span>
                {waiting ? (
                  <span className="text-[11px] text-slate-500 font-medium">đang chờ tung…</span>
                ) : r ? (
                  <span className="text-sm font-black text-emerald-400 font-mono">
                    {r.dice[0]} + {r.dice[1]} = {r.total}
                  </span>
                ) : null}
              </div>
            );
          })}

          {to.finalOrder && (
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300 bg-amber-950/30 border border-amber-800/40 rounded-lg px-3 py-2">
              <Crown className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {gameState.players[0]?.name} đi trước! Đang vào bàn…
              </span>
            </div>
          )}

          <button
            onClick={rollTurnOrder}
            disabled={!myTurnToRoll}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-600 disabled:cursor-not-allowed text-sm font-black text-white transition-colors"
          >
            <Dices className="w-4 h-4" aria-hidden="true" />
            {myTurnToRoll ? 'Tung xúc xắc' : 'Đang chờ người khác tung…'}
          </button>
        </div>
      </div>
    </div>
  );
}
