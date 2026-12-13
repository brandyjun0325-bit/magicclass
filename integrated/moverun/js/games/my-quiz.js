// 나만의 퀴즈 플레이: 교사·학생이 만든 문제집을 손가락 / 손 터치 / 몸 이동으로 풀기
import { text, roundRect, hud, ring, COLORS, shuffle } from '../fx.js';
import { HoldTimer } from '../gestures.js';
import { MODES, choicesOf, answerLabel } from '../quiz.js';

const CARD_COLORS = ['#5b8cff', '#ff7a59', '#2ecc71', '#a66bff'];
const OX_COLORS = ['#3b82f6', '#ef4444'];
const FINGER_ICON = ['☝️', '✌️', '🤟', '🖖'];

export function makeQuizGame(set, modeId = 'touch') {
  const mode = MODES[modeId] || MODES.touch;
  return class MyQuiz {
    static meta = {
      id: 'my-quiz', title: `나만의 퀴즈: ${set.title}`, emoji: '✏️', input: mode.input,
      numHands: modeId === 'finger' ? 1 : 2, category: '나만의 퀴즈', subject: mode.name,
      desc: mode.desc, howto: [mode.desc], fallback: '숫자 키 1~4 / 마우스 클릭', quizSetId: set.id, mode: modeId,
    };

    constructor(host) {
      this.h = host;
      this.mode = modeId;
      this.qs = set.shuffle ? shuffle(set.questions) : [...set.questions];
      this.total = this.qs.length;
      this.limit = set.timeLimit || (modeId === 'body' ? 10 : 0); // 0 = 무제한 (몸 이동은 판정 시점이 필요해 최소 10초)
      this.i = 0; this.correct = 0; this.score = 0; this.combo = 0;
      this.review = []; this.qstats = [];
      this.hold = new HoldTimer(modeId === 'finger' ? 1 : 0.7);
      this.start();
    }

    get q() { return this.qs[this.i]; }
    get n() { return choicesOf(this.q).length; }

    start() {
      this.t = 0; this.result = null; this.sel = null; this.hold.reset(); this.cards = null;
      this.h.audio.play('tick');
    }

    submit(choice) {
      if (this.result) return;
      const q = this.q;
      const ok = choice === q.answer;
      this.qstats.push({ id: q.id, ok });
      if (ok) {
        this.correct++; this.combo++;
        const bonus = this.limit ? Math.round(Math.max(0, 1 - this.t / this.limit) * 50) : 0;
        const gain = 100 + bonus + (this.combo >= 3 ? 20 : 0);
        this.score += gain;
        this.h.audio.play('good');
        const c = this.cards?.[choice];
        this.h.fx.burst(c ? c.x + c.w / 2 : this.h.w / 2, c ? c.y + c.h / 2 : this.h.h / 2, COLORS.good, 34, 360);
        this.h.fx.float(this.h.w / 2, this.h.h * 0.32, `+${gain}`, COLORS.gold, 42);
      } else {
        this.combo = 0;
        this.h.audio.play('bad');
        this.review.push({ q: q.q, your: choice === null ? '시간 초과/미선택' : answerLabel(q, choice), answer: answerLabel(q), ex: q.ex });
      }
      this.result = { ok, choice, t: 0, wait: q.ex ? 3.6 : 2.2 };
    }

    layout() {
      const { w, h } = this.h;
      const n = this.n;
      if (this.mode === 'body') {
        const top = h * 0.3, colW = w / n;
        return Array.from({ length: n }, (_, k) => ({ x: k * colW + 6, y: top, w: colW - 12, h: h - top - 10 }));
      }
      const s = Math.min(w / 1280, h / 720) || 1;
      const gap = 18 * s;
      if (n === 4 && this.mode === 'touch') {
        const cw = Math.min(w * 0.36, 460 * s), ch = Math.min(h * 0.2, 150 * s);
        const x0 = w / 2 - cw - gap / 2, y0 = h * 0.4;
        return [0, 1, 2, 3].map((k) => ({ x: x0 + (k % 2) * (cw + gap), y: y0 + Math.floor(k / 2) * (ch + gap), w: cw, h: ch }));
      }
      const cw = Math.min((w * 0.9 - gap * (n - 1)) / n, 420 * s), ch = Math.min(h * 0.26, 190 * s);
      const x0 = (w - (cw * n + gap * (n - 1))) / 2, y0 = this.mode === 'finger' ? h * 0.42 : h * 0.45;
      return Array.from({ length: n }, (_, k) => ({ x: x0 + k * (cw + gap), y: y0, w: cw, h: ch }));
    }

    cardAt(p) {
      if (!p || !this.cards) return null;
      const k = this.cards.findIndex((c) => p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h);
      return k >= 0 ? k : null;
    }

    update(dt, inp) {
      if (this.i >= this.total) return; // 이미 종료
      this.cards = this.layout();
      if (this.result) {
        this.result.t += dt;
        const skip = this.result.t > 0.8 && (inp.pressed.has('enter') || inp.pressed.has(' ') || inp.click);
        if (this.result.t > this.result.wait || skip) {
          this.i++;
          if (this.i >= this.total) return this.h.finish(this.resultData());
          this.start();
        }
        return;
      }
      this.t += dt;
      const n = this.n;
      // 대체 입력: 숫자 키 / O·X 키 / 마우스 클릭
      for (const k of inp.pressed) {
        const num = Number(k);
        if (Number.isInteger(num) && num >= 1 && num <= n) return this.submit(num - 1);
        if (this.q.type === 'ox' && (k === 'o' || k === 'x')) return this.submit(k === 'o' ? 0 : 1);
        if (this.mode === 'body' && k === 'enter' && this.sel !== null) return this.submit(this.sel);
      }
      if (inp.click) { const k = this.cardAt(inp.click); if (k !== null) return this.submit(k); }

      // 모션 입력
      if (this.mode === 'finger') {
        const cnt = inp.hands.length ? inp.hands[0].count : null;
        this.sel = cnt >= 1 && cnt <= n ? cnt - 1 : null;
        this.detected = cnt;
        const v = this.hold.update(this.sel, dt);
        if (v !== null) return this.submit(v);
      } else if (this.mode === 'touch') {
        let k = null;
        for (const p of inp.pointers) { if (p.source === 'hand') { k = this.cardAt(p); if (k !== null) break; } }
        this.sel = k;
        const v = this.hold.update(k, dt);
        if (v !== null) return this.submit(v);
      } else if (inp.pose) {
        const x = (inp.pose.hipMid || inp.pose.shMid).x / this.h.w;
        const raw = Math.floor(Math.min(0.999, Math.max(0, x)) * n);
        const edge = Math.abs(x * n - Math.round(x * n)) < 0.06; // 칸 경계 근처에서는 이전 선택 유지
        if (!edge || this.sel === null) this.sel = raw;
      }
      if (this.limit && this.t >= this.limit) this.submit(this.mode === 'body' ? this.sel : null);
    }

    resultData() {
      return {
        score: this.score, correct: this.correct, total: this.total,
        extra: { 문제집: set.title, 방식: mode.name },
        review: this.review, qstats: this.qstats, quizSetId: set.id,
      };
    }

    render(g) {
      const { w, h } = this.h;
      const s = Math.min(w / 1280, h / 720) || 1;
      const q = this.q;
      if (!q) return;
      const choices = choicesOf(q);
      const cards = this.cards || this.layout();
      const showAns = this.result;

      cards.forEach((c, k) => {
        const base = q.type === 'ox' ? OX_COLORS[k] : CARD_COLORS[k];
        let fill = base + (this.mode === 'body' ? '40' : 'cc');
        let stroke = '#ffffff88', lw = 3;
        if (!showAns && this.sel === k) { fill = base + (this.mode === 'body' ? '88' : 'ff'); stroke = COLORS.gold; lw = 7; }
        if (showAns) {
          if (k === q.answer) { fill = 'rgba(46,204,113,0.85)'; stroke = '#fff'; lw = 7; }
          else if (k === showAns.choice) fill = 'rgba(255,92,92,0.75)';
          else fill = 'rgba(40,40,60,0.6)';
        }
        roundRect(g, c.x, c.y, c.w, c.h, 22 * s, fill, stroke, lw);
        const label = q.type === 'ox' ? (k === 0 ? '⭕' : '❌') : choices[k];
        const numLabel = this.mode === 'finger' ? `${FINGER_ICON[k]} ${k + 1}` : q.type === 'ox' ? '' : `${k + 1}`;
        const cy = this.mode === 'body' ? c.y + c.h * 0.35 : c.y + c.h / 2;
        if (numLabel) text(g, numLabel, c.x + 16 * s, c.y + 30 * s, { size: 28 * s, align: 'left' });
        const fs = q.type === 'ox' ? Math.min(c.h * 0.55, 110 * s) : Math.min(42 * s, (c.w * 1.6) / Math.max(4, label.length));
        text(g, label, c.x + c.w / 2, cy + (numLabel && q.type !== 'ox' ? 10 * s : 0), { size: fs, maxWidth: c.w - 24 * s, stroke: q.type !== 'ox' });
        if (!showAns && this.sel === k && this.mode !== 'body') ring(g, c.x + c.w - 36 * s, c.y + 36 * s, 20 * s, this.hold.progress, COLORS.gold, 7 * s);
      });

      // 문제
      hud(g, w, { score: this.score, time: this.limit && !showAns ? this.limit - this.t : null, left: `${Math.min(this.i + 1, this.total)}/${this.total}`, right: this.combo >= 2 ? `🔥 ${this.combo}연속` : '' });
      roundRect(g, w * 0.06, 82 * s, w * 0.88, 120 * s, 22, 'rgba(15,20,45,0.88)', COLORS.primary, 4);
      text(g, `Q${this.i + 1}. ${q.q}`, w / 2, 142 * s, { size: Math.min(40 * s, (w * 0.84 * 1.7) / Math.max(10, q.q.length + 4)), maxWidth: w * 0.84 });

      // 안내 / 결과
      const hintY = this.mode === 'body' ? h * 0.25 : h * 0.36;
      if (showAns) {
        text(g, showAns.ok ? '정답! 🎉' : showAns.choice === null ? '시간 초과 ⏰' : '아쉬워요 😢', w / 2, hintY, { size: 46 * s, color: showAns.ok ? COLORS.good : COLORS.bad });
        if (q.ex) {
          roundRect(g, w * 0.1, h - 96 * s, w * 0.8, 70 * s, 16, 'rgba(0,0,0,0.75)');
          text(g, `💡 ${q.ex}`, w / 2, h - 61 * s, { size: 26 * s, maxWidth: w * 0.76 });
        }
      } else {
        const hint = this.mode === 'finger'
          ? (q.type === 'ox' ? '손가락 1개 = ⭕,  2개 = ❌' : `정답 번호만큼 손가락을 펴세요 (인식: ${this.detected ?? '-'}개)`)
          : this.mode === 'touch' ? '검지 손가락으로 정답 카드를 가리키세요' : '정답 칸으로 이동하세요! 시간이 끝나면 판정';
        text(g, hint, w / 2, hintY, { size: 26 * s, color: '#e8ecff' });
      }
    }
  };
}
