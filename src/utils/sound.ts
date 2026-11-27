let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioContextCtor) {
      audioCtx = new AudioContextCtor();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function vibrate(pattern: number | number[], enabled: boolean) {
  if (!enabled) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore vibration failures in restricted webviews
    }
  }
}

export const hapticFx = {
  tap(enabled: boolean) {
    vibrate(10, enabled);
  },
  flip(enabled: boolean) {
    vibrate(14, enabled);
  },
  agentHit(enabled: boolean) {
    vibrate([18, 35, 22], enabled);
  },
  neutralHit(enabled: boolean) {
    vibrate(25, enabled);
  },
  assassinHit(enabled: boolean) {
    vibrate([70, 40, 120], enabled);
  },
  victory(enabled: boolean) {
    vibrate([20, 40, 20, 40, 50], enabled);
  },
  timerEnd(enabled: boolean) {
    vibrate([60, 50, 60, 50, 80], enabled);
  },
};

export const soundFx = {
  flip(enabled: boolean, haptics = false) {
    hapticFx.flip(haptics);
    if (!enabled) return;
    playTone(320, 0.07, 'triangle', 0.06);
    playTone(460, 0.06, 'sine', 0.04, 0.03);
  },
  agentHit(enabled: boolean, haptics = false) {
    hapticFx.agentHit(haptics);
    if (!enabled) return;
    playTone(523.25, 0.11, 'triangle', 0.07);
    playTone(659.25, 0.14, 'triangle', 0.07, 0.06);
  },
  neutralHit(enabled: boolean, haptics = false) {
    hapticFx.neutralHit(haptics);
    if (!enabled) return;
    playTone(300, 0.12, 'sine', 0.06);
    playTone(250, 0.15, 'sine', 0.05, 0.08);
  },
  assassinHit(enabled: boolean, haptics = false) {
    hapticFx.assassinHit(haptics);
    if (!enabled) return;
    playTone(185, 0.25, 'sawtooth', 0.07);
    playTone(130, 0.42, 'sawtooth', 0.07, 0.15);
  },
  victory(enabled: boolean, haptics = false) {
    hapticFx.victory(haptics);
    if (!enabled) return;
    playTone(523.25, 0.14, 'triangle', 0.08, 0);
    playTone(659.25, 0.14, 'triangle', 0.08, 0.1);
    playTone(783.99, 0.16, 'triangle', 0.08, 0.2);
    playTone(1046.5, 0.35, 'triangle', 0.09, 0.32);
  },
  timerEnd(enabled: boolean, haptics = false) {
    hapticFx.timerEnd(haptics);
    if (!enabled) return;
    playTone(880, 0.12, 'square', 0.05, 0);
    playTone(880, 0.12, 'square', 0.05, 0.18);
    playTone(660, 0.24, 'square', 0.06, 0.36);
  },
};
