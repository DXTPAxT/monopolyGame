import { describe, it, expect } from 'vitest';
import {
  CAC_VAI, TEN_VAI, TEN_HANH_DONG,
  buildDeck, laUp, coVai, alivePlayers, nextAliveIndex,
  vaiTuyenBo, vaiChanDuoc, nguoiDuocChan, giaHanhDong, checkGameOver,
} from '../src/platform/games/coup/rules';
import type { CoupPlayer, CoupState } from '../src/platform/games/coup/types';

function nguoi(id: string, tuy: Partial<CoupPlayer> = {}): CoupPlayer {
  return {
    id, name: id, color: '#fff', coins: 2,
    influences: [
      { role: 'duke', revealed: false },
      { role: 'captain', revealed: false },
    ],
    eliminated: false,
    ...tuy,
  };
}

function ban(players: CoupPlayer[], tuy: Partial<CoupState> = {}): CoupState {
  return {
    roomCode: 'ROOM', players, deck: [], activePlayerIndex: 0,
    phase: 'awaiting_action', pending: null, reaction: null,
    pendingLoss: [], choMoCuaSoChan: false,
    exchangeDraw: [], exchangePlayerId: null,
    winnerIds: [], finished: false, logs: [],
    ...tuy,
  };
}

describe('buildDeck', () => {
  it('đúng 15 lá', () => {
    expect(buildDeck(() => 0)).toHaveLength(15);
  });

  it('đúng 3 lá mỗi vai', () => {
    const d = buildDeck(() => 0);
    for (const vai of CAC_VAI) {
      expect(d.filter((x) => x === vai)).toHaveLength(3);
    }
  });

  it('rng khác nhau cho thứ tự khác nhau', () => {
    const a = buildDeck(() => 0).join(',');
    const b = buildDeck(() => 0.99).join(',');
    expect(a).not.toBe(b);
  });
});

describe('TEN_VAI / TEN_HANH_DONG — nhãn tiếng Việt đủ bộ', () => {
  it('đủ 5 vai', () => {
    CAC_VAI.forEach((v) => expect(typeof TEN_VAI[v]).toBe('string'));
    expect(TEN_VAI.duke).toBe('Công Tước');
    expect(TEN_VAI.contessa).toBe('Nữ Bá Tước');
  });

  it('đủ 7 hành động', () => {
    expect(Object.keys(TEN_HANH_DONG)).toHaveLength(7);
    expect(TEN_HANH_DONG.foreign_aid).toBe('Viện trợ');
  });
});

describe('laUp / coVai', () => {
  it('chỉ đếm lá chưa lật', () => {
    const p = nguoi('a', {
      influences: [
        { role: 'duke', revealed: true },
        { role: 'captain', revealed: false },
      ],
    });
    expect(laUp(p)).toHaveLength(1);
    expect(coVai(p, 'captain')).toBe(true);
  });

  it('lá ĐÃ LẬT không còn tính là có vai đó', () => {
    const p = nguoi('a', {
      influences: [
        { role: 'duke', revealed: true },
        { role: 'captain', revealed: false },
      ],
    });
    expect(coVai(p, 'duke')).toBe(false);
  });
});

describe('alivePlayers / nextAliveIndex', () => {
  it('bỏ qua người bị loại', () => {
    const s = ban([nguoi('a'), nguoi('b', { eliminated: true }), nguoi('c')]);
    expect(alivePlayers(s).map((p) => p.id)).toEqual(['a', 'c']);
    expect(nextAliveIndex(s, 0)).toBe(2);
  });

  it('quay vòng về đầu', () => {
    const s = ban([nguoi('a'), nguoi('b')]);
    expect(nextAliveIndex(s, 1)).toBe(0);
  });

  it('chỉ còn 1 người thì trả chính người đó', () => {
    const s = ban([nguoi('a'), nguoi('b', { eliminated: true })]);
    expect(nextAliveIndex(s, 0)).toBe(0);
  });
});

describe('vaiTuyenBo — hành động nào tuyên bố vai nào', () => {
  it('bảng ánh xạ đúng', () => {
    expect(vaiTuyenBo('tax')).toBe('duke');
    expect(vaiTuyenBo('assassinate')).toBe('assassin');
    expect(vaiTuyenBo('steal')).toBe('captain');
    expect(vaiTuyenBo('exchange')).toBe('ambassador');
  });

  it('3 hành động KHÔNG tuyên bố vai nào', () => {
    expect(vaiTuyenBo('income')).toBe(null);
    expect(vaiTuyenBo('foreign_aid')).toBe(null);
    expect(vaiTuyenBo('coup')).toBe(null);
  });
});

describe('vaiChanDuoc', () => {
  it('Viện trợ bị Công Tước chặn', () => {
    expect(vaiChanDuoc('foreign_aid')).toEqual(['duke']);
  });
  it('Ám sát bị Nữ Bá Tước chặn', () => {
    expect(vaiChanDuoc('assassinate')).toEqual(['contessa']);
  });
  it('Cướp bị Đội Trưởng HOẶC Đại Sứ chặn', () => {
    expect(vaiChanDuoc('steal')).toEqual(['captain', 'ambassador']);
  });
  it('Thu nhập / Đảo chính / Thuế / Đổi bài không chặn được', () => {
    (['income', 'coup', 'tax', 'exchange'] as const).forEach((k) => {
      expect(vaiChanDuoc(k)).toEqual([]);
    });
  });
});

describe('nguoiDuocChan — ai được quyền chặn', () => {
  it('Viện trợ: MỌI người còn sống trừ người ra tay', () => {
    const s = ban([nguoi('a'), nguoi('b'), nguoi('c', { eliminated: true })]);
    expect(nguoiDuocChan(s, 'foreign_aid', 'a', null)).toEqual(['b']);
  });

  it('Ám sát: CHỈ mục tiêu', () => {
    const s = ban([nguoi('a'), nguoi('b'), nguoi('c')]);
    expect(nguoiDuocChan(s, 'assassinate', 'a', 'b')).toEqual(['b']);
  });

  it('Cướp: CHỈ mục tiêu', () => {
    const s = ban([nguoi('a'), nguoi('b'), nguoi('c')]);
    expect(nguoiDuocChan(s, 'steal', 'a', 'c')).toEqual(['c']);
  });

  it('hành động không chặn được thì không ai chặn', () => {
    const s = ban([nguoi('a'), nguoi('b')]);
    expect(nguoiDuocChan(s, 'tax', 'a', null)).toEqual([]);
  });
});

describe('giaHanhDong', () => {
  it('Đảo chính 7, Ám sát 3, còn lại 0', () => {
    expect(giaHanhDong('coup')).toBe(7);
    expect(giaHanhDong('assassinate')).toBe(3);
    expect(giaHanhDong('income')).toBe(0);
    expect(giaHanhDong('steal')).toBe(0);
  });
});

describe('checkGameOver', () => {
  it('null khi còn từ 2 người sống', () => {
    expect(checkGameOver(ban([nguoi('a'), nguoi('b')]))).toBe(null);
  });

  it('còn đúng 1 người thì người đó thắng', () => {
    const s = ban([nguoi('a'), nguoi('b', { eliminated: true })]);
    expect(checkGameOver(s)).toEqual(['a']);
  });

  it('không ai còn sống thì trả null (không nổ)', () => {
    const s = ban([nguoi('a', { eliminated: true }), nguoi('b', { eliminated: true })]);
    expect(checkGameOver(s)).toBe(null);
  });
});
