import { describe, it, expect } from 'vitest';
import type { BenCo, CoGanhState, Quan } from '../src/platform/games/coganh/types';
import {
  CANH, SO_DIEM, KE, dungBangKe, trongBan, coDuongCheo,
  banKhoiDau, doiBen, demQuan, bamThe,
  timGanh, timNhomBiVay, apDungNuoc, tinhGoiY,
} from '../src/platform/games/coganh/rules';

/** Đổi (hàng, cột) sang chỉ số phẳng — dùng cho test cho dễ đọc. */
const o = (h: number, c: number) => h * CANH + c;

describe('coDuongCheo', () => {
  it('điểm có (hàng+cột) chẵn thì có đường chéo', () => {
    expect(coDuongCheo(0, 0)).toBe(true);
    expect(coDuongCheo(2, 2)).toBe(true);
    expect(coDuongCheo(1, 3)).toBe(true);
  });

  it('điểm có (hàng+cột) lẻ thì KHÔNG có đường chéo', () => {
    expect(coDuongCheo(0, 1)).toBe(false);
    expect(coDuongCheo(2, 1)).toBe(false);
  });
});

describe('trongBan', () => {
  it('nhận điểm trong bàn, loại điểm ngoài bàn', () => {
    expect(trongBan(0, 0)).toBe(true);
    expect(trongBan(4, 4)).toBe(true);
    expect(trongBan(-1, 0)).toBe(false);
    expect(trongBan(0, 5)).toBe(false);
  });
});

describe('KE — bảng láng giềng', () => {
  it('có đúng 25 mục', () => {
    expect(KE).toHaveLength(SO_DIEM);
  });

  it('góc (0,0) có 3 láng giềng', () => {
    expect([...KE[o(0, 0)]].sort()).toEqual([o(0, 1), o(1, 0), o(1, 1)].sort());
  });

  it('tâm (2,2) có đủ 8 láng giềng', () => {
    expect(KE[o(2, 2)]).toHaveLength(8);
  });

  it('điểm lẻ (0,1) chỉ có 3 láng giềng, KHÔNG có đường chéo', () => {
    expect([...KE[o(0, 1)]].sort()).toEqual([o(0, 0), o(0, 2), o(1, 1)].sort());
  });

  it('tổng bậc bằng 112, tức là 56 cạnh', () => {
    // CẢNH BÁO: 56 là số CẠNH của đồ thị, khác với 26 nét vẽ trên SVG
    // (một nét ngang chạy suốt bàn bằng 4 cạnh). Đừng khẳng định 26 ở đây.
    const tongBac = KE.reduce((t, ds) => t + ds.length, 0);
    expect(tongBac).toBe(112);
  });

  it('quan hệ láng giềng đối xứng hai chiều', () => {
    for (let i = 0; i < SO_DIEM; i++) {
      for (const j of KE[i]) expect(KE[j]).toContain(i);
    }
  });

  it('dungBangKe() dựng lại đúng bằng hằng KE', () => {
    expect(dungBangKe()).toEqual(KE);
  });
});

describe('banKhoiDau', () => {
  const ban = banKhoiDau();

  it('có 25 điểm, 8 Đen, 8 Trắng, 9 trống', () => {
    expect(ban).toHaveLength(SO_DIEM);
    expect(demQuan(ban, 1)).toBe(8);
    expect(demQuan(ban, 2)).toBe(8);
    expect(ban.filter((q) => q === 0)).toHaveLength(9);
  });

  it('Trắng giữ trọn hàng 0 và ba điểm cột 4', () => {
    [o(0, 0), o(0, 1), o(0, 2), o(0, 3), o(0, 4), o(1, 4), o(2, 4), o(3, 4)]
      .forEach((i) => expect(ban[i]).toBe(2));
  });

  it('Đen giữ trọn hàng 4 và ba điểm cột 0', () => {
    [o(4, 0), o(4, 1), o(4, 2), o(4, 3), o(4, 4), o(1, 0), o(2, 0), o(3, 0)]
      .forEach((i) => expect(ban[i]).toBe(1));
  });

  it('ô 3×3 ở giữa trống hết', () => {
    for (let h = 1; h <= 3; h++) {
      for (let c = 1; c <= 3; c++) expect(ban[o(h, c)]).toBe(0);
    }
  });
});

