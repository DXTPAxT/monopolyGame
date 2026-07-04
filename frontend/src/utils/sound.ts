let audioCtx: AudioContext | null = null;

let muted: boolean = (() => {
  try { return localStorage.getItem('ctp_muted') === '1'; } catch { return false; }
})();

export function setSoundMuted(v: boolean) {
  muted = v;
  try { localStorage.setItem('ctp_muted', v ? '1' : '0'); } catch { /* ignore */ }
}

export function isSoundMuted(): boolean {
  return muted;
}

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

export function playDiceSound() {
  if (muted) return;
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    // Tạo chuỗi âm thanh xóc xúc xắc (rattling noise)
    for (let i = 0; i < 6; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(120 + Math.random() * 240, now + i * 0.06);
      
      gain.gain.setValueAtTime(0.12, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.005, now + i * 0.06 + 0.05);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.05);
    }
  } catch (e) {
    console.warn('Web Audio error:', e);
  }
}

export function playCoinsSound() {
  if (muted) return;
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    // Âm thanh leng keng tiền xu khi mua đất / nhận tiền
    const freqs = [587.33, 880.00, 1174.66, 1760.00]; // D5, A5, D6, A6
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.05);
      
      gain.gain.setValueAtTime(0.08, now + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.2);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(now + idx * 0.05);
      osc.stop(now + idx * 0.05 + 0.2);
    });
  } catch (e) {
    console.warn('Web Audio error:', e);
  }
}

export function playPaySound() {
  if (muted) return;
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    // Âm thanh khi thanh toán tiền thuê / nộp thuế (hơi trầm xuống)
    const freqs = [987.77, 783.99, 587.33]; // B5, G5, D5
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      
      gain.gain.setValueAtTime(0.06, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.15);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.15);
    });
  } catch (e) {
    console.warn('Web Audio error:', e);
  }
}

export function playSadSound() {
  if (muted) return;
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    // Âm thanh trầm buồn khi phá sản
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.linearRampToValueAtTime(90, now + 0.7);
    
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.linearRampToValueAtTime(0.001, now + 0.7);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.7);
  } catch (e) {
    console.warn('Web Audio error:', e);
  }
}

export function playClickSound() {
  if (muted) return;
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, now);
    
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.06);
  } catch (e) {
    console.warn('Web Audio error:', e);
  }
}

export function playDiceRollingSound() {
  if (muted) return;
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    // 1. Rattle sound during 800ms rolling (14 quick clicks)
    const clickCount = 14;
    for (let i = 0; i < clickCount; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140 + Math.random() * 200, now + i * 0.05);
      
      gain.gain.setValueAtTime(0.07, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.005, now + i * 0.05 + 0.045);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.045);
    }

    // 2. Impact 1 (Die 1 settles) around 0.8s (low thud sound)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(80, now + 0.8);
    osc1.frequency.exponentialRampToValueAtTime(30, now + 0.95);
    gain1.gain.setValueAtTime(0.2, now + 0.8);
    gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.95);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now + 0.8);
    osc1.stop(now + 0.95);

    // 3. Impact 2 (Die 2 settles) around 0.95s
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(75, now + 0.95);
    osc2.frequency.exponentialRampToValueAtTime(30, now + 1.1);
    gain2.gain.setValueAtTime(0.2, now + 0.95);
    gain2.gain.exponentialRampToValueAtTime(0.01, now + 1.1);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.95);
    osc2.stop(now + 1.1);

  } catch (e) {
    console.warn('Web Audio error:', e);
  }
}

