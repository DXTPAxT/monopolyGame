/**
 * ThemeCenterDecoration.tsx — Hình ảnh động trang trí tâm bàn cờ theo chủ đề.
 * Đặt DƯỚI HUD (modals + dice) bằng cách dùng position y thấp hơn trong 3D scene.
 * Đã phóng to tối đa để lấp đầy toàn bộ khu vực trung tâm (600px x 600px).
 */

interface ThemeCenterDecorationProps {
  themeId: string;
}

export function ThemeCenterDecoration({ themeId }: ThemeCenterDecorationProps) {
  return (
    <div className="w-[600px] h-[600px] relative pointer-events-none select-none overflow-hidden rounded-3xl">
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

/* ─── NEON CASINO: Xúc xắc xoay + ánh neon lớn ─── */
function NeonDecoration() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      {/* Vòng sáng neon xoay chậm */}
      <div className="absolute w-[360px] h-[360px] rounded-full border-4 border-indigo-500/20 animate-[spin_15s_linear_infinite]" />
      <div className="absolute w-[480px] h-[480px] rounded-full border-2 border-cyan-500/10 animate-[spin_20s_linear_infinite_reverse]" />
      <div className="absolute w-[560px] h-[560px] rounded-full border border-pink-500/5 animate-[spin_35s_linear_infinite]" />
      {/* Emoji xúc xắc bay vòng quanh tầm xa */}
      <div className="absolute animate-center-orbit opacity-60">
        <span className="text-4xl">🎲</span>
      </div>
      <div className="absolute animate-center-orbit-reverse opacity-50">
        <span className="text-4xl">🎰</span>
      </div>
      {/* Trung tâm: logo phát sáng */}
      <div className="animate-center-pulse-glow text-7xl opacity-40">🃏</div>
    </div>
  );
}

/* ─── CLASSIC: Lá bài trôi + sòng bài lớn ─── */
function ClassicDecoration() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="absolute w-[400px] h-[400px] rounded-full border-2 border-emerald-600/20 animate-[spin_25s_linear_infinite]" />
      <div className="absolute w-[520px] h-[520px] rounded-full border border-slate-700/20 animate-[spin_40s_linear_infinite_reverse]" />
      {/* Ký hiệu bài xoay quanh */}
      <div className="absolute animate-center-orbit opacity-50">
        <span className="text-3xl">♠️</span>
      </div>
      <div className="absolute animate-center-orbit-reverse opacity-45">
        <span className="text-3xl">♦️</span>
      </div>
      <div className="absolute animate-drift-left opacity-35" style={{ top: '25%', animationDelay: '0s' }}>
        <span className="text-3xl">♣️</span>
      </div>
      <div className="absolute animate-drift-left opacity-30" style={{ top: '65%', animationDelay: '2.5s' }}>
        <span className="text-3xl">♥️</span>
      </div>
      <div className="animate-center-pulse-glow text-6xl opacity-30">🎩</div>
    </div>
  );
}

/* ─── TẾT VIỆT NAM: Pháo hoa + lì xì + mai vàng lớn ─── */
function TetDecoration() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="absolute w-[440px] h-[440px] rounded-full border-2 border-amber-500/20 animate-[spin_18s_linear_infinite]" />
      <div className="absolute w-[540px] h-[540px] rounded-full border border-red-500/10 animate-[spin_28s_linear_infinite_reverse]" />
      <div className="absolute animate-center-orbit opacity-60">
        <span className="text-4xl">🧧</span>
      </div>
      <div className="absolute animate-center-orbit-reverse opacity-50">
        <span className="text-4xl">🎆</span>
      </div>
      {/* Mai vàng rơi diện rộng */}
      <div className="absolute animate-sakura-fall opacity-60" style={{ left: '20%', animationDelay: '0s' }}>
        <span className="text-2xl">🌼</span>
      </div>
      <div className="absolute animate-sakura-fall opacity-50" style={{ left: '70%', animationDelay: '1.2s' }}>
        <span className="text-xl">🌼</span>
      </div>
      <div className="absolute animate-sakura-fall opacity-40" style={{ left: '40%', animationDelay: '2.4s' }}>
        <span className="text-2xl">🏮</span>
      </div>
      <div className="absolute animate-sakura-fall opacity-30" style={{ left: '85%', animationDelay: '3.6s' }}>
        <span className="text-xl">🌼</span>
      </div>
      <div className="animate-center-pulse-glow text-7xl opacity-40">🐲</div>
    </div>
  );
}

