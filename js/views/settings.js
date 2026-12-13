/* 설정 — 학급 정보, 명단, 시간표·프로그램 연결, 점수 사유, 옵션, 데이터(백업·가져오기) */
(function () {
  const { icon, esc, UI, S, State, Class, today, uid, moodOf, MOODS, DOW, views } = MC;
  let tab = 'class';
  /* AI 탭: 키 없이 쓰는 법 + 키 한 번 넣기 */
  const TABS = [['ai', '✨ AI 연결'], ['class', '학급 정보'], ['roster', '학생 명단'], ['timetable', '시간표'], ['reasons', '점수 사유'], ['options', '옵션'], ['data', '데이터']];

  views.settings = {
    title: '설정',
    render(root, param, actions) {
      if (TABS.some(t => t[0] === param)) tab = param;
      actions.innerHTML = '';
      root.innerHTML = `<div class="tool-tabs">${TABS.map(t => `<a class="tool-tab ${t[0] === tab ? 'on' : ''}" style="--c:var(--rail)" href="#settings-${t[0]}">${t[1]}</a>`).join('')}</div><div id="sb"></div>`;
      const sb = root.querySelector('#sb');
      ({ ai: h => MC.AI.settingsPanel(h), class: cls, roster, timetable, reasons, options, data })[tab](sb);
    }
  };

  function cls(host) {
    const c = S().cls, g = c.goal;
    host.innerHTML = `<div class="grid g-dash"><section class="card s6"><h2>학급</h2><div class="col">
      <label class="field">학교<input class="input" id="sc" value="${esc(c.school)}" placeholder="예: 햇살초등학교"></label>
      <label class="field">학급 이름<input class="input" id="cn" value="${esc(c.name)}" placeholder="예: 5학년 2반"></label>
      <label class="field">선생님 이름<input class="input" id="tn" value="${esc(c.teacher)}"></label>
      <label class="field">키오스크 잠금 비밀번호 (숫자 4자리)<input class="input" id="pn" value="${esc(c.pin)}" inputmode="numeric" maxlength="8"></label></div></section>
      <section class="card s6"><h2>학급 목표</h2><div class="col"><p class="muted small" style="margin:0">목표를 정한 날부터 모든 학생이 받은 칭찬 점수와 학급 보너스를 합쳐요. 다 모으면 축하 화면이 떠요.</p>
      <label class="field">목표 점수<input class="input" type="number" id="gt" value="${g.target}" min="10"></label>
      <label class="field">달성하면<input class="input" id="gr" value="${esc(g.reward)}" placeholder="예: 교실 영화의 날"></label>
      <div class="row"><span class="muted small grow">지금 ${Class.goal().got}점 · ${MC.fmtDate(MC.ymd(g.start))}부터</span><button class="btn sm ghost" id="gn">${icon('reset')}새 목표로 0부터</button></div></div></section></div>
      <div class="row" style="margin-top:16px;justify-content:flex-end"><button class="btn mint" id="sv">${icon('check')}저장</button></div>`;
    host.querySelector('#gn').onclick = async () => { if (await UI.confirm('새 목표 시작', '오늘부터 다시 모아요. 학생 개인 점수는 그대로예요.', '시작', 'mint')) { g.start = Date.now(); State.save(); views.settings.render(host.parentElement, 'class', document.getElementById('tb-actions')); } };
    host.querySelector('#sv').onclick = () => {
      c.school = host.querySelector('#sc').value.trim(); c.name = host.querySelector('#cn').value.trim() || '우리 반'; c.teacher = host.querySelector('#tn').value.trim(); c.pin = host.querySelector('#pn').value.trim() || '0000';
      g.target = Math.max(10, +host.querySelector('#gt').value || 300); g.reward = host.querySelector('#gr').value.trim();
      State.save(); UI.toast('저장했어요'); MC.redrawNav();
    };
  }

  function roster(host) {
    const st = S();
    const draw = () => {
      const list = Class.students();
      host.innerHTML = `<div class="grid g-dash"><section class="card s8"><h2>학생 ${list.length}명<span class="grow"></span><button class="more" id="ad">+ 한 명 추가</button></h2><div class="tbl-wrap"><table><thead><tr><th style="width:70px">번호</th><th>이름</th><th>1인 1역</th><th></th></tr></thead><tbody>${list.map(s => `<tr data-id="${s.id}"><td><input class="input" data-f="no" type="number" value="${s.no}" style="width:64px"></td><td><input class="input" data-f="name" value="${esc(s.name)}"></td><td><input class="input" data-f="role" value="${esc(s.role || '')}" placeholder="예: 칠판 지킴이"></td><td><button class="icon-btn" data-del="${s.id}" aria-label="삭제">${icon('trash')}</button></td></tr>`).join('')}</tbody></table></div></section>
        <section class="card s4"><h2>한꺼번에 입력</h2><p class="muted small" style="margin-top:0">엑셀이나 나이스에서 복사해 붙여넣으세요. 한 줄에 한 명, "번호 이름" 또는 "이름"만 적어도 돼요.</p><textarea class="textarea" id="bulk" style="min-height:220px" placeholder="1 김하준\n2 이서윤\n3 박도윤"></textarea>
          <div class="row" style="margin-top:10px"><button class="btn" id="rep">${icon('users')}이 명단으로 바꾸기</button><button class="btn ghost" id="app">뒤에 추가</button></div></section></div>`;
      host.querySelector('tbody').addEventListener('change', e => { const i = e.target.closest('[data-f]'); if (!i) return; const s = Class.byId(i.closest('tr').dataset.id); const f = i.dataset.f; s[f] = f === 'no' ? (+i.value || s.no) : i.value.trim(); State.save(true); });
      host.querySelector('tbody').onclick = async e => { const b = e.target.closest('[data-del]'); if (!b) return; const s = Class.byId(b.dataset.del); if (!(await UI.confirm(`${s.name} 삭제`, '이 학생의 점수·일기·출결 기록도 함께 지워져요.', '삭제'))) return; removeStudent(s.id); draw(); };
      host.querySelector('#ad').onclick = () => { const no = Math.max(0, ...st.students.map(s => s.no)) + 1; st.students.push({ id: uid(), no, name: no + '번', role: '', memo: '' }); State.save(); draw(); };
      const parse = () => host.querySelector('#bulk').value.split(/\n/).map(l => l.trim()).filter(Boolean).map((l, i) => { const m = l.match(/^(\d+)[\s.,\t)]+(.+)$/); return m ? { no: +m[1], name: m[2].split(/[\t,]/)[0].trim() } : { no: 0, name: l.split(/[\t,]/)[0].trim() }; });
      host.querySelector('#rep').onclick = async () => {
        const rows = parse(); if (!rows.length) return UI.toast('명단을 붙여넣어 주세요');
        if (!(await UI.confirm('명단 바꾸기', `${rows.length}명으로 바꿔요. ${st.sample ? '예시 데이터는 모두 지워져요.' : '기존 학생 기록은 이름이 같으면 유지돼요.'}`, '바꾸기', 'mint'))) return;
        if (st.sample) { const keep = { cls: st.cls, timetable: st.timetable, apps: st.apps, shop: st.shop, reasons: st.reasons, settings: st.settings }; State.reset(); Object.assign(S(), keep, { sample: false }); S().cls.goal = { ...S().cls.goal, start: Date.now() }; S().cls.name = st.cls.name === '5학년 2반' ? '우리 반' : st.cls.name; S().cls.teacher = st.cls.teacher === '김매직' ? '' : st.cls.teacher; S().cls.school = st.cls.school === '햇살초등학교' ? '' : st.cls.school; }
        const S2 = S(); const old = S2.students;
        S2.students = rows.map((r, i) => { const ex = old.find(o => o.name === r.name); return { id: ex ? ex.id : uid(), no: r.no || i + 1, name: r.name, role: ex ? ex.role : '', memo: ex ? ex.memo : '' }; });
        old.filter(o => !S2.students.find(s => s.id === o.id)).forEach(o => removeStudent(o.id, true));
        State.save(); UI.toast(`${rows.length}명 명단으로 바꿨어요`); MC.go('settings-class');
      };
      host.querySelector('#app').onclick = () => { const rows = parse(); if (!rows.length) return; let no = Math.max(0, ...st.students.map(s => s.no)); rows.forEach(r => st.students.push({ id: uid(), no: r.no || ++no, name: r.name, role: '', memo: '' })); State.save(); draw(); };
    };
    draw();
  }
  function removeStudent(id, silent) {
    const st = S();
    st.students = st.students.filter(s => s.id !== id); st.points = st.points.filter(p => p.sid !== id); st.diary = st.diary.filter(d => d.sid !== id); st.buys = st.buys.filter(b => b.sid !== id); st.counsel = st.counsel.filter(c => c.sid !== id);
    Object.values(st.att).forEach(d => delete d[id]); Object.values(st.taskSt).forEach(d => delete d[id]); Object.values(st.subSt).forEach(d => delete d[id]);
    if (st.seats.map) st.seats.map = st.seats.map.map(x => x === id ? null : x);
    st.groups.list = st.groups.list.map(m => m.filter(x => x !== id));
    if (!silent) State.save();
  }

  function timetable(host) {
    const tt = S().timetable, apps = S().apps;
    host.innerHTML = `<section class="card"><h2>${icon('cal')}주간 시간표 · 교시별 프로그램 연결</h2><p class="muted small" style="margin-top:0">과목을 적고, 그 시간에 자주 쓰는 프로그램을 고르면 '오늘' 화면 시간표에 실행 버튼이 생겨요.</p>
      <div class="tbl-wrap"><table id="tt"><thead><tr><th>교시</th><th>시간</th>${[1, 2, 3, 4, 5].map(d => `<th>${DOW[d]}</th>`).join('')}</tr></thead><tbody>${tt.periods.map((p, i) => `<tr><td><input class="input" data-p="${i}" data-k="0" value="${esc(p[0])}" style="width:74px"></td><td style="white-space:nowrap"><input class="input" type="time" data-p="${i}" data-k="1" value="${p[1]}" style="width:112px"> <input class="input" type="time" data-p="${i}" data-k="2" value="${p[2]}" style="width:112px"></td>${[1, 2, 3, 4, 5].map(d => `<td style="min-width:130px"><input class="input" data-d="${d}" data-i="${i}" value="${esc((tt.days[d] || [])[i] || '')}" placeholder="과목" style="margin-bottom:4px"><select class="select" data-a="${d}-${i}" style="height:34px;font-size:13px"><option value="">프로그램 없음</option>${apps.map(a => `<option value="${a.id}" ${tt.apps[d + '-' + i] === a.id ? 'selected' : ''}>${esc(a.icon)} ${esc(a.name)}</option>`).join('')}</select></td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="row" style="margin-top:12px"><button class="btn ghost sm" id="addp">${icon('plus')}교시 추가</button><button class="btn ghost sm" id="delp">${icon('minus')}마지막 교시 빼기</button><span class="grow"></span><span class="muted small">바꾸면 바로 저장돼요</span></div></section>`;
    host.querySelector('#tt').addEventListener('change', e => {
      const x = e.target;
      if (x.dataset.p !== undefined) tt.periods[+x.dataset.p][+x.dataset.k] = x.value;
      if (x.dataset.d) { tt.days[x.dataset.d] = tt.days[x.dataset.d] || []; tt.days[x.dataset.d][+x.dataset.i] = x.value.trim(); }
      if (x.dataset.a) { if (x.value) tt.apps[x.dataset.a] = x.value; else delete tt.apps[x.dataset.a]; }
      State.save(true); UI.toast('저장했어요', 900);
    });
    host.querySelector('#addp').onclick = () => { tt.periods.push([(tt.periods.filter(p => /교시/.test(p[0])).length + 1) + '교시', '15:00', '15:40']); State.save(true); timetable(host); };
    host.querySelector('#delp').onclick = () => { if (tt.periods.length > 1) { tt.periods.pop(); State.save(true); timetable(host); } };
  }

  function reasons(host) {
    const R = S().reasons;
    const block = (k, title) => `<section class="card s6"><h2>${title}</h2><div class="col" data-k="${k}" style="gap:6px">${R[k].map((r, i) => `<div class="row" data-i="${i}"><input class="input" data-f="2" value="${esc(r[2] || '')}" style="width:58px;text-align:center"><input class="input grow" data-f="0" value="${esc(r[0])}" style="flex:1"><input class="input" data-f="1" type="number" min="1" max="50" value="${r[1]}" style="width:74px"><button class="icon-btn" data-x>${icon('x')}</button></div>`).join('')}<button class="btn sm ghost" data-add style="align-self:flex-start">${icon('plus')}추가</button></div></section>`;
    host.innerHTML = `<div class="grid g-dash">${block('plus', '✨ 칭찬 사유')}${block('minus', '⚡ 노력 사유')}</div>`;
    host.addEventListener('change', e => { const i = e.target.closest('[data-i]'), k = e.target.closest('[data-k]'); if (!i || !k) return; const r = R[k.dataset.k][+i.dataset.i]; const f = +e.target.dataset.f; r[f] = f === 1 ? Math.max(1, +e.target.value || 1) : e.target.value.trim(); State.save(true); });
    host.onclick = e => { const k = e.target.closest('[data-k]'); if (!k) return; if (e.target.closest('[data-add]')) { R[k.dataset.k].push(['새 사유', 1, '⭐']); State.save(true); reasons(host); } if (e.target.closest('[data-x]')) { R[k.dataset.k].splice(+e.target.closest('[data-i]').dataset.i, 1); State.save(true); reasons(host); } };
  }

  function options(host) {
    const o = S().settings;
    host.innerHTML = `<section class="card" style="max-width:640px"><div class="col" style="gap:18px" id="op"></div></section>`;
    const op = host.querySelector('#op'); const save = () => State.save(true);
    op.appendChild(UI.switchEl('효과음 사용', o.sound, v => { o.sound = v; save(); }));
    op.insertAdjacentHTML('beforeend', `<label class="field">효과음 크기<input type="range" id="vol" min="0" max="1" step="0.05" value="${o.volume}"></label>
      <label class="field">마음일기를 처음 쓰면 주는 점수<select class="select" id="dp">${[0, 1, 2, 3].map(n => `<option value="${n}" ${+o.diaryPoint === n ? 'selected' : ''}>${n ? '+' + n + '점' : '주지 않음'}</option>`).join('')}</select></label>
      <label class="field">조용 챌린지 성공 시 학급 목표 보너스<select class="select" id="qb">${[3, 5, 10, 20].map(n => `<option ${+o.goalBonusQuiet === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`);
    op.appendChild(UI.switchEl('키오스크에서 학생에게 점수·성장 단계 보여 주기', o.kioskShowPoints, v => { o.kioskShowPoints = v; save(); }));
    op.querySelector('#vol').oninput = e => { o.volume = +e.target.value; save(); MC.Sound.play('pop'); };
    op.querySelector('#dp').onchange = e => { o.diaryPoint = +e.target.value; save(); };
    op.querySelector('#qb').onchange = e => { o.goalBonusQuiet = +e.target.value; save(); };
  }

  function data(host) {
    const st = S();
    host.innerHTML = `<div class="grid g-dash">
      <section class="card s6"><h2>${icon('download')}백업</h2><p class="muted small" style="margin-top:0">모든 기록은 이 브라우저에만 있어요. 다른 컴퓨터로 옮기거나 학기말 보관을 위해 백업해 두세요.</p><div class="row"><button class="btn mint" id="bk">${icon('download')}백업 파일 저장</button><button class="btn ghost" id="bkc">${icon('copy')}백업 내용 복사</button></div>
        <h2 style="margin-top:20px">${icon('upload')}복원</h2><div class="row"><button class="btn ghost" id="rs">${icon('upload')}백업 파일 불러오기</button><button class="btn ghost" id="rsp">붙여넣어 복원</button></div></section>
      <section class="card s6"><h2>${icon('apps')}다른 프로그램 데이터 가져오기</h2><p class="muted small" style="margin-top:0">기존에 쓰던 프로그램의 명단과 기록을 이어서 쓸 수 있어요.</p><div class="col"><button class="btn ghost" id="im-ssam" style="justify-content:flex-start">🍦 쌤툴 백업 파일 (.json) — 학급 명단</button><button class="btn ghost" id="im-magic" style="justify-content:flex-start">✨ 매직클래스 'AI분석 엑셀' (.csv) — 명단·점수·출석·상담</button></div></section>
      <section class="card s6"><h2>${icon('chart')}AI 분석용 내보내기</h2><p class="muted small" style="margin-top:0">출석·마음·과제·점수·상담을 한 표로 묶어요. 학기말 행동특성 초안 작성 등에 활용하세요. (학생 이름이 들어 있으니 외부 서비스에 올릴 때 주의하세요)</p><button class="btn ghost" id="ai">${icon('download')}CSV 저장</button></section>
      <section class="card s6"><h2>${icon('trash')}초기화</h2><div class="col">${st.sample ? `<button class="btn ghost" id="clr-sample">예시 데이터 지우고 빈 학급으로 시작</button>` : ''}<button class="btn coral" id="wipe">모든 데이터 삭제</button></div></section></div>`;
    const stamp = () => today().replace(/-/g, '');
    host.querySelector('#bk').onclick = () => UI.download(`매직클래스_백업_${stamp()}.json`, JSON.stringify({ app: 'magicclass-plus', v: 1, at: new Date().toString(), data: S() }), 'application/json');
    host.querySelector('#bkc').onclick = () => UI.copy(JSON.stringify({ app: 'magicclass-plus', v: 1, data: S() }), '백업 내용을 복사했어요. 메모장 등에 붙여넣어 보관하세요.');
    const restore = txt => { try { const o = JSON.parse(txt); if (o.app !== 'magicclass-plus' || !o.data) throw new Error('매직클래스 백업이 아니에요'); State.replace(o.data); UI.toast('복원했어요'); MC.go('today'); } catch (e) { UI.toast('복원 실패: ' + e.message, 3500); } };
    host.querySelector('#rs').onclick = async () => { const f = await UI.pickFile('.json'); if (f) restore(await UI.readText(f)); };
    host.querySelector('#rsp').onclick = async () => { const v = await UI.prompt('백업 내용 붙여넣기', '', '백업 내용 복사로 저장해 둔 글을 붙여넣으세요.', true); if (v) restore(v); };
    host.querySelector('#im-ssam').onclick = async () => {
      const f = await UI.pickFile('.json'); if (!f) return;
      try { const o = JSON.parse(await UI.readText(f)); if (o.app !== 'ssamtool') throw new Error('쌤툴 백업 파일이 아니에요'); const r = o.data.roster; const c = r.classes.find(x => x.id === r.current) || r.classes[0];
        const body = UI.el(`<div class="col">${r.classes.map(x => `<button class="btn ghost" data-c="${x.id}" style="justify-content:space-between">${esc(x.name)}<span class="muted small">${x.students.length}명</span></button>`).join('')}</div>`);
        UI.modal({ title: '가져올 학급 고르기', body, buttons: [{ label: '취소', cls: 'ghost' }], onOpen: (b, close) => b.onclick = async e => { const x = e.target.closest('[data-c]'); if (!x) return; close(); const cc = r.classes.find(y => y.id === x.dataset.c); importRoster(cc.students.map(s => ({ no: s.no, name: s.name || s.no + '번' })), cc.name); } });
      } catch (e) { UI.toast('가져오기 실패: ' + e.message, 3500); }
    };
    host.querySelector('#im-magic').onclick = async () => { const f = await UI.pickFile('.csv,text/csv'); if (f) importMagicCsv(await UI.readText(f)); };
    host.querySelector('#ai').onclick = () => UI.download(`매직클래스_AI분석_${stamp()}.csv`, '﻿' + aiCsv(), 'text/csv;charset=utf-8');
    const cs = host.querySelector('#clr-sample');
    if (cs) cs.onclick = async () => { if (await UI.confirm('예시 데이터 지우기', '예시 학생과 기록을 모두 지우고 빈 학급으로 시작해요.', '지우기')) { const keep = { timetable: st.timetable, apps: st.apps, shop: st.shop, reasons: st.reasons, settings: st.settings }; State.reset(); Object.assign(S(), keep); State.save(); MC.go('settings-roster'); } };
    host.querySelector('#wipe').onclick = async () => { if (await UI.confirm('모든 데이터 삭제', '명단·점수·일기·출결 등 모든 기록이 지워져요. 되돌릴 수 없어요. 먼저 백업을 권장해요.', '모두 삭제')) { State.reset(); MC.go('settings-roster'); } };
  }

  async function importRoster(rows, name) {
    if (!rows.length) return UI.toast('학생이 없어요');
    if (!(await UI.confirm('명단 가져오기', `'${name}' ${rows.length}명으로 시작할까요? ${S().sample ? '예시 데이터는 지워져요.' : '같은 이름의 학생 기록은 유지돼요.'}`, '가져오기', 'mint'))) return;
    const st = S();
    if (st.sample) { const keep = { timetable: st.timetable, apps: st.apps, shop: st.shop, reasons: st.reasons, settings: st.settings }; State.reset(); Object.assign(S(), keep); }
    const S2 = S(); S2.cls.name = name || S2.cls.name;
    rows.forEach(r => { const ex = S2.students.find(s => s.name === r.name); if (ex) ex.no = r.no; else S2.students.push({ id: uid(), no: r.no, name: r.name, role: '', memo: '' }); });
    State.save(); UI.toast(`${rows.length}명을 가져왔어요`); MC.go('class');
    return S2;
  }

  function csvRows(txt) {
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < txt.length; i++) { const ch = txt[i];
      if (q) { if (ch === '"' && txt[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true; else if (ch === ',') { row.push(cur); cur = ''; } else if (ch === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; } else cur += ch; }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }
  async function importMagicCsv(txt) {
    const rows = csvRows(txt.replace(/^﻿/, ''));
    const hi = rows.findIndex(r => r[0] && r[0].includes('학생번호')); if (hi < 0) return UI.toast('매직클래스 AI분석 CSV 형식이 아니에요', 3500);
    const data = rows.slice(hi + 1).filter(r => r.length >= 6 && /^\d+$/.test((r[0] || '').trim()));
    const names = {}; data.forEach(r => names[r[1].trim()] = +r[0]);
    const list = Object.entries(names).map(([name, no]) => ({ no, name })).sort((a, b) => a.no - b.no);
    const S2 = await importRoster(list, S().cls.name); if (!S2) return;
    const idOf = n => (S2.students.find(s => s.name === n.trim()) || {}).id;
    let np = 0, na = 0, nc = 0;
    data.forEach(r => {
      const sid = idOf(r[1]); if (!sid) return; const date = (r[2] || '').trim().slice(0, 10) || today(); const kind = (r[3] || '').trim(); const det = (r[4] || '').trim(); const val = (r[5] || '').trim(); const memo = (r[6] || '').trim();
      const ts = new Date(date + 'T12:00').getTime() || Date.now();
      if (kind === '매직점수') { const m = val.match(/[-+]?\d+/); if (m) { let a = +m[0]; if (/노력|minus|-/.test(val) && a > 0) a = -a; S2.points.push({ id: uid(), sid, amt: a, reason: det || '매직점수', src: 'manual', ts }); np++; } }
      else if (kind === '출석') { if (/결석|미출석|false|X/i.test(val)) { S2.att[date] = S2.att[date] || {}; S2.att[date][sid] = { st: 'absent', memo }; na++; } }
      else if (kind === '상담') { S2.counsel.push({ id: uid(), sid, date, title: det || '상담', content: memo || val, action: '', done: /완료|해결/.test(val), ts, by: '가져옴' }); nc++; }
    });
    State.save(); UI.toast(`가져오기 완료 · 점수 ${np}건 · 결석 ${na}건 · 상담 ${nc}건`, 4000);
  }

  function aiCsv() {
    const st = S(), q = v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const L = ['학생번호,학생이름,날짜,기록분류,세부항목,상태_및_점수,비고_및_메모'];
    const ST = { absent: '결석', late: '지각', early: '조퇴' };
    Class.students().forEach(s => {
      Object.keys(st.att).sort().forEach(d => { const a = st.att[d][s.id]; if (a) L.push([s.no, q(s.name), d, '출석', '', ST[a.st] || '출석', q(a.memo)].join(',')); });
      Class.diaries(s.id).reverse().forEach(d => L.push([s.no, q(s.name), d.date, '마음일기', q(d.emos.join(' ')), moodOf(d.mood).t, q(d.text)].join(',')));
      st.tasks.forEach(x => { const v = (st.taskSt[x.id] || {})[s.id]; if (v) L.push([s.no, q(s.name), x.due, '과제', q(x.title), { A: '◎ 매우잘함', B: '○ 잘함', C: '△ 노력중', '-': '미완료' }[v], ''].join(',')); });
      st.points.filter(p => p.sid === s.id && p.src !== 'task').forEach(p => L.push([s.no, q(s.name), MC.ymd(p.ts), '매직점수', q(p.reason), (p.amt > 0 ? '+' : '') + p.amt, ''].join(',')));
      st.counsel.filter(c => c.sid === s.id).forEach(c => L.push([s.no, q(s.name), c.date, '상담', q(c.title), c.done ? '해결' : '진행중', q(c.content + (c.action ? ' / 조치: ' + c.action : ''))].join(',')));
    });
    return L.join('\n');
  }
})();
