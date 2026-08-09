import { Users } from 'lucide-react';
import type { GameId } from '../../types/game';

export interface GameInfo {
  id: GameId;
  displayName: string;
  description: string;
  minPlayers: number;
  maxPlayers: number;
  emoji: string;
}

/**
 * Bảng game hiện có, PHẢI khớp với GAME_MODULES bên backend.
 *
 * Kiểu `Record<GameId, ...>` là cố ý: thêm một game mới vào union `GameId` mà quên khai ở
 * đây thì `tsc` ĐỎ NGAY. Trước đây chỗ này là mảng gõ tay và việc "phải khớp với backend"
 * chỉ được nhắc bằng một dòng comment — hậu quả là game thứ 5 thêm xong mà không hiện ở
 * sảnh, không ai chọn được, và không có test hay trình biên dịch nào báo.
 */
const BANG_GAME: Record<GameId, Omit<GameInfo, 'id'>> = {
  monopoly: {
    displayName: 'Cờ Tỷ Phú',
    description: 'Mua đất, xây nhà, làm phá sản đối thủ.',
    minPlayers: 2, maxPlayers: 6, emoji: '🏠',
  },
  nothanks: {
    displayName: 'Không, Cảm Ơn!',
    description: 'Né lá bài điểm cao. Luật 3 dòng, nghĩ mệt hơn tưởng.',
    minPlayers: 2, maxPlayers: 6, emoji: '🙅',
  },
  skull: {
    displayName: 'Sọ & Hoa Hồng',
    description: 'Đặt thẻ úp, đấu giá, rồi lật. Trúng Sọ là mất thẻ.',
    minPlayers: 2, maxPlayers: 6, emoji: '💀',
  },
  coup: {
    displayName: 'Đảo Chính',
    description: 'Bịa vai, thách nhau, hạ bệ đối thủ. Nói dối bị bắt là mất bài.',
    minPlayers: 2, maxPlayers: 6, emoji: '🎭',
  },
  coganh: {
    displayName: 'Cờ Gánh',
    description: 'Cờ dân gian Việt Nam. Ăn quân bằng gánh và vây — quân đổi màu chứ không bị loại.',
    minPlayers: 2, maxPlayers: 2, emoji: '⚫',
  },
  hanabi: {
    displayName: 'Pháo Hoa',
    description: 'Cùng một phe. Bạn thấy bài người khác nhưng không thấy bài mình.',
    minPlayers: 2, maxPlayers: 5, emoji: '🎆',
  },
};

export const DANH_SACH_GAME: GameInfo[] = (Object.keys(BANG_GAME) as GameId[])
  .map((id) => ({ id, ...BANG_GAME[id] }));

interface Props {
  gameId: string;
  playerCount: number;
  isHost: boolean;
  onChange: (id: GameInfo['id']) => void;
}

export function GamePicker({ gameId, playerCount, isHost, onChange }: Props) {
  const dangChon = DANH_SACH_GAME.find((g) => g.id === gameId) ?? DANH_SACH_GAME[0];
  const duNguoi = playerCount >= dangChon.minPlayers && playerCount <= dangChon.maxPlayers;

  return (
    <section className="w-full" aria-labelledby="chon-game-heading">
      <h3 id="chon-game-heading" className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">
        Chọn game
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {DANH_SACH_GAME.map((g) => {
          const active = g.id === gameId;
          return (
            <button
              key={g.id}
              type="button"
              disabled={!isHost}
              onClick={() => onChange(g.id)}
              aria-pressed={active}
              className={`text-left p-3 rounded-2xl border transition-all active:scale-[0.98] ${
                active
                  ? 'bg-indigo-950/60 border-indigo-500/60 shadow-[0_0_24px_rgba(99,102,241,0.15)]'
                  : 'bg-slate-900/40 border-slate-800 hover:border-slate-700'
              } ${!isHost ? 'opacity-60 cursor-not-allowed' : ''}`}
            >
              <div className="flex items-center gap-2">
                <span className="text-xl" aria-hidden="true">{g.emoji}</span>
                <span className="text-sm font-extrabold text-slate-100">{g.displayName}</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1 leading-snug">{g.description}</p>
              <p className="text-[10px] text-slate-500 mt-1.5 flex items-center gap-1">
                <Users size={11} aria-hidden="true" /> {g.minPlayers}–{g.maxPlayers} người
              </p>
            </button>
          );
        })}
      </div>

      {!duNguoi && (
        <p role="alert" className="mt-2 text-[11px] font-semibold text-amber-400">
          {dangChon.displayName} cần {dangChon.minPlayers}–{dangChon.maxPlayers} người.
          Phòng đang có {playerCount}.
        </p>
      )}
      {!isHost && (
        <p className="mt-2 text-[10px] text-slate-500">Chỉ chủ phòng được chọn game.</p>
      )}
    </section>
  );
}

/** Dùng ở GameLobby để khoá nút Bắt Đầu. */
export function duSoNguoiChoGame(gameId: string, playerCount: number): boolean {
  const g = DANH_SACH_GAME.find((x) => x.id === gameId) ?? DANH_SACH_GAME[0];
  return playerCount >= g.minPlayers && playerCount <= g.maxPlayers;
}
