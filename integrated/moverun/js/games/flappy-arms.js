import { text, roundRect, hud, circle, COLORS, rand } from '../fx.js';
import { FlapDetector } from '../gestures.js';

export default class FlappyArms {
  static meta = {
    id: 'flappy-arms', title: '날갯짓 비행', emoji: '🦅', input: 'pose', timed: true,
    category: '팔', subject: '체육 · 상체 근지구력/리듬감',
    desc: '두 팔을 머리 위로 올렸다가 힘차게 내리면 새가 날아올라요!',
    howto: ['상체와 두 팔이 화면에 보이게 서세요.', '팔을 위로 → 아래로 힘껏 내리면 날갯짓 1번', '기둥을 피하고 ⭐을 모으세요. 하트 3개!'],
    fallback: '스페이스바 / 클릭',
  };

  constructor(host) {
    this.h = host;
    const d = host.settings.difficulty;
    this.gapR = d === 'easy' ? 0.5 : d === 'normal' ? 0.42 : 0.34;
    this.speedR = d === 'easy' ? 0.16 : d === 'normal' ? 0.2 : 0.25;
    this.gravity = d === 'easy' ? 0.35 : d === 'normal' ? 0.42 : 0.5; // 화면 높이 비율/s² (팔 동작 속도에 맞춰 느리게)
    this.flap = new FlapDetector();
    this.bird = { x: 0, y: host.h * 0.45, vy: 0 };
    this.pipes = []; this.stars = []; this.spawnT = 1.5;
    this.score = 0; this.passed = 0; this.starsGot = 0; this.flaps = 0;
    this.lives = 3; this.inv = 0; this.wing = 0;
  }

  doFlap() {
    this.bird.vy = -this.h.h * 0.36;
    this.flaps++; this.wing = 0.25;
    this.h.audio.play('flap');
  }

  update(dt, inp) {
    const { w, h } = this.h;
    this.bird.x = w * 0.25;
    if (inp.pressed.has(' ') || inp.pressed.has('arrowup') || inp.click) this.doFlap();
    if (this.flap.update(inp.pose)) this.doFlap();
    this.bird.vy += h * this.gravity * dt;
    this.bird.vy = Math.min(this.bird.vy, h * 0.35);
    this.bird.y += this.bird.vy * dt;
    const R = Math.min(w, h) * 0.045;
    if (this.bird.y < R) { this.bird.y = R; this.bird.vy = 0; }
    if (this.bird.y > h - R) { this.bird.y = h - R; this.bird.vy = 0; }
    this.wing = Math.max(0, this.wing - dt);
    this.inv = Math.max(0, this.inv - dt);

    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      const gap = h * this.gapR;
      const cy = rand(h * 0.15 + gap / 2, h * 0.92 - gap / 2);
      this.pipes.push({ x: w + 60, cy, gap, scored: false, pw: Math.max(60, w * 0.06) });
      if (Math.random() < 0.7) this.stars.push({ x: w + 60 + w * 0.18, y: rand(h * 0.2, h * 0.85), got: false });
      this.spawnT = 2.4 - Math.min(0.8, this.passed * 0.03);
    }
    const vx = w * this.speedR;
    for (const p of this.pipes) {
      p.x -= vx * dt;
      if (!p.scored && p.x + p.pw < this.bird.x) { p.scored = true; this.passed++; this.score += 10; this.h.audio.play('tick'); }
      const hitX = this.bird.x + R * 0.8 > p.x && this.bird.x - R * 0.8 < p.x + p.pw;
      const hitY = this.bird.y - R * 0.8 < p.cy - p.gap / 2 || this.bird.y + R * 0.8 > p.cy + p.gap / 2;
      if (hitX && hitY && this.inv <= 0) {
        this.lives--; this.inv = 1.6;
        this.h.audio.play('bad');
        this.h.fx.burst(this.bird.x, this.bird.y, COLORS.bad, 20);
        if (this.lives <= 0) return this.h.finish(this.result());
      }
    }
    for (const st of this.stars) {
      st.x -= vx * dt;
      if (!st.got && Math.hypot(st.x - this.bird.x, st.y - this.bird.y) < R * 1.8) {
        st.got = true; this.starsGot++; this.score += 5;
        this.h.audio.play('coin');
        this.h.fx.float(st.x, st.y, '+5', COLORS.gold);
      }
    }
    this.pipes = this.pipes.filter((p) => p.x > -p.pw - 10);
    this.stars = this.stars.filter((s) => s.x > -40 && !s.got);
  }

  result() {
    return { score: this.score, correct: this.passed, total: this.passed + (3 - this.lives), extra: { 날갯짓: this.flaps, 별: this.starsGot } };
  }

  render(g) {
    const { w, h } = this.h;
    const R = Math.min(w, h) * 0.045;
    for (const p of this.pipes) {
      const top = p.cy - p.gap / 2, bot = p.cy + p.gap / 2;
      roundRect(g, p.x, -20, p.pw, top + 20, 12, '#3fbf5fdd', '#1f7a35', 4);
      roundRect(g, p.x, bot, p.pw, h - bot + 20, 12, '#3fbf5fdd', '#1f7a35', 4);
    }
    for (const st of this.stars) text(g, '⭐', st.x, st.y, { size: R * 1.6, stroke: false });
    if (!(this.inv > 0 && Math.floor(this.inv * 10) % 2)) {
      g.save();
      g.translate(this.bird.x, this.bird.y);
      g.rotate(Math.max(-0.5, Math.min(0.8, this.bird.vy / (h * 0.9))));
      circle(g, 0, 0, R, '#ffcf33', '#8a5a00', 4);
      g.fillStyle = '#ff8a00';
      g.beginPath(); g.moveTo(R * 0.8, -R * 0.15); g.lineTo(R * 1.5, 0); g.lineTo(R * 0.8, R * 0.25); g.fill();
      circle(g, R * 0.35, -R * 0.3, R * 0.18, '#fff'); circle(g, R * 0.42, -R * 0.3, R * 0.09, '#000');
      g.fillStyle = '#fff2b0';
      g.beginPath(); g.ellipse(-R * 0.3, this.wing > 0 ? -R * 0.5 : R * 0.2, R * 0.6, R * 0.3, -0.3, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    hud(g, w, { score: this.score, time: this.h.timeLeft, lives: this.lives });
    if (this.h.hasCamera) {
      const v = Math.max(-1, Math.min(1, this.flap.value));
      const s = Math.min(w / 1280, h / 720) || 1;
      roundRect(g, w - 60 * s, h * 0.3, 30 * s, h * 0.4, 12, 'rgba(0,0,0,0.4)');
      circle(g, w - 45 * s, h * 0.5 + v * h * 0.18, 14 * s, this.flap.state === 'up' ? COLORS.good : COLORS.warn);
      text(g, '팔', w - 45 * s, h * 0.27, { size: 20 * s });
    }
  }
}
