import { describe, it, expect } from 'vitest';
import { diChuyen } from '../src/platform/games/coganh/engine';
import { banKhoiDau, bamThe, demQuan, tinhGoiY } from '../src/platform/games/coganh/rules';
import { TRAN_SO_NUOC } from '../src/platform/games/coganh/types';
import type { CoGanhState } from '../src/platform/games/coganh/types';

/**
 * RNG gieo hạt (LCG) — tất định, nên test này KHÔNG BAO GIỜ chập chờn.
 * Đây là lý do file này commit được, khác đợt fuzz vứt đi của Đảo Chính.
 */
function taoRng(hat: number): () => number {
  let s = hat >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function vanMoi(): CoGanhState {
  const ban = banKhoiDau();
  return {
    roomCode: 'FUZZ',
    players: [
      { id: 'a', name: 'A', color: '#000', ben: 1 },
      { id: 'b', name: 'B', color: '#fff', ben: 2 },
    ],
    ban, luot: 1, soNuoc: 0, lichSuThe: { [bamThe(ban, 1)]: 1 },
    nuocCuoi: null, ketThuc: null, logs: [],
  };
}

const SO_VAN = 300;

describe('bất biến qua 300 ván ngẫu nhiên', () => {
  it('năm bất biến luôn đúng, và mọi ván đều kết thúc', () => {
    const rng = taoRng(20260809);

    for (let v = 0; v < SO_VAN; v++) {
      const s = vanMoi();
      let buoc = 0;

      while (!s.ketThuc) {
        buoc += 1;
        // Trần cứng chỉ để test không treo nếu bất biến #3 gãy.
        expect(buoc).toBeLessThanOrEqual(TRAN_SO_NUOC + 5);

        // — Bất biến #1: bàn luôn hợp lệ, tổng quân luôn 16 —
        expect(s.ban).toHaveLength(25);
        expect(s.ban.every((q) => q === 0 || q === 1 || q === 2)).toBe(true);
        const q1 = demQuan(s.ban, 1);
        const q2 = demQuan(s.ban, 2);
        expect(q1 + q2).toBe(16);

        // — Bất biến #2 (QUAN TRỌNG NHẤT): người tới lượt LUÔN có nước đi —
        // Đây là chứng minh ở spec §2.8 được kiểm bằng máy.
        const goiY = tinhGoiY(s);
        const oNguon = Object.keys(goiY);
        expect(oNguon.length).toBeGreaterThan(0);

        // — Bất biến #4: quân của người vừa đi không bao giờ giảm —
        const benDi = s.luot;
        const truoc = benDi === 1 ? q1 : q2;

        const tu = Number(oNguon[Math.floor(rng() * oNguon.length)]);
        const cacNuoc = goiY[tu];
        const nuoc = cacNuoc[Math.floor(rng() * cacNuoc.length)];
        const ai = benDi === 1 ? 'a' : 'b';

        const r = diChuyen(s, ai, tu, nuoc.den);
        expect(r.ok).toBe(true);
        expect(demQuan(s.ban, benDi)).toBeGreaterThanOrEqual(truoc);

        // — Bất biến #5: ketThuc một khi đã đặt tính không đổi nữa —
        if (s.ketThuc) {
          const chot = JSON.stringify(s.ketThuc);
          diChuyen(s, ai, tu, nuoc.den); // nước thừa sau khi ván xong
          expect(JSON.stringify(s.ketThuc)).toBe(chot);
        }
      }

      // — Bất biến #3: mọi ván kết thúc trong trần số nước —
      expect(s.ketThuc).not.toBeNull();
      expect(s.soNuoc).toBeLessThanOrEqual(TRAN_SO_NUOC);
    }
  }, 20000);

  it('không ván nào kết thúc bằng "hết nước đi" — lưới an toàn không bao giờ chạm tới', () => {
    // Nếu test này đỏ thì chứng minh ở spec §2.8 SAI, và phải xem lại thứ tự bước 3.
    const rng = taoRng(31415926);

    for (let v = 0; v < SO_VAN; v++) {
      const s = vanMoi();
      while (!s.ketThuc) {
        const goiY = tinhGoiY(s);
        const oNguon = Object.keys(goiY);
        const tu = Number(oNguon[Math.floor(rng() * oNguon.length)]);
        const cacNuoc = goiY[tu];
        const nuoc = cacNuoc[Math.floor(rng() * cacNuoc.length)];
        const ai = s.players.find((p) => p.ben === s.luot)!.id;
        diChuyen(s, ai, tu, nuoc.den);
      }
      expect(s.ketThuc?.lyDo).not.toBe('het_nuoc_di');
    }
  });
});
