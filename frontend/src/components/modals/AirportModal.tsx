import { useState } from 'react';
import { Plane, X } from 'lucide-react';
import type { GameState, TileMetadata } from '../../types/game';
import { ShortfallWarning } from '../hud/ShortfallWarning';
import boardDataRaw from '../../data/board.json';

const boardData = boardDataRaw as TileMetadata[];

interface AirportModalProps {
  gameState: GameState;
  validTargets: number[];
  fee: number;
  onFly: (tileId: number) => void;
  onSkip: () => void;
}

/**
 * Ô Máy Bay: trả vé để bay tới đất trống hoặc đất của chính mình.
 * Dùng chung cho desktop và mobile (mobile bọc trong BottomSheet).
 */
export function AirportModal({ gameState, validTargets, fee, onFly, onSkip }: AirportModalProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const activePlayer = gameState.players[gameState.activePlayerIndex];
  if (!activePlayer) return null;

  const canAfford = activePlayer.money >= fee;
  const noTargets = validTargets.length === 0;

  return (
    <div className="w-full max-w-[460px] mx-auto bg-slate-900 border border-sky-700/40 rounded-2xl shadow-2xl overflow-hidden">
      <div className="bg-gradient-to-r from-sky-600 to-cyan-600 px-5 py-4 flex items-center gap-3">
        <Plane className="w-6 h-6 text-white" aria-hidden="true" />
        <div>
          <h2 className="text-sm font-black text-white">Sân bay</h2>
          <p className="text-[11px] text-white/70 font-medium">
            Vé ${fee.toLocaleString()} — bay tới đất trống hoặc đất của bạn
          </p>
        </div>
      </div>

      <div className="px-5 py-4 space-y-3">
        <ShortfallWarning need={fee} have={activePlayer.money} label="mua vé" />

        {noTargets ? (
          <p className="text-xs text-amber-400 font-medium bg-amber-950/30 border border-amber-800/30 rounded-lg px-3 py-2">
            Không còn ô nào bay được — mọi đất đều đã thuộc về đối thủ.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-1.5 max-h-[240px] overflow-y-auto pr-1">
            {validTargets.map((id) => {
              const meta = boardData.find((t) => t.id === id);
              const ts = gameState.tiles.find((t) => t.id === id);
              const mine = ts?.ownerId === activePlayer.id;
              return (
                <button
                  key={id}
                  onClick={() => setSelected(id)}
                  className={`text-left px-2.5 py-2 rounded-lg border text-[11px] font-bold transition-colors min-h-[44px] ${
                    selected === id
                      ? 'border-sky-400 bg-sky-900/40 text-sky-200'
                      : 'border-slate-700 bg-slate-950/40 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <span className="block truncate">{meta?.name ?? `Ô ${id}`}</span>
                  <span className={`text-[10px] font-medium ${mine ? 'text-emerald-400' : 'text-slate-500'}`}>
                    {mine ? 'Đất của bạn' : 'Đất trống'}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <button
            onClick={onSkip}
            className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-600 hover:bg-slate-700 text-xs font-bold text-slate-300 min-h-[44px]"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            Không bay
          </button>
          <button
            onClick={() => selected !== null && onFly(selected)}
            disabled={selected === null || !canAfford || noTargets}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed text-xs font-bold text-white min-h-[44px]"
          >
            <Plane className="w-3.5 h-3.5" aria-hidden="true" />
            Bay (-${fee.toLocaleString()})
          </button>
        </div>
      </div>
    </div>
  );
}
