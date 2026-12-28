// audio.js — every sound synthesized with WebAudio: granite clack, ice rumble, brush swish, score chime.
export class RinkAudio {
  constructor() { this.ctx = null; this.muted = false; this.rumble = null; }
  ensure() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.muted = true; } }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(freq, dur, gain, type = 'sine', slideTo = null) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + dur);
  }
  clack(strength) { this.tone(1180 + strength * 700, 0.09, 0.05 + strength * 0.16, 'triangle', 420); this.tone(260, 0.05, strength * 0.08, 'square'); }
  release() { this.tone(190, 0.25, 0.05, 'sine', 90); }
  sweepSwish(power) { this.tone(520 + power * 500, 0.12, 0.012 + power * 0.03, 'sawtooth', 900 + power * 700); }
  scoreChime(points) { for (let i = 0; i < Math.max(1, points); i++) setTimeout(() => this.tone(660 + i * 160, 0.35, 0.09, 'sine'), i * 130); }
  setRumble(level) { // looping filtered noise while a stone slides
    if (this.muted || !this.ctx) return;
    if (level > 0.02 && !this.rumble) {
      const len = this.ctx.sampleRate, buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
      const g = this.ctx.createGain(); g.gain.value = 0;
      src.connect(f).connect(g).connect(this.ctx.destination); src.start();
      this.rumble = { src, g };
    }
    if (this.rumble) {
      this.rumble.g.gain.setTargetAtTime(Math.min(0.11, level * 0.11), this.ctx.currentTime, 0.08);
      if (level <= 0.02) { const r = this.rumble; this.rumble = null; setTimeout(() => { try { r.src.stop(); } catch {} }, 250); }
    }
  }
}
