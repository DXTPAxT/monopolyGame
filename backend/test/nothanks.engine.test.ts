import { describe, it, expect } from 'vitest';
import { noThanksModule } from '../src/platform/games/nothanks/module';
import type { NoThanksState } from '../src/platform/games/nothanks/types';
import { Player, DEFAULT_ROOM_SETTINGS } from '../src/game/types';

function thanhVien(id: string): Player {
  return {
    id, name: id, money: 0, position: 0, isBankrupt: false, inJail: false,
    jailTurns: 0, color: '#fff', getOutOfJailCards: 0, tokenSkin: 'default',
  };
}

function vanMoi(soNguoi = 3): NoThanksState {
  const ps = Array.from({ length: soNguoi }, (_, i) => thanhVien(`p${i + 1}`));
  return noThanksModule.init('ROOM', ps, DEFAULT_ROOM_SETTINGS);
}

describe('init', () => {
  it('chia đúng chip và lật sẵn lá đầu tiên', () => {
    const s = vanMoi(3);
    expect(s.players).toHaveLength(3);
    s.players.forEach((p) => {
      expect(p.chips).toBe(11);
      expect(p.cards).toEqual([]);
    });
    expect(s.currentCard).not.toBe(null);
    expect(s.chipsOnCard).toBe(0);
    expect(s.deck).toHaveLength(23);   // 24 lá trừ lá đang lật
    expect(s.finished).toBe(false);
  });

  it('6 người thì 9 chip', () => {
    expect(vanMoi(6).players[0].chips).toBe(9);
  });
});

