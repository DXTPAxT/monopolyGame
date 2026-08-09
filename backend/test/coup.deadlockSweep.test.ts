// ============================================================
// QUÉT VÉT CẠN CHỐNG TREO VÁN.
// Với mọi tổ hợp (số người × pha × ai rời phòng), khẳng định ván LUÔN còn lối thoát:
// hoặc đã kết thúc, hoặc phòng phải huỷ ván, hoặc còn ít nhất một người gửi được
// một hành động HỢP LỆ.
//
// "Còn timeout cứu" KHÔNG tính là lối thoát — nếu mọi lượt đều phải chờ hết 20 giây
// thì game không chơi được.
// ============================================================

import { describe, it, expect } from 'vitest';
import { coupModule } from '../src/platform/games/coup/module';
import { CAC_VAI } from '../src/platform/games/coup/rules';
import { hanhDong, choQua, chan } from '../src/platform/games/coup/engine';
import type { CoupActionKind, CoupRole, CoupState } from '../src/platform/games/coup/types';
import type { GameAction } from '../src/platform/types';

const CAC_KIND: CoupActionKind[] = [
  'income', 'foreign_aid', 'coup', 'tax', 'assassinate', 'steal', 'exchange',
];

/** Ván dựng tay, hoàn toàn xác định — mỗi người 1 Công Tước + 1 Đội Trưởng. */
function vanCoDinh(soNguoi: number): CoupState {
  return {
    roomCode: 'ROOM',
    players: Array.from({ length: soNguoi }, (_, i) => ({
      id: `p${i + 1}`,
      name: `p${i + 1}`,
      color: '#fff',
      coins: 3,
      influences: [
        { role: 'duke' as CoupRole, revealed: false },
        { role: 'captain' as CoupRole, revealed: false },
      ],
      eliminated: false,
    })),
    deck: ['contessa', 'assassin', 'ambassador'],
    activePlayerIndex: 0,
    phase: 'awaiting_action',
    pending: null,
    reaction: null,
    pendingLoss: [],
    choMoCuaSoChan: false,
    exchangeDraw: [],
    exchangePlayerId: null,
    winnerIds: [],
    finished: false,
    logs: [],
  };
}

function nhanBan(s: CoupState): CoupState {
  return JSON.parse(JSON.stringify(s)) as CoupState;
}

/** Mọi hành động đáng thử cho một người chơi. */
function cacHanhDongThu(state: CoupState, playerId: string): GameAction[] {
  const ds: GameAction[] = [{ type: 'challenge' }, { type: 'allow' }];
  const ids = state.players.filter((p) => !p.eliminated).map((p) => p.id);

  for (const kind of CAC_KIND) {
    ds.push({ type: 'act', kind });
    for (const t of ids) ds.push({ type: 'act', kind, targetId: t });
  }
  for (const vai of CAC_VAI) {
    ds.push({ type: 'block', role: vai });
    ds.push({ type: 'lose_influence', role: vai });
  }
  const p = state.players.find((x) => x.id === playerId);
  if (p) {
    ds.push({
      type: 'exchange_keep',
      keep: p.influences.filter((i) => !i.revealed).map((i) => i.role),
    });
  }
  return ds;
}

/** Có ít nhất một người gửi được một hành động hợp lệ không? */
function coHanhDongHopLe(state: CoupState): { duoc: boolean; ai?: string; gi?: string } {
  for (const p of state.players) {
    if (p.eliminated) continue;
    for (const act of cacHanhDongThu(state, p.id)) {
      const thu = nhanBan(state);
      if (coupModule.handleAction(thu, p.id, act).ok) {
        return { duoc: true, ai: p.id, gi: act.type };
      }
    }
  }
  return { duoc: false };
}

function conLoiThoat(state: CoupState): boolean {
  if (state.finished) return true;
  if (coupModule.shouldAbort(state)) return true;
  return coHanhDongHopLe(state).duoc;
}

// ------------------------------------------------------------
// Các kịch bản: mỗi hàm đưa ván tới đúng một pha.
// ------------------------------------------------------------

type KichBan = { ten: string; toiThieu: number; dung: (s: CoupState) => void };

