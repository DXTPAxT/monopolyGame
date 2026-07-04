/**
 * ThemeCenterDecoration.tsx — Hình ảnh động trang trí tâm bàn cờ theo chủ đề.
 * Đặt DƯỚI HUD (modals + dice) bằng cách dùng position y thấp hơn trong 3D scene.
 * pointer-events: none để không cản tương tác với bàn cờ.
 */

interface ThemeCenterDecorationProps {
  themeId: string;
}

export function ThemeCenterDecoration({ themeId }: ThemeCenterDecorationProps) {
  return (
    <div className="w-[280px] h-[280px] relative pointer-events-none select-none overflow-hidden">
      {themeId === 'neon' && <NeonDecoration />}
      {themeId === 'classic' && <ClassicDecoration />}
      {themeId === 'tet' && <TetDecoration />}
      {themeId === 'cyberpunk' && <CyberpunkDecoration />}
      {themeId === 'ocean' && <OceanDecoration />}
      {themeId === 'wukong' && <WukongDecoration />}
      {themeId === 'galaxy' && <GalaxyDecoration />}
      {themeId === 'sakura' && <SakuraDecoration />}
    </div>
  );
}

/* ─── NEON CASINO: Xúc xắc xoay + ánh neon indigo ─── */
function NeonDecoration() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      {/* Vòng sáng neon xoay chậm */}
      <div className="absolute w-32 h-32 rounded-full border-2 border-indigo-500/20 animate-[spin_15s_linear_infinite]" />
      <div className="absolute w-44 h-44 rounded-full border border-cyan-500/10 animate-[spin_20s_linear_infinite_reverse]" />
      {/* Emoji xúc xắc bay vòng quanh */}
      <div className="absolute animate-center-orbit opacity-50">
        <span className="text-2xl">🎲</span>
      </div>
      <div className="absolute animate-center-orbit-reverse opacity-40">
        <span className="text-xl">🎰</span>
      </div>
      {/* Trung tâm: logo phát sáng */}
      <div className="animate-center-pulse-glow text-3xl opacity-30">🃏</div>
    </div>
  );
}

/* ─── CLASSIC: Lá bài trôi + sòng bài ─── */
function ClassicDecoration() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="absolute w-36 h-36 rounded-full border border-emerald-600/15 animate-[spin_25s_linear_infinite]" />
      <div className="absolute animate-center-orbit opacity-40">
        <span className="text-xl">♠️</span>
      </div>
      <div className="absolute animate-center-orbit-reverse opacity-35">
        <span className="text-xl">♦️</span>
      </div>
      <div className="absolute animate-drift-left opacity-30" style={{ animationDelay: '1s' }}>
        <span className="text-lg">♣️</span>
      </div>
      <div className="absolute animate-drift-left opacity-25" style={{ animationDelay: '3s' }}>
        <span className="text-lg">♥️</span>
      </div>
      <div className="animate-center-pulse-glow text-3xl opacity-25">🎩</div>
    </div>
  );
}

/* ─── TẾT VIỆT NAM: Pháo hoa + lì xì + mai vàng ─── */
function TetDecoration() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="absolute w-40 h-40 rounded-full border border-amber-500/15 animate-[spin_18s_linear_infinite]" />
      <div className="absolute animate-center-orbit opacity-50">
        <span className="text-2xl">🧧</span>
      </div>
      <div className="absolute animate-center-orbit-reverse opacity-40">
        <span className="text-xl">🎆</span>
      </div>
      {/* Mai vàng rơi */}
      <div className="absolute animate-sakura-fall opacity-50" style={{ left: '30%', animationDelay: '0s' }}>
        <span className="text-base">🌼</span>
      </div>
      <div className="absolute animate-sakura-fall opacity-40" style={{ left: '60%', animationDelay: '1.5s' }}>
        <span className="text-sm">🌼</span>
      </div>
      <div className="absolute animate-sakura-fall opacity-30" style={{ left: '45%', animationDelay: '2.8s' }}>
        <span className="text-base">🏮</span>
      </div>
      <div className="animate-center-pulse-glow text-3xl opacity-30">🐲</div>
    </div>
  );
}

/* ─── CYBERPUNK: Mạch điện + code matrix chạy + ⚡ ─── */
function CyberpunkDecoration() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      {/* Vòng neon hồng xoay */}
      <div className="absolute w-36 h-36 rounded-full border-2 border-fuchsia-500/25 animate-[spin_12s_linear_infinite]" />
      <div className="absolute w-28 h-28 rounded-full border border-violet-400/15 animate-[spin_8s_linear_infinite_reverse]" />
      {/* Sét xoay */}
      <div className="absolute animate-center-orbit opacity-50">
        <span className="text-2xl">⚡</span>
      </div>
      <div className="absolute animate-center-orbit-reverse opacity-40">
        <span className="text-xl">🔮</span>
      </div>
      {/* Code rain */}
      <div className="absolute animate-rain-drop opacity-30" style={{ left: '25%', animationDelay: '0s' }}>
        <span className="text-xs text-fuchsia-400 font-mono">01</span>
      </div>
      <div className="absolute animate-rain-drop opacity-25" style={{ left: '55%', animationDelay: '0.8s' }}>
        <span className="text-xs text-fuchsia-400 font-mono">10</span>
      </div>
      <div className="absolute animate-rain-drop opacity-20" style={{ left: '75%', animationDelay: '1.6s' }}>
        <span className="text-xs text-violet-400 font-mono">11</span>
      </div>
      <div className="animate-center-pulse-glow text-3xl opacity-30">🤖</div>
    </div>
  );
}

