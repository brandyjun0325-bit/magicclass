import { text, roundRect, hud, stickFigure, COLORS, pick } from '../fx.js';
import { TARGET_POSES, poseMatch } from '../gestures.js';

const WALLS = 10;

export default class PoseWall {
  static meta = {
    id: 'pose-wall', title: '포즈 벽 통과', emoji: '🧱', input: 'pose',
    category: '전신 포즈', subject: '체육 · 신체 인식/표현 활동',
    desc: '다가오는 벽의 구멍 모양대로 포즈를 취해야 통과할 수 있어요!',
    howto: ['2~3m 떨어져 상체와 팔이 다 보이게 서세요.', '벽에 그려진 모양과 같은 팔 포즈를 취하세요.', '일치도가 초록색이 되면 통과! (화면은 거울처럼 보여요)'],
    fallback: '키보드 1~0 (아래 포즈 번호)',
  };

  constructor(host) {
    this.h = host;
    const d = host.settings.difficulty;
    this.limit = d === 'easy' ? 6 : d === 'normal' ? 4.5 : 3.2;
    this.tol = d === 'easy' ? 40 : d === 'normal' ? 32 : 25;
    this.pool = d === 'easy' ? TARGET_POSES.slice(0, 5) : TARGET_POSES;
    this.n = 0; this.passed = 0; this.score = 0; this.last = null;
    this.next();
  }

  next() {
    let t;
    do { t = pick(this.pool); } while (t === this.target && this.pool.length > 1);
    this.target = t; this.t = 0; this.holdT = 0; this.result = null; this.best = 0; this.match = { score: 0, ok: false };
    this.h.audio.play('whoosh');
  }

  judge(ok) {
    this.n++;
    if (ok) {
      this.passed++;
      const gain = 60 + Math.round(this.best * 40) + Math.round(Math.max(0, this.limit - this.t) * 10);
      this.score += gain;
      this.h.audio.play('good');
      this.h.fx.burst(this.h.w / 2, this.h.h / 2, COLORS.good, 40, 400);
      this.h.fx.float(this.h.w / 2, this.h.h * 0.4, `통과! +${gain}`, COLORS.gold, 44);
    } else {
      this.h.audio.play('crash');
    }
    this.result = { ok, t: 0 };
  }

  update(dt, inp) {
    if (this.result) {
      this.result.t += dt;
      if (this.result.t > 1.3) {
        if (this.n >= WALLS) return this.h.finish({ score: this.score, correct: this.passed, total: WALLS });
        this.next();
      }
      return;
    }
    this.t += dt;
    for (const k of inp.pressed) {
      const idx = k === '0' ? 9 : Number(k) - 1;
      if (/^[0-9]$/.test(k) && TARGET_POSES[idx]) return this.judge(TARGET_POSES[idx].id === this.target.id);
    }
    this.match = poseMatch(inp.pose, this.target, this.tol);
    this.best = Math.max(this.best, this.match.score);
    this.holdT = this.match.ok ? this.holdT + dt : Math.max(0, this.holdT - dt * 2);
    if (this.holdT >= 0.4) return this.judge(true);
    if (this.t >= this.limit) this.judge(false);
  }

  render(g) {
    const { w, h } = this.h;
    const s = Math.min(w / 1280, h / 720) || 1;
    const p = this.result ? 1 : Math.min(1, this.t / this.limit);
    // 다가오는 벽 (원근감)
    const scale = 0.35 + 0.65 * p;
    const ww = w * 0.9 * scale, wh = h * 0.85 * scale;
    const wx = (w - ww) / 2, wy = h * 0.1 + (h * 0.85 - wh) / 2;
    const wallColor = this.result ? (this.result.ok ? 'rgba(46,204,113,0.35)' : 'rgba(255,92,92,0.55)') : `rgba(150,90,60,${0.25 + 0.35 * p})`;
    roundRect(g, wx, wy, ww, wh, 20 * scale, wallColor, '#ffffffaa', 4);
    // 벽돌 무늬
    g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 2;
    for (let y = wy + 40 * scale; y < wy + wh; y += 40 * scale) { g.beginPath(); g.moveTo(wx, y); g.lineTo(wx + ww, y); g.stroke(); }
    const fig = Math.min(ww, wh) * 0.26;
    const col = this.match.ok || this.result?.ok ? COLORS.good : '#ffffff';
    g.globalAlpha = 0.9;
    stickFigure(g, w / 2, wy + wh * 0.3, fig, this.target.left, this.target.right, col, Math.max(8, 22 * scale));
    g.globalAlpha = 1;

    hud(g, w, { score: this.score, left: `벽 ${Math.min(this.n + 1, WALLS)}/${WALLS}` });
    roundRect(g, w / 2 - 200 * s, h * 0.11, 400 * s, 56 * s, 14, 'rgba(0,0,0,0.6)');
    text(g, this.target.name, w / 2, h * 0.11 + 28 * s, { size: 34 * s, color: COLORS.gold });

    // 일치도 바
    const m = this.match.score;
    roundRect(g, w / 2 - 220 * s, h - 70 * s, 440 * s, 30 * s, 12, 'rgba(0,0,0,0.5)');
    roundRect(g, w / 2 - 220 * s, h - 70 * s, Math.max(24, 440 * s * m), 30 * s, 12, this.match.ok ? COLORS.good : m > 0.6 ? COLORS.warn : COLORS.bad);
    text(g, `일치도 ${Math.round(m * 100)}%`, w / 2, h - 55 * s, { size: 22 * s });
    if (this.result) text(g, this.result.ok ? '통과! 🎉' : '쾅! 💥', w / 2, h * 0.55, { size: 80 * s, color: this.result.ok ? COLORS.good : COLORS.bad });
    if (!this.h.hasCamera) {
      text(g, TARGET_POSES.map((t, i) => `${(i + 1) % 10}:${t.name}`).join('  '), w / 2, h - 18 * s, { size: 14 * s, color: '#ddd' });
    }
  }
}
