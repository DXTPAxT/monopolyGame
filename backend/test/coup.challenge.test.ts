import { describe, it, expect } from 'vitest';
import { hanhDong, thach, chan, choQua } from '../src/platform/games/coup/engine';
import type { CoupPlayer, CoupRole, CoupState } from '../src/platform/games/coup/types';

const RNG0 = () => 0;

function nguoi(id: string, vai: CoupRole[], tuy: Partial<CoupPlayer> = {}): CoupPlayer {
  return {
    id, name: id, color: '#fff', coins: 2,
    influences: vai.map((r) => ({ role: r, revealed: false })),
    eliminated: false,
    ...tuy,
  };
}

function ban(players: CoupPlayer[], tuy: Partial<CoupState> = {}): CoupState {
  return {
    roomCode: 'ROOM', players,
    deck: ['duke', 'duke', 'captain', 'contessa', 'ambassador'],
    activePlayerIndex: 0,
    phase: 'awaiting_action', pending: null, reaction: null,
    pendingLoss: [], choMoCuaSoChan: false,
    exchangeDraw: [], exchangePlayerId: null,
    winnerIds: [], finished: false, logs: [],
    ...tuy,
  };
}

describe('hanhDong — kiểm tra đầu vào', () => {
  it('không phải lượt thì bị từ chối', () => {
    const s = ban([nguoi('a', ['duke', 'captain']), nguoi('b', ['duke', 'captain'])]);
    const r = hanhDong(s, 'b', 'income', null);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Không phải lượt của bạn!');
  });

  it('không đủ xu Đảo chính thì bị từ chối', () => {
    const s = ban([nguoi('a', ['duke', 'captain'], { coins: 6 }), nguoi('b', ['duke', 'captain'])]);
    const r = hanhDong(s, 'a', 'coup', 'b');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Không đủ xu — cần 7 xu.');
  });

  it('từ 10 xu trở lên thì BẮT BUỘC Đảo chính', () => {
    const s = ban([nguoi('a', ['duke', 'captain'], { coins: 10 }), nguoi('b', ['duke', 'captain'])]);
    const r = hanhDong(s, 'a', 'tax', null);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn có từ 10 xu trở lên — bắt buộc phải Đảo chính.');
    expect(hanhDong(s, 'a', 'coup', 'b').ok).toBe(true);
  });

  it('không được chọn chính mình làm mục tiêu', () => {
    const s = ban([nguoi('a', ['duke', 'captain'], { coins: 7 }), nguoi('b', ['duke', 'captain'])]);
    const r = hanhDong(s, 'a', 'coup', 'a');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Không thể chọn chính mình.');
  });

  it('hành động cần mục tiêu mà thiếu thì bị từ chối', () => {
    const s = ban([nguoi('a', ['duke', 'captain'], { coins: 7 }), nguoi('b', ['duke', 'captain'])]);
    const r = hanhDong(s, 'a', 'coup', null);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn phải chọn một người làm mục tiêu.');
  });

  it('CẤM cướp người đang có 0 xu', () => {
    const s = ban([
      nguoi('a', ['duke', 'captain']),
      nguoi('b', ['duke', 'captain'], { coins: 0 }),
    ]);
    const r = hanhDong(s, 'a', 'steal', 'b');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Người này không còn xu để cướp.');
  });

  it('không nhắm được người đã bị loại', () => {
    const s = ban([
      nguoi('a', ['duke', 'captain'], { coins: 7 }),
      nguoi('b', ['duke', 'captain'], { eliminated: true }),
      nguoi('c', ['duke', 'captain']),
    ]);
    const r = hanhDong(s, 'a', 'coup', 'b');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Người này không còn trong ván.');
  });
});

describe('hanhDong — hành động không thách không chặn được', () => {
  it('Thu nhập cộng 1 xu và sang lượt kế NGAY', () => {
    const s = ban([nguoi('a', ['duke', 'captain']), nguoi('b', ['duke', 'captain'])]);
    expect(hanhDong(s, 'a', 'income', null).ok).toBe(true);
    expect(s.players[0].coins).toBe(3);
    expect(s.phase).toBe('awaiting_action');
    expect(s.activePlayerIndex).toBe(1);
    expect(s.reaction).toBe(null);
  });

  it('Đảo chính trừ 7 xu và bắt mục tiêu mất 1 lá', () => {
    const s = ban([
      nguoi('a', ['duke', 'captain'], { coins: 7 }),
      nguoi('b', ['duke', 'captain']),
    ]);
    expect(hanhDong(s, 'a', 'coup', 'b').ok).toBe(true);
    expect(s.players[0].coins).toBe(0);
    expect(s.phase).toBe('awaiting_lose_influence');
    expect(s.pendingLoss).toEqual(['b']);
  });

  it('Đảo chính người chỉ còn 1 lá úp thì lật luôn, không bắt chờ chọn', () => {
    const s = ban([
      nguoi('a', ['duke', 'captain'], { coins: 7 }),
      nguoi('b', ['duke', 'captain']),
    ]);
    s.players[1].influences[0].revealed = true;   // b chỉ còn 1 lá úp
    hanhDong(s, 'a', 'coup', 'b');
    expect(s.pendingLoss).toEqual([]);
    expect(s.players[1].eliminated).toBe(true);
    expect(s.finished).toBe(true);              // còn 1 người sống
  });
});

