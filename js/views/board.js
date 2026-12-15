/* 성장 대시보드 — 우리 반 학생이 모든 프로그램에서 거둔 결과·점수를 한 화면에
   모으는 곳: 매직 점수(수업 플러스·원본 매직클래스·수업 도구·모둠·웹 프로그램·각 프로그램) · 출결 · 마음일기 · 과제·제출 ·
             글쓰기 숲 · 퀴즈쇼·키오스크 · 무브런 · 에듀 게임 스테이션 · CLASS·OS 평가
   - 같은 브라우저에 저장된 기록을 그때그때 바로 읽어 학생별로 묶어요 (따로 '가져오기' 하지 않아도 보임)
   - '우리 반으로 시작'한 뒤(cls.since)의 기록만 셉니다 — 예시 반으로 둘러보며 남은 기록은 빠져요
   - MC.Results: 다른 화면(학생 프로필, CLASS·OS 배지)에서도 같은 계산을 씀 */
(function () {
  'use strict';
  const { icon, esc, UI, S, Class, today, parseYmd, fmtDate, ago, sum, moodOf, views, bus } = MC;
  const DAY = 864e5;
  const rd = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : (JSON.parse(v) || d); } catch (e) { return d; } };
  const dts = d => { try { return parseYmd(d).getTime(); } catch (e) { return 0; } };
  const pct = (a, b) => b ? Math.round(a / b * 100) : null;

  const PROGS = {
    points: { n: '매직 점수', ic: '⭐', c: '#f5b400', go: 'class', d: '칭찬·수업 도구·모둠·원본 매직클래스·각 프로그램에서 받은 점수' },
    att: { n: '출결', ic: '✅', c: '#12b886', go: 'attend', d: '결석·지각·조퇴 (원본 매직클래스·CLASS·OS와 같은 기록)' },
    diary: { n: '마음일기', ic: '💗', c: '#f43f5e', go: 'diary', d: '학생 키오스크에서 쓴 마음 기록' },
    task: { n: '과제·제출', ic: '📚', c: '#0ea5e9', go: 'tasks', d: '과제 평가(◎○△)·제출물 (원본 매직클래스와 같은 기록)' },
    write: { n: '글쓰기 숲', ic: '🌲', c: '#16a34a', go: 'write', d: '제출한 글과 글쓰기 피드백 점수 (글숲 서버 포함)' },
    quiz: { n: '퀴즈쇼·키오스크', ic: '❓', c: '#3b82f6', go: 'lib', d: '자료창고 퀴즈를 키오스크·퀴즈쇼로 푼 점수' },
    moverun: { n: '무브런', ic: '🕹️', c: '#f97316', app: 'moverun', d: '웹캠 게임·나만의 퀴즈 판수와 정답률' },
    edugame: { n: '에듀 게임', ic: '🎮', c: '#8b5cf6', app: 'edugame', d: '게임 점수와 게임 속 퀴즈 정답률' },
    eval: { n: '평가', ic: '📝', c: '#ff6a4a', d: 'CLASS·OS 성적표에 넣은 평가 점수' }
  };
  const SRC = { manual: '칭찬', tool: '수업 도구', group: '모둠 점수판', class: '학급', diary: '마음일기', task: '과제', app: '웹 프로그램', kiosk: '키오스크', quiz: '퀴즈', writing: '글쓰기', magicclass: '매직클래스', moverun: '무브런', edugame: '에듀 게임', shop: '상점' };
  const ATT = { absent: '결석', late: '지각', early: '조퇴' };
  const TASK = { A: '◎ 매우 잘함', B: '○ 잘함', C: '△ 노력 중', '-': '미완료' };
  const WST = { submitted: '제출', returned: '고쳐 쓰기', done: '완료' };

  /* ======================= 기간 ======================= */
  const PERIODS = [['today', '오늘'], ['7', '7일'], ['30', '30일'], ['all', '전체']];
  function range(p) {
    const since = +(S().cls.since || 0), t0 = dts(today());
    const from = p === 'today' ? t0 : p === '7' ? t0 - 6 * DAY : p === '30' ? t0 - 29 * DAY : 0;
    return { p, since, from: Math.max(from, since), to: Date.now() + 60e3 };
  }
  const inR = (ts, r) => ts >= r.from && ts <= r.to;
  const inD = (d, r) => { const t = dts(d); return t + DAY > r.from && t <= r.to; };
  /** 기간 안의 수업일 수 (시간표에 과목이 있는 요일, 오늘까지) */
  function schoolDays(r, firstTs) {
    const tt = S().timetable || {}, days = tt.days || {};
    let start = r.from || firstTs || (dts(today()) - 29 * DAY);
    start = dts(MC.ymd(start)); const end = dts(today());
    let n = 0;
    for (let t = start, k = 0; t <= end && k < 400; t += DAY, k++) { const row = days[new Date(t).getDay()] || []; if (row.some(Boolean)) n++; }
    return n;
  }

  /* ======================= 모으기 ======================= */
  function blank(s) {
    return { s, pts: { plus: 0, minus: 0, n: 0, src: {} }, att: { absent: 0, late: 0, early: 0 }, diary: { n: 0, sum: 0, help: 0 },
      task: { n: 0, done: 0, a: 0, miss: 0 }, sub: { n: 0, done: 0 }, write: { n: 0, done: 0, fb: [] },
      quiz: { n: 0, ok: 0, tot: 0 }, moverun: { n: 0, ok: 0, tot: 0, best: 0 }, edugame: { n: 0, ok: 0, tot: 0, best: 0, stars: 0 },
      eval: null, last: 0, acts: 0, flags: [] };
  }
  /** 무브런 기록 → 학생 (닉네임) */
  const mrMatch = r => (MC.MoveRun ? MC.MoveRun.match(r.nickname) : Class.students().find(s => s.name === String(r.nickname || '').trim()));
  /** 에듀 게임 기록 → 학생 */
  const egMatch = s => (MC.Fusion ? MC.Fusion.EG.match(s) : null);

  function collect(p) {
    const r = range(p), st = S(), list = Class.students(), by = new Map(), ev = [];
    list.forEach(s => by.set(s.id, blank(s)));
    let first = 0; const seen = ts => { if (ts && (!first || ts < first)) first = ts; };
    const push = (o, ts, prog, text, extra, act) => { if (!o) return; if (ts > o.last) o.last = ts; if (act) o.acts++; ev.push(Object.assign({ sid: o.s.id, ts, prog, text }, extra || {})); };

    // 매직 점수
    (st.points || []).forEach(pt => {
      seen(pt.ts); const o = pt.sid && by.get(pt.sid); if (!o || !inR(pt.ts, r) || pt.src === 'reset') return;
      if (pt.amt > 0) o.pts.plus += pt.amt; else o.pts.minus -= pt.amt;
      o.pts.n++; const k = pt.src || 'manual'; o.pts.src[k] = (o.pts.src[k] || 0) + pt.amt;
      push(o, pt.ts, 'points', `${pt.amt > 0 ? '+' : ''}${pt.amt} ${pt.reason || ''}`, { amt: pt.amt, src: k });
    });
    // 출결
    Object.entries(st.att || {}).forEach(([d, day]) => {
      seen(dts(d)); if (!inD(d, r)) return;
      Object.entries(day || {}).forEach(([sid, v]) => { const o = by.get(sid); if (!o || !v || !ATT[v.st]) return; o.att[v.st]++; push(o, dts(d) + 9 * 3600e3, 'att', ATT[v.st] + (v.memo ? ' · ' + v.memo : '')); });
    });
    // 마음일기
    (st.diary || []).forEach(d => {
      seen(d.ts); const o = by.get(d.sid); if (!o || !inR(d.ts, r)) return;
      o.diary.n++; o.diary.sum += +d.mood || 0; if (d.help) o.diary.help++;
      const m = moodOf(d.mood); push(o, d.ts, 'diary', `마음 ${m ? m.e + ' ' + m.t : ''}${d.help ? ' · 선생님께 이야기하고 싶어요' : ''}`, null, true);
    });
    // 과제 (마감일 기준) · 제출물
    (st.tasks || []).forEach(t => {
      if (t.due && !inD(t.due, r)) return;
      const ts = t.due ? dts(t.due) + 15 * 3600e3 : (t.ts || 0);
      by.forEach(o => {
        const v = ((st.taskSt || {})[t.id] || {})[o.s.id]; o.task.n++;
        if (v && v !== '-') { o.task.done++; if (v === 'A') o.task.a++; } else if (v === '-') o.task.miss++;
        if (v) push(o, ts, 'task', `과제 '${t.title}' ${TASK[v] || v}`);
      });
    });
    (st.subs || []).forEach(u => {
      if (u.date && !inD(u.date, r)) return;
      by.forEach(o => { o.sub.n++; if (((st.subSt || {})[u.id] || {})[o.s.id]) o.sub.done++; });
    });
    // 글쓰기 숲
    (st.writings || []).forEach(w => {
      const ts = w.upd || w.ts || 0; seen(ts); const o = by.get(w.sid);
      if (!o || w.status === 'draft' || !inR(ts, r)) return;
      o.write.n++; if (w.status === 'done') o.write.done++; if (w.fb && w.fb.total != null) o.write.fb.push(+w.fb.total);
      push(o, ts, 'write', `'${w.title || '글'}' ${WST[w.status] || ''}${w.fb && w.fb.total != null ? ` · ${w.fb.total}점` : ''}`, { ok: w.fb ? w.fb.total : null }, true);
    });
    // 퀴즈쇼·키오스크
    (st.quizRes || []).forEach(q => {
      seen(q.ts); const o = by.get(q.sid); if (!o || !inR(q.ts, r)) return;
      o.quiz.n++; o.quiz.ok += +q.score || 0; o.quiz.tot += +q.total || 0;
      const x = MC.Lib && MC.Lib.get(q.lib);
      push(o, q.ts, 'quiz', `'${x ? x.title : '퀴즈'}' ${q.score}/${q.total}`, { ok: q.score, tot: q.total }, true);
    });
    // 무브런 (닉네임 = 학생 이름)
    const unMr = []; rd('ma.records', []).forEach(rec => {
      if (!rec || !rec.at) return; seen(rec.at); if (!inR(rec.at, r)) return;
      const s = mrMatch(rec), o = s && by.get(s.id); if (!o) { unMr.push(rec); return; }
      o.moverun.n++; if (rec.total) { o.moverun.ok += +rec.correct || 0; o.moverun.tot += +rec.total; } o.moverun.best = Math.max(o.moverun.best, +rec.score || 0);
      push(o, rec.at, 'moverun', `'${rec.title || rec.game}' ${(+rec.score || 0).toLocaleString()}점${rec.total ? ` · ${rec.correct}/${rec.total}` : ''}`, { ok: rec.correct, tot: rec.total }, true);
    });
    // 에듀 게임 스테이션
    const unEg = []; ((rd('eduquiz:v1', {}) || {}).sessions || []).forEach(se => {
      const ts = se && (se.end || se.ts); if (!ts) return; seen(ts); if (!inR(ts, r)) return;
      const s = egMatch(se), o = s && by.get(s.id); if (!o) { unEg.push(se); return; }
      const an = se.answers || [], ok = an.filter(a => a.ok).length;
      o.edugame.n++; o.edugame.ok += ok; o.edugame.tot += an.length; o.edugame.best = Math.max(o.edugame.best, +se.total || 0); o.edugame.stars += +se.stars || 0;
      push(o, ts, 'edugame', `'${se.gameTitle || '게임'}' ${(+se.total || 0).toLocaleString()}점${an.length ? ` · 퀴즈 ${ok}/${an.length}` : ''}${se.status === '중단' ? ' (중단)' : ''}`, { ok, tot: an.length }, true);
    });
    // CLASS·OS 평가 (기간과 상관없이 지금 성적표)
    const O = rd('classos.teacher.v1', null), assess = O && O.mcLinked && Array.isArray(O.assess) ? O.assess : [];
    if (assess.length) by.forEach(o => {
      const sc = (O.scores || {})[o.s.id] || {}, got = assess.filter(a => sc[a.id] != null && sc[a.id] !== '');
      const w = sum(got.map(a => +a.w || 1));
      o.eval = { n: assess.length, got: got.length, avg: got.length ? Math.round(sum(got.map(a => (+sc[a.id] || 0) * (+a.w || 1))) / w) : null, list: assess.map(a => ({ name: a.name, v: sc[a.id] })) };
    });

    // 수업일·살펴볼 점
    const days = schoolDays(r, first);
    by.forEach(o => {
      const t = acc(o);
      if (o.att.absent >= 2) o.flags.push({ lv: 2, t: `결석 ${o.att.absent}일` });
      if (t.tot >= 5 && t.ok / t.tot < 0.6) o.flags.push({ lv: 2, t: `퀴즈·게임 정답률 ${pct(t.ok, t.tot)}%` });
      if (o.diary.help) o.flags.push({ lv: 3, t: '마음일기: 선생님께 이야기하고 싶어요' });
      if (o.diary.n && o.diary.sum / o.diary.n <= 2) o.flags.push({ lv: 2, t: '마음이 자주 무거워요' });
      if (o.task.miss >= 2) o.flags.push({ lv: 1, t: `과제 미완료 ${o.task.miss}개` });
      if (o.eval && o.eval.n - o.eval.got > 0 && r.p === 'all') o.flags.push({ lv: 1, t: `평가 미입력 ${o.eval.n - o.eval.got}개` });
      if (!o.acts && list.length && r.p !== 'today') o.flags.push({ lv: 1, t: '이 기간에 프로그램 활동이 없어요' });
      o.flags.sort((a, b) => b.lv - a.lv);
    });
    ev.sort((a, b) => b.ts - a.ts);
    return { r, days, rows: [...by.values()], ev, unmatched: { moverun: unMr.length, edugame: unEg.length } };
  }
  /** 퀴즈·키오스크 + 무브런(퀴즈) + 에듀 게임 퀴즈 정답 합 */
  function acc(o) { return { ok: o.quiz.ok + o.moverun.ok + o.edugame.ok, tot: o.quiz.tot + o.moverun.tot + o.edugame.tot }; }

  /** 프로그램별 요약 */
  function programs(R) {
    const n = R.rows.length, out = {};
    Object.keys(PROGS).forEach(k => out[k] = { who: 0, n: 0, ok: 0, tot: 0, last: 0 });
    R.ev.forEach(e => { const g = out[e.prog]; if (!g) return; g.n++; if (e.ts > g.last) g.last = e.ts; });
    R.rows.forEach(o => {
      if (o.pts.n) out.points.who++;
      if (o.att.absent + o.att.late + o.att.early) out.att.who++;
      if (o.diary.n) out.diary.who++;
      if (o.task.done || o.sub.done) out.task.who++;
      if (o.write.n) out.write.who++;
      ['quiz', 'moverun', 'edugame'].forEach(k => { if (o[k].n) { out[k].who++; out[k].ok += o[k].ok; out[k].tot += o[k].tot; } });
      if (o.eval && o.eval.got) { out.eval.who++; out.eval.n += o.eval.got; }
    });
    const tn = sum(R.rows.map(o => o.task.n)), td = sum(R.rows.map(o => o.task.done));
    out.task.rate = pct(td, tn);
    out.att.rate = R.days && n ? Math.max(0, Math.round((1 - sum(R.rows.map(o => o.att.absent)) / (R.days * n)) * 100)) : null;
    out.points.sum = sum(R.rows.map(o => o.pts.plus - o.pts.minus));
    out.write.avg = (() => { const f = [].concat(...R.rows.map(o => o.write.fb)); return f.length ? Math.round(sum(f) / f.length) : null; })();
    out.diary.avg = (() => { const s = sum(R.rows.map(o => o.diary.sum)), c = sum(R.rows.map(o => o.diary.n)); return c ? s / c : null; })();
    const ev = R.rows.filter(o => o.eval && o.eval.avg != null);
    out.eval.avg = ev.length ? Math.round(sum(ev.map(o => o.eval.avg)) / ev.length) : null;
    out.eval.has = R.rows.some(o => o.eval);
    return out;
  }
  function pending() {
    return { moverun: MC.Bridge && MC.Bridge.moverunPending ? MC.Bridge.moverunPending().length : 0, edugame: MC.Bridge && MC.Bridge.edugamePending ? MC.Bridge.edugamePending().length : 0 };
  }

  /* ======================= 화면 조각 ======================= */
  const bar = (v, c) => v == null ? '<span class="muted">-</span>' : `<span class="bd-acc" style="--p:${v}%;--c:${c || (v < 60 ? 'var(--coral)' : v < 80 ? 'var(--gold)' : 'var(--mint)')}"><b>${v}%</b></span>`;
  const accCell = g => g.n ? `${g.tot ? bar(pct(g.ok, g.tot)) : ''}<small>${g.n}번${g.best ? ` · 최고 ${g.best.toLocaleString()}` : ''}</small>` : '<span class="muted">-</span>';
  const COLS = [
    ['no', '번호', o => o.s.no],
    ['name', '이름', o => o.s.name],
    ['pts', '⭐ 매직 점수', o => o.pts.plus - o.pts.minus],
    ['att', '✅ 출결', o => -(o.att.absent * 3 + o.att.late + o.att.early)],
    ['diary', '💗 마음', o => o.diary.n],
    ['task', '📚 과제', o => o.task.n ? o.task.done / o.task.n : -1],
    ['write', '🌲 글쓰기', o => o.write.fb.length ? sum(o.write.fb) / o.write.fb.length : o.write.n ? 0 : -1],
    ['quiz', '❓ 퀴즈', o => o.quiz.tot ? o.quiz.ok / o.quiz.tot : -1],
    ['moverun', '🕹️ 무브런', o => o.moverun.tot ? o.moverun.ok / o.moverun.tot : o.moverun.n ? 0 : -1],
    ['edugame', '🎮 에듀 게임', o => o.edugame.tot ? o.edugame.ok / o.edugame.tot : o.edugame.n ? 0 : -1],
    ['eval', '📝 평가', o => o.eval && o.eval.avg != null ? o.eval.avg : -1],
    ['last', '최근 활동', o => o.last],
    ['flag', '살펴볼 점', o => o.flags.length ? o.flags[0].lv * 10 + o.flags.length : 0]
  ];
  function cell(k, o) {
    switch (k) {
      case 'no': return `<td class="r">${esc(o.s.no)}</td>`;
      case 'name': { const lv = Class.level(o.s.id); return `<td><span class="bd-name"><span>${lv.icon}</span><b>${esc(o.s.name)}</b></span></td>`; }
      case 'pts': { const net = o.pts.plus - o.pts.minus; return `<td class="r"><b class="${net < 0 ? 'coral-t' : ''}">${net > 0 ? '+' : ''}${net}</b><small>누적 ${Class.earned(o.s.id)}</small></td>`; }
      case 'att': { const t = []; ['absent', 'late', 'early'].forEach(x => { if (o.att[x]) t.push(`${ATT[x]} ${o.att[x]}`); }); return `<td>${t.length ? `<span class="${o.att.absent ? 'coral-t' : ''}">${t.join(' · ')}</span>` : '<span class="muted">이상 없음</span>'}</td>`; }
      case 'diary': { if (!o.diary.n) return '<td><span class="muted">-</span></td>'; const m = moodOf(Math.round(o.diary.sum / o.diary.n)); return `<td>${m ? m.e : ''} <small>${o.diary.n}번${o.diary.help ? ' ❗' : ''}</small></td>`; }
      case 'task': { const ev = o.task.done + o.task.miss, sub = o.sub.n ? `제출 ${o.sub.done}/${o.sub.n}` : ''; return `<td>${o.task.n ? `${ev ? bar(pct(o.task.done, o.task.n), 'var(--blue)') : '<span class="muted">미평가</span>'}<small>${o.task.done}/${o.task.n}${o.task.a ? ` · ◎${o.task.a}` : ''}${o.task.miss ? ` · 미완료 ${o.task.miss}` : ''}${sub ? ' · ' + sub : ''}</small>` : sub ? `<small>${sub}</small>` : '<span class="muted">-</span>'}</td>`; }
      case 'write': { const f = o.write.fb; return `<td>${o.write.n ? `${f.length ? bar(Math.round(sum(f) / f.length), 'var(--mint)') : ''}<small>${o.write.n}편${o.write.done ? ` · 완료 ${o.write.done}` : ''}</small>` : '<span class="muted">-</span>'}</td>`; }
      case 'quiz': case 'moverun': case 'edugame': return `<td>${accCell(o[k])}</td>`;
      case 'eval': return `<td>${o.eval ? (o.eval.avg != null ? `<b>${o.eval.avg}</b><small>${o.eval.got}/${o.eval.n}개</small>` : `<small class="muted">0/${o.eval.n}개</small>`) : '<span class="muted">-</span>'}</td>`;
      case 'last': return `<td><small>${o.last ? ago(o.last) : '-'}</small></td>`;
      case 'flag': return `<td>${o.flags.slice(0, 2).map(f => `<span class="pill ${f.lv >= 3 ? 'coral' : f.lv === 2 ? 'gold' : 'gray'}">${esc(f.t)}</span>`).join(' ')}${o.flags.length > 2 ? ` <small class="muted">+${o.flags.length - 2}</small>` : ''}</td>`;
    }
    return '<td></td>';
  }

  /* ======================= 성장 대시보드 화면 ======================= */
  let period = 'all', sortK = 'no', sortD = 1, fprog = '';
  views.board = {
    title: '성장 대시보드',
    sub: () => `${S().cls.name} · 모든 프로그램의 결과와 점수를 학생별로${S().cls.since ? ` · ${fmtDate(MC.ymd(S().cls.since))} 우리 반 시작 이후` : ''}`,
    nav: 'board',
    render(root, param, actions) {
      if (PERIODS.some(x => x[0] === param)) period = param;
      actions.innerHTML = '';
      actions.appendChild(UI.seg(PERIODS.map(([value, label]) => ({ value, label })), period, v => { period = v; draw(); }));
      const ex = UI.el(`<button class="btn sm ghost">${icon('download')}엑셀로</button>`); ex.onclick = () => exportXlsx(collect(period)); actions.appendChild(ex);

      const draw = () => {
        const R = collect(period), P = programs(R), pend = pending(), n = R.rows.length, st = S();
        if (!n) {
          root.innerHTML = `<div class="card empty"><div style="font-size:40px">📊</div><b>아직 우리 반 학생이 없어요.</b><p class="muted">학생을 등록하면 모든 프로그램의 결과가 여기 학생별로 모여요.</p><div class="row" style="justify-content:center;gap:8px"><button class="btn mint" id="bd-wiz">✨ 우리 반으로 시작하기</button><button class="btn ghost" id="bd-ros">학생 명단 등록</button></div></div>`;
          root.querySelector('#bd-wiz').onclick = () => MC.startWizard && MC.startWizard();
          root.querySelector('#bd-ros').onclick = () => MC.go('settings-roster');
          return;
        }
        const active = R.rows.filter(o => o.acts || o.pts.n).length, A = R.rows.reduce((a, o) => { const t = acc(o); a.ok += t.ok; a.tot += t.tot; return a; }, { ok: 0, tot: 0 });
        const plays = sum(R.rows.map(o => o.quiz.n + o.moverun.n + o.edugame.n));
        const care = R.rows.filter(o => o.flags.some(f => f.lv >= 2));
        const rows = R.rows.slice();
        const col = COLS.find(c => c[0] === sortK) || COLS[0];
        rows.sort((a, b) => { const x = col[2](a), y = col[2](b); return (typeof x === 'string' ? x.localeCompare(y) : x - y) * sortD || a.s.no - b.s.no; });
        const evs = (fprog ? R.ev.filter(e => e.prog === fprog) : R.ev).slice(0, 40);

        root.innerHTML = `
        ${st.sample ? `<div class="bd-note">👀 지금은 <b>예시 반</b>이에요. <button class="btn sm mint" id="bd-wiz">우리 반으로 시작</button> 하면 학생 명단이 모든 프로그램(원본 매직클래스·CLASS·OS·에듀 게임·무브런·키오스크)에 함께 들어가고, 그때부터의 기록만 여기에 모여요.</div>` : ''}
        <div class="bd-kpi">
          ${kpi('👥', '참여한 학생', `${active}<small>/${n}명</small>`, '점수·활동 기록이 있는 학생', 'class')}
          ${kpi('⭐', '매직 점수', `${P.points.sum > 0 ? '+' : ''}${P.points.sum}`, `${sum(R.rows.map(o => o.pts.n))}번 · 모든 프로그램 합`, 'class')}
          ${kpi('✅', '출석률', P.att.rate == null ? '-' : `${P.att.rate}<small>%</small>`, `수업일 ${R.days}일 기준`, 'attend')}
          ${kpi('🎯', '퀴즈·게임 정답률', A.tot ? `${pct(A.ok, A.tot)}<small>%</small>` : '-', `${plays}번 풀이 · 퀴즈쇼·무브런·에듀 게임`, '')}
          ${kpi('🌲', '글쓰기', `${sum(R.rows.map(o => o.write.n))}<small>편</small>`, P.write.avg != null ? `피드백 평균 ${P.write.avg}점` : '제출한 글', 'write')}
          ${kpi('💗', '마음일기', `${sum(R.rows.map(o => o.diary.n))}<small>번</small>`, P.diary.avg != null ? `평균 ${moodOf(Math.round(P.diary.avg)).e} ${moodOf(Math.round(P.diary.avg)).t}` : '학생 키오스크', 'diary')}
        </div>

        <section class="card bd-sec"><h2>${icon('apps')}프로그램별 현황 <span class="small muted">누르면 그 프로그램으로 가요</span></h2>
          <div class="bd-progs">${Object.entries(PROGS).filter(([k]) => k !== 'eval' || P.eval.has).map(([k, g]) => progCard(k, g, P[k], n, pend[k])).join('')}</div>
          ${R.unmatched.moverun || R.unmatched.edugame ? `<p class="small muted" style="margin:10px 0 0">명단과 이름이 맞지 않는 기록: ${R.unmatched.moverun ? `무브런 ${R.unmatched.moverun}판 ` : ''}${R.unmatched.edugame ? `에듀 게임 ${R.unmatched.edugame}판` : ''} — 게임할 때 학생 이름(또는 로그인)으로 하면 여기에 모여요.</p>` : ''}
        </section>

        ${care.length ? `<section class="card bd-sec"><h2>${icon('heart')}살펴볼 학생 <span class="pill coral">${care.length}명</span></h2><div class="bd-care">${care.map(o => `<button class="bd-cc" data-sid="${esc(o.s.id)}"><b>${esc(o.s.name)}</b>${o.flags.filter(f => f.lv >= 2).map(f => `<span class="pill ${f.lv >= 3 ? 'coral' : 'gold'}">${esc(f.t)}</span>`).join('')}</button>`).join('')}</div></section>` : ''}

        <section class="card bd-sec"><h2>${icon('users')}학생별 성취 <span class="small muted">제목을 누르면 정렬 · 학생을 누르면 프로필</span></h2>
          <div class="tbl-wrap bd-tbl"><table><thead><tr>${COLS.map(c => `<th data-k="${c[0]}" class="${['no', 'pts'].includes(c[0]) ? 'r' : ''} ${sortK === c[0] ? 'on' : ''}">${c[1]}${sortK === c[0] ? (sortD > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}</tr></thead>
          <tbody>${rows.map(o => `<tr data-sid="${esc(o.s.id)}">${COLS.map(c => cell(c[0], o)).join('')}</tr>`).join('')}</tbody></table></div>
        </section>

        <section class="card bd-sec"><h2>${icon('clock')}최근 기록 <span class="small muted">모든 프로그램</span></h2>
          <div class="chips" id="bd-f"><button class="chip ${fprog ? '' : 'on'}" data-f="">전체 ${R.ev.length}</button>${Object.entries(PROGS).map(([k, g]) => { const c = R.ev.filter(e => e.prog === k).length; return c ? `<button class="chip ${fprog === k ? 'on' : ''}" data-f="${k}">${g.ic} ${g.n} ${c}</button>` : ''; }).join('')}</div>
          <div class="bd-ev">${evs.length ? evs.map(e => `<div class="list-row small" data-sid="${esc(e.sid)}"><span>${PROGS[e.prog].ic}</span><b>${esc(Class.name(e.sid))}</b><span class="grow">${esc(e.text)}</span><span class="muted">${ago(e.ts)}</span></div>`).join('') : '<p class="muted small">이 기간의 기록이 없어요.</p>'}</div>
        </section>
        <p class="small muted bd-foot">· 같은 브라우저(이 컴퓨터)에 저장된 기록을 모아요. 다른 컴퓨터의 기록은 설정의 백업·복원으로 합쳐 주세요.<br>· 크로마키·3D 스튜디오·고전 라디오·VoiceCanvas처럼 선생님이 화면에 띄우는 프로그램은 학생별 기록이 없어요. 고전 라디오 퀴즈는 에듀 게임·무브런·퀴즈쇼로 풀면 여기에 모여요.<br>· 웹 프로그램(퀴즈 탐험대 등)은 돌아와서 준 활동 점수가 ⭐ 매직 점수에 모여요.</p>`;

        const wz = root.querySelector('#bd-wiz'); if (wz) wz.onclick = () => MC.startWizard && MC.startWizard();
        root.onclick = async e => {
          const th = e.target.closest('th[data-k]'); if (th) { if (sortK === th.dataset.k) sortD = -sortD; else { sortK = th.dataset.k; sortD = ['no', 'name'].includes(sortK) ? 1 : -1; } return draw(); }
          const f = e.target.closest('[data-f]'); if (f) { fprog = f.dataset.f; return draw(); }
          const pu = e.target.closest('[data-pull]'); if (pu) { e.stopPropagation(); if (pu.dataset.pull === 'moverun' && MC.MoveRun) MC.MoveRun.pull(window); if (pu.dataset.pull === 'edugame' && MC.Fusion) MC.Fusion.EG.pull(null); return; }
          const pg = e.target.closest('[data-prog]'); if (pg) { const g = PROGS[pg.dataset.prog]; if (g.app) return MC.openApp(g.app, {}); if (pg.dataset.prog === 'eval') return openClassOS(); if (g.go) return MC.go(g.go); return; }
          const kg = e.target.closest('[data-kgo]'); if (kg && kg.dataset.kgo) return MC.go(kg.dataset.kgo);
          const r = e.target.closest('[data-sid]'); if (r) return MC.go('student-' + r.dataset.sid);
        };
      };
      draw();
      // 다른 창·프로그램에서 기록이 바뀌면 바로 다시 그리기
      let tm = 0; const re = () => { clearTimeout(tm); tm = setTimeout(() => { if (!document.querySelector('.modal-back')) draw(); }, 400); };
      const onSt = e => { if (e.key && /^(magicclass-plus:v1|eduquiz:|ma\.records|classos\.teacher)/.test(e.key)) re(); };
      window.addEventListener('storage', onSt);
      const offs = [bus.on('points', re), bus.on('lib', re)];
      return () => { clearTimeout(tm); window.removeEventListener('storage', onSt); offs.forEach(f => typeof f === 'function' && f()); };
    }
  };
  function kpi(ic, k, v, d, go) { return `<button class="stat bd-k" data-kgo="${go || ''}"><div class="k"><span>${ic}</span>${esc(k)}</div><div class="v">${v}</div><div class="d">${esc(d)}</div></button>`; }
  function progCard(k, g, x, n, pend) {
    let main = '', sub = '';
    if (k === 'points') { main = `${x.sum > 0 ? '+' : ''}${x.sum}점`; sub = `${x.who}/${n}명 · ${x.n}번`; }
    else if (k === 'att') { main = x.rate == null ? '-' : `출석률 ${x.rate}%`; sub = x.n ? `결석·지각·조퇴 ${x.n}건` : '특이사항 없음'; }
    else if (k === 'diary') { main = `${x.n}번`; sub = `${x.who}/${n}명${x.avg != null ? ` · 평균 ${moodOf(Math.round(x.avg)).e}` : ''}`; }
    else if (k === 'task') { main = x.rate == null ? '-' : `완료 ${x.rate}%`; sub = `평가 ${x.n}건`; }
    else if (k === 'write') { main = `${x.n}편`; sub = `${x.who}/${n}명${x.avg != null ? ` · 평균 ${x.avg}점` : ''}`; }
    else if (k === 'eval') { main = x.avg != null ? `평균 ${x.avg}점` : '-'; sub = `${x.who}/${n}명 입력`; }
    else { main = x.tot ? `정답률 ${pct(x.ok, x.tot)}%` : `${x.n}번`; sub = `${x.who}/${n}명 · ${x.n}번`; }
    return `<button class="bd-prog" data-prog="${k}" style="--c:${g.c}" title="${esc(g.d)}"><span class="ic">${g.ic}</span><span class="grow"><b>${esc(g.n)}</b><span class="m">${esc(main)}</span><small>${esc(sub)}${x.last ? ` · ${ago(x.last)}` : ''}</small></span>${pend ? `<span class="bd-pend" data-pull="${k}" role="button">새 기록 ${pend}판 → 점수로</span>` : ''}</button>`;
  }
  function openClassOS() {
    try { if (window.parent !== window && window.parent.openApp) return window.parent.openApp('grades', {}); } catch (e) { }
    UI.toast('평가 점수는 CLASS·OS 첫 화면의 성적표에서 넣어요'); if (window.MC_MODE !== 'embed') setTimeout(() => { location.href = 'index.html'; }, 900);
  }

  /* ======================= 엑셀 ======================= */
  function exportXlsx(R) {
    const head = ['번호', '이름', '매직 점수(기간)', '누적 점수', '결석', '지각', '조퇴', '마음일기', '과제 완료', '과제 수', '제출물', '글쓰기(편)', '글쓰기 평균', '퀴즈쇼·키오스크 정답률', '퀴즈 횟수', '무브런 판수', '무브런 정답률', '무브런 최고', '에듀 게임 판수', '에듀 게임 퀴즈 정답률', '에듀 게임 최고', '평가 평균', '최근 활동', '살펴볼 점'];
    const rows = R.rows.map(o => [o.s.no, o.s.name, o.pts.plus - o.pts.minus, Class.earned(o.s.id), o.att.absent, o.att.late, o.att.early, o.diary.n, o.task.done, o.task.n, o.sub.n ? `${o.sub.done}/${o.sub.n}` : '',
      o.write.n, o.write.fb.length ? Math.round(sum(o.write.fb) / o.write.fb.length) : '', pct(o.quiz.ok, o.quiz.tot) ?? '', o.quiz.n, o.moverun.n, pct(o.moverun.ok, o.moverun.tot) ?? '', o.moverun.best || '',
      o.edugame.n, pct(o.edugame.ok, o.edugame.tot) ?? '', o.edugame.best || '', o.eval && o.eval.avg != null ? o.eval.avg : '', o.last ? new Date(o.last).toLocaleString('ko-KR') : '', o.flags.map(f => f.t).join(', ')]);
    const evRows = [['시각', '학생', '프로그램', '내용']].concat(R.ev.map(e => [new Date(e.ts).toLocaleString('ko-KR'), Class.name(e.sid), PROGS[e.prog].n, e.text]));
    const pname = (PERIODS.find(p => p[0] === R.r.p) || ['', '전체'])[1];
    const fname = `${S().cls.name}_성장대시보드_${pname}_${today()}`.replace(/[\\/:*?"<>|\s]+/g, '_');
    if (!window.XLSX) { UI.download(fname + '.csv', '﻿' + [head].concat(rows).map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n'), 'text/csv'); return; }
    const wb = XLSX.utils.book_new();
    const a = XLSX.utils.aoa_to_sheet([head].concat(rows)); a['!cols'] = head.map((h, i) => ({ wch: i === 1 ? 10 : i === head.length - 1 ? 40 : 12 }));
    const b = XLSX.utils.aoa_to_sheet(evRows); b['!cols'] = [{ wch: 20 }, { wch: 10 }, { wch: 14 }, { wch: 60 }];
    XLSX.utils.book_append_sheet(wb, a, '학생별 요약'); XLSX.utils.book_append_sheet(wb, b, '활동 기록');
    UI.download(fname + '.xlsx', new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    UI.toast('엑셀 파일로 내려받았어요');
  }

  /* ======================= 학생 프로필에 넣는 칸 ======================= */
  function profileSection(sid) {
    const R = collect('all'), o = R.rows.find(x => x.s.id === sid); if (!o) return '';
    const t = acc(o), evs = R.ev.filter(e => e.sid === sid && e.prog !== 'points').slice(0, 12);
    const srcs = Object.entries(o.pts.src).sort((a, b) => b[1] - a[1]).slice(0, 6);
    return `<section class="card s12 bd-prof"><h2>${icon('chart')}프로그램별 성취 <button class="more" data-go="board">성장 대시보드 →</button></h2>
      <div class="kv bd-kv">
        <div><b>${t.tot ? pct(t.ok, t.tot) + '%' : '-'}</b><span>퀴즈·게임 정답률 · ${o.quiz.n + o.moverun.n + o.edugame.n}번</span></div>
        <div><b>${o.quiz.n ? `${pct(o.quiz.ok, o.quiz.tot)}%` : '-'}</b><span>❓ 퀴즈쇼·키오스크 ${o.quiz.n}번</span></div>
        <div><b>${o.moverun.n ? (o.moverun.tot ? pct(o.moverun.ok, o.moverun.tot) + '%' : o.moverun.n + '판') : '-'}</b><span>🕹️ 무브런 ${o.moverun.n}판${o.moverun.best ? ` · 최고 ${o.moverun.best.toLocaleString()}` : ''}</span></div>
        <div><b>${o.edugame.n ? (o.edugame.tot ? pct(o.edugame.ok, o.edugame.tot) + '%' : o.edugame.n + '판') : '-'}</b><span>🎮 에듀 게임 ${o.edugame.n}판${o.edugame.best ? ` · 최고 ${o.edugame.best.toLocaleString()}` : ''}</span></div>
        <div><b>${o.write.n}편</b><span>🌲 글쓰기${o.write.fb.length ? ` · 평균 ${Math.round(sum(o.write.fb) / o.write.fb.length)}점` : ''}</span></div>
        <div><b>${o.task.n ? `${o.task.done}/${o.task.n}` : '-'}</b><span>📚 과제 완료${o.task.a ? ` · ◎ ${o.task.a}` : ''}</span></div>
        <div><b>${o.eval && o.eval.avg != null ? o.eval.avg : '-'}</b><span>📝 평가 평균${o.eval ? ` · ${o.eval.got}/${o.eval.n}개` : ''}</span></div>
        <div><b>${o.flags.length ? o.flags.length : '없음'}</b><span>살펴볼 점${o.flags[0] ? ' · ' + esc(o.flags[0].t) : ''}</span></div>
      </div>
      ${srcs.length ? `<div class="chips" style="margin-top:12px">${srcs.map(([k, v]) => `<span class="chip">⭐ ${esc(SRC[k] || k)} ${v > 0 ? '+' : ''}${v}</span>`).join('')}</div>` : ''}
      ${evs.length ? `<div class="bd-ev" style="margin-top:10px">${evs.map(e => `<div class="list-row small"><span>${PROGS[e.prog].ic}</span><span class="grow">${esc(e.text)}</span><span class="muted">${ago(e.ts)}</span></div>`).join('')}</div>` : '<p class="muted small" style="margin:10px 0 0">아직 프로그램 활동 기록이 없어요.</p>'}
    </section>`;
  }

  /** CLASS·OS 배지용: 살펴볼 학생 수 (lv 2 이상) */
  function careCount() { try { return collect('7').rows.filter(o => o.flags.some(f => f.lv >= 2)).length; } catch (e) { return 0; } }

  MC.Results = { collect, programs, range, PROGS, profileSection, careCount };
})();
