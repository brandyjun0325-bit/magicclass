/* 무브런 모션 아케이드 - 자동 생성 파일입니다. 직접 수정하지 말고 js/ 폴더 수정 후 `node tools/build.mjs` 실행 */
(function () {
'use strict';
var __base = (document.currentScript && document.currentScript.src) || new URL('js/app.bundle.js', document.baseURI).href;
var __defs = {}, __cache = {};
function __req(id) { if (__cache[id]) return __cache[id]; var e = __cache[id] = {}; __defs[id](e); return e; }
__defs["js/fx.js"] = function (__exports) {
// 공용 그리기 도우미 + 파티클 (Canvas 2D)

const COLORS = {
  primary: '#5b8cff', good: '#2ecc71', bad: '#ff5c5c', warn: '#ffb020',
  text: '#ffffff', dim: 'rgba(0,0,0,0.45)', gold: '#ffd54a', purple: '#a66bff',
};

const FONT = '"Pretendard","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif';

function text(g, str, x, y, { size = 28, color = '#fff', align = 'center', base = 'middle', weight = 800, stroke = true, maxWidth } = {}) {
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

function roundRect(g, x, y, w, h, r = 16, fill = 'rgba(0,0,0,0.5)', stroke = null, lw = 3) {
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

function ring(g, x, y, r, progress, color = COLORS.good, width = 10) {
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

function circle(g, x, y, r, fill, stroke, lw = 3) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}

/** 상단 HUD: 점수, 남은 시간, 추가 정보 */
function hud(g, w, { score = 0, time = null, left = null, right = null, lives = null } = {}) {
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

class Particles {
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
function stickFigure(g, cx, cy, scale, leftDeg, rightDeg, color = '#fff', lw = 10) {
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

const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

__exports.COLORS = COLORS;
__exports.FONT = FONT;
__exports.text = text;
__exports.roundRect = roundRect;
__exports.ring = ring;
__exports.circle = circle;
__exports.hud = hud;
__exports.Particles = Particles;
__exports.stickFigure = stickFigure;
__exports.rand = rand;
__exports.randInt = randInt;
__exports.pick = pick;
__exports.shuffle = shuffle;
};
__defs["js/gestures.js"] = function (__exports) {
// 모션 인식 판정 모듈 (DOM 비의존 · Node 단위 테스트 가능)
// 손: MediaPipe Hand Landmarker 21점, 포즈: MediaPipe Pose Landmarker 33점

const HAND = {
  WRIST: 0, THUMB_CMC: 1, THUMB_MCP: 2, THUMB_IP: 3, THUMB_TIP: 4,
  INDEX_MCP: 5, INDEX_PIP: 6, INDEX_DIP: 7, INDEX_TIP: 8,
  MIDDLE_MCP: 9, MIDDLE_PIP: 10, MIDDLE_DIP: 11, MIDDLE_TIP: 12,
  RING_MCP: 13, RING_PIP: 14, RING_DIP: 15, RING_TIP: 16,
  PINKY_MCP: 17, PINKY_PIP: 18, PINKY_DIP: 19, PINKY_TIP: 20,
};

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];

const POSE = {
  NOSE: 0, L_SH: 11, R_SH: 12, L_EL: 13, R_EL: 14, L_WR: 15, R_WR: 16,
  L_HIP: 23, R_HIP: 24, L_KNEE: 25, R_KNEE: 26, L_ANK: 27, R_ANK: 28,
};

const POSE_CONNECTIONS = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24],
  [23, 24], [23, 25], [25, 27], [24, 26], [26, 28],
];

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** b 지점에서의 각도(도) */
function angleAt(a, b, c) {
  const v1x = a.x - b.x, v1y = a.y - b.y, v2x = c.x - b.x, v2y = c.y - b.y;
  const n = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y);
  if (!n) return 0;
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / n));
  return (Math.acos(cos) * 180) / Math.PI;
}

/**
 * 손가락 펴짐 상태 (회전 불변 · 좌우손 무관)
 * @param {Array<{x,y}>} lm 21개 랜드마크
 * @param {number} sens 민감도 0.5~1.5 (높을수록 '펴짐' 판정이 쉬움)
 */
function fingerStates(lm, sens = 1) {
  if (!lm || lm.length < 21) return null;
  const palm = dist(lm[0], lm[9]) || 1e-6;
  const ratio = 1.12 - (sens - 1) * 0.08;
  const bend = 130 - (sens - 1) * 20;
  const f = (m, p, t) =>
    dist(lm[t], lm[0]) > dist(lm[p], lm[0]) * ratio && angleAt(lm[m], lm[p], lm[t]) > bend;
  const thumb =
    angleAt(lm[2], lm[3], lm[4]) > 140 - (sens - 1) * 20 &&
    dist(lm[4], lm[9]) > palm * (0.85 - (sens - 1) * 0.1) &&
    dist(lm[4], lm[5]) > palm * (0.5 - (sens - 1) * 0.08);
  return {
    thumb,
    index: f(5, 6, 8),
    middle: f(9, 10, 12),
    ring: f(13, 14, 16),
    pinky: f(17, 18, 20),
  };
}

function countFingers(states) {
  if (!states) return 0;
  return ['thumb', 'index', 'middle', 'ring', 'pinky'].reduce((n, k) => n + (states[k] ? 1 : 0), 0);
}

/** 가위·바위·보 판정: 'rock' | 'scissors' | 'paper' | null */
function rpsShape(states) {
  if (!states) return null;
  const { index, middle, ring, pinky } = states;
  const four = [index, middle, ring, pinky].filter(Boolean).length;
  if (four === 0) return 'rock';
  if (index && middle && !ring && !pinky) return 'scissors';
  if (four >= 4 || (four === 3 && states.thumb)) return 'paper';
  return null;
}

const RPS_LABEL = { rock: '바위', scissors: '가위', paper: '보' };
const RPS_EMOJI = { rock: '✊', scissors: '✌️', paper: '🖐️' };
/** a가 b를 이기면 1, 비기면 0, 지면 -1 */
function rpsResult(a, b) {
  if (a === b) return 0;
  const beats = { rock: 'scissors', scissors: 'paper', paper: 'rock' };
  return beats[a] === b ? 1 : -1;
}
/** 상대 손(cpu)에 대해 지시(win/lose/draw)를 만족하는 손 */
function rpsAnswer(cpu, order) {
  const beatenBy = { rock: 'paper', scissors: 'rock', paper: 'scissors' };
  const beats = { rock: 'scissors', scissors: 'paper', paper: 'rock' };
  if (order === 'win') return beatenBy[cpu];
  if (order === 'lose') return beats[cpu];
  return cpu;
}

/** 손 전체 분석 결과 */
function analyzeHand(lm, sens = 1) {
  const states = fingerStates(lm, sens);
  return { states, count: countFingers(states), shape: rpsShape(states) };
}

// ------------------------------------------------------------------ 포즈
const vis = (p, t = 0.45) => p && (p.visibility === undefined || p.visibility >= t);

/** 포즈 기본 정보 (화면 좌표 기준; 화면 왼쪽에 있는 팔 = screenLeft) */
function poseBasics(lm) {
  if (!lm || lm.length < 29) return null;
  const ls = lm[POSE.L_SH], rs = lm[POSE.R_SH];
  if (!vis(ls) || !vis(rs)) return null;
  const lh = lm[POSE.L_HIP], rh = lm[POSE.R_HIP];
  const shMid = { x: (ls.x + rs.x) / 2, y: (ls.y + rs.y) / 2 };
  const hipOk = vis(lh, 0.3) && vis(rh, 0.3);
  const hipMid = hipOk ? { x: (lh.x + rh.x) / 2, y: (lh.y + rh.y) / 2 } : null;
  const shW = dist(ls, rs) || 1e-6;
  const torso = hipMid ? Math.max(dist(shMid, hipMid), shW * 0.8) : shW * 1.4;
  const armL = { sh: ls, el: lm[POSE.L_EL], wr: lm[POSE.L_WR] };
  const armR = { sh: rs, el: lm[POSE.R_EL], wr: lm[POSE.R_WR] };
  const [screenLeft, screenRight] = ls.x <= rs.x ? [armL, armR] : [armR, armL];
  return { lm, shMid, hipMid, torso, shW, screenLeft, screenRight };
}

/** 어깨→손목 방향 각도 (도, 0=화면 오른쪽, 90=아래, -90=위) */
function armDirection(arm) {
  if (!arm || !vis(arm.wr, 0.3)) return null;
  return (Math.atan2(arm.wr.y - arm.sh.y, arm.wr.x - arm.sh.x) * 180) / Math.PI;
}

function angDiff(a, b) {
  let d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

/** 목표 포즈 정의 (화면 기준 팔 방향) */
const TARGET_POSES = [
  { id: 'T', name: 'T자 포즈', left: 180, right: 0 },
  { id: 'Y', name: '만세 (Y자)', left: -125, right: -55 },
  { id: 'I', name: '차렷', left: 95, right: 85 },
  { id: 'LU', name: '왼쪽 팔 위로', left: -90, right: 85 },
  { id: 'RU', name: '오른쪽 팔 위로', left: 95, right: -90 },
  { id: 'L', name: 'L자 포즈', left: 180, right: -90 },
  { id: 'J', name: '반대 L자', left: -90, right: 0 },
  { id: 'D', name: '대각선', left: -135, right: 45 },
  { id: 'D2', name: '반대 대각선', left: 135, right: -45 },
  { id: 'V', name: '아래 V자', left: 135, right: 45 },
];

/** 포즈 일치도 0~1 */
function poseMatch(basics, target, tol = 35) {
  if (!basics) return { score: 0, ok: false };
  const a = armDirection(basics.screenLeft);
  const b = armDirection(basics.screenRight);
  if (a === null || b === null) return { score: 0, ok: false };
  const d1 = angDiff(a, target.left), d2 = angDiff(b, target.right);
  const s = (d) => Math.max(0, 1 - d / (tol * 2));
  const score = (s(d1) + s(d2)) / 2;
  return { score, ok: d1 <= tol && d2 <= tol, d1, d2 };
}

/** 팔 날갯짓 감지: 손목이 어깨 위 → 아래로 내려오면 1회 */
class FlapDetector {
  constructor({ up = -0.15, down = 0.3 } = {}) {
    this.up = up; this.down = down; this.state = 'idle'; this.value = 0;
  }
  update(basics) {
    if (!basics) return false;
    const ws = [basics.screenLeft.wr, basics.screenRight.wr].filter((w) => vis(w, 0.3));
    if (!ws.length) return false;
    const y = ws.reduce((s, w) => s + w.y, 0) / ws.length;
    this.value = (y - basics.shMid.y) / basics.torso;
    if (this.value < this.up) {
      this.state = 'up';
    } else if (this.value > this.down && this.state === 'up') {
      this.state = 'down';
      return true;
    }
    return false;
  }
}

/** 점프·스쿼트 감지 (어깨 중심 높이 기준, 자동 기준선) */
class JumpSquatDetector {
  constructor({ jump = 0.13, squat = 0.3 } = {}) {
    this.jumpT = jump; this.squatT = squat; this.base = null; this.samples = []; this.rel = 0;
  }
  get calibrated() { return this.base !== null; }
  calibrate(basics) {
    if (!basics) return false;
    this.samples.push(basics.shMid.y);
    if (this.samples.length >= 20) {
      const s = [...this.samples].sort((a, b) => a - b);
      this.base = s[Math.floor(s.length / 2)];
      return true;
    }
    return false;
  }
  update(basics) {
    if (!basics) return 'none';
    if (this.base === null) { this.calibrate(basics); return 'stand'; }
    this.rel = (basics.shMid.y - this.base) / basics.torso;
    if (Math.abs(this.rel) < 0.06) this.base += (basics.shMid.y - this.base) * 0.02; // 천천히 기준선 보정
    if (this.rel < -this.jumpT) return 'jump';
    if (this.rel > this.squatT) return 'squat';
    return 'stand';
  }
}

/** 좌우 구역 판정 (x는 0~1 화면 비율) */
function sideZone(x, margin = 0.08) {
  if (x === null || x === undefined) return null;
  if (x < 0.5 - margin) return 'O';
  if (x > 0.5 + margin) return 'X';
  return 'mid';
}

/** 지수 이동 평균 스무딩 */
function smoothLandmarks(prev, next, alpha = 0.55) {
  if (!prev || prev.length !== next.length) return next.map((p) => ({ ...p }));
  return next.map((p, i) => ({
    ...p,
    x: prev[i].x + (p.x - prev[i].x) * alpha,
    y: prev[i].y + (p.y - prev[i].y) * alpha,
    z: (prev[i].z || 0) + ((p.z || 0) - (prev[i].z || 0)) * alpha,
  }));
}

/** 같은 값이 일정 시간 유지되는지 판정 */
class HoldTimer {
  constructor(need = 1) { this.need = need; this.value = null; this.t = 0; }
  update(value, dt) {
    if (value === null || value === undefined) { this.value = null; this.t = 0; return null; }
    if (value !== this.value) { this.value = value; this.t = 0; }
    this.t += dt;
    return this.t >= this.need ? value : null;
  }
  get progress() { return this.value === null ? 0 : Math.min(1, this.t / this.need); }
  reset() { this.value = null; this.t = 0; }
}

__exports.HAND = HAND;
__exports.HAND_CONNECTIONS = HAND_CONNECTIONS;
__exports.POSE = POSE;
__exports.POSE_CONNECTIONS = POSE_CONNECTIONS;
__exports.dist = dist;
__exports.angleAt = angleAt;
__exports.fingerStates = fingerStates;
__exports.countFingers = countFingers;
__exports.rpsShape = rpsShape;
__exports.RPS_LABEL = RPS_LABEL;
__exports.RPS_EMOJI = RPS_EMOJI;
__exports.rpsResult = rpsResult;
__exports.rpsAnswer = rpsAnswer;
__exports.analyzeHand = analyzeHand;
__exports.poseBasics = poseBasics;
__exports.armDirection = armDirection;
__exports.angDiff = angDiff;
__exports.TARGET_POSES = TARGET_POSES;
__exports.poseMatch = poseMatch;
__exports.FlapDetector = FlapDetector;
__exports.JumpSquatDetector = JumpSquatDetector;
__exports.sideZone = sideZone;
__exports.smoothLandmarks = smoothLandmarks;
__exports.HoldTimer = HoldTimer;
};
__defs["js/games/finger-math.js"] = function (__exports) {
const { text, ring, roundRect, hud, COLORS, randInt, pick } = __req("js/fx.js");
const { HoldTimer } = __req("js/gestures.js");

const TOTAL = 10;

function makeQuestion(level, maxN = 10) {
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

class FingerMath {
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

__exports.default = FingerMath;
__exports.makeQuestion = makeQuestion;
};
__defs["js/games/rps-order.js"] = function (__exports) {
const { text, ring, roundRect, hud, COLORS, pick } = __req("js/fx.js");
const { HoldTimer, RPS_EMOJI, RPS_LABEL, rpsAnswer } = __req("js/gestures.js");

const ROUNDS = 15;
const ORDER_TEXT = { win: '이겨라!', lose: '져라!', draw: '비겨라!' };
const ORDER_COLOR = { win: COLORS.good, lose: COLORS.bad, draw: COLORS.warn };

class RpsOrder {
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

__exports.default = RpsOrder;
};
__defs["js/quiz.js"] = function (__exports) {
// 나만의 퀴즈: 데이터 모델 · 검증 · CSV/엑셀 붙여넣기 · 공유 코드 (DOM 비의존)
//
// 문제집 Set: { id, title, author, timeLimit, shuffle, createdAt, updatedAt, questions: Question[] }
// 문제 Question: { id, type: 'ox' | 'choice', q, choices: string[], answer: number(0부터), ex }
//   - OX 문제: choices = [], answer 0 = O, 1 = X

const LIMITS = { sets: 60, questions: 50, q: 120, choice: 40, ex: 160, title: 40, author: 20, minChoices: 2, maxChoices: 4 };
const TIME_OPTIONS = [0, 10, 15, 20, 30, 45, 60];
const MODES = {
  finger: { id: 'finger', name: '손가락으로 답하기', emoji: '☝️', input: 'hand', desc: '정답 번호만큼 손가락을 펴고 1초 유지 (OX: 1개=O, 2개=X)' },
  touch: { id: 'touch', name: '손으로 터치하기', emoji: '👆', input: 'hand', desc: '검지 손가락 끝으로 정답 카드를 잠깐 가리키기' },
  body: { id: 'body', name: '몸으로 이동하기', emoji: '🧍', input: 'pose', desc: '정답 칸으로 몸을 이동, 시간이 끝날 때 판정' },
};

function newId(prefix = 'q') {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);

function choicesOf(q) {
  return q.type === 'ox' ? ['O', 'X'] : q.choices;
}
function answerLabel(q, i = q.answer) {
  if (i === null || i === undefined || i < 0) return '-';
  return q.type === 'ox' ? (i === 0 ? 'O' : 'X') : `${i + 1}번 ${q.choices[i] ?? ''}`;
}

/** 문제 하나 검사 → 오류 메시지 목록 (빈 배열이면 정상) */
function validateQuestion(q) {
  const errs = [];
  if (!q || !clean(q.q, LIMITS.q)) errs.push('문제 내용이 비어 있어요');
  if (q?.type === 'choice') {
    const ch = (q.choices || []).map((c) => clean(c, LIMITS.choice));
    if (ch.some((c) => !c)) errs.push('비어 있는 보기가 있어요');
    if (ch.length < LIMITS.minChoices || ch.length > LIMITS.maxChoices) errs.push('보기는 2~4개여야 해요');
    if (new Set(ch).size !== ch.length) errs.push('같은 보기가 중복되었어요');
    if (!(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < ch.length)) errs.push('정답을 선택해 주세요');
  } else if (q?.type === 'ox') {
    if (!(q.answer === 0 || q.answer === 1)) errs.push('정답(O/X)을 선택해 주세요');
  } else errs.push('문제 유형이 올바르지 않아요');
  return errs;
}

function sanitizeQuestion(q) {
  const type = q?.type === 'ox' ? 'ox' : 'choice';
  const out = {
    id: /^[\w-]{4,40}$/.test(q?.id || '') ? q.id : newId('q'),
    type,
    q: clean(q?.q, LIMITS.q),
    choices: type === 'ox' ? [] : (Array.isArray(q?.choices) ? q.choices : []).map((c) => clean(c, LIMITS.choice)).filter(Boolean).slice(0, LIMITS.maxChoices),
    answer: Number(q?.answer),
    ex: clean(q?.ex, LIMITS.ex),
  };
  return validateQuestion(out).length ? null : out;
}

function sanitizeQuizSet(s) {
  if (!s || typeof s !== 'object') return null;
  const questions = (Array.isArray(s.questions) ? s.questions : []).map(sanitizeQuestion).filter(Boolean).slice(0, LIMITS.questions);
  const seen = new Set();
  for (const q of questions) { if (seen.has(q.id)) q.id = newId('q'); seen.add(q.id); }
  const title = clean(s.title, LIMITS.title);
  if (!title || !questions.length) return null;
  const t = Number(s.timeLimit);
  return {
    id: /^[\w-]{4,40}$/.test(s.id || '') ? s.id : newId('s'),
    title,
    author: clean(s.author, LIMITS.author),
    timeLimit: TIME_OPTIONS.includes(t) ? t : 15,
    shuffle: s.shuffle !== false,
    createdAt: Number(s.createdAt) || Date.now(),
    updatedAt: Number(s.updatedAt) || Date.now(),
    questions,
  };
}

// ------------------------------------------------------------------ CSV / 엑셀 붙여넣기
/** CSV 또는 탭 구분(엑셀 복사) 텍스트 → 2차원 배열. 따옴표·줄바꿈 처리 */
function parseTable(text) {
  text = String(text ?? '').replace(/^\uFEFF/, '');
  const firstLine = text.split(/\r?\n/).find((l) => l.trim()) || '';
  const delim = firstLine.includes('\t') ? '\t' : firstLine.includes(',') ? ',' : firstLine.includes(';') ? ';' : '\t';
  const rows = [];
  let row = [], cell = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else inQ = false; }
      else cell += c;
    } else if (c === '"' && cell === '') inQ = true;
    else if (c === delim) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some((x) => x));
}

const HEADER_WORDS = /^(문제|질문|문항|question)/i;

/** 표 → 문제 목록. 열: 문제, 보기1, 보기2, 보기3, 보기4, 정답, 해설 (정답: 번호 1~4 또는 O/X) */
function tableToQuestions(rows) {
  const questions = [], errors = [];
  rows.forEach((r, idx) => {
    if (idx === 0 && HEADER_WORDS.test(r[0] || '')) return; // 머리글 행 건너뛰기
    const line = idx + 1;
    const [q, c1, c2, c3, c4, ans, ex] = [...r, '', '', '', '', '', '', ''];
    const a = String(ans).trim().toUpperCase().replace(/번$/, '').replace('⭕', 'O').replace('❌', 'X').replace('○', 'O').replace('×', 'X');
    const choices = [c1, c2, c3, c4].map((x) => x.trim()).filter(Boolean);
    let item;
    if (a === 'O' || a === 'X') {
      item = { type: 'ox', q, choices: [], answer: a === 'O' ? 0 : 1, ex };
    } else {
      const n = Number(a);
      item = { type: 'choice', q, choices, answer: Number.isInteger(n) ? n - 1 : -1, ex };
    }
    const errs = validateQuestion(item);
    if (errs.length) errors.push(`${line}행: ${errs[0]}`);
    else questions.push(sanitizeQuestion(item));
  });
  return { questions: questions.filter(Boolean), errors };
}

const CSV_HEADER = ['문제', '보기1', '보기2', '보기3', '보기4', '정답(번호 또는 O/X)', '해설'];

function questionsToCSV(questions) {
  const esc = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = "'" + s; // 엑셀 수식 주입 방지
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = questions.map((q) => {
    const ch = q.type === 'ox' ? ['', '', '', ''] : [...q.choices, '', '', '', ''].slice(0, 4);
    const ans = q.type === 'ox' ? (q.answer === 0 ? 'O' : 'X') : String(q.answer + 1);
    return [q.q, ...ch, ans, q.ex].map(esc).join(',');
  });
  return '\uFEFF' + [CSV_HEADER.join(','), ...rows].join('\r\n');
}

const CSV_TEMPLATE_ROWS = [
  { type: 'choice', q: '우리나라의 수도는?', choices: ['부산', '서울', '대구', '광주'], answer: 1, ex: '대한민국의 수도는 서울이에요.' },
  { type: 'ox', q: '고래는 포유류이다.', choices: [], answer: 0, ex: '새끼를 낳고 젖을 먹여요.' },
  { type: 'choice', q: '3 + 4 = ?', choices: ['6', '7'], answer: 1, ex: '' },
];

/** 파일 바이트 → 텍스트 (UTF-8 실패 시 한국어 엑셀 기본 CP949(EUC-KR)로 해석) */
function decodeBytes(buf) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { /* fallthrough */ }
  try { return new TextDecoder('euc-kr').decode(buf); } catch { return new TextDecoder().decode(buf); }
}

// ------------------------------------------------------------------ 공유 코드
const SHARE_PREFIX = 'MQZ1-';
function b64urlEncode(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
function encodeShare(set) {
  const compact = {
    t: set.title, a: set.author, l: set.timeLimit, s: set.shuffle ? 1 : 0,
    q: set.questions.map((q) => [q.type === 'ox' ? 0 : 1, q.q, q.type === 'ox' ? [] : q.choices, q.answer, q.ex || '']),
  };
  return SHARE_PREFIX + b64urlEncode(new TextEncoder().encode(JSON.stringify(compact)));
}
function decodeShare(code) {
  const s = String(code ?? '').replace(/\s+/g, '');
  if (!s.startsWith(SHARE_PREFIX)) throw new Error('공유 코드 형식이 아니에요 (MQZ1- 로 시작)');
  let c;
  try { c = JSON.parse(new TextDecoder().decode(b64urlDecode(s.slice(SHARE_PREFIX.length)))); } catch { throw new Error('공유 코드가 손상되었어요. 전체를 다시 복사해 주세요.'); }
  const set = sanitizeQuizSet({
    title: c.t, author: c.a, timeLimit: c.l, shuffle: c.s !== 0,
    questions: (c.q || []).map(([t, q, choices, answer, ex]) => ({ type: t === 0 ? 'ox' : 'choice', q, choices, answer, ex })),
  });
  if (!set) throw new Error('공유 코드에 올바른 문제가 없어요');
  return set;
}

/** 외부(JSON 파일/공유 코드)에서 들어온 문제집: 새 id 부여해 기존 것과 충돌 방지 */
function importAsNew(set) {
  const s = sanitizeQuizSet(set);
  if (!s) return null;
  return { ...s, id: newId('s'), createdAt: Date.now(), updatedAt: Date.now(), questions: s.questions.map((q) => ({ ...q, id: newId('q') })) };
}

// ------------------------------------------------------------------ 기본 예시 문제집
const SAMPLE_SETS = [
  {
    id: 'sample-basic', title: '예시: 생활 속 상식 퀴즈', author: '무브런', timeLimit: 15, shuffle: true, createdAt: 0, updatedAt: 0,
    questions: [
      { id: 'sb1', type: 'choice', q: '무지개의 색깔은 모두 몇 가지일까요?', choices: ['5가지', '6가지', '7가지', '8가지'], answer: 2, ex: '빨주노초파남보 7가지예요.' },
      { id: 'sb2', type: 'ox', q: '펭귄은 날 수 있는 새이다.', choices: [], answer: 1, ex: '펭귄은 날지 못하지만 헤엄을 아주 잘 쳐요.' },
      { id: 'sb3', type: 'choice', q: '일주일은 며칠일까요?', choices: ['5일', '7일', '10일'], answer: 1, ex: '월~일요일까지 7일이에요.' },
      { id: 'sb4', type: 'choice', q: '얼음이 녹으면 무엇이 될까요?', choices: ['물', '수증기'], answer: 0, ex: '고체(얼음) → 액체(물)로 변해요.' },
      { id: 'sb5', type: 'ox', q: '태극기의 가운데 원(태극) 색은 빨간색과 파란색이다.', choices: [], answer: 0, ex: '위는 빨강, 아래는 파랑이에요.' },
      { id: 'sb6', type: 'choice', q: '다음 중 곤충은?', choices: ['거미', '개미', '지렁이', '달팽이'], answer: 1, ex: '곤충은 다리가 6개이고 몸이 머리·가슴·배로 나뉘어요.' },
    ],
  },
  {
    id: 'sample-math', title: '예시: 구구단 도전', author: '무브런', timeLimit: 10, shuffle: true, createdAt: 0, updatedAt: 0,
    questions: [
      { id: 'sm1', type: 'choice', q: '3 × 4 = ?', choices: ['7', '12', '14', '16'], answer: 1, ex: '' },
      { id: 'sm2', type: 'choice', q: '6 × 7 = ?', choices: ['42', '36', '48', '49'], answer: 0, ex: '' },
      { id: 'sm3', type: 'ox', q: '8 × 8 = 64', choices: [], answer: 0, ex: '' },
      { id: 'sm4', type: 'choice', q: '9 × 3 = ?', choices: ['24', '27', '21', '30'], answer: 1, ex: '' },
      { id: 'sm5', type: 'ox', q: '7 × 6 = 48', choices: [], answer: 1, ex: '7 × 6 = 42예요.' },
      { id: 'sm6', type: 'choice', q: '5 × 9 = ?', choices: ['40', '45', '50'], answer: 1, ex: '' },
    ],
  },
];

__exports.LIMITS = LIMITS;
__exports.TIME_OPTIONS = TIME_OPTIONS;
__exports.MODES = MODES;
__exports.newId = newId;
__exports.choicesOf = choicesOf;
__exports.answerLabel = answerLabel;
__exports.validateQuestion = validateQuestion;
__exports.sanitizeQuestion = sanitizeQuestion;
__exports.sanitizeQuizSet = sanitizeQuizSet;
__exports.parseTable = parseTable;
__exports.tableToQuestions = tableToQuestions;
__exports.CSV_HEADER = CSV_HEADER;
__exports.questionsToCSV = questionsToCSV;
__exports.CSV_TEMPLATE_ROWS = CSV_TEMPLATE_ROWS;
__exports.decodeBytes = decodeBytes;
__exports.encodeShare = encodeShare;
__exports.decodeShare = decodeShare;
__exports.importAsNew = importAsNew;
__exports.SAMPLE_SETS = SAMPLE_SETS;
};
__defs["js/content.js"] = function (__exports) {
// 기본 학습 콘텐츠 (교사 관리 화면에서 수정·추가 가능)
// ※ 아래 문항은 일반 상식·기초 수학 수준으로 새롭게 작성한 예시이며, 특정 교과서 원문이 아닙니다.
const { SAMPLE_SETS, sanitizeQuizSet, LIMITS } = __req("js/quiz.js");

const DEFAULT_CONTENT = {
  version: 1,
  ox: [
    { q: '고래는 물고기이다.', a: 'X', ex: '고래는 새끼를 낳고 젖을 먹이는 포유류예요.' },
    { q: '태양은 동쪽에서 떠서 서쪽으로 진다.', a: 'O', ex: '지구가 서쪽에서 동쪽으로 자전하기 때문이에요.' },
    { q: '거미의 다리는 6개이다.', a: 'X', ex: '거미의 다리는 8개예요. 다리 6개는 곤충이에요.' },
    { q: '물은 0℃보다 낮으면 얼음이 될 수 있다.', a: 'O', ex: '1기압에서 물의 어는점은 0℃예요.' },
    { q: '삼각형의 꼭짓점은 4개이다.', a: 'X', ex: '삼각형의 꼭짓점과 변은 3개씩이에요.' },
    { q: '1시간은 60분이다.', a: 'O', ex: '1시간 = 60분, 1분 = 60초예요.' },
    { q: '달은 스스로 빛을 낸다.', a: 'X', ex: '달은 햇빛을 반사해서 밝게 보여요.' },
    { q: '식물은 햇빛을 이용해 양분을 만든다.', a: 'O', ex: '이것을 광합성이라고 해요.' },
    { q: '7 × 8 = 54 이다.', a: 'X', ex: '7 × 8 = 56이에요.' },
    { q: '우리나라의 수도는 서울이다.', a: 'O', ex: '대한민국의 수도는 서울특별시예요.' },
    { q: '자석의 같은 극끼리는 서로 끌어당긴다.', a: 'X', ex: '같은 극끼리는 밀어내고, 다른 극끼리 끌어당겨요.' },
    { q: '1년은 12개월이다.', a: 'O', ex: '1월부터 12월까지 12개월이에요.' },
    { q: '정사각형은 네 변의 길이가 모두 같다.', a: 'O', ex: '정사각형은 네 변의 길이와 네 각의 크기가 모두 같아요.' },
    { q: '박쥐는 새의 한 종류이다.', a: 'X', ex: '박쥐는 날 수 있는 포유류예요.' },
    { q: '100은 짝수이다.', a: 'O', ex: '2로 나누어떨어지는 수는 짝수예요.' },
    { q: '세종대왕은 훈민정음을 만들었다.', a: 'O', ex: '훈민정음은 1443년에 만들어지고 1446년에 반포되었어요.' },
    { q: '소리는 진공 상태에서도 전달된다.', a: 'X', ex: '소리는 공기 같은 물질이 있어야 전달돼요.' },
    { q: '0.5는 1/2과 같은 크기이다.', a: 'O', ex: '1/2 = 0.5예요.' },
  ],
  bubbleSets: [
    { name: '과일 찾기', targets: ['사과', '바나나', '포도', '딸기', '수박', '복숭아', '귤', '배', '참외', '키위'], distractors: ['당근', '오이', '배추', '감자', '양파', '시금치', '무', '고추'] },
    { name: '동물 찾기', targets: ['호랑이', '토끼', '고양이', '강아지', '코끼리', '기린', '사자', '곰'], distractors: ['소나무', '장미', '해바라기', '민들레', '선인장', '튤립', '대나무'] },
    { name: 'English: Animals', targets: ['cat', 'dog', 'lion', 'tiger', 'rabbit', 'bear', 'horse', 'duck'], distractors: ['apple', 'desk', 'book', 'chair', 'pencil', 'milk', 'bag', 'cup'] },
    { name: '짝수 찾기', generator: 'even' },
    { name: '3의 배수 찾기', generator: 'mult3' },
  ],
  activeBubbleSet: -1, // -1 = 무작위
  math: { maxNumber: 10 },
  quizSets: SAMPLE_SETS,       // 나만의 퀴즈 문제집
  allowStudentMaker: true,     // 학생도 문제 만들기 가능 (끄면 교사 PIN 필요)
};

/** 숫자 생성형 버블 세트 */
function generateBubbleItem(gen, wantTarget) {
  const tests = {
    even: (n) => n % 2 === 0,
    odd: (n) => n % 2 === 1,
    mult3: (n) => n % 3 === 0,
    big: (n) => n > 10,
  };
  const ok = tests[gen] || tests.even;
  for (let i = 0; i < 100; i++) {
    const n = 1 + Math.floor(Math.random() * 30);
    if (ok(n) === wantTarget) return String(n);
  }
  return wantTarget ? '2' : '1';
}

/** 콘텐츠 유효성 검사·정규화 (교사 입력/가져오기 대비) */
function sanitizeContent(c) {
  const out = JSON.parse(JSON.stringify(DEFAULT_CONTENT));
  if (!c || typeof c !== 'object') return out;
  const clean = (s, max = 80) => String(s ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, max);
  if (Array.isArray(c.ox)) {
    const ox = c.ox
      .map((i) => ({ q: clean(i.q, 120), a: String(i.a).toUpperCase() === 'O' ? 'O' : 'X', ex: clean(i.ex, 160) }))
      .filter((i) => i.q);
    if (ox.length) out.ox = ox.slice(0, 300);
  }
  if (Array.isArray(c.bubbleSets)) {
    const sets = c.bubbleSets
      .map((s) => s.generator
        ? { name: clean(s.name, 30), generator: ['even', 'odd', 'mult3', 'big'].includes(s.generator) ? s.generator : 'even' }
        : {
            name: clean(s.name, 30),
            targets: (s.targets || []).map((t) => clean(t, 12)).filter(Boolean).slice(0, 50),
            distractors: (s.distractors || []).map((t) => clean(t, 12)).filter(Boolean).slice(0, 50),
          })
      .filter((s) => s.name && (s.generator || (s.targets.length >= 2 && s.distractors.length >= 2)));
    if (sets.length) out.bubbleSets = sets.slice(0, 50);
  }
  if (Array.isArray(c.quizSets)) {
    const seen = new Set();
    out.quizSets = c.quizSets.map(sanitizeQuizSet).filter((s) => s && !seen.has(s.id) && seen.add(s.id)).slice(0, LIMITS.sets);
  }
  if (typeof c.allowStudentMaker === 'boolean') out.allowStudentMaker = c.allowStudentMaker;
  const a = Number(c.activeBubbleSet);
  out.activeBubbleSet = Number.isInteger(a) && a >= -1 && a < out.bubbleSets.length ? a : -1;
  return out;
}

__exports.DEFAULT_CONTENT = DEFAULT_CONTENT;
__exports.generateBubbleItem = generateBubbleItem;
__exports.sanitizeContent = sanitizeContent;
};
__defs["js/games/bubble-pop.js"] = function (__exports) {
const { text, roundRect, hud, circle, COLORS, rand, pick } = __req("js/fx.js");
const { generateBubbleItem } = __req("js/content.js");

const HUES = ['#5b8cff', '#a66bff', '#ff7ab6', '#34c7d9', '#ffb020', '#2ecc71'];

class BubblePop {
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

__exports.default = BubblePop;
};
__defs["js/games/flappy-arms.js"] = function (__exports) {
const { text, roundRect, hud, circle, COLORS, rand } = __req("js/fx.js");
const { FlapDetector } = __req("js/gestures.js");

class FlappyArms {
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

__exports.default = FlappyArms;
};
__defs["js/games/pose-wall.js"] = function (__exports) {
const { text, roundRect, hud, stickFigure, COLORS, pick } = __req("js/fx.js");
const { TARGET_POSES, poseMatch } = __req("js/gestures.js");

const WALLS = 10;

class PoseWall {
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

__exports.default = PoseWall;
};
__defs["js/games/ox-quiz.js"] = function (__exports) {
const { text, roundRect, hud, COLORS, shuffle } = __req("js/fx.js");
const { sideZone } = __req("js/gestures.js");

const TOTAL = 10;

class OxQuiz {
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

__exports.default = OxQuiz;
};
__defs["js/games/jump-runner.js"] = function (__exports) {
const { text, roundRect, hud, circle, COLORS, rand } = __req("js/fx.js");
const { JumpSquatDetector } = __req("js/gestures.js");

class JumpRunner {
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

__exports.default = JumpRunner;
};
__defs["js/games/camera-check.js"] = function (__exports) {
const { text, roundRect, COLORS } = __req("js/fx.js");
const { RPS_EMOJI, RPS_LABEL, sideZone, armDirection } = __req("js/gestures.js");

/** 카메라·인식 점검 도구 (기록 저장 안 함) */
class CameraCheck {
  static meta = {
    id: 'camera-check', title: '카메라 · 인식 점검', emoji: '📷', input: 'both', numHands: 2, tool: true,
    category: '도구', subject: '설치 점검',
    desc: '손가락 개수, 손모양, 전신 인식 상태를 실시간으로 확인합니다.',
    howto: ['밝은 곳에서 사용하세요(역광 피하기).', '손 게임: 카메라에서 50cm~1m', '전신 게임: 카메라에서 2~3m'],
    fallback: '카메라가 필요합니다',
  };
  constructor(host) { this.h = host; this.fps = 0; this.acc = 0; this.frames = 0; }
  update(dt, inp) {
    this.inp = inp;
    this.acc += dt; this.frames++;
    if (this.acc >= 0.5) { this.fps = Math.round(this.frames / this.acc); this.acc = 0; this.frames = 0; }
    if (inp.pressed.has('escape')) this.h.finish(null);
  }
  render(g) {
    const { w, h } = this.h;
    const s = Math.min(w / 1280, h / 720) || 1;
    const inp = this.inp;
    if (!inp) return;
    const lines = [];
    lines.push(`카메라: ${this.h.hasCamera ? '✅ 연결됨' : '❌ 없음 (권한/연결 확인)'}`);
    lines.push(`인식 속도: ${this.h.visionFps ?? 0} fps · 화면 ${this.fps} fps`);
    lines.push(`손: ${inp.hands.length}개 인식`);
    inp.hands.forEach((hd, i) => {
      lines.push(`  손${i + 1}: 손가락 ${hd.count}개 · 모양 ${hd.shape ? RPS_EMOJI[hd.shape] + ' ' + RPS_LABEL[hd.shape] : '-'}`);
    });
    if (inp.pose) {
      const zx = (inp.pose.hipMid || inp.pose.shMid).x / w;
      const a = armDirection(inp.pose.screenLeft), b = armDirection(inp.pose.screenRight);
      lines.push(`전신: ✅ 인식 · 위치 ${sideZone(zx) === 'O' ? '왼쪽(⭕)' : sideZone(zx) === 'X' ? '오른쪽(❌)' : '가운데'}`);
      lines.push(`  팔 각도: 왼 ${a === null ? '-' : Math.round(a) + '°'} / 오 ${b === null ? '-' : Math.round(b) + '°'} · 하체 ${inp.pose.hipMid ? '보임' : '안 보임'}`);
    } else lines.push('전신: ❌ 미인식 (뒤로 물러나 상체가 모두 보이게)');
    const bw = 560 * s, bh = (lines.length * 38 + 30) * s;
    roundRect(g, 20, 20, bw, bh, 18, 'rgba(0,0,0,0.65)', COLORS.primary, 3);
    lines.forEach((l, i) => text(g, l, 40, 20 + (34 + i * 38) * s, { size: 24 * s, align: 'left' }));
    text(g, 'ESC 또는 [그만하기]로 나가기', w / 2, h - 30 * s, { size: 22 * s, color: '#ddd' });
  }
}

__exports.default = CameraCheck;
};
__defs["js/games/index.js"] = function (__exports) {
const FingerMath = __req("js/games/finger-math.js").default;
const RpsOrder = __req("js/games/rps-order.js").default;
const BubblePop = __req("js/games/bubble-pop.js").default;
const FlappyArms = __req("js/games/flappy-arms.js").default;
const PoseWall = __req("js/games/pose-wall.js").default;
const OxQuiz = __req("js/games/ox-quiz.js").default;
const JumpRunner = __req("js/games/jump-runner.js").default;
const CameraCheck = __req("js/games/camera-check.js").default;

const GAMES = [FingerMath, RpsOrder, BubblePop, FlappyArms, PoseWall, OxQuiz, JumpRunner];
const TOOLS = [CameraCheck];
const ALL = [...GAMES, ...TOOLS];
const byId = (id) => ALL.find((g) => g.meta.id === id);

__exports.GAMES = GAMES;
__exports.TOOLS = TOOLS;
__exports.ALL = ALL;
__exports.byId = byId;
};
__defs["js/engine.js"] = function (__exports) {
// 게임 호스트: 캔버스 루프, 입력 통합(모션+키보드+마우스), 카운트다운, 일시정지, 결과
const { Particles, text, circle, COLORS, roundRect } = __req("js/fx.js");
const { analyzeHand, poseBasics, smoothLandmarks, HAND_CONNECTIONS, POSE_CONNECTIONS } = __req("js/gestures.js");

class GameHost {
  constructor({ canvas, video, vision, audio, settings, content, onEnd, onExit, makeVideoPlayer }) {
    Object.assign(this, { canvas, video, vision, audio, settings, content, onEnd, onExit, makeVideoPlayer });
    this.g = canvas.getContext('2d');
    this.fx = new Particles();
    this.keys = new Set(); this.pressed = new Set(); this.click = null; this.mouse = null;
    this.raf = 0; this.state = 'idle';
    this.prevHands = []; this.prevPose = null; this.lastHands = []; this.lastPose = null;
    this.visionFrames = 0; this.visionAcc = 0; this.visionFps = 0; this.noBodyT = 0;
    this._onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (this.state === 'playing' || this.state === 'countdown') {
        if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
      }
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
      if ((k === 'p' || k === 'escape') && this.Game && !this.Game.meta.tool) this.togglePause();
    };
    this._onKeyUp = (e) => this.keys.delete(e.key.toLowerCase());
    this._onPointer = (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse = { x: e.clientX - r.left, y: e.clientY - r.top, source: 'mouse' };
      if (e.type === 'pointerdown') { this.click = { ...this.mouse }; this.audio.unlock(); }
    };
    this._onResize = () => this.resize();
    this._onVis = () => { if (document.hidden && this.state === 'playing') this.pause(); };
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const r = this.canvas.getBoundingClientRect();
    this.w = Math.max(320, r.width); this.h = Math.max(240, r.height);
    this.canvas.width = Math.round(this.w * dpr); this.canvas.height = Math.round(this.h * dpr);
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  get hasCamera() { return this.vision?.hasCamera; }
  get timeLeft() { return this.Game?.meta.timed ? Math.max(0, this.settings.duration - this.elapsed) : null; }

  async start(Game) {
    this.stop();
    this.Game = Game; this.elapsed = 0; this.state = 'countdown'; this.countdown = 3.2; this.lastCount = 4;
    this.fx = new Particles();
    this.prevHands = []; this.prevPose = null; this.lastHands = []; this.lastPose = null;
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('resize', this._onResize);
    document.addEventListener('visibilitychange', this._onVis);
    this.canvas.addEventListener('pointermove', this._onPointer);
    this.canvas.addEventListener('pointerdown', this._onPointer);
    this.resize();
    this.game = new Game(this);
    if (Game.meta.tool) this.state = 'playing';
    this.last = performance.now();
    const loop = (t) => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (t - this.last) / 1000);
      this.last = t;
      try { this.frame(dt); } catch (e) { console.error(e); this.error = e; }
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVis);
    this.canvas.removeEventListener('pointermove', this._onPointer);
    this.canvas.removeEventListener('pointerdown', this._onPointer);
    try { this.game?.destroy?.(); } catch (e) { console.error(e); }
    this.state = 'idle'; this.game = null;
  }

  pause() {
    if (this.state === 'playing' || this.state === 'countdown') { this.prevState = this.state; this.state = 'paused'; this.game?.onPause?.(); }
  }
  resume() {
    if (this.state === 'paused') { this.state = this.prevState || 'playing'; this.last = performance.now(); if (this.state === 'playing') this.game?.onResume?.(); }
  }
  togglePause() { this.state === 'paused' ? this.resume() : this.pause(); }

  finish(result) {
    if (this.state === 'ended') return;
    this.state = 'ended';
    if (!result) { this.stop(); this.onExit?.(); return; }
    if (!result.error) this.audio.play('win');
    const r = {
      ...result,
      seconds: Math.round(this.elapsed),
      accuracy: result.total ? Math.round((result.correct / result.total) * 100) : 0,
      camera: !!this.hasCamera,
    };
    setTimeout(() => { this.stop(); this.onEnd?.(r); }, 600);
  }

  // ---- 좌표 변환: 정규화(원본 영상) → 캔버스 픽셀 (object-fit: cover + 거울모드)
  /** 카메라를 그릴 영역 (게임이 cameraRect 를 정의하면 그 영역, 아니면 전체 화면) */
  viewRect() {
    return this.game?.cameraRect?.(this.w, this.h) || { x: 0, y: 0, w: this.w, h: this.h, fit: 'cover' };
  }

  mapper() {
    const vw = this.video?.videoWidth || 1280, vh = this.video?.videoHeight || 720;
    const R = this.viewRect();
    const sc = R.fit === 'contain' ? Math.min(R.w / vw, R.h / vh) : Math.max(R.w / vw, R.h / vh);
    const dw = vw * sc, dh = vh * sc, ox = R.x + (R.w - dw) / 2, oy = R.y + (R.h - dh) / 2;
    const mirror = this.settings.mirror;
    return { dw, dh, ox, oy, R, map: (p) => ({ ...p, x: ox + (mirror ? 1 - p.x : p.x) * dw, y: oy + p.y * dh }) };
  }

  buildInput(dt) {
    const meta = this.Game.meta;
    const kinds = { hand: meta.input === 'hand' || meta.input === 'both', pose: meta.input === 'pose' || meta.input === 'both' };
    if (meta.input === 'both') { this.alt = !this.alt; kinds.hand = this.alt; kinds.pose = !this.alt; }
    const det = this.vision?.detect(kinds) || { hands: [], pose: null, fresh: false };
    const { map } = this.mapper();
    const a = this.settings.smoothing;
    if (det.fresh) {
      this.visionFrames++;
      if (kinds.hand) {
        const sorted = det.hands.map((hd) => ({ ...hd, lm: hd.lm.map(map) })).sort((x, y) => x.lm[0].x - y.lm[0].x);
        this.lastHands = sorted.slice(0, meta.numHands || 2).map((hd, i) => {
          const prev = this.prevHands[i];
          const lm = prev && sorted.length === this.prevHands.length ? smoothLandmarks(prev, hd.lm, a) : hd.lm;
          return { ...hd, lm };
        });
        this.prevHands = this.lastHands.map((x) => x.lm);
      }
      if (kinds.pose) {
        this.lastPose = det.pose ? smoothLandmarks(this.prevPose, det.pose.map(map), a) : null;
        this.prevPose = this.lastPose;
      }
    }
    this.visionAcc += dt;
    if (this.visionAcc >= 1) { this.visionFps = Math.round(this.visionFrames / this.visionAcc); this.visionFrames = 0; this.visionAcc = 0; }

    const sens = this.settings.sensitivity;
    const hands = this.lastHands.map((hd) => {
      const an = analyzeHand(hd.lm, sens);
      return { ...hd, ...an, tip: { x: hd.lm[8].x, y: hd.lm[8].y } };
    });
    const pose = this.lastPose ? poseBasics(this.lastPose) : null;
    this.lastPoseSeen = !!pose;
    const pointers = hands.map((hd) => ({ ...hd.tip, source: 'hand' }));
    if (this.mouse) pointers.push(this.mouse);
    const inp = { hands, pose, pointers, click: this.click, keys: this.keys, pressed: this.pressed, hasCamera: this.hasCamera };
    return inp;
  }

  frame(dt) {
    const g = this.g;
    if (!this.game) return;
    const inp = this.buildInput(this.state === 'paused' ? 0 : dt);
    if (this.state === 'countdown') {
      this.countdown -= dt;
      const c = Math.ceil(this.countdown);
      if (c !== this.lastCount && c > 0) { this.audio.play('count'); this.lastCount = c; }
      if (this.countdown <= 0) { this.state = 'playing'; this.audio.play('go'); }
    } else if (this.state === 'playing') {
      this.elapsed += dt;
      this.game.update(dt, inp);
      this.fx.update(dt);
      if (this.Game.meta.timed && this.timeLeft <= 0 && this.state === 'playing') this.finish(this.game.result());
      // 인식 안내
      const needPose = this.Game.meta.input === 'pose', needHand = this.Game.meta.input === 'hand';
      const missing = this.hasCamera && ((needPose && !inp.pose) || (needHand && !inp.hands.length));
      this.noBodyT = missing ? this.noBodyT + dt : 0;
    }
    this.pressed.clear(); this.click = null;

    // ---- 렌더링
    g.clearRect(0, 0, this.w, this.h);
    this.drawCamera(g);
    if (this.settings.showSkeleton) this.drawSkeleton(g, inp);
    this.game?.render(g);
    this.fx.render(g);
    this.drawPointers(g, inp);
    const s = Math.min(this.w / 1280, this.h / 720) || 1;
    if (this.noBodyT > 1.2) {
      const msg = this.Game.meta.input === 'pose' ? '🧍 몸(상체)이 화면에 보이게 뒤로 물러나 주세요' : '✋ 손을 카메라에 보여 주세요';
      roundRect(g, this.w / 2 - 330 * s, this.h - 140 * s, 660 * s, 56 * s, 16, 'rgba(255,176,32,0.92)');
      text(g, msg, this.w / 2, this.h - 112 * s, { size: 26 * s, color: '#222', stroke: false });
    }
    if (this.state === 'countdown') {
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, this.w, this.h);
      text(g, this.Game.meta.title, this.w / 2, this.h * 0.3, { size: 48 * s, color: COLORS.gold });
      text(g, String(Math.max(1, Math.ceil(this.countdown))), this.w / 2, this.h * 0.55, { size: 200 * s });
    }
    if (this.state === 'paused') {
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 0, this.w, this.h);
      text(g, '⏸ 일시정지', this.w / 2, this.h * 0.45, { size: 72 * s });
      text(g, 'P 키 또는 [계속하기] 버튼', this.w / 2, this.h * 0.58, { size: 28 * s, color: '#ddd' });
    }
  }

  drawCamera(g) {
    const grd = g.createLinearGradient(0, 0, 0, this.h);
    grd.addColorStop(0, '#1c2a5a'); grd.addColorStop(1, '#3a1c5a');
    g.fillStyle = grd; g.fillRect(0, 0, this.w, this.h);
    if (!this.hasCamera) return;
    const { dw, dh, ox, oy, R } = this.mapper();
    g.save();
    g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip();
    g.fillStyle = '#000'; g.fillRect(R.x, R.y, R.w, R.h);
    g.globalAlpha = this.settings.cameraOpacity;
    if (this.settings.mirror) { g.translate(this.w, 0); g.scale(-1, 1); g.drawImage(this.video, this.w - ox - dw, oy, dw, dh); }
    else g.drawImage(this.video, ox, oy, dw, dh);
    g.restore();
    g.fillStyle = `rgba(10,15,40,${0.55 * (1 - this.settings.cameraOpacity) + 0.15})`;
    g.fillRect(R.x, R.y, R.w, R.h);
  }

  drawSkeleton(g, inp) {
    g.lineWidth = 4; g.lineCap = 'round';
    for (const hd of inp.hands) {
      g.strokeStyle = 'rgba(91,140,255,0.85)';
      for (const [a, b] of HAND_CONNECTIONS) { g.beginPath(); g.moveTo(hd.lm[a].x, hd.lm[a].y); g.lineTo(hd.lm[b].x, hd.lm[b].y); g.stroke(); }
      const tips = { thumb: 4, index: 8, middle: 12, ring: 16, pinky: 20 };
      for (const [k, i] of Object.entries(tips)) circle(g, hd.lm[i].x, hd.lm[i].y, 7, hd.states?.[k] ? COLORS.good : 'rgba(255,255,255,0.5)');
    }
    if (inp.pose) {
      const lm = inp.pose.lm;
      g.strokeStyle = 'rgba(46,204,113,0.8)'; g.lineWidth = 6;
      for (const [a, b] of POSE_CONNECTIONS) {
        if ((lm[a].visibility ?? 1) < 0.4 || (lm[b].visibility ?? 1) < 0.4) continue;
        g.beginPath(); g.moveTo(lm[a].x, lm[a].y); g.lineTo(lm[b].x, lm[b].y); g.stroke();
      }
      circle(g, lm[0].x, lm[0].y, 10, 'rgba(255,255,255,0.7)');
    }
    g.lineCap = 'butt';
  }

  drawPointers(g, inp) {
    for (const p of inp.pointers) {
      if (p.source !== 'hand') continue;
      circle(g, p.x, p.y, 16, 'rgba(255,213,74,0.35)', '#ffd54a', 4);
    }
  }
}

__exports.GameHost = GameHost;
};
__defs["js/vision.js"] = function (__exports) {
// 카메라 + MediaPipe Tasks Vision 래퍼
// 영상은 브라우저 안에서만 처리되며 서버로 전송되지 않습니다.

const VER = '0.10.14';
const CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VER}`;
// 동적 import는 모듈 위치 기준으로 해석되므로 절대 URL로 변환
const abs = (p) => new URL(p, __base).href;
const LOCAL = abs('../vendor/mediapipe');
const MODELS = {
  hand: {
    local: abs('../vendor/models/hand_landmarker.task'),
    remote: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
  },
  pose: {
    local: abs('../vendor/models/pose_landmarker_lite.task'),
    remote: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
  },
};

const PATHS = { CDN, LOCAL, MODELS };

async function exists(url) {
  try { const r = await fetch(url, { method: 'HEAD', cache: 'no-store' }); return r.ok; } catch { return false; }
}

class Vision {
  constructor() {
    this.lib = null; this.fileset = null; this.hand = null; this.pose = null;
    this.video = null; this.stream = null; this.lastTs = -1; this.useGpu = true;
    this.status = 'idle';
  }

  async init(onStatus = () => {}) {
    if (this.fileset) return;
    onStatus('인식 엔진 불러오는 중…');
    const localOk = await exists(`${LOCAL}/vision_bundle.mjs`);
    const base = localOk ? LOCAL : CDN;
    this.lib = await import(/* @vite-ignore */ `${base}/vision_bundle.mjs`);
    this.fileset = await this.lib.FilesetResolver.forVisionTasks(`${base}/wasm`);
    this.source = localOk ? 'local' : 'cdn';
  }

  async modelPath(kind) {
    return (await exists(MODELS[kind].local)) ? MODELS[kind].local : MODELS[kind].remote;
  }

  async create(Klass, opts) {
    try {
      return await Klass.createFromOptions(this.fileset, { ...opts, baseOptions: { ...opts.baseOptions, delegate: this.useGpu ? 'GPU' : 'CPU' } });
    } catch (e) {
      if (!this.useGpu) throw e;
      console.warn('GPU 초기화 실패 → CPU로 전환', e);
      return Klass.createFromOptions(this.fileset, { ...opts, baseOptions: { ...opts.baseOptions, delegate: 'CPU' } });
    }
  }

  async ensure(kind, onStatus = () => {}) {
    await this.init(onStatus);
    if (kind === 'hand' && !this.hand) {
      onStatus('손 인식 모델 불러오는 중… (첫 실행 시 약 8MB)');
      this.hand = await this.create(this.lib.HandLandmarker, {
        baseOptions: { modelAssetPath: await this.modelPath('hand') },
        runningMode: 'VIDEO', numHands: 2,
        minHandDetectionConfidence: 0.5, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5,
      });
    }
    if (kind === 'pose' && !this.pose) {
      onStatus('전신 인식 모델 불러오는 중… (첫 실행 시 약 6MB)');
      this.pose = await this.create(this.lib.PoseLandmarker, {
        baseOptions: { modelAssetPath: await this.modelPath('pose') },
        runningMode: 'VIDEO', numPoses: 1,
        minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5,
      });
    }
  }

  static async listCameras() {
    try {
      const devs = await navigator.mediaDevices.enumerateDevices();
      return devs.filter((d) => d.kind === 'videoinput');
    } catch { return []; }
  }

  async startCamera(video, deviceId = '') {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('이 브라우저는 카메라를 지원하지 않거나, https/localhost 주소가 아닙니다.');
    if (this.stream && this.video === video && (!deviceId || this.deviceId === deviceId)) return;
    this.stopCamera();
    const constraints = {
      audio: false,
      video: deviceId
        ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
        : { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
    };
    this.stream = await navigator.mediaDevices.getUserMedia(constraints);
    this.deviceId = deviceId;
    video.srcObject = this.stream;
    video.muted = true; video.playsInline = true;
    await video.play();
    if (!video.videoWidth) await new Promise((r) => video.addEventListener('loadeddata', r, { once: true }));
    this.video = video;
  }

  stopCamera() {
    if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
    this.stream = null;
    if (this.video) this.video.srcObject = null;
  }

  get hasCamera() { return !!(this.stream && this.video && this.video.readyState >= 2); }

  /** kinds: {hand:bool, pose:bool} → {hands:[{lm,handed}], pose:lm|null} (정규화 좌표, 원본 영상 기준) */
  detect(kinds) {
    const out = { hands: [], pose: null, fresh: false };
    if (!this.hasCamera) return out;
    let ts = performance.now();
    if (ts <= this.lastTs) ts = this.lastTs + 1;
    if (this.video.currentTime === this.lastVideoTime) return out;
    this.lastVideoTime = this.video.currentTime;
    this.lastTs = ts;
    out.fresh = true;
    if (kinds.hand && this.hand) {
      const r = this.hand.detectForVideo(this.video, ts);
      const hd = r.handedness || r.handednesses || [];
      out.hands = (r.landmarks || []).map((lm, i) => ({ lm, handed: hd[i]?.[0]?.categoryName || '' }));
    }
    if (kinds.pose && this.pose) {
      const r = this.pose.detectForVideo(this.video, ts);
      out.pose = r.landmarks?.[0] || null;
    }
    return out;
  }
}

__exports.PATHS = PATHS;
__exports.Vision = Vision;
};
__defs["js/audio.js"] = function (__exports) {
// 효과음: WebAudio 합성음 (외부 음원 미사용 → 저작권 문제 없음)
class Sfx {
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

__exports.Sfx = Sfx;
};
__defs["js/dance-core.js"] = function (__exports) {
// 댄스 따라하기 핵심 로직 (DOM 비의존 · 단위 테스트 가능)
// - 포즈 → 9개 신체 부위 방향 각도(화면 기준, 도)
// - 기준 동작(선생님 녹화)과 학생 동작의 유사도
// - 시간 창(±0.35초) 안에서 가장 비슷한 기준 프레임과 비교 → 0.5초마다 PERFECT/GREAT/GOOD/MISS 판정

const SEGMENTS = [
  [11, 13], [13, 15], // 0,1 왼팔(위·아래)
  [12, 14], [14, 16], // 2,3 오른팔
  [23, 25], [25, 27], // 4,5 왼다리
  [24, 26], [26, 28], // 6,7 오른다리
  'torso',            // 8 몸통(어깨 중앙→골반 중앙)
];
const SEG_NAMES = ['왼팔 위', '왼팔 아래', '오른팔 위', '오른팔 아래', '왼다리 위', '왼다리 아래', '오른다리 위', '오른다리 아래', '몸통'];
// 춤은 팔 동작이 핵심 → 팔 가중치 높게 (서 있기만 해도 다리·몸통이 맞아 점수를 받는 것 방지)
const WEIGHTS = [1.3, 1.5, 1.3, 1.5, 0.35, 0.35, 0.35, 0.35, 0.2];
const SWAP = [2, 3, 0, 1, 6, 7, 4, 5, 8];
const ARMS = [0, 1, 2, 3];

const GRADES = [
  { id: 'PERFECT', min: 0.85, points: 100, color: '#ffd54a' },
  { id: 'GREAT', min: 0.72, points: 70, color: '#2ecc71' },
  { id: 'GOOD', min: 0.55, points: 40, color: '#5b8cff' },
  { id: 'MISS', min: -1, points: 0, color: '#ff5c5c' },
];
const gradeOf = (s) => GRADES.find((g) => s >= g.min);

const norm = (a) => { a = ((a + 180) % 360 + 360) % 360 - 180; return a === -180 ? 180 : a; };
const angDiff = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

// ------------------------------------------------------------------ YouTube 주소
/** 유튜브 주소(watch, youtu.be, shorts, embed, live, music) 또는 11자리 id → id / null */
function parseYouTubeId(input) {
  const s = String(input ?? '').trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  let u;
  try { u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s); } catch { return null; }
  const host = u.hostname.replace(/^www\.|^m\.|^music\./, '');
  let id = null;
  if (host === 'youtu.be') id = u.pathname.split('/')[1];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = u.searchParams.get('v');
    const m = u.pathname.match(/^\/(?:shorts|embed|live|v)\/([\w-]{11})/);
    if (!id && m) id = m[1];
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}
/** 주소의 t= / start= 값(초) */
function parseStartTime(input) {
  try {
    const u = new URL(/^https?:\/\//i.test(input) ? input : 'https://' + input);
    const t = u.searchParams.get('t') || u.searchParams.get('start');
    if (!t) return 0;
    if (/^\d+$/.test(t)) return Number(t);
    const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
    return m ? (Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0)) : 0;
  } catch { return 0; }
}
/** "1:30" / "90" / "1:02:03" → 초 (빈 값 → null) */
function parseClock(v) {
  const s = String(v ?? '').trim();
  if (!s) return null;
  if (!/^\d+(:\d{1,2}){0,2}$/.test(s)) return NaN;
  return s.split(':').reduce((acc, x) => acc * 60 + Number(x), 0);
}
const fmtClock = (sec) => {
  if (sec === null || sec === undefined || !Number.isFinite(sec)) return '';
  sec = Math.max(0, Math.round(sec));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
};

// ------------------------------------------------------------------ 포즈 특징
/** lm: 33개 랜드마크(픽셀 좌표). 반환: 9개 각도(정수, 도) 또는 null */
function poseFeature(lm, minVis = 0.5) {
  if (!lm || lm.length < 29) return null;
  const ok = (p) => p && (p.visibility === undefined || p.visibility >= minVis);
  const out = SEGMENTS.map((seg) => {
    let a, b;
    if (seg === 'torso') {
      const [ls, rs, lh, rh] = [lm[11], lm[12], lm[23], lm[24]];
      if (!ok(ls) || !ok(rs) || !ok(lh) || !ok(rh)) return null;
      a = { x: (ls.x + rs.x) / 2, y: (ls.y + rs.y) / 2 }; b = { x: (lh.x + rh.x) / 2, y: (lh.y + rh.y) / 2 };
    } else {
      [a, b] = [lm[seg[0]], lm[seg[1]]];
      if (!ok(a) || !ok(b)) return null;
    }
    if (Math.hypot(b.x - a.x, b.y - a.y) < 1e-6) return null;
    return Math.round((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI);
  });
  return ARMS.filter((i) => out[i] !== null).length >= 2 ? out : null;
}
const swapSides = (f) => (f ? SWAP.map((i) => f[i]) : f);
const reflectFeature = (f) => (f ? f.map((a) => (a === null ? null : norm(180 - a))) : f);

function simOne(ref, stu) {
  let wRef = 0, wHit = 0, sum = 0, arms = 0, worstArm = 1;
  for (let i = 0; i < 9; i++) {
    if (ref[i] === null || ref[i] === undefined) continue;
    wRef += WEIGHTS[i];
    if (stu[i] === null || stu[i] === undefined) continue;
    const d = angDiff(ref[i], stu[i]);
    const s = Math.max(0, 1 - Math.pow(d / 75, 1.5)); // 15°→0.91, 30°→0.75, 45°→0.54, 75°→0
    sum += WEIGHTS[i] * s;
    wHit += WEIGHTS[i];
    if (i < 4) { arms++; worstArm = Math.min(worstArm, s); }
  }
  if (!wRef || arms < 2) return 0;
  const coverage = wHit / wRef;
  // 한쪽 팔이라도 크게 틀리면 감점 (가만히 서서 한 팔만 우연히 맞는 경우 방지)
  return (sum / wHit) * (0.7 + 0.3 * coverage) * (0.5 + 0.5 * worstArm);
}

/** 유사도 0~1. 좌우 팔을 바꿔 따라 해도(거울/반대) 인정 */
function similarity(ref, stu, { allowSwap = true } = {}) {
  if (!ref || !stu) return 0;
  const a = simOne(ref, stu);
  return allowSwap ? Math.max(a, simOne(ref, swapSides(stu))) : a;
}

// ------------------------------------------------------------------ 기준 동작 트랙
const REF_HZ = 10;
class RefTrack {
  /** frames: [[ms, a0..a8]] (각도 null 허용) */
  constructor(frames = [], { reflect = false } = {}) {
    const list = frames.filter((f) => Array.isArray(f) && f.length === 10 && Number.isFinite(f[0])).sort((a, b) => a[0] - b[0]);
    this.t = list.map((f) => f[0] / 1000);
    this.f = list.map((f) => {
      const a = f.slice(1).map((x) => (x === null || !Number.isFinite(x) ? null : x));
      const v = ARMS.filter((i) => a[i] !== null).length >= 2 ? a : null;
      return reflect ? reflectFeature(v) : v;
    });
  }
  get length() { return this.t.length; }
  get duration() { return this.length ? this.t[this.length - 1] - this.t[0] : 0; }
  get validRatio() { return this.length ? this.f.filter(Boolean).length / this.length : 0; }
  lower(t) {
    let lo = 0, hi = this.t.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (this.t[m] < t) lo = m + 1; else hi = m; }
    return lo;
  }
  /** 시각 t 주변 ±win 안의 기준 프레임 중 최고 유사도. 기준 프레임이 없으면 null */
  bestMatch(t, stu, win = 0.35) {
    let best = null;
    for (let i = this.lower(t - win); i < this.t.length && this.t[i] <= t + win; i++) {
      if (!this.f[i]) continue;
      const s = stu ? similarity(this.f[i], stu) : 0;
      if (best === null || s > best) best = s;
    }
    return best;
  }
  /** 시각 t에 가장 가까운 유효 기준 자세 (±0.3초) */
  at(t) {
    const i = this.lower(t);
    let best = null, bd = 0.3;
    for (const j of [i - 1, i, i + 1]) {
      if (j < 0 || j >= this.length || !this.f[j]) continue;
      const d = Math.abs(this.t[j] - t);
      if (d <= bd) { bd = d; best = this.f[j]; }
    }
    return best;
  }
}

/** 녹화기: 영상 시간 기준 10Hz 샘플링, 같은 시간대 재녹화 시 덮어씀 */
class RefRecorder {
  constructor(hz = REF_HZ) { this.step = 1 / hz; this.map = new Map(); }
  add(t, feature) {
    if (!Number.isFinite(t) || t < 0) return false;
    const slot = Math.round(t / this.step);
    if (this.map.has(slot) && this.map.get(slot)[1] && !feature) return false; // 유효 데이터를 빈 값으로 덮지 않음
    this.map.set(slot, [Math.round(slot * this.step * 1000), feature ? [...feature] : null]);
    return true;
  }
  get size() { return this.map.size; }
  get validRatio() { return this.size ? [...this.map.values()].filter((v) => v[1]).length / this.size : 0; }
  frames() {
    return [...this.map.values()].sort((a, b) => a[0] - b[0]).map(([ms, f]) => [ms, ...(f || Array(9).fill(null))]);
  }
}

// ------------------------------------------------------------------ 판정기
class Judge {
  constructor({ interval = 0.5 } = {}) { this.interval = interval; this.reset(); }
  reset() { this.start = null; this.sims = []; this.counts = { PERFECT: 0, GREAT: 0, GOOD: 0, MISS: 0 }; this.combo = 0; this.maxCombo = 0; this.score = 0; this.judged = 0; }
  /** sim: 0~1 (기준 있음) / null (기준 동작 없음 구간). 판정이 나오면 {grade, sim, points} 반환 */
  add(t, sim) {
    // 영상을 앞뒤로 건너뛰면 판정 구간을 새로 시작
    if (this.start === null || t < this.start - 1 || t > this.start + this.interval * 4) { this.start = t; this.sims = []; }
    this.sims.push(sim);
    if (t - this.start < this.interval - 1e-6) return null;
    const vals = this.sims.filter((x) => x !== null);
    this.start += this.interval; // 고정 간격(누적 오차 없음)
    if (t - this.start >= this.interval) this.start = t;
    this.sims = [];
    if (!vals.length) return null; // 기준 없음 → 판정 생략(감점 없음)
    const top = vals.sort((a, b) => b - a).slice(0, 3);
    const s = top.reduce((a, b) => a + b, 0) / top.length;
    const g = gradeOf(s);
    this.counts[g.id]++; this.judged++;
    this.combo = g.id === 'MISS' ? 0 : this.combo + 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    const points = g.points + (g.points && this.combo >= 5 ? 10 : 0);
    this.score += points;
    return { grade: g, sim: s, points, combo: this.combo };
  }
  get hits() { return this.counts.PERFECT + this.counts.GREAT + this.counts.GOOD; }
}

/** 자유 댄스: 팔·다리 관절의 움직임 양(몸통 길이/초) → 점수 */
const ENERGY_JOINTS = [13, 14, 15, 16, 25, 26, 27, 28];
const ENERGY_LEVELS = [1.6, 0.9, 0.4]; // PERFECT, GREAT, GOOD 기준
class EnergyMeter {
  constructor() { this.prev = null; this.prevT = null; this.value = 0; }
  update(lm, t) {
    if (!lm) { this.prev = null; this.value *= 0.9; return this.value; }
    const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const torso = Math.hypot(mid(lm[11], lm[12]).x - mid(lm[23], lm[24]).x, mid(lm[11], lm[12]).y - mid(lm[23], lm[24]).y) || 1;
    if (this.prev && t > this.prevT) {
      const dt = t - this.prevT;
      let sum = 0, n = 0;
      for (const j of ENERGY_JOINTS) {
        const a = lm[j], b = this.prev[j];
        if ((a.visibility ?? 1) < 0.5 || (b.visibility ?? 1) < 0.5) continue;
        sum += Math.hypot(a.x - b.x, a.y - b.y) / torso / dt; n++;
      }
      const v = n ? Math.min(6, sum / n) : 0;
      this.value += (v - this.value) * Math.min(1, dt * 4);
    }
    this.prev = lm.map((p) => ({ x: p.x, y: p.y, visibility: p.visibility }));
    this.prevT = t;
    return this.value;
  }
}
const energyToSim = (e) => (e >= ENERGY_LEVELS[0] ? 0.9 : e >= ENERGY_LEVELS[1] ? 0.75 : e >= ENERGY_LEVELS[2] ? 0.6 : Math.max(0, e / ENERGY_LEVELS[2]) * 0.5);

// ------------------------------------------------------------------ 저장 데이터
const DANCE_LIMITS = { dances: 40, title: 40, maxFrames: 10 * 60 * 12 }; // 최대 12분
function sanitizeDance(d) {
  if (!d || typeof d !== 'object') return null;
  const videoId = parseYouTubeId(d.videoId);
  if (!videoId) return null;
  const num = (v) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.max(0, Math.round(Number(v))) : null);
  const start = num(d.start) ?? 0;
  let end = num(d.end);
  if (end !== null && end <= start) end = null;
  let ref = null;
  if (d.ref && Array.isArray(d.ref.frames)) {
    const frames = d.ref.frames
      .filter((f) => Array.isArray(f) && f.length === 10 && Number.isFinite(f[0]) && f[0] >= 0)
      .slice(0, DANCE_LIMITS.maxFrames)
      .map((f) => [Math.round(f[0]), ...f.slice(1).map((x) => (x === null || !Number.isFinite(Number(x)) ? null : Math.max(-180, Math.min(180, Math.round(Number(x))))))]);
    if (frames.length >= 10) ref = { frames, flipped: !!d.ref.flipped, by: String(d.ref.by || '').slice(0, 20), at: Number(d.ref.at) || Date.now() };
  }
  return {
    id: /^[\w-]{4,40}$/.test(d.id || '') ? d.id : 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    title: String(d.title || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, DANCE_LIMITS.title) || '제목 없는 댄스',
    videoId, start, end, ref, createdAt: Number(d.createdAt) || Date.now(),
  };
}

/** 기준 자세를 막대 인형 선분으로 (화면 좌표). anchor = 어깨 중앙, size = 몸통 길이(px) */
function ghostSegments(f, anchor, size) {
  if (!f) return [];
  const r = (d) => (d * Math.PI) / 180;
  const torsoA = f[8] ?? 90;
  const hip = { x: anchor.x + Math.cos(r(torsoA)) * size, y: anchor.y + Math.sin(r(torsoA)) * size };
  const px = Math.cos(r(torsoA + 90)) * size * 0.28, py = Math.sin(r(torsoA + 90)) * size * 0.28;
  // torso 가 아래(90°)일 때 +90° 방향은 화면 왼쪽 → 왼쪽(11번) 어깨
  const ls = { x: anchor.x + px, y: anchor.y + py }, rs = { x: anchor.x - px, y: anchor.y - py };
  const lh = { x: hip.x + px * 0.7, y: hip.y + py * 0.7 }, rh = { x: hip.x - px * 0.7, y: hip.y - py * 0.7 };
  const out = [[ls, rs], [anchor, hip], [lh, rh]];
  const limb = (from, a, len) => { if (a === null || a === undefined) return null; const to = { x: from.x + Math.cos(r(a)) * len, y: from.y + Math.sin(r(a)) * len }; out.push([from, to]); return to; };
  const le = limb(ls, f[0], size * 0.55); if (le) limb(le, f[1], size * 0.5);
  const re = limb(rs, f[2], size * 0.55); if (re) limb(re, f[3], size * 0.5);
  const lk = limb(lh, f[4], size * 0.75); if (lk) limb(lk, f[5], size * 0.7);
  const rk = limb(rh, f[6], size * 0.75); if (rk) limb(rk, f[7], size * 0.7);
  return out;
}

__exports.SEGMENTS = SEGMENTS;
__exports.SEG_NAMES = SEG_NAMES;
__exports.GRADES = GRADES;
__exports.gradeOf = gradeOf;
__exports.angDiff = angDiff;
__exports.parseYouTubeId = parseYouTubeId;
__exports.parseStartTime = parseStartTime;
__exports.parseClock = parseClock;
__exports.fmtClock = fmtClock;
__exports.poseFeature = poseFeature;
__exports.swapSides = swapSides;
__exports.reflectFeature = reflectFeature;
__exports.similarity = similarity;
__exports.REF_HZ = REF_HZ;
__exports.RefTrack = RefTrack;
__exports.RefRecorder = RefRecorder;
__exports.Judge = Judge;
__exports.ENERGY_LEVELS = ENERGY_LEVELS;
__exports.EnergyMeter = EnergyMeter;
__exports.energyToSim = energyToSim;
__exports.DANCE_LIMITS = DANCE_LIMITS;
__exports.sanitizeDance = sanitizeDance;
__exports.ghostSegments = ghostSegments;
};
__defs["js/store.js"] = function (__exports) {
// 로컬 저장소 (브라우저 localStorage, 외부 전송 없음)
const { DEFAULT_CONTENT, sanitizeContent } = __req("js/content.js");
const { sanitizeDance, DANCE_LIMITS } = __req("js/dance-core.js");

const K = { settings: 'ma.settings', records: 'ma.records', content: 'ma.content', pin: 'ma.pin', profile: 'ma.profile', qstats: 'ma.qstats', dances: 'ma.dances' };
const MAX_RECORDS = 3000;

const DEFAULT_SETTINGS = {
  difficulty: 'normal', duration: 60, sensitivity: 1, volume: 0.6, danceRate: 1, danceFlip: false,
  mirror: true, showSkeleton: true, cameraOpacity: 0.75, smoothing: 0.55,
  deviceId: '', dwellSelect: true, gpu: true,
};

function read(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
function write(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch { return false; } }

const store = {
  getSettings() { return { ...DEFAULT_SETTINGS, ...read(K.settings, {}) }; },
  setSettings(s) { write(K.settings, s); },
  /** 댄스 목록 (기준 동작 데이터 포함, 별도 키에 저장) */
  getDances() {
    const seen = new Set();
    return (read(K.dances, []) || []).map(sanitizeDance).filter((d) => d && !seen.has(d.id) && seen.add(d.id)).slice(0, DANCE_LIMITS.dances);
  },
  /** 저장 성공 여부 반환 (브라우저 저장 공간 부족 시 false) */
  setDances(list) { return write(K.dances, list.map(sanitizeDance).filter(Boolean).slice(0, DANCE_LIMITS.dances)); },
  getContent() { return sanitizeContent(read(K.content, DEFAULT_CONTENT)); },
  setContent(c) { write(K.content, sanitizeContent(c)); },
  resetContent() { localStorage.removeItem(K.content); },
  getProfile() { return read(K.profile, { nickname: '', group: '' }); },
  setProfile(p) { write(K.profile, { nickname: String(p.nickname || '').slice(0, 20), group: String(p.group || '').slice(0, 20) }); },
  getRecords() { return read(K.records, []); },
  addRecord(r) {
    const list = this.getRecords();
    list.push(r);
    write(K.records, list.slice(-MAX_RECORDS));
  },
  clearRecords() { localStorage.removeItem(K.records); localStorage.removeItem(K.qstats); },
  /** 나만의 퀴즈 문항별 통계: { [setId]: { [questionId]: { tries, correct } } } */
  addQuizStats(setId, list) {
    if (!setId || !Array.isArray(list)) return;
    const all = read(K.qstats, {});
    const s = (all[setId] ||= {});
    for (const { id, ok } of list) {
      const e = (s[id] ||= { tries: 0, correct: 0 });
      e.tries++; if (ok) e.correct++;
    }
    write(K.qstats, all);
  },
  getQuizStats(setId) { return read(K.qstats, {})[setId] || {}; },
  clearQuizStats(setId) { const all = read(K.qstats, {}); delete all[setId]; write(K.qstats, all); },
  best(gameId, nickname) {
    return this.getRecords().filter((r) => r.game === gameId && (!nickname || r.nickname === nickname)).reduce((m, r) => Math.max(m, r.score), 0);
  },
  hasPin() { return !!read(K.pin, null); },
  async setPin(pin) { write(K.pin, await sha256('ma-salt:' + pin)); },
  async checkPin(pin) { return read(K.pin, null) === (await sha256('ma-salt:' + pin)); },
  clearPin() { localStorage.removeItem(K.pin); },
};

async function sha256(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function toCSV(records) {
  const head = ['일시', '닉네임', '모둠/반', '게임', '난이도', '점수', '정답', '문항/시도', '정확도(%)', '플레이(초)', '입력방식', '기타'];
  const esc = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = "'" + s; // CSV 수식 주입 방지
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = records.map((r) => [
    new Date(r.at).toLocaleString('ko-KR'), r.nickname, r.group, r.title, r.difficulty, r.score, r.correct, r.total,
    r.accuracy, r.seconds, r.camera ? '모션' : '키보드/마우스', r.extra ? Object.entries(r.extra).map(([k, v]) => `${k}:${v}`).join(' ') : '',
  ].map(esc).join(','));
  return '\uFEFF' + [head.join(','), ...rows].join('\r\n');
}

__exports.DEFAULT_SETTINGS = DEFAULT_SETTINGS;
__exports.store = store;
__exports.toCSV = toCSV;
};
__defs["js/games/my-quiz.js"] = function (__exports) {
// 나만의 퀴즈 플레이: 교사·학생이 만든 문제집을 손가락 / 손 터치 / 몸 이동으로 풀기
const { text, roundRect, hud, ring, COLORS, shuffle } = __req("js/fx.js");
const { HoldTimer } = __req("js/gestures.js");
const { MODES, choicesOf, answerLabel } = __req("js/quiz.js");

const CARD_COLORS = ['#5b8cff', '#ff7a59', '#2ecc71', '#a66bff'];
const OX_COLORS = ['#3b82f6', '#ef4444'];
const FINGER_ICON = ['☝️', '✌️', '🤟', '🖖'];

function makeQuizGame(set, modeId = 'touch') {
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

__exports.makeQuizGame = makeQuizGame;
};
__defs["js/maker.js"] = function (__exports) {
// ✏️ 나만의 퀴즈 만들기 화면: 문제집 목록 · 편집기 · 불러오기/내보내기 · 공유 코드 · 플레이 방식 선택
const {
  LIMITS, TIME_OPTIONS, MODES, newId, validateQuestion, sanitizeQuizSet, parseTable, tableToQuestions,
  questionsToCSV, CSV_TEMPLATE_ROWS, decodeBytes, encodeShare, decodeShare, importAsNew, answerLabel,
} = __req("js/quiz.js");
const { makeQuizGame } = __req("js/games/my-quiz.js");

const TYPES = [
  { v: 'ox', label: '⭕❌ OX' },
  { v: 'c2', label: '2지선다' },
  { v: 'c3', label: '3지선다' },
  { v: 'c4', label: '4지선다' },
];
const typeKey = (q) => (q.type === 'ox' ? 'ox' : `c${q.choices.length}`);

function initMaker(ctx) {
  const { app, store, modal, closeModal, show, startGame, esc, download, $, canEdit, unlock } = ctx;
  const body = () => $('#makerBody');
  let draft = null;      // 편집 중인 문제집
  let dirty = false;

  const sets = () => app.content.quizSets;
  function saveContent() { store.setContent(app.content); app.content = store.getContent(); }
  function msg(text, err = false) {
    const m = $('#makerMsg');
    if (m) { m.textContent = text; m.className = 'msg' + (err ? ' err' : ''); }
  }

  // ---------------------------------------------------------------- 목록
  function renderList(note = '') {
    draft = null; dirty = false;
    const list = sets();
    const edit = canEdit();
    body().innerHTML = `
      ${edit ? `<div class="row maker-tools">
        <button class="btn primary big" id="mkNew" data-dwell>➕ 새 문제집 만들기</button>
        <label class="btn">⬆ 파일 불러오기 (엑셀 CSV / JSON)<input type="file" id="mkFile" accept=".csv,.txt,.json,text/csv,application/json" hidden></label>
        <button class="btn" id="mkCode">🔑 공유 코드로 불러오기</button>
        <button class="btn" id="mkTemplate">⬇ 엑셀 양식 받기</button>
      </div>` : `<div class="row maker-tools"><span class="hint">🔒 문제 만들기는 선생님만 할 수 있도록 설정되어 있어요. 문제 풀기는 누구나 가능해요.</span>
        <button class="btn" id="mkUnlock">👩‍🏫 선생님 로그인</button></div>`}
      <p id="makerMsg" class="msg">${esc(note)}</p>
      ${list.length ? '' : '<p class="hint">아직 문제집이 없어요. ➕ 새 문제집 만들기를 눌러 첫 문제를 출제해 보세요!</p>'}
      <div class="set-grid">${list.map((s) => {
        const ox = s.questions.filter((q) => q.type === 'ox').length;
        return `<div class="set-card">
          <div class="set-head"><h3>${esc(s.title)}</h3><span class="badge">${s.questions.length}문제</span></div>
          <p class="hint">✍️ ${esc(s.author || '익명')} · ⏱ ${s.timeLimit ? s.timeLimit + '초' : '무제한'} · ${ox ? `OX ${ox} / ` : ''}객관식 ${s.questions.length - ox}${s.shuffle ? ' · 🔀 섞기' : ''}</p>
          <div class="row">
            <button class="btn primary" data-act="play" data-id="${esc(s.id)}" data-dwell>▶ 풀기</button>
            ${edit ? `<button class="btn small" data-act="edit" data-id="${esc(s.id)}">✏️ 수정</button>
            <button class="btn small" data-act="copy" data-id="${esc(s.id)}">📋 복제</button>
            <button class="btn small" data-act="share" data-id="${esc(s.id)}">🔗 공유 코드</button>
            <button class="btn small" data-act="csv" data-id="${esc(s.id)}">⬇ CSV</button>
            <button class="btn small danger" data-act="del" data-id="${esc(s.id)}">🗑</button>` : ''}
          </div></div>`;
      }).join('')}</div>`;
    body().querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => onAction(b)));
    if (!edit) { $('#mkUnlock').onclick = () => unlock(() => renderList('🔓 선생님 모드: 문제를 만들고 수정할 수 있어요')); return; }
    $('#mkNew').onclick = () => {
      if (sets().length >= LIMITS.sets) return msg(`문제집은 최대 ${LIMITS.sets}개까지 만들 수 있어요.`, true);
      openEditor({ id: newId('s'), title: '', author: app.profile.nickname || '', timeLimit: 15, shuffle: true, questions: [blankQuestion('c4')] }, true);
    };
    $('#mkTemplate').onclick = () => download('나만의퀴즈_엑셀양식.csv', questionsToCSV(CSV_TEMPLATE_ROWS), 'text/csv;charset=utf-8');
    $('#mkFile').onchange = importFile;
    $('#mkCode').onclick = importCode;
  }

  function onAction(b) {
      const s = sets().find((x) => x.id === b.dataset.id);
      if (!s) return;
      const act = b.dataset.act;
      if (act === 'play') return openPlay(s);
      if (!canEdit()) return;
      if (act === 'edit') openEditor(JSON.parse(JSON.stringify(s)), false);
      if (act === 'copy') addSet({ ...importAsNew(s), title: (s.title + ' (복사본)').slice(0, LIMITS.title) }, '📋 복제했어요');
      if (act === 'csv') download(`${s.title.replace(/[\\/:*?"<>|]/g, '_')}.csv`, questionsToCSV(s.questions), 'text/csv;charset=utf-8');
      if (act === 'share') shareCode(s);
      if (act === 'del' && confirm(`“${s.title}” 문제집을 삭제할까요? 되돌릴 수 없어요.`)) {
        app.content.quizSets = sets().filter((x) => x.id !== s.id);
        saveContent(); store.clearQuizStats(s.id); renderList('🗑 삭제했어요');
      }
  }

  function addSet(set, note) {
    if (!set) return msg('올바른 문제가 없어 추가하지 못했어요.', true);
    if (sets().length >= LIMITS.sets) return msg(`문제집은 최대 ${LIMITS.sets}개까지예요.`, true);
    app.content.quizSets = [...sets(), set];
    saveContent();
    renderList(note);
  }

  async function importFile(e) {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (f.size > 2_000_000) return msg('파일이 너무 커요 (2MB 이하).', true);
    try {
      const text = decodeBytes(new Uint8Array(await f.arrayBuffer()));
      const name = f.name.replace(/\.[^.]+$/, '').slice(0, LIMITS.title) || '불러온 문제집';
      if (/^\s*[{[]/.test(text)) {
        const data = JSON.parse(text);
        const arr = Array.isArray(data) ? data : Array.isArray(data.quizSets) ? data.quizSets : [data];
        const added = arr.map(importAsNew).filter(Boolean);
        if (!added.length) throw new Error('올바른 문제집이 없어요');
        app.content.quizSets = [...sets(), ...added].slice(0, LIMITS.sets);
        saveContent(); renderList(`✅ 문제집 ${added.length}개를 불러왔어요`);
      } else {
        const { questions, errors } = tableToQuestions(parseTable(text));
        if (!questions.length) throw new Error(errors[0] || '문제를 찾지 못했어요. 엑셀 양식을 확인해 주세요.');
        openEditor({ id: newId('s'), title: name, author: app.profile.nickname || '', timeLimit: 15, shuffle: true, questions: questions.slice(0, LIMITS.questions) }, true);
        msg(`✅ ${questions.length}문제를 불러왔어요. 확인 후 [저장]을 눌러 주세요.${errors.length ? ` (건너뛴 줄 ${errors.length}개: ${errors.slice(0, 3).join(' / ')})` : ''}`, !!errors.length);
      }
    } catch (err) { msg('불러오기 실패: ' + err.message, true); }
  }

  function importCode() {
    modal(`<h2>🔑 공유 코드로 불러오기</h2>
      <p class="sub">친구나 선생님이 보내 준 <b>MQZ1-</b>로 시작하는 코드를 붙여넣으세요.</p>
      <textarea id="codeIn" rows="5" placeholder="MQZ1-..."></textarea><p id="codeMsg" class="msg err"></p>
      <div class="modal-actions"><button class="btn" id="cCancel">취소</button><button class="btn primary" id="cOk">불러오기</button></div>`, (el) => {
      el.querySelector('#cCancel').onclick = closeModal;
      el.querySelector('#cOk').onclick = () => {
        try { const s = importAsNew(decodeShare(el.querySelector('#codeIn').value)); closeModal(); addSet(s, `✅ “${s.title}” 문제집을 불러왔어요`); } catch (err) { el.querySelector('#codeMsg').textContent = err.message; }
      };
    });
  }

  function shareCode(s) {
    const code = encodeShare(s);
    modal(`<h2>🔗 공유 코드</h2>
      <p class="sub">이 코드를 복사해서 다른 컴퓨터의 [🔑 공유 코드로 불러오기]에 붙여넣으면 같은 문제집이 생겨요. (메신저·게시판 공유 가능)</p>
      <textarea id="codeOut" rows="6" readonly>${esc(code)}</textarea>
      <p class="hint">${code.length.toLocaleString()}자 · 문제 ${s.questions.length}개</p><p id="copyMsg" class="msg"></p>
      <div class="modal-actions"><button class="btn" id="cClose">닫기</button><button class="btn primary" id="cCopy">📋 복사하기</button></div>`, (el) => {
      el.querySelector('#cClose').onclick = closeModal;
      el.querySelector('#cCopy').onclick = async () => {
        const ta = el.querySelector('#codeOut');
        ta.select();
        try { await navigator.clipboard.writeText(code); } catch { document.execCommand?.('copy'); }
        el.querySelector('#copyMsg').textContent = '✅ 복사했어요';
      };
    });
  }

  // ---------------------------------------------------------------- 편집기
  function blankQuestion(kind = 'c4') {
    if (kind === 'ox') return { id: newId('q'), type: 'ox', q: '', choices: [], answer: -1, ex: '' };
    const n = Number(kind.slice(1));
    return { id: newId('q'), type: 'choice', q: '', choices: Array(n).fill(''), answer: -1, ex: '' };
  }

  function changeType(q, kind) {
    if (kind === 'ox') { q.type = 'ox'; q.choices = []; q.answer = -1; return; }
    const n = Number(kind.slice(1));
    const wasChoice = q.type === 'choice';
    const old = wasChoice ? q.choices : [];
    const prevAns = wasChoice ? q.answer : -1; // OX 정답은 객관식 정답과 의미가 달라 초기화
    q.type = 'choice';
    q.choices = Array.from({ length: n }, (_, i) => old[i] || '');
    q.answer = prevAns >= 0 && prevAns < n ? prevAns : -1;
  }

  function openEditor(set, isNew) {
    draft = set; dirty = isNew && set.questions.some((q) => q.q);
    renderEditor(isNew);
  }

  function renderEditor(isNew = false) {
    const d = draft;
    body().innerHTML = `
      <div class="editor">
        <div class="editor-meta">
          <label>문제집 제목 <input id="eTitle" maxlength="${LIMITS.title}" value="${esc(d.title)}" placeholder="예: 3단원 식물의 한살이 복습"></label>
          <label>만든 사람 <input id="eAuthor" maxlength="${LIMITS.author}" value="${esc(d.author)}" placeholder="닉네임"></label>
          <label>문제당 제한시간 <select id="eTime">${TIME_OPTIONS.map((t) => `<option value="${t}" ${t === d.timeLimit ? 'selected' : ''}>${t ? t + '초' : '무제한'}</option>`).join('')}</select></label>
          <label class="chk"><input type="checkbox" id="eShuffle" ${d.shuffle ? 'checked' : ''}> 문제 순서 섞기</label>
        </div>
        <div class="row">
          <button class="btn small" id="ePaste">📋 엑셀에서 복사해 붙여넣기</button>
          <span class="hint">문제 ${d.questions.length}/${LIMITS.questions}</span>
        </div>
        <div id="qList" class="q-list">${d.questions.map((q, i) => questionHtml(q, i)).join('')}</div>
        <div class="row add-row">
          <button class="btn" data-add="c4">➕ 4지선다</button>
          <button class="btn" data-add="c3">➕ 3지선다</button>
          <button class="btn" data-add="c2">➕ 2지선다</button>
          <button class="btn" data-add="ox">➕ OX 문제</button>
        </div>
        <p id="makerMsg" class="msg"></p>
        <div class="editor-bar">
          <button class="btn" id="eCancel">✖ 취소</button>
          <button class="btn" id="ePreview">👀 미리보기(키보드)</button>
          <button class="btn primary" id="eSave">💾 저장</button>
          <button class="btn good" id="eSavePlay">▶ 저장하고 풀기</button>
        </div>
      </div>`;
    const root = body();
    $('#eTitle').oninput = (e) => { d.title = e.target.value; dirty = true; };
    $('#eAuthor').oninput = (e) => { d.author = e.target.value; dirty = true; };
    $('#eTime').onchange = (e) => { d.timeLimit = Number(e.target.value); dirty = true; };
    $('#eShuffle').onchange = (e) => { d.shuffle = e.target.checked; dirty = true; };
    $('#ePaste').onclick = pasteFromExcel;
    root.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => {
      if (d.questions.length >= LIMITS.questions) return msg(`문제는 최대 ${LIMITS.questions}개까지예요.`, true);
      d.questions.push(blankQuestion(b.dataset.add)); dirty = true; renderEditor();
      root.querySelector('.q-item:last-child textarea')?.focus();
    }));
    bindQuestions();
    $('#eCancel').onclick = () => { if (!dirty || confirm('저장하지 않은 내용이 사라져요. 나갈까요?')) renderList(); };
    $('#ePreview').onclick = () => { const s = validateDraft(); if (s) startGame(makeQuizGame(s, 'touch'), false, { preview: true }); };
    $('#eSave').onclick = () => { const s = commit(); if (s) renderList(`💾 “${s.title}” 저장 완료`); };
    $('#eSavePlay').onclick = () => { const s = commit(); if (s) { renderList(); openPlay(s); } };
    if (isNew) $('#eTitle').focus();
  }

  function questionHtml(q, i) {
    const k = typeKey(q);
    const choices = q.type === 'ox'
      ? `<div class="ox-pick">정답: <button class="btn ${q.answer === 0 ? 'on-o' : ''}" data-ox="0">⭕ O</button><button class="btn ${q.answer === 1 ? 'on-x' : ''}" data-ox="1">❌ X</button></div>`
      : q.choices.map((c, j) => `<label class="choice-row ${q.answer === j ? 'correct' : ''}">
          <input type="radio" name="ans-${q.id}" data-ans="${j}" ${q.answer === j ? 'checked' : ''} title="정답으로 선택">
          <span class="cnum">${j + 1}</span>
          <input data-ch="${j}" maxlength="${LIMITS.choice}" value="${esc(c)}" placeholder="보기 ${j + 1}">
          ${q.answer === j ? '<span class="tag-ok">정답</span>' : ''}</label>`).join('');
    return `<div class="q-item" data-i="${i}">
      <div class="q-head"><b>문제 ${i + 1}</b>
        <select data-type>${TYPES.map((t) => `<option value="${t.v}" ${t.v === k ? 'selected' : ''}>${t.label}</option>`).join('')}</select>
        <span class="grow"></span>
        <button class="btn small" data-move="-1" title="위로" ${i === 0 ? 'disabled' : ''}>▲</button>
        <button class="btn small" data-move="1" title="아래로" ${i === draft.questions.length - 1 ? 'disabled' : ''}>▼</button>
        <button class="btn small" data-dup title="복제">⧉</button>
        <button class="btn small danger" data-remove title="삭제">🗑</button></div>
      <textarea data-q rows="2" maxlength="${LIMITS.q}" placeholder="문제를 입력하세요">${esc(q.q)}</textarea>
      <div class="choices">${choices}</div>
      ${q.type === 'choice' ? '<p class="hint small">● 동그라미를 눌러 정답 보기를 선택하세요.</p>' : ''}
      <input data-ex maxlength="${LIMITS.ex}" value="${esc(q.ex)}" placeholder="해설 (선택) — 정답을 맞힌 뒤 보여 줘요" class="ex-input">
      <p class="q-err msg err"></p></div>`;
  }

  function bindQuestions() {
    body().querySelectorAll('.q-item').forEach((item) => {
      const i = Number(item.dataset.i);
      const q = draft.questions[i];
      const touch = () => { dirty = true; item.querySelector('.q-err').textContent = ''; item.classList.remove('has-err'); };
      item.querySelector('[data-q]').oninput = (e) => { q.q = e.target.value; touch(); };
      item.querySelector('[data-ex]').oninput = (e) => { q.ex = e.target.value; touch(); };
      item.querySelectorAll('[data-ch]').forEach((inp) => { inp.oninput = (e) => { q.choices[Number(inp.dataset.ch)] = e.target.value; touch(); }; });
      item.querySelectorAll('[data-ans]').forEach((r) => { r.onchange = () => { q.answer = Number(r.dataset.ans); touch(); rerenderItem(item, i); }; });
      item.querySelectorAll('[data-ox]').forEach((b) => { b.onclick = () => { q.answer = Number(b.dataset.ox); touch(); rerenderItem(item, i); }; });
      item.querySelector('[data-type]').onchange = (e) => { changeType(q, e.target.value); touch(); rerenderItem(item, i); };
      item.querySelectorAll('[data-move]').forEach((b) => { b.onclick = () => {
        const j = i + Number(b.dataset.move);
        if (j < 0 || j >= draft.questions.length) return;
        [draft.questions[i], draft.questions[j]] = [draft.questions[j], draft.questions[i]]; dirty = true; renderEditor();
      }; });
      item.querySelector('[data-dup]').onclick = () => {
        if (draft.questions.length >= LIMITS.questions) return msg(`문제는 최대 ${LIMITS.questions}개까지예요.`, true);
        draft.questions.splice(i + 1, 0, { ...JSON.parse(JSON.stringify(q)), id: newId('q') }); dirty = true; renderEditor();
      };
      item.querySelector('[data-remove]').onclick = () => {
        if ((q.q || q.choices.some(Boolean)) && !confirm(`문제 ${i + 1}을(를) 삭제할까요?`)) return;
        draft.questions.splice(i, 1); dirty = true; renderEditor();
      };
    });
  }

  function rerenderItem(item, i) {
    const tmp = document.createElement('div');
    tmp.innerHTML = questionHtml(draft.questions[i], i);
    item.replaceWith(tmp.firstElementChild);
    bindQuestions();
  }

  function pasteFromExcel() {
    modal(`<h2>📋 엑셀에서 붙여넣기</h2>
      <p class="sub">엑셀에서 아래 순서의 칸을 선택해 복사(Ctrl+C)한 뒤 여기에 붙여넣기(Ctrl+V) 하세요.</p>
      <p class="hint"><code>문제 | 보기1 | 보기2 | 보기3 | 보기4 | 정답 | 해설</code><br>정답은 번호(1~4) 또는 O/X · OX 문제는 보기 칸을 비워 두세요 · 첫 줄 머리글은 자동으로 건너뜀</p>
      <textarea id="pasteIn" rows="9" placeholder="우리나라의 수도는?\t부산\t서울\t대구\t광주\t2\t서울이에요"></textarea>
      <p id="pasteMsg" class="msg err"></p>
      <div class="modal-actions"><button class="btn" id="pCancel2">취소</button><button class="btn primary" id="pOk2">문제 추가</button></div>`, (el) => {
      el.querySelector('#pCancel2').onclick = closeModal;
      el.querySelector('#pOk2').onclick = () => {
        const { questions, errors } = tableToQuestions(parseTable(el.querySelector('#pasteIn').value));
        if (!questions.length) { el.querySelector('#pasteMsg').textContent = errors[0] || '문제를 찾지 못했어요.'; return; }
        const room = LIMITS.questions - draft.questions.filter((q) => q.q).length;
        draft.questions = [...draft.questions.filter((q) => q.q || q.choices.some(Boolean)), ...questions.slice(0, room)];
        dirty = true; closeModal(); renderEditor();
        msg(`✅ ${Math.min(room, questions.length)}문제를 추가했어요.${errors.length ? ` 건너뛴 줄: ${errors.slice(0, 3).join(' / ')}` : ''}`, !!errors.length);
      };
    });
  }

  /** 편집 내용 검사 → 정상이면 정리된 문제집, 아니면 null(오류 표시) */
  function validateDraft() {
    let first = null;
    body().querySelectorAll('.q-item').forEach((item) => {
      const q = draft.questions[Number(item.dataset.i)];
      const errs = validateQuestion({ ...q, q: (q.q || '').trim() });
      item.querySelector('.q-err').textContent = errs.length ? '⚠️ ' + errs.join(', ') : '';
      item.classList.toggle('has-err', errs.length > 0);
      if (errs.length && !first) first = item;
    });
    if (!draft.title.trim()) { msg('문제집 제목을 입력해 주세요.', true); $('#eTitle').focus(); return null; }
    if (!draft.questions.length) { msg('문제를 1개 이상 만들어 주세요.', true); return null; }
    if (first) { msg('빨간색으로 표시된 문제를 고쳐 주세요.', true); first.scrollIntoView?.({ behavior: 'smooth', block: 'center' }); return null; }
    const s = sanitizeQuizSet({ ...draft, updatedAt: Date.now() });
    if (!s) { msg('저장할 수 없어요. 내용을 확인해 주세요.', true); return null; }
    return s;
  }

  function commit() {
    const s = validateDraft();
    if (!s) return null;
    const list = sets();
    const idx = list.findIndex((x) => x.id === s.id);
    if (idx >= 0) {
      // 문항 내용이 바뀌면 이전 통계가 맞지 않으므로 바뀐 문항 통계는 새 id 로 분리
      const old = list[idx];
      s.questions = s.questions.map((q) => {
        const o = old.questions.find((x) => x.id === q.id);
        const same = o && o.q === q.q && o.answer === q.answer && o.type === q.type && JSON.stringify(o.choices) === JSON.stringify(q.choices);
        return same || !o ? q : { ...q, id: newId('q') };
      });
      app.content.quizSets = list.map((x) => (x.id === s.id ? s : x));
    } else {
      if (list.length >= LIMITS.sets) { msg(`문제집은 최대 ${LIMITS.sets}개까지예요.`, true); return null; }
      app.content.quizSets = [...list, { ...s, createdAt: Date.now() }];
    }
    saveContent();
    dirty = false;
    return app.content.quizSets.find((x) => x.id === s.id);
  }

  // ---------------------------------------------------------------- 플레이 방식 선택
  function openPlay(set) {
    const maxN = Math.max(...set.questions.map((q) => (q.type === 'ox' ? 2 : q.choices.length)));
    let mode = app.settings.quizMode && MODES[app.settings.quizMode] ? app.settings.quizMode : 'touch';
    modal(`<h2>✏️ ${esc(set.title)}</h2>
      <p class="sub">${set.questions.length}문제 · ⏱ ${set.timeLimit ? set.timeLimit + '초' : '무제한'} · ✍️ ${esc(set.author || '익명')}</p>
      <h3>어떻게 답할까요?</h3>
      <div class="mode-pick">${Object.values(MODES).map((m) => `<button class="mode-btn ${m.id === mode ? 'on' : ''}" data-mode="${m.id}" data-dwell>
        <span class="emoji">${m.emoji}</span><b>${m.name}</b><small>${m.desc}</small>
        ${m.id === 'body' && maxN > 2 ? '<small class="warn">보기 3~4개는 화면을 세로 칸으로 나눠요. 넓은 공간 필요</small>' : ''}
        ${m.id === 'body' && !set.timeLimit ? '<small class="warn">제한시간 무제한 → 몸 이동은 10초로 진행</small>' : ''}</button>`).join('')}</div>
      <p class="hint">⌨️ 카메라 없이: 숫자 키 1~4 · OX는 O/X 키 · 마우스 클릭</p>
      <div class="modal-actions">
        <button class="btn" id="qCancel">닫기</button>
        <button class="btn" id="qNoCam">⌨️ 카메라 없이</button>
        <button class="btn primary big" id="qStart" data-dwell>📷 모션으로 시작!</button>
      </div>`, (el) => {
      el.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
        mode = b.dataset.mode; el.querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('on', x === b));
      }));
      const go = (cam) => {
        app.settings.quizMode = mode; store.setSettings(app.settings);
        closeModal();
        startGame(makeQuizGame(set, mode), cam);
      };
      el.querySelector('#qCancel').onclick = closeModal;
      el.querySelector('#qNoCam').onclick = () => go(false);
      el.querySelector('#qStart').onclick = () => go(true);
    });
  }

  return {
    open(note) { show('maker'); renderList(note); },
    openPlay,
    get editing() { return !!draft && dirty; },
  };
}

