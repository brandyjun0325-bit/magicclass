// 나만의 퀴즈: 데이터 모델 · 검증 · CSV/엑셀 붙여넣기 · 공유 코드 (DOM 비의존)
//
// 문제집 Set: { id, title, author, timeLimit, shuffle, createdAt, updatedAt, questions: Question[] }
// 문제 Question: { id, type: 'ox' | 'choice', q, choices: string[], answer: number(0부터), ex }
//   - OX 문제: choices = [], answer 0 = O, 1 = X

export const LIMITS = { sets: 60, questions: 50, q: 120, choice: 40, ex: 160, title: 40, author: 20, minChoices: 2, maxChoices: 4 };
export const TIME_OPTIONS = [0, 10, 15, 20, 30, 45, 60];
export const MODES = {
  finger: { id: 'finger', name: '손가락으로 답하기', emoji: '☝️', input: 'hand', desc: '정답 번호만큼 손가락을 펴고 1초 유지 (OX: 1개=O, 2개=X)' },
  touch: { id: 'touch', name: '손으로 터치하기', emoji: '👆', input: 'hand', desc: '검지 손가락 끝으로 정답 카드를 잠깐 가리키기' },
  body: { id: 'body', name: '몸으로 이동하기', emoji: '🧍', input: 'pose', desc: '정답 칸으로 몸을 이동, 시간이 끝날 때 판정' },
};

export function newId(prefix = 'q') {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);

export function choicesOf(q) {
  return q.type === 'ox' ? ['O', 'X'] : q.choices;
}
export function answerLabel(q, i = q.answer) {
  if (i === null || i === undefined || i < 0) return '-';
  return q.type === 'ox' ? (i === 0 ? 'O' : 'X') : `${i + 1}번 ${q.choices[i] ?? ''}`;
}

/** 문제 하나 검사 → 오류 메시지 목록 (빈 배열이면 정상) */
export function validateQuestion(q) {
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

export function sanitizeQuestion(q) {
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

export function sanitizeQuizSet(s) {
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
export function parseTable(text) {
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
export function tableToQuestions(rows) {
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

export const CSV_HEADER = ['문제', '보기1', '보기2', '보기3', '보기4', '정답(번호 또는 O/X)', '해설'];

export function questionsToCSV(questions) {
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

export const CSV_TEMPLATE_ROWS = [
  { type: 'choice', q: '우리나라의 수도는?', choices: ['부산', '서울', '대구', '광주'], answer: 1, ex: '대한민국의 수도는 서울이에요.' },
  { type: 'ox', q: '고래는 포유류이다.', choices: [], answer: 0, ex: '새끼를 낳고 젖을 먹여요.' },
  { type: 'choice', q: '3 + 4 = ?', choices: ['6', '7'], answer: 1, ex: '' },
];

/** 파일 바이트 → 텍스트 (UTF-8 실패 시 한국어 엑셀 기본 CP949(EUC-KR)로 해석) */
export function decodeBytes(buf) {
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
export function encodeShare(set) {
  const compact = {
    t: set.title, a: set.author, l: set.timeLimit, s: set.shuffle ? 1 : 0,
    q: set.questions.map((q) => [q.type === 'ox' ? 0 : 1, q.q, q.type === 'ox' ? [] : q.choices, q.answer, q.ex || '']),
  };
  return SHARE_PREFIX + b64urlEncode(new TextEncoder().encode(JSON.stringify(compact)));
}
export function decodeShare(code) {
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
export function importAsNew(set) {
  const s = sanitizeQuizSet(set);
  if (!s) return null;
  return { ...s, id: newId('s'), createdAt: Date.now(), updatedAt: Date.now(), questions: s.questions.map((q) => ({ ...q, id: newId('q') })) };
}

// ------------------------------------------------------------------ 기본 예시 문제집
export const SAMPLE_SETS = [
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
