import { describe, it, expect } from 'vitest';
import { danh, boLa, manhMoi } from '../src/platform/games/hanabi/engine';
import { ghiChuMoi, phaoHoaRong } from '../src/platform/games/hanabi/rules';
import type {
  GhiChu, HanabiState, La, MauLa,
} from '../src/platform/games/hanabi/types';

function tay(...moTa: string[]): La[] {
  return moTa.map((s, i) => ({
    id: i, mau: s.slice(0, -1) as MauLa, so: Number(s.slice(-1)),
  }));
}
function ghiChuTrang(n: number): GhiChu[] {
  return Array.from({ length: n }, () => ghiChuMoi());
}

/**
 * Ván tự gán thẳng state — KHÔNG đi qua `init`, để test tất định (bài học #2).
 * Mặc định: An cầm Đỏ3/Vàng2/Đỏ1, Bình cầm Đỏ1/Trắng5/XanhLá2, bộ bài còn 2 lá.
 */
function van(sua: Partial<HanabiState> = {}): HanabiState {
  return {
    roomCode: 'TEST',
    players: [
      { id: 'a', name: 'An', color: '#f00', tay: tay('do3', 'vang2', 'do1'), ghiChu: ghiChuTrang(3) },
      { id: 'b', name: 'Bình', color: '#0f0', tay: tay('do1', 'trang5', 'xanhLa2'), ghiChu: ghiChuTrang(3) },
    ],
    bo: tay('vang4', 'xanhDuong3'),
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

describe('guard chung', () => {
  it('không phải lượt thì báo lỗi', () => {
    const r = danh(van(), 'b', 0);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Không phải lượt của bạn!');
  });

  it('ván đã kết thúc thì báo lỗi', () => {
    const s = van({ ketQua: { lyDo: 'het_bai', diem: 3, danhHieu: 'x' } });
    const r = danh(s, 'a', 0);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Ván đã kết thúc.');
  });

  it('vị trí lá ngoài khoảng thì báo lỗi', () => {
    const r = danh(van(), 'a', 9);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Vị trí lá không hợp lệ.');
  });

  it('vị trí lá âm thì báo lỗi', () => {
    const r = danh(van(), 'a', -1);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Vị trí lá không hợp lệ.');
  });
});

describe('danh', () => {
  it('lá 1 lên dây trống thì XẾP ĐƯỢC', () => {
    const s = van();
    const r = danh(s, 'a', 2); // Đỏ 1
    expect(r.ok).toBe(true);
    expect(s.phaoHoa.do).toBe(1);
    expect(s.baiThai).toHaveLength(0);
    expect(s.cauChiDaChay).toBe(0);
  });

  it('lá sai thì vào bãi thải và CHÁY 1 cầu chì', () => {
    const s = van();
    danh(s, 'a', 0); // Đỏ 3 lên dây trống → hỏng
    expect(s.phaoHoa.do).toBe(0);
    expect(s.baiThai).toHaveLength(1);
    expect(s.cauChiDaChay).toBe(1);
  });

  it('hoàn thành dây tới số 5 thì HỒI 1 xu', () => {
    const s = van({ xuManhMoi: 3, phaoHoa: { ...phaoHoaRong(), trang: 4 } });
    s.players[0].tay = tay('trang5');
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'a', 0);
    expect(s.phaoHoa.trang).toBe(5);
    expect(s.xuManhMoi).toBe(4);
  });

  it('hoàn thành dây khi ĐANG ĐỦ 8 xu thì KHÔNG hồi thêm', () => {
    const s = van({ xuManhMoi: 8, phaoHoa: { ...phaoHoaRong(), trang: 4 } });
    s.players[0].tay = tay('trang5');
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'a', 0);
    expect(s.xuManhMoi).toBe(8);
    // Và log KHÔNG được nói dối là đã hồi xu.
    expect(s.logs.join('\n')).not.toContain('Hồi 1 xu');
  });

  it('rút lá thay thế vào CUỐI tay, và ghi chú của nó trắng trơn', () => {
    const s = van();
    danh(s, 'a', 0);
    expect(s.players[0].tay).toHaveLength(3);
    expect(s.players[0].tay[2].mau).toBe('xanhDuong'); // lá cuối bộ được pop trước
    expect(s.players[0].ghiChu[2]).toEqual(ghiChuMoi());
  });

  it('XOÁ ghi chú CÙNG NHỊP với lá — không được lệch ô', () => {
    const s = van();
    // Đánh dấu ghi chú ô 0 để nhận ra nếu nó không bị xoá.
    s.players[0].ghiChu[0].mauDung = 'do';
    danh(s, 'a', 0);
    // Ô 0 giờ là lá cũ ở ô 1 (Vàng 2) — ghi chú phải trắng, không còn 'do'.
    expect(s.players[0].ghiChu[0].mauDung).toBeNull();
  });

  it('chuyển lượt sang người kế', () => {
    const s = van();
    danh(s, 'a', 2);
    expect(s.luot).toBe(1);
  });
});

