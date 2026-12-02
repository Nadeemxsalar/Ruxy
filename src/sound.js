const SOUND_KEY = 'thele-se-taj-mute-v1';

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.noiseBuf = null;
    this.muted = false;
    try {
      this.muted = localStorage.getItem(SOUND_KEY) === '1';
    } catch (e) {}
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.noiseBuf = this.createNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  createNoiseBuffer(ctx) {
    const len = ctx.sampleRate * 0.5;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  setMuted(val) {
    this.muted = !!val;
    try {
      localStorage.setItem(SOUND_KEY, this.muted ? '1' : '0');
    } catch (e) {}
  }

  toggleMute() {
    this.setMuted(!this.muted);
    if (!this.muted) this.click();
    return this.muted;
  }

  isMuted() {
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.12, delay = 0, endFreq = null) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.015, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur, filterFreq, vol = 0.08, delay = 0, q = 1.2, filterType = 'bandpass') {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuf) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, t);
    filter.Q.setValueAtTime(q, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  // Chalne ya daudne ka realistic footstep
  step(sprinting = false) {
    const pitch = (sprinting ? 210 : 165) + Math.random() * 45;
    this.noise(sprinting ? 0.065 : 0.05, pitch * 2.4, sprinting ? 0.055 : 0.032, 0, 1.5, 'lowpass');
    this.tone(pitch * 0.55, 0.045, 'triangle', sprinting ? 0.04 : 0.024, 0, 48);
  }

  jump() {
    this.tone(180, 0.16, 'sine', 0.09, 0, 390);
    this.noise(0.09, 700, 0.035, 0, 1.1, 'bandpass');
  }

  land() {
    this.noise(0.08, 280, 0.07, 0, 1, 'lowpass');
    this.tone(110, 0.07, 'triangle', 0.06, 0, 45);
  }

  // Metallic sikka uthane ki awaaz
  coin() {
    const base = 1180 + Math.random() * 90;
    this.tone(base, 0.11, 'sine', 0.1, 0);
    this.tone(base * 1.498, 0.22, 'sine', 0.11, 0.055);
    this.tone(base * 2.0, 0.16, 'triangle', 0.04, 0.055);
  }

  // Dukaan se cash collect karne ki awaaz
  cash() {
    this.noise(0.06, 2600, 0.045, 0, 1.8, 'highpass');
    this.tone(880, 0.09, 'triangle', 0.09, 0.01);
    this.tone(1320, 0.16, 'sine', 0.1, 0.06);
  }

  // Business kharidna / upgrade / manager hire
  upgrade() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.tone(f, 0.22, idx === 3 ? 'triangle' : 'sine', 0.1, idx * 0.065);
    });
  }

  // Naya stage unlock hone par
  stageUp() {
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((f, idx) => {
      this.tone(f, 0.34, 'triangle', 0.12, idx * 0.08);
    });
  }

  // Map se Direct Arrive (teleport) karne par
  teleport() {
    this.noise(0.26, 1200, 0.06, 0, 1.2, 'bandpass');
    this.tone(240, 0.24, 'sine', 0.1, 0, 880);
    this.tone(480, 0.22, 'triangle', 0.07, 0.08, 1240);
  }

  // Golden Briefcase jackpot
  briefcase() {
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((f, idx) => {
      this.tone(f, 0.25, 'sine', 0.11, idx * 0.055);
    });
  }

  // Mission reward claim
  mission() {
    this.tone(659.25, 0.14, 'triangle', 0.1, 0);
    this.tone(880, 0.16, 'triangle', 0.1, 0.07);
    this.tone(1318.5, 0.28, 'sine', 0.11, 0.14);
  }

  click() {
    this.tone(620, 0.04, 'triangle', 0.05, 0, 420);
  }

  error() {
    this.tone(175, 0.14, 'sawtooth', 0.06, 0, 120);
  }
}

export const sfx = new SoundEngine();