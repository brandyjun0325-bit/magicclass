// 효과음: WebAudio 합성음 (외부 음원 미사용 → 저작권 문제 없음)
export class Sfx {
  constructor() { this.ctx = null; this.volume = 0.6; }
  unlock() {
    if (!this.ctx) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(freq, dur = 0.12, type = 'sine', delay = 0, gain = 0.3, slide = 0) {
    if (!this.ctx || this.volume <= 0) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain * this.volume, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  play(name) {
    switch (name) {
      case 'good': this.tone(660, 0.1, 'triangle'); this.tone(880, 0.12, 'triangle', 0.08); this.tone(1320, 0.18, 'triangle', 0.16); break;
      case 'bad': this.tone(220, 0.25, 'sawtooth', 0, 0.18, -80); break;
      case 'pop': this.tone(500, 0.08, 'sine', 0, 0.35, 700); break;
      case 'coin': this.tone(988, 0.07, 'square', 0, 0.12); this.tone(1319, 0.15, 'square', 0.07, 0.12); break;
      case 'tick': this.tone(1000, 0.05, 'square', 0, 0.08); break;
      case 'flap': this.tone(300, 0.12, 'triangle', 0, 0.25, 300); break;
      case 'whoosh': this.tone(200, 0.3, 'sawtooth', 0, 0.06, 400); break;
      case 'crash': this.tone(120, 0.4, 'sawtooth', 0, 0.3, -60); this.tone(90, 0.4, 'square', 0.05, 0.15, -40); break;
      case 'count': this.tone(600, 0.15, 'sine', 0, 0.3); break;
      case 'go': this.tone(900, 0.3, 'sine', 0, 0.35); break;
      case 'win': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.18, 'triangle', i * 0.12)); break;
      default: break;
    }
  }
}
