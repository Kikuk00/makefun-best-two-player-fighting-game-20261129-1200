// EMBER CLASH — sound effects, synthesized live with WebAudio.
// No audio files ship with the game: every thud, clink and boom is an
// oscillator or a burst of filtered noise built here. The context is made
// lazily on the first user gesture so browsers never block it, and every
// call is guarded — a game with no sound is better than a crashed one.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
  }

  /** Create the context. Call from a user gesture (key or click). */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  tone(freqFrom, freqTo, seconds, type, volume, when = 0) {
    if (!this.ctx || !this.enabled) return;
    try {
      const t0 = this.ctx.currentTime + when;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqFrom, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + seconds);
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + seconds + 0.02);
    } catch {
      // Sound is garnish; never let it break the fight.
    }
  }

  noise(seconds, filterFreq, volume, when = 0) {
    if (!this.ctx || !this.enabled) return;
    try {
      const t0 = this.ctx.currentTime + when;
      const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      source.start(t0);
    } catch {
      // Sound is garnish; never let it break the fight.
    }
  }

  jab() {
    this.noise(0.08, 2400, 0.5);
    this.tone(300, 140, 0.07, 'triangle', 0.3);
  }

  heavy() {
    this.noise(0.14, 900, 0.8);
    this.tone(160, 45, 0.16, 'sine', 0.9);
  }

  upper() {
    this.tone(220, 640, 0.14, 'sawtooth', 0.35);
    this.noise(0.1, 1800, 0.4);
  }

  sweep() {
    this.noise(0.12, 1200, 0.5);
    this.tone(200, 70, 0.12, 'triangle', 0.5);
  }

  block() {
    this.tone(1250, 900, 0.06, 'square', 0.22);
    this.tone(1900, 1500, 0.05, 'square', 0.12, 0.02);
  }

  jump() {
    this.noise(0.12, 900, 0.2);
  }

  land() {
    this.noise(0.06, 500, 0.3);
  }

  ko() {
    this.tone(90, 28, 0.7, 'sine', 1.0);
    this.noise(0.5, 500, 0.9);
    this.tone(55, 30, 0.9, 'triangle', 0.6, 0.05);
  }

  superCharge() {
    this.tone(180, 900, 0.35, 'sawtooth', 0.3);
    this.noise(0.3, 3000, 0.3);
  }

  superHit() {
    this.tone(120, 30, 0.5, 'sine', 1.0);
    this.noise(0.4, 1400, 0.9);
    this.tone(800, 200, 0.3, 'sawtooth', 0.3, 0.02);
  }

  roundStart() {
    this.tone(440, 440, 0.09, 'square', 0.25);
    this.tone(660, 660, 0.14, 'square', 0.25, 0.1);
  }

  click() {
    this.tone(700, 700, 0.05, 'square', 0.2);
  }
}