/* ─── CYBERPUNK: Mạch điện + code matrix chạy lớn ─── */
function CyberpunkDecoration() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      {/* Vòng neon hồng xoay */}
      <div className="absolute w-[400px] h-[400px] rounded-full border-4 border-fuchsia-500/25 animate-[spin_12s_linear_infinite]" />
      <div className="absolute w-[500px] h-[500px] rounded-full border-2 border-violet-400/15 animate-[spin_8s_linear_infinite_reverse]" />
      {/* Sét xoay */}
      <div className="absolute animate-center-orbit opacity-60">
        <span className="text-4xl">⚡</span>
      </div>
      <div className="absolute animate-center-orbit-reverse opacity-50">
        <span className="text-3xl">🔮</span>
      </div>
      {/* Code rain */}
      <div className="absolute animate-rain-drop opacity-40" style={{ left: '15%', animationDelay: '0s' }}>
        <span className="text-lg text-fuchsia-400 font-mono">01</span>
      </div>
      <div className="absolute animate-rain-drop opacity-30" style={{ left: '45%', animationDelay: '0.6s' }}>
        <span className="text-lg text-fuchsia-400 font-mono">10</span>
      </div>
      <div className="absolute animate-rain-drop opacity-35" style={{ left: '65%', animationDelay: '1.2s' }}>
        <span className="text-lg text-violet-400 font-mono">11</span>
      </div>
      <div className="absolute animate-rain-drop opacity-25" style={{ left: '85%', animationDelay: '1.8s' }}>
        <span className="text-lg text-fuchsia-300 font-mono">00</span>
      </div>
      <div className="animate-center-pulse-glow text-7xl opacity-40">🤖</div>
    </div>
  );
}

/* ─── ĐẠI DƯƠNG: Sứa + bọt biển + cá lớn ─── */
function OceanDecoration() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="absolute w-[420px] h-[420px] rounded-full border-2 border-cyan-400/20 animate-[spin_22s_linear_infinite]" />
      <div className="absolute w-[540px] h-[540px] rounded-full border border-blue-500/10 animate-[spin_32s_linear_infinite_reverse]" />
      {/* Bọt biển bay lên */}
      <div className="absolute animate-center-float opacity-50" style={{ left: '25%', top: '30%', animationDelay: '0s' }}>
        <span className="text-xl">🫧</span>
      </div>
      <div className="absolute animate-center-float opacity-45" style={{ left: '45%', top: '60%', animationDelay: '0.8s' }}>
        <span className="text-2xl">🫧</span>
      </div>
      <div className="absolute animate-center-float opacity-40" style={{ left: '75%', top: '40%', animationDelay: '1.6s' }}>
        <span className="text-xl">🫧</span>
      </div>
      {/* Sinh vật biển xoay */}
      <div className="absolute animate-center-orbit opacity-55">
        <span className="text-3xl">🐠</span>
      </div>
      <div className="absolute animate-center-orbit-reverse opacity-45">
        <span className="text-3xl">🐚</span>
      </div>
      <div className="absolute animate-drift-left opacity-35" style={{ top: '30%', animationDelay: '2s' }}>
        <span className="text-3xl">🦈</span>
      </div>
      <div className="animate-center-pulse-glow text-7xl opacity-35">🧜‍♀️</div>
    </div>
  );
}