/** 교사용 문항 분석 표 HTML */
function quizAnalysisHtml(set, stats, esc) {
  const rows = set.questions.map((q, i) => {
    const st = stats[q.id] || { tries: 0, correct: 0 };
    const rate = st.tries ? Math.round((st.correct / st.tries) * 100) : null;
    return { i, q, st, rate };
  });
  const tried = rows.filter((r) => r.rate !== null);
  const avg = tried.length ? Math.round(tried.reduce((s, r) => s + r.rate, 0) / tried.length) : 0;
  const hard = [...tried].sort((a, b) => a.rate - b.rate).slice(0, 3).filter((r) => r.rate < 70);
  return `
    <div class="summary"><div>문항 <b>${set.questions.length}</b>개</div><div>풀이 <b>${Math.max(0, ...rows.map((r) => r.st.tries))}</b>회</div><div>평균 정답률 <b>${avg}%</b></div></div>
    ${hard.length ? `<p class="hint">🔎 다시 지도하면 좋은 문항: ${hard.map((r) => `<b>${r.i + 1}번</b>(${r.rate}%)`).join(', ')}</p>` : ''}
    <div class="table-wrap"><table><thead><tr><th>#</th><th>문제</th><th>정답</th><th>시도</th><th>정답률</th></tr></thead><tbody>
    ${rows.map((r) => `<tr><td>${r.i + 1}</td><td class="wrap">${esc(r.q.q)}</td><td>${esc(answerLabel(r.q))}</td><td>${r.st.tries}</td>
      <td>${r.rate === null ? '-' : `<div class="bar"><span style="width:${r.rate}%;background:${r.rate >= 80 ? 'var(--good)' : r.rate >= 50 ? 'var(--warn)' : 'var(--bad)'}"></span></div> ${r.rate}%`}</td></tr>`).join('')}
    </tbody></table></div>`;
}

