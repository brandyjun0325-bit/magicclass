// 댄스 따라하기 핵심 로직 (DOM 비의존 · 단위 테스트 가능)
// - 포즈 → 9개 신체 부위 방향 각도(화면 기준, 도)
// - 기준 동작(선생님 녹화)과 학생 동작의 유사도
// - 시간 창(±0.35초) 안에서 가장 비슷한 기준 프레임과 비교 → 0.5초마다 PERFECT/GREAT/GOOD/MISS 판정

export const SEGMENTS = [
  [11, 13], [13, 15], // 0,1 왼팔(위·아래)
  [12, 14], [14, 16], // 2,3 오른팔
  [23, 25], [25, 27], // 4,5 왼다리
  [24, 26], [26, 28], // 6,7 오른다리
  'torso',            // 8 몸통(어깨 중앙→골반 중앙)
];
export const SEG_NAMES = ['왼팔 위', '왼팔 아래', '오른팔 위', '오른팔 아래', '왼다리 위', '왼다리 아래', '오른다리 위', '오른다리 아래', '몸통'];
// 춤은 팔 동작이 핵심 → 팔 가중치 높게 (서 있기만 해도 다리·몸통이 맞아 점수를 받는 것 방지)
const WEIGHTS = [1.3, 1.5, 1.3, 1.5, 0.35, 0.35, 0.35, 0.35, 0.2];
const SWAP = [2, 3, 0, 1, 6, 7, 4, 5, 8];
const ARMS = [0, 1, 2, 3];

export const GRADES = [
  { id: 'PERFECT', min: 0.85, points: 100, color: '#ffd54a' },
  { id: 'GREAT', min: 0.72, points: 70, color: '#2ecc71' },
  { id: 'GOOD', min: 0.55, points: 40, color: '#5b8cff' },
  { id: 'MISS', min: -1, points: 0, color: '#ff5c5c' },
];
export const gradeOf = (s) => GRADES.find((g) => s >= g.min);

const norm = (a) => { a = ((a + 180) % 360 + 360) % 360 - 180; return a === -180 ? 180 : a; };
export const angDiff = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

// ------------------------------------------------------------------ YouTube 주소
/** 유튜브 주소(watch, youtu.be, shorts, embed, live, music) 또는 11자리 id → id / null */
export function parseYouTubeId(input) {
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
export function parseStartTime(input) {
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
export function parseClock(v) {
  const s = String(v ?? '').trim();
  if (!s) return null;
  if (!/^\d+(:\d{1,2}){0,2}$/.test(s)) return NaN;
  return s.split(':').reduce((acc, x) => acc * 60 + Number(x), 0);
}
export const fmtClock = (sec) => {
  if (sec === null || sec === undefined || !Number.isFinite(sec)) return '';
  sec = Math.max(0, Math.round(sec));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
};

// ------------------------------------------------------------------ 포즈 특징
/** lm: 33개 랜드마크(픽셀 좌표). 반환: 9개 각도(정수, 도) 또는 null */
export function poseFeature(lm, minVis = 0.5) {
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
export const swapSides = (f) => (f ? SWAP.map((i) => f[i]) : f);
export const reflectFeature = (f) => (f ? f.map((a) => (a === null ? null : norm(180 - a))) : f);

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
export function similarity(ref, stu, { allowSwap = true } = {}) {
  if (!ref || !stu) return 0;
  const a = simOne(ref, stu);
  return allowSwap ? Math.max(a, simOne(ref, swapSides(stu))) : a;
}

// ------------------------------------------------------------------ 기준 동작 트랙
export const REF_HZ = 10;
export class RefTrack {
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
export class RefRecorder {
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
export class Judge {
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
export const ENERGY_LEVELS = [1.6, 0.9, 0.4]; // PERFECT, GREAT, GOOD 기준
export class EnergyMeter {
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
export const energyToSim = (e) => (e >= ENERGY_LEVELS[0] ? 0.9 : e >= ENERGY_LEVELS[1] ? 0.75 : e >= ENERGY_LEVELS[2] ? 0.6 : Math.max(0, e / ENERGY_LEVELS[2]) * 0.5);

// ------------------------------------------------------------------ 저장 데이터
export const DANCE_LIMITS = { dances: 40, title: 40, maxFrames: 10 * 60 * 12 }; // 최대 12분
export function sanitizeDance(d) {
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
export function ghostSegments(f, anchor, size) {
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