const KICH_BAN: KichBan[] = [
  { ten: 'awaiting_action (đầu lượt)', toiThieu: 2, dung: () => {} },

  { ten: 'awaiting_challenge — Thuế, chưa ai phản hồi', toiThieu: 2,
    dung: (s) => { hanhDong(s, 'p1', 'tax', null); } },

  { ten: 'awaiting_challenge — đã có 1 người cho qua', toiThieu: 3,
    dung: (s) => { hanhDong(s, 'p1', 'tax', null); choQua(s, 'p2'); } },

  { ten: 'awaiting_challenge — chỉ còn 1 người chưa phản hồi', toiThieu: 3,
    dung: (s) => {
      hanhDong(s, 'p1', 'tax', null);
      s.players.slice(1, -1).forEach((p) => choQua(s, p.id));
    } },

  { ten: 'awaiting_block — Viện trợ (cả bàn chặn được)', toiThieu: 2,
    dung: (s) => { hanhDong(s, 'p1', 'foreign_aid', null); } },

  { ten: 'awaiting_block — Ám sát (chỉ mục tiêu chặn được)', toiThieu: 2,
    dung: (s) => {
      hanhDong(s, 'p1', 'assassinate', 'p2');
      s.players.slice(1).forEach((p) => choQua(s, p.id));
    } },

  { ten: 'awaiting_block_challenge — Viện trợ bị chặn', toiThieu: 2,
    dung: (s) => { hanhDong(s, 'p1', 'foreign_aid', null); chan(s, 'p2', 'duke'); } },

  { ten: 'awaiting_lose_influence — bị Đảo chính', toiThieu: 2,
    dung: (s) => { s.players[0].coins = 7; hanhDong(s, 'p1', 'coup', 'p2'); } },

  { ten: 'awaiting_lose_influence — hàng đợi 2 người', toiThieu: 3,
    dung: (s) => { s.phase = 'awaiting_lose_influence'; s.pendingLoss = ['p2', 'p3']; } },

  { ten: 'awaiting_lose_influence + còn nợ cửa sổ chặn', toiThieu: 3,
    dung: (s) => {
      // p1 tuyên bố Ám sát (bịa Sát Thủ nhưng p1 CÓ duke/captain nên sẽ thua thách)…
      // dựng thẳng trạng thái cho xác định:
      s.phase = 'awaiting_lose_influence';
      s.pendingLoss = ['p3'];
      s.choMoCuaSoChan = true;
      s.pending = {
        kind: 'assassinate', actorId: 'p1', targetId: 'p2',
        claimedRole: 'assassin', blockerId: null, blockRole: null,
      };
    } },

  { ten: 'awaiting_exchange', toiThieu: 2,
    dung: (s) => {
      s.phase = 'awaiting_exchange';
      s.exchangePlayerId = 'p1';
      s.exchangeDraw = ['contessa', 'assassin'];
    } },
];

// ------------------------------------------------------------
// QUÉT CHÍNH
// ------------------------------------------------------------

describe('QUÉT VÉT CẠN — một người rời phòng', () => {
  for (let soNguoi = 2; soNguoi <= 6; soNguoi++) {
    for (const kb of KICH_BAN) {
      if (soNguoi < kb.toiThieu) continue;
      for (let i = 0; i < soNguoi; i++) {
        const nguoiRoi = `p${i + 1}`;
        it(`${soNguoi} người · ${kb.ten} · ${nguoiRoi} rời`, () => {
          const s = vanCoDinh(soNguoi);
          kb.dung(s);
          coupModule.onPlayerLeave(s, nguoiRoi);

          const thoat = conLoiThoat(s);
          if (!thoat) {
            throw new Error(
              `TREO VÁN: ${soNguoi} người, ${kb.ten}, ${nguoiRoi} rời.\n` +
              `phase=${s.phase} pendingLoss=${JSON.stringify(s.pendingLoss)} ` +
              `choMoCuaSoChan=${s.choMoCuaSoChan} ` +
              `reaction=${JSON.stringify(s.reaction)} pending=${JSON.stringify(s.pending)}`,
            );
          }
          expect(thoat).toBe(true);
        });
      }
    }
  }
});

