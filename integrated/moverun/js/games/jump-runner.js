import { text, roundRect, hud, circle, COLORS, rand } from '../fx.js';
import { JumpSquatDetector } from '../gestures.js';

export default class JumpRunner {
  static meta = {
    id: 'jump-runner', title: '점프 & 스쿼트 러너', emoji: '🏃', input: 'pose', timed: true,
    category: '전신 동작', subject: '체육 · 순발력/하체 근력',
    desc: '낮은 장애물은 점프! 높은 막대는 스쿼트(앉기)로 피하세요!',
    howto: ['몸 전체가 보이게 서서 처음 2초간 가만히 서 있어 주세요(기준 측정).', '🟫 낮은 허들 → 제자리 점프', '🟪 높은 막대 → 무릎 굽혀 앉기'],
    fallback: '↑/스페이스 = 점프, ↓ = 앉기',
  };

  constructor(host) {
    this.h = host;
    const d = host.settings.difficulty;
    this.speedR = d === 'easy' ? 0.28 : d === 'normal' ? 0.36 : 0.46;
    this.gapT = d === 'easy' ? 2.6 : d === 'normal' ? 2.1 : 1.6;
    this.det = new JumpSquatDetector({ jump: 0.12 / host.settings.sensitivity, squat: 0.28 / host.settings.sensitivity });
    this.obs = []; this.coins = []; this.spawnT = 2.5;
    this.state = 'stand'; this.kbState = null; this.kbT = 0;
    this.jumpY = 0; this.vy = 0; this.airborne = false;
    this.score = 0; this.cleared = 0; this.hits = 0; this.lives = 3; this.inv = 0; this.coinsGot = 0;
    this.runT = 0;
  }

  get ground() { return this.h.h * 0.82; }

  update(dt, inp) {
    const { w, h } = this.h;
    this.runT += dt;
    // 입력 → 상태
    let st = 'stand';
    if (inp.pose) st = this.det.update(inp.pose);
    if (inp.pressed.has('arrowup') || inp.pressed.has(' ')) { this.kbState = 'jump'; this.kbT = 0.25; }
    if (inp.keys.has('arrowdown')) { this.kbState = 'squat'; this.kbT = 0.1; }
    if (this.kbT > 0) { this.kbT -= dt; st = this.kbState; }
    this.calibrating = this.h.hasCamera && !this.det.calibrated;
    if (st === 'jump' && !this.airborne) { this.airborne = true; this.vy = -h * 1.05; this.h.audio.play('flap'); }
    this.ducking = st === 'squat' && !this.airborne;
    if (this.airborne) {
      this.vy += h * 2.6 * dt;
      this.jumpY += this.vy * dt;
      if (this.jumpY >= 0) { this.jumpY = 0; this.vy = 0; this.airborne = false; }
    }
    this.inv = Math.max(0, this.inv - dt);
    if (this.calibrating) return;

    // 장애물 생성
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      const type = Math.random() < 0.5 ? 'low' : 'high';
      this.obs.push({ x: w + 80, type, done: false });
      if (Math.random() < 0.6) this.coins.push({ x: w + 80 + w * 0.2, y: this.ground - h * rand(0.25, 0.35) });
      this.spawnT = this.gapT * rand(0.85, 1.2) - Math.min(0.5, this.runT * 0.006);
    }
    const vx = w * this.speedR;
    const px = w * 0.22, pw = h * 0.07;
    const ph = this.ducking ? h * 0.12 : h * 0.24;
    const pTop = this.ground + this.jumpY - ph, pBot = this.ground + this.jumpY;
    for (const o of this.obs) {
      o.x -= vx * dt;
      const ow = h * 0.06;
      const [oTop, oBot] = o.type === 'low' ? [this.ground - h * 0.1, this.ground] : [this.ground - h * 0.5, this.ground - h * 0.15];
      const overlapX = px + pw / 2 > o.x && px - pw / 2 < o.x + ow;
      const overlapY = pBot > oTop && pTop < oBot;
      if (!o.done && overlapX && overlapY && this.inv <= 0) {
        o.done = true; this.hits++; this.lives--; this.inv = 1.4;
        this.h.audio.play('bad');
        this.h.fx.burst(px, pTop + ph / 2, COLORS.bad, 20);
        if (this.lives <= 0) return this.h.finish(this.result());
      }
      if (!o.done && o.x + ow < px - pw / 2) {
        o.done = true; this.cleared++; this.score += 10;
        this.h.audio.play('tick');
        this.h.fx.float(px, pTop - 20, o.type === 'low' ? '점프 성공!' : '스쿼트 성공!', COLORS.good, 26);
      }
    }
    for (const c of this.coins) {
      c.x -= vx * dt;
      if (!c.got && Math.abs(c.x - px) < pw && c.y > pTop - 20 && c.y < pBot) {
        c.got = true; this.coinsGot++; this.score += 5; this.h.audio.play('coin');
      }
    }
    this.obs = this.obs.filter((o) => o.x > -100);
    this.coins = this.coins.filter((c) => c.x > -50 && !c.got);
  }

  result() {
    return { score: this.score, correct: this.cleared, total: this.cleared + this.hits, extra: { 코인: this.coinsGot } };
  }

  render(g) {
    const { w, h } = this.h;
    const s = Math.min(w / 1280, h / 720) || 1;
    g.fillStyle = 'rgba(60,40,20,0.55)';
    g.fillRect(0, this.ground, w, h - this.ground);
    g.strokeStyle = '#ffffff55'; g.lineWidth = 4;
    const off = (this.runT * w * this.speedR) % 80;
    for (let x = -off; x < w; x += 80) { g.beginPath(); g.moveTo(x, this.ground + 10); g.lineTo(x + 40, this.ground + 10); g.stroke(); }
    for (const o of this.obs) {
      const ow = h * 0.06;
      if (o.type === 'low') roundRect(g, o.x, this.ground - h * 0.1, ow, h * 0.1, 8, '#b5742fee', '#fff', 3);
      else {
        roundRect(g, o.x, this.ground - h * 0.5, ow, h * 0.35, 8, '#8e44adee', '#fff', 3);
        g.fillStyle = '#ffffff88'; g.fillRect(o.x + ow / 2 - 2, 0, 4, this.ground - h * 0.5);
      }
    }
    for (const c of this.coins) text(g, '🪙', c.x, c.y, { size: 38 * s, stroke: false });
    // 플레이어
    const px = w * 0.22, pw = h * 0.07, ph = this.ducking ? h * 0.12 : h * 0.24;
    const top = this.ground + this.jumpY - ph;
    if (!(this.inv > 0 && Math.floor(this.inv * 10) % 2)) {
      roundRect(g, px - pw / 2, top + ph * 0.25, pw, ph * 0.75, 14, '#5b8cff', '#fff', 3);
      circle(g, px, top + ph * 0.13, ph * 0.13 + 4, '#ffd7a8', '#fff', 3);
    }
    hud(g, w, { score: this.score, time: this.h.timeLeft, lives: this.lives });
    if (this.calibrating) {
      roundRect(g, w / 2 - 300 * s, h * 0.35, 600 * s, 110 * s, 20, 'rgba(0,0,0,0.7)');
      text(g, '바르게 서서 잠시 기다려 주세요…', w / 2, h * 0.35 + 40 * s, { size: 32 * s });
      text(g, inp_hint(this.h), w / 2, h * 0.35 + 80 * s, { size: 22 * s, color: '#ccc' });
    }
  }
}

function inp_hint(h) {
  return h.lastPoseSeen ? '기준 자세 측정 중' : '몸 전체가 화면에 보이게 뒤로 물러나 주세요';
}
