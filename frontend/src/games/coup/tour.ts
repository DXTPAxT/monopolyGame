// ============================================================
// Kịch bản hướng dẫn Đảo Chính.
// Ván ở đây là ván GIẢ — chỉ để nhìn, không nối với server.
// Spec: docs/superpowers/specs/2026-08-09-huong-dan-choi-design.md §8
// ============================================================

import { TOI, type TourScript } from '../../components/tour/types';
import type { CoupPlayerView, CoupRole, CoupViewState } from './types';

/**
 * Tên các điểm neo. CoupView.tsx và file này đều dùng bảng này, nên gõ sai là `tsc` đỏ ngay —
 * đó là lý do không cần test runtime cho phần điểm neo.
 */
export const NEO = {
  luoiNguoiChoi: 'coup-luoi-nguoi-choi',
  theCuaToi: 'coup-the-cua-toi',
  xuCuaToi: 'coup-xu-cua-toi',
  luoiHanhDong: 'coup-luoi-hanh-dong',
  nutThue: 'coup-nut-thue',
  nutPhanUng: 'coup-nut-phan-ung',
  chonLa: 'coup-chon-la',
  dongHo: 'coup-dong-ho',
} as const;

/**
 * Một người chơi giả.
 * Lá của NGƯỜI KHÁC phải để `role: null` — đúng như `viewFor` bên server làm. Nếu để lộ vai
 * thật thì ván giả dạy sai: người học tưởng mình nhìn được bài đối thủ.
 */
function nguoi(
  id: string, name: string, color: string, coins: number, vai: [CoupRole, CoupRole],
): CoupPlayerView {
  const cuaToi = id === TOI;
  return {
    id, name, color, coins,
    eliminated: false,
    influences: vai.map((r) => ({ role: cuaToi ? r : null, revealed: false })),
    hiddenCount: 2,
  };
}

function banChoi(): CoupPlayerView[] {
  return [
    nguoi(TOI, 'Bạn', '#38bdf8', 3, ['duke', 'contessa']),
    nguoi('an', 'An', '#f472b6', 5, ['assassin', 'captain']),
    nguoi('binh', 'Bình', '#a3e635', 2, ['ambassador', 'duke']),
  ];
}

function van(tuy: Partial<CoupViewState> = {}): CoupViewState {
  return {
    roomCode: 'DEMO',
    players: banChoi(),
    phase: 'awaiting_action',
    activePlayerIndex: 0,
    pending: null,
    reaction: null,
    pendingLoss: [],
    exchangeDraw: [],
    exchangeDrawCount: 0,
    exchangePlayerId: null,
    deckCount: 9,
    winnerIds: [],
    finished: false,
    logs: ['Bắt đầu ván Đảo Chính — mỗi người 2 lá úp và 2 xu.'],
    ...tuy,
  };
}

/** An khai Thuế, cả bàn đang được quyền thách. Bình đã cho qua, còn chờ bạn. */
const VAN_DANG_THACH = van({
  activePlayerIndex: 1,
  phase: 'awaiting_challenge',
  pending: {
    kind: 'tax', actorId: 'an', targetId: null,
    claimedRole: 'duke', blockerId: null, blockRole: null,
  },
  reaction: { kind: 'challenge', eligibleIds: [TOI, 'binh'], respondedIds: ['binh'] },
});

/** An Ám sát bạn; chỉ bạn (mục tiêu) được quyền chặn. */
const VAN_DANG_CHAN = van({
  activePlayerIndex: 1,
  phase: 'awaiting_block',
  pending: {
    kind: 'assassinate', actorId: 'an', targetId: TOI,
    claimedRole: 'assassin', blockerId: null, blockRole: null,
  },
  reaction: { kind: 'block', eligibleIds: [TOI], respondedIds: [] },
});

