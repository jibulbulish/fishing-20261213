// SPDX-License-Identifier: MIT
// Synthesised sound: plops, a reel that clicks faster as tension rises,
// a small fanfare for a trophy. No audio files, no network.

export class LakeAudio {
  constructor() { this.ctx = null; this.muted = false; }
  wake() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur);
  }
  plop() { this.tone(320, 0.16, 'sine', 0.1, -210); }
  nibble() { this.tone(660, 0.07, 'triangle', 0.05); }
  bite() { this.tone(880, 0.12, 'triangle', 0.1); setTimeout(() => this.tone(1174, 0.14, 'triangle', 0.1), 90); }
  reelClick(tension) { this.tone(1400 + tension * 900, 0.03, 'square', 0.018); }
  snap() { this.tone(1800, 0.2, 'sawtooth', 0.07, -1500); }
  fanfare(trophy) {
    [523, 659, 784, trophy ? 1046 : 880].forEach((f, i) =>
      setTimeout(() => this.tone(f, 0.28, 'triangle', 0.09), i * 110));
  }
}
