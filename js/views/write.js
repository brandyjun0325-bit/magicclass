/* 글쓰기 숲 — 글감 → 과제 내기 → 학생 키오스크에서 쓰기 → 자동 피드백(맞춤법·5영역) → 선생님 확인 → 문집
   「글숲 v1.0」의 글감 36개·맞춤법 검사·기본 피드백 엔진을 그대로 옮겨 왔어요. AI를 연결하면 더 자세한 피드백도 가능해요. */
(function () {
  'use strict';
  const { icon, esc, UI, S, State, Class, uid, ago, today, views, Sound } = MC;
  const W = window.MC_WRITE, Lib = MC.Lib;
  const ST = { draft: ['쓰는 중', 'gray'], submitted: ['제출', 'blue'], returned: ['고쳐 쓰기', 'gold'], done: ['완료', 'mint'] };
  const A = () => { const s = S(); if (!s.wassign) s.wassign = []; return s.wassign; };
  const Wr = () => { const s = S(); if (!s.writings) s.writings = []; return s.writings; };
  const G = g => (W.GENRES[g] || W.GENRES.free).label;
  const bandOf = g => !g ? 'e34' : g <= 2 ? 'e12' : g <= 4 ? 'e34' : 'e56';

  /* 마음 돌봄과 연결: 글에서 걱정되는 표현이 보이면 마음 돌봄 목록에 올림 */
  const careList0 = Class.careList;
  Class.careList = function () {
    const out = careList0.call(Class);
    Wr().filter(w => w.care && !w.careSeen && w.status !== 'draft').forEach(w => {
      const s = Class.byId(w.sid); if (!s) return;
      const r = { lv: 3, txt: `글쓰기 '${w.title}'에 걱정되는 표현이 있어요`, wid: w.id };
      const ex = out.find(o => o.s.id === s.id);
      if (ex) { ex.reasons.push(r); ex.lv = 3; } else out.push({ s, reasons: [r], lv: 3 });
    });
    return out.sort((a, b) => b.lv - a.lv);
  };

  views.write = {
    title: p => { const [m, id] = (p || '').split('~'); if (m === 'a') return (A().find(a => a.id === id) || {}).title || '글쓰기 과제'; if (m === 'w') { const w = Wr().find(x => x.id === id); return w ? `${Class.name(w.sid)} — ${w.title}` : '글'; } if (m === 'lib') return '글감 고르기'; return '글쓰기 숲'; },
    sub: p => p ? '' : '글감을 내면 학생은 키오스크에서 쓰고, 맞춤법·5영역 피드백을 바로 받아요. 선생님은 확인하고 문집으로 묶어요.',
    nav: 'write', back: p => p ? (p.startsWith('w~') ? 'write-a~' + ((Wr().find(x => x.id === p.slice(2)) || {}).aid || '') : 'write') : '',
    render(root, param, actions) {
      const [m, id] = (param || '').split('~');
      if (m === 'a') return assignment(root, id, actions);
      if (m === 'w') return review(root, id, actions);
      if (m === 'lib') return promptLib(root);
      home(root, actions);
    }
  };

  function home(root, actions) {
    actions.innerHTML = `<button class="btn sm ghost" onclick="MC.go('gs')">🌲 글숲 서버 (학생 기기로 쓰기)</button><button class="btn sm" onclick="MC.go('write-lib~')">${icon('plus')}글감 골라 과제 내기</button>`;
    const as = A().slice().sort((a, b) => b.ts - a.ts), wr = Wr(), n = Class.students().length;
    const toCheck = wr.filter(w => w.status === 'submitted').sort((a, b) => b.upd - a.upd);
    const care = wr.filter(w => w.care && !w.careSeen && w.status !== 'draft');
    root.innerHTML = `${care.length ? `<section class="card care-alert">${icon('heart')}<b>마음을 살펴 주세요</b><span class="grow small">${care.map(w => `${esc(Class.name(w.sid))} — '${esc(w.title)}'`).join(', ')}에 걱정되는 표현이 있어요.</span>${care.map(w => `<button class="btn sm coral" data-w="${w.id}">읽어 보기</button>`).join('')}</section>` : ''}
      <div class="grid g-dash"><section class="card s8"><h2>${icon('pen')}진행 중인 과제</h2>
        ${as.length ? as.map(a => { const mine = wr.filter(w => w.aid === a.id); const sub = mine.filter(w => w.status !== 'draft').length; return `<button class="wa-row" data-a="${a.id}"><span class="wa-ic">${a.on ? '🌲' : '📕'}</span><span class="grow"><b>${esc(a.title)}</b><small>${esc(G(a.genre))} · ${a.min}자 이상${a.due ? ' · ' + MC.fmtDate(a.due) + '까지' : ''}${a.on ? '' : ' · 마감'}</small></span><span class="bar"><i style="width:${n ? sub / n * 100 : 0}%"></i></span><span class="small"><b>${sub}</b>/${n}</span>${mine.filter(w => w.status === 'submitted').length ? `<span class="pill blue">확인 ${mine.filter(w => w.status === 'submitted').length}</span>` : ''}</button>`; }).join('')
          : `<div class="empty"><p>아직 낸 글쓰기 과제가 없어요.</p><button class="btn grape" onclick="MC.go('write-lib~')">${icon('plus')}글감 36개에서 골라 과제 내기</button></div>`}</section>
        <section class="card s4"><h2>${icon('check')}확인할 글 <span class="pill ${toCheck.length ? 'blue' : 'gray'}">${toCheck.length}</span></h2>${toCheck.slice(0, 8).map(w => `<button class="rel" data-w="${w.id}"><span>📝</span><span class="grow"><b>${esc(Class.name(w.sid))}</b><small>${esc(w.title)} · ${w.fb ? w.fb.total + '점' : ''} · ${ago(w.upd)}</small></span></button>`).join('') || '<p class="small muted" style="margin:0">제출된 글이 여기 모여요.</p>'}</section>
        <section class="card s12"><h2>${icon('book')}이렇게 써요</h2><div class="how3"><div><b>1. 글감 고르기</b><span>글숲 글감 36개, 자료창고의 글감, AI로 만든 글감 중에서 골라 과제로 내요.</span></div><div><b>2. 키오스크에서 쓰기</b><span>학생이 이름을 누르고 [글쓰기]에서 써요. 막히면 '도움 받기'로 생각 열기 질문을 받아요.</span></div><div><b>3. 피드백·문집</b><span>제출하면 맞춤법·5영역 점수가 바로 나오고, 선생님이 한마디를 더해 돌려주거나 문집으로 묶어요.</span></div></div></section></div>`;
    root.onclick = e => { const a = e.target.closest('[data-a]'); if (a) return MC.go('write-a~' + a.dataset.a); const w = e.target.closest('[data-w]'); if (w) return MC.go('write-w~' + w.dataset.w); };
  }

  /* ---------- 글감 고르기 ---------- */
  let gl = { band: '', q: '' };
  function promptLib(root) {
    if (!gl.band) gl.band = bandOf(+S().cls.grade);
    const mine = Lib.all().filter(x => x.type === 'prompt');
    root.innerHTML = `<div class="row" style="margin-bottom:12px"><div id="bd"></div><div class="search grow">${icon('search')}<input class="input" id="q" placeholder="글감 검색" value="${esc(gl.q)}"></div><button class="btn sm grape" onclick="MC.go('make-ai-prompt')">${icon('spark')}AI로 글감 만들기</button></div><div id="pl"></div>`;
    root.querySelector('#bd').appendChild(UI.seg(['e12', 'e34', 'e56', 'mid', 'high'].map(b => ({ value: b, label: W.BANDS[b].replace('초등 ', '') })), gl.band, v => { gl.band = v; draw(); }));
    root.querySelector('#q').oninput = e => { gl.q = e.target.value; draw(); };
    const draw = () => {
      const q = gl.q.trim();
      const base = W.LIBRARY.filter(p => p.band === gl.band && (!q || (p.title + p.desc + p.tags.join()).includes(q)));
      const own = mine.filter(x => !q || (x.title + Lib.toText(x)).includes(q));
      root.querySelector('#pl').innerHTML = `${own.length ? `<div class="fh">자료창고의 글감</div><div class="pgrid">${own.map(x => card({ title: x.title, desc: x.body.desc, genre: x.body.genre, min: x.body.min, tags: x.tags }, 'lib:' + x.id)).join('')}</div>` : ''}
        <div class="fh">글숲 글감 · ${W.BANDS[gl.band]}</div><div class="pgrid">${base.map(p => card({ title: p.title, desc: p.desc, genre: p.genre, min: p.minChars, tags: p.tags }, p.id)).join('') || '<div class="empty">없어요</div>'}</div>`;
    };
    const card = (p, key) => `<div class="pcard"><div class="row"><span class="pill gold">${esc(G(p.genre))}</span><span class="small muted">${p.min || 0}자 이상</span></div><b>${esc(p.title)}</b><span class="small muted">${esc(p.desc)}</span><div class="row" style="margin-top:auto"><span class="small muted grow">${(p.tags || []).map(t => '#' + esc(t)).join(' ')}</span><button class="btn sm" data-k="${key}">과제로 내기</button></div></div>`;
    root.querySelector('#pl').onclick = e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const k = b.dataset.k;
      if (k.startsWith('lib:')) return MC.writeAssign(Lib.get(k.slice(4)));
      const p = W.LIBRARY.find(x => x.id === k);
      let x = Lib.all().find(y => y.type === 'prompt' && y.gid === p.id);
      if (!x) x = Lib.add({ type: 'prompt', title: p.title, gid: p.id, body: { genre: p.genre, desc: p.desc, questions: p.questions.slice(), min: p.minChars }, tags: p.tags.slice(), sub: '국어', src: 'writing' }, { silent: true });
      MC.writeAssign(x);
    };
    draw();
  }

  /** 글감 자료 → 과제 내기 */
  MC.writeAssign = function (x) {
    if (!x || x.type !== 'prompt') return;
    const b = x.body;
    const body = UI.el(`<div class="col"><div class="pcard" style="box-shadow:none"><span class="pill gold" style="align-self:flex-start">${esc(G(b.genre))}</span><b>${esc(x.title)}</b><span class="small">${esc(b.desc)}</span>${(b.questions || []).length ? `<ul class="small muted" style="margin:4px 0 0;padding-left:18px">${b.questions.map(q => `<li>${esc(q)}</li>`).join('')}</ul>` : ''}</div>
      <div class="row"><label class="field" style="width:150px">권장 글자 수<input class="input" type="number" id="wa-m" value="${b.min || 200}"></label><label class="field grow">마감 (선택)<input class="input" type="date" id="wa-d"></label></div>
      <div class="row"><label class="field" style="width:200px">피드백 말투<select class="select" id="wa-s"><option value="warm">따뜻하게 (저학년)</option><option value="coach" selected>코치처럼 (중·고학년)</option><option value="precise">정확하게</option></select></label><label class="field grow">제출하면 매직 점수<input class="input" type="number" id="wa-p" min="0" max="10" value="2"></label></div>
      <label class="switch"><input type="checkbox" id="wa-t" checked><span class="track"></span><span>과제·제출 화면에도 과제로 올리기</span></label></div>`);
    const g = +S().cls.grade; if (g && g <= 2) body.querySelector('#wa-s').value = 'warm';
    UI.modal({ title: '글쓰기 과제 내기', body, wide: true, buttons: [{ label: '취소', cls: 'ghost' }, { label: '학생에게 내기', cls: 'grape', onClick: bd => {
      const a = { id: uid(), lib: x.id, title: x.title, genre: b.genre, desc: b.desc, questions: (b.questions || []).slice(), min: +bd.querySelector('#wa-m').value || 0, due: bd.querySelector('#wa-d').value, style: bd.querySelector('#wa-s').value, pt: +bd.querySelector('#wa-p').value || 0, on: true, ts: Date.now() };
      const st = S(); A().unshift(a);
      if (bd.querySelector('#wa-t').checked) { st.tasks = st.tasks || []; let sj = (st.subjects || []).find(s => s.name === '국어'); if (!sj) { sj = { id: uid(), name: '국어' }; st.subjects.push(sj); } const t = { id: uid(), subj: sj.id, title: `글쓰기: ${x.title}`, due: a.due || MC.addDays(today(), 3), wa: a.id }; st.tasks.push(t); a.task = t.id; }
      Lib.use(x, 'writing'); Class.log('lib', `글쓰기 과제 '${x.title}' 출제`); State.save(); Sound.play('pop'); UI.toast('학생 키오스크 [글쓰기]에 올렸어요'); setTimeout(() => MC.go('write-a~' + a.id), 50);
    } }] });
  };

  /* ---------- 과제 상세 ---------- */
  function assignment(root, id, actions) {
    const a = A().find(x => x.id === id); if (!a) { root.innerHTML = '<div class="card empty">과제를 찾을 수 없어요.</div>'; return; }
    const gsLinked = !!((S().gs || {}).prompts || {})[a.id];
    actions.innerHTML = `<button class="btn sm ${gsLinked ? 'mint' : 'ghost'}" id="a-gs" title="학생이 각자 기기에서 쓰는 글숲 서버">🌲 ${gsLinked ? '글숲에서 가져오기' : '글숲으로 내기'}</button><button class="btn sm ghost" id="a-on">${a.on ? '마감하기' : '다시 열기'}</button><button class="btn sm ghost" id="a-book">${icon('book')}문집 만들기</button><button class="btn sm ghost" id="a-del">${icon('trash')}</button>`;
    actions.querySelector('#a-gs').onclick = () => MC.Geulsup ? MC.Geulsup.assignButton(a) : MC.go('gs');
    actions.querySelector('#a-on').onclick = () => { a.on = !a.on; State.save(); MC.refresh(); };
    actions.querySelector('#a-del').onclick = async () => { if (await UI.confirm('과제 삭제', '학생 글도 함께 지워져요.', '삭제')) { S().wassign = A().filter(x => x !== a); S().writings = Wr().filter(w => w.aid !== a.id); State.save(); MC.go('write'); } };
    actions.querySelector('#a-book').onclick = () => anthology(a);
    const mine = Wr().filter(w => w.aid === a.id);
    const by = sid => mine.find(w => w.sid === sid);
    const sts = Class.students();
    const avg = mine.filter(w => w.fb).length ? Math.round(MC.sum(mine.filter(w => w.fb).map(w => w.fb.total)) / mine.filter(w => w.fb).length) : null;
    const areaAvg = W.AREAS.map(ar => { const v = mine.filter(w => w.fb).map(w => w.fb.scores[ar.key]); return { ...ar, v: v.length ? MC.sum(v) / v.length : 0 }; });
    root.innerHTML = `<section class="card"><div class="row"><span class="pill gold">${esc(G(a.genre))}</span><span class="small muted">${a.min}자 이상${a.due ? ' · ' + MC.fmtDate(a.due) + '까지' : ''}</span><span class="grow"></span>${avg != null ? `<span class="pill blue">평균 ${avg}점</span>` : ''}<span class="pill ${a.on ? 'mint' : 'gray'}">${a.on ? '키오스크에서 쓰는 중' : '마감'}</span></div><p style="margin:8px 0 0">${esc(a.desc)}</p></section>
      <div class="grid g-dash" style="margin-top:16px"><section class="card s8"><h2>${icon('users')}학생별</h2><div class="wgrid">${sts.map(s => { const w = by(s.id); const stt = w ? ST[w.status] : null; return `<button class="wcell ${w ? w.status : 'none'}" ${w ? `data-w="${w.id}"` : `data-sid="${s.id}"`}><b>${s.no}. ${esc(s.name)}</b>${w ? `<span class="pill ${stt[1]}">${stt[0]}</span><small>${W.stats(w.text).charsNoSpace}자${w.fb ? ' · ' + w.fb.total + '점' : ''}${w.care && !w.careSeen ? ' · ❤️' : ''}</small>` : '<small class="muted">아직</small>'}</button>`; }).join('')}</div></section>
        <section class="card s4"><h2>${icon('chart')}영역별 평균</h2>${areaAvg.map(r => `<div class="cov-row" style="cursor:default"><span>${esc(r.label)}</span><span class="bar"><i style="width:${r.v / 5 * 100}%;background:var(--mint)"></i></span><span class="small muted">${r.v ? r.v.toFixed(1) : '-'}</span></div>`).join('')}
          <p class="small muted">학생이 없는 칸을 누르면 선생님이 대신 입력할 수 있어요 (종이에 쓴 글 옮기기).</p></section></div>`;
    root.onclick = async e => {
      const w = e.target.closest('[data-w]'); if (w) return MC.go('write-w~' + w.dataset.w);
      const sc = e.target.closest('[data-sid]'); if (sc) { const t = await UI.prompt(`${Class.name(sc.dataset.sid)} 글 입력`, '', '종이에 쓴 글을 옮겨 적으면 피드백이 자동으로 만들어져요.', true); if (t && t.trim()) { const nw = saveWriting(a, sc.dataset.sid, t, true); MC.go('write-w~' + nw.id); } }
    };
  }

  /* ---------- 글 저장 (키오스크·선생님 공용) ---------- */
  function saveWriting(a, sid, text, submit) {
    let w = Wr().find(x => x.aid === a.id && x.sid === sid);
    if (!w) { w = { id: uid(), aid: a.id, sid, title: a.title, text: '', status: 'draft', history: [], ts: Date.now() }; Wr().push(w); }
    if (w.text && w.text !== text && submit) w.history = (w.history || []).concat({ text: w.text, ts: w.upd || w.ts, fb: w.fb ? w.fb.total : null }).slice(-6);
    w.text = text; w.upd = Date.now();
    if (submit) {
      const first = w.status === 'draft';
      w.status = 'submitted';
      w.fb = W.basicFeedback({ text, genre: a.genre, minChars: a.min, title: a.title, promptTitle: a.title, style: a.style || 'coach', revisionCount: (w.history || []).length });
      w.care = !!w.fb.care;
      if (first && a.pt) Class.award(sid, a.pt, `글쓰기 '${a.title}' 제출`, 'writing');
      if (a.task) { const st = S(); st.taskSt[a.task] = st.taskSt[a.task] || {}; if (!st.taskSt[a.task][sid] || st.taskSt[a.task][sid] === '-') st.taskSt[a.task][sid] = 'B'; }
    }
    State.save();
    return w;
  }

  /* ---------- 선생님 검토 ---------- */
  function review(root, id, actions) {
    const w = Wr().find(x => x.id === id); if (!w) { root.innerHTML = '<div class="card empty">글을 찾을 수 없어요.</div>'; return; }
    const a = A().find(x => x.id === w.aid) || { title: w.title, genre: 'free', min: 0 };
    if (w.care && !w.careSeen) { w.careSeen = Date.now(); State.save(true); MC.redrawNav(); }
    const fb = w.fb || W.basicFeedback({ text: w.text, genre: a.genre, minChars: a.min });
    const mine = Wr().filter(x => x.aid === w.aid), i = mine.indexOf(w);
    actions.innerHTML = `${i > 0 ? `<button class="btn sm ghost" data-nav="${mine[i - 1].id}">${icon('back')}이전 글</button>` : ''}${i < mine.length - 1 ? `<button class="btn sm ghost" data-nav="${mine[i + 1].id}">다음 글 →</button>` : ''}`;
    actions.onclick = e => { const b = e.target.closest('[data-nav]'); if (b) MC.go('write-w~' + b.dataset.nav); };
    const marked = markSpell(w.text, fb.spelling || []);
    root.innerHTML = `${w.care ? `<section class="card care-alert">${icon('heart')}<b>걱정되는 표현이 있어요</b><span class="grow small">자동 감지라 틀릴 수 있어요. 학생과 따로 이야기를 나눠 보세요. 상담 기록에 남길 수 있어요.</span><button class="btn sm coral" id="to-counsel">상담 기록 쓰기</button></section>` : ''}
      <div class="grid g-dash"><section class="card s7"><div class="row"><span class="pill ${ST[w.status][1]}">${ST[w.status][0]}</span><span class="small muted">${W.stats(w.text).charsNoSpace}자 · 문단 ${W.stats(w.text).paragraphs} · ${ago(w.upd)}${(w.history || []).length ? ` · 고쳐 쓴 횟수 ${w.history.length}` : ''}</span></div>
          <div class="wtext">${marked}</div>
          ${(fb.spelling || []).length ? `<details open><summary class="small"><b>맞춤법 ${fb.spelling.length}곳</b></summary>${fb.spelling.map(s => `<div class="list-row small"><s>${esc(s.wrong || s.from || '')}</s> → <b>${esc(s.fix || s.right || '')}</b><span class="muted grow">${esc(s.why || s.msg || '')}</span></div>`).join('')}</details>` : ''}
          ${(w.history || []).length ? `<details><summary class="small muted">이전 글 보기</summary>${w.history.slice().reverse().map(h => `<div class="ptext small" style="margin-top:6px">${esc(h.text)}<div class="muted">${ago(h.ts)}${h.fb != null ? ' · ' + h.fb + '점' : ''}</div></div>`).join('')}</details>` : ''}</section>
        <section class="card s5"><h2>${icon('chart')}자동 피드백 <span class="pill blue">${fb.total}점</span>${w.aiFb ? '<span class="pill grape">AI</span>' : ''}</h2>
          ${W.AREAS.map(ar => `<div class="cov-row" style="cursor:default" title="${esc((fb.areaComments || {})[ar.key] || '')}"><span>${esc(ar.label)}</span><span class="bar"><i style="width:${fb.scores[ar.key] / 5 * 100}%;background:var(--mint)"></i></span><span class="small">${fb.scores[ar.key]}</span></div>`).join('')}
          <p class="small" style="margin:10px 0 4px">${esc(fb.summary)}</p>
          ${(fb.strengths || []).length ? `<div class="small"><b style="color:var(--mint)">잘한 점</b><ul>${fb.strengths.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}${(fb.improvements || []).length ? `<div class="small"><b style="color:var(--gold-ink,#b7791f)">더 해 볼 점</b><ul>${fb.improvements.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
          <button class="btn sm ghost" id="aifb">${icon('spark')}AI로 더 자세한 피드백</button>
          <label class="field" style="margin-top:12px">선생님 한마디 (학생에게 보여요)<textarea class="textarea" id="tfb" placeholder="예: 첫 문장이 정말 생생해! 마지막에 느낀 점을 한 줄 더 써 보자.">${esc(w.tFb || '')}</textarea></label>
          <div class="row" style="margin-top:10px"><button class="btn gold" id="ret">${icon('undo')}고쳐 쓰게 돌려주기</button><button class="btn mint grow" id="ok">${icon('check')}완료 (잘했어요)</button></div>
          <div class="row" style="margin-top:8px"><button class="btn sm ghost" id="aw">${icon('star')}칭찬 점수</button><button class="btn sm ghost" id="voice">${icon('mic')}읽어 주기</button><button class="btn sm ghost" id="big">${icon('screen')}큰 화면</button></div></section></div>`;
    const saveT = () => { w.tFb = root.querySelector('#tfb').value.trim(); };
    root.querySelector('#tfb').onchange = () => { saveT(); State.save(true); };
    root.querySelector('#ret').onclick = () => { saveT(); w.status = 'returned'; w.reviewTs = Date.now(); State.save(); if (w.gsId && MC.Geulsup) MC.Geulsup.pushReview(w); UI.toast('학생 키오스크에 고쳐 쓰기로 돌려줬어요'); next(); };
    root.querySelector('#ok').onclick = () => { saveT(); w.status = 'done'; w.reviewTs = Date.now(); if (w.gsId && MC.Geulsup) MC.Geulsup.pushReview(w); const st = S(); if (a.task) { st.taskSt[a.task] = st.taskSt[a.task] || {}; st.taskSt[a.task][w.sid] = fb.total >= 80 ? 'A' : fb.total >= 55 ? 'B' : 'C'; } State.save(); Sound.play('coin'); UI.toast('완료했어요'); next(); };
    root.querySelector('#aw').onclick = () => UI.awardDialog([w.sid], { src: 'writing' });
    root.querySelector('#voice').onclick = () => MC.launchApp('voicecanvas', { text: w.text, page: 'quick' });
    root.querySelector('#big').onclick = () => MC.bigText(`${Class.name(w.sid)} — ${w.title}`, w.text);
    const tc = root.querySelector('#to-counsel'); if (tc) tc.onclick = () => MC.go('counsel');
    root.querySelector('#aifb').onclick = async () => {
      const prompt = `다음은 학생이 쓴 글입니다. ${W.STYLE_GUIDE[a.style || 'coach']}\n글감: ${a.title} (${G(a.genre)}, 권장 ${a.min}자)\n\n[학생 글]\n${w.text}\n\n아래 JSON 한 개만 쓰세요.\n{"scores":{"content":1-5,"structure":1-5,"expression":1-5,"grammar":1-5,"attitude":1-5},"summary":"두세 문장 총평","strengths":["잘한 점 2개"],"improvements":["고칠 점 2개, 구체적으로"],"questions":["더 생각해 볼 질문 2개"]}`;
      const t = await MC.AI.ask({ title: 'AI 글쓰기 피드백', prompt, sample: '{"scores":{…},"summary":"…"}' });
      if (!t) return; const j = MC.AI.json(t);
      if (!j || !j.scores) { UI.toast('답을 읽지 못했어요'); return; }
      const sc = {}; W.AREAS.forEach(ar => sc[ar.key] = MC.clamp(+j.scores[ar.key] || fb.scores[ar.key], 1, 5));
      w.fb = Object.assign({}, fb, { scores: sc, total: Math.round(MC.sum(Object.values(sc)) / 25 * 100), summary: j.summary || fb.summary, strengths: j.strengths || fb.strengths, improvements: j.improvements || fb.improvements, questions: j.questions || fb.questions, engine: 'ai' });
      w.aiFb = true; State.save(); MC.refresh();
    };
    function next() { const nx = Wr().find(x => x.aid === w.aid && x.status === 'submitted' && x !== w); MC.go(nx ? 'write-w~' + nx.id : 'write-a~' + w.aid); }
  }
  function markSpell(text, sp) {
    let h = esc(text);
    (sp || []).forEach(s => { const wr = esc(s.wrong || s.from || ''); if (wr) h = h.split(wr).join(`<mark title="→ ${esc(s.fix || s.right || '')}">${wr}</mark>`); });
    return h.replace(/\n/g, '<br>');
  }

  /* ---------- 문집 ---------- */
  function anthology(a) {
    const ws = Wr().filter(w => w.aid === a.id && w.status !== 'draft').sort((x, y) => (Class.byId(x.sid) || {}).no - (Class.byId(y.sid) || {}).no);
    if (!ws.length) return UI.toast('제출된 글이 없어요');
    const text = `${S().cls.name} 문집 — ${a.title}\n\n` + ws.map(w => `■ ${Class.name(w.sid)}\n${w.text.trim()}`).join('\n\n');
    let x = Lib.all().find(y => y.type === 'text' && y.aid === a.id);
    if (x) Lib.update(x, { body: { text, kind: 'anthology' } });
    else x = Lib.add({ type: 'text', aid: a.id, title: `문집 · ${a.title}`, body: { text, kind: 'anthology' }, from: a.lib ? [a.lib] : [], sub: '국어', src: 'writing', tags: ['문집'] });
    UI.toast(`${ws.length}편을 문집으로 묶었어요`); MC.go('lib-' + x.id);
  }

  /* ---------- 학생 키오스크: 글쓰기 ---------- */
  MC.writeKiosk = function (sid, host, done) {
    const open = A().filter(a => a.on);
    const mineOf = a => Wr().find(w => w.aid === a.id && w.sid === sid);
    if (!open.length) { host.innerHTML = '<div class="k-empty">지금 쓸 글쓰기 과제가 없어요 🌲</div>'; return; }
    const list = () => {
      host.innerHTML = `<div class="k-list">${open.map(a => { const w = mineOf(a); const stt = w ? ST[w.status] : ['새 과제', 'grape']; return `<button class="k-item" data-a="${a.id}"><span class="k-ic">🌲</span><span class="grow"><b>${esc(a.title)}</b><small>${esc(G(a.genre))} · ${a.min}자 이상</small></span><span class="pill ${stt[1]}">${stt[0]}</span></button>`; }).join('')}</div>`;
      host.onclick = e => { const b = e.target.closest('[data-a]'); if (b) editor(open.find(a => a.id === b.dataset.a)); };
    };
    const editor = a => {
      const w = mineOf(a);
      if (w && (w.status === 'submitted' || w.status === 'done')) return showFb(a, w);
      host.innerHTML = `<div class="k-write"><div class="k-prompt"><b>${esc(a.title)}</b><span>${esc(a.desc)}</span>${a.questions.length ? `<ul>${a.questions.map(q => `<li>${esc(q)}</li>`).join('')}</ul>` : ''}${w && w.tFb ? `<div class="k-tfb">👩‍🏫 ${esc(w.tFb)}</div>` : ''}</div>
        <textarea class="textarea k-ta" id="kt" placeholder="여기에 써요">${esc(w ? w.text : '')}</textarea>
        <div class="row"><span class="small" id="kc"></span><span class="grow"></span><button class="btn ghost" id="kh">💡 도움 받기</button><button class="btn ghost" id="ks">임시 저장</button><button class="btn grape lg" id="kd">제출하기</button></div><div id="khint"></div></div>`;
      const ta = host.querySelector('#kt'), kc = host.querySelector('#kc');
      const cnt = () => { const n = W.stats(ta.value).charsNoSpace; kc.innerHTML = `<b style="color:${n >= a.min ? 'var(--mint)' : 'inherit'}">${n}</b> / ${a.min}자`; };
      ta.oninput = cnt; cnt();
      let auto = setInterval(() => { if (ta.isConnected && ta.value.trim()) saveWriting(a, sid, ta.value, false); else if (!ta.isConnected) clearInterval(auto); }, 15000);
      host.querySelector('#kh').onclick = () => { const h = W.basicHelper({ text: ta.value, genre: a.genre, promptTitle: a.title, mode: 'idea' }); host.querySelector('#khint').innerHTML = `<div class="k-hint"><b>${esc(h.stage)}</b> ${esc(h.hint)}<ul>${h.questions.map(q => `<li>${esc(q)}</li>`).join('')}</ul></div>`; };
      host.querySelector('#ks').onclick = () => { saveWriting(a, sid, ta.value, false); clearInterval(auto); done('저장했어요. 다음에 이어 써요!'); };
      host.querySelector('#kd').onclick = async () => {
        if (W.stats(ta.value).charsNoSpace < Math.min(20, a.min)) return UI.toast('조금 더 써 볼까요?');
        clearInterval(auto);
        const nw = saveWriting(a, sid, ta.value, true); Sound.play('tada'); showFb(a, nw, true);
      };
    };
    const showFb = (a, w, fresh) => {
      const fb = w.fb;
      host.innerHTML = `<div class="k-fb">${fresh ? '<div class="k-big">🎉 제출했어요!</div>' : ''}<div class="k-score">${fb.total}<small>점</small></div><p>${esc(fb.summary)}</p>
        <div class="k-areas">${W.AREAS.map(ar => `<span>${esc(ar.label)} ${'●'.repeat(fb.scores[ar.key])}${'○'.repeat(5 - fb.scores[ar.key])}</span>`).join('')}</div>
        ${(fb.spelling || []).length ? `<div class="k-hint"><b>맞춤법 ${fb.spelling.length}곳</b> ${fb.spelling.slice(0, 5).map(s => `${esc(s.wrong || s.from)} → <b>${esc(s.fix || s.right)}</b>`).join(' · ')}</div>` : ''}
        ${w.tFb ? `<div class="k-tfb">👩‍🏫 ${esc(w.tFb)}</div>` : ''}
        <div class="row" style="justify-content:center;margin-top:14px">${w.status !== 'done' ? '<button class="btn ghost lg" id="kr">고쳐 쓰기</button>' : ''}<button class="btn lg" id="kx">다 했어요</button></div></div>`;
      const kr = host.querySelector('#kr'); if (kr) kr.onclick = () => { w.status = 'returned'; State.save(true); editor(a); };
      host.querySelector('#kx').onclick = () => done(fresh ? '글을 냈어요! 선생님이 읽어 보실 거예요' : '');
    };
    list();
  };

})();
