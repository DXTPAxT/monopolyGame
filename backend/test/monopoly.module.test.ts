import { describe, it, expect } from 'vitest';
import { monopolyModule } from '../src/platform/games/monopoly/module';
import { GameState, Player, DEFAULT_ROOM_SETTINGS } from '../src/game/types';

function basePlayer(id: string): Player {
  return {
    id, name: id, money: 1500, position: 0, isBankrupt: false, inJail: false,
    jailTurns: 0, color: '#fff', getOutOfJailCards: 0, tokenSkin: 'default',
  };
}

/** Tạo state đã ở pha 'playing', p1 đang tới lượt. */
function playingState(): GameState {
  const s = monopolyModule.init('ROOM', [basePlayer('p1'), basePlayer('p2')], DEFAULT_ROOM_SETTINGS);
  s.phase = 'playing';
  s.turnOrder = null;
  s.activePlayerIndex = 0;
  return s;
}

describe('monopolyModule — metadata', () => {
  it('khai báo đúng id và số người chơi', () => {
    expect(monopolyModule.id).toBe('monopoly');
    expect(monopolyModule.minPlayers).toBe(2);
    expect(monopolyModule.maxPlayers).toBe(6);
    expect(monopolyModule.minPlayers).toBeLessThanOrEqual(monopolyModule.maxPlayers);
  });

  it('viewFor trả nguyên state (Cờ Tỷ Phú công khai toàn bộ)', () => {
    const s = playingState();
    expect(monopolyModule.viewFor(s, 'p1')).toBe(s);
    expect(monopolyModule.viewFor(s, 'p2')).toBe(s);
  });

  it('isFinished bám theo winnerId', () => {
    const s = playingState();
    expect(monopolyModule.isFinished(s)).toBe(false);
    s.winnerId = 'p1';
    expect(monopolyModule.isFinished(s)).toBe(true);
  });
});

describe('monopolyModule — chặn người không phải tới lượt', () => {
  // p1 đang tới lượt → p2 gọi gì cũng phải bị từ chối.
  const cauLoiChuan = 'Không phải lượt chơi của bạn!';

  const bangGuard: Array<[string, string, Record<string, unknown>]> = [
    ['roll_dice',          cauLoiChuan, {}],
    ['buy_property',       cauLoiChuan, {}],
    ['build_house',        'Chỉ người đang thực hiện lượt mới được xây nhà!', { tileId: 1 }],
    ['take_flight',        cauLoiChuan, { tileId: 5 }],
    ['upgrade_hotel',      cauLoiChuan, {}],
    ['go_choose_bonus',    cauLoiChuan, { choiceType: 'money' }],
    ['end_turn',           cauLoiChuan, {}],
    ['confirm_landing',    cauLoiChuan, {}],
    ['declare_bankruptcy', cauLoiChuan, {}],
    ['sell_house',         cauLoiChuan, { tileId: 1 }],
    ['mortgage_tile',      cauLoiChuan, { tileId: 1 }],
    ['unmortgage_tile',    cauLoiChuan, { tileId: 1 }],
    ['sell_deed',          cauLoiChuan, { tileId: 1 }],
    ['jail_action',        cauLoiChuan, { method: 'pay' }],
    ['settle_funds',       cauLoiChuan, {}],
    ['decline_buy',        cauLoiChuan, {}],
    ['finish_build',       cauLoiChuan, {}],
  ];

  bangGuard.forEach(([type, cauLoi, payload]) => {
    it(`${type} bị từ chối với đúng câu lỗi`, () => {
      const s = playingState();
      const r = monopolyModule.handleAction(s, 'p2', { type, ...payload });
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error).toBe(cauLoi);
    });
  });

  it('skip_flight và pass_upgrade_hotel từ chối IM LẶNG (chuỗi lỗi rỗng)', () => {
    const s = playingState();
    for (const type of ['skip_flight', 'pass_upgrade_hotel']) {
      const r = monopolyModule.handleAction(s, 'p2', { type });
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error).toBe('');
    }
  });
});

