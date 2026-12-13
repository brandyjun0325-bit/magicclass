import { text, ring, roundRect, hud, COLORS, pick } from '../fx.js';
import { HoldTimer, RPS_EMOJI, RPS_LABEL, rpsAnswer } from '../gestures.js';

const ROUNDS = 15;
const ORDER_TEXT = { win: '이겨라!', lose: '져라!', draw: '비겨라!' };
const ORDER_COLOR = { win: COLORS.good, lose: COLORS.bad, draw: COLORS.warn };

export default class RpsOrder {
  static meta = {
    id: 'rps-order', title: '지시 가위바위보', emoji: '✌️', input: 'hand', numHands: 1,
    category: '손모양', subject: '두뇌 훈련 · 집중력/억제 조절',
    desc: '컴퓨터의 손과 지시(이겨라/져라/비겨라)를 보고 알맞은 손모양을 빠르게!',
    howto: ['손 하나를 카메라에 보여 주세요.', '✊ 바위 · ✌️ 가위 · 🖐️ 보', '지시에 맞는 손모양을 잠깐 유지하면 판정!'],
    fallback: '키보드 1=바위, 2=가위, 3=보',
  };

  constructor(host) {
    this.h = host;
    const d = host.settings.difficulty;
    this.orders = d === 'easy' ? ['win'] : d === 'normal' ? ['win', 'lose'] : ['win', 'lose', 'draw'];
    this.limit = d === 'easy' ? 4 : d === 'normal' ? 3 : 2.2;
    this.round = 0; this.correct = 0; this.score = 0; this.combo = 0;
    this.hold = new HoldTimer(0.35);
    this.newRound();
  }

  newRound() {
    this.cpu = pick(['rock', 'scissors', 'paper']);
    this.order = pick(this.orders);
    this.answer = rpsAnswer(this.cpu, this.order);
    this.t = 0; this.result = null; this.hold.reset();
    this.h.audio.play('tick');
  }

  judge(shape) {
    const ok = shape === this.answer;
    this.round++;
    if (ok) {
      this.correct++; this.combo++;
      const gain = 50 + Math.round(Math.max(0, this.limit - this.t) * 25) + (this.combo >= 3 ? 20 : 0);
      this.score += gain;
      this.h.audio.play('good');
      this.h.fx.burst(this.h.w * 0.7, this.h.h * 0.5, COLORS.good, 26);
      this.h.fx.float(this.h.w * 0.7, this.h.h * 0.35, `+${gain}`, COLORS.gold);
    } else {
      this.combo = 0;
      this.h.audio.play('bad');
    }
    this.result = { ok, shape, t: 0 };
  }

  update(dt, inp) {
    if (this.result) {
      this.result.t += dt;
      if (this.result.t > 1.2) {
        if (this.round >= ROUNDS) return this.h.finish({ score: this.score, correct: this.correct, total: ROUNDS });
        this.newRound();
      }
      return;
    }
    this.t += dt;
    const keyMap = { 1: 'rock', 2: 'scissors', 3: 'paper' };
    for (const k of inp.pressed) if (keyMap[k]) return this.judge(keyMap[k]);
    this.shape = inp.hands[0]?.shape ?? null;
    const v = this.hold.update(this.shape, dt);
    if (v) return this.judge(v);
    if (this.t >= this.limit) this.judge(null);
  }

  render(g) {
    const { w, h } = this.h;
    const s = Math.min(w / 1280, h / 720) || 1;
    hud(g, w, { score: this.score, left: `${Math.min(this.round + 1, ROUNDS)}/${ROUNDS} 라운드`, right: this.combo >= 2 ? `🔥 ${this.combo}연속` : '' });
    // 컴퓨터
    const lx = w * 0.27, cy = h * 0.52;
    roundRect(g, lx - 170 * s, cy - 190 * s, 340 * s, 380 * s, 30, 'rgba(20,30,60,0.75)', COLORS.primary, 4);
    text(g, '컴퓨터', lx, cy - 150 * s, { size: 30 * s });
    text(g, RPS_EMOJI[this.cpu], lx, cy, { size: 150 * s, stroke: false });
    text(g, RPS_LABEL[this.cpu], lx, cy + 140 * s, { size: 34 * s });
    // 지시
    roundRect(g, w / 2 - 150 * s, h * 0.14, 300 * s, 90 * s, 20, ORDER_COLOR[this.order]);
    text(g, ORDER_TEXT[this.order], w / 2, h * 0.14 + 45 * s, { size: 56 * s });
    // 플레이어
    const rx = w * 0.73;
    roundRect(g, rx - 170 * s, cy - 190 * s, 340 * s, 380 * s, 30, 'rgba(0,0,0,0.45)', '#fff', 3);
    text(g, '나', rx, cy - 150 * s, { size: 30 * s });
    if (this.result) {
      const r = this.result;
      text(g, r.shape ? RPS_EMOJI[r.shape] : '⌛', rx, cy, { size: 150 * s, stroke: false });
      text(g, r.ok ? '성공!' : r.shape ? `정답: ${RPS_EMOJI[this.answer]}` : '시간 초과!', rx, cy + 140 * s, { size: 40 * s, color: r.ok ? COLORS.good : COLORS.bad });
    } else {
      text(g, this.shape ? RPS_EMOJI[this.shape] : '❔', rx, cy, { size: 150 * s, stroke: false });
      ring(g, rx, cy, 110 * s, this.hold.progress, COLORS.good, 10 * s);
      const remain = Math.max(0, this.limit - this.t) / this.limit;
      roundRect(g, rx - 140 * s, cy + 125 * s, 280 * s, 22 * s, 10, 'rgba(255,255,255,0.2)');
      roundRect(g, rx - 140 * s, cy + 125 * s, 280 * s * remain, 22 * s, 10, remain < 0.3 ? COLORS.bad : COLORS.warn);
    }
  }
}
