import { describe, it, expect } from 'vitest';
import {
  dungBo, soLaTrenTay, phaoHoaRong, xepDuoc, tinhDiem,
  danhHieuTheoDiem, ghiChuMoi, nhanLa, apDungManhMoi, hanhDongKhaDung,
} from '../src/platform/games/hanabi/rules';
import {
  MOI_MAU, PHAN_BO_SO, SO_LA_TRONG_BO,
} from '../src/platform/games/hanabi/types';
import type { GhiChu, HanabiState, La, MauLa } from '../src/platform/games/hanabi/types';

/** rng tất định: trả về dãy số cho trước, lặp lại khi hết. */
function rngGieoHat(hat: number): () => number {
  let s = hat;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

describe('dungBo', () => {
  const bo = dungBo(rngGieoHat(1));

  it('có đúng 50 lá', () => {
    expect(bo).toHaveLength(SO_LA_TRONG_BO);
  });

  it('mỗi màu đúng 10 lá', () => {
    for (const mau of MOI_MAU) {
      expect(bo.filter((l) => l.mau === mau)).toHaveLength(10);
    }
  });

  it('mỗi màu có đúng phân bố 3 lá 1, hai lá 2/3/4, một lá 5', () => {
    for (const mau of MOI_MAU) {
      const so = bo.filter((l) => l.mau === mau).map((l) => l.so).sort();
      expect(so).toEqual([...PHAN_BO_SO].sort());
    }
  });

  it('mọi id đôi một khác nhau', () => {
    expect(new Set(bo.map((l) => l.id)).size).toBe(SO_LA_TRONG_BO);
  });

  it('mọi số nằm trong 1..5', () => {
    bo.forEach((l) => {
      expect(l.so).toBeGreaterThanOrEqual(1);
      expect(l.so).toBeLessThanOrEqual(5);
    });
  });

  it('có xáo — hai hạt khác nhau cho hai thứ tự khác nhau', () => {
    const a = dungBo(rngGieoHat(1)).map((l) => `${l.mau}${l.so}`).join('');
    const b = dungBo(rngGieoHat(999)).map((l) => `${l.mau}${l.so}`).join('');
    expect(a).not.toBe(b);
  });

  it('cùng một hạt cho cùng một bộ — tất định', () => {
    const a = dungBo(rngGieoHat(7)).map((l) => l.id).join(',');
    const b = dungBo(rngGieoHat(7)).map((l) => l.id).join(',');
    expect(a).toBe(b);
  });
});

describe('soLaTrenTay', () => {
  it('2 và 3 người cầm 5 lá', () => {
    expect(soLaTrenTay(2)).toBe(5);
    expect(soLaTrenTay(3)).toBe(5);
  });

  it('4 và 5 người cầm 4 lá', () => {
    expect(soLaTrenTay(4)).toBe(4);
    expect(soLaTrenTay(5)).toBe(4);
  });
});

describe('xepDuoc', () => {
  const la = (mau: MauLa, so: number): La => ({ id: 0, mau, so });

  it('lá 1 xếp được lên dây trống', () => {
    expect(xepDuoc(phaoHoaRong(), la('do', 1))).toBe(true);
  });

  it('lá 2 KHÔNG xếp được lên dây trống', () => {
    expect(xepDuoc(phaoHoaRong(), la('do', 2))).toBe(false);
  });

  it('lá 3 xếp được khi dây đang ở 2', () => {
    const ph = phaoHoaRong();
    ph.do = 2;
    expect(xepDuoc(ph, la('do', 3))).toBe(true);
  });

  it('lá cùng số với dây hiện tại thì KHÔNG xếp được (trùng lá)', () => {
    const ph = phaoHoaRong();
    ph.do = 2;
    expect(xepDuoc(ph, la('do', 2))).toBe(false);
  });

  it('dây màu này không ảnh hưởng màu kia', () => {
    const ph = phaoHoaRong();
    ph.do = 4;
    expect(xepDuoc(ph, la('vang', 1))).toBe(true);
    expect(xepDuoc(ph, la('vang', 5))).toBe(false);
  });
});

describe('tinhDiem', () => {
  it('dây trống hết thì 0 điểm', () => {
    expect(tinhDiem(phaoHoaRong())).toBe(0);
  });

  it('cộng tổng cả 5 dây', () => {
    expect(tinhDiem({ do: 5, vang: 3, xanhLa: 0, xanhDuong: 1, trang: 2 })).toBe(11);
  });

  it('đủ 5 dây tới 5 thì 25 điểm', () => {
    expect(tinhDiem({ do: 5, vang: 5, xanhLa: 5, xanhDuong: 5, trang: 5 })).toBe(25);
  });
});

describe('danhHieuTheoDiem', () => {
  it('đúng sáu bậc', () => {
    expect(danhHieuTheoDiem(0)).toContain('Kinh hoàng');
    expect(danhHieuTheoDiem(5)).toContain('Kinh hoàng');
    expect(danhHieuTheoDiem(6)).toContain('Xoàng');
    expect(danhHieuTheoDiem(10)).toContain('Xoàng');
    expect(danhHieuTheoDiem(11)).toContain('Tàm tạm');
    expect(danhHieuTheoDiem(15)).toContain('Tàm tạm');
    expect(danhHieuTheoDiem(16)).toContain('Hay');
    expect(danhHieuTheoDiem(20)).toContain('Hay');
    expect(danhHieuTheoDiem(21)).toContain('Tuyệt vời');
    expect(danhHieuTheoDiem(24)).toContain('Tuyệt vời');
    expect(danhHieuTheoDiem(25)).toContain('HOÀN HẢO');
  });
});

describe('ghiChuMoi', () => {
  it('trắng trơn', () => {
    expect(ghiChuMoi()).toEqual({ mauDung: null, soDung: null, mauLoai: [], soLoai: [] });
  });

  it('mỗi lần gọi là một object MỚI — không dùng chung tham chiếu', () => {
    const a = ghiChuMoi();
    const b = ghiChuMoi();
    a.mauLoai.push('do');
    expect(b.mauLoai).toEqual([]);
  });
});

describe('nhanLa', () => {
  it('ghép tên màu tiếng Việt với số', () => {
    expect(nhanLa({ id: 0, mau: 'do', so: 3 })).toBe('Đỏ 3');
    expect(nhanLa({ id: 1, mau: 'xanhDuong', so: 5 })).toBe('Xanh dương 5');
  });
});

/** Dựng tay bài từ mô tả ngắn kiểu 'do3' — cho test đọc như hình vẽ. */
function tay(...moTa: string[]): La[] {
  return moTa.map((s, i) => {
    const so = Number(s.slice(-1));
    return { id: i, mau: s.slice(0, -1) as MauLa, so };
  });
}

function ghiChuTrang(n: number): GhiChu[] {
  return Array.from({ length: n }, () => ghiChuMoi());
}

describe('apDungManhMoi — manh mối MÀU', () => {
  const t = tay('do3', 'xanhDuong1', 'do1', 'vang2');

  it('ghi mauDung cho lá khớp', () => {
    const { ghiChu } = apDungManhMoi(t, ghiChuTrang(4), 'mau', 'do');
    expect(ghiChu[0].mauDung).toBe('do');
    expect(ghiChu[2].mauDung).toBe('do');
  });

  it('ghi mauLoai cho lá KHÔNG khớp — đây là phần "nhớ hộ"', () => {
    const { ghiChu } = apDungManhMoi(t, ghiChuTrang(4), 'mau', 'do');
    expect(ghiChu[1].mauDung).toBeNull();
    expect(ghiChu[1].mauLoai).toEqual(['do']);
    expect(ghiChu[3].mauLoai).toEqual(['do']);
  });

  it('trả đúng danh sách vị trí khớp', () => {
    const { viTriKhop } = apDungManhMoi(t, ghiChuTrang(4), 'mau', 'do');
    expect(viTriKhop).toEqual([0, 2]);
  });

  it('KHÔNG đụng tới soDung / soLoai', () => {
    const { ghiChu } = apDungManhMoi(t, ghiChuTrang(4), 'mau', 'do');
    ghiChu.forEach((g) => {
      expect(g.soDung).toBeNull();
      expect(g.soLoai).toEqual([]);
    });
  });

  it('không trỏ vào lá nào thì viTriKhop rỗng, nhưng vẫn ghi phủ định', () => {
    const { ghiChu, viTriKhop } = apDungManhMoi(t, ghiChuTrang(4), 'mau', 'trang');
    expect(viTriKhop).toEqual([]);
    ghiChu.forEach((g) => expect(g.mauLoai).toEqual(['trang']));
  });
});

describe('apDungManhMoi — manh mối SỐ', () => {
  const t = tay('do3', 'xanhDuong1', 'do1', 'vang2');

  it('ghi soDung cho lá khớp và soLoai cho lá không khớp', () => {
    const { ghiChu, viTriKhop } = apDungManhMoi(t, ghiChuTrang(4), 'so', 1);
    expect(viTriKhop).toEqual([1, 2]);
    expect(ghiChu[1].soDung).toBe(1);
    expect(ghiChu[2].soDung).toBe(1);
    expect(ghiChu[0].soLoai).toEqual([1]);
    expect(ghiChu[3].soLoai).toEqual([1]);
  });
});

describe('apDungManhMoi — tích luỹ qua nhiều lần', () => {
  const t = tay('do3', 'xanhDuong1', 'do1', 'vang2');

  it('hai manh mối liên tiếp cộng dồn, không ghi đè nhau', () => {
    const b1 = apDungManhMoi(t, ghiChuTrang(4), 'mau', 'do').ghiChu;
    const b2 = apDungManhMoi(t, b1, 'so', 3).ghiChu;
    // Lá 0 là Đỏ 3 → biết cả màu lẫn số.
    expect(b2[0].mauDung).toBe('do');
    expect(b2[0].soDung).toBe(3);
    // Lá 2 là Đỏ 1 → biết màu, và biết KHÔNG phải số 3.
    expect(b2[2].mauDung).toBe('do');
    expect(b2[2].soLoai).toEqual([3]);
  });

  it('cùng một manh mối lặp lại KHÔNG ghi trùng vào mauLoai', () => {
    const b1 = apDungManhMoi(t, ghiChuTrang(4), 'mau', 'trang').ghiChu;
    const b2 = apDungManhMoi(t, b1, 'mau', 'trang').ghiChu;
    expect(b2[0].mauLoai).toEqual(['trang']);
  });
});

describe('apDungManhMoi — TÍNH THUẦN', () => {
  it('KHÔNG sửa mảng ghi chú truyền vào', () => {
    const t = tay('do3', 'vang2');
    const goc = ghiChuTrang(2);
    apDungManhMoi(t, goc, 'mau', 'do');
    expect(goc[0].mauDung).toBeNull();
    expect(goc[1].mauLoai).toEqual([]);
  });

  it('KHÔNG dùng chung mảng con với ghi chú cũ', () => {
    const t = tay('do3', 'vang2');
    const goc = ghiChuTrang(2);
    const { ghiChu } = apDungManhMoi(t, goc, 'mau', 'do');
    ghiChu[1].mauLoai.push('vang');
    expect(goc[1].mauLoai).toEqual([]);
  });
});

describe('hanhDongKhaDung — bất biến chống treo ván (spec §1.5b)', () => {
  /** State tối thiểu chỉ để gọi hanhDongKhaDung. */
  function stateThu(sua: Partial<HanabiState> = {}): HanabiState {
    return {
      roomCode: 'T',
      players: [
        { id: 'a', name: 'An', color: '#f00', tay: tay('do3', 'vang2'), ghiChu: ghiChuTrang(2) },
        { id: 'b', name: 'Bình', color: '#0f0', tay: tay('do1', 'trang5'), ghiChu: ghiChuTrang(2) },
      ],
      bo: [],
      phaoHoa: phaoHoaRong(),
      baiThai: [],
      xuManhMoi: 8,
      cauChiDaChay: 0,
      luot: 0,
      luotCuoiConLai: null,
      ketQua: null,
      logs: [],
      ...sua,
    };
  }

  it('đủ 8 xu: KHÔNG có "bo", nhưng có "danh" và "manhMoi"', () => {
    const ds = hanhDongKhaDung(stateThu({ xuManhMoi: 8 }));
    expect(ds.some((h) => h.type === 'bo')).toBe(false);
    expect(ds.some((h) => h.type === 'danh')).toBe(true);
    expect(ds.some((h) => h.type === 'manhMoi')).toBe(true);
  });

  it('hết xu: KHÔNG có "manhMoi", nhưng có "danh" và "bo"', () => {
    const ds = hanhDongKhaDung(stateThu({ xuManhMoi: 0 }));
    expect(ds.some((h) => h.type === 'manhMoi')).toBe(false);
    expect(ds.some((h) => h.type === 'bo')).toBe(true);
  });

  it('mọi mức xu 0..8 đều còn ít nhất một hành động — KHÔNG BAO GIỜ bí nước', () => {
    for (let xu = 0; xu <= 8; xu++) {
      expect(hanhDongKhaDung(stateThu({ xuManhMoi: xu })).length).toBeGreaterThan(0);
    }
  });

  it('KHÔNG bao giờ đề nghị tự cho mình manh mối', () => {
    const ds = hanhDongKhaDung(stateThu());
    ds.filter((h) => h.type === 'manhMoi').forEach((h) => expect(h.toiId).not.toBe('a'));
  });

  it('chỉ đề nghị manh mối trỏ vào ≥1 lá', () => {
    const ds = hanhDongKhaDung(stateThu());
    // Bình cầm Đỏ 1 và Trắng 5 → chỉ có 'do', 'trang', 1, 5 là hợp lệ.
    const giaTri = ds.filter((h) => h.type === 'manhMoi').map((h) => h.giaTri);
    expect(giaTri).not.toContain('vang');
    expect(giaTri).not.toContain(3);
  });

  it('ván đã kết thúc thì không còn hành động nào', () => {
    const s = stateThu({ ketQua: { lyDo: 'het_bai', diem: 0, danhHieu: 'x' } });
    expect(hanhDongKhaDung(s)).toEqual([]);
  });
});
