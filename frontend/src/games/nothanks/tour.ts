// ============================================================
// Kịch bản hướng dẫn Không, Cảm Ơn!. Ván ở đây là ván GIẢ.
// ============================================================

import { TOI, type TourScript } from '../../components/tour/types';
import type { NoThanksPlayerView, NoThanksViewState } from './types';

export const NEO = {
  laBai: 'nothanks-la-bai',
  nutLay: 'nothanks-nut-lay',
  nutBoQua: 'nothanks-nut-bo-qua',
  chipCuaToi: 'nothanks-chip-cua-toi',
  dayBai: 'nothanks-day-bai',
} as const;

function van(tuy: Partial<NoThanksViewState> = {}): NoThanksViewState {
  return {
    roomCode: 'DEMO',
    players: [
      { id: TOI, name: 'Bạn', color: '#38bdf8', chips: 11, cards: [], score: 0 },
      { id: 'an', name: 'An', color: '#f472b6', chips: 9, cards: [14, 15], score: 0 },
      { id: 'binh', name: 'Bình', color: '#a3e635', chips: 11, cards: [30], score: 0 },
    ],
    deckCount: 20,
    currentCard: 23,
    chipsOnCard: 3,
    activePlayerIndex: 0,
    finished: false,
    winnerIds: [],
    logs: [],
    ...tuy,
  };
}

/** Ván giống trên nhưng sửa riêng người chơi của bạn. */
function vanVoiToi(
  sua: Partial<NoThanksPlayerView>, them: Partial<NoThanksViewState> = {},
): NoThanksViewState {
  const goc = van(them);
  return { ...goc, players: goc.players.map((p) => (p.id === TOI ? { ...p, ...sua } : p)) };
}

export const noThanksTour: TourScript = {
  gameId: 'nothanks',
  displayName: 'Không, Cảm Ơn!',
  steps: [
    {
      // Bước giới thiệu: không có `anchor` nên không khoét lỗ sáng, thẻ nằm giữa màn hình.
      title: 'Không, Cảm Ơn! — luật ba dòng',
      body: '2–6 người, một ván chừng 10 phút. Bộ bài từ 3 đến 35, và mọi lá đều là điểm TRỪ — ai ít điểm nhất thì thắng. Đến lượt bạn chỉ có đúng hai lựa chọn: nhận lá đang nằm giữa bàn, hoặc trả một chip để đẩy nó sang người kế. Luật hết đúng ở đó. Năm bước sau đây chỉ cho bạn chỗ mà nó bắt đầu khó nghĩ.',
      view: van(),
    },
    {
      anchor: NEO.laBai,
      title: '33 lá, nhưng chỉ 24 lá được chơi',
      body: 'Bộ bài đánh số từ 3 tới 35 — tổng cộng 33 lá. Nhưng đầu mỗi ván, 9 lá bị rút ra và KHÔNG AI được xem, nên thực tế chỉ 24 lá xuất hiện. Đây là chỗ khiến game khó hơn vẻ ngoài: lá liền kề mà bạn đang ôm bài chờ có thể đã bị loại khỏi ván từ đầu. Giữ lá 20 để đợi 21 là một canh bạc, không phải nước chắc ăn. Mỗi người bắt đầu với 11 chip, riêng bàn đủ 6 người thì mỗi người 9 chip.',
      view: van(),
    },
    {
      anchor: NEO.laBai,
      title: 'Lá giữa bàn là điểm TRỪ',
      body: 'Bộ bài từ 3 đến 35. Lá nào vào tay bạn thì cộng đúng bằng đó điểm — mà điểm THẤP nhất mới thắng. Nói cách khác, ai cũng đang né lá này.',
      view: van(),
    },
    {
      anchor: NEO.nutLay,
      title: 'Lấy lá — và lấy luôn chỗ chip trên nó',
      body: 'Mỗi lần có người từ chối, một chip lại chồng lên lá. Lấy lá là ăn trọn số chip đó, mỗi chip trừ đi một điểm. Lấy xong bạn VẪN GIỮ LƯỢT và lật lá mới.',
      view: van(),
    },
    {
      anchor: NEO.nutBoQua,
      title: 'Không, cảm ơn — trả một chip để né',
      body: 'Đặt một chip của mình lên lá rồi đẩy sang người kế. Chip vừa là tiền mua đường thoát, vừa là điểm trừ khi tính sổ — tiêu hết là hết đường.',
      view: van(),
    },
    {
      anchor: NEO.chipCuaToi,
      title: 'Hết chip là hết quyền từ chối',
      body: 'Khi bạn về 0 chip, nút từ chối khoá lại và bạn BẮT BUỘC phải nhận lá đang nằm giữa bàn, dù nó là 35 điểm. Người giỏi luôn để dành chip cho đúng lúc này.',
      view: vanVoiToi({ chips: 0 }),
    },
    {
      anchor: NEO.dayBai,
      title: 'Dãy liên tiếp chỉ tính lá nhỏ nhất',
      body: 'Bạn đang có 5-6-7 và 20-21, nhưng chỉ phải trả 5 + 12 + 20 = 37 điểm. Đây là chỗ lật ngược ván đấu: gom lá liền kề thì một lá to bỗng thành gần như miễn phí.',
      view: vanVoiToi({ cards: [5, 6, 7, 12, 20, 21] }),
    },
  ],
};
