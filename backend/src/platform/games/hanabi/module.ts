// ============================================================
// Adapter Hanabi cho tầng nền tảng.
// ============================================================

import { GameModule, GameAction, ActionResult } from '../../types';
import { Player, RoomSettings } from '../../../game/types';
import {
  HanabiState, La, MauLa, NguoiChoiHanabi, XU_TOI_DA,
} from './types';
import {
  dungBo, ghiChuMoi, phaoHoaRong, soLaTrenTay,
} from './rules';
import { boLa, danh, manhMoi } from './engine';

export const hanabiModule: GameModule<HanabiState> = {
  id: 'hanabi',
  displayName: 'Pháo Hoa',
  description: 'Cùng một phe. Bạn thấy bài người khác nhưng không thấy bài mình.',
  minPlayers: 2,
  // 5 là con số chính thức của Hanabi — bộ 50 lá không chia đủ cho 6 người theo luật gốc.
  maxPlayers: 5,

  init: (roomCode: string, players: Player[], _settings: RoomSettings): HanabiState => {
    // module.ts là file DUY NHẤT được gọi Math.random() (bài học #2). Hợp đồng
    // GameModule.init không có chỗ nhận `rng` nên không luồn xuống sâu hơn được.
    const bo = dungBo(Math.random);
    const soLa = soLaTrenTay(players.length);

    const ds: NguoiChoiHanabi[] = players.map((p) => ({
      id: p.id, name: p.name, color: p.color, tay: [], ghiChu: [],
    }));

    // Chia lần lượt từng người một lá cho tới đủ. Cách chia không ảnh hưởng luật
    // (bộ đã xáo) nhưng phải cố định để test đoán được.
    for (let v = 0; v < soLa; v++) {
      for (const p of ds) {
        p.tay.push(bo.pop() as La);
        p.ghiChu.push(ghiChuMoi());
      }
    }

    const state: HanabiState = {
      roomCode,
      players: ds,
      bo,
      phaoHoa: phaoHoaRong(),
      baiThai: [],
      xuManhMoi: XU_TOI_DA,
      cauChiDaChay: 0,
      // Hợp tác nên đi trước không lợi gì — không cần bốc thăm như Cờ Gánh.
      luot: 0,
      luotCuoiConLai: null,
      ketQua: null,
      logs: [],
    };

    state.logs.push(
      `Bắt đầu ván Pháo Hoa — ${ds.length} người, mỗi người ${soLa} lá. ` +
      'Cả bàn cùng một phe: xếp đủ 5 dây pháo hoa từ 1 tới 5.',
    );
    return state;
  },

  handleAction: (state, playerId, action: GameAction): ActionResult => {
    switch (action.type) {
      case 'danh':
        return danh(state, playerId, action.viTri as number);
      case 'bo':
        return boLa(state, playerId, action.viTri as number);
      case 'manhMoi':
        return manhMoi(
          state, playerId,
          action.toiId as string,
          action.kieu as 'mau' | 'so',
          action.giaTri as MauLa | number,
        );
      default:
        return { ok: false, error: 'Hành động không hợp lệ.' };
    }
  },

  /**
   * ⚠️ ĐÂY LÀ CHỖ HANABI KHÁC MỌI GAME TRƯỚC.
   *
   * Skull và Đảo Chính giấu bài NGƯỜI KHÁC khỏi người xem. Hanabi làm NGƯỢC LẠI: giấu bài
   * của CHÍNH người xem, để lộ bài của mọi người khác. Viết theo quán tính là sai hoàn toàn.
   *
   * Ba nguồn phải giấu (spec §2.6):
   *   1. `bo`  — bộ bài chưa rút, giấu với TẤT CẢ
   *   2. `players[viewer].tay` — bài của chính người xem
   *   3. `logs` — không xử lý ở đây; engine đảm bảo log không nêu lá vừa rút (spec §2.7)
   */
  viewFor: (state, playerId) => {
    const { bo: _bo, ...conLai } = state;
    return {
      ...conLai,
      soLaConLai: state.bo.length,
      players: state.players.map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        tay: p.id === playerId ? null : p.tay,
        soLaTrenTay: p.tay.length,
        ghiChu: p.ghiChu,
      })),
    };
  },

  isFinished: (state) => state.ketQua !== null,

  /**
   * Game hợp tác không có khái niệm "bị loại", và bài trên tay người rời chính là thông tin
   * cả bàn đang dựa vào — mất họ là ván mất nghĩa. `shouldAbort` bên dưới đưa phòng về sảnh.
   *
   * ⚠️ Dòng log này sẽ MẤT theo vì `gameManager.leaveRoom` đặt `gameState = null` ngay sau đó.
   * Ghi cho nhất quán với các module khác, nhưng đừng trông cậy nó báo tin cho người dùng.
   */
  onPlayerLeave: (state, playerId) => {
    const p = state.players.find((x) => x.id === playerId);
    if (!p) return null;
    return `${p.name} đã rời phòng — ván hợp tác không thể tiếp tục.`;
  },

  shouldAbort: (state) => state.ketQua === null,

  // KetQua không chứa id người chơi nào (hợp tác, không có người thắng riêng),
  // nên chỉ cần đổi id trong `players`.
  relinkPlayer: (state, oldId, newId) => {
    state.players.forEach((p) => { if (p.id === oldId) p.id = newId; });
  },

  rejoinableName: (state, playerId) => {
    if (state.ketQua) return null;
    return state.players.find((x) => x.id === playerId)?.name ?? null;
  },

  // Hanabi bắt người chơi phải NGHĨ — đặt đồng hồ là phá game. Giống nothanks và skull.
  timerSeconds: () => null,
  onTimeout: () => null,
};
