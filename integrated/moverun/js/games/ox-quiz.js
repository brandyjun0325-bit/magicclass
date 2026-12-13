import { text, roundRect, hud, COLORS, shuffle } from '../fx.js';
import { sideZone } from '../gestures.js';

const TOTAL = 10;

export default class OxQuiz {
  static meta = {
    id: 'ox-quiz', title: '몸으로 OX 퀴즈', emoji: '⭕', input: 'pose',
    category: '전신 이동', subject: '전 교과 형성평가 (교사 문항 편집 가능)',
    desc: '문제를 읽고 정답 쪽(⭕ 왼쪽 / ❌ 오른쪽)으로 몸을 이동하세요!',
    howto: ['몸 전체가 보이도록 2~3m 뒤에 서세요.', '⭕이라고 생각하면 화면 왼쪽, ❌이면 오른쪽으로 이동!', '시간이 끝날 때 서 있는 쪽으로 판정해요.'],
    fallback: '← / O 키 = ⭕,  → / X 키 = ❌',
  };

  constructor(host) {
    this.h = host;
    const d = host.settings.difficulty;
    this.limit = d === 'easy' ? 10 : d === 'normal' ? 7 : 5;
    this.qs = shuffle(host.content.ox).slice(0, Math.min(TOTAL, host.content.ox.length));
    this.total = this.qs.length;
    this.i = 0; this.correct = 0; this.score = 0; this.zone = null; this.kbZone = null;
    this.start();
  }

  start() { this.t = 0; this.result = null; this.kbZone = null; this.h.audio.play('tick'); }

  judge() {
    const choice = this.kbZone || (this.zone === 'O' || this.zone === 'X' ? this.zone : null);
    const q = this.qs[this.i];
    const ok = choice === q.a;
    if (ok) {
      this.correct++;
      this.score += 100;
      this.h.audio.play('good');
      this.h.fx.burst(q.a === 'O' ? this.h.w * 0.25 : this.h.w * 0.75, this.h.h * 0.55, COLORS.good, 36, 350);
    } else this.h.audio.play('bad');
    this.result = { ok, choice, t: 0 };
    this.i++;
  }

  update(dt, inp) {
    if (this.result) {
      this.result.t += dt;
      if (this.result.t > 3.2 || (this.result.t > 0.8 && inp.pressed.has('enter'))) {
        if (this.i >= this.total) return this.h.finish({ score: this.score, correct: this.correct, total: this.total });
        this.start();
      }
      return;
    }
    this.t += dt;
    for (const k of inp.pressed) {
      if (k === 'arrowleft' || k === 'o') this.kbZone = 'O';
      if (k === 'arrowright' || k === 'x') this.kbZone = 'X';
      if (k === 'enter' && this.kbZone) return this.judge();
    }
    const px = inp.pose ? (inp.pose.hipMid || inp.pose.shMid).x / this.h.w : null;
    this.zone = sideZone(px);
    if (this.t >= this.limit) this.judge();
  }

  render(g) {
    const { w, h } = this.h;
    const s = Math.min(w / 1280, h / 720) || 1;
    const cur = this.result ? this.result.choice : (this.kbZone || this.zone);
    const q = this.qs[Math.min(this.i - (this.result ? 1 : 0), this.total - 1)];
    // 구역
    const ans = this.result ? q.a : null;
    g.fillStyle = cur === 'O' ? 'rgba(91,140,255,0.38)' : 'rgba(91,140,255,0.14)';
    g.fillRect(0, 0, w * 0.42, h);
    g.fillStyle = cur === 'X' ? 'rgba(255,92,92,0.38)' : 'rgba(255,92,92,0.14)';
    g.fillRect(w * 0.58, 0, w * 0.42, h);
    text(g, '⭕', w * 0.21, h * 0.62, { size: 170 * s, stroke: false });
    text(g, '❌', w * 0.79, h * 0.62, { size: 150 * s, stroke: false });
    if (ans) {
      const x = ans === 'O' ? w * 0.21 : w * 0.79;
      text(g, '정답!', x, h * 0.82, { size: 54 * s, color: COLORS.gold });
    }
    hud(g, w, { score: this.score, left: `${Math.min(this.i + (this.result ? 0 : 1), this.total)}/${this.total}` });
    roundRect(g, w * 0.08, 80 * s, w * 0.84, 130 * s, 22, 'rgba(15,20,45,0.85)', COLORS.primary, 4);
    text(g, `Q. ${q.q}`, w / 2, 145 * s, { size: 40 * s, maxWidth: w * 0.8 });
    if (this.result) {
      text(g, this.result.ok ? '맞았어요! 🎉' : this.result.choice ? '틀렸어요 😢' : '가운데에 있었어요 😅', w / 2, h * 0.36, { size: 50 * s, color: this.result.ok ? COLORS.good : COLORS.bad });
      if (q.ex) {
        roundRect(g, w * 0.15, h * 0.88, w * 0.7, 60 * s, 14, 'rgba(0,0,0,0.65)');
        text(g, `💡 ${q.ex}`, w / 2, h * 0.88 + 30 * s, { size: 24 * s, maxWidth: w * 0.66 });
      }
    } else {
      const remain = Math.max(0, this.limit - this.t);
      text(g, String(Math.ceil(remain)), w / 2, h * 0.5, { size: 120 * s, color: remain < 3 ? COLORS.bad : '#fff' });
      text(g, cur === 'mid' || !cur ? '어느 쪽일까요?' : '', w / 2, h * 0.64, { size: 28 * s });
    }
  }
}