describe('pass', () => {
  it('trừ 1 chip, cộng lên lá, chuyển lượt', () => {
    const s = vanMoi(3);
    const r = noThanksModule.handleAction(s, 'p1', { type: 'pass' });
    expect(r.ok).toBe(true);
    expect(s.players[0].chips).toBe(10);
    expect(s.chipsOnCard).toBe(1);
    expect(s.activePlayerIndex).toBe(1);
  });

  it('lượt quay vòng về đầu', () => {
    const s = vanMoi(3);
    noThanksModule.handleAction(s, 'p1', { type: 'pass' });
    noThanksModule.handleAction(s, 'p2', { type: 'pass' });
    noThanksModule.handleAction(s, 'p3', { type: 'pass' });
    expect(s.activePlayerIndex).toBe(0);
    expect(s.chipsOnCard).toBe(3);
  });

  it('không phải lượt thì bị từ chối', () => {
    const s = vanMoi(3);
    const r = noThanksModule.handleAction(s, 'p2', { type: 'pass' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Không phải lượt của bạn!');
  });

  it('hết chip thì KHÔNG pass được', () => {
    const s = vanMoi(3);
    s.players[0].chips = 0;
    const r = noThanksModule.handleAction(s, 'p1', { type: 'pass' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn hết chip rồi — bắt buộc phải lấy lá này!');
  });
});

describe('take', () => {
  it('lấy lá + toàn bộ chip trên lá, và GIỮ NGUYÊN lượt', () => {
    const s = vanMoi(3);
    const la = s.currentCard!;
    noThanksModule.handleAction(s, 'p1', { type: 'pass' });   // p1 bỏ 1 chip
    noThanksModule.handleAction(s, 'p2', { type: 'pass' });   // p2 bỏ 1 chip
    // giờ tới p3, trên lá có 2 chip
    const chipTruoc = s.players[2].chips;
    const r = noThanksModule.handleAction(s, 'p3', { type: 'take' });

    expect(r.ok).toBe(true);
    expect(s.players[2].cards).toContain(la);
    expect(s.players[2].chips).toBe(chipTruoc + 2);
    expect(s.chipsOnCard).toBe(0);
    expect(s.activePlayerIndex).toBe(2);        // VẪN là p3
    expect(s.currentCard).not.toBe(la);         // đã lật lá mới
  });

  it('bài trên tay luôn được sắp xếp tăng dần', () => {
    const s = vanMoi(2);
    s.deck = [10, 4];        // pop() sẽ cho 4 trước
    s.currentCard = 30;
    noThanksModule.handleAction(s, 'p1', { type: 'take' });  // lấy 30, lật 4
    noThanksModule.handleAction(s, 'p1', { type: 'take' });  // lấy 4,  lật 10
    expect(s.players[0].cards).toEqual([4, 30]);
  });
});

describe('kết thúc ván', () => {
  it('lấy lá cuối cùng thì ván kết thúc và tính điểm', () => {
    const s = vanMoi(2);
    s.deck = [];
    s.currentCard = 20;
    s.players[0].cards = [5];
    s.players[0].chips = 3;
    s.players[1].cards = [6];
    s.players[1].chips = 11;

    const r = noThanksModule.handleAction(s, 'p1', { type: 'take' });
    expect(r.ok).toBe(true);
    expect(s.finished).toBe(true);
    expect(s.currentCard).toBe(null);
    expect(noThanksModule.isFinished(s)).toBe(true);

    // p1: bài {5,20} → 25, chip 3 → 22.  p2: bài {6} → 6, chip 11 → -5.
    expect(s.players[0].score).toBe(22);
    expect(s.players[1].score).toBe(-5);
    expect(s.winnerIds).toEqual(['p2']);
  });

  it('ván đã kết thúc thì mọi hành động bị từ chối', () => {
    const s = vanMoi(2);
    s.finished = true;
    const r = noThanksModule.handleAction(s, 'p1', { type: 'take' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Ván đã kết thúc.');
  });
});

describe('viewFor — không được lộ bộ bài còn lại', () => {
  it('thay deck bằng deckCount', () => {
    const s = vanMoi(3);
    const v = noThanksModule.viewFor(s, 'p1') as Record<string, unknown>;
    expect(v.deck).toBeUndefined();
    expect(v.deckCount).toBe(23);
  });
});

describe('vòng đời', () => {
  it('onPlayerLeave xoá người chơi và không làm hỏng lượt', () => {
    const s = vanMoi(3);
    s.activePlayerIndex = 2;
    noThanksModule.onPlayerLeave(s, 'p1');
    expect(s.players.map((p) => p.id)).toEqual(['p2', 'p3']);
    expect(s.players[s.activePlayerIndex].id).toBe('p3');
  });

  it('shouldAbort khi còn dưới 2 người', () => {
    const s = vanMoi(3);
    expect(noThanksModule.shouldAbort(s)).toBe(false);
    noThanksModule.onPlayerLeave(s, 'p1');
    noThanksModule.onPlayerLeave(s, 'p2');
    expect(noThanksModule.shouldAbort(s)).toBe(true);
  });

  it('không dùng đồng hồ lượt', () => {
    expect(noThanksModule.timerSeconds(vanMoi(3))).toBe(null);
    expect(noThanksModule.onTimeout(vanMoi(3))).toBe(null);
  });

  it('relinkPlayer đổi id', () => {
    const s = vanMoi(2);
    noThanksModule.relinkPlayer(s, 'p1', 'p1_moi');
    expect(s.players[0].id).toBe('p1_moi');
  });
});

describe('rejoinableName — ai đáng chờ khi rớt mạng', () => {
  it('người còn trong ván thì trả về tên', () => {
    const s = vanMoi(3);
    expect(noThanksModule.rejoinableName(s, 'p1')).toBe('p1');
  });

  it('người không có trong ván thì trả null', () => {
    const s = vanMoi(3);
    expect(noThanksModule.rejoinableName(s, 'khong_ton_tai')).toBe(null);
  });

  it('ván đã kết thúc thì không chờ ai nữa', () => {
    const s = vanMoi(3);
    s.finished = true;
    expect(noThanksModule.rejoinableName(s, 'p1')).toBe(null);
  });
});
