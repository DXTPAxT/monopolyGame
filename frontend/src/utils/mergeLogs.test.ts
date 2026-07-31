import { describe, it, expect } from 'vitest';
import { mergeLogs } from './mergeLogs';

describe('mergeLogs', () => {
  it('logsFrom = 0 → thay toàn bộ (bản đầy đủ từ server)', () => {
    expect(mergeLogs(['cũ'], ['a', 'b'], 0)).toEqual(['a', 'b']);
  });

  it('không có logsFrom → thay toàn bộ (server đời cũ)', () => {
    expect(mergeLogs(['cũ'], ['a', 'b'], undefined)).toEqual(['a', 'b']);
  });

  it('nối đúng phần mới vào đuôi', () => {
    expect(mergeLogs(['a', 'b'], ['c', 'd'], 2)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('logsFrom lùi lại thì cắt bớt rồi nối (client đang thừa)', () => {
    // Client có 4 dòng, server bảo "phần mới bắt đầu từ chỉ số 2"
    expect(mergeLogs(['a', 'b', 'x', 'y'], ['c', 'd'], 2)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('không lặp dòng khi nhận lại cùng một gói', () => {
    const once = mergeLogs(['a', 'b'], ['c'], 2);
    const twice = mergeLogs(once, ['c'], 2);
    expect(twice).toEqual(['a', 'b', 'c']);
  });

  it('logsFrom vượt quá độ dài hiện có → nối vào đuôi, không tạo lỗ hổng undefined', () => {
    const out = mergeLogs(['a'], ['z'], 5);
    expect(out).toEqual(['a', 'z']);
    expect(out.every((l) => typeof l === 'string')).toBe(true);
  });

  it('gói rỗng thì giữ nguyên', () => {
    expect(mergeLogs(['a', 'b'], [], 2)).toEqual(['a', 'b']);
  });
});