describe('monopolyModule — guard theo currentActionRequired', () => {
  it('buy_property cần currentActionRequired = buy_or_pass', () => {
    const s = playingState();
    s.currentActionRequired = 'none';
    const r = monopolyModule.handleAction(s, 'p1', { type: 'buy_property' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn không thể thực hiện hành động này lúc này!');
  });

  it('decline_buy cần currentActionRequired = buy_or_pass', () => {
    const s = playingState();
    s.currentActionRequired = 'none';
    const r = monopolyModule.handleAction(s, 'p1', { type: 'decline_buy' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Không có tài sản nào để từ chối lúc này.');
  });

  it('declare_bankruptcy cần currentActionRequired = bankruptcy_decision', () => {
    const s = playingState();
    s.currentActionRequired = 'none';
    const r = monopolyModule.handleAction(s, 'p1', { type: 'declare_bankruptcy' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn chưa rơi vào trạng thái phá sản nợ nần!');
  });
});

describe('monopolyModule — đường thành công', () => {
  it('roll_dice của người đúng lượt chạy được và đổi state', () => {
    const s = playingState();
    const r = monopolyModule.handleAction(s, 'p1', { type: 'roll_dice' });
    expect(r.ok).toBe(true);
    expect(s.diceRolled).toBe(true);
  });

  it('end_turn của người đúng lượt chuyển sang p2', () => {
    const s = playingState();
    monopolyModule.handleAction(s, 'p1', { type: 'roll_dice' });
    s.currentActionRequired = 'none';
    // roll_dice dùng xúc xắc thật (ngẫu nhiên) — ép không phải đôi để test không bị
    // flaky: nếu đổ đôi, endTurn() sẽ giữ nguyên lượt cho p1 (đúng luật) thay vì sang p2.
    s.rolledDoubles = false;
    const r = monopolyModule.handleAction(s, 'p1', { type: 'end_turn' });
    expect(r.ok).toBe(true);
    expect(s.players[s.activePlayerIndex].id).toBe('p2');
  });

  it('pass_upgrade_hotel dọn modal và ghi log', () => {
    const s = playingState();
    s.currentActionRequired = 'upgrade_hotel_decision';
    s.activeModal = 'upgrade_hotel';
    const truocLog = s.logs.length;
    const r = monopolyModule.handleAction(s, 'p1', { type: 'pass_upgrade_hotel' });
    expect(r.ok).toBe(true);
    expect(s.currentActionRequired).toBe('none');
    expect(s.activeModal).toBe(null);
    expect(s.modalPayload).toBe(null);
    expect(s.logs.length).toBe(truocLog + 1);
  });
});

describe('monopolyModule — hành động lạ', () => {
  it('trả lỗi thay vì ném exception', () => {
    const s = playingState();
    const r = monopolyModule.handleAction(s, 'p1', { type: 'khong_ton_tai' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Hành động không hợp lệ.');
  });
});

describe('monopolyModule — vòng đời', () => {
  it('shouldAbort đúng khi pha turn_order còn dưới 2 người', () => {
    const s = playingState();
    s.phase = 'turn_order';
    expect(monopolyModule.shouldAbort(s)).toBe(false);
    s.players = [basePlayer('p1')];
    expect(monopolyModule.shouldAbort(s)).toBe(true);
  });

  it('relinkPlayer đổi id ở players, tiles và pendingPayment', () => {
    const s = playingState();
    s.tiles[1].ownerId = 'p1';
    s.pendingPayment = { fromPlayerId: 'p1', toPlayerId: 'p2', amount: 50, purpose: 'rent' };
    monopolyModule.relinkPlayer(s, 'p1', 'p1_moi');
    expect(s.players.find((p) => p.id === 'p1_moi')).toBeTruthy();
    expect(s.tiles[1].ownerId).toBe('p1_moi');
    expect(s.pendingPayment!.fromPlayerId).toBe('p1_moi');
  });

  it('timerSeconds trả null khi chưa vào pha playing', () => {
    const s = playingState();
    s.phase = 'turn_order';
    expect(monopolyModule.timerSeconds(s)).toBe(null);
  });

  it('timerSeconds trả số giây theo house rule', () => {
    const s = playingState();
    s.settings.houseRules.turnTimerSec = 30;
    expect(monopolyModule.timerSeconds(s)).toBe(30);
  });
});

describe('monopolyModule — thứ tự log khi rời phòng (chống hồi quy)', () => {
  it('dòng [KẾT NỐI] phải đứng TRƯỚC các dòng [PHÁ SẢN]', () => {
    const s = playingState();
    const truoc = s.logs.length;

    monopolyModule.onPlayerLeave(s, 'p1');

    const moi = s.logs.slice(truoc);
    const iKetNoi = moi.findIndex((l) => l.includes('[KẾT NỐI]'));
    const iPhaSan = moi.findIndex((l) => l.includes('PHÁ SẢN'));

    expect(iKetNoi).toBe(0);
    // Nếu có dòng phá sản thì nó phải đứng sau.
    if (iPhaSan !== -1) expect(iPhaSan).toBeGreaterThan(iKetNoi);
  });

  it('trả null vì đã tự đẩy log (gameManager không được đẩy lần nữa)', () => {
    const s = playingState();
    expect(monopolyModule.onPlayerLeave(s, 'p1')).toBe(null);
  });
});

describe('monopolyModule — rejoinableName', () => {
  it('người chưa phá sản thì trả về tên', () => {
    const s = playingState();
    expect(monopolyModule.rejoinableName(s, 'p1')).toBe('p1');
  });

  it('người đã phá sản thì trả null (không chờ nữa)', () => {
    const s = playingState();
    s.players[0].isBankrupt = true;
    expect(monopolyModule.rejoinableName(s, 'p1')).toBe(null);
  });

  it('id lạ thì trả null', () => {
    expect(monopolyModule.rejoinableName(playingState(), 'ma')).toBe(null);
  });
});