describe('QUÉT VÉT CẠN — hai người rời liên tiếp', () => {
  for (let soNguoi = 3; soNguoi <= 6; soNguoi++) {
    for (const kb of KICH_BAN) {
      if (soNguoi < kb.toiThieu) continue;
      it(`${soNguoi} người · ${kb.ten} · hai người rời liên tiếp`, () => {
        for (let i = 0; i < soNguoi; i++) {
          for (let j = 0; j < soNguoi; j++) {
            if (i === j) continue;
            const s = vanCoDinh(soNguoi);
            kb.dung(s);
            coupModule.onPlayerLeave(s, `p${i + 1}`);
            coupModule.onPlayerLeave(s, `p${j + 1}`);
            if (!conLoiThoat(s)) {
              throw new Error(
                `TREO VÁN: ${soNguoi} người, ${kb.ten}, p${i + 1} rồi p${j + 1} rời.\n` +
                `phase=${s.phase} pendingLoss=${JSON.stringify(s.pendingLoss)} ` +
                `reaction=${JSON.stringify(s.reaction)}`,
              );
            }
          }
        }
        expect(true).toBe(true);
      });
    }
  }
});

// ------------------------------------------------------------
// BỐN CA CÓ TÊN RIÊNG — bản sao đúng hình dạng 3 lỗi của Skull, cộng 1 ca riêng của Coup.
// ------------------------------------------------------------

describe('Bốn ca hiểm có tên riêng', () => {
  it('CA 1 — người rời là NGƯỜI DUY NHẤT còn lại trong cửa sổ phản ứng', () => {
    const s = vanCoDinh(3);
    hanhDong(s, 'p1', 'tax', null);
    choQua(s, 'p2');                       // chỉ còn chờ p3
    expect(s.reaction?.eligibleIds).toEqual(['p2', 'p3']);
    coupModule.onPlayerLeave(s, 'p3');
    // Cửa sổ phải TỰ ĐÓNG, Thuế được áp dụng, sang lượt kế.
    expect(s.reaction).toBe(null);
    expect(s.players[0].coins).toBe(6);    // 3 + 3
    expect(conLoiThoat(s)).toBe(true);
  });

  it('CA 2 — người rời đang ĐỨNG ĐẦU hàng đợi mất ảnh hưởng', () => {
    const s = vanCoDinh(3);
    s.phase = 'awaiting_lose_influence';
    s.pendingLoss = ['p2', 'p3'];
    coupModule.onPlayerLeave(s, 'p2');
    expect(s.pendingLoss).toEqual(['p3']);
    expect(s.phase).toBe('awaiting_lose_influence');
    expect(conLoiThoat(s)).toBe(true);
  });

  it('CA 3 — người rời đang giữ pha đổi bài', () => {
    const s = vanCoDinh(3);
    s.phase = 'awaiting_exchange';
    s.exchangePlayerId = 'p2';
    s.exchangeDraw = ['contessa', 'assassin'];
    const soLaTruoc = s.deck.length;

    coupModule.onPlayerLeave(s, 'p2');
    expect(s.exchangePlayerId).toBe(null);
    expect(s.deck).toHaveLength(soLaTruoc + 2);   // 2 lá rút trả về bộ
    expect(s.phase).not.toBe('awaiting_exchange');
    expect(conLoiThoat(s)).toBe(true);
  });

  it('CA 4 (riêng của Coup) — người rời chính là NGƯỜI ĐANG BỊ THÁCH', () => {
    const s = vanCoDinh(3);
    hanhDong(s, 'p1', 'tax', null);
    expect(s.phase).toBe('awaiting_challenge');
    coupModule.onPlayerLeave(s, 'p1');           // người tuyên bố biến mất
    expect(s.pending).toBe(null);
    expect(s.reaction).toBe(null);
    expect(conLoiThoat(s)).toBe(true);
  });

  it('CA 4b — người rời chính là NGƯỜI ĐANG CHẶN', () => {
    const s = vanCoDinh(3);
    hanhDong(s, 'p1', 'foreign_aid', null);
    chan(s, 'p2', 'duke');
    expect(s.phase).toBe('awaiting_block_challenge');
    coupModule.onPlayerLeave(s, 'p2');
    expect(s.pending).toBe(null);
    expect(conLoiThoat(s)).toBe(true);
  });
});

describe('Không có đường nào dẫn tới trạng thái 0 người sống mà vẫn chạy', () => {
  it('mọi người rời hết thì shouldAbort bật', () => {
    const s = vanCoDinh(2);
    coupModule.onPlayerLeave(s, 'p1');
    coupModule.onPlayerLeave(s, 'p2');
    expect(coupModule.shouldAbort(s)).toBe(true);
  });
});