export function playTokenMoveSound(skinId: string) {
  if (muted) return;
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    switch (skinId) {
      case 'rocket': {
        // Space whoosh laser / jet engine thrust
        osc.type = 'sine';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(1400, now + 0.16);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        break;
      }
      case 'car': {
        // Sports car engine vroom
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(130, now);
        osc.frequency.linearRampToValueAtTime(320, now + 0.18);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        break;
      }
      case 'motorbike': {
        // Motorcycle high-pitched brap rev
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.linearRampToValueAtTime(450, now + 0.15);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        break;
      }
      case 'dragon': {
        // Majestic wings flap / growl swoosh
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(100, now);
        osc.frequency.linearRampToValueAtTime(50, now + 0.22);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        break;
      }
      case 'tiger': {
        // Leaping tiger pounce / low growl
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(90, now);
        osc.frequency.linearRampToValueAtTime(45, now + 0.25);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        break;
      }
      case 'hat': {
        // Windy leaf drift airy float
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, now);
        osc.frequency.exponentialRampToValueAtTime(700, now + 0.16);
        gain.gain.setValueAtTime(0.03, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        break;
      }
      case 'pho': {
        // Squishy bubbly wobble pop
        osc.type = 'sine';
        osc.frequency.setValueAtTime(450, now);
        osc.frequency.linearRampToValueAtTime(700, now + 0.08);
        osc.frequency.linearRampToValueAtTime(300, now + 0.16);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        break;
      }
      case 'coconut': {
        // Hollow shell wood knock
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(240, now);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        break;
      }
      case 'ufo': {
        // UFO tia laser beam — tần số tăng nhanh kiểu ngoài hành tinh
        osc.type = 'sine';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(2000, now + 0.12);
        osc.frequency.exponentialRampToValueAtTime(800, now + 0.2);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        break;
      }
      case 'phoenix': {
        // Phượng hoàng — tiếng kêu lửa, cao vút rồi lượn xuống
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(1800, now + 0.08);
        osc.frequency.exponentialRampToValueAtTime(600, now + 0.2);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        break;
      }
      case 'ninja': {
        // Ninja — swoosh gió cắt không khí, nhanh + sắc
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(2000, now);
        osc.frequency.exponentialRampToValueAtTime(200, now + 0.1);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        break;
      }
      case 'mermaid': {
        // Nàng tiên cá — splash bubble mềm mại
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.linearRampToValueAtTime(900, now + 0.06);
        osc.frequency.linearRampToValueAtTime(400, now + 0.12);
        osc.frequency.linearRampToValueAtTime(700, now + 0.18);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        break;
      }
      case 'robot': {
        // Robot — beep-boop 8-bit, 2 nốt nhanh
        osc.type = 'square';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(660, now + 0.06);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.setValueAtTime(0.04, now + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        break;
      }
      case 'unicorn': {
        // Kỳ lân — arpeggio ma thuật lung linh C5-E5-G5-C6
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523, now);
        osc.frequency.setValueAtTime(659, now + 0.04);
        osc.frequency.setValueAtTime(784, now + 0.08);
        osc.frequency.setValueAtTime(1047, now + 0.12);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        break;
      }
      case 'octopus': {
        // Bạch tuộc — squelch nhớp nhép, tần số nhảy bất thường
        osc.type = 'sine';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.linearRampToValueAtTime(500, now + 0.04);
        osc.frequency.linearRampToValueAtTime(150, now + 0.08);
        osc.frequency.linearRampToValueAtTime(400, now + 0.12);
        osc.frequency.linearRampToValueAtTime(100, now + 0.16);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        break;
      }
      case 'ghost': {
        // Ma quỷ — woo~oo rùng rợn, tần số thấp lên xuống
        osc.type = 'sine';
        osc.frequency.setValueAtTime(250, now);
        osc.frequency.linearRampToValueAtTime(400, now + 0.1);
        osc.frequency.linearRampToValueAtTime(200, now + 0.2);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        break;
      }
      case 'crown': {
        // Vương miện — fanfare hoàng gia G4-B4-D5
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(392, now);
        osc.frequency.setValueAtTime(494, now + 0.06);
        osc.frequency.setValueAtTime(587, now + 0.12);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        break;
      }
      case 'diamond': {
        // Kim cương — bling lấp lánh sắc sảo, tần số cao
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1500, now);
        osc.frequency.exponentialRampToValueAtTime(3000, now + 0.05);
        osc.frequency.exponentialRampToValueAtTime(2000, now + 0.1);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        break;
      }
      case 'astronaut': {
        // Phi hành gia — radio vũ trụ, static + beep xa xôi
        osc.type = 'square';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.setValueAtTime(1000, now + 0.04);
        osc.frequency.setValueAtTime(600, now + 0.08);
        gain.gain.setValueAtTime(0.03, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        break;
      }
      case 'cat': {
        // Mèo thần tài — meo~ dễ thương, tần số đi xuống mềm
        osc.type = 'sine';
        osc.frequency.setValueAtTime(700, now);
        osc.frequency.linearRampToValueAtTime(500, now + 0.08);
        osc.frequency.linearRampToValueAtTime(600, now + 0.14);
        osc.frequency.linearRampToValueAtTime(350, now + 0.2);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        break;
      }
      default: {
        // Default crisp board game token pop
        osc.type = 'sine';
        osc.frequency.setValueAtTime(650, now);
        osc.frequency.exponentialRampToValueAtTime(950, now + 0.07);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        break;
      }
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.25);
  } catch (e) {
    console.warn('Web Audio error:', e);
  }
}

/** Âm thanh khi mua đất thành công — cha-ching đầu tư vui vẻ */
export function playBuyPropertySound() {
  if (muted) return;
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(0.07, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.12);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now + idx * 0.07); osc.stop(now + idx * 0.07 + 0.12);
    });
  } catch (e) { console.warn('Web Audio error:', e); }
}

/** Âm thanh khi xây nhà — búa đập 2 nhát */
export function playBuildHouseSound() {
  if (muted) return;
  try {
    const ctx = getAudioContext(); const now = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = 'triangle'; osc.frequency.setValueAtTime(200, now + i * 0.12);
      osc.frequency.exponentialRampToValueAtTime(80, now + i * 0.12 + 0.08);
      gain.gain.setValueAtTime(0.12, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.005, now + i * 0.12 + 0.08);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now + i * 0.12); osc.stop(now + i * 0.12 + 0.08);
    }
  } catch (e) { console.warn('Web Audio error:', e); }
}

