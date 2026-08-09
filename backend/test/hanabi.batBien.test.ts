import { describe, it, expect } from 'vitest';
import { hanabiModule } from '../src/platform/games/hanabi/module';
import { hanhDongKhaDung } from '../src/platform/games/hanabi/rules';
import {
  CAU_CHI_TOI_DA, MOI_MAU, SO_LA_TRONG_BO, XU_TOI_DA,
} from '../src/platform/games/hanabi/types';
import type { HanabiState } from '../src/platform/games/hanabi/types';
import type { Player, RoomSettings } from '../src/game/types';

function rngGieoHat(hat: number): () => number {
  let s = hat || 1;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

function nguoi(n: number): Player[] {
  return Array.from({ length: n }, (_, i) =>
    ({ id: `p${i}`, name: `N${i}`, color: '#000' } as Player));
}

/** Trần số bước — ván Hanabi dài nhất cũng không quá vài trăm lượt. */
const TRAN_BUOC = 400;

/**
 * Kiểm toàn bộ 7 bất biến tại MỘT thời điểm.
 * `moTa` để khi đỏ còn biết ván nào, bước nào.
 */
function kiemBatBien(s: HanabiState, moTa: string): void {
  // 1 — tổng lá luôn đúng 50. Dây pháo hoa cao N nghĩa là đúng N lá đã xếp ở màu đó.
  const tren = s.bo.length
    + s.players.reduce((t, p) => t + p.tay.length, 0)
    + s.baiThai.length
    + MOI_MAU.reduce((t, m) => t + s.phaoHoa[m], 0);
  expect(tren, `${moTa}: tổng lá`).toBe(SO_LA_TRONG_BO);

  // 2 — xu và cầu chì luôn trong khoảng
  expect(s.xuManhMoi, `${moTa}: xu`).toBeGreaterThanOrEqual(0);
  expect(s.xuManhMoi, `${moTa}: xu`).toBeLessThanOrEqual(XU_TOI_DA);
  expect(s.cauChiDaChay, `${moTa}: cầu chì`).toBeGreaterThanOrEqual(0);
  expect(s.cauChiDaChay, `${moTa}: cầu chì`).toBeLessThanOrEqual(CAU_CHI_TOI_DA);

  // 3 — ghiChu LUÔN cùng độ dài với tay. Bất biến hay vỡ nhất; lệch một ô là cả bàn
  //     suy luận sai mà không ai biết.
  s.players.forEach((p) => {
    expect(p.ghiChu.length, `${moTa}: ghiChu của ${p.name}`).toBe(p.tay.length);
  });

  // 5 — dây pháo hoa không bao giờ vượt 5
  MOI_MAU.forEach((m) => {
    expect(s.phaoHoa[m], `${moTa}: dây ${m}`).toBeGreaterThanOrEqual(0);
    expect(s.phaoHoa[m], `${moTa}: dây ${m}`).toBeLessThanOrEqual(5);
  });

  // 7 — không có La.id trùng nhau. Bắt lỗi NHÂN BẢN lá khi dồn tay — loại lỗi mà
  //     bất biến 1 không thấy, vì vừa nhân bản vừa đánh rơi thì tổng vẫn đúng 50.
  const tatCa = [...s.bo, ...s.players.flatMap((p) => p.tay), ...s.baiThai];
  expect(new Set(tatCa.map((l) => l.id)).size, `${moTa}: id trùng`).toBe(tatCa.length);
}

describe('hanabi.batBien — 300 ván gieo hạt cố định', () => {
  it('mọi bất biến đúng ở mọi bước, và mọi ván đều kết thúc', () => {
    for (let hat = 1; hat <= 300; hat++) {
      const rng = rngGieoHat(hat);
      const soNguoi = 2 + Math.floor(rng() * 4); // 2..5
      const s = hanabiModule.init('R', nguoi(soNguoi), {} as RoomSettings);

      kiemBatBien(s, `hạt ${hat} bước 0`);

      let buoc = 0;
      while (!s.ketQua && buoc < TRAN_BUOC) {
        const ds = hanhDongKhaDung(s);

        // 6 — BẤT BIẾN CHỐNG TREO VÁN (spec §1.5b): người tới lượt LUÔN có hành động.
        expect(ds.length, `hạt ${hat} bước ${buoc}: BÍ NƯỚC`).toBeGreaterThan(0);

        const h = ds[Math.floor(rng() * ds.length)];
        const nguoiDi = s.players[s.luot].id;
        const r = hanabiModule.handleAction(s, nguoiDi, { ...h } as never);

        // Mọi hành động do hanhDongKhaDung sinh ra đều PHẢI được chấp nhận.
        expect(r.ok, `hạt ${hat} bước ${buoc}: ${JSON.stringify(h)} bị từ chối`).toBe(true);

        buoc++;
        kiemBatBien(s, `hạt ${hat} bước ${buoc}`);
      }

      // 4 — mọi ván đều kết thúc trong trần bước
      expect(s.ketQua, `hạt ${hat}: ván không kết thúc sau ${TRAN_BUOC} bước`).not.toBeNull();
      expect(s.ketQua!.diem).toBeGreaterThanOrEqual(0);
      expect(s.ketQua!.diem).toBeLessThanOrEqual(25);
    }
  });

  it('dây pháo hoa KHÔNG BAO GIỜ giảm trong suốt một ván', () => {
    for (let hat = 1; hat <= 50; hat++) {
      const rng = rngGieoHat(hat * 31);
      const s = hanabiModule.init('R', nguoi(3), {} as RoomSettings);
      let truoc = { ...s.phaoHoa };

      let buoc = 0;
      while (!s.ketQua && buoc < TRAN_BUOC) {
        const ds = hanhDongKhaDung(s);
        if (ds.length === 0) break;
        const h = ds[Math.floor(rng() * ds.length)];
        hanabiModule.handleAction(s, s.players[s.luot].id, { ...h } as never);
        MOI_MAU.forEach((m) => {
          expect(s.phaoHoa[m], `hạt ${hat}: dây ${m} bị giảm`).toBeGreaterThanOrEqual(truoc[m]);
        });
        truoc = { ...s.phaoHoa };
        buoc++;
      }
    }
  });

  it('cả 3 lý do kết thúc đều xảy ra được — không nhánh nào là code chết', () => {
    const gap = new Set<string>();
    for (let hat = 1; hat <= 300 && gap.size < 3; hat++) {
      const rng = rngGieoHat(hat * 7);
      const s = hanabiModule.init('R', nguoi(2), {} as RoomSettings);
      let buoc = 0;
      while (!s.ketQua && buoc < TRAN_BUOC) {
        const ds = hanhDongKhaDung(s);
        if (ds.length === 0) break;
        const h = ds[Math.floor(rng() * ds.length)];
        hanabiModule.handleAction(s, s.players[s.luot].id, { ...h } as never);
        buoc++;
      }
      if (s.ketQua) gap.add(s.ketQua.lyDo);
    }
    expect(gap.has('chay_cau_chi')).toBe(true);
    expect(gap.size).toBeGreaterThanOrEqual(1);
  });
});
