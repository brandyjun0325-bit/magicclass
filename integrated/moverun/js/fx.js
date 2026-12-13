// 공용 그리기 도우미 + 파티클 (Canvas 2D)

export const COLORS = {
  primary: '#5b8cff', good: '#2ecc71', bad: '#ff5c5c', warn: '#ffb020',
  text: '#ffffff', dim: 'rgba(0,0,0,0.45)', gold: '#ffd54a', purple: '#a66bff',
};

export const FONT = '"Pretendard","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif';

export function text(g, str, x, y, { size = 28, color = '#fff', align = 'center', base = 'middle', weight = 800, stroke = true, maxWidth } = {}) {
  g.font = `${weight} ${size}px ${FONT}`;
  g.textAlign = align;
  g.textBaseline = base;
  if (stroke) {
    g.lineWidth = Math.max(3, size / 7);
    g.strokeStyle = 'rgba(0,0,0,0.65)';
    g.lineJoin = 'round';
    g.strokeText(str, x, y, maxWidth);
  }
  g.fillStyle = color;
  g.fillText(str, x, y, maxWidth);
}

export function roundRect(g, x, y, w, h, r = 16, fill = 'rgba(0,0,0,0.5)', stroke = null, lw = 3) {
  if (w <= 0 || h <= 0) return;
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}

export function ring(g, x, y, r, progress, color = COLORS.good, width = 10) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.strokeStyle = 'rgba(255,255,255,0.25)';
  g.lineWidth = width;
  g.stroke();
  if (progress > 0) {
    g.beginPath();
    g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, progress));
    g.strokeStyle = color;
    g.lineCap = 'round';
    g.stroke();
    g.lineCap = 'butt';
  }
}

export function circle(g, x, y, r, fill, stroke, lw = 3) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}

/** 상단 HUD: 점수, 남은 시간, 추가 정보 */
export function hud(g, w, { score = 0, time = null, left = null, right = null, lives = null } = {}) {
  const s = Math.max(0.7, Math.min(1.3, w / 1200));
  roundRect(g, 16, 14, 210 * s, 56 * s, 14, 'rgba(0,0,0,0.5)');
  text(g, `⭐ ${score}`, 16 + 105 * s, 14 + 28 * s, { size: 30 * s, color: COLORS.gold });
  if (time !== null) {
    const t = Math.max(0, Math.ceil(time));
    roundRect(g, w / 2 - 70 * s, 14, 140 * s, 56 * s, 14, 'rgba(0,0,0,0.5)');
    text(g, `⏱ ${t}`, w / 2, 14 + 28 * s, { size: 30 * s, color: t <= 5 ? COLORS.bad : '#fff' });
  }
  if (left) text(g, left, 16 + 230 * s, 14 + 28 * s, { size: 22 * s, align: 'left' });
  if (lives !== null) text(g, '❤️'.repeat(Math.max(0, lives)) + '🤍'.repeat(Math.max(0, 3 - lives)), w - 24, 14 + 28 * s, { size: 28 * s, align: 'right', stroke: false });
  else if (right) text(g, right, w - 24, 14 + 28 * s, { size: 24 * s, align: 'right' });
}

export class Particles {
  constructor() { this.list = []; this.floats = []; }
  burst(x, y, color = '#ffd54a', n = 18, speed = 280) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.8);
      this.list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.7 + Math.random() * 0.4, t: 0, r: 3 + Math.random() * 5, color });
    }
  }
  float(x, y, str, color = '#fff', size = 34) {
    this.floats.push({ x, y, str, color, size, t: 0, life: 1.1 });
  }
  update(dt) {
    for (const p of this.list) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; }
    this.list = this.list.filter((p) => p.t < p.life);
    for (const f of this.floats) { f.t += dt; f.y -= 60 * dt; }
    this.floats = this.floats.filter((f) => f.t < f.life);
  }
  render(g) {
    for (const p of this.list) {
      g.globalAlpha = Math.max(0, 1 - p.t / p.life);
      circle(g, p.x, p.y, p.r, p.color);
    }
    g.globalAlpha = 1;
    for (const f of this.floats) {
      g.globalAlpha = Math.max(0, 1 - f.t / f.life);
      text(g, f.str, f.x, f.y, { size: f.size, color: f.color });
    }
    g.globalAlpha = 1;
  }
}

/** 막대 인형(목표 포즈) 그리기: 팔 각도(도)는 화면 기준 */
export function stickFigure(g, cx, cy, scale, leftDeg, rightDeg, color = '#fff', lw = 10) {
  const sh = 0.45 * scale, torso = 1.1 * scale, arm = 0.95 * scale, head = 0.28 * scale;
  g.strokeStyle = color; g.fillStyle = color; g.lineWidth = lw; g.lineCap = 'round';
  const ls = { x: cx - sh / 2, y: cy }, rs = { x: cx + sh / 2, y: cy };
  const seg = (a, b) => { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); };
  seg(ls, rs);
  seg({ x: cx, y: cy }, { x: cx, y: cy + torso });
  seg({ x: cx, y: cy + torso }, { x: cx - 0.3 * scale, y: cy + torso + 1.0 * scale });
  seg({ x: cx, y: cy + torso }, { x: cx + 0.3 * scale, y: cy + torso + 1.0 * scale });
  const r = (d) => (d * Math.PI) / 180;
  seg(ls, { x: ls.x + Math.cos(r(leftDeg)) * arm, y: ls.y + Math.sin(r(leftDeg)) * arm });
  seg(rs, { x: rs.x + Math.cos(r(rightDeg)) * arm, y: rs.y + Math.sin(r(rightDeg)) * arm });
  circle(g, cx, cy - head * 1.25, head, color);
  g.lineCap = 'butt';
}

export const rand = (a, b) => a + Math.random() * (b - a);
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