/* ─── ĐẠI DƯƠNG: Sứa + bọt biển + cá ─── */
function OceanDecoration() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="absolute w-40 h-40 rounded-full border border-cyan-400/15 animate-[spin_22s_linear_infinite]" />
      {/* Bọt biển bay lên */}
      <div className="absolute animate-center-float opacity-40" style={{ animationDelay: '0s' }}>
        <span className="text-xs">🫧</span>
      </div>
      <div className="absolute animate-center-float opacity-35" style={{ left: '35%', top: '40%', animationDelay: '0.7s' }}>
        <span className="text-sm">🫧</span>
      </div>
      <div className="absolute animate-center-float opacity-30" style={{ left: '65%', top: '50%', animationDelay: '1.4s' }}>
        <span className="text-xs">🫧</span>
      </div>
      {/* Sinh vật biển xoay */}
      <div className="absolute animate-center-orbit opacity-45">
        <span className="text-xl">🐠</span>
      </div>
      <div className="absolute animate-center-orbit-reverse opacity-35">
        <span className="text-lg">🐚</span>
      </div>
      <div className="absolute animate-drift-left opacity-25" style={{ animationDelay: '2s' }}>
        <span className="text-base">🦈</span>
      </div>
      <div className="animate-center-pulse-glow text-3xl opacity-25">🧜‍♀️</div>
    </div>
  );
}

/* ─── TÂY DU KÝ: Gậy như ý + mây vàng + quả đào ─── */
function WukongDecoration() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="absolute w-36 h-36 rounded-full border-2 border-amber-500/20 animate-[spin_16s_linear_infinite]" />
      {/* Mây vàng trôi */}
      <div className="absolute animate-drift-left opacity-40" style={{ top: '30%', animationDelay: '0s' }}>
        <span className="text-2xl">☁️</span>
      </div>
      <div className="absolute animate-drift-left opacity-30" style={{ top: '55%', animationDelay: '2.5s' }}>
        <span className="text-xl">☁️</span>
      </div>
      {/* Vật phẩm thần thoại xoay */}
      <div className="absolute animate-center-orbit opacity-50">
        <span className="text-xl">🍑</span>
      </div>
      <div className="absolute animate-center-orbit-reverse opacity-40">
        <span className="text-xl">🔥</span>
      </div>
      <div className="absolute animate-center-float opacity-35" style={{ animationDelay: '1s' }}>
        <span className="text-lg">⭐</span>
      </div>
      <div className="animate-center-pulse-glow text-3xl opacity-30">🐵</div>
    </div>
  );
}

/* ─── GALAXY: Hành tinh xoay + sao lấp lánh + tinh vân ─── */
function GalaxyDecoration() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      {/* Vòng xoay tinh vân */}
      <div className="absolute w-44 h-44 rounded-full border border-purple-500/15 animate-galaxy-spin" />
      <div className="absolute w-32 h-32 rounded-full border border-indigo-400/10 animate-[spin_30s_linear_infinite_reverse]" />
      {/* Hành tinh xoay quanh */}
      <div className="absolute animate-center-orbit opacity-50">
        <span className="text-xl">🪐</span>
      </div>
      <div className="absolute animate-center-orbit-reverse opacity-40">
        <span className="text-base">🌍</span>
      </div>
      {/* Sao nhấp nháy */}
      <div className="absolute animate-twinkle opacity-50" style={{ left: '20%', top: '25%' }}>
        <span className="text-xs">✨</span>
      </div>
      <div className="absolute animate-twinkle opacity-40" style={{ left: '70%', top: '30%', animationDelay: '0.7s' }}>
        <span className="text-xs">⭐</span>
      </div>
      <div className="absolute animate-twinkle opacity-35" style={{ left: '40%', top: '70%', animationDelay: '1.4s' }}>
        <span className="text-xs">💫</span>
      </div>
      <div className="absolute animate-twinkle opacity-30" style={{ left: '80%', top: '65%', animationDelay: '2.1s' }}>
        <span className="text-xs">✨</span>
      </div>
      <div className="animate-center-pulse-glow text-3xl opacity-25">🚀</div>
    </div>
  );
}

/* ─── SAKURA: Hoa anh đào rơi nhẹ nhàng + cánh hoa ─── */
function SakuraDecoration() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="absolute w-40 h-40 rounded-full border border-pink-400/10 animate-[spin_25s_linear_infinite]" />
      {/* Cánh hoa rơi — nhiều lớp, nhiều vị trí */}
      <div className="absolute animate-sakura-fall opacity-50" style={{ left: '20%', animationDelay: '0s' }}>
        <span className="text-base">🌸</span>
      </div>
      <div className="absolute animate-sakura-fall opacity-45" style={{ left: '50%', animationDelay: '1s' }}>
        <span className="text-sm">🌸</span>
      </div>
      <div className="absolute animate-sakura-fall opacity-40" style={{ left: '75%', animationDelay: '2s' }}>
        <span className="text-base">🌸</span>
      </div>
      <div className="absolute animate-sakura-fall opacity-35" style={{ left: '35%', animationDelay: '0.5s' }}>
        <span className="text-xs">🌸</span>
      </div>
      <div className="absolute animate-sakura-fall opacity-30" style={{ left: '60%', animationDelay: '2.5s' }}>
        <span className="text-sm">🌸</span>
      </div>
      {/* Cánh hoa xoay */}
      <div className="absolute animate-center-orbit opacity-35">
        <span className="text-lg">🌺</span>
      </div>
      <div className="animate-center-pulse-glow text-3xl opacity-25">⛩️</div>
    </div>
  );
}