describe('boLa', () => {
  it('lá vào bãi thải và HỒI 1 xu', () => {
    const s = van({ xuManhMoi: 3 });
    const r = boLa(s, 'a', 0);
    expect(r.ok).toBe(true);
    expect(s.baiThai).toHaveLength(1);
    expect(s.xuManhMoi).toBe(4);
  });

  it('ĐANG ĐỦ 8 xu thì bị từ chối', () => {
    const s = van({ xuManhMoi: 8 });
    const r = boLa(s, 'a', 0);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Đang đủ 8 xu manh mối — không bỏ bài lúc này được.');
  });

  it('bị từ chối thì KHÔNG được động vào tay bài', () => {
    const s = van({ xuManhMoi: 8 });
    boLa(s, 'a', 0);
    expect(s.players[0].tay).toHaveLength(3);
    expect(s.baiThai).toHaveLength(0);
  });

  it('KHÔNG cháy cầu chì', () => {
    const s = van({ xuManhMoi: 0 });
    boLa(s, 'a', 0);
    expect(s.cauChiDaChay).toBe(0);
  });
});

describe('manhMoi', () => {
  it('trừ 1 xu và ghi chú vào tay người nhận', () => {
    const s = van({ xuManhMoi: 5 });
    const r = manhMoi(s, 'a', 'b', 'mau', 'do');
    expect(r.ok).toBe(true);
    expect(s.xuManhMoi).toBe(4);
    expect(s.players[1].ghiChu[0].mauDung).toBe('do');
    expect(s.players[1].ghiChu[1].mauLoai).toEqual(['do']);
  });

  it('KHÔNG đụng tay bài của ai', () => {
    const s = van();
    manhMoi(s, 'a', 'b', 'so', 5);
    expect(s.players[0].tay).toHaveLength(3);
    expect(s.players[1].tay).toHaveLength(3);
    expect(s.bo).toHaveLength(2);
  });

  it('hết xu thì bị từ chối', () => {
    const s = van({ xuManhMoi: 0 });
    const r = manhMoi(s, 'a', 'b', 'mau', 'do');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Hết xu manh mối rồi — hãy đánh hoặc bỏ một lá.');
  });

  it('tự cho mình manh mối thì bị từ chối', () => {
    const r = manhMoi(van(), 'a', 'a', 'mau', 'do');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Không thể tự cho mình manh mối.');
  });

  it('người nhận không tồn tại thì bị từ chối', () => {
    const r = manhMoi(van(), 'a', 'nguoi-la', 'mau', 'do');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Không tìm thấy người chơi này.');
  });

  it('manh mối trỏ vào 0 lá thì bị từ chối', () => {
    const r = manhMoi(van(), 'a', 'b', 'mau', 'vang'); // Bình không có lá vàng nào
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Manh mối phải chỉ vào ít nhất một lá.');
  });

  it('⚠️ manh mối trỏ vào 0 lá thì KHÔNG được trừ xu', () => {
    const s = van({ xuManhMoi: 5 });
    manhMoi(s, 'a', 'b', 'mau', 'vang');
    expect(s.xuManhMoi).toBe(5);
  });

  it('⚠️ manh mối trỏ vào 0 lá thì KHÔNG được ghi phủ định', () => {
    const s = van({ xuManhMoi: 5 });
    manhMoi(s, 'a', 'b', 'mau', 'vang');
    s.players[1].ghiChu.forEach((g) => expect(g.mauLoai).toEqual([]));
  });

  it('chuyển lượt sang người kế', () => {
    const s = van();
    manhMoi(s, 'a', 'b', 'mau', 'do');
    expect(s.luot).toBe(1);
  });
});
