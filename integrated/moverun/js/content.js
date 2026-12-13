// 기본 학습 콘텐츠 (교사 관리 화면에서 수정·추가 가능)
// ※ 아래 문항은 일반 상식·기초 수학 수준으로 새롭게 작성한 예시이며, 특정 교과서 원문이 아닙니다.
import { SAMPLE_SETS, sanitizeQuizSet, LIMITS } from './quiz.js';

export const DEFAULT_CONTENT = {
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
export function generateBubbleItem(gen, wantTarget) {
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
export function sanitizeContent(c) {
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