__exports.initMaker = initMaker;
__exports.quizAnalysisHtml = quizAnalysisHtml;
};
__defs["js/games/dance.js"] = function (__exports) {
// 💃 댄스 따라하기: 유튜브 영상을 보며 춤추기
//  - follow: 선생님이 녹화한 기준 동작과 비교해 0.5초마다 판정
//  - free:   기준 없이 움직임 양으로 점수 (아무 영상이나 바로 가능)
//  - record: 선생님이 영상을 보며 춤춰서 기준 동작 녹화
const { text, roundRect, hud, COLORS } = __req("js/fx.js");
const {
  poseFeature, reflectFeature, RefTrack, RefRecorder, Judge, EnergyMeter, energyToSim, ghostSegments, fmtClock, GRADES,
} = __req("js/dance-core.js");

const DANCE_MODES = {
  follow: { name: '따라하기', emoji: '💃' },
  free: { name: '자유 댄스', emoji: '🎵' },
  record: { name: '기준 동작 녹화', emoji: '📹' },
};

function makeDanceGame(dance, { mode = 'follow', rate = 1, flipped = false } = {}) {
  return class DanceGame {
    static meta = {
      id: 'dance', title: `${DANCE_MODES[mode].emoji} ${dance.title}`, emoji: '💃', input: 'pose',
      category: '댄스', subject: DANCE_MODES[mode].name, desc: '', howto: [], fallback: '',
      danceId: dance.id, mode, noKeyboardFallback: true,
    };

    constructor(host) {
      this.h = host;
      this.mode = mode;
      this.player = host.makeVideoPlayer({ videoId: dance.videoId, start: dance.start, end: dance.end, rate, flipped });
      if (mode === 'follow') this.ref = new RefTrack(dance.ref?.frames || [], { reflect: !!dance.ref?.flipped !== !!flipped });
      if (mode === 'record') this.rec = new RefRecorder();
      this.judge = new Judge();
      this.energy = new EnergyMeter();
      this.started = false; this.lastT = null; this.playTime = 0;
      this.popup = null; this.sim = 0; this.feature = null;
    }

    /** 레이아웃: 왼쪽 영상 / 오른쪽 내 카메라 (세로 화면이면 위·아래) */
    layout() {
      const { w, h } = this.h;
      const top = Math.max(70, h * 0.1), pad = 12;
      if (w >= h * 1.2) {
        // 가로 화면: 왼쪽 영상(55%) / 오른쪽 내 모습
        const vw = Math.min(w * 0.55, (h - top - pad * 2) * 16 / 9), vh = vw * 9 / 16;
        const video = { x: pad, y: top + (h - top - vh) / 2 - pad, w: vw, h: vh };
        const cx = video.x + vw + pad;
        const cam = { x: cx, y: top, w: w - cx - pad, h: h - top - pad, fit: 'contain' };
        return { video, cam };
      }
      // 세로 화면: 위 영상 / 아래 내 모습 (영상은 16:9 유지)
      const vh = Math.min((w - pad * 2) * 9 / 16, (h - top) * 0.45), vw = vh * 16 / 9;
      const video = { x: (w - vw) / 2, y: top, w: vw, h: vh };
      const cam = { x: pad, y: top + vh + pad, w: w - pad * 2, h: h - top - vh - pad * 2, fit: 'contain' };
      return { video, cam };
    }
    cameraRect() { return this.layout().cam; }

    onPause() { this.player.pause(); }
    onResume() { this.player.play(); }
    destroy() { this.player.destroy(); }

    update(dt, inp) {
      const L = this.layout();
      this.player.setRect(L.video);
      const st = this.player.state;
      if (st === 'error') return this.h.finish({ error: this.player.errorMsg, score: 0, correct: 0, total: 0 });
      if (!this.started && st !== 'loading') { this.player.play(); this.started = true; }
      if (st === 'ended') return this.h.finish(this.result());

      const t = this.player.getTime();
      const playing = st === 'playing';
      const lm = inp.pose?.lm || null;
      let f = lm ? poseFeature(lm) : null;
      if (f && !this.h.settings.mirror) f = reflectFeature(f); // 화면 좌우 반전을 꺼도 같은 기준으로 비교
      this.feature = f;
      if (this.popup) this.popup.t += dt;
      if (!playing || (this.lastT !== null && Math.abs(t - this.lastT) < 1e-4)) { this.lastT = t; return; }
      this.lastT = t;
      this.playTime += dt;

      if (this.mode === 'record') { this.rec.add(t, f); return; }
      let sim;
      if (this.mode === 'follow') {
        sim = this.ref.bestMatch(t, f);
        if (sim !== null) this.sim += (sim - this.sim) * 0.3;
        this.target = this.ref.at(t);
      } else {
        const e = this.energy.update(lm, t);
        sim = energyToSim(e);
        this.sim += (sim - this.sim) * 0.3;
      }
      const res = this.judge.add(t, sim);
      if (res) {
        this.popup = { ...res, t: 0 };
        if (res.grade.id === 'PERFECT') { this.h.audio.play('coin'); this.h.fx.burst(L.cam.x + L.cam.w / 2, L.cam.y + L.cam.h * 0.3, COLORS.gold, 16); }
        else if (res.grade.id === 'MISS') this.h.audio.play('tick');
      }
    }

    result() {
      if (this.mode === 'record') {
        const frames = this.rec.frames();
        return {
          record: { frames, flipped: !!flipped }, score: 0,
          correct: Math.round(this.rec.validRatio * frames.length), total: Math.max(1, frames.length),
          extra: { 녹화시간: fmtClock(frames.length / 10), 인식률: Math.round(this.rec.validRatio * 100) + '%' },
        };
      }
      const c = this.judge.counts;
      return {
        score: this.judge.score, correct: this.judge.hits, total: Math.max(1, this.judge.judged),
        extra: { PERFECT: c.PERFECT, GREAT: c.GREAT, GOOD: c.GOOD, MISS: c.MISS, 최대콤보: this.judge.maxCombo, 속도: rate + '배' },
      };
    }

    render(g) {
      const { w, h } = this.h;
      const s = Math.min(w / 1280, h / 720) || 1;
      const L = this.layout();
      this.player.setRect(L.video); // 카운트다운 중에도 영상 위치 고정
      const st = this.player.state;
      // 영상 자리(유튜브 iframe 이 이 위에 표시됨)
      roundRect(g, L.video.x - 4, L.video.y - 4, L.video.w + 8, L.video.h + 8, 14, '#000', '#ffffff55', 3);
      if (st === 'loading' || st === 'buffering') text(g, '영상 불러오는 중…', L.video.x + L.video.w / 2, L.video.y + L.video.h / 2, { size: 30 * s });
      roundRect(g, L.cam.x, L.cam.y, L.cam.w, L.cam.h, 14, null, '#ffffff55', 3);

      // 따라 할 자세(유령 인형): 내 어깨 위치에 겹쳐 그림
      if (this.mode === 'follow' && this.target) {
        const lm = this.h.lastPose;
        const anchor = lm ? { x: (lm[11].x + lm[12].x) / 2, y: (lm[11].y + lm[12].y) / 2 } : { x: L.cam.x + L.cam.w / 2, y: L.cam.y + L.cam.h * 0.3 };
        const size = lm ? Math.max(40, Math.hypot((lm[11].x + lm[12].x) / 2 - (lm[23].x + lm[24].x) / 2, (lm[11].y + lm[12].y) / 2 - (lm[23].y + lm[24].y) / 2)) : L.cam.h * 0.25;
        g.save();
        g.globalAlpha = 0.55; g.strokeStyle = COLORS.gold; g.lineWidth = Math.max(6, size * 0.09); g.lineCap = 'round';
        for (const [a, b] of ghostSegments(this.target, anchor, size)) { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
        g.restore();
      }

      if (this.mode === 'record') {
        hud(g, w, { score: this.rec.size, left: '● 녹화 중', right: `인식률 ${Math.round(this.rec.validRatio * 100)}%` });
        text(g, this.feature ? '✅ 동작 인식 중' : '🧍 몸(상체)이 보이게 서 주세요', L.cam.x + L.cam.w / 2, L.cam.y + 30 * s, { size: 22 * s, color: this.feature ? COLORS.good : COLORS.warn });
      } else {
        hud(g, w, { score: this.judge.score, left: this.judge.combo >= 2 ? `🔥 ${this.judge.combo} 콤보` : DANCE_MODES[this.mode].name });
        // 일치도/움직임 막대
        const bx = L.cam.x + 16, by = L.cam.y + L.cam.h - 40 * s, bw = L.cam.w - 32;
        roundRect(g, bx, by, bw, 22 * s, 10, 'rgba(0,0,0,0.55)');
        const col = GRADES.find((x) => this.sim >= x.min).color;
        roundRect(g, bx, by, Math.max(20, bw * Math.min(1, this.sim)), 22 * s, 10, col);
        text(g, this.mode === 'follow' ? `동작 일치 ${Math.round(this.sim * 100)}%` : `움직임 ${Math.round(this.sim * 100)}%`, bx + bw / 2, by + 11 * s, { size: 16 * s });
        if (this.popup && this.popup.t < 0.6) {
          const p = this.popup;
          const y = L.cam.y + L.cam.h * 0.18 - p.t * 30;
          g.globalAlpha = Math.max(0, 1 - p.t / 0.6);
          text(g, p.grade.id, L.cam.x + L.cam.w / 2, y, { size: (48 + (p.grade.id === 'PERFECT' ? 10 : 0)) * s, color: p.grade.color });
          g.globalAlpha = 1;
        }
      }
      // 진행 시간
      const t = this.player.getTime();
      const endT = dance.end;
      text(g, `${fmtClock(t)}${endT ? ' / ' + fmtClock(endT) : ''}${rate !== 1 ? `  (${rate}배속)` : ''}`, L.video.x + L.video.w / 2, L.video.y + L.video.h + 26 * s, { size: 20 * s, color: '#ddd' });
      if (st === 'paused' && this.started) text(g, '⏸ 영상이 멈췄어요 — 영상의 ▶ 를 누르세요', L.video.x + L.video.w / 2, L.video.y - 18 * s, { size: 20 * s, color: COLORS.warn });
      if (st === 'ready' && this.started && this.playTime === 0) text(g, '▶ 영상이 시작되지 않으면 영상을 한 번 눌러 주세요', L.video.x + L.video.w / 2, L.video.y - 18 * s, { size: 20 * s, color: COLORS.warn });
    }
  };
}

__exports.DANCE_MODES = DANCE_MODES;
__exports.makeDanceGame = makeDanceGame;
};
__defs["js/dance-ui.js"] = function (__exports) {
// 💃 댄스 따라하기 화면: 영상 등록 · 기준 동작 녹화 · 플레이 설정 · 내보내기/불러오기
const { parseYouTubeId, parseStartTime, parseClock, fmtClock, sanitizeDance, RefTrack, DANCE_LIMITS } = __req("js/dance-core.js");
const { makeDanceGame } = __req("js/games/dance.js");

function initDance(ctx) {
  const { app, store, modal, closeModal, show, startGame, esc, download, $, canEdit, unlock } = ctx;
  const body = () => $('#danceBody');
  let dances = store.getDances();

  function save(list, okMsg) {
    if (!store.setDances(list)) { msg('저장 공간이 부족해요. 사용하지 않는 댄스를 삭제하거나 내보낸 뒤 지워 주세요.', true); return false; }
    dances = store.getDances();
    render(okMsg);
    return true;
  }
  function msg(t, err = false) { const m = $('#danceMsg'); if (m) { m.textContent = t; m.className = 'msg' + (err ? ' err' : ''); } }

  function refInfo(d) {
    if (!d.ref) return '<span class="badge warn-badge">⚠️ 기준 동작 없음 → 자유 댄스만 가능</span>';
    const tr = new RefTrack(d.ref.frames);
    return `<span class="badge best">✅ 기준 동작 ${fmtClock(tr.duration)} · 인식률 ${Math.round(tr.validRatio * 100)}%${d.ref.by ? ' · ' + esc(d.ref.by) : ''}</span>`;
  }

  function render(note = '') {
    const edit = canEdit();
    body().innerHTML = `
      <div class="dance-guide">
        <b>사용 순서</b> ① 유튜브 댄스 영상 등록 → ② 선생님이 영상을 보며 한 번 춤춰서 <b>기준 동작 녹화</b> → ③ 학생들이 <b>따라하기</b>로 점수 획득
        <br><small>기준 동작이 없어도 🎵 자유 댄스(움직임 점수)는 바로 할 수 있어요. 영상은 유튜브 공식 플레이어로 재생되며 인터넷 연결이 필요해요.</small>
      </div>
      ${edit ? `<div class="row">
        <button class="btn primary big" id="dnNew" data-dwell>➕ 유튜브 댄스 등록</button>
        <button class="btn" id="dnExport">⬇ 내보내기(파일)</button>
        <label class="btn">⬆ 불러오기<input type="file" id="dnImport" accept=".json,application/json" hidden></label>
      </div>` : `<div class="row"><span class="hint">🔒 댄스 등록·녹화는 선생님만 할 수 있도록 설정되어 있어요. 춤추기는 누구나 가능해요.</span>
        <button class="btn" id="dnUnlock">👩‍🏫 선생님 로그인</button></div>`}
      <p id="danceMsg" class="msg">${esc(note)}</p>
      ${dances.length ? '' : '<p class="hint">아직 등록된 댄스가 없어요. ➕ 유튜브 댄스 등록 버튼으로 영상 주소를 넣어 주세요.</p>'}
      <div class="set-grid">${dances.map((d) => `
        <div class="set-card dance-card">
          <img class="thumb" src="https://i.ytimg.com/vi/${esc(d.videoId)}/mqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer">
          <div class="set-head"><h3>${esc(d.title)}</h3></div>
          <p class="hint">⏱ ${fmtClock(d.start)} ~ ${d.end ? fmtClock(d.end) : '끝까지'} · 🏆 ${store.best('dance:' + d.id, app.profile.nickname || undefined) || 0}점</p>
          <div>${refInfo(d)}</div>
          <div class="row">
            <button class="btn primary" data-act="follow" data-id="${esc(d.id)}" ${d.ref ? '' : 'disabled'} data-dwell>💃 따라하기</button>
            <button class="btn" data-act="free" data-id="${esc(d.id)}" data-dwell>🎵 자유 댄스</button>
            ${edit ? `<button class="btn small" data-act="record" data-id="${esc(d.id)}">📹 ${d.ref ? '다시 녹화' : '기준 동작 녹화'}</button>
            <button class="btn small" data-act="edit" data-id="${esc(d.id)}">✏️</button>
            <button class="btn small danger" data-act="del" data-id="${esc(d.id)}">🗑</button>` : ''}
          </div>
        </div>`).join('')}</div>`;
    body().querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => onAction(b.dataset.act, dances.find((d) => d.id === b.dataset.id))));
    if (!edit) { $('#dnUnlock').onclick = () => unlock(() => render('🔓 선생님 모드')); return; }
    $('#dnNew').onclick = () => editDance(null);
    $('#dnExport').onclick = () => {
      if (!dances.length) return msg('내보낼 댄스가 없어요.', true);
      download(`모션아케이드_댄스_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ type: 'motion-arcade-dances', version: 1, dances }), 'application/json');
    };
    $('#dnImport').onchange = async (e) => {
      const f = e.target.files[0]; e.target.value = '';
      if (!f) return;
      try {
        if (f.size > 8_000_000) throw new Error('파일이 너무 커요');
        const data = JSON.parse(await f.text());
        const list = (Array.isArray(data) ? data : data.dances || []).map(sanitizeDance).filter(Boolean);
        if (!list.length) throw new Error('댄스 데이터가 없어요');
        const ids = new Set(dances.map((d) => d.id));
        const merged = [...dances, ...list.map((d) => (ids.has(d.id) ? { ...d, id: 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) } : d))];
        if (merged.length > DANCE_LIMITS.dances) throw new Error(`댄스는 최대 ${DANCE_LIMITS.dances}개까지예요`);
        save(merged, `✅ 댄스 ${list.length}개를 불러왔어요`);
      } catch (err) { msg('불러오기 실패: ' + err.message, true); }
    };
  }

  function onAction(act, d) {
    if (!d) return;
    if (act === 'follow' || act === 'free') return openPlay(d, act);
    if (!canEdit()) return;
    if (act === 'record') return openRecord(d);
    if (act === 'edit') return editDance(d);
    if (act === 'del' && confirm(`“${d.title}” 댄스와 기준 동작을 삭제할까요?`)) save(dances.filter((x) => x.id !== d.id), '🗑 삭제했어요');
  }

  function editDance(d) {
    const isNew = !d;
    modal(`<h2>${isNew ? '➕ 유튜브 댄스 등록' : '✏️ 댄스 수정'}</h2>
      <div class="form">
        <label>유튜브 주소 <input id="dUrl" placeholder="https://www.youtube.com/watch?v=… 또는 https://youtu.be/…" value="${d ? 'https://youtu.be/' + esc(d.videoId) : ''}"></label>
        <label>제목 <input id="dTitle" maxlength="${DANCE_LIMITS.title}" placeholder="예: 체육 시간 준비운동 댄스" value="${esc(d?.title || '')}"></label>
        <div class="row">
          <label>시작 <input id="dStart" placeholder="0:00" value="${d ? fmtClock(d.start) : ''}" size="6"></label>
          <label>끝 <input id="dEnd" placeholder="끝까지" value="${d?.end ? fmtClock(d.end) : ''}" size="6"></label>
          <span class="hint">구간을 정하면 그 부분만 춤춰요 (분:초)</span>
        </div>
      </div>
      ${!isNew && d.ref ? '<p class="hint">⚠️ 영상이나 구간을 바꾸면 기준 동작이 맞지 않을 수 있어요. 바꾼 뒤에는 다시 녹화해 주세요.</p>' : ''}
      <p class="hint">※ 영상 소유자가 외부 재생을 막은 영상은 재생되지 않아요. 수업 활용이 허락된 영상을 사용해 주세요.</p>
      <p id="dErr" class="msg err"></p>
      <div class="modal-actions"><button class="btn" id="dCancel">취소</button><button class="btn primary" id="dOk">저장</button></div>`, (el) => {
      const url = el.querySelector('#dUrl');
      url.addEventListener('change', () => {
        const t = parseStartTime(url.value);
        if (t && !el.querySelector('#dStart').value) el.querySelector('#dStart').value = fmtClock(t);
      });
      el.querySelector('#dCancel').onclick = closeModal;
      el.querySelector('#dOk').onclick = () => {
        const err = (m) => { el.querySelector('#dErr').textContent = m; };
        const videoId = parseYouTubeId(url.value);
        if (!videoId) return err('유튜브 주소를 확인해 주세요 (watch, youtu.be, shorts 주소 가능).');
        const start = parseClock(el.querySelector('#dStart').value), end = parseClock(el.querySelector('#dEnd').value);
        if (Number.isNaN(start) || Number.isNaN(end)) return err('시간은 1:30 처럼 분:초로 입력해 주세요.');
        if (end !== null && end <= (start || 0)) return err('끝 시간은 시작 시간보다 뒤여야 해요.');
        if (isNew && dances.length >= DANCE_LIMITS.dances) return err(`댄스는 최대 ${DANCE_LIMITS.dances}개까지예요.`);
        const title = el.querySelector('#dTitle').value.trim() || '유튜브 댄스';
        const next = sanitizeDance({ ...(d || {}), title, videoId, start: start || 0, end, ref: d?.ref });
        closeModal();
        save(isNew ? [...dances, next] : dances.map((x) => (x.id === d.id ? next : x)), isNew ? '✅ 등록했어요. 📹 기준 동작 녹화를 해 주세요.' : '✅ 수정했어요');
      };
    });
  }

  function openRecord(d) {
    modal(`<h2>📹 기준 동작 녹화</h2>
      <p class="sub">“${esc(d.title)}”</p>
      <ol>
        <li>카메라에서 <b>2~3m</b> 떨어져 <b>몸 전체(최소 상체와 두 팔)</b>가 보이게 서세요.</li>
        <li>3-2-1 후 영상이 시작되면, 영상 속 춤을 <b>거울처럼</b> 따라 추세요. 이 동작이 학생들의 기준이 돼요.</li>
        <li>영상이 끝나면 자동 저장돼요. 중간에 [그만하기]를 누르면 그때까지 녹화돼요.</li>
      </ol>
      <p class="hint">🔒 영상(카메라 화면)은 저장되지 않고, 팔·다리의 각도 숫자만 이 컴퓨터에 저장돼요.</p>
      <div class="modal-actions"><button class="btn" id="rCancel">취소</button><button class="btn primary big" id="rGo">📹 녹화 시작</button></div>`, (el) => {
      el.querySelector('#rCancel').onclick = closeModal;
      el.querySelector('#rGo').onclick = () => { closeModal(); startGame(makeDanceGame(d, { mode: 'record', rate: 1, flipped: false }), true, { dance: d }); };
    });
  }

  function openPlay(d, mode) {
    let rate = [0.5, 0.75, 1].includes(app.settings.danceRate) ? app.settings.danceRate : 1;
    let flip = !!app.settings.danceFlip;
    modal(`<h2>${mode === 'follow' ? '💃 따라하기' : '🎵 자유 댄스'}</h2>
      <p class="sub">“${esc(d.title)}”</p>
      <ul>
        ${mode === 'follow'
          ? '<li>영상 속 춤을 거울처럼 따라 추세요. 노란 인형이 지금 해야 할 자세예요.</li><li>0.5초마다 PERFECT / GREAT / GOOD / MISS 판정!</li>'
          : '<li>음악에 맞춰 팔·다리를 크게, 신나게 움직일수록 점수가 올라요.</li>'}
        <li>카메라에서 2~3m 떨어져 상체와 두 팔이 다 보이게 서세요.</li>
      </ul>
      <div class="field"><label>재생 속도<small>처음엔 천천히 연습해 보세요</small></label><div class="seg" id="segRate">
        ${[0.5, 0.75, 1].map((r) => `<button data-v="${r}" class="${r === rate ? 'on' : ''}">${r === 1 ? '보통' : r + '배'}</button>`).join('')}</div></div>
      <div class="field"><label>영상 좌우 반전<small>뒤돌아 추는 안무 영상은 켜면 따라 하기 쉬워요</small></label><input type="checkbox" id="pFlip" ${flip ? 'checked' : ''}></div>
      <div class="modal-actions"><button class="btn" id="pCancel3">닫기</button><button class="btn primary big" id="pGo" data-dwell>📷 시작!</button></div>`, (el) => {
      el.querySelectorAll('#segRate button').forEach((b) => b.addEventListener('click', () => {
        rate = Number(b.dataset.v); el.querySelectorAll('#segRate button').forEach((x) => x.classList.toggle('on', x === b));
      }));
      el.querySelector('#pFlip').onchange = (e) => { flip = e.target.checked; };
      el.querySelector('#pCancel3').onclick = closeModal;
      el.querySelector('#pGo').onclick = () => {
        app.settings.danceRate = rate; app.settings.danceFlip = flip; store.setSettings(app.settings);
        closeModal();
        startGame(makeDanceGame(d, { mode, rate, flipped: flip }), true, { dance: d });
      };
    });
  }

  /** 녹화 결과 저장 */
  function saveRecording(danceId, rec) {
    const d = dances.find((x) => x.id === danceId);
    if (!d) return { ok: false, msg: '댄스를 찾을 수 없어요.' };
    const tr = new RefTrack(rec.frames);
    if (tr.length < 30) return { ok: false, msg: '녹화된 동작이 너무 짧아요 (3초 이상 필요).' };
    if (tr.validRatio < 0.3) return { ok: false, msg: `동작 인식률이 ${Math.round(tr.validRatio * 100)}%로 너무 낮아요. 밝은 곳에서 몸 전체가 보이게 다시 녹화해 주세요.` };
    const next = { ...d, ref: { frames: rec.frames, flipped: rec.flipped, by: app.profile.nickname || '선생님', at: Date.now() } };
    if (!store.setDances(dances.map((x) => (x.id === d.id ? next : x)))) return { ok: false, msg: '저장 공간이 부족해요. 다른 댄스를 삭제한 뒤 다시 녹화해 주세요.' };
    dances = store.getDances();
    return { ok: true, duration: tr.duration, valid: tr.validRatio };
  }

  return {
    open(note) { dances = store.getDances(); show('dance'); render(note); },
    refresh(note) { dances = store.getDances(); render(note); },
    saveRecording,
    get list() { return dances; },
  };
}

__exports.initDance = initDance;
};
__defs["js/youtube.js"] = function (__exports) {
// 유튜브 공식 IFrame Player API 어댑터 (영상 내려받기·화면 분석 없음 → 유튜브 약관 준수)
// 게임은 이 어댑터의 공통 인터페이스만 사용: state, getTime(), play(), pause(), setRect(), destroy()

let apiPromise = null;
function loadYouTubeApi(timeoutMs = 15000) {
  if (globalThis.YT?.Player) return Promise.resolve(globalThis.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    const timer = setTimeout(() => { apiPromise = null; reject(new Error('유튜브에 연결할 수 없어요. 인터넷 연결 또는 학교 방화벽(youtube.com 차단 여부)을 확인해 주세요.')); }, timeoutMs);
    const prev = globalThis.onYouTubeIframeAPIReady;
    globalThis.onYouTubeIframeAPIReady = () => { clearTimeout(timer); prev?.(); resolve(globalThis.YT); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    s.onerror = () => { clearTimeout(timer); apiPromise = null; reject(new Error('유튜브 플레이어를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.')); };
    document.head.appendChild(s);
  });
  return apiPromise;
}

const YT_ERRORS = {
  2: '영상 주소가 올바르지 않아요.',
  5: '이 브라우저에서 영상을 재생할 수 없어요.',
  100: '영상을 찾을 수 없어요 (삭제되었거나 비공개).',
  101: '영상 소유자가 다른 사이트에서 재생을 허용하지 않았어요. 다른 영상을 선택해 주세요.',
  150: '영상 소유자가 다른 사이트에서 재생을 허용하지 않았어요. 다른 영상을 선택해 주세요.',
  153: '파일로 직접 열면 유튜브가 재생되지 않아요. start.bat 으로 실행해 주세요.',
};

class YouTubePlayer {
  constructor(layer, { videoId, start = 0, end = null, rate = 1, flipped = false }) {
    this.state = 'loading'; this.errorMsg = ''; this.rate = rate; this.start = start; this.end = end;
    this.anchorT = start; this.anchorAt = performance.now(); this.lastReported = null;
    this.box = document.createElement('div');
    this.box.className = 'yt-box';
    if (flipped) this.box.classList.add('flipped');
    const inner = document.createElement('div');
    this.box.appendChild(inner);
    layer.appendChild(this.box);
    const YT = globalThis.YT;
    const playerVars = { start, playsinline: 1, rel: 0, modestbranding: 1, controls: 1, fs: 0, iv_load_policy: 3, disablekb: 1 };
    if (end) playerVars.end = end;
    if (location.protocol.startsWith('http')) playerVars.origin = location.origin;
    this.player = new YT.Player(inner, {
      width: '100%', height: '100%', videoId, playerVars,
      events: {
        onReady: () => {
          this.state = 'ready';
          try { this.player.setPlaybackRate(rate); } catch { /* 일부 영상은 속도 변경 불가 */ }
          if (this.wantPlay) this.play();
        },
        onStateChange: (e) => {
          const S = YT.PlayerState;
          const map = { [S.PLAYING]: 'playing', [S.PAUSED]: 'paused', [S.BUFFERING]: 'buffering', [S.ENDED]: 'ended', [S.CUED]: 'ready', [-1]: 'ready' };
          this.state = map[e.data] || this.state;
          this.syncAnchor(true);
        },
        onPlaybackRateChange: (e) => { this.rate = e.data; this.syncAnchor(true); },
        onError: (e) => { this.state = 'error'; this.errorMsg = YT_ERRORS[e.data] || `영상 재생 오류 (코드 ${e.data})`; },
      },
    });
  }

  syncAnchor(force = false) {
    let t;
    try { t = this.player.getCurrentTime?.(); } catch { return; }
    if (!Number.isFinite(t)) return;
    if (force || t !== this.lastReported) { this.lastReported = t; this.anchorT = t; this.anchorAt = performance.now(); }
  }

  /** 영상 현재 시간(초). 플레이어 보고값 사이를 보간해 부드럽게 */
  getTime() {
    this.syncAnchor();
    if (this.state !== 'playing') return this.anchorT;
    const t = this.anchorT + ((performance.now() - this.anchorAt) / 1000) * this.rate;
    return Math.min(t, this.anchorT + 0.6 * this.rate);
  }

  play() { this.wantPlay = true; if (this.state !== 'loading') try { this.player.playVideo(); } catch { /* 준비 전 */ } }
  pause() { this.wantPlay = false; try { this.player.pauseVideo(); } catch { /* 준비 전 */ } }
  setRect(r) {
    const s = this.box.style;
    s.left = r.x + 'px'; s.top = r.y + 'px'; s.width = r.w + 'px'; s.height = r.h + 'px';
  }
  destroy() {
    try { this.player.destroy(); } catch { /* 무시 */ }
    this.box.remove();
  }
}

__exports.loadYouTubeApi = loadYouTubeApi;
__exports.YT_ERRORS = YT_ERRORS;
__exports.YouTubePlayer = YouTubePlayer;
};
__defs["js/main.js"] = function (__exports) {
// 앱 진입점: 화면 전환, 게임 선택, 설정, 결과 저장, 교사 관리, 손 커서(드웰) 선택
const { GAMES, byId } = __req("js/games/index.js");
const CameraCheck = __req("js/games/camera-check.js").default;
const { GameHost } = __req("js/engine.js");
const { Vision } = __req("js/vision.js");
const { Sfx } = __req("js/audio.js");
const { store, toCSV, DEFAULT_SETTINGS } = __req("js/store.js");
const { sanitizeContent } = __req("js/content.js");
const { initMaker, quizAnalysisHtml } = __req("js/maker.js");
const { initDance } = __req("js/dance-ui.js");
const { loadYouTubeApi, YouTubePlayer } = __req("js/youtube.js");

const VERSION = '1.2.0';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DIFF = { easy: '쉬움', normal: '보통', hard: '어려움' };

const app = {
  settings: store.getSettings(),
  content: store.getContent(),
  profile: store.getProfile(),
  vision: new Vision(),
  audio: new Sfx(),
  host: null,
  current: null,
  filter: 'all',
};
app.audio.volume = app.settings.volume;
app.vision.useGpu = app.settings.gpu;

// ------------------------------------------------------------------ 공용 UI
function show(id) {
  $$('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
  window.scrollTo(0, 0);
}
function modal(html, bind) {
  $('#modalCard').innerHTML = html;
  $('#modal').classList.remove('hidden');
  bind?.($('#modalCard'));
  $('#modalCard').querySelector('button')?.focus();
}
function closeModal() { $('#modal').classList.add('hidden'); $('#modalCard').innerHTML = ''; }
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' && !$('#modal').dataset.lock) closeModal(); });
function loading(msg) {
  if (msg === false) return $('#loading').classList.add('hidden');
  $('#loadingText').textContent = msg;
  $('#loading').classList.remove('hidden');
}

// ------------------------------------------------------------------ 홈 (게임 카드)
function renderGrid() {
  const nick = app.profile.nickname;
  const nSets = app.content.quizSets.length;
  const makerCard = `<button class="game-card maker-card" id="cardMaker" data-dwell>
      <div class="emoji">✏️</div>
      <h2>나만의 퀴즈</h2>
      <div class="badges"><span class="badge">☝️ 손가락</span><span class="badge">👆 터치</span><span class="badge pose">🧍 몸 이동</span>
      <span class="badge best">📚 문제집 ${nSets}개</span></div>
      <p>직접 문제를 출제하고 모션으로 풀어요! OX·2~4지선다, 엑셀 붙여넣기, 공유 코드 지원<br><small>📚 전 교과 · 학생 출제 활동 · 형성평가</small></p>
      <div class="dwell-bar"></div>
    </button>`;
  const nDance = dance ? dance.list.length : 0;
  const danceCard = `<button class="game-card dance-home-card" id="cardDance" data-dwell>
      <div class="emoji">💃</div>
      <h2>유튜브 댄스 따라하기</h2>
      <div class="badges"><span class="badge pose">🧍 전신 동작</span><span class="badge best">🎬 댄스 ${nDance}개</span></div>
      <p>유튜브 댄스 영상을 보며 따라 추면 동작 일치도로 점수! 선생님이 한 번 녹화한 동작이 기준이 돼요<br><small>📚 체육 · 표현 활동 · 브레인 브레이크</small></p>
      <div class="dwell-bar"></div>
    </button>`;
  const showSpecial = app.filter === 'all' || app.filter === 'pose';
  $('#grid').innerHTML = (app.filter === 'all' ? makerCard : '') + (showSpecial ? danceCard : '') + GAMES.filter((G) => app.filter === 'all' || G.meta.input === app.filter).map((G) => {
    const m = G.meta;
    const best = store.best(m.id, nick || undefined);
    return `<button class="game-card" data-id="${m.id}" data-dwell>
      <div class="emoji">${m.emoji}</div>
      <h2>${esc(m.title)}</h2>
      <div class="badges"><span class="badge ${m.input === 'pose' ? 'pose' : ''}">${m.input === 'pose' ? '🧍' : '✋'} ${esc(m.category)}</span>
      ${best ? `<span class="badge best">🏆 ${best}</span>` : ''}</div>
      <p>${esc(m.desc)}<br><small>📚 ${esc(m.subject)}</small></p>
      <div class="dwell-bar"></div>
    </button>`;
  }).join('');
  $$('#grid .game-card[data-id]').forEach((el) => el.addEventListener('click', () => openGame(byId(el.dataset.id))));
  $('#cardMaker')?.addEventListener('click', () => openMaker());
  $('#cardDance')?.addEventListener('click', () => { stopDwell(); dance.open(); });
}
let dance = null; // 아래에서 초기화

// ------------------------------------------------------------------ 나만의 퀴즈 (문제 출제)
let maker = null; // 아래에서 초기화 (startGame 등 정의 이후)
function openMaker(note) { stopDwell(); maker.open(note); }
const canEditQuiz = () => app.content.allowStudentMaker || !!app.teacherUnlocked;

$$('#chips .chip').forEach((c) => c.addEventListener('click', () => {
  $$('#chips .chip').forEach((x) => x.classList.toggle('active', x === c));
  app.filter = c.dataset.filter; renderGrid();
}));

$('#nickname').value = app.profile.nickname;
$('#nickname').addEventListener('change', (e) => {
  app.profile.nickname = e.target.value.trim(); store.setProfile(app.profile); renderGrid();
});

// ------------------------------------------------------------------ 카메라
function camStatus(msg, cls = '') {
  const el = $('#camStatus');
  el.textContent = msg; el.className = 'cam-status ' + cls;
}
async function cameraOn() {
  app.audio.unlock();
  try {
    loading('카메라를 켜는 중… (브라우저의 카메라 권한 요청을 “허용”해 주세요)');
    await app.vision.startCamera($('#video'), app.settings.deviceId);
    camStatus('✅ 카메라가 켜졌어요. 영상은 이 컴퓨터 안에서만 처리되고 저장·전송되지 않아요.', 'on');
    $('#btnCamera').textContent = '📷 카메라 끄기';
    return true;
  } catch (e) {
    console.error(e);
    const name = e?.name || '';
    const msg = name === 'NotAllowedError' ? '카메라 권한이 거부되었어요. 주소창 왼쪽 🔒 아이콘에서 카메라를 “허용”으로 바꿔 주세요.'
      : name === 'NotFoundError' ? '연결된 카메라를 찾지 못했어요. 웹캠 연결을 확인해 주세요.'
      : name === 'NotReadableError' ? '다른 프로그램(줌, 팀즈 등)이 카메라를 사용 중이에요. 종료 후 다시 시도해 주세요.'
      : `카메라를 켤 수 없어요: ${e.message || e}`;
    camStatus('⚠️ ' + msg, 'err');
    return false;
  } finally { loading(false); }
}
function cameraOff() {
  app.vision.stopCamera();
  $('#btnCamera').textContent = '📷 카메라 켜기';
  camStatus('카메라가 꺼져 있어요. 카메라 없이도 키보드·마우스로 체험할 수 있어요.');
}
$('#btnCamera').addEventListener('click', async () => {
  if (app.vision.hasCamera) return cameraOff();
  if (await cameraOn()) startDwell();
});

// ------------------------------------------------------------------ 게임 시작
function openGame(G) {
  const m = G.meta;
  let diff = app.settings.difficulty;
  modal(`
    <h2>${m.emoji} ${esc(m.title)}</h2>
    <p class="sub">${esc(m.desc)}</p>
    <h3>🎮 하는 방법</h3>
    <ol>${m.howto.map((h) => `<li>${esc(h)}</li>`).join('')}</ol>
    <p class="hint">⌨️ 카메라 없이: ${esc(m.fallback)}</p>
    <div class="field"><label>난이도</label><div class="seg" id="segDiff">
      ${Object.entries(DIFF).map(([k, v]) => `<button data-v="${k}" class="${k === diff ? 'on' : ''}">${v}</button>`).join('')}</div></div>
    ${m.timed ? `<div class="field"><label>플레이 시간</label><select id="selDur">${[30, 60, 90, 120].map((s) => `<option value="${s}" ${s === app.settings.duration ? 'selected' : ''}>${s}초</option>`).join('')}</select></div>` : ''}
    <div class="modal-actions">
      <button class="btn" id="mCancel">닫기</button>
      <button class="btn" id="mNoCam">⌨️ 카메라 없이</button>
      <button class="btn primary big" id="mStart" data-dwell>📷 모션으로 시작!</button>
    </div>`, (el) => {
    el.querySelectorAll('#segDiff button').forEach((b) => b.addEventListener('click', () => {
      diff = b.dataset.v; el.querySelectorAll('#segDiff button').forEach((x) => x.classList.toggle('on', x === b));
    }));
    const apply = () => {
      app.settings.difficulty = diff;
      const dur = el.querySelector('#selDur'); if (dur) app.settings.duration = Number(dur.value);
      store.setSettings(app.settings);
    };
    el.querySelector('#mCancel').onclick = closeModal;
    el.querySelector('#mNoCam').onclick = () => { apply(); closeModal(); startGame(G, false); };
    el.querySelector('#mStart').onclick = () => { apply(); closeModal(); startGame(G, true); };
  });
}

async function startGame(G, useCamera, opts = {}) {
  app.audio.unlock();
  stopDwell();
  app.current = G;
  app.playOpts = opts;
  if (useCamera) {
    if (!app.vision.hasCamera && !(await cameraOn())) {
      return modal(`<h2>카메라를 사용할 수 없어요</h2><p>${esc($('#camStatus').textContent)}</p>
        <div class="modal-actions"><button class="btn" id="mBack">돌아가기</button><button class="btn primary" id="mKb">⌨️ 카메라 없이 하기</button></div>`, (el) => {
        el.querySelector('#mBack').onclick = closeModal;
        el.querySelector('#mKb').onclick = () => { closeModal(); startGame(G, false); };
      });
    }
    try {
      const kinds = G.meta.input === 'both' ? ['hand', 'pose'] : [G.meta.input];
      for (const k of kinds) await app.vision.ensure(k, loading);
    } catch (e) {
      console.error(e);
      loading(false);
      return modal(`<h2>인식 엔진을 불러오지 못했어요</h2>
        <p>인터넷 연결을 확인하거나, 오프라인 패키지(vendor 폴더)를 설치해 주세요.</p><p class="hint">${esc(e.message || e)}</p>
        <div class="modal-actions"><button class="btn" id="mBack">돌아가기</button><button class="btn primary" id="mKb">⌨️ 카메라 없이 하기</button></div>`, (el) => {
        el.querySelector('#mBack').onclick = closeModal;
        el.querySelector('#mKb').onclick = () => { closeModal(); startGame(G, false); };
      });
    } finally { loading(false); }
  }
  if (G.meta.id === 'dance') {
    try {
      loading('유튜브 플레이어 연결 중…');
      await loadYouTubeApi();
    } catch (e) {
      return modal(`<h2>유튜브를 열 수 없어요</h2><p>${esc(e.message)}</p>
        <div class="modal-actions"><button class="btn primary" id="mBack">돌아가기</button></div>`, (el) => { el.querySelector('#mBack').onclick = closeModal; });
    } finally { loading(false); }
  }
  show('play');
  app.host = new GameHost({
    canvas: $('#canvas'), video: $('#video'), vision: useCamera ? app.vision : null, audio: app.audio,
    settings: app.settings, content: app.content,
    onEnd: (r) => showResult(G, r),
    onExit: () => exitPlay(),
    makeVideoPlayer: (o) => new YouTubePlayer($('#playLayer'), o),
  });
  await app.host.start(G);
  $('#btnPause').textContent = '⏸ 일시정지';
  $('#btnPause').classList.toggle('hidden', !!G.meta.tool);
}

$('#btnPause').addEventListener('click', () => {
  app.host?.togglePause();
  $('#btnPause').textContent = app.host?.state === 'paused' ? '▶ 계속하기' : '⏸ 일시정지';
});
$('#btnQuit').addEventListener('click', () => {
  const G = app.current, game = app.host?.game;
  // 댄스 녹화 중 그만하기: 그때까지 녹화한 동작을 저장
  if (G?.meta.id === 'dance' && G.meta.mode === 'record' && game && app.host.state === 'playing') {
    const r = game.result();
    app.host.stop();
    return showResult(G, { ...r, seconds: Math.round(app.host.elapsed || 0), accuracy: 0, camera: true });
  }
  app.host?.stop(); exitPlay();
});

/** 게임 화면에서 나가기: 나만의 퀴즈·댄스는 각자의 목록 화면으로 */
function exitPlay() {
  if (app.current?.meta.id === 'my-quiz') { closeModal(); show('maker'); startDwell(); return; }
  if (app.current?.meta.id === 'dance') { closeModal(); dance.open(); return; }
  backHome();
}

/** 댄스 결과(녹화 저장 / 오류 / 점수) */
function showDanceSpecial(G, r) {
  if (r.error) {
    dance.open();
    modal(`<h2>영상을 재생할 수 없어요</h2><p>${esc(r.error)}</p>
      <div class="modal-actions"><button class="btn primary" id="mBack">확인</button></div>`, (el) => { el.querySelector('#mBack').onclick = closeModal; });
    return true;
  }
  if (r.record) {
    const res = dance.saveRecording(G.meta.danceId, r.record);
    dance.open(res.ok ? '✅ 기준 동작을 저장했어요. 이제 학생들이 💃 따라하기를 할 수 있어요!' : '');
    modal(res.ok
      ? `<h2>📹 녹화 완료!</h2><div class="result-grid"><div><b>${Math.round(res.duration)}초</b>녹화 길이</div><div><b>${Math.round(res.valid * 100)}%</b>동작 인식률</div></div>
         ${res.valid < 0.7 ? '<p class="hint">⚠️ 인식률이 낮은 구간은 판정하지 않아요. 더 정확하게 하려면 밝은 곳에서 다시 녹화해 보세요.</p>' : '<p class="newbest">학생들이 이 동작을 기준으로 점수를 받아요.</p>'}
         <div class="modal-actions"><button class="btn primary" id="mOk">확인</button></div>`
      : `<h2>녹화를 저장하지 못했어요</h2><p>${esc(res.msg)}</p><div class="modal-actions"><button class="btn primary" id="mOk">확인</button></div>`,
    (el) => { el.querySelector('#mOk').onclick = closeModal; });
    return true;
  }
  return false;
}

function backHome() {
  closeModal();
  show('home');
  renderGrid();
  startDwell();
}

function showResult(G, r) {
  const m = G.meta;
  if (m.id === 'dance' && showDanceSpecial(G, r)) return;
  const isQuiz = m.id === 'my-quiz';
  const isDance = m.id === 'dance';
  const preview = !!app.playOpts?.preview;
  const bestKey = isQuiz ? `my-quiz:${m.quizSetId}` : isDance ? `dance:${m.danceId}` : m.id;
  const prevBest = preview ? 0 : store.best(bestKey, app.profile.nickname || undefined);
  if (!preview) {
    const rec = {
      at: Date.now(), nickname: app.profile.nickname || '익명', group: app.profile.group || '',
      game: bestKey, title: m.title, difficulty: isQuiz || isDance ? m.subject : DIFF[app.settings.difficulty], score: r.score,
      correct: r.correct, total: r.total, accuracy: r.accuracy, seconds: r.seconds, camera: r.camera, extra: r.extra || null,
    };
    store.addRecord(rec);
    if (isQuiz) store.addQuizStats(r.quizSetId, r.qstats);
  }
  if (isQuiz) show('maker'); else if (isDance) dance.open(); else { show('home'); renderGrid(); }
  const review = isQuiz && r.review?.length ? `
    <details class="review" open><summary>📒 오답 노트 (${r.review.length}문제)</summary><ol>
    ${r.review.slice(0, 20).map((v) => `<li><b>${esc(v.q)}</b><br><span class="bad">내 답: ${esc(v.your)}</span> · <span class="good">정답: ${esc(v.answer)}</span>${v.ex ? `<br><small>💡 ${esc(v.ex)}</small>` : ''}</li>`).join('')}
    </ol></details>` : isQuiz ? '<p class="newbest">💯 모든 문제를 맞혔어요!</p>' : '';
  const stars = r.accuracy >= 90 ? 3 : r.accuracy >= 60 ? 2 : 1;
  const extra = r.extra ? Object.entries(r.extra).map(([k, v]) => `<div><b>${esc(v)}</b>${esc(k)}</div>`).join('') : '';
  modal(`
    <h2>${m.emoji} ${esc(m.title)} ${preview ? '미리보기 ' : ''}결과</h2>
    ${preview ? '<p class="hint" style="text-align:center">👀 미리보기는 기록·통계에 저장되지 않아요.</p>' : ''}
    <div class="stars">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
    <div class="result-score">${r.score}점</div>
    ${!preview && r.score > prevBest ? '<p class="newbest">🎉 나의 최고 기록 경신!</p>' : prevBest ? `<p class="hint" style="text-align:center">나의 최고 기록: ${prevBest}점</p>` : ''}
    <div class="result-grid">
      <div><b>${r.correct}/${r.total}</b>${isQuiz ? '정답' : '성공'}</div>
      <div><b>${r.accuracy}%</b>정확도</div>
      <div><b>${r.seconds}초</b>플레이 시간</div>${extra}
    </div>
    ${review}
    <p class="hint" style="text-align:center">${stars === 3 ? '최고예요! 다음엔 더 높은 난이도에 도전해 볼까요?' : stars === 2 ? '잘했어요! 한 번 더 하면 별 3개도 가능해요.' : '좋은 시작이에요! 천천히 다시 도전해 봐요.'}</p>
    <div class="modal-actions">
      <button class="btn" id="mHome" data-dwell>${preview ? '✏️ 편집으로 돌아가기' : isQuiz ? '✏️ 문제집 목록' : isDance ? '💃 댄스 목록' : '🏠 게임 목록'}</button>
      <button class="btn primary big" id="mRetry" data-dwell>🔁 다시 하기</button>
    </div>`, (el) => {
    el.querySelector('#mHome').onclick = isQuiz || isDance ? exitPlay : backHome;
    el.querySelector('#mRetry').onclick = () => { closeModal(); startGame(G, r.camera, app.playOpts); };
  });
  startDwell();
}

$('#btnCheck').addEventListener('click', () => startGame(CameraCheck, true));

// ------------------------------------------------------------------ 설정
$('#btnSettings').addEventListener('click', openSettings);
async function openSettings() {
  const s = app.settings;
  const cams = await Vision.listCameras();
  modal(`
    <h2>⚙️ 설정</h2>
    <div class="field"><label>카메라<small>여러 대일 때 선택</small></label><select id="sCam"><option value="">기본 카메라</option>
      ${cams.map((c, i) => `<option value="${esc(c.deviceId)}" ${c.deviceId === s.deviceId ? 'selected' : ''}>${esc(c.label || '카메라 ' + (i + 1))}</option>`).join('')}</select></div>
    <div class="field"><label>거울 모드<small>내 오른손이 화면 오른쪽에 보여요</small></label><input type="checkbox" id="sMirror" ${s.mirror ? 'checked' : ''}></div>
    <div class="field"><label>뼈대(관절) 표시</label><input type="checkbox" id="sSkel" ${s.showSkeleton ? 'checked' : ''}></div>
    <div class="field"><label>카메라 화면 밝기</label><input type="range" id="sOpacity" min="0" max="1" step="0.05" value="${s.cameraOpacity}"></div>
    <div class="field"><label>인식 민감도<small>손가락이 잘 안 잡히면 높이세요</small></label><input type="range" id="sSens" min="0.6" max="1.4" step="0.05" value="${s.sensitivity}"></div>
    <div class="field"><label>움직임 부드럽게<small>높을수록 반응이 빠름</small></label><input type="range" id="sSmooth" min="0.2" max="1" step="0.05" value="${s.smoothing}"></div>
    <div class="field"><label>효과음 크기</label><input type="range" id="sVol" min="0" max="1" step="0.05" value="${s.volume}"></div>
    <div class="field"><label>손 커서로 메뉴 선택<small>검지를 버튼 위에 1.3초 머무르면 클릭</small></label><input type="checkbox" id="sDwell" ${s.dwellSelect ? 'checked' : ''}></div>
    <div class="field"><label>GPU 가속<small>오래된 PC에서 오류가 나면 끄세요(새로고침 필요)</small></label><input type="checkbox" id="sGpu" ${s.gpu ? 'checked' : ''}></div>
    <div class="modal-actions"><button class="btn" id="sReset">기본값</button><button class="btn primary" id="sSave">저장</button></div>`, (el) => {
    el.querySelector('#sReset').onclick = () => { app.settings = { ...DEFAULT_SETTINGS }; store.setSettings(app.settings); closeModal(); openSettings(); };
    el.querySelector('#sSave').onclick = async () => {
      const camChanged = el.querySelector('#sCam').value !== s.deviceId;
      Object.assign(app.settings, {
        deviceId: el.querySelector('#sCam').value,
        mirror: el.querySelector('#sMirror').checked,
        showSkeleton: el.querySelector('#sSkel').checked,
        cameraOpacity: Number(el.querySelector('#sOpacity').value),
        sensitivity: Number(el.querySelector('#sSens').value),
        smoothing: Number(el.querySelector('#sSmooth').value),
        volume: Number(el.querySelector('#sVol').value),
        dwellSelect: el.querySelector('#sDwell').checked,
        gpu: el.querySelector('#sGpu').checked,
      });
      store.setSettings(app.settings);
      app.audio.volume = app.settings.volume;
      closeModal();
      if (camChanged && app.vision.hasCamera) { cameraOff(); await cameraOn(); }
      startDwell();
    };
  });
}

// ------------------------------------------------------------------ 손 커서(드웰) 메뉴 선택
const dwell = { raf: 0, target: null, t: 0, last: 0 };
async function startDwell() {
  stopDwell();
  if (!app.settings.dwellSelect || !app.vision.hasCamera) return;
  try { await app.vision.ensure('hand'); } catch { return; }
  dwell.last = performance.now();
  const cursor = $('#dwellCursor'), ringEl = $('#dwellRing');
  const loop = (now) => {
    dwell.raf = requestAnimationFrame(loop);
    const dt = (now - dwell.last) / 1000; dwell.last = now;
    if ($('#play').classList.contains('active') || $('#teacher').classList.contains('active')) return hideCursor();
    const det = app.vision.detect({ hand: true });
    if (!det.fresh) return;
    const hd = det.hands[0];
    if (!hd) return hideCursor();
    const tip = hd.lm[8];
    const nx = app.settings.mirror ? 1 - tip.x : tip.x;
    const x = Math.min(1, Math.max(0, (nx - 0.15) / 0.7)) * innerWidth;
    const y = Math.min(1, Math.max(0, (tip.y - 0.15) / 0.7)) * innerHeight;
    cursor.classList.remove('hidden');
    cursor.style.left = x + 'px'; cursor.style.top = y + 'px';
    const el = document.elementFromPoint(x, y)?.closest('[data-dwell]');
    if (el !== dwell.target) { dwell.target?.classList.remove('dwell-hot'); dwell.target = el; dwell.t = 0; el?.classList.add('dwell-hot'); }
    if (el) {
      dwell.t += Math.min(dt, 0.1);
      const p = Math.min(1, dwell.t / 1.3);
      ringEl.style.strokeDashoffset = String(113 * (1 - p));
      if (p >= 1) { dwell.t = -1.2; el.classList.remove('dwell-hot'); app.audio.play('pop'); el.click(); dwell.target = null; }
    } else ringEl.style.strokeDashoffset = '113';
  };
  const hideCursor = () => { cursor.classList.add('hidden'); dwell.target?.classList.remove('dwell-hot'); dwell.target = null; };
  dwell.raf = requestAnimationFrame(loop);
}
function stopDwell() {
  cancelAnimationFrame(dwell.raf);
  $('#dwellCursor').classList.add('hidden');
  dwell.target?.classList.remove('dwell-hot'); dwell.target = null;
}

// ------------------------------------------------------------------ 교사 관리
$('#btnTeacher').addEventListener('click', () => askPin(openTeacher));

/** 교사 PIN 확인 후 onOk 실행 (이번 실행 동안 교사 모드 유지) */
function askPin(onOk, reason = '') {
  if (app.teacherUnlocked) return onOk();
  const first = !store.hasPin();
  modal(`<h2>👩‍🏫 교사 인증</h2>
    ${reason ? `<p class="sub">${esc(reason)}</p>` : ''}
    <p class="sub">${first ? '처음 사용합니다. 교사용 PIN(숫자 4~8자리)을 설정해 주세요.' : '교사용 PIN을 입력해 주세요.'}</p>
    <input id="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="off" style="width:100%;padding:12px;border-radius:12px;background:rgba(0,0,0,.3);border:1px solid var(--line);font-size:22px;letter-spacing:6px">
    ${first ? '<input id="pin2" type="password" inputmode="numeric" maxlength="8" placeholder="PIN 다시 입력" style="width:100%;margin-top:8px;padding:12px;border-radius:12px;background:rgba(0,0,0,.3);border:1px solid var(--line);font-size:22px">' : ''}
    <p id="pinMsg" class="msg err"></p>
    <p class="hint">※ PIN은 학생의 실수로 인한 변경을 막는 간단한 잠금입니다. PIN을 잊으면 브라우저 데이터 삭제 후 다시 설정하세요(기록도 함께 삭제됨).</p>
    <div class="modal-actions"><button class="btn" id="pCancel">취소</button><button class="btn primary" id="pOk">확인</button></div>`, (el) => {
    const pin = el.querySelector('#pin'); pin.focus();
    const ok = async () => {
      const v = pin.value.trim();
      if (!/^\d{4,8}$/.test(v)) { el.querySelector('#pinMsg').textContent = '숫자 4~8자리로 입력해 주세요.'; return; }
      if (first) {
        if (v !== el.querySelector('#pin2').value.trim()) { el.querySelector('#pinMsg').textContent = 'PIN이 서로 달라요.'; return; }
        await store.setPin(v);
      } else if (!(await store.checkPin(v))) { el.querySelector('#pinMsg').textContent = 'PIN이 올바르지 않아요.'; pin.value = ''; return; }
      app.teacherUnlocked = true;
      closeModal(); onOk();
    };
    el.querySelector('#pOk').onclick = ok;
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); });
    el.querySelector('#pCancel').onclick = closeModal;
  });
}

function openTeacher() {
  stopDwell();
  show('teacher');
  $('#recGame').innerHTML = '<option value="">모든 게임</option><option value="my-quiz">✏️ 나만의 퀴즈 (전체)</option><option value="dance">💃 댄스 (전체)</option>' + GAMES.map((G) => `<option value="${G.meta.id}">${esc(G.meta.title)}</option>`).join('');
  $('#groupName').value = app.profile.group || '';
  $('#allowMaker').checked = !!app.content.allowStudentMaker;
  renderRecords(); renderOx(); renderBubbles(); renderQuizAnalysis();
}
$('#btnTeacherBack').addEventListener('click', () => { app.teacherUnlocked = false; backHome(); });

// 나만의 퀴즈 문항 분석
function renderQuizAnalysis() {
  const sets = app.content.quizSets;
  const sel = $('#qaSet');
  const cur = sel.value;
  sel.innerHTML = sets.map((s) => `<option value="${esc(s.id)}">${esc(s.title)} (${s.questions.length}문제)</option>`).join('');
  if (sets.some((s) => s.id === cur)) sel.value = cur;
  const set = sets.find((s) => s.id === sel.value);
  $('#qaBody').innerHTML = set ? quizAnalysisHtml(set, store.getQuizStats(set.id), esc) : '<p class="hint">문제집이 없어요. 홈 화면의 ✏️ 나만의 퀴즈에서 만들어 보세요.</p>';
}
$('#qaSet').addEventListener('change', renderQuizAnalysis);
$('#btnQaReset').addEventListener('click', () => {
  const id = $('#qaSet').value;
  if (id && confirm('이 문제집의 문항 통계를 초기화할까요?')) { store.clearQuizStats(id); renderQuizAnalysis(); }
});
$('#btnQaOpen').addEventListener('click', () => openMaker());
$('#allowMaker').addEventListener('change', (e) => {
  app.content.allowStudentMaker = e.target.checked; store.setContent(app.content); app.content = store.getContent();
  adminMsg(e.target.checked ? '✅ 학생도 문제를 만들 수 있어요' : '🔒 문제 만들기는 교사 PIN이 필요해요 (풀기는 누구나 가능)');
});
$$('.tab').forEach((t) => t.addEventListener('click', () => {
  $$('.tab').forEach((x) => x.classList.toggle('active', x === t));
  $$('.tab-body').forEach((b) => b.classList.toggle('hidden', b.id !== 'tab-' + t.dataset.tab));
}));

function filteredRecords() {
  const g = $('#recGame').value, n = $('#recName').value.trim();
  const gameOk = (r) => !g || r.game === g || ((g === 'my-quiz' || g === 'dance') && String(r.game).startsWith(g + ':'));
  return store.getRecords().filter((r) => gameOk(r) && (!n || String(r.nickname).includes(n))).reverse();
}
function renderRecords() {
  const list = filteredRecords();
  const players = new Set(list.map((r) => r.nickname)).size;
  const avgAcc = list.length ? Math.round(list.reduce((s, r) => s + (r.accuracy || 0), 0) / list.length) : 0;
  const mins = Math.round(list.reduce((s, r) => s + (r.seconds || 0), 0) / 60);
  $('#recSummary').innerHTML = `<div>플레이 <b>${list.length}</b>회</div><div>참여 <b>${players}</b>명</div><div>평균 정확도 <b>${avgAcc}%</b></div><div>총 활동 <b>${mins}</b>분</div>`;
  $('#recTable tbody').innerHTML = list.slice(0, 500).map((r) => `<tr><td>${esc(new Date(r.at).toLocaleString('ko-KR'))}</td><td>${esc(r.nickname)}</td><td>${esc(r.group)}</td><td>${esc(r.title)}</td><td>${esc(r.difficulty)}</td><td>${r.score}</td><td>${r.accuracy}% (${r.correct}/${r.total})</td><td>${r.seconds}초</td><td>${r.camera ? '📷 모션' : '⌨️'}</td></tr>`).join('') || '<tr><td colspan="9">아직 기록이 없어요.</td></tr>';
}
$('#recGame').addEventListener('change', renderRecords);
$('#recName').addEventListener('input', renderRecords);
$('#btnExport').addEventListener('click', () => {
  download(`모션아케이드_학습기록_${new Date().toISOString().slice(0, 10)}.csv`, toCSV(filteredRecords()), 'text/csv;charset=utf-8');
});
$('#btnClearRec').addEventListener('click', () => {
  if (confirm('모든 학습 기록을 삭제할까요? 되돌릴 수 없어요.\n(필요하면 먼저 CSV로 내보내세요)')) { store.clearRecords(); renderRecords(); }
});

function renderOx() {
  $('#oxText').value = app.content.ox.map((i) => `${i.q} | ${i.a}${i.ex ? ' | ' + i.ex : ''}`).join('\n');
}
$('#btnOxSave').addEventListener('click', () => {
  const lines = $('#oxText').value.split('\n').map((l) => l.trim()).filter(Boolean);
  const bad = [];
  const ox = lines.map((l, i) => {
    const [q, a, ...ex] = l.split('|').map((x) => x.trim());
    if (!q || !/^[OoXx]$/.test(a || '')) bad.push(i + 1);
    return { q, a: (a || '').toUpperCase(), ex: ex.join(' | ') };
  });
  const msg = $('#oxMsg');
  if (bad.length) { msg.className = 'msg err'; msg.textContent = `${bad.slice(0, 5).join(', ')}번째 줄 형식을 확인해 주세요 (문장 | O 또는 X).`; return; }
  if (ox.length < 3) { msg.className = 'msg err'; msg.textContent = '문항은 3개 이상 필요해요.'; return; }
  app.content = sanitizeContent({ ...app.content, ox });
  store.setContent(app.content);
  msg.className = 'msg'; msg.textContent = `✅ ${app.content.ox.length}개 문항 저장 완료`;
});

function renderBubbles() {
  const sets = app.content.bubbleSets;
  $('#bubbleActive').innerHTML = `<option value="-1">🎲 무작위</option>` + sets.map((s, i) => `<option value="${i}" ${i === app.content.activeBubbleSet ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
  $('#bubbleList').innerHTML = sets.map((s, i) => `<div class="bubble-item"><div><b>${esc(s.name)}</b>
    <small>${s.generator ? '숫자 자동 생성' : `정답: ${esc(s.targets.join(', '))}<br>오답: ${esc(s.distractors.join(', '))}`}</small></div>
    <button class="btn small danger" data-del="${i}">삭제</button></div>`).join('');
  $$('#bubbleList [data-del]').forEach((b) => b.addEventListener('click', () => {
    if (app.content.bubbleSets.length <= 1) return alert('주제는 1개 이상 있어야 해요.');
    app.content.bubbleSets.splice(Number(b.dataset.del), 1);
    app.content.activeBubbleSet = -1;
    app.content = sanitizeContent(app.content); store.setContent(app.content); renderBubbles();
  }));
}
$('#bubbleActive').addEventListener('change', (e) => {
  app.content.activeBubbleSet = Number(e.target.value); store.setContent(app.content);
});
$('#btnBubbleAdd').addEventListener('click', () => {
  const split = (v) => v.split(/[,，]/).map((x) => x.trim()).filter(Boolean);
  const set = { name: $('#bName').value.trim(), targets: split($('#bTargets').value), distractors: split($('#bDistractors').value) };
  const msg = $('#bMsg');
  if (!set.name || set.targets.length < 2 || set.distractors.length < 2) { msg.className = 'msg err'; msg.textContent = '이름과 정답·오답 낱말을 각각 2개 이상 입력해 주세요.'; return; }
  app.content.bubbleSets.push(set);
  app.content = sanitizeContent(app.content); store.setContent(app.content);
  $('#bName').value = $('#bTargets').value = $('#bDistractors').value = '';
  msg.className = 'msg'; msg.textContent = '✅ 추가했어요'; renderBubbles();
});

$('#btnGroupSave').addEventListener('click', () => {
  app.profile.group = $('#groupName').value.trim(); store.setProfile(app.profile); adminMsg('✅ 저장했어요');
});
$('#btnContentExport').addEventListener('click', () => download('모션아케이드_콘텐츠.json', JSON.stringify(app.content, null, 2), 'application/json'));
$('#contentImport').addEventListener('change', async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try {
    if (f.size > 1_000_000) throw new Error('파일이 너무 커요');
    const data = JSON.parse(await f.text());
    // 파일에 나만의 퀴즈가 없으면 현재 문제집·설정을 유지
    if (!Array.isArray(data.quizSets)) data.quizSets = app.content.quizSets;
    if (typeof data.allowStudentMaker !== 'boolean') data.allowStudentMaker = app.content.allowStudentMaker;
    app.content = sanitizeContent(data);
    store.setContent(app.content); renderOx(); renderBubbles(); renderQuizAnalysis(); adminMsg('✅ 콘텐츠를 불러왔어요');
  } catch (err) { adminMsg('불러오기 실패: ' + err.message, true); }
  e.target.value = '';
});
$('#btnContentReset').addEventListener('click', () => {
  if (!confirm('OX 문항과 버블 주제를 기본값으로 되돌릴까요?\n(나만의 퀴즈 문제집은 그대로 유지돼요)')) return;
  const keep = { quizSets: app.content.quizSets, allowStudentMaker: app.content.allowStudentMaker };
  store.resetContent(); app.content = sanitizeContent({ ...store.getContent(), ...keep }); store.setContent(app.content);
  renderOx(); renderBubbles(); adminMsg('✅ 기본 콘텐츠로 초기화했어요');
});
$('#btnPinChange').addEventListener('click', async () => {
  const v = $('#newPin').value.trim();
  if (!/^\d{4,8}$/.test(v)) return adminMsg('PIN은 숫자 4~8자리예요.', true);
  await store.setPin(v); $('#newPin').value = ''; adminMsg('✅ PIN을 변경했어요');
});
function adminMsg(t, err) { const m = $('#adminMsg'); m.textContent = t; m.className = 'msg' + (err ? ' err' : ''); }

function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ------------------------------------------------------------------ 안내
$('#btnPrivacy').addEventListener('click', () => modal(`
  <h2>🔒 개인정보 · 안전 안내</h2>
  <ul>
    <li><b>영상은 저장·전송되지 않습니다.</b> 카메라 영상은 이 브라우저 안에서 실시간으로 관절 위치만 계산하고 즉시 버립니다.</li>
    <li>학습 기록(닉네임, 점수, 정확도)은 <b>이 컴퓨터의 브라우저에만</b> 저장됩니다. 실명 대신 닉네임·번호 사용을 권장합니다.</li>
    <li>인식 엔진(MediaPipe, Apache-2.0)은 처음 실행 시 인터넷에서 내려받아 캐시합니다. 오프라인 패키지를 설치하면 외부 접속 없이 동작합니다.</li>
    <li><b>안전:</b> 전신 게임 전 주변 2m 안의 책상·의자를 치우고, 미끄럽지 않은 바닥에서 하세요. 어지럽거나 아프면 바로 멈춥니다.</li>
    <li>몸이 불편한 학생은 ‘카메라 없이’ 모드(키보드·마우스·터치)로 함께 참여할 수 있습니다.</li>
  </ul>
  <div class="modal-actions"><button class="btn primary" id="mOk">확인</button></div>`, (el) => { el.querySelector('#mOk').onclick = closeModal; }));
$('#btnAbout').addEventListener('click', () => modal(`
  <h2>ⓘ 무브런 모션 아케이드</h2>
  <p>버전 ${VERSION}</p>
  <p>웹캠만으로 손가락·손모양·팔·전신 동작을 인식하는 교실용 학습 게임 모음입니다. 설치 없이 크롬/엣지 브라우저에서 실행됩니다.</p>
  <ul>${GAMES.map((G) => `<li>${G.meta.emoji} <b>${esc(G.meta.title)}</b> — ${esc(G.meta.category)} · ${esc(G.meta.subject)}</li>`).join('')}</ul>
  <p class="hint">오픈소스: MediaPipe Tasks Vision (Apache License 2.0, Google). 효과음은 실시간 합성음으로 외부 음원을 사용하지 않습니다.</p>
  <div class="modal-actions"><button class="btn primary" id="mOk">닫기</button></div>`, (el) => { el.querySelector('#mOk').onclick = closeModal; }));

// ------------------------------------------------------------------ 나만의 퀴즈 화면 연결
maker = initMaker({
  app, store, modal, closeModal, show, startGame, esc, download, $,
  canEdit: canEditQuiz,
  unlock: (cb) => askPin(cb, '문제를 만들거나 수정하려면 선생님 인증이 필요해요.'),
});
dance = initDance({
  app, store, modal, closeModal, show, startGame, esc, download, $,
  canEdit: canEditQuiz,
  unlock: (cb) => askPin(cb, '댄스를 등록하거나 기준 동작을 녹화하려면 선생님 인증이 필요해요.'),
});
$('#btnDanceBack').addEventListener('click', backHome);
$('#btnMakerBack').addEventListener('click', () => {
  if (maker.editing && !confirm('저장하지 않은 문제가 있어요. 나갈까요?')) return;
  backHome();
});

// ------------------------------------------------------------------ 시작
$('#ver').textContent = 'v' + VERSION;
renderGrid();
if (!window.isSecureContext) camStatus('⚠️ 이 주소에서는 카메라를 쓸 수 없어요. start.bat 으로 실행하거나 https 주소로 접속해 주세요.', 'err');
else if (location.protocol === 'file:') camStatus('ℹ️ 파일로 바로 열었어요. 카메라가 안 켜지면 start.bat 으로 실행해 주세요. (카메라 없이 체험 가능)');
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('SW 등록 실패', e));
}
window.__app = app; // 디버그용

__exports.VERSION = VERSION;
};
__req("js/main.js");
})();