/* ─── TÂY DU KÝ: Gậy như ý + mây vàng lớn ─── */
function WukongDecoration() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="absolute w-[380px] h-[380px] rounded-full border-4 border-amber-500/20 animate-[spin_16s_linear_infinite]" />
      <div className="absolute w-[500px] h-[500px] rounded-full border-2 border-red-650/10 animate-[spin_26s_linear_infinite_reverse]" />
      {/* Mây vàng trôi rộng */}
      <div className="absolute animate-drift-left opacity-50" style={{ top: '20%', animationDelay: '0s' }}>
        <span className="text-4xl">☁️</span>
      </div>
      <div className="absolute animate-drift-left opacity-40" style={{ top: '55%', animationDelay: '2.5s' }}>
        <span className="text-3xl">☁️</span>
      </div>
      {/* Vật phẩm thần thoại xoay */}
      <div className="absolute animate-center-orbit opacity-60">
        <span className="text-3xl">🍑</span>
      </div>
      <div className="absolute animate-center-orbit-reverse opacity-50">
        <span className="text-3xl">🔥</span>
      </div>
      <div className="absolute animate-center-float opacity-45" style={{ animationDelay: '1s' }}>
        <span className="text-2xl">⭐</span>
      </div>
      <div className="animate-center-pulse-glow text-7xl opacity-40">🐵</div>
    </div>
  );
}

/* ─── GALAXY: Hành tinh xoay + sao lớn ─── */
function GalaxyDecoration() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      {/* Vòng xoay tinh vân */}
      <div className="absolute w-[460px] h-[460px] rounded-full border-2 border-purple-500/20 animate-galaxy-spin" />
      <div className="absolute w-[560px] h-[560px] rounded-full border border-indigo-450/10 animate-[spin_30s_linear_infinite_reverse]" />
      {/* Hành tinh xoay quanh */}
      <div className="absolute animate-center-orbit opacity-65">
        <span className="text-3xl">🪐</span>
      </div>
      <div className="absolute animate-center-orbit-reverse opacity-55">
        <span className="text-3xl">🌍</span>
      </div>
      {/* Sao nhấp nháy khắp nơi */}
      <div className="absolute animate-twinkle opacity-60" style={{ left: '15%', top: '20%' }}>
        <span className="text-lg">✨</span>
      </div>
      <div className="absolute animate-twinkle opacity-50" style={{ left: '80%', top: '25%', animationDelay: '0.5s' }}>
        <span className="text-lg">⭐</span>
      </div>
      <div className="absolute animate-twinkle opacity-45" style={{ left: '35%', top: '75%', animationDelay: '1s' }}>
        <span className="text-lg">💫</span>
      </div>
      <div className="absolute animate-twinkle opacity-40" style={{ left: '85%', top: '70%', animationDelay: '1.5s' }}>
        <span className="text-lg">✨</span>
      </div>
      <div className="animate-center-pulse-glow text-7xl opacity-35">🚀</div>
    </div>
  );
}

/* ─── SAKURA: Hoa anh đào rơi rực rỡ toàn màn ─── */
function SakuraDecoration() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="absolute w-[420px] h-[420px] rounded-full border-2 border-pink-400/15 animate-[spin_25s_linear_infinite]" />
      <div className="absolute w-[520px] h-[520px] rounded-full border border-rose-500/5 animate-[spin_35s_linear_infinite_reverse]" />
      {/* Cánh hoa rơi rậm rạp */}
      <div className="absolute animate-sakura-fall opacity-65" style={{ left: '10%', animationDelay: '0s' }}>
        <span className="text-2xl">🌸</span>
      </div>
      <div className="absolute animate-sakura-fall opacity-60" style={{ left: '45%', animationDelay: '0.8s' }}>
        <span className="text-xl">🌸</span>
      </div>
      <div className="absolute animate-sakura-fall opacity-55" style={{ left: '80%', animationDelay: '1.6s' }}>
        <span className="text-2xl">🌸</span>
      </div>
      <div className="absolute animate-sakura-fall opacity-50" style={{ left: '30%', animationDelay: '2.4s' }}>
        <span className="text-lg">🌸</span>
      </div>
      <div className="absolute animate-sakura-fall opacity-40" style={{ left: '60%', animationDelay: '1.2s' }}>
        <span className="text-xl">🌸</span>
      </div>
      <div className="absolute animate-sakura-fall opacity-35" style={{ left: '90%', animationDelay: '3s' }}>
        <span className="text-lg">💮</span>
      </div>
      {/* Cánh hoa xoay */}
      <div className="absolute animate-center-orbit opacity-45">
        <span className="text-2xl">🌺</span>
      </div>
      <div className="animate-center-pulse-glow text-7xl opacity-35">⛩️</div>
    </div>
  );
}