export const coupTour: TourScript = {
  gameId: 'coup',
  displayName: 'Đảo Chính',
  steps: [
    {
      // Bước giới thiệu: không có `anchor` nên không khoét lỗ sáng, thẻ nằm giữa màn hình.
      title: 'Đảo Chính — game của nói dối',
      body: '2–6 người, mỗi ván khoảng 10 phút. Mỗi người cầm 2 lá úp, đó là 2 mạng. Cốt lõi nằm ở chỗ này: bạn được phép TUYÊN BỐ mình có bất kỳ vai nào, kể cả khi không hề có — và ai cũng có quyền thách lại lời tuyên bố đó. Đoán sai thì mất một lá. Ai còn bài sau cùng thì thắng. Chín bước sau đây đi qua bịa, thách và chặn.',
      view: van(),
    },
    {
      anchor: NEO.luoiNguoiChoi,
      title: 'Mười lăm lá — mỗi vai có tới BA bản',
      body: 'Bộ bài gồm 15 lá: 5 vai, mỗi vai đúng 3 lá. Mỗi người được chia 2 lá úp và 2 xu; số lá thừa nằm úp giữa bàn. Con số 3 đó quan trọng hơn vẻ ngoài của nó: khi hai người cùng tuyên bố mình là Công Tước, rất có thể CẢ HAI đều đang nói thật. Đây chính là lý do thách bừa rất đắt — bạn dễ tưởng ai đó nói dối chỉ vì vai kia "đã có người nhận rồi".',
      view: van(),
    },
    {
      anchor: NEO.luoiNguoiChoi,
      title: 'Mục tiêu: còn lại sau cùng',
      body: 'Không tính điểm, không đếm xu. Ai còn bài trên bàn cuối cùng thì thắng. Một ván thường xong trong khoảng 10 phút.',
      view: van(),
    },
    {
      anchor: NEO.theCuaToi,
      title: 'Hai lá úp là hai mạng',
      body: 'Chỉ bạn thấy vai của mình, người khác chỉ thấy mặt sau. Mỗi lần bị phạt bạn phải lật một lá cho cả bàn xem. Lật hết hai lá là bị loại.',
      view: van(),
    },
    {
      anchor: NEO.xuCuaToi,
      title: 'Xu để mua hai đòn hạ bài',
      body: 'Ám sát (3 xu) và Đảo chính (7 xu) làm cùng một việc: đối thủ phải lật bỏ MỘT lá — không phải loại họ ngay, muốn hạ hẳn một người thì phải đánh trúng hai lần. Khác nhau ở chỗ Ám sát rẻ nhưng bịa được nên bị thách và bị Nữ Bá Tước chặn, còn Đảo chính đắt gấp đôi để đổi lấy việc không ai cản nổi. Từ 10 xu trở lên bạn BẮT BUỘC phải Đảo chính.',
      view: van(),
    },
    {
      anchor: NEO.luoiHanhDong,
      title: 'Bảy hành động',
      body: 'Ba hành động an toàn không cần vai gì: Thu nhập, Viện trợ, Đảo chính. Bốn hành động còn lại đòi bạn phải có đúng vai — hoặc dám nói là có.',
      view: van(),
    },
    {
      anchor: NEO.nutThue,
      title: 'Điểm mấu chốt: bạn được phép BỊA',
      body: 'Bấm Thuế nghĩa là tuyên bố "tôi có Công Tước", kể cả khi bạn không có. Không ai được xem bài bạn. Toàn bộ game xoay quanh đúng chỗ này.',
      view: van(),
    },
    {
      anchor: NEO.nutPhanUng,
      title: 'Nhưng ai cũng được thách',
      body: 'An vừa tự nhận là Công Tước. Nếu bạn nghĩ An bịa thì bấm Thách — An sẽ phải lật bài ra chứng minh, và nếu bịa thật thì An mất một lá.',
      view: VAN_DANG_THACH,
    },
    {
      anchor: NEO.chonLa,
      title: 'Thách hụt thì chính bạn trả giá',
      body: 'An có Công Tước thật, nên người mất lá là bạn: chọn một lá để lật bỏ. Thách bừa rất đắt — đó là thứ khiến việc bịa vẫn có lời.',
      view: van({ phase: 'awaiting_lose_influence', pendingLoss: [TOI] }),
    },
    {
      anchor: NEO.nutPhanUng,
      title: 'Bị nhắm thì vẫn còn hai cửa',
      body: 'An định Ám sát bạn — trúng là bạn mất một lá. Bạn chọn: tự nhận Nữ Bá Tước để chặn (thật hay bịa đều được, nhưng An có quyền thách ngược), hoặc thách thẳng rằng An làm gì có Sát Thủ. Dù gỡ được bằng cách nào thì 3 xu An đã trả vẫn mất luôn, không hoàn lại.',
      view: VAN_DANG_CHAN,
    },
    {
      anchor: NEO.dongHo,
      title: 'Hai mươi giây cho mỗi lượt',
      body: 'Hết giờ là máy quyết thay bạn: đang chờ phản ứng thì tính là cho qua, đang tới lượt thì tự Thu nhập. Đừng cân nhắc quá lâu.',
      view: VAN_DANG_CHAN,
    },
  ],
};