/** Âm thanh khi xây khách sạn — fanfare hoành tráng (G4 B4 D5 G5) */
export function playBuildHotelSound() {
  if (muted) return;
  try {
    const ctx = getAudioContext(); const now = ctx.currentTime;
    [392, 494, 587, 784].forEach((freq, idx) => {
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = 'triangle'; osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(0.08, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.18);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now + idx * 0.06); osc.stop(now + idx * 0.06 + 0.18);
    });
  } catch (e) { console.warn('Web Audio error:', e); }
}

/** Rút thẻ — swoosh lật thẻ + ding reveal */
export function playDrawCardSound() {
  if (muted) return;
  try {
    const ctx = getAudioContext(); const now = ctx.currentTime;
    const o1 = ctx.createOscillator(); const g1 = ctx.createGain();
    o1.type = 'sawtooth'; o1.frequency.setValueAtTime(400, now);
    o1.frequency.exponentialRampToValueAtTime(1200, now + 0.08);
    g1.gain.setValueAtTime(0.04, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    o1.connect(g1); g1.connect(ctx.destination); o1.start(now); o1.stop(now + 0.08);
    const o2 = ctx.createOscillator(); const g2 = ctx.createGain();
    o2.type = 'sine'; o2.frequency.setValueAtTime(880, now + 0.1);
    g2.gain.setValueAtTime(0.06, now + 0.1);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    o2.connect(g2); g2.connect(ctx.destination); o2.start(now + 0.1); o2.stop(now + 0.25);
  } catch (e) { console.warn('Web Audio error:', e); }
}

/** Bắt đầu lượt — notification nhỏ */
export function playTurnStartSound() {
  if (muted) return;
  try {
    const ctx = getAudioContext(); const now = ctx.currentTime;
    const osc = ctx.createOscillator(); const gain = ctx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(660, now);
    osc.frequency.setValueAtTime(880, now + 0.06);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain); gain.connect(ctx.destination); osc.start(now); osc.stop(now + 0.12);
  } catch (e) { console.warn('Web Audio error:', e); }
}

/** Thắng cuộc — victory fanfare (C5 E5 G5 C6 E6) */
export function playVictorySound() {
  if (muted) return;
  try {
    const ctx = getAudioContext(); const now = ctx.currentTime;
    [523, 659, 784, 1047, 1319].forEach((freq, idx) => {
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = 'triangle'; osc.frequency.setValueAtTime(freq, now + idx * 0.1);
      gain.gain.setValueAtTime(0.08, now + idx * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.002, now + idx * 0.1 + 0.3);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now + idx * 0.1); osc.stop(now + idx * 0.1 + 0.3);
    });
  } catch (e) { console.warn('Web Audio error:', e); }
}

/** Vào tù — sắt rung + cửa đóng sầm */
export function playJailSound() {
  if (muted) return;
  try {
    const ctx = getAudioContext(); const now = ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = 'triangle'; osc.frequency.setValueAtTime(300 + Math.random() * 200, now + i * 0.06);
      gain.gain.setValueAtTime(0.08, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.005, now + i * 0.06 + 0.05);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now + i * 0.06); osc.stop(now + i * 0.06 + 0.05);
    }
    const o2 = ctx.createOscillator(); const g2 = ctx.createGain();
    o2.type = 'sine'; o2.frequency.setValueAtTime(60, now + 0.3);
    o2.frequency.exponentialRampToValueAtTime(25, now + 0.5);
    g2.gain.setValueAtTime(0.15, now + 0.3);
    g2.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
    o2.connect(g2); g2.connect(ctx.destination); o2.start(now + 0.3); o2.stop(now + 0.5);
  } catch (e) { console.warn('Web Audio error:', e); }
}

/** Trả tiền thuê / thuế — tiếng "whomp" trầm buồn */
export function playPaySound() {
  if (muted) return;
  try {
    const ctx = getAudioContext(); const now = ctx.currentTime;
    const osc = ctx.createOscillator(); const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(100, now + 0.25);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.25);
  } catch (e) { console.warn('Web Audio error:', e); }
}

/** Phá sản — tiếng buồn xuống thấp dần */
export function playSadSound() {
  if (muted) return;
  try {
    const ctx = getAudioContext(); const now = ctx.currentTime;
    const notes = [392, 330, 262, 196]; // G4 E4 C4 G3 — đi xuống
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = 'triangle'; osc.frequency.setValueAtTime(freq, now + idx * 0.15);
      gain.gain.setValueAtTime(0.07, now + idx * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.15 + 0.2);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now + idx * 0.15); osc.stop(now + idx * 0.15 + 0.2);
    });
  } catch (e) { console.warn('Web Audio error:', e); }
}

