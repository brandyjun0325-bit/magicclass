// 로컬 저장소 (브라우저 localStorage, 외부 전송 없음)
import { DEFAULT_CONTENT, sanitizeContent } from './content.js';
import { sanitizeDance, DANCE_LIMITS } from './dance-core.js';

const K = { settings: 'ma.settings', records: 'ma.records', content: 'ma.content', pin: 'ma.pin', profile: 'ma.profile', qstats: 'ma.qstats', dances: 'ma.dances' };
const MAX_RECORDS = 3000;

export const DEFAULT_SETTINGS = {
  difficulty: 'normal', duration: 60, sensitivity: 1, volume: 0.6, danceRate: 1, danceFlip: false,
  mirror: true, showSkeleton: true, cameraOpacity: 0.75, smoothing: 0.55,
  deviceId: '', dwellSelect: true, gpu: true,
};

function read(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
function write(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch { return false; } }

export const store = {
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

export function toCSV(records) {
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
