// audio.js — tiny WebAudio bleeps, generated in code, no sound files.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch { /* no audio in this browser */ }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  blip(freq, dur = 0.09, type = 'sine', vol = 0.05) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t);
    o.stop(t + dur);
  }

  scan() { this.blip(880, 0.12, 'sine', 0.05); setTimeout(() => this.blip(1320, 0.1, 'sine', 0.04), 90); }
  pickup() { this.blip(660, 0.08, 'triangle', 0.06); setTimeout(() => this.blip(990, 0.12, 'triangle', 0.05), 70); }
  relic() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.blip(f, 0.16, 'sine', 0.05), i * 90)); }
  hit() { this.blip(140, 0.18, 'sawtooth', 0.07); }
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => this.blip(f, 0.2, 'triangle', 0.05), i * 110)); }
}