describe('doiBen / bamThe', () => {
  it('doiBen đảo qua lại', () => {
    expect(doiBen(1)).toBe(2);
    expect(doiBen(2)).toBe(1);
  });

  it('bamThe phân biệt được bên đi, dù bàn giống hệt nhau', () => {
    const ban = banKhoiDau();
    expect(bamThe(ban, 1)).not.toBe(bamThe(ban, 2));
  });
});

/** Dựng một bàn trống rồi đặt quân theo mô tả — cho test đọc như hình vẽ. */
function banThu(datQuan: Record<number, Quan>): Quan[] {
  const ban: Quan[] = new Array<Quan>(SO_DIEM).fill(0);
  Object.entries(datQuan).forEach(([i, q]) => { ban[Number(i)] = q; });
  return ban;
}

describe('timGanh', () => {
  it('kẹp hai quân địch theo hàng ngang thì ăn cả hai', () => {
    // Trắng ở (2,1) và (2,3); Đen vừa đi vào (2,2).
    const ban = banThu({ [o(2, 1)]: 2, [o(2, 2)]: 1, [o(2, 3)]: 2 });
    expect(timGanh(ban, o(2, 2), 1).sort()).toEqual([o(2, 1), o(2, 3)].sort());
  });

  it('ăn được nhiều hướng cùng lúc', () => {
    // Đen vào tâm (2,2), Trắng kẹp cả hàng ngang lẫn hàng dọc.
    const ban = banThu({
      [o(2, 1)]: 2, [o(2, 3)]: 2,
      [o(1, 2)]: 2, [o(3, 2)]: 2,
      [o(2, 2)]: 1,
    });
    expect(timGanh(ban, o(2, 2), 1)).toHaveLength(4);
  });

  it('ăn được theo đường chéo khi điểm đến có đường chéo', () => {
    const ban = banThu({ [o(1, 1)]: 2, [o(2, 2)]: 1, [o(3, 3)]: 2 });
    expect(timGanh(ban, o(2, 2), 1).sort()).toEqual([o(1, 1), o(3, 3)].sort());
  });

  it('KHÔNG ăn theo đường chéo ở điểm không có đường chéo', () => {
    // (2,1) có (2+1) lẻ → không có đường chéo, dù hai đầu chéo đều là quân địch.
    const ban = banThu({ [o(1, 0)]: 2, [o(2, 1)]: 1, [o(3, 2)]: 2 });
    expect(timGanh(ban, o(2, 1), 1)).toEqual([]);
  });

  it('chỉ một đầu là quân địch thì KHÔNG ăn', () => {
    const ban = banThu({ [o(2, 1)]: 2, [o(2, 2)]: 1, [o(2, 3)]: 1 });
    expect(timGanh(ban, o(2, 2), 1)).toEqual([]);
  });

  it('KHÔNG dây chuyền — quân vừa đổi màu không gánh tiếp quân khác', () => {
    // Đen vào (2,2) ăn (2,1) và (2,3). Nếu có dây chuyền thì (2,3) vừa thành Đen
    // sẽ kẹp tiếp (2,4). Kết quả phải là 2 quân, không phải 3.
    const ban = banThu({
      [o(2, 0)]: 1, [o(2, 1)]: 2, [o(2, 2)]: 1, [o(2, 3)]: 2, [o(2, 4)]: 2,
    });
    expect(timGanh(ban, o(2, 2), 1)).toHaveLength(2);
  });
});

