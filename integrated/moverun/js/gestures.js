// 모션 인식 판정 모듈 (DOM 비의존 · Node 단위 테스트 가능)
// 손: MediaPipe Hand Landmarker 21점, 포즈: MediaPipe Pose Landmarker 33점

export const HAND = {
  WRIST: 0, THUMB_CMC: 1, THUMB_MCP: 2, THUMB_IP: 3, THUMB_TIP: 4,
  INDEX_MCP: 5, INDEX_PIP: 6, INDEX_DIP: 7, INDEX_TIP: 8,
  MIDDLE_MCP: 9, MIDDLE_PIP: 10, MIDDLE_DIP: 11, MIDDLE_TIP: 12,
  RING_MCP: 13, RING_PIP: 14, RING_DIP: 15, RING_TIP: 16,
  PINKY_MCP: 17, PINKY_PIP: 18, PINKY_DIP: 19, PINKY_TIP: 20,
};

export const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];

export const POSE = {
  NOSE: 0, L_SH: 11, R_SH: 12, L_EL: 13, R_EL: 14, L_WR: 15, R_WR: 16,
  L_HIP: 23, R_HIP: 24, L_KNEE: 25, R_KNEE: 26, L_ANK: 27, R_ANK: 28,
};

export const POSE_CONNECTIONS = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24],
  [23, 24], [23, 25], [25, 27], [24, 26], [26, 28],
];

export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** b 지점에서의 각도(도) */
export function angleAt(a, b, c) {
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
export function fingerStates(lm, sens = 1) {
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

export function countFingers(states) {
  if (!states) return 0;
  return ['thumb', 'index', 'middle', 'ring', 'pinky'].reduce((n, k) => n + (states[k] ? 1 : 0), 0);
}

/** 가위·바위·보 판정: 'rock' | 'scissors' | 'paper' | null */
export function rpsShape(states) {
  if (!states) return null;
  const { index, middle, ring, pinky } = states;
  const four = [index, middle, ring, pinky].filter(Boolean).length;
  if (four === 0) return 'rock';
  if (index && middle && !ring && !pinky) return 'scissors';
  if (four >= 4 || (four === 3 && states.thumb)) return 'paper';
  return null;
}

export const RPS_LABEL = { rock: '바위', scissors: '가위', paper: '보' };
export const RPS_EMOJI = { rock: '✊', scissors: '✌️', paper: '🖐️' };
/** a가 b를 이기면 1, 비기면 0, 지면 -1 */
export function rpsResult(a, b) {
  if (a === b) return 0;
  const beats = { rock: 'scissors', scissors: 'paper', paper: 'rock' };
  return beats[a] === b ? 1 : -1;
}
/** 상대 손(cpu)에 대해 지시(win/lose/draw)를 만족하는 손 */
export function rpsAnswer(cpu, order) {
  const beatenBy = { rock: 'paper', scissors: 'rock', paper: 'scissors' };
  const beats = { rock: 'scissors', scissors: 'paper', paper: 'rock' };
  if (order === 'win') return beatenBy[cpu];
  if (order === 'lose') return beats[cpu];
  return cpu;
}

/** 손 전체 분석 결과 */
export function analyzeHand(lm, sens = 1) {
  const states = fingerStates(lm, sens);
  return { states, count: countFingers(states), shape: rpsShape(states) };
}

// ------------------------------------------------------------------ 포즈
const vis = (p, t = 0.45) => p && (p.visibility === undefined || p.visibility >= t);

/** 포즈 기본 정보 (화면 좌표 기준; 화면 왼쪽에 있는 팔 = screenLeft) */
export function poseBasics(lm) {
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
export function armDirection(arm) {
  if (!arm || !vis(arm.wr, 0.3)) return null;
  return (Math.atan2(arm.wr.y - arm.sh.y, arm.wr.x - arm.sh.x) * 180) / Math.PI;
}

export function angDiff(a, b) {
  let d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

/** 목표 포즈 정의 (화면 기준 팔 방향) */
export const TARGET_POSES = [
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
export function poseMatch(basics, target, tol = 35) {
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
export class FlapDetector {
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
export class JumpSquatDetector {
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
export function sideZone(x, margin = 0.08) {
  if (x === null || x === undefined) return null;
  if (x < 0.5 - margin) return 'O';
  if (x > 0.5 + margin) return 'X';
  return 'mid';
}

/** 지수 이동 평균 스무딩 */
export function smoothLandmarks(prev, next, alpha = 0.55) {
  if (!prev || prev.length !== next.length) return next.map((p) => ({ ...p }));
  return next.map((p, i) => ({
    ...p,
    x: prev[i].x + (p.x - prev[i].x) * alpha,
    y: prev[i].y + (p.y - prev[i].y) * alpha,
    z: (prev[i].z || 0) + ((p.z || 0) - (prev[i].z || 0)) * alpha,
  }));
}

/** 같은 값이 일정 시간 유지되는지 판정 */
export class HoldTimer {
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
