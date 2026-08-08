import { describe, it, expect } from 'vitest';
import {
  LE, KHOANG_CACH, ganTrongKhoang, chonPhia, tinhViTriThe, tinhDuongChi,
} from './viTri';
import type { HinhChuNhat } from './types';

const MAN_W = 1000;
const MAN_H = 800;
const THE_W = 320;
const THE_H = 180;

function hcn(x: number, y: number, w = 100, h = 40): HinhChuNhat {
  return { x, y, width: w, height: h };
}

describe('ganTrongKhoang', () => {
  it('giữ nguyên khi đã nằm trong khoảng', () => {
    expect(ganTrongKhoang(50, 0, 100)).toBe(50);
  });
  it('kéo về cận dưới', () => {
    expect(ganTrongKhoang(-20, 0, 100)).toBe(0);
  });
  it('kéo về cận trên', () => {
    expect(ganTrongKhoang(200, 0, 100)).toBe(100);
  });
  it('khoảng rỗng (max < min) thì trả min, KHÔNG trả NaN', () => {
    expect(ganTrongKhoang(50, 100, 0)).toBe(100);
  });
});

describe('chonPhia', () => {
  it('mục tiêu ở trên cao → đặt thẻ BÊN DƯỚI', () => {
    expect(chonPhia(hcn(400, 50), THE_W, THE_H, MAN_W, MAN_H)).toBe('duoi');
  });

  it('mục tiêu sát đáy → đặt thẻ BÊN TRÊN', () => {
    expect(chonPhia(hcn(400, 760), THE_W, THE_H, MAN_W, MAN_H)).toBe('tren');
  });

  it('mục tiêu cao gần hết màn, còn chỗ bên phải → đặt BÊN PHẢI', () => {
    // cao 780 nên trên/dưới đều không đủ 180+16+8; bên phải còn 1000-(100+100)=800
    expect(chonPhia(hcn(100, 10, 100, 780), THE_W, THE_H, MAN_W, MAN_H)).toBe('phai');
  });

  it('mục tiêu cao gần hết màn và nằm sát phải → đặt BÊN TRÁI', () => {
    expect(chonPhia(hcn(600, 10, 380, 780), THE_W, THE_H, MAN_W, MAN_H)).toBe('trai');
  });

  it('mục tiêu phủ kín màn hình thì vẫn trả về một phía hợp lệ', () => {
    const p = chonPhia(hcn(0, 0, MAN_W, MAN_H), THE_W, THE_H, MAN_W, MAN_H);
    expect(['tren', 'duoi', 'trai', 'phai']).toContain(p);
  });
});

describe('tinhViTriThe — KHÔNG BAO GIỜ tràn ra ngoài màn hình', () => {
  const cacViTri: HinhChuNhat[] = [
    hcn(0, 0), hcn(950, 0), hcn(0, 770), hcn(950, 770),
    hcn(500, 400), hcn(-50, -50), hcn(990, 790),
    hcn(0, 0, MAN_W, MAN_H), hcn(400, 50, 10, 10),
  ];

  cacViTri.forEach((muc, i) => {
    it(`vị trí #${i} nằm trọn trong màn hình`, () => {
      const v = tinhViTriThe(muc, THE_W, THE_H, MAN_W, MAN_H);
      expect(v.left).toBeGreaterThanOrEqual(LE);
      expect(v.top).toBeGreaterThanOrEqual(LE);
      expect(v.left + THE_W).toBeLessThanOrEqual(MAN_W - LE);
      expect(v.top + THE_H).toBeLessThanOrEqual(MAN_H - LE);
      expect(Number.isNaN(v.top)).toBe(false);
      expect(Number.isNaN(v.left)).toBe(false);
    });
  });

  it('đặt bên dưới thì thẻ nằm dưới mục tiêu đúng khoảng cách', () => {
    const muc = hcn(400, 50);
    const v = tinhViTriThe(muc, THE_W, THE_H, MAN_W, MAN_H);
    expect(v.phia).toBe('duoi');
    expect(v.top).toBe(muc.y + muc.height + KHOANG_CACH);
  });

  it('thẻ được canh giữa theo mục tiêu khi còn đủ chỗ', () => {
    const muc = hcn(400, 50);
    const v = tinhViTriThe(muc, THE_W, THE_H, MAN_W, MAN_H);
    expect(v.left).toBe(muc.x + muc.width / 2 - THE_W / 2);
  });

  it('màn hình hẹp hơn cả thẻ thì vẫn không sinh giá trị âm', () => {
    const v = tinhViTriThe(hcn(10, 10), THE_W, THE_H, 200, 300);
    expect(v.left).toBeGreaterThanOrEqual(0);
    expect(v.top).toBeGreaterThanOrEqual(0);
  });
});

describe('tinhDuongChi — nối đúng mép theo phía đã chọn', () => {
  it('phía dưới: đi từ mép TRÊN của thẻ tới mép DƯỚI của mục tiêu', () => {
    const muc = hcn(400, 50);
    const v = tinhViTriThe(muc, THE_W, THE_H, MAN_W, MAN_H);
    const d = tinhDuongChi(muc, v, THE_W, THE_H);
    expect(d.y1).toBe(v.top);
    expect(d.y2).toBe(muc.y + muc.height);
    expect(d.x2).toBe(muc.x + muc.width / 2);
  });

  it('phía trên: đi từ mép DƯỚI của thẻ tới mép TRÊN của mục tiêu', () => {
    const muc = hcn(400, 760);
    const v = tinhViTriThe(muc, THE_W, THE_H, MAN_W, MAN_H);
    const d = tinhDuongChi(muc, v, THE_W, THE_H);
    expect(d.y1).toBe(v.top + THE_H);
    expect(d.y2).toBe(muc.y);
  });

  it('phía phải: đi từ mép TRÁI của thẻ tới mép PHẢI của mục tiêu', () => {
    const muc = hcn(100, 10, 100, 780);
    const v = tinhViTriThe(muc, THE_W, THE_H, MAN_W, MAN_H);
    const d = tinhDuongChi(muc, v, THE_W, THE_H);
    expect(v.phia).toBe('phai');
    expect(d.x1).toBe(v.left);
    expect(d.x2).toBe(muc.x + muc.width);
  });

  it('không sinh NaN ở bất kỳ phía nào', () => {
    [hcn(0, 0), hcn(950, 770), hcn(500, 400), hcn(100, 10, 100, 780)].forEach((muc) => {
      const v = tinhViTriThe(muc, THE_W, THE_H, MAN_W, MAN_H);
      const d = tinhDuongChi(muc, v, THE_W, THE_H);
      [d.x1, d.y1, d.x2, d.y2].forEach((n) => expect(Number.isNaN(n)).toBe(false));
    });
  });
});
