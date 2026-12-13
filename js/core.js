/* 매직클래스 Core — 상태 저장, 학생/점수/출석/마음 선택자, UI 도우미, 사운드, 꽃가루, 전역 타이머 */
(function () {
  'use strict';

  /* ---------------- 아이콘 ---------------- */
  const P = {
    today: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
    users: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1"/><path d="M16 3.5a4 4 0 0 1 0 7.5M22 21v-1a6 6 0 0 0-4-5.6"/>',
    check: '<path d="M4 12l5 5L20 6"/>',
    heart: '<path d="M12 20.5s-8-4.7-8-11A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 8 3.5c0 6.3-8 11-8 11z"/>',
    book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 21.5A2.5 2.5 0 0 1 6.5 19H20v3H6.5"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/>',
    gift: '<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13M12 8S10.5 3 8 3a2.5 2.5 0 0 0 0 5M12 8s1.5-5 4-5a2.5 2.5 0 0 1 0 5"/>',
    tools: '<path d="M14.7 6.3a4 4 0 0 0 5 5L21 13l-8 8-3-3 8-8z"/><path d="M3 21l6-6M6.5 3.5l4 4-3 3-4-4z"/>',
    apps: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6M12 2v3"/>',
    hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V3.5a1.5 1.5 0 0 1 3 0V11M14 11V5.5a1.5 1.5 0 0 1 3 0V13M17 9.5a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1-7 7h-1a7 7 0 0 1-5.6-2.8L3.3 16a1.6 1.6 0 0 1 2.5-2L8 16"/>',
    groups: '<circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><circle cx="7" cy="17" r="3"/><circle cx="17" cy="17" r="3"/>',
    seat: '<rect x="3" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="3" y="11" width="7" height="5" rx="1.5"/><rect x="14" y="11" width="7" height="5" rx="1.5"/><path d="M8 21h8"/>',
    score: '<rect x="2" y="4" width="20" height="14" rx="3"/><path d="M12 4v14M6.5 9v4M17 9h1.5v4"/><path d="M8 21h8"/>',
    noise: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19.5 5.5a9 9 0 0 1 0 13"/>',
    signal: '<path d="M3 11l15-6v14L3 13z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.3" fill="currentColor"/><circle cx="16" cy="8" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="8" cy="16" r="1.3" fill="currentColor"/><circle cx="16" cy="16" r="1.3" fill="currentColor"/>',
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
    play: '<path d="M7 4.5v15l13-7.5z" fill="currentColor"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
    upload: '<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>',
    print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    screen: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    star: '<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
    cal: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    tablet: '<rect x="4" y="2" width="16" height="20" rx="2.5"/><path d="M11 18h2"/>',
    shuffle: '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    crown: '<path d="M3 7l4 4 5-7 5 7 4-4-2 12H5z"/>',
    note: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    vol: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/>',
    mute: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>',
    eraser: '<path d="M7 21h13M5.5 14.5l8.5-8.5 5 5-8.5 8.5H8z"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-7"/>',
    more: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>'
  };
  const icon = (n, extra) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra || ''}>${P[n] || ''}</svg>`;

  /* ---------------- 유틸 ---------------- */
  const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  const pad = n => String(n).padStart(2, '0');
  const ymd = (d) => { d = d ? new Date(d) : new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const today = () => ymd();
  const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
  const DOW = ['일', '월', '화', '수', '목', '금', '토'];
  const fmtDate = (s, withDow) => { const d = parseYmd(s); return `${d.getMonth() + 1}월 ${d.getDate()}일${withDow ? ` (${DOW[d.getDay()]})` : ''}`; };
  const fmtTime = ts => { const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const ago = ts => {
    const s = (Date.now() - ts) / 1000;
    if (s < 60) return '방금'; if (s < 3600) return Math.floor(s / 60) + '분 전';
    if (s < 86400) return Math.floor(s / 3600) + '시간 전'; if (s < 86400 * 7) return Math.floor(s / 86400) + '일 전';
    return fmtDate(ymd(ts));
  };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sum = a => a.reduce((x, y) => x + y, 0);

  /* ---------------- 이벤트 버스 ---------------- */
  const bus = {
    h: {},
    on(ev, fn) { (this.h[ev] = this.h[ev] || []).push(fn); return () => { this.h[ev] = this.h[ev].filter(f => f !== fn); }; },
    emit(ev, d) { (this.h[ev] || []).slice().forEach(f => { try { f(d); } catch (e) { console.error(e); } }); }
  };

  /* ---------------- 저장소 ---------------- */
  const KEY = 'magicclass-plus:v1';
  let mem = null;
  const LS = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  };
  const DEFAULT_REASONS = {
    plus: [['발표 참여', 1, '🙋'], ['친구 도움', 2, '🤝'], ['바른 자세', 1, '🧘'], ['과제 성실', 2, '📚'], ['정리 정돈', 1, '🧹'], ['배려·양보', 2, '💛'], ['도전 정신', 2, '🔥'], ['1인1역 완수', 1, '✅']],
    minus: [['수업 방해', 1, '🔔'], ['준비물 미흡', 1, '🎒'], ['약속 어김', 1, '⏰'], ['정리 안 함', 1, '🧺']]
  };
  const DEFAULT_SHOP = [
    { id: 's1', icon: '🪑', name: '자리 선택권', cost: 30, desc: '다음 자리 바꾸기 때 원하는 자리' },
    { id: 's2', icon: '🍱', name: '급식 먼저 먹기', cost: 15, desc: '하루 동안 급식 줄 맨 앞' },
    { id: 's3', icon: '🎵', name: '쉬는 시간 음악 신청', cost: 10, desc: '쉬는 시간에 듣고 싶은 노래 1곡' },
    { id: 's4', icon: '📝', name: '숙제 1회 패스', cost: 40, desc: '원하는 숙제 하나 면제' },
    { id: 's5', icon: '👑', name: '오늘의 선생님 도우미', cost: 20, desc: '하루 동안 선생님 보조' },
    { id: 's6', icon: '🖍️', name: '칠판 낙서 5분', cost: 12, desc: '쉬는 시간 칠판 자유 그리기' }
  ];
  const DEFAULT_APPS = [
    { id: 'voicecanvas', name: 'VoiceCanvas AI', short: 'AI 음성', icon: '🎙️', color: '#7c3aed', url: 'integrated/voicecanvas.html', desc: '글을 AI 음성·말하는 사진·아바타 영상으로', tags: '알림장 읽어주기 · 동화 녹음', handoff: 'voice', builtIn: true },
    { id: 'quiz', name: '퀴즈 탐험대', short: '퀴즈 탐험대', icon: '🗺️', color: '#0ea5e9', url: 'https://quiz-explorer-class.vercel.app/', desc: '반 친구들과 같은 맵에서 동시에 푸는 퀴즈 게임', tags: '복습 · 형성평가', handoff: 'roster' },
    { id: 'sports', name: '파티 운동회', short: '파티 운동회', icon: '🏅', color: '#f97316', url: 'https://party-sports-day.onrender.com/', desc: '모둠 대항 미니 게임 운동회', tags: '모둠 활동 · 체육', handoff: 'groups' },
    { id: 'rap', name: 'AI 어린이 DJ 랩 스튜디오', short: '랩 스튜디오', icon: '🎧', color: '#ec4899', url: 'https://kids-ai-dj-rap-studio-gemini.vercel.app/', desc: '주제를 넣으면 랩 가사를 만들어 함께 불러요', tags: '개념 암기 · 음악', handoff: 'topic' },
    { id: 'kumbit', name: '꿈빛 3D 게임 스튜디오', short: '3D 게임', icon: '🧱', color: '#16a34a', url: 'https://kumbit-3d-classroom.vercel.app/', desc: 'AI 코딩으로 3D 게임을 만들고 같이 플레이', tags: '창체 · 코딩', handoff: 'roster' },
    { id: 'gas', name: '학급 웹앱 (구글)', short: '학급 웹앱', icon: '📋', color: '#0f9d58', url: 'https://script.google.com/macros/u/1/s/AKfycbxwWTOJojN3HwsRTZ7s-cdBklQhcRFLc4b_sgZwculfT98EByQzKFnzCvOd_48FiZWxRA/exec', desc: '구글 Apps Script로 만든 학급 프로그램', tags: '이름·설명은 설정에서 바꿀 수 있어요', handoff: 'roster' },
    { id: 'classon', name: '클래스온', short: '클래스온', icon: '🏫', color: '#ff5c8a', url: 'https://classon-eight.vercel.app/', desc: '학생 참여 · 실시간 퀴즈 · 수업 기록', tags: '쌤툴 연계', handoff: 'none' }
  ];
  const DEFAULT_TT = {
    periods: [['1교시', '09:00', '09:40'], ['2교시', '09:50', '10:30'], ['3교시', '10:50', '11:30'], ['4교시', '11:40', '12:20'], ['점심', '12:20', '13:10'], ['5교시', '13:10', '13:50'], ['6교시', '14:00', '14:40']],
    days: { 1: ['국어', '수학', '사회', '체육', '', '음악', ''], 2: ['수학', '국어', '과학', '영어', '', '미술', '미술'], 3: ['국어', '사회', '수학', '창체', '', '', ''], 4: ['과학', '과학', '국어', '수학', '', '체육', '실과'], 5: ['영어', '국어', '도덕', '수학', '', '창체', ''] },
    apps: {}, topics: {}
  };
  function blank() {
    return {
      v: 1, sample: false,
      cls: { name: '우리 반', teacher: '', school: '', grade: '', pin: '0000', goal: { target: 300, reward: '교실 영화의 날', start: Date.now() } },
      students: [], points: [], buys: [], shop: DEFAULT_SHOP.map(x => ({ ...x })),
      reasons: JSON.parse(JSON.stringify(DEFAULT_REASONS)),
      att: {}, diary: [], subjects: [{ id: 'k', name: '국어' }, { id: 'm', name: '수학' }], tasks: [], taskSt: {}, subs: [], subSt: {},
      counsel: [], lessons: [], notice: { date: today(), text: '' },
      timetable: JSON.parse(JSON.stringify(DEFAULT_TT)), apps: DEFAULT_APPS.map(x => ({ ...x })),
      seats: { rows: 4, cols: 6, pair: true, map: null, off: [], sep: [], prev: {} },
      groups: { list: [], ts: 0 }, teams: [], picks: {},
      settings: { sound: true, volume: 0.6, diaryPoint: 1, kioskShowPoints: true, goalBonusQuiet: 5 }
    };
  }
  const State = {
    get() {
      if (mem) return mem;
      const raw = LS.get(KEY);
      if (raw) { try { mem = Object.assign(blank(), JSON.parse(raw)); } catch (e) { mem = null; } }
      if (!mem) { mem = window.MC_SAMPLE ? window.MC_SAMPLE(blank()) : blank(); State.save(true); }
      // 누락 필드 보정 (버전 업그레이드 대비)
      const b = blank();
      Object.keys(b).forEach(k => { if (mem[k] === undefined) mem[k] = b[k]; });
      DEFAULT_APPS.forEach(a => { if (!mem.apps.find(x => x.id === a.id) && !(mem.removedApps || []).includes(a.id)) mem.apps.push({ ...a }); });
      return mem;
    },
    save(silent) {
      const ok = LS.set(KEY, JSON.stringify(mem));
      if (!ok && !silent) UI.toast('브라우저 저장 공간에 저장하지 못했어요. 백업을 권장해요.');
      if (!silent) bus.emit('change');
    },
    replace(obj) { mem = Object.assign(blank(), obj); State.save(); },
    /** 다른 화면(원본 매직클래스 등)이 저장소를 바꿨을 때 다시 읽기 */
    reload() { const raw = LS.get(KEY); if (!raw || raw === JSON.stringify(mem)) return false; mem = null; State.get(); bus.emit('change'); return true; },
    KEY,
    reset() { mem = blank(); State.save(); },
    blank
  };
  const S = () => State.get();

  /* ---------------- 학생·점수·출석·마음 선택자 ---------------- */
  const MOODS = [
    { v: 5, e: '😄', t: '최고예요', c: '#12b886' },
    { v: 4, e: '🙂', t: '좋아요', c: '#3b82f6' },
    { v: 3, e: '😐', t: '그저 그래요', c: '#94a3b8' },
    { v: 2, e: '😟', t: '속상해요', c: '#f59f00' },
    { v: 1, e: '😢', t: '힘들어요', c: '#ff5a5f' }
  ];
  const moodOf = v => MOODS.find(m => m.v === v);
  const EMOS = {
    good: ['기쁜', '신나는', '뿌듯한', '설레는', '편안한', '고마운', '자랑스러운', '재미있는'],
    hard: ['피곤한', '지루한', '걱정되는', '긴장되는', '서운한', '화나는', '슬픈', '외로운', '억울한', '무서운', '창피한', '답답한']
  };
  const LEVELS = [[0, '씨앗', '🌱'], [15, '새싹', '🌿'], [40, '잎새', '🍀'], [80, '꽃봉오리', '🌷'], [140, '꽃', '🌸'], [220, '나무', '🌳'], [320, '숲', '🏞️']];
  const Class = {
    students() { return S().students.slice().sort((a, b) => a.no - b.no); },
    byId(id) { return S().students.find(s => s.id === id); },
    name(id) { const s = Class.byId(id); return s ? s.name : '(삭제된 학생)'; },
    earned(sid) { let t = 0; for (const p of S().points) if (p.sid === sid) t += p.amt; return t; },
    spent(sid) { let t = 0; for (const b of S().buys) if (b.sid === sid && b.status !== 'rejected') t += b.cost; return t; },
    wallet(sid) { return Class.earned(sid) - Class.spent(sid); },
    level(sid) {
      const pos = sum(S().points.filter(p => p.sid === sid && p.amt > 0).map(p => p.amt));
      let i = 0; LEVELS.forEach((l, k) => { if (pos >= l[0]) i = k; });
      const next = LEVELS[i + 1];
      return { name: LEVELS[i][1], icon: LEVELS[i][2], n: i + 1, pos, next: next ? next[0] : null, prog: next ? (pos - LEVELS[i][0]) / (next[0] - LEVELS[i][0]) : 1 };
    },
    award(sids, amt, reason, src) {
      const ts = Date.now();
      [].concat(sids).forEach(sid => S().points.push({ id: uid(), sid, amt, reason, src: src || 'manual', ts }));
      State.save();
      bus.emit('points', { sids: [].concat(sids), amt, reason });
    },
    classBonus(amt, reason) { S().points.push({ id: uid(), sid: null, amt, reason, src: 'class', ts: Date.now() }); State.save(); bus.emit('points', { sids: [], amt, reason }); },
    goal() {
      const g = S().cls.goal;
      const got = sum(S().points.filter(p => p.ts >= g.start && p.amt > 0).map(p => p.amt));
      return { ...g, got, pct: g.target ? clamp(got / g.target, 0, 1) : 0 };
    },
    attOf(date, sid) { const d = S().att[date]; return (d && d[sid] && d[sid].st) || 'present'; },
    present(date) { date = date || today(); return Class.students().filter(s => Class.attOf(date, s.id) !== 'absent'); },
    diaryOf(sid, date) { return S().diary.find(d => d.sid === sid && d.date === date); },
    diaries(sid) { return S().diary.filter(d => d.sid === sid).sort((a, b) => b.ts - a.ts); },
    /** 마음 돌봄이 필요한 학생 목록 + 이유 */
    careList() {
      const t = today(), out = [];
      Class.students().forEach(s => {
        const ds = Class.diaries(s.id);
        const td = ds.find(d => d.date === t);
        const reasons = [];
        if (td && td.help && !td.reply) reasons.push({ lv: 3, txt: '선생님께 이야기하고 싶어 해요' });
        if (td && td.mood <= 1) reasons.push({ lv: 2, txt: '오늘 많이 힘들다고 했어요' });
        const last3 = ds.slice(0, 3);
        if (last3.length >= 2 && last3.filter(d => d.mood <= 2).length >= 2 && !(td && td.mood <= 1)) reasons.push({ lv: 2, txt: `최근 ${last3.length}번 중 ${last3.filter(d => d.mood <= 2).length}번 마음이 무거웠어요` });
        const lastDate = ds[0] && ds[0].date;
        if (ds.length && lastDate <= addDays(t, -4) && Class.attOf(t, s.id) !== 'absent') reasons.push({ lv: 1, txt: '4일 넘게 마음 체크를 안 했어요' });
        if (reasons.length) out.push({ s, reasons, lv: Math.max(...reasons.map(r => r.lv)), td });
      });
      return out.sort((a, b) => b.lv - a.lv);
    },
    log(type, text, sid) { S().lessons.unshift({ id: uid(), type, text, sid: sid || null, ts: Date.now(), date: today() }); S().lessons = S().lessons.slice(0, 400); },
    /** 주말·빈 날이면 다음 수업일 시간표를 미리 보여 줌 */
    nextSchoolDay() { const tt = S().timetable; for (let k = 0; k < 7; k++) { const d = addDays(today(), k); const r = tt.days[parseYmd(d).getDay()] || []; if (r.some(Boolean)) return d; } return today(); },
    period(date) {
      const tt = S().timetable; const d = date ? parseYmd(date) : new Date();
      const row = tt.days[d.getDay()] || [];
      const now = pad(d.getHours()) + ':' + pad(d.getMinutes());
      return tt.periods.map((p, i) => ({ i, label: p[0], start: p[1], end: p[2], subj: row[i] || '', app: tt.apps[d.getDay() + '-' + i] || '', topic: tt.topics[ymd(d) + '-' + i] || '', now: !date && now >= p[1] && now < p[2] }));
    }
  };

  /* ---------------- UI 도우미 ---------------- */
  const UI = {
    el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; },
    esc, icon,
    toast(msg, ms) {
      let w = document.querySelector('.toasts');
      if (!w) { w = UI.el('<div class="toasts" role="status"></div>'); document.body.appendChild(w); }
      const t = UI.el(`<div class="toast">${esc(msg)}</div>`); w.appendChild(t);
      setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, ms || 2200);
    },
    modal(o) {
      return new Promise(resolve => {
        const back = UI.el(`<div class="modal-back"><div class="modal ${o.wide ? 'wide' : ''}" role="dialog" aria-modal="true">${o.title ? `<h3>${esc(o.title)}</h3>` : ''}${o.sub ? `<p class="msub">${esc(o.sub)}</p>` : ''}<div class="mb"></div><div class="foot"></div></div></div>`);
        const body = back.querySelector('.mb');
        if (typeof o.body === 'string') body.innerHTML = o.body; else if (o.body) body.appendChild(o.body);
        const foot = back.querySelector('.foot');
        let done = false;
        const close = v => { if (done) return; done = true; back.remove(); document.removeEventListener('keydown', key, true); resolve(v); };
        (o.buttons || [{ label: '확인', value: true }]).forEach(b => {
          const btn = UI.el(`<button class="btn ${b.cls || ''}">${esc(b.label)}</button>`);
          btn.onclick = async () => { if (b.onClick) { const r = await b.onClick(body, close); if (r === false) return; } close(b.value); };
          foot.appendChild(btn);
        });
        if (o.buttons && !o.buttons.length) foot.remove();
        const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(undefined); } };
        document.addEventListener('keydown', key, true);
        back.addEventListener('mousedown', e => { if (e.target === back && !o.persistent) close(undefined); });
        document.body.appendChild(back);
        if (o.onOpen) o.onOpen(body, close);
        const f = body.querySelector('input:not([type=checkbox]):not([type=range]),textarea'); if (f && o.autofocus !== false) setTimeout(() => f.focus(), 60);
      });
    },
    confirm(title, sub, ok, cls) { return UI.modal({ title, sub, buttons: [{ label: '취소', cls: 'ghost', value: false }, { label: ok || '확인', cls: cls || 'coral', value: true }] }); },
    prompt(title, def, sub, multiline) {
      let val = null;
      const body = multiline ? `<textarea class="textarea" id="__p">${esc(def || '')}</textarea>` : `<input class="input" id="__p" value="${esc(def || '')}">`;
      return UI.modal({
        title, sub, body,
        onOpen: (b, close) => { const i = b.querySelector('#__p'); if (!multiline) i.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { val = i.value; close('__ok'); } }; },
        buttons: [{ label: '취소', cls: 'ghost', value: null }, { label: '확인', onClick: b => { val = b.querySelector('#__p').value; }, value: '__ok' }]
      }).then(v => v === '__ok' ? val : null);
    },
    reveal(label, big, o) {
      o = o || {};
      const back = UI.el(`<div class="reveal-back"><div class="reveal-card"><div class="lbl">${esc(label)}</div><div class="big" style="${o.color ? 'color:' + o.color : ''}">${esc(big)}</div>${o.sub ? `<div class="muted">${esc(o.sub)}</div>` : ''}<div class="acts"></div><div class="muted small" style="margin-top:12px">화면을 누르면 닫혀요</div></div></div>`);
      const close = () => { back.remove(); document.removeEventListener('keydown', k, true); };
      const k = e => { if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); e.stopPropagation(); close(); } };
      back.onclick = e => { if (!e.target.closest('.acts')) close(); };
      (o.actions || []).forEach(a => { const b = UI.el(`<button class="btn ${a.cls || ''}">${a.icon ? icon(a.icon) : ''}${esc(a.label)}</button>`); b.onclick = () => { a.onClick(); close(); }; back.querySelector('.acts').appendChild(b); });
      setTimeout(() => document.addEventListener('keydown', k, true), 300);
      document.body.appendChild(back);
      if (o.confetti !== false) Confetti.burst();
      return close;
    },
    seg(options, value, onChange) {
      const w = UI.el('<div class="seg" role="tablist"></div>');
      options.forEach(o => {
        const b = UI.el(`<button type="button" data-v="${esc(o.value)}" class="${String(o.value) === String(value) ? 'on' : ''}">${o.icon ? icon(o.icon) : ''}${esc(o.label)}</button>`);
        b.onclick = () => { w.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); w.value = o.value; onChange && onChange(o.value); };
        w.appendChild(b);
      });
      w.value = value; return w;
    },
    switchEl(label, checked, onChange) {
      const w = UI.el(`<label class="switch"><input type="checkbox" ${checked ? 'checked' : ''}><span class="track"></span><span>${esc(label)}</span></label>`);
      w.querySelector('input').onchange = e => onChange && onChange(e.target.checked);
      return w;
    },
    download(filename, data, mime) {
      try {
        const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'text/plain;charset=utf-8' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
        document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
      } catch (e) { UI.toast('파일 저장이 막혀 있어요. 복사 버튼을 이용하세요.'); }
    },
    async copy(text, msg) {
      try { await navigator.clipboard.writeText(text); UI.toast(msg || '복사했어요'); return true; }
      catch (e) {
        const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
        let ok = false; try { ok = document.execCommand('copy'); } catch (x) { }
        t.remove(); UI.toast(ok ? (msg || '복사했어요') : '복사하지 못했어요'); return ok;
      }
    },
    pickFile(accept) { return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept || ''; i.onchange = () => res(i.files[0] || null); i.click(); }); },
    readText(f) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsText(f, 'utf-8'); }); },
    /** 학생 다중 선택 모달 */
    pickStudents(title, preset, sub) {
      const sel = new Set(preset || []);
      const st = Class.students();
      const body = UI.el(`<div class="col"><div class="row"><button class="btn sm ghost" data-a="all">전체 선택</button><button class="btn sm ghost" data-a="none">선택 해제</button><button class="btn sm ghost" data-a="present">출석생만</button><span class="grow"></span><span class="small muted" id="cnt"></span></div><div class="chips"></div></div>`);
      const chips = body.querySelector('.chips');
      const draw = () => { chips.innerHTML = st.map(s => `<button class="chip ${sel.has(s.id) ? 'on' : ''}" data-id="${s.id}">${s.no}. ${esc(s.name)}</button>`).join(''); body.querySelector('#cnt').textContent = sel.size + '명 선택'; };
      draw();
      chips.onclick = e => { const c = e.target.closest('[data-id]'); if (!c) return; sel.has(c.dataset.id) ? sel.delete(c.dataset.id) : sel.add(c.dataset.id); draw(); };
      body.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { sel.clear(); if (b.dataset.a === 'all') st.forEach(s => sel.add(s.id)); if (b.dataset.a === 'present') Class.present().forEach(s => sel.add(s.id)); draw(); });
      return UI.modal({ title, sub, body, wide: true, buttons: [{ label: '취소', cls: 'ghost', value: null }, { label: '선택 완료', value: 'ok' }] }).then(v => v === 'ok' ? [...sel] : null);
    },
    /** 점수 주기 모달: 사유 프리셋 + 직접 입력 */
    awardDialog(sids, opt) {
      opt = opt || {};
      const R = S().reasons;
      const names = sids.length === 1 ? Class.name(sids[0]) : `${Class.name(sids[0])} 외 ${sids.length - 1}명`;
      const body = UI.el(`<div class="col" style="gap:14px">
        <div class="seg" id="aw-mode"><button class="on" data-m="plus">${icon('spark')}칭찬</button><button data-m="minus">${icon('bolt')}노력해요</button></div>
        <div class="reason-grid" id="aw-list"></div>
        <div class="row"><input class="input grow" id="aw-reason" placeholder="직접 입력 (예: 모둠 토의 리더)" style="flex:1 1 200px"><input class="input" id="aw-amt" type="number" min="1" max="50" value="1" style="width:84px"><button class="btn gold" id="aw-go">주기</button></div></div>`);
      let mode = opt.mode || 'plus';
      const list = body.querySelector('#aw-list');
      const draw = () => {
        body.querySelectorAll('#aw-mode button').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
        list.innerHTML = R[mode].map((r, i) => `<button class="reason ${mode}" data-i="${i}"><span>${r[2] || ''}</span>${esc(r[0])}<span class="v">${mode === 'plus' ? '+' : '−'}${r[1]}</span></button>`).join('');
      };
      draw();
      body.querySelector('#aw-mode').onclick = e => { const b = e.target.closest('[data-m]'); if (b) { mode = b.dataset.m; draw(); } };
      return UI.modal({
        title: `${names}에게 점수 주기`, sub: '사유를 누르면 바로 반영돼요. 모든 기록은 학생 리포트에 남아요.', body, wide: true, buttons: [{ label: '닫기', cls: 'ghost' }],
        onOpen: (b, close) => {
          list.onclick = e => { const x = e.target.closest('[data-i]'); if (!x) return; const r = R[mode][+x.dataset.i]; give(r[0], r[1]); close(true); };
          b.querySelector('#aw-go').onclick = () => { const r = b.querySelector('#aw-reason').value.trim() || (mode === 'plus' ? '칭찬' : '노력 필요'); const a = clamp(parseInt(b.querySelector('#aw-amt').value) || 1, 1, 50); give(r, a); close(true); };
        }
      });
      function give(reason, a) {
        const amt = mode === 'plus' ? a : -a;
        Class.award(sids, amt, reason, opt.src || 'manual');
        Sound.play(amt > 0 ? 'coin' : 'boing');
        UI.toast(`${names} ${amt > 0 ? '+' : ''}${amt} · ${reason}`);
      }
    }
  };

  /* ---------------- 사운드 (Web Audio 합성음) ---------------- */
  const Sound = {
    ctx: null, master: null,
    ensure() {
      if (!this.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination); }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => { });
      this.master.gain.value = S().settings.volume; return this.ctx;
    },
    tone(f, d, o) {
      o = o || {}; const c = this.ensure(); if (!c) return;
      const t = c.currentTime + (o.at || 0), osc = c.createOscillator(), g = c.createGain();
      osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t); if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol || 0.25, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      osc.connect(g); g.connect(this.master); osc.start(t); osc.stop(t + d + 0.05);
    },
    noise(d, o) {
      o = o || {}; const c = this.ensure(); if (!c) return;
      const t = c.currentTime + (o.at || 0), len = Math.max(1, Math.floor(c.sampleRate * d)), buf = c.createBuffer(1, len, c.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource(); src.buffer = buf; const f = c.createBiquadFilter(); f.type = o.filter || 'bandpass'; f.frequency.value = o.freq || 1500;
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol || 0.2, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      src.connect(f); f.connect(g); g.connect(this.master); src.start(t); src.stop(t + d + 0.05);
    },
    play(n) { if (!S().settings.sound) return; const f = this.fx[n]; if (f) try { f.call(this); } catch (e) { } },
    fx: {
      click() { this.tone(900, 0.04, { type: 'triangle', vol: 0.12 }); },
      pop() { this.tone(500, 0.12, { to: 1200, vol: 0.22 }); },
      coin() { this.tone(988, 0.08, { type: 'square', vol: 0.09 }); this.tone(1319, 0.35, { type: 'square', vol: 0.09, at: 0.08 }); },
      boing() { this.tone(180, 0.5, { to: 600, vol: 0.25 }); },
      tada() { this.tone(523, 0.12, { type: 'triangle', vol: 0.25 }); [523, 659, 784, 1046].forEach(f => this.tone(f, 1, { type: 'triangle', vol: 0.15, at: 0.14 })); },
      drum() { for (let i = 0; i < 36; i++) this.noise(0.06, { at: i * 0.04, filter: 'lowpass', freq: 900, vol: 0.06 + i * 0.006 }); },
      alarm() { for (let i = 0; i < 4; i++) this.tone(1046, 0.12, { type: 'square', vol: 0.16, at: i * 0.22 }); },
      chime() { [1046.5, 1318.5, 1568, 2093].forEach((f, i) => this.tone(f, 1, { vol: 0.2, at: i * 0.16 })); },
      dingdong() { [784, 659, 523, 784].forEach((f, i) => this.tone(f, 0.9, { vol: 0.25, at: i * 0.45 })); },
      quiet() { this.tone(1200, 1.6, { vol: 0.18 }); this.tone(1800, 1.6, { vol: 0.07 }); },
      levelup() { [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.18, { type: 'square', vol: 0.08, at: i * 0.08 })); },
      dice() { for (let i = 0; i < 8; i++) this.noise(0.03, { at: i * 0.05 + Math.random() * 0.03, freq: 3000, vol: 0.22 }); },
      clap() { for (let i = 0; i < 90; i++) this.noise(0.05, { at: Math.random() * 1.8, freq: 1500 + Math.random() * 2500, vol: 0.1 + Math.random() * 0.12 }); }
    }
  };

  /* ---------------- 꽃가루 ---------------- */
  const Confetti = {
    c: null, parts: [], raf: 0,
    burst(n) {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (!this.c) { this.c = document.createElement('canvas'); this.c.id = 'confetti'; document.body.appendChild(this.c); }
      const c = this.c; c.width = innerWidth; c.height = innerHeight;
      const col = ['#f5b400', '#12b886', '#ff5a5f', '#3b82f6', '#8b5cf6', '#ff8a3d'];
      for (let i = 0; i < (n || 140); i++) { const L = i % 2 === 0; this.parts.push({ x: L ? 0 : c.width, y: c.height * .7, vx: (L ? 1 : -1) * (6 + Math.random() * 12), vy: -(10 + Math.random() * 16), r: 4 + Math.random() * 5, col: col[i % 6], rot: Math.random() * 6, vr: (Math.random() - .5) * .4, life: 0 }); }
      if (!this.raf) this.loop();
    },
    loop() {
      const c = this.c, x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
      this.parts.forEach(p => { p.vy += .38; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life++; x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.fillStyle = p.col; x.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); x.restore(); });
      this.parts = this.parts.filter(p => p.y < c.height + 40 && p.life < 400);
      if (this.parts.length) this.raf = requestAnimationFrame(() => this.loop()); else { this.raf = 0; x.clearRect(0, 0, c.width, c.height); }
    }
  };

  /* ---------------- 전역 타이머 ---------------- */
  const Timer = {
    s: { duration: 5 * 60000, remaining: 5 * 60000, running: false, endAt: 0, finished: false, label: '' },
    iv: null,
    get() { this.sync(); return this.s; },
    sync() { const s = this.s; if (!s.running) return; s.remaining = Math.max(0, s.endAt - Date.now()); if (s.remaining <= 0) { s.running = false; s.finished = true; this.finish(); } },
    loop() { clearInterval(this.iv); this.iv = setInterval(() => { this.sync(); bus.emit('timer', this.s); if (!this.s.running) { clearInterval(this.iv); this.iv = null; } }, 200); },
    set(ms, label) { const s = this.s; s.duration = s.remaining = clamp(ms, 0, 3 * 3600000); s.finished = false; s.label = label || ''; if (s.running) s.endAt = Date.now() + ms; bus.emit('timer', s); },
    add(ms) { const s = this.s; this.sync(); if (s.running) { s.endAt += ms; s.remaining = s.endAt - Date.now(); s.duration = Math.max(s.duration, s.remaining); } else { s.remaining = clamp(s.remaining + ms, 0, 3 * 3600000); s.duration = Math.max(s.duration, s.remaining); s.finished = false; } bus.emit('timer', s); },
    start() { const s = this.s; if (s.running) return; if (s.remaining <= 0) s.remaining = s.duration; if (s.remaining <= 0) return; s.endAt = Date.now() + s.remaining; s.running = true; s.finished = false; this.loop(); bus.emit('timer', s); },
    pause() { this.sync(); this.s.running = false; bus.emit('timer', this.s); },
    toggle() { this.s.running ? this.pause() : this.start(); },
    reset() { const s = this.s; s.running = false; s.finished = false; s.remaining = s.duration; bus.emit('timer', s); },
    active() { const s = this.get(); return s.running || s.finished || (s.remaining > 0 && s.remaining < s.duration); },
    finish() { bus.emit('timer:done', this.s); let n = 0; const ring = () => { if (n++ >= 3) return clearInterval(this.al); Sound.play('alarm'); }; ring(); this.al = setInterval(ring, 1100); }
  };
  const fmtMs = ms => { const t = Math.ceil(ms / 1000), m = Math.floor(t / 60), s = t % 60; return m >= 60 ? `${Math.floor(m / 60)}:${pad(m % 60)}:${pad(s)}` : `${pad(m)}:${pad(s)}`; };

  function hotkeyOk(e) {
    const t = e.target, tag = (t.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable) return false;
    if (document.querySelector('.modal-back,.reveal-back')) return false;
    return !(e.ctrlKey || e.metaKey || e.altKey);
  }

  window.MC = { icon, uid, ymd, today, parseYmd, addDays, fmtDate, fmtTime, ago, esc, shuffle, pick, clamp, sum, pad, DOW, bus, State, S, Class, MOODS, moodOf, EMOS, LEVELS, UI, Sound, Confetti, Timer, fmtMs, hotkeyOk, views: {} };
})();
