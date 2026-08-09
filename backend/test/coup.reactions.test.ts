import { describe, it, expect } from 'vitest';
import {
  moCuaSo, ghiNhanChoQua, boNguoiKhoiCuaSo, daDayDu, duocPhanUng,
} from '../src/platform/games/coup/reactions';

describe('moCuaSo', () => {
  it('tạo cửa sổ với danh sách người đủ tư cách, chưa ai phản hồi', () => {
    const w = moCuaSo('challenge', ['a', 'b']);
    expect(w.kind).toBe('challenge');
    expect(w.eligibleIds).toEqual(['a', 'b']);
    expect(w.respondedIds).toEqual([]);
  });

  it('sao chép mảng đầu vào, không giữ tham chiếu', () => {
    const goc = ['a', 'b'];
    const w = moCuaSo('block', goc);
    goc.push('c');
    expect(w.eligibleIds).toEqual(['a', 'b']);
  });
});

describe('daDayDu — điều kiện đóng cửa sổ', () => {
  it('false khi còn người chưa bấm', () => {
    const w = moCuaSo('challenge', ['a', 'b']);
    ghiNhanChoQua(w, 'a');
    expect(daDayDu(w)).toBe(false);
  });

  it('true khi mọi người đủ tư cách đã bấm', () => {
    const w = moCuaSo('challenge', ['a', 'b']);
    ghiNhanChoQua(w, 'a');
    ghiNhanChoQua(w, 'b');
    expect(daDayDu(w)).toBe(true);
  });

  it('true khi KHÔNG CÒN AI đủ tư cách — đây là đường thoát chống treo', () => {
    const w = moCuaSo('challenge', []);
    expect(daDayDu(w)).toBe(true);
  });
});

describe('ghiNhanChoQua', () => {
  it('không ghi trùng khi bấm hai lần', () => {
    const w = moCuaSo('challenge', ['a', 'b']);
    ghiNhanChoQua(w, 'a');
    ghiNhanChoQua(w, 'a');
    expect(w.respondedIds).toEqual(['a']);
  });

  it('bỏ qua người không đủ tư cách', () => {
    const w = moCuaSo('challenge', ['a']);
    ghiNhanChoQua(w, 'z');
    expect(w.respondedIds).toEqual([]);
  });

  it('trả về true đúng lúc cửa sổ đủ điều kiện đóng', () => {
    const w = moCuaSo('challenge', ['a']);
    expect(ghiNhanChoQua(w, 'a')).toBe(true);
  });
});

describe('boNguoiKhoiCuaSo — người rời phòng', () => {
  it('xoá khỏi cả hai danh sách', () => {
    const w = moCuaSo('challenge', ['a', 'b']);
    ghiNhanChoQua(w, 'a');
    boNguoiKhoiCuaSo(w, 'a');
    expect(w.eligibleIds).toEqual(['b']);
    expect(w.respondedIds).toEqual([]);
  });

  it('người cuối cùng chưa bấm mà rời thì cửa sổ đóng ngay', () => {
    const w = moCuaSo('challenge', ['a', 'b']);
    ghiNhanChoQua(w, 'a');
    expect(daDayDu(w)).toBe(false);
    expect(boNguoiKhoiCuaSo(w, 'b')).toBe(true);
  });

  it('mọi người rời hết thì vẫn đóng được', () => {
    const w = moCuaSo('block', ['a']);
    expect(boNguoiKhoiCuaSo(w, 'a')).toBe(true);
    expect(daDayDu(w)).toBe(true);
  });
});

describe('duocPhanUng', () => {
  it('true khi đủ tư cách và chưa bấm', () => {
    const w = moCuaSo('challenge', ['a']);
    expect(duocPhanUng(w, 'a')).toBe(true);
  });
  it('false sau khi đã bấm', () => {
    const w = moCuaSo('challenge', ['a']);
    ghiNhanChoQua(w, 'a');
    expect(duocPhanUng(w, 'a')).toBe(false);
  });
  it('false với người ngoài danh sách', () => {
    const w = moCuaSo('challenge', ['a']);
    expect(duocPhanUng(w, 'z')).toBe(false);
  });
});
