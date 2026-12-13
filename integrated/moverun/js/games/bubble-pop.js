import { text, roundRect, hud, circle, COLORS, rand, pick } from '../fx.js';
import { generateBubbleItem } from '../content.js';

const HUES = ['#5b8cff', '#a66bff', '#ff7ab6', '#34c7d9', '#ffb020', '#2ecc71'];

export default class BubblePop {
  static meta = {
    id: 'bubble-pop', title: '버블 팝 낱말 사냥', emoji: '🫧', input: 'hand', numHands: 2, timed: true,
    category: '손가락 포인팅', subject: '국어·영어·수학 분류 학습 (교사 편집 가능)',
    desc: '검지 손가락 끝으로 주제에 맞는 버블만 톡! 틀린 버블은 감점!',
    howto: ['검지 손가락 끝이 커서예요(두 손 가능).', '화면 위 주제에 맞는 버블만 터뜨리세요.', '맞으면 +10 (연속 보너스), 틀리면 −5'],
    fallback: '마우스 클릭 / 터치',
  };

  constructor(host) {
    this.h = host;
    const sets = host.content.bubbleSets;
    const idx = host.content.activeBubbleSet;
    this.set = idx >= 0 && sets[idx] ? sets[idx] : pick(sets);
    const d = host.settings.difficulty;
    this.speed = d === 'easy' ? 70 : d === 'normal' ? 100 : 140;
    this.spawnEvery = d === 'easy' ? 1.3 : d === 'normal' ? 1.0 : 0.75;
    this.bubbles = []; this.spawnT = 0; this.score = 0; this.combo = 0;
    this.hits = 0; this.wrong = 0; this.missed = 0;
  }

  item(target) {
    if (this.set.generator) return generateBubbleItem(this.set.generator, target);
    return pick(target ? this.set.targets : this.set.distractors);
  }

  spawn() {
    const { w, h } = this.h;
    const s = Math.min(w / 1280, h / 720) || 1;
    const target = Math.random() < 0.5;
    const r = rand(55, 75) * s;
    this.bubbles.push({
      x: rand(r + 20, w - r - 20), y: h + r, r, target, label: this.item(target),
      vy: this.speed * rand(0.8, 1.25) * s, wob: rand(0, Math.PI * 2), color: pick(HUES), dead: false,
    });
  }

  pop(b) {
    b.dead = true;
    if (b.target) {
      this.hits++; this.combo++;
      const gain = 10 + Math.min(10, Math.floor(this.combo / 3) * 2);
      this.score += gain;
      this.h.audio.play('pop');
      this.h.fx.burst(b.x, b.y, b.color, 22);
      this.h.fx.float(b.x, b.y - b.r, `+${gain}`, COLORS.gold);
    } else {
      this.wrong++; this.combo = 0;
      this.score = Math.max(0, this.score - 5);
      this.h.audio.play('bad');
      this.h.fx.burst(b.x, b.y, '#888', 12);
      this.h.fx.float(b.x, b.y - b.r, '−5', COLORS.bad);
    }
  }

  update(dt, inp) {
    this.spawnT -= dt;
    if (this.spawnT <= 0) { this.spawn(); this.spawnT = this.spawnEvery * rand(0.7, 1.3); }
    const pts = [...inp.pointers.filter((p) => p.source === 'hand')];
    if (inp.click) pts.push(inp.click);
    for (const b of this.bubbles) {
      b.wob += dt * 2;
      b.y -= b.vy * dt;
      b.x += Math.sin(b.wob) * 20 * dt;
      if (!b.dead && b.y < -b.r) { b.dead = true; if (b.target) this.missed++; }
    }
    // 포인터 하나당 가장 가까운 버블 1개만 터뜨림 (겹친 버블 오판 방지)
    for (const p of pts) {
      let best = null, bd = Infinity;
      for (const b of this.bubbles) {
        if (b.dead) continue;
        const d = Math.hypot(p.x - b.x, p.y - b.y) / b.r;
        if (d < 1 && d < bd) { bd = d; best = b; }
      }
      if (best) this.pop(best);
    }
    this.bubbles = this.bubbles.filter((b) => !b.dead);
  }

  result() {
    const total = this.hits + this.wrong;
    return { score: this.score, correct: this.hits, total: Math.max(total, 1), extra: { 놓친버블: this.missed, 주제: this.set.name } };
  }

  render(g) {
    const { w, h } = this.h;
    const s = Math.min(w / 1280, h / 720) || 1;
    for (const b of this.bubbles) {
      g.globalAlpha = 0.85;
      circle(g, b.x, b.y, b.r, b.color + 'cc', '#ffffff', 4);
      g.globalAlpha = 1;
      circle(g, b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.18, 'rgba(255,255,255,0.6)');
      text(g, b.label, b.x, b.y, { size: Math.min(34 * s, (b.r * 1.7) / Math.max(1.6, b.label.length * 0.62)) });
    }
    hud(g, w, { score: this.score, time: this.h.timeLeft, right: this.combo >= 3 ? `🔥 ${this.combo}` : '' });
    roundRect(g, w / 2 - 260 * s, 82 * s, 520 * s, 60 * s, 16, 'rgba(20,30,60,0.8)', COLORS.gold, 3);
    text(g, `🎯 ${this.set.name}`, w / 2, 112 * s, { size: 34 * s, color: COLORS.gold });
  }
}