describe('timNhomBiVay', () => {
  it('nhóm một quân hết khí thì bị bắt — đây chính là "chẹt"', () => {
    // Trắng ở tâm (2,2), Đen bủa kín 8 hướng.
    const dat: Record<number, Quan> = { [o(2, 2)]: 2 };
    KE[o(2, 2)].forEach((i) => { dat[i] = 1; });
    expect(timNhomBiVay(banThu(dat), 2)).toEqual([o(2, 2)]);
  });

  it('còn một điểm trống liền kề thì KHÔNG bị bắt', () => {
    const dat: Record<number, Quan> = { [o(2, 2)]: 2 };
    KE[o(2, 2)].slice(1).forEach((i) => { dat[i] = 1; }); // chừa đúng 1 ô trống
    expect(timNhomBiVay(banThu(dat), 2)).toEqual([]);
  });

  it('bắt cả nhóm nhiều quân liên thông', () => {
    // Hai quân Trắng kề nhau ở (0,0) và (0,1), bị Đen bịt hết lối.
    const dat: Record<number, Quan> = { [o(0, 0)]: 2, [o(0, 1)]: 2 };
    [o(1, 0), o(1, 1), o(0, 2)].forEach((i) => { dat[i] = 1; });
    expect(timNhomBiVay(banThu(dat), 2).sort()).toEqual([o(0, 0), o(0, 1)].sort());
  });

  it('bàn khởi đầu không có nhóm nào bị vây', () => {
    expect(timNhomBiVay(banKhoiDau(), 1)).toEqual([]);
    expect(timNhomBiVay(banKhoiDau(), 2)).toEqual([]);
  });
});

describe('apDungNuoc', () => {
  it('di chuyển quân và trả danh sách ô đổi màu', () => {
    const ban = banThu({ [o(2, 1)]: 2, [o(2, 3)]: 2, [o(4, 2)]: 1, [o(3, 2)]: 0 });
    ban[o(1, 2)] = 1; // để Đen có quân đi xuống tâm
    const an = apDungNuoc(ban, o(1, 2), o(2, 2), 1);
    expect(ban[o(1, 2)]).toBe(0);
    expect(ban[o(2, 2)]).toBe(1);
    expect(an.sort()).toEqual([o(2, 1), o(2, 3)].sort());
    expect(ban[o(2, 1)]).toBe(1);
    expect(ban[o(2, 3)]).toBe(1);
  });

  it('TỰ CHUI vào giữa hai quân địch thì KHÔNG bị ăn', () => {
    // Đen tự đi vào giữa hai quân Trắng. Chỉ người ĐI nước cờ mới ăn được,
    // nên Đen không mất quân nào ở (2,2), đồng thời Đen gánh 2 quân Trắng hai bên.
    const ban = banThu({ [o(2, 1)]: 2, [o(2, 3)]: 2, [o(3, 2)]: 1 });
    const an = apDungNuoc(ban, o(3, 2), o(2, 2), 1);
    expect(ban[o(2, 2)]).toBe(1);
    expect(an.sort()).toEqual([o(2, 1), o(2, 3)].sort());
  });
});

describe('tinhGoiY', () => {
  /** State tối thiểu chỉ để gọi tinhGoiY. */
  function stateThu(ban: Quan[], luot: BenCo): CoGanhState {
    return {
      roomCode: 'T',
      players: [
        { id: 'a', name: 'A', color: '#000', ben: 1 },
        { id: 'b', name: 'B', color: '#fff', ben: 2 },
      ],
      ban, luot, soNuoc: 0, lichSuThe: {}, nuocCuoi: null, ketThuc: null, logs: [],
    };
  }

  it('chỉ liệt kê quân của bên đang tới lượt', () => {
    const goiY = tinhGoiY(stateThu(banKhoiDau(), 1));
    Object.keys(goiY).forEach((i) => expect(banKhoiDau()[Number(i)]).toBe(1));
  });

  it('chỉ liệt kê điểm đến còn trống', () => {
    const ban = banKhoiDau();
    const goiY = tinhGoiY(stateThu(ban, 1));
    Object.values(goiY).flat().forEach((n) => expect(ban[n.den]).toBe(0));
  });

  it('ghi đúng các ô sẽ ăn được', () => {
    const ban = banThu({ [o(2, 1)]: 2, [o(2, 3)]: 2, [o(3, 2)]: 1 });
    // Đen ở (3,2) đi lên (2,2) sẽ gánh được 2 quân.
    const goiY = tinhGoiY(stateThu(ban, 1));
    const nuoc = goiY[o(3, 2)].find((n) => n.den === o(2, 2));
    expect(nuoc?.an.sort()).toEqual([o(2, 1), o(2, 3)].sort());
  });

  it('bên nào cũng có nước đi ở thế cờ khởi đầu', () => {
    expect(Object.keys(tinhGoiY(stateThu(banKhoiDau(), 1))).length).toBeGreaterThan(0);
    expect(Object.keys(tinhGoiY(stateThu(banKhoiDau(), 2))).length).toBeGreaterThan(0);
  });
});
