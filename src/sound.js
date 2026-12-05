class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuf = null;

    // Continuous Rain Ambience Nodes
    this.rainWanted = false;
    this.rainSrc = null;
    this.rainGain = null;

    try {
      this.muted = localStorage.getItem('ruxy-muted') === '1';
    } catch (e) {}
  }

  _init() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.rainWanted && !this.rainSrc) {
      this._startRainNode();
    }
    return this.ctx;
  }

  _getNoiseBuffer(ctx) {
    if (this.noiseBuf) return this.noiseBuf;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuf = buf;
    return buf;
  }

  _tone(freq, dur, type = 'sine', vol = 0.12, delay = 0, endFreq = null) {
    const ctx = this._init();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _noiseBurst(dur, filterFreq, vol = 0.08, delay = 0, filterType = 'bandpass') {
    const ctx = this._init();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this._getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  _startRainNode() {
    if (!this.ctx || this.rainSrc) return;
    try {
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this._getNoiseBuffer(ctx);
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1150;
      filter.Q.value = 0.65;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(this.muted ? 0.0001 : 0.038, ctx.currentTime + 0.8);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      this.rainSrc = src;
      this.rainGain = gain;
    } catch (e) {}
  }

  _stopRainNode() {
    if (!this.rainSrc) return;
    try {
      if (this.ctx && this.rainGain) {
        const t = this.ctx.currentTime;
        this.rainGain.gain.cancelScheduledValues(t);
        this.rainGain.gain.setValueAtTime(this.rainGain.gain.value, t);
        this.rainGain.gain.linearRampToValueAtTime(0.0001, t + 0.4);
      }
      const oldSrc = this.rainSrc;
      setTimeout(() => {
        try {
          oldSrc.stop();
        } catch (e) {}
      }, 450);
    } catch (e) {}
    this.rainSrc = null;
    this.rainGain = null;
  }

  // ---------- Controls ----------
  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      localStorage.setItem('ruxy-muted', this.muted ? '1' : '0');
    } catch (e) {}
    if (this.muted) {
      this._stopRainNode();
    } else {
      this.click();
      if (this.rainWanted) this._startRainNode();
    }
    return this.muted;
  }

  setRain(active) {
    this.rainWanted = !!active;
    if (this.rainWanted && !this.muted && this.ctx) {
      this._startRainNode();
    } else if (!this.rainWanted) {
      this._stopRainNode();
    }
  }

  // ---------- Core Gameplay Sounds ----------
  click() {
    this._tone(620, 0.055, 'triangle', 0.08, 0, 740);
  }

  error() {
    this._tone(190, 0.14, 'sawtooth', 0.09, 0, 130);
    this._tone(150, 0.14, 'sawtooth', 0.07, 0.09, 110);
  }

  step(sprinting = false) {
    const freq = sprinting ? 240 + Math.random() * 70 : 170 + Math.random() * 50;
    this._noiseBurst(0.045, freq, sprinting ? 0.055 : 0.032, 0, 'lowpass');
  }

  jump() {
    this._tone(210, 0.14, 'sine', 0.1, 0, 460);
  }

  land() {
    this._noiseBurst(0.07, 160, 0.07, 0, 'lowpass');
  }

  coin() {
    this._tone(988, 0.09, 'sine', 0.11, 0);
    this._tone(1318, 0.14, 'sine', 0.1, 0.055);
  }

  cash() {
    this._tone(784, 0.08, 'triangle', 0.11, 0);
    this._tone(1046, 0.1, 'triangle', 0.11, 0.05);
    this._tone(1568, 0.15, 'sine', 0.09, 0.1);
  }

  // Rising pitch combo sound (Dopamine streak feedback!)
  combo(streak = 1) {
    const step = Math.min(streak, 18);
    const base = 520 * Math.pow(1.055, step);
    this._tone(base, 0.1, 'triangle', 0.11, 0, base * 1.12);
    this._tone(base * 1.5, 0.13, 'sine', 0.08, 0.045);
  }

  upgrade() {
    [523, 659, 784, 1046].forEach((f, i) => {
      this._tone(f, 0.15, 'triangle', 0.11, i * 0.06);
    });
  }

  stageUp() {
    [440, 554, 659, 880, 1108].forEach((f, i) => {
      this._tone(f, 0.22, 'triangle', 0.13, i * 0.085);
    });
  }

  mission() {
    [587, 740, 880, 1175].forEach((f, i) => {
      this._tone(f, 0.18, 'sine', 0.12, i * 0.07);
    });
  }

  briefcase() {
    [660, 880, 1100, 1320, 1760].forEach((f, i) => {
      this._tone(f, 0.16, 'sine', 0.11, i * 0.055);
    });
  }

  teleport() {
    this._tone(320, 0.24, 'sine', 0.11, 0, 980);
    this._noiseBurst(0.22, 1600, 0.06, 0.02, 'bandpass');
  }

  // ---------- New Feature Sounds (Vehicles, Stocks, Spin, Delivery, Events) ----------
  horn(kind = 'scooty') {
    if (kind === 'cycle') {
      // Classic Indian Cycle Tring-Tring Bell
      this._tone(1680, 0.09, 'sine', 0.12, 0);
      this._tone(2120, 0.1, 'sine', 0.09, 0.015);
      this._tone(1680, 0.11, 'sine', 0.12, 0.11);
      this._tone(2120, 0.12, 'sine', 0.09, 0.125);
    } else if (kind === 'scooty') {
      // Crisp Scooty Beep-Beep
      this._tone(540, 0.12, 'sawtooth', 0.08, 0);
      this._tone(540, 0.12, 'sawtooth', 0.08, 0.16);
    } else if (kind === 'suv') {
      // Deep Dual-Tone SUV Horn
      this._tone(280, 0.26, 'sawtooth', 0.09, 0);
      this._tone(355, 0.26, 'sawtooth', 0.08, 0);
    } else {
      // Sharp Sports Car Dual Horn
      this._tone(420, 0.2, 'sawtooth', 0.085, 0);
      this._tone(530, 0.2, 'sawtooth', 0.085, 0);
    }
  }

  boost() {
    this._tone(140, 0.3, 'sawtooth', 0.075, 0, 390);
    this._noiseBurst(0.28, 950, 0.065, 0, 'bandpass');
  }

  spinTick() {
    this._tone(880, 0.032, 'triangle', 0.085, 0, 620);
  }

  jackpot() {
    [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => {
      this._tone(f, 0.22, 'triangle', 0.13, i * 0.07);
    });
  }

  deliveryAlert() {
    this._tone(740, 0.11, 'sine', 0.11, 0);
    this._tone(988, 0.14, 'sine', 0.11, 0.12);
    this._tone(740, 0.11, 'sine', 0.1, 0.26);
  }

  deliveryDone() {
    [659, 880, 1175, 1318].forEach((f, i) => {
      this._tone(f, 0.18, 'triangle', 0.12, i * 0.065);
    });
  }

  stockBuy() {
    this._tone(480, 0.08, 'triangle', 0.1, 0, 680);
  }

  stockSell(profit = true) {
    if (profit) {
      this._tone(680, 0.09, 'triangle', 0.11, 0);
      this._tone(1020, 0.14, 'sine', 0.11, 0.07);
    } else {
      this._tone(340, 0.14, 'triangle', 0.09, 0, 240);
    }
  }

  firework() {
    this._noiseBurst(0.26, 650, 0.07, 0, 'bandpass');
    this._tone(1200, 0.16, 'sine', 0.05, 0.04, 420);
  }

  prestige() {
    [330, 440, 554, 659, 880, 1108, 1318].forEach((f, i) => {
      this._tone(f, 0.28, 'triangle', 0.13, i * 0.08);
    });
  }
}

export const sfx = new SoundEngine();