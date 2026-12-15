/* 통합 엔진 — 모든 프로그램의 자료·결과를 한곳에 모으고 서로 잇기
   - CLASS·OS(메인) ↔ 매직클래스+: 학생·출결·상담·세컨드 브레인 노트 ↔ 자료창고 (3-way 병합)
   - 자동 가져오기: 원본 매직클래스(완전 학습·매직톡), 교육과정 나침반 바구니·프로젝트, 무브런 문항별 정답률
   - 세컨드 브레인 지도(graph)와 결과함(feed)에 쓸 데이터 만들기 */
(function () {
  'use strict';
  const { S, State, Class, uid, today, ymd } = MC;
  const Lib = MC.Lib;
  const OSH = 'magicclass-plus:os-shadow';
  const J = v => v === undefined ? '∅' : JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, kk) => (o[kk] = x[kk], o), {}) : x);
  const rd = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const merge3 = (base, a, b) => { const out = {}; new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => { const ja = J(a[k]), jb = J(b[k]), jo = J(base[k]); const v = ja === jb ? a[k] : ja !== jo ? a[k] : b[k]; if (v !== undefined) out[k] = v; }); return out; };
  const K2E = { 출석: 'present', 지각: 'late', 조퇴: 'early', 결석: 'absent' }, E2K = { present: '출석', late: '지각', early: '조퇴', absent: '결석' };
  const CATMAP = { quiz: 'eval', lesson: 'lesson', topics: 'lesson', prompt: 'lesson', words: 'lesson', text: 'lesson', note: 'etc', table: 'etc', stdset: 'lesson' };
  const stamp = () => { const d = new Date(); return `${ymd(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

  /* ================= CLASS·OS ↔ 매직클래스+ ================= */
  function osMaps(O) {
    const m = { att: {}, cns: {}, note: {} };
    Object.entries(O.att || {}).forEach(([d, day]) => Object.entries(day || {}).forEach(([sid, v]) => { const st = K2E[v && v.st] || 'present'; if (st !== 'present' || (v.memo || '')) m.att[d + '|' + sid] = { st, memo: v.memo || '' }; }));
    (O.counsel || []).forEach(c => { m.cns[c.id] = { sid: c.sid || '', date: c.date || '', title: c.topic || '', content: c.body || '', action: c.follow || '', kind: c.type || '학생' }; });
    (O.notes || []).forEach(n => { if (n.mcid) m.note[n.mcid] = { title: n.title || '', body: n.body || '', tags: (n.tags || []).filter(t => t !== '매직클래스'), cat: n.cat }; });
    return m;
  }
  function mcMaps(st) {
    const m = { att: {}, cns: {}, note: {} };
    Object.entries(st.att || {}).forEach(([d, day]) => Object.entries(day || {}).forEach(([sid, v]) => { const s = v.st || 'present'; if (s !== 'present' || (v.memo || '')) m.att[d + '|' + sid] = { st: s, memo: v.memo || '' }; }));
    (st.counsel || []).forEach(c => { m.cns[c.id] = { sid: c.sid || '', date: c.date || '', title: c.title || '', content: c.content || '', action: c.action || '', kind: c.kind || '학생' }; });
    (st.lib || []).forEach(x => { m.note[x.id] = { title: x.title, body: Lib.toText(x, 6000), tags: (x.tags || []).slice(0, 8), cat: CATMAP[x.type] || 'etc' }; });
    return m;
  }
  /** O: CLASS·OS의 S. 바뀌면 {mc, os} */
  function syncOS(O) {
    const st = S(); let mc = false, os = false;
    // 1) 학생: 매직클래스+ 명단을 따름 (CLASS·OS의 보호자 연락처·태그는 지킴)
    const roster = Class.students();
    const byNo = new Map((O.students || []).map(s => [+s.no, s])), byId = new Map((O.students || []).map(s => [s.id, s]));
    if (!O.mcLinked && roster.length) {
      // 처음 한 번: 예전 학생 id(s1…)를 같은 번호의 학생 id로 바꿔 기록이 이어지게
      const remap = {}; (O.students || []).forEach(s => { const r = roster.find(x => +x.no === +s.no); if (r) remap[s.id] = r.id; });
      const fix = sid => remap[sid] || sid;
      Object.values(O.att || {}).forEach(day => Object.keys(day).forEach(sid => { if (remap[sid] && remap[sid] !== sid) { day[remap[sid]] = day[sid]; delete day[sid]; } }));
      (O.counsel || []).forEach(c => c.sid = fix(c.sid));
      if (O.scores) Object.values(O.scores).forEach(sc => { if (sc && typeof sc === 'object') Object.keys(sc).forEach(sid => { if (remap[sid] && remap[sid] !== sid) { sc[remap[sid]] = sc[sid]; delete sc[sid]; } }); });
      if (O.scores) Object.keys(O.scores).forEach(sid => { if (remap[sid] && remap[sid] !== sid) { O.scores[remap[sid]] = O.scores[sid]; delete O.scores[sid]; } });
      if (Array.isArray(O.seats)) O.seats = O.seats.map(fix);
      // 데모 출결·상담 기록은 매직클래스+와 겹치지 않게 비움 (처음 연결할 때만)
      O.att = {}; O.counsel = [];
      O.mcLinked = true; os = true;
    }
    const nextStu = roster.map(s => { const o = byId.get(s.id) || byNo.get(+s.no) || {}; return { id: s.id, no: s.no, name: s.name, parent: o.parent || '', tags: o.tags || [], note: o.note || s.memo || '' }; });
    if (J(nextStu.map(s => [s.id, s.no, s.name])) !== J((O.students || []).map(s => [s.id, s.no, s.name]))) { O.students = nextStu; os = true; }
    if (O.scores) roster.forEach(s => { O.scores[s.id] = O.scores[s.id] || {}; });
    // 2) 출결·상담·노트: 3-way
    const A = osMaps(O), B = mcMaps(st), base = rd(OSH, {}) || {};
    const R = { att: merge3(base.att || {}, A.att, B.att), cns: merge3(base.cns || {}, A.cns, B.cns), note: merge3(base.note || {}, A.note, B.note) };
    // → 매직클래스+
    const keys = c => [...new Set([...Object.keys(R[c]), ...Object.keys(B[c])])].filter(k => J(R[c][k]) !== J(B[c][k]));
    keys('att').forEach(k => { const [d, sid] = k.split('|'), r = R.att[k]; st.att[d] = st.att[d] || {}; const old = st.att[d][sid] || {}; if (!r) delete st.att[d][sid]; else st.att[d][sid] = Object.assign({}, old, { st: r.st, memo: r.memo }); mc = true; });
    keys('cns').forEach(id => { const r = R.cns[id], i = st.counsel.findIndex(c => c.id === id); mc = true; if (!r) { if (i >= 0) st.counsel.splice(i, 1); return; } const v = { sid: r.sid, date: r.date, title: r.title, content: r.content, action: r.action, kind: r.kind }; if (i >= 0) Object.assign(st.counsel[i], v); else st.counsel.unshift(Object.assign({ id, ts: Date.now(), by: '담임', done: false }, v)); });
    keys('note').forEach(id => {
      const r = R.note[id], x = Lib.get(id); mc = true;
      if (!r) { if (x && x.src === 'classos') { st.lib = st.lib.filter(y => y.id !== id); } return; }
      if (!x) return;
      x.title = r.title || x.title; x.tags = r.tags.slice(0, 8); x.upd = Date.now();
      if (x.type === 'note' || (x.type === 'text' && !x.body.kind)) x.body.text = r.body;
      else if (x.type === 'text') x.body.text = r.body;
    });
    // CLASS·OS에서 새로 쓴 노트 → 자료창고
    (O.notes || []).forEach(n => {
      if (n.mcid || !n.user || !(n.title || n.body)) return;
      const x = Lib.add({ type: 'note', title: n.title || '노트', body: { text: n.body || '' }, tags: (n.tags || []).slice(0, 6), src: 'classos', cid: n.id }, { silent: true });
      n.mcid = x.id; n.tags = ['매직클래스'].concat(n.tags || []); mc = true; os = true;
      R.note[x.id] = { title: x.title, body: Lib.toText(x, 6000), tags: x.tags.slice(0, 8), cat: n.cat };
    });
    // → CLASS·OS
    const att = {}; Object.entries(R.att).forEach(([k, r]) => { const [d, sid] = k.split('|'); (att[d] = att[d] || {})[sid] = { st: E2K[r.st] || '출석', memo: r.memo }; });
    const curAtt = {}; Object.entries(O.att || {}).forEach(([d, day]) => Object.entries(day || {}).forEach(([sid, v]) => { if ((v.st && v.st !== '출석') || v.memo) (curAtt[d] = curAtt[d] || {})[sid] = { st: v.st, memo: v.memo || '' }; }));
    if (J(att) !== J(curAtt)) { O.att = att; os = true; }
    const cns = Object.entries(R.cns).map(([id, r]) => { const o = (O.counsel || []).find(c => c.id === id) || {}; return Object.assign({}, o, { id, sid: r.sid, date: r.date, type: r.kind, topic: r.title, body: r.content, follow: r.action }); }).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    if (J(cns) !== J(O.counsel || [])) { O.counsel = cns; os = true; }
    const notes = (O.notes || []).filter(n => !n.mcid || R.note[n.mcid]);
    Object.entries(R.note).forEach(([id, r]) => {
      const x = Lib.get(id); if (!x) return;
      let n = notes.find(m => m.mcid === id);
      const want = { title: r.title, body: r.body, tags: ['매직클래스'].concat(r.tags.filter(t => t !== '매직클래스')), cat: n && n.cat ? n.cat : r.cat };
      if (!n) { notes.unshift(Object.assign({ id: 'mc' + id, mcid: id, user: true, updated: stamp() }, want)); os = true; }
      else if (J({ title: n.title, body: n.body, tags: n.tags }) !== J({ title: want.title, body: want.body, tags: want.tags })) { Object.assign(n, want, { updated: stamp() }); os = true; }
    });
    if (notes.length !== (O.notes || []).length) os = true;
    O.notes = notes;
    localStorage.setItem(OSH, JSON.stringify(R));
    if (mc) State.save(true);
    return { mc, os };
  }

  /* ================= 자동 가져오기 ================= */
  let compassSig = '';
  function auto() {
    let changed = false;
    // 원본 매직클래스 (학급 기록 + 완전 학습)
    if (window.MagicSync) { const r = MagicSync.run(); if (r.mc) { State.reload(); changed = true; } }
    // 교육과정 나침반: 바구니·프로젝트가 바뀌면 자료창고로
    const cs = localStorage.getItem('cc2022_compass_v2') || '';
    if (cs && cs !== compassSig) {
      const first = !compassSig; compassSig = cs;
      if (!first && MC.INTEG && MC.INTEG.compass) { try { const out = MC.INTEG.compass.pull(); if (out && out.length) { changed = true; Class.log('app', `교육과정 나침반에서 ${out.length}개 가져오기`); } } catch (e) { } }
    }
    // 무브런: 문항별 정답률을 자료창고 퀴즈에 바로
    const st = S(); const sets = (st.moverun || {}).sets || {};
    const qs = rd('ma.qstats', {});
    Object.entries(sets).forEach(([sid, lid]) => {
      const x = Lib.get(lid); if (!x || !qs[sid]) return;
      const mr = {}; Object.entries(qs[sid]).forEach(([qid, v]) => { const m = /^mcq(\d+)$/.exec(qid); if (m) mr[m[1]] = { t: v.tries, c: v.correct }; });
      if (J(mr) !== J(x.mr || {})) { x.mr = mr; changed = true; }
    });
    // 에듀 게임 스테이션: 게임 속 퀴즈 응답 → 자료창고 퀴즈 문항별 정답률, 우리 반 명단 → 학생 로그인 명단
    if (MC.Fusion) { if (MC.Fusion.EG.stats()) changed = true; MC.Fusion.EG.syncRoster(); }
    if (changed) State.save(true);
    return changed;
  }
  /** 아직 점수로 옮기지 않은 무브런 기록 */
  function moverunPending() { const since = Math.max(((S().moverun || {}).last) || 0, S().cls.since || 0); return rd('ma.records', []).filter(r => r && r.at > since); }
  /** 아직 점수로 옮기지 않은 에듀 게임 기록 */
  function edugamePending() { return MC.Fusion ? MC.Fusion.EG.pending() : []; }
  /** 구름섬·도트 게임·꿈잡·페르소나 스쿨에서 아직 점수로 옮기지 않은 기록 수 */
  function morePending() {
    const M = MC.More, n = f => { try { return M ? f().length : 0; } catch (e) { return 0; } };
    return { cloudquest: n(() => M.CQ.pending()), dotgame: n(() => M.DG.pending()), dreamjob: n(() => M.DJ.pending()), persona: n(() => M.PS.pending()) };
  }

  /* ================= 결과함 ================= */
  const PROG = {
    mc: ['수업 플러스', 'fa-sun', '#22c55e'], magic: ['매직클래스', 'fa-wand-magic-sparkles', '#6366f1'], talk: ['Magic TALK', 'fa-comments', '#818cf8'],
    quiz: ['퀴즈', 'fa-circle-question', '#3b82f6'], write: ['글쓰기 숲', 'fa-pen-nib', '#16a34a'], geulsup: ['글숲', 'fa-tree', '#15803d'],
    moverun: ['무브런', 'fa-person-running', '#f97316'], sorilab: ['소리랩', 'fa-music', '#f59e0b'], chroma: ['크로마키', 'fa-clapperboard', '#ec4899'],
    compass: ['나침반', 'fa-compass', '#1d4ed8'], voice: ['VoiceCanvas', 'fa-microphone-lines', '#7c3aed'], classos: ['CLASS·OS', 'fa-brain', '#ff6a4a'],
    diary: ['마음일기', 'fa-heart', '#f43f5e'], lib: ['자료창고', 'fa-box-archive', '#64748b'],
    edugame: ['에듀 게임', 'fa-gamepad', '#8b5cf6'], photo3d: ['3D 스튜디오', 'fa-cube', '#06b6d4'], radio: ['고전 라디오', 'fa-headphones', '#ff8a3d'],
    cloudquest: ['구름섬', 'fa-cloud-sun', '#0ea5e9'], dotgame: ['도트 게임', 'fa-ghost', '#ef4444'], dreamjob: ['꿈잡', 'fa-user-astronaut', '#14b8a6'], persona: ['페르소나 스쿨', 'fa-school', '#6366f1']
  };
  const MORE_OPEN = { cloudquest: { app: 'cloudquest' }, dotgame: { app: 'dotgame' }, dreamjob: { app: 'dreamjob' }, persona: { route: 'persona' } };
  const MORE_UNIT = { cloudquest: '명', dotgame: '판', dreamjob: '명', persona: '명' };
  function feed(limit) {
    const st = S(), out = [];
    const push = (ts, p, text, open, extra) => { if (ts) out.push(Object.assign({ ts, p, text, open }, extra || {})); };
    // 퀴즈 결과: 퀴즈별로 묶기
    const byQuiz = {}; (st.quizRes || []).forEach(r => { const g = byQuiz[r.lib] = byQuiz[r.lib] || { n: 0, sum: 0, tot: 0, ts: 0 }; g.n++; g.sum += r.score; g.tot += r.total; g.ts = Math.max(g.ts, r.ts); });
    Object.entries(byQuiz).forEach(([lid, g]) => { const x = Lib.get(lid); if (x) push(g.ts, 'quiz', `'${x.title}' ${g.n}명 응시 · 평균 ${Math.round(g.sum / g.tot * 100)}점`, { route: 'lib-' + lid }); });
    (st.writings || []).filter(w => w.status !== 'draft').forEach(w => push(w.upd || w.ts, w.src === 'geulsup' ? 'geulsup' : 'write', `${Class.name(w.sid)} '${w.title}' ${w.status === 'submitted' ? '제출 — 확인해 주세요' : w.status === 'returned' ? '고쳐 쓰는 중' : '완료'}${w.fb ? ` · ${w.fb.total}점` : ''}`, { route: 'write-w~' + w.id }, { todo: w.status === 'submitted' }));
    (st.lib || []).forEach(x => {
      ((x.body || {}).songs || []).forEach(s => push(s.ts, 'sorilab', `노래 '${s.title}' ${s.status === 'done' ? '완성 — 들어 보기' : s.status === 'failed' ? '만들지 못했어요' : '만드는 중'}`, { route: 'lib-' + x.id }));
      if (x.mr) { const t = Object.values(x.mr).reduce((a, v) => Math.max(a, v.t), 0); if (t) push(x.upd || x.ts, 'moverun', `'${x.title}' 무브런에서 ${t}번 풀이 · 문항별 정답률 반영`, { route: 'lib-' + x.id }); }
      if (x.eg) { const t = Object.values(x.eg).reduce((a, v) => Math.max(a, v.t), 0); if (t) push(x.upd || x.ts, 'edugame', `'${x.title}' 에듀 게임에서 ${t}번 풀이 · 문항별 정답률 반영`, { route: 'lib-' + x.id }); }
      if (x.uses && (x.uses.cloudquest || x.uses.dotgame || x.uses.persona)) ['cloudquest', 'dotgame', 'persona'].forEach(k => { if (x.uses[k]) push(x.lastUse || x.upd || x.ts, k, `'${x.title}' ${PROG[k][0]} 퀴즈로 보냄`, { route: 'lib-' + x.id }); });
      if (['magicclass', 'compass', 'classos', 'radio'].includes(x.src)) push(x.upd || x.ts, x.src === 'magicclass' ? 'magic' : x.src, `자료창고에 '${x.title}'`, { route: 'lib-' + x.id });
    });
    const pend = moverunPending(); if (pend.length) push(Math.max(...pend.map(r => r.at)), 'moverun', `무브런 새 기록 ${pend.length}판 — 매직 점수로 옮기기`, { app: 'moverun' }, { todo: true });
    const egp = edugamePending(); if (egp.length) push(Math.max(...egp.map(r => r.end || r.ts || 0)), 'edugame', `에듀 게임 새 기록 ${egp.length}판 — 매직 점수로 옮기기`, { app: 'edugame' }, { todo: true });
    const mp = morePending(); Object.entries(mp).forEach(([k, v]) => { if (v) push(Date.now() - 60e3, k, `${PROG[k][0]} 새 기록 ${v}${MORE_UNIT[k]} — 매직 점수로 옮기기`, MORE_OPEN[k], { todo: true }); });
    (st.points || []).filter(p => ['magicclass', 'moverun', 'edugame', 'cloudquest', 'dotgame', 'dreamjob', 'persona'].includes(p.src)).slice(-40).forEach(p => push(p.ts, p.src === 'magicclass' ? 'magic' : p.src, `${Class.name(p.sid)} ${p.amt > 0 ? '+' : ''}${p.amt} ${p.reason}`, { route: 'class' }));
    (st.diary || []).filter(d => d.help && !d.reply).forEach(d => push(d.ts, 'diary', `${Class.name(d.sid)} 마음일기 — 선생님께 이야기하고 싶어요`, { route: 'diary' }, { todo: true }));
    rd('magic_talk_mastery_history', []).slice(0, 20).forEach(h => push(Date.parse(h.createdAt || h.updatedAt || '') || 0, 'talk', `매직톡 → 완전 학습 '${String(h.term || h.title || '').slice(0, 40)}'`, { route: 'mc-mastery' }));
    (st.lessons || []).slice(0, 60).forEach(l => { if (l.type === 'app' || l.type === 'lib') push(l.ts, l.type === 'lib' ? 'lib' : 'mc', l.text, { route: l.type === 'lib' ? 'lib' : 'apps' }); });
    return out.sort((a, b) => b.ts - a.ts).slice(0, limit || 40).map(e => Object.assign(e, { pn: PROG[e.p][0], ic: PROG[e.p][1], c: PROG[e.p][2] }));
  }

  /* ================= 세컨드 브레인 지도 ================= */
  const PNODES = {
    mc: ['수업 플러스', '#22c55e', { route: 'today' }], magic: ['매직클래스', '#6366f1', { route: 'mc-students' }],
    quizshow: ['퀴즈쇼·키오스크', '#3b82f6', { route: 'kiosk' }], write: ['글쓰기 숲', '#16a34a', { route: 'write' }], geulsup: ['글숲 서버', '#15803d', { route: 'gs' }],
    moverun: ['무브런', '#f97316', { app: 'moverun' }], sorilab: ['소리랩', '#f59e0b', { route: 'lib' }], chroma: ['크로마키 교실무대', '#ec4899', { app: 'chroma' }],
    compass: ['교육과정 나침반', '#1d4ed8', { app: 'compass' }], voicecanvas: ['VoiceCanvas', '#7c3aed', { app: 'voicecanvas' }], classos: ['CLASS·OS 노트', '#ff6a4a', { os: 'brain' }],
    zep: ['ZEP 파일', '#8b5cf6', { route: 'lib' }],
    edugame: ['에듀 게임 스테이션', '#8b5cf6', { app: 'edugame' }], photo3d: ['3D 스튜디오', '#06b6d4', { app: 'photo3d' }], radio: ['고전 라디오', '#ff8a3d', { app: 'radio' }],
    cloudquest: ['구름섬 지식 탐험대', '#0ea5e9', { app: 'cloudquest' }], dotgame: ['도트 게임 메이커', '#ef4444', { app: 'dotgame' }], dreamjob: ['꿈잡 키우기', '#14b8a6', { app: 'dreamjob' }], persona: ['페르소나 스쿨', '#6366f1', { route: 'persona' }]
  };
  const USE2P = { chroma: 'chroma', compass: 'compass', voicecanvas: 'voicecanvas', classos: 'classos', moverun: 'moverun', sorilab: 'sorilab', writing: 'write', kiosk: 'quizshow', quizshow: 'quizshow', zep: 'zep', magicclass: 'magic', edugame: 'edugame', photo3d: 'photo3d', radio: 'radio', cloudquest: 'cloudquest', dotgame: 'dotgame', persona: 'persona' };
  const SRC2P = { magicclass: 'magic', compass: 'compass', classos: 'classos', writing: 'write', radio: 'radio' };
  function graph(opt) {
    opt = opt || {};
    const st = S(), N = new Map(), E = [];
    const node = (id, o) => { if (!N.has(id)) N.set(id, Object.assign({ id, deg: 0 }, o)); return N.get(id); };
    const edge = (a, b, k) => { if (!N.has(a) || !N.has(b) || a === b) return; E.push({ a, b, k }); N.get(a).deg++; N.get(b).deg++; };
    const T = Lib.TYPES;
    Object.entries(PNODES).forEach(([k, v]) => node('p:' + k, { kind: 'program', label: v[0], color: v[1], open: v[2], icon: '◆' }));
    (st.lib || []).forEach(x => node('l:' + x.id, { kind: 'lib', type: x.type, label: x.title, color: T[x.type].color, icon: T[x.type].icon, open: { route: 'lib-' + x.id }, sub: x.sub, meta: `${T[x.type].name}${x.sub ? ' · ' + x.sub : ''}` }));
    (st.lib || []).forEach(x => {
      const id = 'l:' + x.id;
      (x.from || []).forEach(f => edge('l:' + f, id, '이 자료로 만듦'));
      (x.stds || []).forEach(c => { const s = MC.Curri.std(c); node('s:' + c, { kind: 'std', label: c, title: s ? s.t : c, color: '#0ea5e9', icon: '🎯', open: { route: 'curri-' + c } }); edge(id, 's:' + c, '성취기준'); });
      Object.keys(x.uses || {}).forEach(u => { const p = USE2P[u]; if (p) edge(id, 'p:' + p, '보냄'); });
      if (SRC2P[x.src]) edge('p:' + SRC2P[x.src], id, '가져옴');
      if ((x.body || {}).songs && x.body.songs.length) edge(id, 'p:sorilab', '노래');
      if (x.mr) edge(id, 'p:moverun', '무브런 결과');
      if (x.eg) edge(id, 'p:edugame', '에듀 게임 결과');
      if (opt.tags) (x.tags || []).forEach(t => { node('t:' + t, { kind: 'tag', label: '#' + t, color: '#94a3b8', icon: '#', open: { route: 'lib' } }); edge(id, 't:' + t, '태그'); });
    });
    (st.kq || []).forEach(k => edge('l:' + k.lib, 'p:quizshow', '키오스크'));
    Object.values(((st.moverun || {}).sets) || {}).forEach(lid => edge('l:' + lid, 'p:moverun', '무브런'));
    Object.values(((st.edugame || {}).sets) || {}).forEach(lid => edge('l:' + lid, 'p:edugame', '에듀 게임'));
    const res = {}; (st.quizRes || []).forEach(r => res[r.lib] = (res[r.lib] || 0) + 1);
    Object.entries(res).forEach(([lid, n]) => { const x = N.get('l:' + lid); if (x) x.badge = `${n}명 응시`; });
    (st.wassign || []).forEach(a => {
      const mine = (st.writings || []).filter(w => w.aid === a.id), sub = mine.filter(w => w.status !== 'draft').length;
      node('w:' + a.id, { kind: 'assign', label: a.title, color: '#16a34a', icon: '🌲', open: { route: 'write-a~' + a.id }, badge: `제출 ${sub}`, meta: '글쓰기 과제' });
      edge('w:' + a.id, 'p:write', '과제');
      if (a.lib) edge('l:' + a.lib, 'w:' + a.id, '과제로 냄');
      if (((st.gs || {}).prompts || {})[a.id]) edge('w:' + a.id, 'p:geulsup', '글숲');
    });
    edge('p:mc', 'p:magic', '같은 학급'); edge('p:mc', 'p:classos', '같은 학급');
    ['quizshow', 'write', 'chroma', 'compass', 'voicecanvas', 'moverun', 'sorilab', 'geulsup', 'zep', 'edugame', 'photo3d', 'radio', 'cloudquest', 'dotgame', 'dreamjob', 'persona'].forEach(p => edge('p:mc', 'p:' + p, '연결'));
    Object.keys(((st.cloudquest || {}).sets) || {}).forEach(lid => edge('l:' + lid, 'p:cloudquest', '구름섬'));
    return { nodes: [...N.values()], edges: E };
  }

  MC.Bridge = { syncOS, auto, feed, graph, moverunPending, edugamePending, morePending, PROG };

  /* CLASS·OS 창 안에서는 다른 프로그램을 CLASS·OS 창으로 열기 (프로그램끼리 나란히) */
  const OSP = (() => { try { return window.parent !== window && window.parent.OS ? window.parent.OS : null; } catch (e) { return null; } })();
  if (window.MC_MODE === 'embed' && OSP) {
    const open0 = MC.openApp;
    MC.openApp = function (id, ctx) {
      ctx = ctx || {};
      if (id === 'classos') return window.parent.openApp ? window.parent.openApp('brain', {}) : null;
      if (OSP.canOpen(id) && !(MC.frameApi && MC.frameApi.id === id && location.hash === '#open-' + id)) return OSP.open(id, { lib: ctx.lib && ctx.lib.id, tab: ctx.tab, codes: ctx.codes && ctx.codes.join(',') });
      return open0(id, ctx);
    };
  } else if (window.MC_MODE !== 'engine') {
    const open1 = MC.openApp;
    MC.openApp = function (id, ctx) { if (id === 'classos') { location.href = 'index.html'; return; } return open1(id, ctx); };
  }
})();