describe('hanhDong — mở cửa sổ thách', () => {
  it('Thuế mở cửa sổ thách cho mọi người trừ người ra tay', () => {
    const s = ban([
      nguoi('a', ['duke', 'captain']),
      nguoi('b', ['duke', 'captain']),
      nguoi('c', ['duke', 'captain']),
    ]);
    expect(hanhDong(s, 'a', 'tax', null).ok).toBe(true);
    expect(s.phase).toBe('awaiting_challenge');
    expect(s.reaction?.eligibleIds).toEqual(['b', 'c']);
    expect(s.players[0].coins).toBe(2);   // CHƯA cộng xu
  });

  it('Viện trợ KHÔNG mở cửa sổ thách mà mở thẳng cửa sổ chặn', () => {
    const s = ban([nguoi('a', ['duke', 'captain']), nguoi('b', ['duke', 'captain'])]);
    hanhDong(s, 'a', 'foreign_aid', null);
    expect(s.phase).toBe('awaiting_block');
    expect(s.reaction?.kind).toBe('block');
  });

  it('Ám sát trừ xu NGAY khi tuyên bố', () => {
    const s = ban([
      nguoi('a', ['assassin', 'captain'], { coins: 3 }),
      nguoi('b', ['duke', 'captain']),
    ]);
    hanhDong(s, 'a', 'assassinate', 'b');
    expect(s.players[0].coins).toBe(0);
    expect(s.phase).toBe('awaiting_challenge');
  });
});

describe('choQua — cả bàn cho qua thì cửa sổ đóng', () => {
  it('người cuối cho qua thì hành động được áp dụng', () => {
    const s = ban([
      nguoi('a', ['duke', 'captain']),
      nguoi('b', ['duke', 'captain']),
      nguoi('c', ['duke', 'captain']),
    ]);
    hanhDong(s, 'a', 'tax', null);
    choQua(s, 'b');
    expect(s.phase).toBe('awaiting_challenge');   // còn chờ c
    choQua(s, 'c');
    expect(s.players[0].coins).toBe(5);           // 2 + 3
    expect(s.phase).toBe('awaiting_action');
    expect(s.activePlayerIndex).toBe(1);
  });

  it('không cho qua hai lần được', () => {
    const s = ban([
      nguoi('a', ['duke', 'captain']),
      nguoi('b', ['duke', 'captain']),
      nguoi('c', ['duke', 'captain']),
    ]);
    hanhDong(s, 'a', 'tax', null);
    choQua(s, 'b');
    const r = choQua(s, 'b');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('');
  });

  it('người ra tay không nằm trong nhóm được phản ứng', () => {
    const s = ban([nguoi('a', ['duke', 'captain']), nguoi('b', ['duke', 'captain'])]);
    hanhDong(s, 'a', 'tax', null);
    const r = choQua(s, 'a');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('');
  });
});

describe('thach — người bị thách CÓ vai thật', () => {
  it('người thách mất 1 lá, hành động vẫn được áp dụng', () => {
    const s = ban([
      nguoi('a', ['duke', 'captain']),
      nguoi('b', ['contessa', 'assassin']),
    ]);
    hanhDong(s, 'a', 'tax', null);
    thach(s, 'b', RNG0);
    expect(s.pendingLoss).toEqual(['b']);
    expect(s.players[0].coins).toBe(5);          // Thuế vẫn ăn
    expect(s.phase).toBe('awaiting_lose_influence');
  });

  it('người bị thách trả lá vào bộ và rút lá mới', () => {
    const s = ban([
      nguoi('a', ['duke', 'captain']),
      nguoi('b', ['contessa', 'assassin']),
    ], { deck: ['ambassador'] });
    hanhDong(s, 'a', 'tax', null);
    thach(s, 'b', RNG0);
    // a không còn giữ lá 'duke' cũ nữa (đã trả vào bộ và rút lá khác)
    const vaiCuaA = s.players[0].influences.map((i) => i.role).sort().join(',');
    expect(vaiCuaA).not.toBe('captain,duke');
  });

  it('Ám sát bị thách hụt thì VẪN còn cửa sổ chặn của Nữ Bá Tước', () => {
    const s = ban([
      nguoi('a', ['assassin', 'captain'], { coins: 3 }),
      nguoi('b', ['contessa', 'duke']),
      nguoi('c', ['duke', 'captain']),
    ]);
    hanhDong(s, 'a', 'assassinate', 'b');
    thach(s, 'c', RNG0);                  // c thách hụt → c mất 1 lá
    // c phải chọn lá TRƯỚC, cửa sổ chặn còn nợ lại.
    expect(s.phase).toBe('awaiting_lose_influence');
    expect(s.pendingLoss).toEqual(['c']);
    expect(s.choMoCuaSoChan).toBe(true);
  });
});

