// ============================================================
// Kịch bản hướng dẫn Cờ Gánh. Ván ở đây là ván GIẢ.
// ============================================================

import { TOI, type TourScript } from '../../components/tour/types';
import { CANH } from './hinhHoc';
import type { CoGanhViewState, Quan } from './types';

/**
 * Điểm neo dùng chung cho cả view lẫn kịch bản tour — gõ sai là `tsc` đỏ,
 * không phải đợi test hay đợi nhìn bằng mắt.
 */
export const NEO = {
  banCo: 'coganh-ban-co',
  oVuaDi: 'coganh-o-vua-di',
  dongHo: 'coganh-dong-ho',
  bangQuan: 'coganh-bang-quan',
} as const;

const o = (h: number, c: number) => h * CANH + c;

/** Dựng bàn từ mô tả — đọc như hình vẽ. */
function ban(datQuan: Record<number, Quan>): Quan[] {
  const b: Quan[] = new Array<Quan>(CANH * CANH).fill(0);
  Object.entries(datQuan).forEach(([i, q]) => { b[Number(i)] = q; });
  return b;
}

/**
 * Ván giả. Trả kiểu view THẬT (không phải Record<string, unknown>) để TypeScript kiểm tra
 * đầy đủ — đây là cơ chế an toàn duy nhất cho tính năng này, vì frontend chạy
 * environment: 'node' và không có testing-library nên không render test được.
 */
function van(sua: Partial<CoGanhViewState> = {}): CoGanhViewState {
  return {
    roomCode: 'DEMO',
    players: [
      { id: TOI, name: 'Bạn', color: '#38bdf8', ben: 1 },
      { id: 'doi', name: 'An', color: '#f472b6', ben: 2 },
    ],
    ban: ban({
      [o(0, 0)]: 2, [o(0, 1)]: 2, [o(0, 2)]: 2, [o(0, 3)]: 2, [o(0, 4)]: 2,
      [o(1, 4)]: 2, [o(2, 4)]: 2, [o(3, 4)]: 2,
      [o(4, 0)]: 1, [o(4, 1)]: 1, [o(4, 2)]: 1, [o(4, 3)]: 1, [o(4, 4)]: 1,
      [o(1, 0)]: 1, [o(2, 0)]: 1, [o(3, 0)]: 1,
    }),
    luot: 1,
    soNuoc: 0,
    nuocCuoi: null,
    ketThuc: null,
    goiY: {},
    logs: [],
    ...sua,
  };
}

