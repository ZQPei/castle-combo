// Pure Web Audio API tactile tabletop SFX (zero external assets)

const STORAGE_KEY = 'castle-combo.sfx.v1';

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    try {
      if (localStorage.getItem(STORAGE_KEY) === 'off') this.enabled = false;
    } catch {
      // ignore
    }
  }

  ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggle() {
    this.enabled = !this.enabled;
    try {
      localStorage.setItem(STORAGE_KEY, this.enabled ? 'on' : 'off');
    } catch {
      // ignore
    }
    if (this.enabled) this.playCoin();
    return this.enabled;
  }

  tone(freq, { type = 'triangle', start = 0, duration = 0.12, gain = 0.08, endFreq = null } = {}) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCoin() {
    this.tone(1320, { type: 'triangle', duration: 0.08, gain: 0.08, endFreq: 1760 });
    this.tone(1980, { type: 'sine', start: 0.03, duration: 0.09, gain: 0.05 });
  }

  playKey() {
    this.tone(880, { type: 'sine', duration: 0.09, gain: 0.08 });
    this.tone(1174.66, { type: 'triangle', start: 0.05, duration: 0.14, gain: 0.08 });
  }

  playPlace() {
    this.tone(440, { type: 'triangle', duration: 0.1, gain: 0.08, endFreq: 554.37 });
    this.tone(659.25, { type: 'sine', start: 0.06, duration: 0.18, gain: 0.075 });
  }

  playFaceDown() {
    this.tone(330, { type: 'triangle', duration: 0.11, gain: 0.07 });
    this.tone(493.88, { type: 'sine', start: 0.06, duration: 0.14, gain: 0.07 });
  }

  playWin() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.tone(f, { type: 'triangle', start: i * 0.09, duration: 0.35, gain: 0.09 });
    });
  }
}

export const sound = new SoundEngine();
