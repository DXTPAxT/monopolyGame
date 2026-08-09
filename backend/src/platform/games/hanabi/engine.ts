// ============================================================
// Máy trạng thái Hanabi. Mọi hàm MUTATE state tại chỗ (theo quy ước platform).
// Spec: docs/superpowers/specs/2026-08-09-game-hanabi-design.md §1.5, §2.5, §2.7
// ============================================================

import { ActionResult } from '../../types';
import {
  CAU_CHI_TOI_DA, DIEM_TOI_DA, HanabiState, La, LyDoKetThuc, MauLa,
  NguoiChoiHanabi, TEN_MAU, XU_TOI_DA,
} from './types';
import {
  apDungManhMoi, danhHieuTheoDiem, ghiChuMoi, nhanLa, tinhDiem, xepDuoc,
} from './rules';

/** Kết thúc ván và chốt điểm. KHÔNG BAO GIỜ ghi đè kết quả đã có. */
export function ketThucVan(state: HanabiState, lyDo: LyDoKetThuc): void {
  if (state.ketQua) return;
  const diem = tinhDiem(state.phaoHoa);
  const danhHieu = danhHieuTheoDiem(diem);
  state.ketQua = { lyDo, diem, danhHieu };
  state.logs.push(`Kết thúc: ${diem}/${DIEM_TOI_DA} — ${danhHieu}`);
}

/**
 * Rút một lá vào CUỐI tay, kèm ghi chú trắng trơn.
 *
 * ⚠️ LUẬT SẮT: dòng log ở đây TUYỆT ĐỐI không được nêu màu hay số của lá vừa rút.
 * Nền tảng chỉ có MỘT mảng `logs` phát cho mọi người, không lọc theo người xem — nêu tên lá
 * ở đây là lộ bài của chính chủ và phá sạch game. Xem spec §2.7.
 */
function rutLa(state: HanabiState, p: NguoiChoiHanabi): void {
  if (state.bo.length === 0) return;
  const la = state.bo.pop() as La;
  p.tay.push(la);
  p.ghiChu.push(ghiChuMoi());
  state.logs.push(`${p.name} rút 1 lá mới.`);
}

/**
 * Nhịp kết thúc lượt — DÙNG CHUNG cho cả ba hành động.
 *
 * Viết ba bản riêng là cách chắc chắn nhất để đếm ngược lượt cuối lệch một nhịp.
 * Thứ tự dưới đây đã được kiểm tay ở spec §1.5: bộ đếm được ĐẶT (không trừ) ở cuối lượt mà bộ
 * bài vừa cạn, rồi mới trừ dần từ lượt sau — nhờ vậy mỗi người được đúng 1 lượt cuối.
 */
function ketThucLuot(state: HanabiState): void {
  if (state.ketQua) return;

  if (state.luotCuoiConLai === null) {
    if (state.bo.length === 0) {
      state.luotCuoiConLai = state.players.length;
      state.logs.push('Bộ bài đã hết — mỗi người còn đúng 1 lượt cuối.');
    }
  } else {
    state.luotCuoiConLai -= 1;
    if (state.luotCuoiConLai <= 0) {
      ketThucVan(state, 'het_bai');
      return;
    }
  }

  state.luot = (state.luot + 1) % state.players.length;
}

type KiemLuot =
  | { ok: true; p: NguoiChoiHanabi }
  | { ok: false; error: string };

function kiemLuot(state: HanabiState, playerId: string): KiemLuot {
  if (state.ketQua) return { ok: false, error: 'Ván đã kết thúc.' };
  const p = state.players[state.luot];
  if (!p || p.id !== playerId) return { ok: false, error: 'Không phải lượt của bạn!' };
  return { ok: true, p };
}

function viTriHopLe(p: NguoiChoiHanabi, viTri: number): boolean {
  return Number.isInteger(viTri) && viTri >= 0 && viTri < p.tay.length;
}

/**
 * Rút lá khỏi tay ở ô `viTri`, XOÁ GHI CHÚ CÙNG NHỊP.
 *
 * ⚠️ LUẬT SẮT: `tay` và `ghiChu` phải luôn cùng độ dài, cùng thứ tự. Xoá lệch một ô là cả bàn
 * suy luận sai mà không ai biết. Đây là lý do việc này gói vào MỘT hàm.
 */
function rutKhoiTay(p: NguoiChoiHanabi, viTri: number): La {
  const [la] = p.tay.splice(viTri, 1);
  p.ghiChu.splice(viTri, 1);
  return la;
}

