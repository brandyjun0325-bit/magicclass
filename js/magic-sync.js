/* 매직클래스(원본) ↔ 통합 플랫폼 데이터 동기화 — 같은 브라우저 안에서 양쪽 화면을 하나의 학급으로
   - 학생·출결·제출물·과목·과제·과제 평가·상담·매직 점수를 기록 id 기준으로 합칩니다.
   - 마지막으로 맞춘 상태(그림자)와 비교하는 3-way 병합: 한쪽에서 바뀐 것만 다른 쪽에 반영되고, 지운 것도 지워져요.
   - 완전 학습 개념(매직톡에서 보낸 자료 포함) → 자료창고 '완전 학습' 낱말 카드
   이 파일은 다른 코드에 기대지 않아요 (원본 매직클래스 화면에서도 그대로 실행). */
(function () {
  'use strict';
  const KEY = 'magicclass-plus:v1', SH = 'magicclass-plus:magic-shadow';
  const MK = { stu: 'magic_students', att: 'magic_attendance', sub: 'magic_submissions', subst: 'magic_submissionStatus', asub: 'magic_assignment_subjects', asg: 'magic_assignments', ast: 'magic_assignmentStatus', cns: 'magic_counseling', pts: 'magic_points' };
  const LS = window.localStorage;
  const rd = (k, d) => { try { const v = LS.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const pad = n => String(n).padStart(2, '0');
  const ymd = ts => { const d = new Date(ts); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  /** 키 순서를 고정한 JSON (같은 내용이면 같은 글자) */
  const J = v => v === undefined ? '∅' : JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, kk) => (o[kk] = x[kk], o), {}) : x);
  const TV = { A: 'done', B: 'ing', C: 'bad' }, VT = { done: 'A', ing: 'B', bad: 'C' }, PT = { A: 3, B: 2, C: 1 }, TL = { A: '◎', B: '○', C: '△' };
  const ATT_OK = ['present', 'late', 'early'];
  const normAtt = r => { const present = !!r.present; return { present, mood: r.mood || '😊', memo: String(r.memo || ''), st: present ? (ATT_OK.includes(r.st) ? r.st : 'present') : 'absent' }; };
  const COLS = ['stu', 'att', 'sub', 'subst', 'asub', 'asg', 'ast', 'cns', 'pts'];

  /* ---------- 통합 플랫폼 상태 → 기록 묶음 ---------- */
  function mapsFromMC(st) {
    const m = {}; COLS.forEach(c => m[c] = {});
    (st.students || []).forEach(s => { m.stu[s.id] = { num: String(s.no), name: s.name, memo: s.memo || '' }; });
    Object.entries(st.att || {}).forEach(([date, day]) => {
      (st.students || []).forEach(s => { const e = (day || {})[s.id]; m.att[date + '|' + s.id] = normAtt(e ? { present: e.st !== 'absent', mood: e.mood, memo: e.memo, st: e.st } : { present: true }); });
    });
    (st.subs || []).forEach(u => { m.sub[u.id] = { title: u.title, date: u.date || '' }; });
    Object.entries(st.subSt || {}).forEach(([id, o]) => Object.entries(o || {}).forEach(([sid, v]) => { if (v) m.subst[id + '|' + sid] = true; }));
    (st.subjects || []).forEach(s => { m.asub[s.id] = { title: s.name }; });
    (st.tasks || []).forEach(t => { m.asg[t.id] = { subjectId: t.subj || '', title: t.title, dueDate: t.due || '' }; });
    Object.entries(st.taskSt || {}).forEach(([tid, o]) => Object.entries(o || {}).forEach(([sid, v]) => { if (TV[v]) m.ast[tid + '|' + sid] = TV[v]; }));
    (st.counsel || []).forEach(c => { m.cns[c.id] = { date: c.date || ymd(c.ts || Date.now()), studentId: c.sid || '', recorder: c.by || '', content: c.content || '', result: c.action || '', resolved: !!c.done, title: c.title || '' }; });
    (st.points || []).forEach(p => { if (p.src === 'task') return; m.pts[p.id] = { sid: p.sid, date: p.date || ymd(p.ts), timestamp: p.ts, type: p.src === 'reset' ? 'reset' : (p.amt >= 0 ? 'plus' : 'minus'), amount: p.amt, reason: p.reason || '' }; });
    return m;
  }

  /* ---------- 원본 매직클래스 저장소 → 기록 묶음 ---------- */
  function mapsFromMagic() {
    const m = {}; COLS.forEach(c => m[c] = {});
    const has = Object.values(MK).some(k => LS.getItem(k) != null);
    if (!has) return null;
    rd(MK.stu, []).forEach(s => { if (s && s.id != null) m.stu[String(s.id)] = { num: String(s.num == null ? '' : s.num), name: String(s.name || ''), memo: s.memo || '' }; });
    Object.entries(rd(MK.att, {}) || {}).forEach(([date, day]) => Object.entries(day || {}).forEach(([sid, r]) => { m.att[date + '|' + sid] = normAtt(r || {}); }));
    rd(MK.sub, []).forEach(u => { if (u && u.id) m.sub[u.id] = { title: u.title || '', date: u.date || '' }; });
    Object.entries(rd(MK.subst, {}) || {}).forEach(([id, o]) => Object.entries(o || {}).forEach(([sid, v]) => { if (v) m.subst[id + '|' + sid] = true; }));
    rd(MK.asub, []).forEach(s => { if (s && s.id) m.asub[s.id] = { title: s.title || '' }; });
    rd(MK.asg, []).forEach(t => { if (t && t.id) m.asg[t.id] = { subjectId: t.subjectId || '', title: t.title || '', dueDate: t.dueDate || '' }; });
    Object.entries(rd(MK.ast, {}) || {}).sort().forEach(([, day]) => Object.entries(day || {}).forEach(([sid, o]) => Object.entries(o || {}).forEach(([tid, v]) => { if (!tid.startsWith('memo_') && VT[v]) m.ast[tid + '|' + sid] = v; })));
    Object.entries(rd(MK.cns, {}) || {}).forEach(([date, list]) => (list || []).forEach(c => { if (c && c.id) m.cns[c.id] = { date, studentId: c.studentId || '', recorder: c.recorder || '', content: c.content || '', result: c.result || '', resolved: !!c.resolved, title: c.title || '' }; }));
    Object.entries(rd(MK.pts, {}) || {}).forEach(([sid, arr]) => (Array.isArray(arr) ? arr : []).forEach(e => { if (e && e.id) m.pts[e.id] = { sid, date: e.date || ymd(e.timestamp || Date.now()), timestamp: e.timestamp || Date.parse(e.date) || Date.now(), type: e.type || (e.amount >= 0 ? 'plus' : 'minus'), amount: Number(e.amount) || 0, reason: e.reason || '' }; }));
    return m;
  }

  /* ---------- 3-way 병합 ---------- */
  function merge3(base, a, b) {
    const out = {}, ch = { a: [], b: [] };
    new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => {
      const ja = J(a[k]), jb = J(b[k]), jo = J(base[k]);
      let v;
      if (ja === jb) v = a[k];
      else if (ja !== jo) v = a[k];            // 원본 매직클래스에서 바뀜
      else v = b[k];                           // 통합 플랫폼에서 바뀜
      if (v !== undefined) out[k] = v;
    });
    return out;
  }

  /* ---------- 기록 묶음 → 통합 플랫폼 상태 (바뀐 것만) ---------- */
  function applyMC(st, R, B) {
    let changed = false;
    const diff = c => { const ks = new Set([...Object.keys(R[c]), ...Object.keys(B[c])]); return [...ks].filter(k => J(R[c][k]) !== J(B[c][k])); };
    // 학생
    diff('stu').forEach(id => {
      const r = R.stu[id], i = st.students.findIndex(s => s.id === id); changed = true;
      if (!r) { if (i >= 0) st.students.splice(i, 1); return; }
      if (i >= 0) Object.assign(st.students[i], { no: +r.num || st.students[i].no, name: r.name, memo: r.memo === '메모 없음' ? '' : r.memo });
      else st.students.push({ id, no: +r.num || st.students.length + 1, name: r.name, memo: r.memo === '메모 없음' ? '' : r.memo, role: '', birth: '' });
    });
    // 출결
    diff('att').forEach(k => {
      const [date, sid] = k.split('|'), r = R.att[k]; changed = true;
      st.att[date] = st.att[date] || {};
      if (!r || (r.st === 'present' && !r.memo && r.mood === '😊')) delete st.att[date][sid];
      else st.att[date][sid] = Object.assign({ st: r.st, memo: r.memo }, r.mood !== '😊' ? { mood: r.mood } : {});
    });
    // 제출물
    diff('sub').forEach(id => { const r = R.sub[id], i = st.subs.findIndex(u => u.id === id); changed = true; if (!r) { if (i >= 0) st.subs.splice(i, 1); delete st.subSt[id]; } else if (i >= 0) Object.assign(st.subs[i], r); else st.subs.unshift(Object.assign({ id }, r)); });
    diff('subst').forEach(k => { const [id, sid] = k.split('|'); changed = true; st.subSt[id] = st.subSt[id] || {}; if (R.subst[k]) st.subSt[id][sid] = true; else delete st.subSt[id][sid]; });
    // 과목·과제
    diff('asub').forEach(id => { const r = R.asub[id], i = st.subjects.findIndex(s => s.id === id); changed = true; if (!r) { if (i >= 0) st.subjects.splice(i, 1); } else if (i >= 0) st.subjects[i].name = r.title; else st.subjects.push({ id, name: r.title }); });
    diff('asg').forEach(id => { const r = R.asg[id], i = st.tasks.findIndex(t => t.id === id); changed = true; if (!r) { if (i >= 0) st.tasks.splice(i, 1); delete st.taskSt[id]; st.points = st.points.filter(p => !(p.src === 'task' && p.ref === id)); } else { const v = { subj: r.subjectId, title: r.title, due: r.dueDate }; if (i >= 0) Object.assign(st.tasks[i], v); else st.tasks.push(Object.assign({ id }, v)); } });
    diff('ast').forEach(k => {
      const [tid, sid] = k.split('|'), v = VT[R.ast[k]]; changed = true;
      st.taskSt[tid] = st.taskSt[tid] || {};
      if (v) st.taskSt[tid][sid] = v; else delete st.taskSt[tid][sid];
      st.points = st.points.filter(p => !(p.src === 'task' && p.ref === tid && p.sid === sid));
      const t = st.tasks.find(x => x.id === tid);
      if (v) st.points.push({ id: uid(), sid, amt: PT[v], reason: `${t ? t.title : '과제'} ${TL[v]}`, src: 'task', ref: tid, ts: Date.now() });
    });
    // 상담
    diff('cns').forEach(id => {
      const r = R.cns[id], i = st.counsel.findIndex(c => c.id === id); changed = true;
      if (!r) { if (i >= 0) st.counsel.splice(i, 1); return; }
      const v = { sid: r.studentId, date: r.date, by: r.recorder, content: r.content, action: r.result, done: r.resolved, title: r.title || (r.content || '상담').slice(0, 20) };
      if (i >= 0) Object.assign(st.counsel[i], v); else st.counsel.unshift(Object.assign({ id, ts: Date.now() }, v));
    });
    // 매직 점수
    diff('pts').forEach(id => {
      const r = R.pts[id], i = st.points.findIndex(p => p.id === id); changed = true;
      if (!r) { if (i >= 0) st.points.splice(i, 1); return; }
      const v = { sid: r.sid, amt: r.amount, reason: r.reason, ts: r.timestamp, date: r.date };
      if (i >= 0) Object.assign(st.points[i], v, r.type === 'reset' ? { src: 'reset' } : {});
      else st.points.push(Object.assign({ id, src: r.type === 'reset' ? 'reset' : 'magicclass' }, v));
    });
    return changed;
  }

  /* ---------- 기록 묶음 → 원본 매직클래스 저장소 ---------- */
  function writeMagic(R) {
    const out = {};
    out.stu = Object.entries(R.stu).map(([id, r]) => ({ id, num: r.num, name: r.name, memo: r.memo })).sort((a, b) => (+a.num || 0) - (+b.num || 0));
    const att = {};
    const prevAtt = rd(MK.att, {}) || {};
    Object.entries(R.att).forEach(([k, r]) => { const [d, sid] = k.split('|'); att[d] = att[d] || {}; att[d][sid] = Object.assign({}, ((prevAtt[d] || {})[sid]) || {}, r); });
    out.att = att;
    out.sub = Object.entries(R.sub).map(([id, r]) => ({ id, title: r.title, date: r.date }));
    const subst = {}; Object.keys(R.subst).forEach(k => { const [id, sid] = k.split('|'); subst[id] = subst[id] || {}; subst[id][sid] = true; });
    Object.keys(R.sub).forEach(id => { subst[id] = subst[id] || {}; });
    out.subst = subst;
    out.asub = Object.entries(R.asub).map(([id, r]) => ({ id, title: r.title }));
    out.asg = Object.entries(R.asg).map(([id, r]) => ({ id, subjectId: r.subjectId, title: r.title, dueDate: r.dueDate }));
    // 과제 평가: 원래 있던 날짜 자리를 지키고, 새 평가는 마감일에
    const prev = rd(MK.ast, {}) || {}, where = {};
    Object.entries(prev).forEach(([d, day]) => Object.entries(day || {}).forEach(([sid, o]) => Object.keys(o || {}).forEach(tid => { if (!tid.startsWith('memo_')) where[tid + '|' + sid] = d; })));
    const ast = {};
    Object.entries(prev).forEach(([d, day]) => Object.entries(day || {}).forEach(([sid, o]) => Object.entries(o || {}).forEach(([k, v]) => { if (k.startsWith('memo_')) { ast[d] = ast[d] || {}; ast[d][sid] = ast[d][sid] || {}; ast[d][sid][k] = v; } })));
    Object.entries(R.ast).forEach(([k, v]) => { const [tid, sid] = k.split('|'); const d = where[k] || (R.asg[tid] && R.asg[tid].dueDate) || ymd(Date.now()); ast[d] = ast[d] || {}; ast[d][sid] = ast[d][sid] || {}; ast[d][sid][tid] = v; });
    out.ast = ast;
    const cns = {}; Object.entries(R.cns).forEach(([id, r]) => { (cns[r.date] = cns[r.date] || []).push({ id, recorder: r.recorder, studentId: r.studentId, content: r.content, result: r.result, resolved: r.resolved, title: r.title }); });
    out.cns = cns;
    const pts = {}; Object.entries(R.pts).forEach(([id, r]) => { (pts[r.sid] = pts[r.sid] || []).push({ id, date: r.date, timestamp: r.timestamp, type: r.type, amount: r.amount, reason: r.reason }); });
    Object.values(pts).forEach(a => a.sort((x, y) => x.timestamp - y.timestamp));
    out.pts = pts;
    const keys = [];
    Object.entries(out).forEach(([c, v]) => { const s = JSON.stringify(v); if (LS.getItem(MK[c]) !== s) { LS.setItem(MK[c], s); keys.push(MK[c]); } });
    return keys;
  }

  /* ---------- 완전 학습 → 자료창고 낱말 카드 ---------- */
  function masteryToLib(st) {
    const subs = rd('magic_mastery_subjects', []), cs = rd('magic_mastery_concepts', []);
    if (!Array.isArray(cs)) return false;
    st.lib = st.lib || [];
    let changed = false;
    const by = {}; cs.forEach(c => { if (c && c.term) (by[c.subjectId] = by[c.subjectId] || []).push(c); });
    (subs || []).forEach(sj => {
      const list = by[sj.id] || [], mid = 'ms:' + sj.id;
      let x = st.lib.find(y => y.mid === mid);
      const items = list.map(c => ({ t: String(c.term).slice(0, 80), d: String(c.meaning || '').slice(0, 300) + (c.hanja ? ` (${c.hanja})` : '') }));
      if (!items.length) { if (x) { st.lib = st.lib.filter(y => y !== x); changed = true; } return; }
      const title = `완전 학습 · ${sj.title}`;
      if (!x) { x = { id: 'L' + uid(), mid, type: 'words', title, sub: /magic talk/i.test(sj.title) ? '' : sj.title, grade: st.cls && st.cls.grade || '', stds: [], tags: ['완전 학습', '매직클래스'], from: [], src: 'magicclass', ts: Date.now(), upd: Date.now(), body: { items } }; st.lib.unshift(x); changed = true; }
      else if (J(x.body.items) !== J(items) || x.title !== title) { x.body.items = items; x.title = title; x.upd = Date.now(); changed = true; }
    });
    return changed;
  }

  let busy = false, lastMagic = '';
  const magicSnap = () => Object.values(MK).concat('magic_mastery_concepts', 'magic_mastery_subjects').map(k => LS.getItem(k) || '').join('\u0001');

  /** 한 번 맞추기. 바뀐 쪽을 알려 줌 {mc, magic:[keys]} */
  function run() {
    if (busy) return { mc: false, magic: [] };
    busy = true;
    try {
      const raw = LS.getItem(KEY); if (!raw) return { mc: false, magic: [] };
      const st = JSON.parse(raw);
      ['students', 'subs', 'subjects', 'tasks', 'counsel', 'points'].forEach(k => { if (!Array.isArray(st[k])) st[k] = []; });
      ['att', 'subSt', 'taskSt'].forEach(k => { if (!st[k] || typeof st[k] !== 'object') st[k] = {}; });
      const B = mapsFromMC(st);
      const A = mapsFromMagic() || B;
      const base = rd(SH, null) || {};
      const R = {}; COLS.forEach(c => R[c] = merge3(base[c] || {}, A[c], B[c]));
      let mcChanged = applyMC(st, R, B);
      if (masteryToLib(st)) mcChanged = true;
      if (mcChanged) LS.setItem(KEY, JSON.stringify(st));
      const keys = writeMagic(R);
      LS.setItem(SH, JSON.stringify(R));
      lastMagic = magicSnap();
      return { mc: mcChanged, magic: keys };
    } catch (e) { console.warn('매직클래스 동기화 오류', e); return { mc: false, magic: [] }; }
    finally { busy = false; }
  }

  /** 자료창고 낱말 카드 → 원본 매직클래스 완전 학습 */
  function pushWords(x) {
    if (!x || !x.body || !Array.isArray(x.body.items)) return 0;
    let subs = rd('magic_mastery_subjects', [{ id: 'ms1', title: '국어' }, { id: 'ms2', title: '수학' }]);
    let cs = rd('magic_mastery_concepts', []);
    const name = x.sub || '자료창고';
    let sj = subs.find(s => s.title === name); if (!sj) { sj = { id: 'ms_' + uid(), title: name }; subs = subs.concat(sj); }
    let n = 0;
    x.body.items.forEach(w => {
      if (!w.t) return;
      const m = String(w.d || '').match(/^(.*)\s\(([㐀-鿿豈-﫿·,\s]+)\)$/);
      const meaning = m ? m[1] : String(w.d || ''), hanja = m ? m[2] : '';
      const ex = cs.find(c => c.subjectId === sj.id && c.term === w.t);
      if (ex) Object.assign(ex, { meaning, hanja: hanja || ex.hanja }); else { cs.unshift({ id: 'mc' + Date.now() + n, subjectId: sj.id, term: w.t, hanja, meaning }); }
      n++;
    });
    LS.setItem('magic_mastery_subjects', JSON.stringify(subs)); LS.setItem('magic_mastery_concepts', JSON.stringify(cs));
    try { window.dispatchEvent(new CustomEvent('magic-localstorage-sync', { detail: {} })); } catch (e) { }
    return n;
  }

  const MagicSync = window.MagicSync = { run, pushWords, mapsFromMC, mapsFromMagic };

  /* ---------- 원본 매직클래스 화면 안에서: 열기 전에 맞추고, 바뀌면 계속 맞추기 ---------- */
  const inMagic = /integrated\/magicclass\//.test(location.pathname);
  if (inMagic) {
    run();
    const refresh = () => { try { window.dispatchEvent(new CustomEvent('magic-localstorage-sync', { detail: {} })); } catch (e) { } };
    setInterval(() => { if (magicSnap() !== lastMagic) { const r = run(); if (r.magic.length) refresh(); } }, 1500);
    window.addEventListener('storage', e => { if (e.key === KEY) { const r = run(); if (r.magic.length) refresh(); } });
  }
  MagicSync.inMagic = inMagic;
})();
