// ============================================================
// Quét vét cạn: rời phòng ở BẤT KỲ thời điểm nào cũng không được làm treo ván.
//
// Vì sao cần phép quét thay vì vài test lẻ: ba lỗi treo ván đầu tiên của Skull đều
// lọt qua toàn bộ test viết tay, vì mỗi lỗi chỉ hiện ở đúng một tổ hợp
// (số người × pha đang chơi × ai là người rời). Test này duyệt hết các tổ hợp đó.
//
// Định nghĩa "còn lối thoát": ván đã kết thúc, hoặc phòng bị huỷ, hoặc còn ít nhất
// MỘT người CHƯA bị loại bấm được ít nhất một hành động hợp lệ.
// ============================================================

import { describe, it, expect } from 'vitest';
import { skullModule } from '../src/platform/games/skull/module';
import { placeFirst, pass, bid, place } from '../src/platform/games/skull/engine';
import { Player, DEFAULT_ROOM_SETTINGS } from '../src/game/types';

function tv(id: string): Player {
  return { id, name: id, money: 0, position: 0, isBankrupt: false, inJail: false,
    jailTurns: 0, color: '#fff', getOutOfJailCards: 0, tokenSkin: 'default' };
}
const van = (n: number) => skullModule.init('R', Array.from({length:n},(_,i)=>tv(`p${i+1}`)), DEFAULT_ROOM_SETTINGS);

/** Ván còn sống nếu: đã kết thúc, HOẶC còn ít nhất 1 người bấm được gì đó. */
function conLoiThoat(s: any): boolean {
  if (s.finished || skullModule.shouldAbort(s)) return true;
  const thu = [
    { type: 'place_first', card: 'rose' }, { type: 'place', card: 'rose' },
    { type: 'bid', amount: 1 }, { type: 'raise', amount: s.currentBid + 1 },
    { type: 'pass' }, { type: 'next_round' },
    ...s.players.map((t: any) => ({ type: 'reveal', targetPlayerId: t.id })),
  ];
  // CHỈ tính người CÒN trong ván — người đã rời thì không thể bấm gì nữa.
  return s.players.filter((p: any) => !p.eliminated).some((p: any) =>
    thu.some((a) => skullModule.handleAction(JSON.parse(JSON.stringify(s)), p.id, a as any).ok));
}

describe('Skull — quét vét cạn: rời phòng lúc nào cũng không treo ván', () => {
  it('một người rời ở bất kỳ thời điểm nào (3–5 người, 9 mốc)', () => {
    const keNan: string[] = [];
    for (let soNguoi = 3; soNguoi <= 5; soNguoi++) {
      for (let catTai = 0; catTai < 9; catTai++) {
        for (let aiRoi = 0; aiRoi < soNguoi; aiRoi++) {
          const s = van(soNguoi);
          const ids = s.players.map((p) => p.id);
          const buoc: Array<() => void> = [
            ...ids.map((id) => () => placeFirst(s, id, 'rose')),
            () => place(s, s.players[s.activePlayerIndex].id, 'rose'),
            () => bid(s, s.players[s.activePlayerIndex].id, 1),
            () => pass(s, s.players[s.activePlayerIndex].id),
            () => pass(s, s.players[s.activePlayerIndex].id),
          ];
          for (let i = 0; i < catTai && i < buoc.length; i++) buoc[i]();
          const phaTruoc = s.phase;
          skullModule.onPlayerLeave(s, ids[aiRoi]);
          if (!conLoiThoat(s))
            keNan.push(`${soNguoi} nguoi | pha ${phaTruoc} | ${ids[aiRoi]} roi -> ket o pha ${s.phase}`);
        }
      }
    }
    if (keNan.length) console.log('TREO VAN:\n  ' + [...new Set(keNan)].join('\n  '));
    expect(keNan).toEqual([]);
  });

  it('hai người rời liên tiếp', () => {
    const keNan: string[] = [];
    for (let soNguoi = 4; soNguoi <= 5; soNguoi++) {
      for (let a = 0; a < soNguoi; a++) for (let b = 0; b < soNguoi; b++) {
        if (a === b) continue;
        const s = van(soNguoi);
        const ids = s.players.map((p) => p.id);
        ids.forEach((id) => placeFirst(s, id, 'rose'));
        bid(s, s.players[s.activePlayerIndex].id, 1);
        skullModule.onPlayerLeave(s, ids[a]);
        skullModule.onPlayerLeave(s, ids[b]);
        if (!conLoiThoat(s)) keNan.push(`${soNguoi} nguoi | ${ids[a]}+${ids[b]} roi -> pha ${s.phase}`);
      }
    }
    if (keNan.length) console.log('TREO VAN (2 nguoi):\n  ' + [...new Set(keNan)].join('\n  '));
    expect(keNan).toEqual([]);
  });
});