export function danh(state: HanabiState, playerId: string, viTri: number): ActionResult {
  const k = kiemLuot(state, playerId);
  if (!k.ok) return k;
  const p = k.p;
  if (!viTriHopLe(p, viTri)) return { ok: false, error: 'Vị trí lá không hợp lệ.' };

  const la = rutKhoiTay(p, viTri);
  const nhan = `${p.name} đánh lá ${viTri + 1} — ${nhanLa(la)}.`;
  let event: string;

  if (xepDuoc(state.phaoHoa, la)) {
    state.phaoHoa[la.mau] = la.so;
    if (la.so === 5) {
      // Hoàn thành một dây thì hồi 1 xu — NHƯNG chỉ khi đang dưới trần.
      // Ghi "Hồi 1 xu" trong khi đang đủ 8 là nói sai sự thật.
      if (state.xuManhMoi < XU_TOI_DA) {
        state.xuManhMoi += 1;
        event = `${nhan} Dây ${TEN_MAU[la.mau]} hoàn thành! Hồi 1 xu manh mối.`;
      } else {
        event = `${nhan} Dây ${TEN_MAU[la.mau]} hoàn thành!`;
      }
    } else {
      event = `${nhan} Xếp được! Dây ${TEN_MAU[la.mau]} lên ${la.so}.`;
    }
  } else {
    state.baiThai.push(la);
    state.cauChiDaChay += 1;
    event = `${nhan} Không xếp được, cháy 1 cầu chì (${state.cauChiDaChay}/${CAU_CHI_TOI_DA}).`;
  }
  state.logs.push(event);

  // Kiểm kết thúc TRƯỚC khi rút lá. Cháy hết cầu chì rồi thì không rút thêm,
  // không chuyển lượt, và điểm chốt tại đây. Đảo thứ tự là sai luật.
  if (state.cauChiDaChay >= CAU_CHI_TOI_DA) {
    ketThucVan(state, 'chay_cau_chi');
    return { ok: true, event };
  }
  if (tinhDiem(state.phaoHoa) >= DIEM_TOI_DA) {
    ketThucVan(state, 'hoan_hao');
    return { ok: true, event };
  }

  rutLa(state, p);
  ketThucLuot(state);
  return { ok: true, event };
}

export function boLa(state: HanabiState, playerId: string, viTri: number): ActionResult {
  const k = kiemLuot(state, playerId);
  if (!k.ok) return k;
  const p = k.p;

  // Kiểm xu TRƯỚC khi động vào tay bài — bị từ chối thì state phải y nguyên.
  if (state.xuManhMoi >= XU_TOI_DA) {
    return { ok: false, error: 'Đang đủ 8 xu manh mối — không bỏ bài lúc này được.' };
  }
  if (!viTriHopLe(p, viTri)) return { ok: false, error: 'Vị trí lá không hợp lệ.' };

  const la = rutKhoiTay(p, viTri);
  state.baiThai.push(la);
  state.xuManhMoi += 1;

  const event =
    `${p.name} bỏ lá ${viTri + 1} — ${nhanLa(la)}. Hồi 1 xu manh mối (còn ${state.xuManhMoi}).`;
  state.logs.push(event);

  rutLa(state, p);
  ketThucLuot(state);
  return { ok: true, event };
}

export function manhMoi(
  state: HanabiState,
  playerId: string,
  toiId: string,
  kieu: 'mau' | 'so',
  giaTri: MauLa | number,
): ActionResult {
  const k = kiemLuot(state, playerId);
  if (!k.ok) return k;
  const p = k.p;

  if (state.xuManhMoi < 1) {
    return { ok: false, error: 'Hết xu manh mối rồi — hãy đánh hoặc bỏ một lá.' };
  }
  if (toiId === playerId) return { ok: false, error: 'Không thể tự cho mình manh mối.' };
  const toi = state.players.find((x) => x.id === toiId);
  if (!toi) return { ok: false, error: 'Không tìm thấy người chơi này.' };
  if (kieu !== 'mau' && kieu !== 'so') return { ok: false, error: 'Hành động không hợp lệ.' };

  // TÍNH TRƯỚC, chưa ghi gì vào state. Phải biết manh mối trỏ vào mấy lá TRƯỚC khi trừ xu —
  // trừ rồi mới phát hiện nó trỏ vào 0 lá là mất trắng một xu của cả bàn, âm thầm.
  const { ghiChu, viTriKhop } = apDungManhMoi(toi.tay, toi.ghiChu, kieu, giaTri);
  if (viTriKhop.length === 0) {
    return { ok: false, error: 'Manh mối phải chỉ vào ít nhất một lá.' };
  }

  // Tới đây mới được đụng vào state.
  state.xuManhMoi -= 1;
  toi.ghiChu = ghiChu;

  const dsViTri = viTriKhop.map((i) => i + 1).join(', ');
  const noiDung = kieu === 'mau'
    ? `mang màu ${TEN_MAU[giaTri as MauLa]}`
    : `mang số ${giaTri}`;
  const event =
    `${p.name} mách ${toi.name}: lá ${dsViTri} ${noiDung}. (còn ${state.xuManhMoi} xu)`;
  state.logs.push(event);

  ketThucLuot(state);
  return { ok: true, event };
}
