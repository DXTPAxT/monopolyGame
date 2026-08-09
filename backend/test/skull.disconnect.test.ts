import { describe, it, expect } from 'vitest';
import { skullModule } from '../src/platform/games/skull/module';
import { placeFirst, pass, bid } from '../src/platform/games/skull/engine';
import { Player, DEFAULT_ROOM_SETTINGS } from '../src/game/types';

function tv(id: string): Player {
  return { id, name: id, money: 0, position: 0, isBankrupt: false, inJail: false,
    jailTurns: 0, color: '#fff', getOutOfJailCards: 0, tokenSkin: 'default' };
}
const van = (n = 3) => skullModule.init('R', Array.from({length:n},(_,i)=>tv(`p${i+1}`)), DEFAULT_ROOM_SETTINGS);

describe('Skull — rời phòng giữa ván không được làm treo ván', () => {
  it('A: người cuối chưa đặt thẻ đầu mà rời phòng → vẫn phải sang pha placing', () => {
    const s = van(3);
    placeFirst(s, 'p1', 'rose');
    placeFirst(s, 'p2', 'rose');
    skullModule.onPlayerLeave(s, 'p3');
    expect(s.phase).toBe('placing');
  });

  it('B: người thắng thầu rời phòng giữa pha lật → vòng phải kết thúc, không treo', () => {
    const s = van(3);
    ['p1','p2','p3'].forEach(id => placeFirst(s, id, 'rose'));
    bid(s, 'p1', 3);
    expect(s.phase).toBe('revealing');
    skullModule.onPlayerLeave(s, 'p1');
    // Phải có lối thoát: hoặc ván kết thúc, hoặc về round_end để bấm "Vòng tiếp theo".
    expect(s.finished || s.phase === 'round_end').toBe(true);
    if (!s.finished) {
      expect(skullModule.handleAction(s, 'p2', { type: 'next_round' }).ok).toBe(true);
    }
  });

  it('C: người đang lượt rời phòng giữa đấu giá → người thay thế phải hành động được', () => {
    const s = van(4);
    ['p1','p2','p3','p4'].forEach(id => placeFirst(s, id, 'rose'));
    bid(s, 'p1', 1);      // p1 giữ giá, lượt sang p2
    pass(s, 'p2');        // p2 bỏ qua, lượt sang p3
    skullModule.onPlayerLeave(s, 'p3');   // p3 đang lượt, rời phòng
    if (s.finished || s.phase !== 'bidding') return;   // đã tự thoát thì đạt
    const dangLuot = s.players[s.activePlayerIndex];
    expect(dangLuot.eliminated).toBe(false);
    expect(dangLuot.hasPassed).toBe(false);
    // Người đang lượt phải làm được ÍT NHẤT một trong hai việc.
    const passDuoc = skullModule.handleAction(s, dangLuot.id, { type: 'pass' }).ok;
    const raiseDuoc = skullModule.handleAction(s, dangLuot.id, { type: 'raise', amount: s.currentBid + 1 }).ok;
    expect(passDuoc || raiseDuoc).toBe(true);
  });
});
