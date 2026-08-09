// ============================================================
// Máy trạng thái Cờ Gánh. Mọi hàm MUTATE state tại chỗ (theo quy ước platform).
// Spec: docs/superpowers/specs/2026-08-09-game-coganh-design.md §2.6, §5
// ============================================================

import { ActionResult } from '../../types';
import {
  BenCo, CoGanhPlayer, CoGanhState, LyDoKetThuc, TRAN_SO_NUOC,
} from './types';
import {
  CANH, SO_DIEM, KE, apDungNuoc, bamThe, demQuan, doiBen, tinhGoiY,
} from './rules';

const MO_TA: Record<LyDoKetThuc, string> = {
  het_quan: 'đối phương hết sạch quân',
  het_gio: 'đối phương hết giờ',
  roi_phong: 'đối phương rời phòng',
  het_nuoc_di: 'đối phương không còn nước đi',
  lap_the: 'thế cờ lặp lại lần thứ 3',
  qua_dai: `ván chạm ${TRAN_SO_NUOC} nước`,
};

/** Tên ô kiểu bàn cờ để ghi log: ô 0 → "A1", ô 24 → "E5". */
export function oTen(i: number): string {
  return `${'ABCDE'[i % CANH]}${Math.floor(i / CANH) + 1}`;
}

export function nguoiTheoBen(state: CoGanhState, ben: BenCo): CoGanhPlayer | undefined {
  return state.players.find((p) => p.ben === ben);
}

export function ketThucThang(state: CoGanhState, benThang: BenCo, lyDo: LyDoKetThuc): void {
  const nguoi = nguoiTheoBen(state, benThang);
  if (!nguoi) return;
  state.ketThuc = { loai: 'thang', winnerId: nguoi.id, lyDo };
  state.logs.push(`🏆 ${nguoi.name} thắng — ${MO_TA[lyDo]}.`);
}

export function ketThucHoa(state: CoGanhState, lyDo: LyDoKetThuc): void {
  state.ketThuc = { loai: 'hoa', lyDo };
  state.logs.push(`🤝 Hoà — ${MO_TA[lyDo]}.`);
}

function laChiSoHopLe(i: unknown): boolean {
  return typeof i === 'number' && Number.isInteger(i) && i >= 0 && i < SO_DIEM;
}

export function diChuyen(
  state: CoGanhState, playerId: string, tu: number, den: number,
): ActionResult {
  // Guard 1 — ván đã xong. TỪ CHỐI IM LẶNG: đây là hệ quả độ trễ mạng (bấm đúng lúc
  // đồng hồ vừa hết), không phải người chơi làm sai. Bắn toast đỏ là oan.
  if (state.ketThuc) return { ok: false, error: '' };

  // Guard 2
  const p = state.players.find((x) => x.id === playerId);
  if (!p) return { ok: false, error: 'Bạn không ở trong ván này.' };

  // Guard 3 — chưa tới lượt. TỪ CHỐI IM LẶNG: giao diện đã khoá bàn, nên tới được đây
  // nghĩa là người chơi bấm hai lần liên tiếp trong lúc chờ mạng.
  if (p.ben !== state.luot) return { ok: false, error: '' };

  // Guard 4–7 — ngược lại, PHẢI kêu to: nếu nổ thì frontend và backend đang bất đồng
  // về luật, đúng thứ cần lộ ra ngay khi kiểm thử tay.
  if (!laChiSoHopLe(tu) || !laChiSoHopLe(den)) {
    return { ok: false, error: 'Nước đi không hợp lệ.' };
  }
  if (state.ban[tu] !== p.ben) return { ok: false, error: 'Đó không phải quân của bạn.' };
  if (state.ban[den] !== 0) return { ok: false, error: 'Điểm đến đã có quân.' };
  if (!KE[tu].includes(den)) {
    return { ok: false, error: 'Quân chỉ đi một bước theo đường kẻ.' };
  }

  // Bước 1–3 của §2.6
  const an = apDungNuoc(state.ban, tu, den, p.ben);
  state.nuocCuoi = { tu, den, an };

  const event = an.length > 0
    ? `${p.name} đi ${oTen(tu)} → ${oTen(den)}, ăn ${an.length} quân.`
    : `${p.name} đi ${oTen(tu)} → ${oTen(den)}.`;
  state.logs.push(event);

  // Bước 4 — thắng vì địch hết quân.
  const doi = doiBen(p.ben);
  if (demQuan(state.ban, doi) === 0) {
    ketThucThang(state, p.ben, 'het_quan');
    return { ok: true, event };
  }

  // Bước 5 — đổi lượt, băm thế, rồi kiểm theo ĐÚNG thứ tự a → b → c.
  state.luot = doi;
  state.soNuoc += 1;

  const khoa = bamThe(state.ban, state.luot);
  state.lichSuThe[khoa] = (state.lichSuThe[khoa] ?? 0) + 1;

  if (state.lichSuThe[khoa] >= 3) {
    ketThucHoa(state, 'lap_the');
  } else if (state.soNuoc >= TRAN_SO_NUOC) {
    ketThucHoa(state, 'qua_dai');
  } else if (Object.keys(tinhGoiY(state)).length === 0) {
    // Lưới an toàn. Theo chứng minh ở spec §2.8, nhánh này không bao giờ chạy —
    // test bất biến ở coganh.batBien.test.ts khẳng định điều đó.
    ketThucThang(state, p.ben, 'het_nuoc_di');
  }

  return { ok: true, event };
}

/** Hết 60 giây: người đang tới lượt THUA. */
export function xuLyHetGio(state: CoGanhState): string | null {
  if (state.ketThuc) return null;
  const thua = nguoiTheoBen(state, state.luot);
  const event = thua ? `⏱️ ${thua.name} hết giờ.` : '⏱️ Hết giờ.';
  state.logs.push(event);
  ketThucThang(state, doiBen(state.luot), 'het_gio');
  return event;
}