describe('thach — người bị thách BỊA', () => {
  it('người bịa mất 1 lá và hành động thất bại', () => {
    const s = ban([
      nguoi('a', ['contessa', 'captain']),   // KHÔNG có Công Tước
      nguoi('b', ['duke', 'assassin']),
    ]);
    hanhDong(s, 'a', 'tax', null);
    thach(s, 'b', RNG0);
    expect(s.pendingLoss).toEqual(['a']);
    expect(s.players[0].coins).toBe(2);     // KHÔNG được +3
  });

  it('Ám sát bịa: xu VẪN mất, không hoàn lại', () => {
    const s = ban([
      nguoi('a', ['contessa', 'captain'], { coins: 3 }),   // KHÔNG có Sát Thủ
      nguoi('b', ['duke', 'assassin']),
    ]);
    hanhDong(s, 'a', 'assassinate', 'b');
    expect(s.players[0].coins).toBe(0);
    thach(s, 'b', RNG0);
    expect(s.players[0].coins).toBe(0);     // vẫn 0 — KHÔNG hoàn
    expect(s.pendingLoss).toEqual(['a']);
  });

  it('không được thách khi không nằm trong cửa sổ', () => {
    const s = ban([nguoi('a', ['duke', 'captain']), nguoi('b', ['duke', 'captain'])]);
    const r = thach(s, 'b', RNG0);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('');
  });
});

describe('chan + thách chặn', () => {
  it('chặn Viện trợ rồi không ai thách → hành động thất bại', () => {
    const s = ban([
      nguoi('a', ['captain', 'assassin']),
      nguoi('b', ['duke', 'contessa']),
    ]);
    hanhDong(s, 'a', 'foreign_aid', null);
    expect(chan(s, 'b', 'duke').ok).toBe(true);
    expect(s.phase).toBe('awaiting_block_challenge');
    expect(s.reaction?.eligibleIds).toEqual(['a']);   // mọi người trừ người chặn
    choQua(s, 'a');
    expect(s.players[0].coins).toBe(2);               // KHÔNG được +2
    expect(s.phase).toBe('awaiting_action');
  });

  it('chặn bằng vai không hợp lệ thì bị từ chối', () => {
    const s = ban([
      nguoi('a', ['captain', 'assassin']),
      nguoi('b', ['duke', 'contessa']),
    ]);
    hanhDong(s, 'a', 'foreign_aid', null);
    const r = chan(s, 'b', 'contessa');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Nữ Bá Tước không chặn được Viện trợ.');
  });

  it('CHỈ mục tiêu được chặn Ám sát', () => {
    const s = ban([
      nguoi('a', ['assassin', 'captain'], { coins: 3 }),
      nguoi('b', ['contessa', 'duke']),
      nguoi('c', ['contessa', 'duke']),
    ]);
    hanhDong(s, 'a', 'assassinate', 'b');
    choQua(s, 'b'); choQua(s, 'c');            // không ai thách
    expect(s.phase).toBe('awaiting_block');
    expect(s.reaction?.eligibleIds).toEqual(['b']);
    const r = chan(s, 'c', 'contessa');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('');
  });

  it('cú chặn BỊA bị vạch trần → hành động gốc vẫn thành công', () => {
    const s = ban([
      nguoi('a', ['captain', 'assassin']),
      nguoi('b', ['contessa', 'ambassador']),   // KHÔNG có Công Tước
    ]);
    hanhDong(s, 'a', 'foreign_aid', null);
    chan(s, 'b', 'duke');                        // b bịa
    thach(s, 'a', RNG0);
    expect(s.pendingLoss).toEqual(['b']);
    expect(s.players[0].coins).toBe(4);          // 2 + 2, Viện trợ vẫn ăn
  });

  it('cú chặn THẬT bị thách hụt → hành động gốc thất bại', () => {
    const s = ban([
      nguoi('a', ['captain', 'assassin']),
      nguoi('b', ['duke', 'ambassador']),        // CÓ Công Tước thật
    ]);
    hanhDong(s, 'a', 'foreign_aid', null);
    chan(s, 'b', 'duke');
    thach(s, 'a', RNG0);
    expect(s.pendingLoss).toEqual(['a']);        // người thách mất lá
    expect(s.players[0].coins).toBe(2);          // KHÔNG được +2
  });
});

describe('Viện trợ với 3 người — cửa sổ chặn mở cho CẢ BÀN', () => {
  it('cả bàn cho qua thì mới được nhận xu', () => {
    const s = ban([
      nguoi('a', ['captain', 'assassin']),
      nguoi('b', ['contessa', 'ambassador']),
      nguoi('c', ['contessa', 'ambassador']),
    ]);
    hanhDong(s, 'a', 'foreign_aid', null);
    expect(s.reaction?.eligibleIds).toEqual(['b', 'c']);
    choQua(s, 'b');
    expect(s.players[0].coins).toBe(2);
    choQua(s, 'c');
    expect(s.players[0].coins).toBe(4);
  });
});
