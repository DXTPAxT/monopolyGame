// ============================================================
// Kịch bản hướng dẫn Pháo Hoa (Hanabi). Ván ở đây là ván GIẢ.
// ============================================================

import { TOI, type TourScript } from '../../components/tour/types';
import { NEO } from './types';
import type { GhiChu, HanabiViewState } from './types';

function ghiChu(sua: Partial<GhiChu> = {}): GhiChu {
  return { mauDung: null, soDung: null, mauLoai: [], soLoai: [], ...sua };
}

/**
 * Ván giả. Trả kiểu view THẬT (không phải Record<string, unknown>) để TypeScript kiểm tra
 * đầy đủ — đây là cơ chế an toàn duy nhất cho tính năng này.
 */
function van(sua: Partial<HanabiViewState> = {}): HanabiViewState {
  return {
    roomCode: 'DEMO',
    players: [
      {
        id: TOI,
        name: 'Bạn',
        color: '#38bdf8',
        tay: null,
        soLaTrenTay: 5,
        ghiChu: [
          ghiChu({ mauDung: 'do' }),
          ghiChu({ soDung: 1 }),
          ghiChu({ mauLoai: ['vang', 'xanhLa', 'xanhDuong'] }),
          ghiChu(),
          ghiChu(),
        ],
      },
      {
        id: 'doi',
        name: 'An',
        color: '#f472b6',
        tay: [
          { id: 10, mau: 'do', so: 1 },
          { id: 11, mau: 'vang', so: 2 },
          { id: 12, mau: 'xanhLa', so: 1 },
          { id: 13, mau: 'xanhDuong', so: 5 },
          { id: 14, mau: 'trang', so: 3 },
        ],
        soLaTrenTay: 5,
        ghiChu: [
          ghiChu({ mauDung: 'do' }),
          ghiChu(),
          ghiChu(),
          ghiChu(),
          ghiChu(),
        ],
      },
    ],
    phaoHoa: { do: 1, vang: 0, xanhLa: 0, xanhDuong: 0, trang: 0 },
    baiThai: [{ id: 99, mau: 'do', so: 2 }],
    xuManhMoi: 6,
    cauChiDaChay: 1,
    luot: 0,
    luotCuoiConLai: null,
    soLaConLai: 40,
    ketQua: null,
    logs: [],
    ...sua,
  };
}

export const hanabiTour: TourScript = {
  gameId: 'hanabi',
  displayName: 'Pháo Hoa',
  steps: [
    {
      // Bước 1: bước GIỚI THIỆU — không có `anchor`, không khoét lỗ sáng, thẻ canh giữa màn hình.
      title: 'Pháo Hoa (Hanabi) — Game bài hợp tác đặc sắc',
      body: 'Pháo Hoa dành cho 2–5 người chơi trong khoảng ~20 phút. Điều làm nên sự đặc biệt của game: bạn thấy bài mọi người khác nhưng không thấy bài mình! Cả bàn cùng một phe, thắng bằng cách xếp đủ 5 dây pháo hoa từ 1 tới 5 để đạt điểm tối đa 25 điểm.',
      view: van(),
    },
    {
      anchor: NEO.bangDieuKhien,
      title: 'Bộ bài: 50 lá, và chỉ MỘT lá 5 mỗi màu',
      body: 'Bộ có 50 lá — 5 màu, mỗi màu 10 lá: ba lá [1], hai lá [2], hai lá [3], hai lá [4], và duy nhất MỘT lá [5]. Hãy nhớ kỹ con số cuối: bỏ nhầm hay đánh hỏng lá 5 nào là dây màu đó chết đứng ở 4 điểm, không cách nào cứu. Ngược lại lá [1] có tới ba bản nên đầu ván bỏ một lá 1 là nước an toàn nhất. Mỗi người cầm 5 lá khi bàn có 2–3 người, còn 4 lá khi bàn có 4–5 người.',
      view: van(),
    },
    {
      anchor: NEO.phaoHoa,
      title: '5 Dây Pháo Hoa và Bãi Thải',
      body: 'Mục tiêu là xây 5 dây pháo hoa (Đỏ, Vàng, Xanh lá, Xanh dương, Trắng) theo thứ tự từ 1 đến 5. Mỗi dây phải bắt đầu bằng lá 1. Những lá bị bỏ hoặc đánh sai sẽ bị chuyển vào Bãi Thải.',
      view: van(),
    },
    {
      anchor: NEO.tayDoiPhuong,
      title: 'Bài đồng đội — Bạn thấy toàn bộ',
      body: 'Bạn nhìn thấy rõ toàn bộ các lá bài trên tay đồng đội. Nhưng họ không được tự nhìn bài họ, và luật cấm trao đổi bằng lời — bạn chỉ được giúp họ thông qua hành động "Mách manh mối".',
      view: van(),
    },
    {
      anchor: NEO.tayMinh,
      title: 'Bài của bạn — Úp hoàn toàn',
      body: 'Các lá bài của bạn hoàn toàn úp xuống. Bạn chỉ có thể suy luận dựa vào các gợi ý (dấu ✓ hoặc thông tin màu/số) do đồng đội mách. Hệ thống tự động lưu các gợi ý khẳng định và loại trừ giúp bạn.',
      view: van(),
    },
    {
      anchor: NEO.boManhMoi,
      title: 'Mách manh mối — Tốn 1 xu manh mối',
      body: 'Khi đến lượt, bạn có thể dùng 1 xu manh mối để mách cho đồng đội về một Màu hoặc một Số. Luật chơi bắt buộc: bạn phải chỉ vào TẤT CẢ các lá bài trên tay họ khớp với thông tin đó.',
      view: van(),
    },
    {
      anchor: NEO.nutHanhDong,
      title: 'Đánh bài hoặc Bỏ bài',
      body: 'Bạn có thể chọn một lá bài trên tay để ĐÁNH (nếu tin rằng lá đó hợp lệ với dây pháo hoa) hoặc BỎ LÁ (để hồi lại 1 xu manh mối khi xu < 8). Nếu đánh sai, 1 quả Cầu Chì sẽ bị kích nổ!',
      view: van(),
    },
    {
      anchor: NEO.bangDieuKhien,
      title: 'Xu manh mối, Cầu chì và Lượt cuối',
      body: 'Cả bàn có tối đa 8 xu manh mối và 3 Cầu chì. Nếu nổ hết 3 Cầu chì, buổi diễn pháo hoa đứt gánh thất bại. Khi bộ bài rút hết, mỗi người chơi sẽ chỉ còn đúng 1 lượt cuối cùng.',
      view: van(),
    },
  ],
};
