import { text, ring, roundRect, hud, COLORS, randInt, pick } from '../fx.js';
import { HoldTimer } from '../gestures.js';

const TOTAL = 10;

export function makeQuestion(level, maxN = 10) {
  const one = maxN <= 5;
  if (level === 'easy') {
    if (Math.random() < 0.5) {
      const n = randInt(1, one ? 5 : 8);
      return { text: '🍎 몇 개일까요?', dots: n, answer: n };
    }
    const a = randInt(0, 3), b = randInt(1, 5 - a);
    return { text: `${a} + ${b} = ?`, answer: a + b };
  }
  if (level === 'normal') {
    if (Math.random() < 0.5) {
      const a = randInt(1, maxN - 1), b = randInt(1, maxN - a);
      return { text: `${a} + ${b} = ?`, answer: a + b };
    }
    const a = randInt(2, maxN), b = randInt(1, a);
    return { text: `${a} − ${b} = ?`, answer: a - b };
  }
  const kind = pick(['missing', 'three', 'double']);
  if (kind === 'missing') {
    const a = randInt(1, maxN - 1), ans = randInt(1, maxN - a);
    return { text: `${a} + □ = ${a + ans}`, answer: ans };
  }
  if (kind === 'double') {
    const a = randInt(1, Math.floor(maxN / 2));
    return { text: `${a} × 2 = ?`, answer: a * 2 };
  }
  const a = randInt(2, maxN), b = randInt(1, a), c = randInt(0, maxN - (a - b));
  return { text: `${a} − ${b} + ${c} = ?`, answer: a - b + c };
}

export default class FingerMath {
  static meta = {
    id: 'finger-math', title: '손가락 셈 퀴즈', emoji: '🖐️', input: 'hand', numHands: 2,
    category: '손가락', subject: '수학 · 수 세기/덧셈/뺄셈',
    desc: '문제의 답만큼 손가락을 펴서 1초간 유지하세요. 두 손으로 10까지!',
    howto: ['카메라에 손바닥을 보여 주세요.', '답만큼 손가락을 펴고 링이 찰 때까지 유지!', '답이 0이면 주먹을 보여 주세요. 6 이상은 두 손을 함께!'],
    fallback: '키보드 0~9, T(=10)',
  };

  constructor(host) {
    this.h = host;
    this.level = host.settings.difficulty;
    this.qIndex = 0; this.correct = 0; this.score = 0; this.combo = 0;
    this.hold = new HoldTimer(host.settings.difficulty === 'hard' ? 0.7 : 0.9);
    this.feedback = null;
    this.next();
  }

  next() {
    this.q = makeQuestion(this.level, this.h.content.math?.maxNumber || 10);
    this.qTime = 0; this.hold.reset(); this.feedback = null;
  }

  submit(value) {
    const ok = value === this.q.answer;
    if (ok) {
      this.correct++; this.combo++;
      const bonus = Math.max(0, Math.round(50 - this.qTime * 5));
      const gain = 100 + bonus + (this.combo >= 3 ? 30 : 0);
      this.score += gain;
      this.h.audio.play('good');
      this.h.fx.burst(this.h.w / 2, this.h.h * 0.32, COLORS.good, 30);
      this.h.fx.float(this.h.w / 2, this.h.h * 0.45, `+${gain}`, COLORS.gold);
    } else {
      this.combo = 0;
      this.h.audio.play('bad');
    }
    this.feedback = { ok, value, t: 0 };
    this.qIndex++;
  }

  update(dt, inp) {
    if (this.feedback) {
      this.feedback.t += dt;
      if (this.feedback.t > 1.4) {
        if (this.qIndex >= TOTAL) return this.h.finish({ score: this.score, correct: this.correct, total: TOTAL });
        this.next();
      }
      return;
    }
    this.qTime += dt;
    // 키보드 대체 입력
    for (const k of inp.pressed) {
      if (/^[0-9]$/.test(k)) return this.submit(Number(k));
      if (k === 't') return this.submit(10);
    }
    this.detected = inp.hands.length ? inp.hands.reduce((s, hd) => s + hd.count, 0) : null;
    const v = this.hold.update(this.detected, dt);
    if (v !== null) this.submit(v);
  }

  render(g) {
    const { w, h } = this.h;
    const s = Math.min(w / 1280, h / 720) || 1;
    hud(g, w, { score: this.score, left: `문제 ${Math.min(this.qIndex + 1, TOTAL)}/${TOTAL}`, right: this.combo >= 2 ? `🔥 ${this.combo}연속` : '' });
    roundRect(g, w / 2 - 330 * s, h * 0.13, 660 * s, 150 * s, 24, 'rgba(20,30,60,0.75)', COLORS.primary, 4);
    text(g, this.q.text, w / 2, h * 0.13 + (this.q.dots ? 50 : 75) * s, { size: 64 * s });
    if (this.q.dots) text(g, '🍎'.repeat(this.q.dots), w / 2, h * 0.13 + 112 * s, { size: 44 * s, stroke: false });

    const cx = w / 2, cy = h * 0.68, r = 90 * s;
    if (this.feedback) {
      const f = this.feedback;
      text(g, f.ok ? '정답! 🎉' : `아쉬워요! 정답은 ${this.q.answer}`, cx, cy, { size: 56 * s, color: f.ok ? COLORS.good : COLORS.bad });
    } else {
      roundRect(g, cx - 120 * s, cy - 120 * s, 240 * s, 240 * s, 30, 'rgba(0,0,0,0.45)');
      ring(g, cx, cy, r, this.hold.progress, COLORS.good, 14 * s);
      text(g, this.detected === null ? '✋?' : String(this.detected), cx, cy, { size: 90 * s, color: this.detected === null ? '#ccc' : '#fff' });
      text(g, '손가락 개수', cx, cy + 140 * s, { size: 24 * s, color: '#ddd' });
    }
  }
}
