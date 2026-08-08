// ============================================================
// Modal hướng dẫn: render component THẬT của game với một ván GIẢ, rồi phủ overlay lên.
// Ván giả chỉ để nhìn — `pointer-events-none` nên bấm nhầm không làm gì.
// ============================================================

import { useState } from 'react';
import { GAME_VIEWS } from '../../games/registry';
import { TOI, type TourScript } from './types';
import { TourOverlay } from './TourOverlay';
import { danhDauDaXem } from './daXem';

interface Props {
  script: TourScript;
  onDong: () => void;
  /** Cảnh báo hiện ở đầu thẻ chú thích (dùng khi mở giữa ván thật). */
  canhBao?: string;
}

export function TourModal({ script, onDong, canhBao }: Props) {
  const [buoc, setBuoc] = useState(0);
  const step = script.steps[buoc];
  const View = GAME_VIEWS[script.gameId];

  const dong = () => {
    danhDauDaXem(script.gameId);
    onDong();
  };
  const sau = () => (buoc >= script.steps.length - 1 ? dong() : setBuoc(buoc + 1));
  const truoc = () => setBuoc((b) => Math.max(0, b - 1));

  return (
    <div className="fixed inset-0 z-[9990] bg-slate-950 overflow-hidden">
      {/*
        id="tour-san-khau" là BẮT BUỘC: TourOverlay chỉ tìm điểm neo bên trong thẻ này.
        Không có nó thì khi mở tour giữa ván thật, overlay sẽ bắt nhầm phần tử của ván thật.
      */}
      <div
        id="tour-san-khau"
        className="absolute inset-0 p-4 overflow-hidden pointer-events-none select-none"
        aria-hidden="true"
      >
        {View ? (
          <View
            view={step.view as Record<string, unknown>}
            playerId={TOI}
            isHost={false}
            sendAction={() => {}}
            restartGame={() => {}}
          />
        ) : (
          <p className="text-slate-500 text-sm">Chưa có giao diện cho game "{script.gameId}".</p>
        )}
      </div>

      <TourOverlay
        steps={script.steps}
        buoc={buoc}
        onTruoc={truoc}
        onSau={sau}
        onDong={dong}
        canhBao={canhBao}
      />
    </div>
  );
}
