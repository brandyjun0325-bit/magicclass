/* 통합 문제 — 문제 템플릿 하나로 모든 프로그램에 같은 문제를 내고, 결과는 한곳에
   - 템플릿: 매직클래스 통합 문제 템플릿.xlsx (번호·유형·문제·보기1~4·정답·해설·힌트) → 자료 만들기에 올리면 자료창고 퀴즈
   - 출제: [모든 프로그램에 출제] 한 번 → 학생 키오스크·퀴즈쇼·무브런·에듀 게임·구름섬·도트 게임·페르소나 스쿨
     (아직 한 번도 열지 않은 프로그램은 '출제 대기'로 두었다가 그 프로그램을 열 때 들어가요)
   - 결과: 프로그램마다 같은 문항 번호로 되돌려 모아 문항별·학생별 정답률 → 성장 대시보드 '문제별 결과'와 자료 화면
   MC.QBank = { template, deploy, flush, results, panel, quizzes, PROGS } */
(function () {
  'use strict';
  const { icon, esc, UI, S, State, Class, Sound, uid, ago } = MC;
  const Lib = MC.Lib;
  const rd = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : (JSON.parse(v) || d); } catch (e) { return d; } };
  const norm = t => String(t || '').replace(/\s+/g, '').toLowerCase();
  const pct = (c, t) => t ? Math.round(c / t * 100) : null;
  const PROGS = {
    quiz: ['❓', '퀴즈쇼·키오스크', '#3b82f6'], moverun: ['🕹️', '무브런', '#f97316'], edugame: ['🎮', '에듀 게임', '#8b5cf6'],
    cloud: ['☁️', '구름섬', '#0ea5e9'], dot: ['👾', '도트 게임', '#ef4444'], persona: ['🏫', '페르소나 스쿨', '#6366f1']
  };
  const qb = () => { const st = S(); if (!st.qbank || typeof st.qbank !== 'object') st.qbank = {}; st.qbank.queue = st.qbank.queue || {}; st.qbank.sent = st.qbank.sent || {}; return st.qbank; };

  /* ======================= 통합 문제 템플릿 ======================= */
  const HEAD = ['번호', '유형', '문제', '보기1', '보기2', '보기3', '보기4', '정답', '해설', '힌트'];
  const EX = [
    [1, '객관식', '식물이 빛을 받아 양분을 만드는 과정은?', '호흡', '광합성', '증산', '발아', '2', '잎의 엽록체에서 빛 에너지로 양분을 만들어요.', '잎이 초록색인 까닭'],
    [2, 'OX', '물은 100℃에서 끓는다. (1기압)', '', '', '', '', 'O', '1기압에서 물의 끓는점은 100℃예요.', ''],
    [3, '단답', '우리나라의 수도는?', '', '', '', '', '서울|서울특별시', '정답이 여러 개면 | 로 나눠 써요.', '경복궁이 있는 도시'],
    [4, '객관식', '다음 중 가장 큰 수는?', '0.65', '0.7', '0.59', '0.07', '0.7', '정답은 번호(2) 또는 보기 글자(0.7)로 써도 돼요.', '']
  ];
  const GUIDE = [
    ['칸', '쓰는 법', '어디에 쓰여요'],
    ['번호', '1, 2, 3 … (비워도 돼요)', '문항 순서'],
    ['유형', '객관식 · OX · 단답 (비우면 정답 모양으로 알아서)', '모든 프로그램'],
    ['문제', '200자 이내', '모든 프로그램'],
    ['보기1~4', '객관식만. 2~4개 (보기5·6도 쓸 수 있지만 무브런·도트 게임·페르소나 스쿨은 4개까지만)', '객관식'],
    ['정답', '객관식: 번호(1~4) 또는 보기 글자 · OX: O 또는 X · 단답: 여러 답은 | 로 (예: 서울|서울특별시)', '채점'],
    ['해설', '맞히거나 틀린 뒤 보여 줘요', '퀴즈쇼·에듀 게임·구름섬·도트 게임·페르소나 스쿨'],
    ['힌트', '풀기 전에 볼 수 있어요 (선택)', '에듀 게임·구름섬'],
    ['', '', ''],
    ['프로그램', '들어가는 문항', '학생 결과'],
    ['학생 키오스크·퀴즈쇼', '모든 유형', '학생별·문항별'],
    ['무브런 (나만의 퀴즈·몸으로 OX)', '객관식(4지 이하)·OX', '학생별 점수·문항별 정답률'],
    ['에듀 게임 스테이션', '모든 유형', '학생별·문항별'],
    ['구름섬 지식 탐험대', '모든 유형 (고른 섬의 수호자 문제)', '학생별·문항별'],
    ['도트 게임 메이커', '객관식(4지 이하)·OX', '학생별·문항별'],
    ['페르소나 스쿨', '객관식(4지 이하)·OX (활동 장소 퀴즈)', '문항별 (학생별은 덕목·활동 점수)']
  ];
  function template() {
    const name = '매직클래스 통합 문제 템플릿';
    if (!window.XLSX) { UI.download(name + '.csv', '﻿' + [HEAD].concat(EX).map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n'), 'text/csv'); return; }
    const wb = XLSX.utils.book_new();
    const a = XLSX.utils.aoa_to_sheet([HEAD].concat(EX)); a['!cols'] = [6, 8, 44, 12, 12, 12, 12, 16, 36, 24].map(w => ({ wch: w }));
    const b = XLSX.utils.aoa_to_sheet(GUIDE); b['!cols'] = [{ wch: 26 }, { wch: 70 }, { wch: 36 }];
    XLSX.utils.book_append_sheet(wb, a, '문제'); XLSX.utils.book_append_sheet(wb, b, '쓰는 법');
    UI.download(name + '.xlsx', new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    UI.toast('통합 문제 템플릿을 내려받았어요 — 채워서 [자료 만들기]에 올리면 돼요', 3500);
  }

  /* ======================= 한 번에 출제 ======================= */
  /** 프로그램별 '지금 넣을 수 있나' */
  const M = () => MC.More || {};
  const TARGETS = [
    { k: 'kiosk', ic: '📱', n: '학생 키오스크', d: '교실 태블릿에서 이름 누르고 풀기 (퀴즈쇼 큰 화면도 바로 가능)' },
    { k: 'moverun', ic: '🕹️', n: '무브런', d: '나만의 퀴즈·몸으로 OX (객관식 4지 이하·OX)' },
    { k: 'edugame', ic: '🎮', n: '에듀 게임 스테이션', d: '게임 15종 속 퀴즈 (모든 유형)' },
    { k: 'cloudquest', ic: '☁️', n: '구름섬 지식 탐험대', d: '고른 섬의 수호자 문제 (모든 유형)', island: true },
    { k: 'dotgame', ic: '👾', n: '도트 게임 메이커', d: '게임 속 퀴즈 + 우리 반 클래스에 배정 (객관식 4지 이하·OX)' },
    { k: 'persona', ic: '🏫', n: '페르소나 스쿨', d: '활동 장소 상황 퀴즈 (내 PC 서버 연결 필요)' }
  ];
  function ready(k) {
    const m = M(), st = S();
    if (k === 'moverun') return !!rd('ma.content', null);
    if (k === 'cloudquest') return !!(m.CQ && m.CQ.cls(null));
    if (k === 'dotgame') return !!(rd('dotGameMaker.v1', null) && m.DG && m.DG.cls(null));
    if (k === 'persona') return !!(m.PS && m.PS.token() && (st.persona || {}).code);
    return true;
  }
  /** 화면이 닫혀 있어도 넣을 수 있는 곳은 바로, 아니면 출제 대기. 결과 문구 */
  async function deployTo(k, x, opt, w) {
    opt = opt || {}; const m = M(), st = S();
    if (k === 'kiosk') {
      st.kq = st.kq || []; const ex = st.kq.find(q => q.lib === x.id && q.on);
      if (!ex) st.kq.unshift({ id: uid(), lib: x.id, on: true, ts: Date.now(), pt: 1, retry: false });
      Lib.use(x, 'kiosk'); State.save(true); return '키오스크에 냈어요';
    }
    if (k === 'edugame') { const set = MC.Fusion.EG.push(w || null, x); Lib.use(x, 'edugame'); return set.questions.length ? `${set.questions.length}문항` : '넣을 문항 없음'; }
    if (k === 'moverun') {
      if (w && MC.INTEG.moverun) return MC.INTEG.moverun.send(w, { lib: x }) ? '나만의 퀴즈에 넣었어요' : '준비 안 됨';
      const c = rd('ma.content', null); if (!c) return null;
      const set = MC.MoveRun.toSet(x); if (!set.questions.length) return '넣을 문항 없음 (객관식 4지 이하·OX만)';
      c.quizSets = [set].concat((c.quizSets || []).filter(s => s.id !== set.id)).slice(0, 60);
      const ox = set.questions.filter(q => q.type === 'ox').map(q => ({ q: q.q, a: q.answer === 0 ? 'O' : 'X', ex: q.ex }));
      if (ox.length) { const have = new Set((c.ox || []).map(o => o.q)); c.ox = ox.filter(o => !have.has(o.q)).concat(c.ox || []).slice(0, 300); }
      localStorage.setItem('ma.content', JSON.stringify(c));
      st.moverun = st.moverun || {}; st.moverun.sets = st.moverun.sets || {}; st.moverun.sets[set.id] = x.id; Lib.use(x, 'moverun'); State.save(true);
      return `${set.questions.length}문항`;
    }
    if (k === 'cloudquest') { const n = m.CQ.put(w || null, x, opt.island || 0, opt.rep !== false); return n == null ? null : n ? `${n}문항` : '넣을 문항 없음'; }
    if (k === 'dotgame') { const r = m.DG.put(w || null, x, opt.rep !== false, true); return r == null ? null : r.n ? `${r.n}문항${r.assigned ? ' · 우리 반 클래스에 배정' : ' (맵에 시작 위치를 놓고 [게임 배정]을 눌러 주세요)'}` : '넣을 문항 없음 (객관식 4지 이하·OX만)'; }
    if (k === 'persona') { if (!ready('persona')) return null; const n = await m.PS.putQuiz(x, '', false); return n ? `${n}문항` : '넣을 문항 없음'; }
    return null;
  }
  const PROG_OF = { kiosk: 'quiz', moverun: 'moverun', edugame: 'edugame', cloudquest: 'cloud', dotgame: 'dot', persona: 'persona' };
  function deploy(x) {
    if (!x || x.type !== 'quiz' || !(x.body.items || []).length) return UI.toast('퀴즈 자료만 출제할 수 있어요');
    const its = M().items ? M().items(x) : [], kinds = { mc: 0, ox: 0, short: 0, bad: 0 }; its.forEach(q => { if (!q) kinds.bad++; else kinds[q.kind]++; });
    const big = its.filter(q => q && q.kind === 'mc' && q.ch.length > 4).length;
    const cls = M().CQ && M().CQ.cls(null), prevIsl = ((S().cloudquest || {}).sets || {})[x.id];
    const sent = qb().sent[x.id] || {};
    const body = UI.el(`<div class="col">
      <div class="qb-sum"><b>${esc(x.title)}</b><span>객관식 ${kinds.mc} · OX ${kinds.ox} · 단답 ${kinds.short}${kinds.bad ? ` · <span class="coral-t">형식 오류 ${kinds.bad}</span>` : ''}${big ? ` · 보기 5개 이상 ${big}문항(일부 프로그램 제외)` : ''}</span></div>
      <div class="qb-tg">${TARGETS.map(t => { const r = ready(t.k); return `<label class="qb-t"><input type="checkbox" data-k="${t.k}" ${t.k === 'persona' && !r ? '' : 'checked'}><span class="qb-ic">${t.ic}</span><span class="grow"><b>${t.n}</b><small>${esc(t.d)}</small>${t.island && cls ? `<select class="input qb-isl" data-isl>${cls.islands.map((isl, i) => `<option value="${i}" ${(prevIsl != null ? +prevIsl : 0) === i ? 'selected' : ''}>${i + 1}. ${esc(isl.name)}</option>`).join('')}</select>` : ''}</span><span class="pill ${r ? 'mint' : 'gray'}">${r ? (sent[t.k] ? `다시 출제 · ${ago(sent[t.k])}` : '바로 출제') : t.k === 'persona' ? '연결 필요' : '처음 열 때 들어감'}</span></label>`; }).join('')}</div>
      <p class="small muted" style="margin:0">모든 프로그램이 같은 문항 번호를 써서, 어디서 풀든 결과가 성장 대시보드의 <b>문제별 결과</b>와 이 자료 화면에 함께 모여요.</p></div>`);
    UI.modal({ title: '🚀 모든 프로그램에 출제', body, wide: true, buttons: [{ label: '취소', cls: 'ghost' }, { label: '출제하기', onClick: async bd => {
      const picks = [...bd.querySelectorAll('[data-k]:checked')].map(i => i.dataset.k); if (!picks.length) { UI.toast('출제할 프로그램을 골라 주세요'); return false; }
      const isl = bd.querySelector('[data-isl]'), opt = { island: isl ? +isl.value : 0 };
      const out = [], q = qb();
      for (const k of picks) {
        let r = null; try { r = await deployTo(k, x, opt); } catch (e) { r = '실패: ' + e.message; }
        const t = TARGETS.find(y => y.k === k);
        if (r == null) { if (k === 'persona') { out.push([t, '페르소나 스쿨 연결 화면에서 로그인·우리 반 연결 뒤 다시 출제해 주세요', 'gray']); continue; } q.queue[k] = [...new Set((q.queue[k] || []).concat(x.id))]; q.opt = q.opt || {}; q.opt[x.id] = opt; out.push([t, '출제 대기 — 이 프로그램을 처음 열 때 들어가요', 'gold']); }
        else { q.sent[x.id] = Object.assign(q.sent[x.id] || {}, { [k]: Date.now() }); out.push([t, r, /실패/.test(r) ? 'coral' : 'mint']); }
      }
      State.save(); Sound.play('tada'); Class.log('lib', `'${x.title}' 모든 프로그램에 출제 (${picks.length}곳)`);
      UI.modal({ title: '출제 결과', body: `<div class="col">${out.map(([t, r, c]) => `<div class="list-row"><span>${t.ic}</span><b>${esc(t.n)}</b><span class="grow"></span><span class="pill ${c}">${esc(r)}</span></div>`).join('')}</div>`, buttons: [{ label: '문제별 결과 보기', cls: 'ghost', onClick: () => MC.go('board-q~' + x.id) }, { label: '확인' }] });
    } }] });
  }
  /** 프로그램 화면이 열렸을 때 출제 대기 넣기 (frame.js가 부름) */
  async function flush(id, w, api) {
    const q = qb(), list = (q.queue[id] || []).slice(); if (!list.length) return;
    q.queue[id] = []; const done = [];
    for (const lid of list) { const x = Lib.get(lid); if (!x) continue; try { const r = await deployTo(id, x, (q.opt || {})[lid], w); if (r) { done.push(x.title); q.sent[lid] = Object.assign(q.sent[lid] || {}, { [id]: Date.now() }); } else q.queue[id].push(lid); } catch (e) { q.queue[id].push(lid); } }
    State.save(true);
    if (done.length && api) api.say(`✓ 출제 대기였던 '${done.join("', '")}'을 넣었어요`);
  }

  /* ======================= 결과 모으기 ======================= */
  /** 퀴즈 x를 모든 프로그램에서 푼 결과 → 문항별·학생별 */
  function results(x) {
    const its = (x.body && x.body.items) || [], n = its.length, st = S(), m = M();
    const qs = its.map((q, i) => ({ i, q: q.q, kind: q.kind, by: {}, t: 0, c: 0 }));
    const byText = new Map(); its.forEach((q, i) => { const k = norm(q.q); if (k && !byText.has(k)) byText.set(k, i); });
    const stu = new Map(), P = {}, since = +(st.cls.since || 0);
    const prog = k => (P[k] = P[k] || { t: 0, c: 0, who: new Set(), last: 0 });
    const person = s => { let o = stu.get(s.id); if (!o) { o = { s, t: 0, c: 0, progs: new Set(), q: {}, last: 0, score: {} }; stu.set(s.id, o); } return o; };
    /** 문항 i를 t번 풀어 c번 맞힘 (sid 있으면 학생에게도) */
    const add = (k, i, t, c, s, ts) => {
      if (i == null || i < 0 || i >= n || !t) return;
      const q = qs[i], b = q.by[k] = q.by[k] || { t: 0, c: 0 }; b.t += t; b.c += c; q.t += t; q.c += c;
      const p = prog(k); p.t += t; p.c += c; if (ts > p.last) p.last = ts;
      if (s) { p.who.add(s.id); const o = person(s); o.t += t; o.c += c; o.progs.add(k); const qq = o.q[i] = o.q[i] || { t: 0, c: 0 }; qq.t += t; qq.c += c; if (ts > o.last) o.last = ts; }
    };
    /** 학생 점수만 (문항을 알 수 없는 기록) */
    const addS = (k, s, t, c, ts) => { if (!s || !t) return; const o = person(s); o.progs.add(k); const sc = o.score[k] = o.score[k] || { t: 0, c: 0 }; sc.t += t; sc.c += c; if (ts > o.last) o.last = ts; prog(k).who.add(s.id); };
    // 퀴즈쇼·키오스크
    (st.quizRes || []).filter(r => r.lib === x.id && (r.ts || 0) >= since).forEach(r => { const s = Class.byId(r.sid); (r.ok || []).forEach((ok, i) => { if (r.ans && r.ans[i] == null) return; add('quiz', i, 1, ok ? 1 : 0, s, r.ts); }); });
    // 무브런: 문항별은 반 전체(x.mr), 학생은 판 점수
    Object.entries(x.mr || {}).forEach(([i, v]) => add('moverun', +i, +v.t || 0, +v.c || 0, null, 0));
    if (MC.MoveRun) { const sid = MC.MoveRun.toSet(x).id; rd('ma.records', []).forEach(r => { if (!r || r.game !== 'my-quiz:' + sid || r.at < since) return; addS('moverun', MC.MoveRun.match(r.nickname), +r.total || 0, +r.correct || 0, r.at); }); }
    // 에듀 게임: 문항 번호 mcq{i}
    if (MC.Fusion) { const setId = MC.Fusion.EG.sid(x); (rd('eduquiz:v1', {}).sessions || []).forEach(se => { const ts = se && (se.end || se.ts); if (!se || se.setId !== setId || ts < since) return; const s = MC.Fusion.EG.match(se); (se.answers || []).forEach(a => { const mm = /^mcq(\d+)$/.exec(a.q || ''); if (mm) add('edugame', +mm[1], 1, a.ok ? 1 : 0, s, ts); }); }); }
    // 구름섬: 문항 번호 mc_{자료}_{i}
    if (m.CQ) { const c = m.CQ.cls(null), pre = m.cqId(x, '').replace(/_$/, '_'), nos = m.numbered ? new Map(m.numbered(99).map(o => [o.no, o.s])) : new Map();
      if (c) Object.values(c.students || {}).forEach(stx => { const s = nos.get(+stx.num), p = stx.progress || {}; Object.entries(p.attempts || {}).forEach(([qid, a]) => { if (qid.indexOf(pre) !== 0) return; add('cloud', +qid.slice(pre.length), +a.t || 0, +a.c || 0, s, +p.last || 0); }); }); }
    // 도트 게임: 판 기록의 문항 → 문제 글자로 맞춰 찾기
    if (m.DG) { const c = m.DG.cls(null), nos = new Map(m.numbered(999).map(o => [o.no, o.s]));
      if (c && c.project) { const quizzes = c.project.quizzes || []; (c.records || []).forEach(r => { const ts = Date.parse(r.at) || 0; if (ts < since || r.gameId !== c.gameId) return; const s = nos.get(+r.no); (r.answers || []).forEach(a => { const qz = quizzes[a[0]]; if (!qz) return; const i = byText.get(norm(qz.q)); if (i != null) add('dot', i, 1, a[1] ? 1 : 0, s, ts); }); }); } }
    // 페르소나 스쿨: 문항별(반 전체) — 연결 화면에서 마지막으로 불러온 결과
    const rep = (st.persona || {}).report; if (rep && rep.questions) rep.questions.forEach(q => { const mm = m.psId ? q.id && q.id.indexOf(m.psId(x, '')) === 0 : false; const i = mm ? +q.id.slice(m.psId(x, '').length) : byText.get(norm(q.q)); if (i != null && q.c != null) add('persona', i, (q.c || 0) + (q.w || 0), q.c || 0, null, rep.at || 0); });
    const tot = { t: 0, c: 0 }; qs.forEach(q => { tot.t += q.t; tot.c += q.c; });
    const students = [...stu.values()].map(o => { let t = o.t, c = o.c; Object.values(o.score).forEach(v => { t += v.t; c += v.c; }); return Object.assign(o, { T: t, C: c, rate: pct(c, t), progs: [...o.progs] }); });
    return { x, n, qs, P, tot, students, any: tot.t > 0 || students.length > 0 };
  }
  /** 결과가 있는 퀴즈 (최근 활동 순) */
  function quizzes() {
    return Lib.all().filter(x => x.type === 'quiz' && (x.body.items || []).length).map(x => { const R = results(x); const last = Math.max(0, ...Object.values(R.P).map(p => p.last), ...R.students.map(o => o.last)); return { x, R, last }; }).filter(o => o.R.any).sort((a, b) => b.last - a.last);
  }

  /* ======================= 결과 화면 조각 ======================= */
  const bar = (v, w) => v == null ? '<span class="muted">-</span>' : `<span class="bd-acc" style="--p:${v}%;--c:${v < 60 ? 'var(--coral)' : v < 80 ? 'var(--gold)' : 'var(--mint)'}${w ? `;min-width:${w}px` : ''}"><b>${v}%</b></span>`;
  /** 문제별 결과 (대시보드·자료 화면 함께) */
  function panel(R, opt) {
    opt = opt || {};
    const used = Object.keys(PROGS).filter(k => R.P[k]);
    const hard = R.qs.filter(q => q.t).map(q => ({ q, r: q.c / q.t })).filter(o => o.r < 0.6).sort((a, b) => a.r - b.r);
    const studs = R.students.slice().sort((a, b) => (a.rate == null) - (b.rate == null) || (a.rate || 0) - (b.rate || 0));
    return `<div class="qb-p">
      <div class="qb-kpi"><div><b>${R.tot.t ? pct(R.tot.c, R.tot.t) + '%' : '-'}</b><span>모든 프로그램 정답률</span></div><div><b>${R.tot.t}</b><span>풀이 수 (문항 기준)</span></div><div><b>${R.students.length}</b><span>푼 학생</span></div><div><b>${hard.length}</b><span>정답률 60% 미만 문항</span></div></div>
      <div class="chips" style="margin:8px 0">${used.length ? used.map(k => `<span class="chip" style="--c:${PROGS[k][2]}">${PROGS[k][0]} ${PROGS[k][1]} ${R.P[k].t ? pct(R.P[k].c, R.P[k].t) + '% · ' + R.P[k].t + '번' : R.P[k].who.size + '명'}</span>`).join('') : '<span class="muted small">아직 푼 기록이 없어요</span>'}</div>
      <div class="tbl-wrap"><table class="qb-tbl"><thead><tr><th class="r">#</th><th>문제</th><th>전체</th>${used.map(k => `<th title="${PROGS[k][1]}">${PROGS[k][0]}</th>`).join('')}</tr></thead><tbody>
        ${R.qs.map(q => `<tr class="${q.t && q.c / q.t < 0.6 ? 'qb-hard' : ''}"><td class="r">${q.i + 1}</td><td class="qb-q">${esc(String(q.q).slice(0, 60))}<small class="muted"> ${q.kind === 'mc' ? '객관식' : q.kind === 'ox' ? 'OX' : '단답'}</small></td><td>${bar(pct(q.c, q.t), 70)}<small>${q.t ? q.t + '번' : ''}</small></td>${used.map(k => { const b = q.by[k]; return `<td>${b && b.t ? `${pct(b.c, b.t)}%<small class="muted"> ${b.t}</small>` : '<span class="muted">-</span>'}</td>`; }).join('')}</tr>`).join('')}
      </tbody></table></div>
      ${studs.length ? `<details ${opt.open ? 'open' : ''} style="margin-top:10px"><summary class="small"><b>학생별</b> (정답률 낮은 순) — 어느 프로그램에서 풀었는지</summary><div class="qb-stu">${studs.map(o => { const weak = Object.entries(o.q).filter(([, v]) => v.t && v.c / v.t < 0.5).map(([i]) => +i + 1).slice(0, 5); return `<div class="list-row small" data-sid="${esc(o.s.id)}">${MC.Char ? MC.Char.svgOf(o.s.id, 24) : ''}<b>${esc(o.s.name)}</b><span>${bar(o.rate, 60)}</span><small class="muted">${o.C}/${o.T}</small><span class="grow">${o.progs.map(k => PROGS[k][0]).join(' ')}</span>${weak.length ? `<span class="pill coral">틀린 문항 ${weak.join(', ')}번</span>` : ''}</div>`; }).join('')}</div></details>` : ''}
    </div>`;
  }

  MC.QBank = { template, deploy, deployTo, flush, results, quizzes, panel, PROGS, TARGETS };
})();