export const coGanhTour: TourScript = {
  gameId: 'coganh',
  displayName: 'Cờ Gánh',
  steps: [
    {
      // Bước giới thiệu: không có `anchor` nên không khoét lỗ sáng, thẻ nằm giữa màn hình.
      title: 'Cờ Gánh — cờ dân gian Việt Nam',
      body: 'Đúng 2 người, bàn 5×5, không xúc xắc và không giấu bài — thắng thua hoàn toàn do tính toán. Điều khiến nó khác mọi cờ khác: quân bị ăn KHÔNG bị loại mà ĐỔI MÀU sang phe người ăn, nên trên bàn luôn đủ 16 quân và thế cờ lật ngược liên tục. Bạn thắng khi đối phương không còn quân nào. Sáu bước sau đây chỉ bạn cách đi và hai cách ăn quân.',
      view: van(),
    },
    {
      anchor: NEO.banCo,
      title: 'Tám quân mỗi bên, và tổng luôn là 16',
      body: 'Bàn 5×5 có 25 điểm. Mỗi bên vào trận với 8 quân xếp kín một nửa vành ngoài — trọn một hàng 5 quân cộng 3 điểm trên cột bên cạnh — chừa vùng giữa 3×3 trống. Vì quân bị ăn ĐỔI MÀU chứ không bị nhấc ra, tổng trên bàn luôn đúng 16 quân từ đầu tới cuối. Hệ quả rất lớn: mỗi quân bạn ăn được là chênh lệch HAI quân, vì bạn được thêm một còn đối phương mất một. Đó là lý do một nước gánh trúng hai quân đủ sức lật ngược cả ván.',
      view: van(),
    },
    {
      anchor: NEO.banCo,
      title: 'Bàn 5×5, và những đường chéo xen kẽ',
      body: 'Quân đi MỘT bước theo đường kẻ, sang điểm trống. Nhìn kỹ: không phải điểm nào cũng có đường chéo. Điểm ở tâm đi được 8 hướng, điểm ngay bên cạnh nó chỉ đi được dọc và ngang. Đây là thứ quyết định cả ván cờ.',
      view: van(),
    },
    {
      anchor: NEO.banCo,
      title: 'Bấm quân của mình để xem đi được đâu',
      body: 'Các chấm xanh là những điểm quân này tới được. Chấm nào ăn được quân sẽ có thêm con số vàng — rê chuột vào đó (hoặc chạm giữ trên điện thoại) là thấy đúng những quân sắp đổi màu.',
      view: van({
        moPhongChon: o(4, 1),
        goiY: { [o(4, 1)]: [{ den: o(3, 1), an: [] }] },
      }),
    },
    {
      anchor: NEO.oVuaDi,
      title: 'GÁNH — đi vào giữa hai quân địch',
      body: 'Bạn vừa đưa quân Đen vào chính giữa hai quân Trắng thẳng hàng. Cả hai lập tức ĐỔI MÀU thành quân của bạn. Quân bị ăn không rời bàn, nên thế cờ lật ngược liên tục — đang thua vẫn có thể gỡ trong một nước.',
      view: van({
        ban: ban({
          [o(2, 1)]: 1, [o(2, 2)]: 1, [o(2, 3)]: 1,
          [o(0, 0)]: 2, [o(0, 1)]: 2, [o(4, 4)]: 1,
        }),
        nuocCuoi: { tu: o(3, 2), den: o(2, 2), an: [o(2, 1), o(2, 3)] },
        luot: 2,
      }),
    },
    {
      anchor: NEO.oVuaDi,
      title: 'Nhưng TỰ chui vào giữa thì không sao',
      body: 'Chỉ người ĐI nước cờ mới ăn được quân. Ở đây quân Đen tự bước vào giữa hai quân Trắng và vẫn an toàn — Trắng muốn ăn thì phải tự tay đi một nước tạo ra thế kẹp. Nhớ điều này thì bàn cờ hết đáng sợ.',
      view: van({
        ban: ban({
          [o(2, 1)]: 2, [o(2, 2)]: 1, [o(2, 3)]: 2,
          [o(0, 0)]: 2, [o(4, 4)]: 1,
        }),
        nuocCuoi: { tu: o(3, 2), den: o(2, 2), an: [] },
        luot: 2,
      }),
    },
    {
      anchor: NEO.oVuaDi,
      title: 'VÂY — bịt hết đường thở là ăn cả nhóm',
      body: 'Một nhóm quân dính liền nhau mà không còn điểm trống nào bên cạnh thì đổi màu TOÀN BỘ, dù đông tới đâu. Vây một quân lẻ thì dân gian gọi là "chẹt" — vẫn là một luật. Đây là lý do đừng bao giờ dồn quân co cụm vào góc.',
      view: van({
        ban: ban({
          [o(0, 0)]: 1, [o(0, 1)]: 1,
          [o(1, 0)]: 1, [o(1, 1)]: 1, [o(0, 2)]: 1,
          [o(4, 4)]: 2, [o(4, 3)]: 2,
        }),
        nuocCuoi: { tu: o(0, 3), den: o(0, 2), an: [o(0, 0), o(0, 1)] },
        luot: 2,
      }),
    },
    {
      anchor: NEO.dongHo,
      title: 'Mỗi nước 60 giây — hết giờ là thua',
      body: 'Bạn thắng khi ăn sạch quân đối phương. Ván lằng nhằng quá thì hoà: thế cờ lặp lại 3 lần, hoặc chạm 200 nước. Và đừng rời máy — hết 60 giây mà chưa đi là xử thua ngay.',
      view: van(),
    },
  ],
};

