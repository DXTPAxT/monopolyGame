import { useState, useEffect } from 'react';
import { HelpCircle, X } from 'lucide-react';

export function HelpButton() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        title="Hướng dẫn chơi"
        aria-label="Mở hướng dẫn chơi"
        className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-indigo-300 transition"
      >
        <HelpCircle size={16} aria-hidden="true" />
      </button>

      {open && (
        // full-screen dim overlay, click backdrop to close; centered scrollable panel
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-modal-title"
            className="w-[92vw] max-w-lg max-h-[85vh] overflow-y-auto bg-slate-900 border border-slate-700 rounded-3xl p-4 md:p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* header with title "Hướng dẫn chơi Cờ Tỷ Phú" + close (X) button calling setOpen(false) */}
            <div className="flex items-center justify-between mb-5">
              <h2 id="help-modal-title" className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-emerald-400">
                Hướng dẫn chơi Cờ Tỷ Phú
              </h2>
              <button
                onClick={() => setOpen(false)}
                aria-label="Đóng hướng dẫn"
                className="text-slate-400 hover:text-slate-200 transition p-1"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            {/* then the guide content as sections */}
            <div className="space-y-4 text-slate-300 text-xs leading-relaxed">
              {/* Mục tiêu */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Mục tiêu</h3>
                <p className="mb-1">Thắng theo một trong hai cách:</p>
                <ul className="space-y-1 ml-4 list-disc">
                  <li>Là người cuối cùng chưa phá sản.</li>
                  <li>
                    <span className="text-emerald-400 font-semibold">Thắng nhanh</span> — đạt được
                    một trong ba điều sau là thắng ngay lập tức: sở hữu trọn <b>3 nhóm màu</b>,
                    hoặc trọn <b>1 cạnh bàn cờ</b>, hoặc <b>cả 4 nhà ga</b>.
                  </li>
                </ul>
              </section>

              {/* Thành phần */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Thành phần</h3>
                <ul className="space-y-1 ml-4 list-disc">
                  <li>Bàn 40 ô: 22 ô đất, 4 nhà ga, 2 ô tiện ích, 2 ô thuế, 6 ô rút thẻ.</li>
                  <li>Mỗi người khởi đầu với <b>$1500</b>.</li>
                  <li>Kho chung: <b>64 nhà</b> và <b>24 khách sạn</b> — hết kho thì không ai xây thêm được.</li>
                  <li>32 lá thẻ: 16 Cơ Hội, 16 Quỹ Cộng Đồng.</li>
                </ul>
              </section>

              {/* Xếp thứ tự lượt */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Xếp thứ tự lượt</h3>
                <p>Đầu ván cả bàn đổ xúc xắc một lượt để quyết định ai đi trước. Ai bằng điểm nhau thì đổ lại riêng nhóm đó cho tới khi phân định.</p>
              </section>

              {/* Lượt chơi */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Lượt chơi</h3>
                <ul className="space-y-1 ml-4 list-disc">
                  <li>Đổ 2 xúc xắc, đi theo số điểm.</li>
                  <li>Đổ đôi được đi thêm lượt.</li>
                  <li>Đổ đôi 3 lần liên tiếp thì vào tù.</li>
                  <li>Mỗi lượt có <b>30 giây không hoạt động</b> — cứ bấm một nút bất kỳ là đồng hồ chạy lại từ đầu.</li>
                </ul>
              </section>

              {/* Mua đất */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Mua đất</h3>
                <p>Dừng ở ô đất trống thì bạn chọn mua hoặc bỏ qua. <b>Bỏ qua thì ô đó vẫn thuộc ngân hàng</b> và chờ người sau — bản này không có đấu giá.</p>
              </section>

              {/* Tiền thuê */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Tiền thuê</h3>
                <ul className="space-y-1 ml-4 list-disc">
                  <li>Dừng ở đất người khác thì phải trả tiền thuê.</li>
                  <li>Sở hữu trọn nhóm màu thì thuê <b>gấp đôi</b> — nhưng chỉ áp dụng khi ô đó <b>chưa xây nhà</b>. Xây rồi thì tính theo bậc nhà.</li>
                  <li>Ô tiện ích tính theo bội số xúc xắc, không phải số tiền cố định.</li>
                </ul>
              </section>

              {/* Xây dựng */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Xây dựng</h3>
                <ul className="space-y-1 ml-4 list-disc">
                  <li><b>Chỉ xây được khi bạn đang đứng trên chính ô đất của mình.</b> Đây là điểm khác lớn nhất so với luật cờ tỷ phú quen thuộc.</li>
                  <li><b>Không cần</b> sở hữu trọn nhóm màu, và <b>không có</b> luật xây đều.</li>
                  <li>Lần đáp đầu tiên (lúc mua): xây được tối đa 4 nhà.</li>
                  <li>Từ lần đáp thứ hai trở đi: mở khoá nâng lên Khách Sạn.</li>
                  <li>Không xây được trên ô đang cầm cố.</li>
                </ul>
              </section>

              {/* Cầm cố */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Cầm cố</h3>
                <p>Thiếu tiền thì cầm cố đất để nhận <b>50%</b> giá mua. Chuộc lại tốn 50% cộng thêm 10% lãi. Ô đang cầm cố không thu tiền thuê và không xây được.</p>
              </section>

              {/* Nhà tù */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Nhà tù</h3>
                <ul className="space-y-1 ml-4 list-disc">
                  <li>Trả $50 để ra.</li>
                  <li>Dùng thẻ "Ra Tù Miễn Phí".</li>
                  <li>Hoặc đổ được xúc xắc đôi.</li>
                </ul>
              </section>

              {/* Ô Sân Bay */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2"><span aria-hidden="true">✈️</span> Ô Sân Bay (ô 20)</h3>
                <ul className="space-y-1 ml-4 list-disc">
                  <li>Mặc định bật; chủ phòng có thể tắt ở sảnh.</li>
                  <li>Đáp xuống ô này thì mua vé <b>$100</b> để bay tới bất kỳ ô đất trống nào, hoặc ô đất của chính bạn.</li>
                  <li>Bay <b>không</b> được thưởng tiền đi qua ô Bắt Đầu. Tới nơi thì xử lý như đáp xuống bình thường — nên bay về đất của mình là cách xây nhà chủ động.</li>
                </ul>
              </section>

              {/* Thẻ Cơ Hội / Quỹ Cộng Đồng */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Cơ Hội &amp; Quỹ Cộng Đồng</h3>
                <p>Tổng 32 lá (16 mỗi loại). Rút thẻ và làm theo nội dung ghi trên đó.</p>
              </section>

              {/* Đi qua ô GO */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Ô Bắt Đầu (GO)</h3>
                <p>Đi qua ô Bắt Đầu nhận $300, đáp <b>đúng</b> ô Bắt Đầu nhận $600.</p>
              </section>

              {/* Phá sản */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Phá sản</h3>
                <p>Nợ mà không đủ tiền thì bạn được gom tiền trước: bán nhà, cầm cố đất. Chỉ khi bán hết vẫn không đủ mới tính là phá sản, và toàn bộ tài sản chuyển cho chủ nợ.</p>
              </section>

              {/* Mẹo */}
              <section>
                <h3 className="font-bold text-emerald-400 mb-2"><span aria-hidden="true">💡</span> Mẹo chiến lược</h3>
                <p>Vì chỉ xây được khi đứng trên đất của mình, hãy mua những ô <b>gần nhau</b> để vòng nào cũng có cơ hội đáp lại mà nâng cấp. Và đừng quên ba cửa thắng nhanh — gom 4 nhà ga thường rẻ hơn nhiều so với đua xây khách sạn.</p>
              </section>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
