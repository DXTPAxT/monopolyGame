// ============================================================
// Adapter Cờ Gánh cho tầng nền tảng.
// ============================================================

import { GameModule, GameAction, ActionResult } from '../../types';
import { Player, RoomSettings } from '../../../game/types';
import { BenCo, CoGanhState, GIAY_MOI_NUOC } from './types';
import { banKhoiDau, bamThe, doiBen, tinhGoiY } from './rules';
import { diChuyen, ketThucThang, xuLyHetGio } from './engine';

export const coGanhModule: GameModule<CoGanhState> = {
  id: 'coganh',
  displayName: 'Cờ Gánh',
  description: 'Cờ dân gian Việt Nam. Ăn quân bằng gánh và vây — quân đổi màu chứ không bị loại.',
  minPlayers: 2,
  maxPlayers: 2,

  init: (roomCode: string, players: Player[], _settings: RoomSettings): CoGanhState => {
    // Cầm Đen là đi trước, mà đi trước có lợi. Nền tảng không có chỗ lưu số ván giữa hai
    // lần restart_game nên không luân phiên được → chia ngẫu nhiên là cách công bằng duy nhất.
    const ben: BenCo[] = Math.random() < 0.5 ? [1, 2] : [2, 1];
    const ban = banKhoiDau();

    const state: CoGanhState = {
      roomCode,
      players: players.slice(0, 2).map((p, i) => ({
        id: p.id, name: p.name, color: p.color, ben: ben[i],
      })),
      ban,
      luot: 1,
      soNuoc: 0,
      // Ghi luôn thế khởi đầu — thiếu chỗ này thì thế khởi đầu quay lại cũng chỉ đếm
      // tới 2 và luật lặp-3-lần không bao giờ nổ đúng lúc.
      lichSuThe: { [bamThe(ban, 1)]: 1 },
      nuocCuoi: null,
      ketThuc: null,
      logs: [],
    };

    const den = state.players.find((p) => p.ben === 1);
    const trang = state.players.find((p) => p.ben === 2);
    state.logs.push(
      `Bắt đầu ván Cờ Gánh — ${den?.name} cầm Đen (đi trước), ${trang?.name} cầm Trắng.`,
    );
    return state;
  },

  handleAction: (state, playerId, action: GameAction): ActionResult => {
    if (action.type === 'di_chuyen') {
      return diChuyen(state, playerId, action.tu as number, action.den as number);
    }
    return { ok: false, error: 'Hành động không hợp lệ.' };
  },

  viewFor: (state, playerId) => {
    // BẮT BUỘC bỏ lichSuThe: nó phình tới ~200 mục, khoảng 6 KB gửi lại sau MỖI nước đi.
    // Đúng loại lỗi payload mà đợt tối ưu hiệu năng đã phải sửa. Client không cần nó.
    const { lichSuThe: _bo, ...conLai } = state;
    const p = state.players.find((x) => x.id === playerId);
    const denLuot = !!p && !state.ketThuc && p.ben === state.luot;
    return { ...conLai, goiY: denLuot ? tinhGoiY(state) : {} };
  },

  isFinished: (state) => state.ketThuc !== null,

  onPlayerLeave: (state, playerId) => {
    const p = state.players.find((x) => x.id === playerId);
    if (!p) return null;
    state.logs.push(`${p.name} đã rời phòng.`);

    // TUYỆT ĐỐI không ghi đè kết quả đã có. Khi người đang tới lượt rớt mạng, đồng hồ nước
    // đi (60s) và ân hạn reconnect (60s) đua nhau; hai nhánh cùng kết cục, nhưng chỉ vô hại
    // nếu nhánh chậm hơn không dựng lại kết quả trên ván đã kết thúc. Xem spec §2.9.
    if (state.ketThuc) return null;

    ketThucThang(state, doiBen(p.ben), 'roi_phong');
    return null;
  },

  // Phòng thủ thuần tuý: onPlayerLeave luôn kết ván nên thực tế không bao giờ true.
  // Nhưng nếu người rời không có trong state.players thì đây là đường thoát về sảnh.
  shouldAbort: (state) => state.ketThuc === null,

  relinkPlayer: (state, oldId, newId) => {
    state.players.forEach((p) => { if (p.id === oldId) p.id = newId; });
    if (state.ketThuc?.loai === 'thang' && state.ketThuc.winnerId === oldId) {
      state.ketThuc.winnerId = newId;
    }
    // `ban` lưu MÀU chứ không lưu id nên không phải sửa gì thêm.
  },

  rejoinableName: (state, playerId) => {
    if (state.ketThuc) return null;
    const p = state.players.find((x) => x.id === playerId);
    return p ? p.name : null;
  },

  timerSeconds: (state) => (state.ketThuc ? null : GIAY_MOI_NUOC),
  onTimeout: (state) => xuLyHetGio(state),
};
