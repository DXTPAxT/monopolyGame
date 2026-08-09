// ============================================================
// Kịch bản hướng dẫn Sọ & Hoa Hồng. Ván ở đây là ván GIẢ.
// ============================================================

import { TOI, type TourScript } from '../../components/tour/types';
import type { SkullCard, SkullPlayerView, SkullViewState } from './types';

export const NEO = {
  luoiTham: 'skull-luoi-tham',
  thamCuaToi: 'skull-tham-cua-toi',
  soLanThang: 'skull-so-lan-thang',
  thanhDieuKhien: 'skull-thanh-dieu-khien',
  nutChonThe: 'skull-nut-chon-the',
  oKhaiGia: 'skull-o-khai-gia',
  nutDauGia: 'skull-nut-dau-gia',
} as const;

/**
 * Cả bàn, ai cũng đã đặt `soTheDat` thẻ xuống chồng.
 * Thẻ của NGƯỜI KHÁC để `hand: []` và `stack: []` — đúng như `viewFor` bên server, chỉ lộ
 * số lượng. Để lộ loại thẻ là dạy sai người học.
 */
function banChoi(soTheDat = 0): SkullPlayerView[] {
  const lam = (id: string, name: string, color: string): SkullPlayerView => {
    const cuaToi = id === TOI;
    const conTay = 4 - soTheDat;
    return {
      id, name, color,
      hand: cuaToi ? (['rose', 'rose', 'skull', 'rose'] as SkullCard[]).slice(0, conTay) : [],
      handCount: conTay,
      stack: cuaToi ? (Array(soTheDat).fill('rose') as SkullCard[]) : [],
      stackCount: soTheDat,
      revealed: [],
      wins: 0,
      eliminated: false,
      hasPassed: false,
      placedFirst: soTheDat > 0,
    };
  };
  return [
    lam(TOI, 'Bạn', '#38bdf8'),
    lam('an', 'An', '#f472b6'),
    lam('binh', 'Bình', '#a3e635'),
  ];
}

function van(tuy: Partial<SkullViewState> = {}): SkullViewState {
  return {
    roomCode: 'DEMO',
    players: banChoi(0),
    phase: 'placing_first',
    activePlayerIndex: 0,
    currentBid: 0,
    highestBidderId: null,
    revealCount: 0,
    mustRevealOwnStack: false,
    winnerIds: [],
    finished: false,
    logs: ['Bắt đầu ván Sọ & Hoa Hồng — mỗi người 3 Hoa và 1 Sọ.'],
    ...tuy,
  };
}

/** Bạn đã thắng thầu 1 lần — để thấy hai chấm tròn đếm thắng. */
const VAN_MOT_LAN_THANG = van({
  players: banChoi(0).map((p) => (p.id === TOI ? { ...p, wins: 1 } : p)),
});

export const skullTour: TourScript = {
  gameId: 'skull',
  displayName: 'Sọ & Hoa Hồng',
  steps: [
    {
      // Bước giới thiệu: không có `anchor` nên không khoét lỗ sáng, thẻ nằm giữa màn hình.
      title: 'Sọ & Hoa Hồng — cân não bằng thẻ úp',
      body: '2–6 người, ván ngắn. Mỗi người có 4 thẻ giống hệt nhau ở mặt sau: 3 Hoa Hồng và 1 Sọ. Cả bàn đặt thẻ úp xuống, rồi ai đó khai giá — nghĩa là dám cam kết "tôi lật được ngần này thẻ mà không dính Sọ nào". Khai xong phải tự lật, và phải lật chồng của CHÍNH MÌNH trước. Thắng hai lần khai giá là thắng ván. Sáu bước sau đây đi qua đặt thẻ, đấu giá và lật.',
      view: van(),
    },
    {
      anchor: NEO.thamCuaToi,
      title: 'Bốn thẻ, mặt sau giống hệt nhau',
      body: 'Mỗi người bắt đầu với đúng 4 thẻ: ba Hoa Hồng và một Sọ. Mặt sau bốn thẻ giống hệt nhau nên khi úp xuống, không ai — kể cả bạn sau vài vòng — phân biệt được bằng mắt. Điều đáng nhớ nhất: khi lật trúng Sọ, bạn mất MỘT THẺ NGẪU NHIÊN, và nó hoàn toàn có thể chính là lá Sọ của bạn. Mất Sọ nghĩa là mất luôn thứ vũ khí duy nhất để gài người khác — từ đó về sau bạn chỉ còn Hoa để đặt. Hết sạch thẻ là bị loại khỏi ván.',
      view: van(),
    },
    {
      anchor: NEO.soLanThang,
      title: 'Thắng hai lần thầu là thắng ván',
      body: 'Hai chấm tròn này đếm số lần bạn khai lật và lật trót lọt. Đủ hai chấm là thắng cả ván — hoặc thắng luôn nếu mọi người khác đã hết thẻ.',
      view: VAN_MOT_LAN_THANG,
    },
    {
      anchor: NEO.nutChonThe,
      title: 'Ba Hoa Hồng và một Sọ',
      body: 'Mở đầu mỗi vòng, cả bàn cùng lúc đặt úp một thẻ — không theo lượt. Đặt Hoa là an toàn, đặt Sọ là gài bẫy người sau này lật phải chồng của bạn.',
      view: van(),
    },
    {
      anchor: NEO.luoiTham,
      title: 'Không ai thấy thẻ của ai',
      body: 'Bạn chỉ thấy được thẻ trong chồng của chính mình. Chồng người khác chỉ hiện số lượng — cả game là suy đoán xem ai đã giấu Sọ ở đâu.',
      view: van({ players: banChoi(1), phase: 'placing', activePlayerIndex: 1 }),
    },
    {
      anchor: NEO.oKhaiGia,
      title: 'Đặt thêm, hoặc khai lật',
      body: 'Tới lượt, bạn chọn: đặt thêm một thẻ úp nữa, hoặc khai "tôi lật được N thẻ Hoa liên tiếp". Khai xong là mở đấu giá — hết thẻ trên tay thì buộc phải khai.',
      view: van({ players: banChoi(1), phase: 'placing', activePlayerIndex: 0 }),
    },
    {
      anchor: NEO.nutDauGia,
      title: 'Đấu giá: nâng lên hoặc bỏ qua',
      body: 'An đang giữ giá 2. Bạn nâng cao hơn để giành quyền lật, hoặc bỏ qua và đứng ngoài vòng này. Ai còn lại một mình thì được lật.',
      view: van({
        players: banChoi(2), phase: 'bidding', activePlayerIndex: 0,
        currentBid: 2, highestBidderId: 'an',
      }),
    },
    {
      anchor: NEO.thanhDieuKhien,
      title: 'Lật trúng Sọ là mất một thẻ',
      body: 'Người thắng thầu phải lật hết chồng của MÌNH trước, rồi mới được chọn chồng người khác. Lật đủ số đã khai thì thắng vòng; trúng Sọ là hỏng ngay và mất vĩnh viễn một thẻ.',
      view: van({
        players: banChoi(2), phase: 'revealing', activePlayerIndex: 0,
        currentBid: 3, highestBidderId: TOI, revealCount: 1, mustRevealOwnStack: true,
      }),
    },
  ],
};
