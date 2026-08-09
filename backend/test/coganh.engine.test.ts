import { describe, it, expect } from 'vitest';
import { diChuyen, xuLyHetGio, oTen } from '../src/platform/games/coganh/engine';
import { CANH, SO_DIEM, banKhoiDau, bamThe } from '../src/platform/games/coganh/rules';
import { TRAN_SO_NUOC } from '../src/platform/games/coganh/types';
import type { CoGanhState, Quan } from '../src/platform/games/coganh/types';

const o = (h: number, c: number) => h * CANH + c;

/** Ván tự gán thẳng state — không đi qua init, để test tất định (bài học #2). */
function van(sua: Partial<CoGanhState> = {}): CoGanhState {
  const ban = banKhoiDau();
  return {
    roomCode: 'TEST',
    players: [
      { id: 'den', name: 'Đen', color: '#000', ben: 1 },
      { id: 'trang', name: 'Trắng', color: '#fff', ben: 2 },
    ],
    ban,
    luot: 1,
    soNuoc: 0,
    lichSuThe: { [bamThe(ban, 1)]: 1 },
    nuocCuoi: null,
    ketThuc: null,
    logs: [],
    ...sua,
  };
}

function banThu(datQuan: Record<number, Quan>): Quan[] {
  const ban: Quan[] = new Array<Quan>(SO_DIEM).fill(0);
  Object.entries(datQuan).forEach(([i, q]) => { ban[Number(i)] = q; });
  return ban;
}

describe('oTen', () => {
  it('đặt tên ô kiểu bàn cờ', () => {
    expect(oTen(0)).toBe('A1');
    expect(oTen(24)).toBe('E5');
  });
});

describe('diChuyen — bảy guard', () => {
  it('1. ván đã kết thúc thì từ chối IM LẶNG', () => {
    const s = van({ ketThuc: { loai: 'hoa', lyDo: 'qua_dai' } });
    const r = diChuyen(s, 'den', o(4, 1), o(3, 1));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('');
  });

  it('2. người lạ thì báo lỗi rõ ràng', () => {
    const r = diChuyen(van(), 'nguoi-la', o(4, 1), o(3, 1));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn không ở trong ván này.');
  });

  it('3. chưa tới lượt thì từ chối IM LẶNG', () => {
    const r = diChuyen(van(), 'trang', o(0, 1), o(1, 1));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('');
  });

  it('4. chỉ số ngoài bàn thì báo lỗi', () => {
    const r = diChuyen(van(), 'den', -1, o(3, 1));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Nước đi không hợp lệ.');
  });

  it('5. không phải quân của mình thì báo lỗi', () => {
    const r = diChuyen(van(), 'den', o(0, 1), o(1, 1));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Đó không phải quân của bạn.');
  });

  it('6. điểm đến đã có quân thì báo lỗi', () => {
    const r = diChuyen(van(), 'den', o(4, 1), o(4, 2));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Điểm đến đã có quân.');
  });

  it('7. đi quá một bước thì báo lỗi', () => {
    const r = diChuyen(van(), 'den', o(4, 1), o(2, 1));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Quân chỉ đi một bước theo đường kẻ.');
  });
});

describe('diChuyen — nước đi hợp lệ', () => {
  it('đổi lượt, tăng soNuoc, ghi nuocCuoi', () => {
    const s = van();
    const r = diChuyen(s, 'den', o(4, 1), o(3, 1));
    expect(r.ok).toBe(true);
    expect(s.ban[o(4, 1)]).toBe(0);
    expect(s.ban[o(3, 1)]).toBe(1);
    expect(s.luot).toBe(2);
    expect(s.soNuoc).toBe(1);
    expect(s.nuocCuoi).toEqual({ tu: o(4, 1), den: o(3, 1), an: [] });
  });

  it('ghi đúng các ô ăn được vào nuocCuoi.an', () => {
    const s = van({
      ban: banThu({ [o(2, 1)]: 2, [o(2, 3)]: 2, [o(3, 2)]: 1, [o(0, 0)]: 2 }),
    });
    diChuyen(s, 'den', o(3, 2), o(2, 2));
    expect(s.nuocCuoi?.an.sort()).toEqual([o(2, 1), o(2, 3)].sort());
  });
});

describe('kết thúc ván', () => {
  it('thắng khi đối phương hết sạch quân', () => {
    // Trắng chỉ còn 2 quân, Đen đi vào giữa gánh cả hai.
    const s = van({ ban: banThu({ [o(2, 1)]: 2, [o(2, 3)]: 2, [o(3, 2)]: 1 }) });
    diChuyen(s, 'den', o(3, 2), o(2, 2));
    expect(s.ketThuc).toEqual({ loai: 'thang', winnerId: 'den', lyDo: 'het_quan' });
  });

  it('hoà khi một thế cờ xuất hiện lần thứ 3', () => {
    const s = van();
    // Hai bên đưa qua đưa lại đúng hai quân → thế cờ quay về chỗ cũ sau mỗi 4 nước.
    const chuKy: [string, number, number][] = [
      ['den', o(4, 1), o(3, 1)],
      ['trang', o(0, 3), o(1, 3)],
      ['den', o(3, 1), o(4, 1)],
      ['trang', o(1, 3), o(0, 3)],
    ];
    for (let vong = 0; vong < 3 && !s.ketThuc; vong++) {
      for (const [ai, tu, den] of chuKy) {
        if (s.ketThuc) break;
        diChuyen(s, ai, tu, den);
      }
    }
    expect(s.ketThuc).toEqual({ loai: 'hoa', lyDo: 'lap_the' });
  });

  it('hoà khi chạm trần số nước', () => {
    const s = van({ soNuoc: TRAN_SO_NUOC - 1 });
    diChuyen(s, 'den', o(4, 1), o(3, 1));
    expect(s.ketThuc).toEqual({ loai: 'hoa', lyDo: 'qua_dai' });
  });
});

describe('xuLyHetGio', () => {
  it('người đang tới lượt bị xử THUA', () => {
    const s = van();
    const event = xuLyHetGio(s);
    expect(s.ketThuc).toEqual({ loai: 'thang', winnerId: 'trang', lyDo: 'het_gio' });
    expect(event).toContain('Đen');
  });

  it('ván đã kết thúc thì không làm gì', () => {
    const s = van({ ketThuc: { loai: 'hoa', lyDo: 'qua_dai' } });
    expect(xuLyHetGio(s)).toBeNull();
    expect(s.ketThuc).toEqual({ loai: 'hoa', lyDo: 'qua_dai' });
  });
});

describe('log', () => {
  it('dòng nước đi đứng TRƯỚC dòng kết thúc', () => {
    const s = van({ ban: banThu({ [o(2, 1)]: 2, [o(2, 3)]: 2, [o(3, 2)]: 1 }) });
    diChuyen(s, 'den', o(3, 2), o(2, 2));
    expect(s.logs).toHaveLength(2);
    expect(s.logs[0]).toContain('Đen đi');
    expect(s.logs[1]).toContain('thắng');
  });
});
