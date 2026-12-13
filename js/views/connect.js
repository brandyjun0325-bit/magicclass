/* 내 PC 프로그램 실제 연결 — 매직클래스 허브(START-Windows.bat / START-Mac.command)로 켰을 때 동작
   - 허브: 같은 주소(/x/...)로 글숲·소리랩 API를 이어 줌, 프로그램 켜기
   - 글숲: 학급·학생 계정 만들기 → 글쓰기 과제 보내기 → 학생이 각자 기기에서 쓴 글 가져오기 → 첨삭·돌려주기 반영
   - 소리랩: 가사 자료로 노래 만들기 → 완성곡을 자료창고에서 바로 듣기 */
(function () {
  'use strict';
  const { icon, esc, UI, S, State, Class, uid, views, Sound } = MC;
  const Lib = MC.Lib, W = window.MC_WRITE;

  /* ================= 허브 ================= */
  const Hub = MC.Hub = {
    st: null, on: false, t: 0,
    async check(force) {
      if (!force && Date.now() - this.t < 3000) return this.st;
      if (location.protocol === 'file:') { this.on = false; this.st = null; return null; }
      try {
        const r = await fetch('/hub/status', { cache: 'no-store' });
        if (!r.ok) throw new Error('no hub');
        const d = await r.json(); if (!d || !d.programs) throw new Error('no hub');
        this.st = d; this.on = true;
      } catch (e) { this.st = null; this.on = false; }
      this.t = Date.now();
      return this.st;
    },
    prog(id) { return (this.st && this.st.programs[id]) || null; },
    up(id) { const p = this.prog(id); return !!(p && p.up); },
    async start(id, test) {
      const r = await fetch(`/hub/start/${id}${test ? '?test=1' : ''}`, { method: 'POST' });
      return r.json();
    },
    /** 켜질 때까지 기다리기 (최대 sec초) */
    async waitUp(id, sec) {
      for (let i = 0; i < sec; i++) { await new Promise(r => setTimeout(r, 1000)); await this.check(true); if (this.up(id)) return true; }
      return false;
    },
    async api(prog, path, opt) {
      opt = opt || {};
      const h = { 'Content-Type': 'application/json' };
      if (prog === 'sorilab') { const t = Sori.token(); if (t) h.Authorization = 'Bearer ' + t; }
      let r;
      try { r = await fetch(`/x/${prog}${path}`, { method: opt.method || 'GET', headers: h, body: opt.body ? JSON.stringify(opt.body) : undefined, credentials: 'same-origin', cache: 'no-store' }); }
      catch (e) { const er = new Error('연결하지 못했어요. 허브 창이 켜져 있는지 확인해 주세요.'); er.status = 0; throw er; }
      let d = {}; try { d = await r.json(); } catch (e) { }
      if (!r.ok) {
        const msg = d.error || (typeof d.detail === 'string' ? d.detail : Array.isArray(d.detail) ? '입력한 값을 다시 확인해 주세요.' : '') || `오류가 났어요 (${r.status})`;
        const er = new Error(msg); er.status = r.status; er.off = !!d.off; throw er;
      }
      return d;
    }
  };

  /** 허브가 없을 때 보여 줄 안내 */
  const hubHow = what => `<div class="hub-how"><b>🔌 '${esc(what)}'를 쓰려면 매직클래스를 허브로 켜 주세요</b>
    <ol><li>매직클래스 폴더의 <code>START-Windows.bat</code> (맥: <code>START-Mac.command</code>)을 더블클릭해요.</li>
    <li>검은 창이 뜨고 브라우저가 <code>http://localhost:5050</code>으로 열려요. 이 창에서 쓰면 돼요.</li>
    <li>Node.js가 필요해요 (<a href="https://nodejs.org" target="_blank" rel="noopener">nodejs.org</a> LTS, 한 번만 설치).</li></ol>
    <p class="small muted" style="margin:0">허브 없이도 매직클래스의 다른 기능은 모두 그대로 쓸 수 있어요.</p></div>`;

  /* ================= 글숲 ================= */
  const gsState = () => { const st = S(); if (!st.gs) st.gs = { students: {}, prompts: {} }; st.gs.students = st.gs.students || {}; st.gs.prompts = st.gs.prompts || {}; return st.gs; };
  const A = () => { const s = S(); if (!s.wassign) s.wassign = []; return s.wassign; };
  const Wr = () => { const s = S(); if (!s.writings) s.writings = []; return s.writings; };
  const bandOf = g => !g ? 'e34' : g <= 2 ? 'e12' : g <= 4 ? 'e34' : 'e56';

  const GS = MC.Geulsup = {
    linked() { const g = gsState(); return !!g.groupId; },
    /** 매직클래스 학생 ↔ 글숲 학생 */
    sidOf(gsStudent) {
      const g = gsState();
      const hit = Object.entries(g.students).find(([, v]) => v.id === gsStudent.id); if (hit) return hit[0];
      const s = Class.students().find(x => +x.no === +gsStudent.number); return s ? s.id : null;
    },
    /** 명단 맞추기: 글숲에 없는 번호의 학생을 만들고 처음 비밀번호를 기억 */
    async syncStudents() {
      const g = gsState();
      const d = await Hub.api('geulsup', `/api/groups/${g.groupId}`);
      const have = new Map(d.students.map(s => [+s.number, s]));
      const sts = Class.students();
      sts.forEach(s => { const x = have.get(+s.no); if (x) g.students[s.id] = Object.assign(g.students[s.id] || {}, { id: x.id, number: x.number }); });
      const need = sts.filter(s => s.no && !have.has(+s.no));
      let made = 0;
      if (need.length) {
        const r = await Hub.api('geulsup', `/api/groups/${g.groupId}/students`, { method: 'POST', body: { students: need.map(s => ({ number: +s.no, nickname: s.name })) } });
        r.created.forEach(c => { const s = sts.find(x => +x.no === +c.number); if (s) g.students[s.id] = { id: c.id, number: c.number, pin: c.initialPassword }; made++; });
      }
      // 이름이 바뀐 학생은 별칭도 맞춤
      for (const s of sts) { const x = have.get(+s.no); if (x && x.nickname !== s.name) { try { await Hub.api('geulsup', `/api/students/${x.id}`, { method: 'PATCH', body: { nickname: s.name } }); } catch (e) { } } }
      State.save();
      return { made, total: sts.length };
    },
    async resetPin(sid) {
      const g = gsState(), m = g.students[sid]; if (!m) return;
      const r = await Hub.api('geulsup', `/api/students/${m.id}/reset`, { method: 'POST', body: {} });
      m.pin = r.initialPassword; State.save(); return m.pin;
    },
    /** 글쓰기 과제 → 글숲 글감 */
    async push(a) {
      const g = gsState();
      const body = { title: a.title, genre: a.genre || 'free', desc: a.desc || '', questions: a.questions || [], minChars: a.min || 0, dueAt: a.due || null, status: a.on ? 'open' : 'closed', settings: { style: a.style || 'coach', feedbackRelease: 'auto', autoFeedback: true } };
      const pid = g.prompts[a.id];
      let p;
      if (pid) { try { p = await Hub.api('geulsup', `/api/prompts/${pid}`, { method: 'PATCH', body }); } catch (e) { if (e.status !== 404) throw e; } }
      if (!p) p = await Hub.api('geulsup', `/api/groups/${g.groupId}/prompts`, { method: 'POST', body });
      g.prompts[a.id] = p.id; State.save();
      return p;
    },
    /** 글숲 글 → 매직클래스 글쓰기 숲 */
    async pull(a) {
      const g = gsState(), pid = g.prompts[a.id]; if (!pid) return { n: 0, sub: 0 };
      const d = await Hub.api('geulsup', `/api/prompts/${pid}/writings`);
      let n = 0, sub = 0;
      d.rows.forEach(row => {
        const gw = row.writing; if (!gw || !String(gw.content || '').trim()) return;
        const sid = GS.sidOf(row.student); if (!sid) return;
        let w = Wr().find(x => x.gsId === gw.id) || Wr().find(x => x.aid === a.id && x.sid === sid);
        const fresh = !w;
        if (!w) { w = { id: uid(), aid: a.id, sid, title: a.title, text: '', status: 'draft', history: [], ts: Date.parse(gw.createdAt || '') || Date.now() }; Wr().push(w); }
        const gUpd = Date.parse(gw.updatedAt || gw.submittedAt || '') || Date.now();
        const localReviewed = (w.status === 'returned' || w.status === 'done') && (w.reviewTs || 0) >= gUpd;
        const wasDraft = fresh || w.status === 'draft';
        if (w.text && w.text !== gw.content && gw.status !== 'draft') w.history = (w.history || []).concat({ text: w.text, ts: w.upd || w.ts, fb: w.fb ? w.fb.total : null }).slice(-6);
        w.gsId = gw.id; w.text = gw.content; w.upd = gUpd; w.src = 'geulsup';
        if (!localReviewed) w.status = gw.status;
        if (gw.teacherComment && !w.tFb) w.tFb = gw.teacherComment;
        if (w.status !== 'draft') {
          const fb = W.basicFeedback({ text: w.text, genre: a.genre, minChars: a.min, title: a.title, promptTitle: a.title, style: a.style || 'coach', revisionCount: (w.history || []).length });
          if (gw.feedback) ['summary', 'strengths', 'improvements', 'questions', 'scores', 'total', 'areaComments'].forEach(k => { if (gw.feedback[k] != null) fb[k] = gw.feedback[k]; });
          w.fb = fb; w.care = !!(gw.care || fb.care);
          if (wasDraft) { sub++; if (a.pt) Class.award(sid, a.pt, `글쓰기 '${a.title}' 제출 (글숲)`, 'writing'); if (a.task) { const st = S(); st.taskSt[a.task] = st.taskSt[a.task] || {}; if (!st.taskSt[a.task][sid] || st.taskSt[a.task][sid] === '-') st.taskSt[a.task][sid] = 'B'; } }
        }
        n++;
      });
      g.last = Date.now(); State.save(); MC.redrawNav && MC.redrawNav();
      return { n, sub };
    },
    async pullAll() {
      const g = gsState(); let n = 0, sub = 0;
      for (const a of A()) if (g.prompts[a.id]) { const r = await GS.pull(a); n += r.n; sub += r.sub; }
      return { n, sub };
    },
    /** 매직클래스에서 첨삭·돌려주기 → 글숲 학생 화면에도 */
    async pushReview(w) {
      if (!w || !w.gsId) return;
      w.reviewTs = Date.now(); State.save(true);
      await Hub.check();
      if (!Hub.on) return UI.toast('글숲에는 허브를 켠 뒤 [글숲에서 가져오기]를 누르면 반영돼요');
      try {
        const body = { teacherComment: w.tFb || '' };
        if (w.status === 'returned' || w.status === 'done') body.status = w.status;
        await Hub.api('geulsup', `/api/writings/${w.gsId}/review`, { method: 'PATCH', body });
      } catch (e) { UI.toast('글숲에 반영하지 못했어요: ' + e.message); }
    },
    /** 과제 화면의 [글숲] 버튼 */
    async assignButton(a) {
      await Hub.check();
      if (!Hub.on || !Hub.up('geulsup') || !GS.linked()) return MC.go('gs');
      const g = gsState();
      try {
        if (!g.prompts[a.id]) { await GS.syncStudents(); await GS.push(a); Sound.play('pop'); UI.toast('글숲에 과제를 냈어요 — 학생들이 각자 기기에서 쓸 수 있어요'); }
        else { const r = await GS.pull(a); Sound.play('pop'); UI.toast(r.n ? `글숲에서 글 ${r.n}편을 가져왔어요${r.sub ? ` (새로 제출 ${r.sub}편)` : ''}` : '아직 글숲에 쓴 글이 없어요'); }
        MC.refresh();
      } catch (e) { UI.toast(e.message); if (e.status === 401) MC.go('gs'); }
    },
    printCards() {
      const g = gsState(), p = Hub.prog('geulsup');
      const url = p ? p.studentUrl : 'http://(선생님 PC 주소):3000';
      const rows = Class.students().map(s => { const m = g.students[s.id] || {}; return `<div class="cd"><div class="t">🌲 글숲 로그인 카드</div><div class="n">${s.no}번 ${esc(s.name)}</div><table><tr><th>주소</th><td>${esc(url)}</td></tr><tr><th>학급 코드</th><td><b>${esc(g.code || '')}</b></td></tr><tr><th>번호</th><td>${s.no}</td></tr><tr><th>비밀번호</th><td><b>${esc(m.pin || '(선생님께 물어보기)')}</b></td></tr></table></div>`; }).join('');
      const html = `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>글숲 로그인 카드</title><style>body{font-family:Pretendard,system-ui,sans-serif;margin:16px}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.cd{border:1.5px dashed #94a3b8;border-radius:12px;padding:12px;break-inside:avoid}.t{font-size:12px;color:#16a34a;font-weight:700}.n{font-size:20px;font-weight:800;margin:4px 0 8px}table{width:100%;border-collapse:collapse;font-size:13px}th{text-align:left;color:#64748b;font-weight:500;width:70px;padding:2px 0}td{padding:2px 0;word-break:break-all}@media print{.np{display:none}}</style></head><body><p class="np"><button onclick="print()">인쇄하기</button> 잘라서 학생에게 나눠 주세요. 처음 로그인한 뒤 비밀번호를 바꿀 수 있어요.</p><div class="g">${rows}</div></body></html>`;
      const wnd = window.open('', '_blank'); if (!wnd) return UI.toast('팝업이 막혀 있어요. 허용해 주세요.');
      wnd.document.write(html); wnd.document.close();
    }
  };

  /* ---------- 글숲 연결 화면 ---------- */
  views.gs = {
    title: '🌲 글숲 서버 연결',
    sub: '학생이 각자 태블릿·크롬북에서 로그인해 글을 쓰고, 매직클래스에서 확인·첨삭해요.',
    nav: 'write', back: () => 'write',
    render(root, _, actions) {
      root.innerHTML = '<div class="card empty">연결 상태를 확인하고 있어요…</div>';
      let alive = true;
      draw();
      return () => { alive = false; };

      async function draw() {
        await Hub.check(true); if (!alive) return;
        const g = gsState(), p = Hub.prog('geulsup');
        actions.innerHTML = '';
        if (!Hub.on) { root.innerHTML = `<section class="card">${hubHow('글숲 서버 연결')}</section>${intro()}`; return; }
        if (!p || !p.up) {
          root.innerHTML = `<section class="card"><div class="row"><span class="lstat">⚪ 글숲 서버가 꺼져 있어요</span><span class="grow"></span>${p && p.canStart ? `<button class="btn mint" id="gs-start">${icon('play')}글숲 서버 켜기</button>` : ''}</div>${p && p.canStart ? '' : '<p class="small muted">local/geulsup 폴더가 없어요. 매직클래스 압축을 다시 풀어 주세요.</p>'}</section>${intro()}`;
          const b = root.querySelector('#gs-start');
          if (b) b.onclick = async () => { b.disabled = true; b.textContent = '켜는 중…'; const r = await Hub.start('geulsup'); if (!r.ok) { UI.toast(r.error); b.disabled = false; return; } await Hub.waitUp('geulsup', 15); draw(); };
          return;
        }
        let me = null; try { me = (await Hub.api('geulsup', '/api/me')).user; } catch (e) { }
        if (!alive) return;
        if (!me || me.role !== 'teacher') return login(g);
        if (!g.groupId) return pickGroup(g, me);
        dash(g, me, p);
      }

      function intro() {
        return `<section class="card"><h2>${icon('pen')}글숲 서버로 할 수 있는 일</h2><div class="how3"><div><b>학생 계정</b><span>학급 코드 + 번호 + 4자리 비밀번호로 각자 기기에서 로그인해요. 로그인 카드를 인쇄해 나눠 줘요.</span></div><div><b>과제 보내기</b><span>글쓰기 숲에서 낸 과제를 그대로 글숲에 올려요. 맞춤법·5영역 피드백도 학생 화면에 바로 나와요.</span></div><div><b>글 가져오기</b><span>학생 글이 글쓰기 숲으로 모여요. 첨삭·고쳐 쓰기·문집·매직 점수까지 매직클래스에서 이어서 해요.</span></div></div></section>`;
      }

      function login(g) {
        root.innerHTML = `<section class="card gs-login"><h2>${icon('lock')}선생님 계정</h2><p class="small muted">글숲 서버(이 PC)에만 저장되는 계정이에요. 처음이면 [처음이에요]를 눌러 만들어요.</p>
          <div class="col" style="max-width:420px"><label class="field">이메일<input class="input" id="gs-e" type="email" value="${esc(g.email || '')}" autocomplete="username"></label>
          <label class="field">비밀번호 (8자 이상)<input class="input" id="gs-p" type="password" autocomplete="current-password"></label>
          <label class="field" id="gs-nw" hidden>이름<input class="input" id="gs-n" value="${esc((S().cls.teacher || '').replace(/\s*선생님$/, ''))}"></label>
          <div class="row"><button class="btn mint" id="gs-login">로그인</button><button class="btn ghost" id="gs-new">처음이에요 (계정 만들기)</button></div><div class="small coral-t" id="gs-err"></div></div></section>`;
        let mode = 'login';
        const err = t => { root.querySelector('#gs-err').textContent = t || ''; };
        root.querySelector('#gs-new').onclick = () => { mode = mode === 'login' ? 'signup' : 'login'; root.querySelector('#gs-nw').hidden = mode === 'login'; root.querySelector('#gs-login').textContent = mode === 'login' ? '로그인' : '계정 만들기'; root.querySelector('#gs-new').textContent = mode === 'login' ? '처음이에요 (계정 만들기)' : '이미 계정이 있어요'; err(''); };
        root.querySelector('#gs-login').onclick = async () => {
          const email = root.querySelector('#gs-e').value.trim(), password = root.querySelector('#gs-p').value;
          try {
            if (mode === 'login') await Hub.api('geulsup', '/api/teacher/login', { method: 'POST', body: { email, password } });
            else await Hub.api('geulsup', '/api/teacher/signup', { method: 'POST', body: { email, password, name: root.querySelector('#gs-n').value.trim() || '선생님' } });
            g.email = email; State.save(true); Sound.play('pop'); draw();
          } catch (e) { err(e.message); }
        };
        root.querySelector('#gs-p').onkeydown = e => { if (e.key === 'Enter') root.querySelector('#gs-login').click(); };
      }

      async function pickGroup(g, me) {
        let groups = []; try { groups = await Hub.api('geulsup', '/api/groups'); } catch (e) { }
        if (!alive) return;
        const cls = S().cls;
        root.innerHTML = `<section class="card"><h2>${icon('users')}어느 학급과 이을까요?</h2><p class="small muted">${esc(me.name)} 선생님으로 로그인했어요.</p>
          <div class="col">${groups.map(x => `<button class="rel" data-g="${x.id}"><span>🌲</span><span class="grow"><b>${esc(x.name)}</b><small>학생 ${x.studentCount}명 · 글감 ${x.promptCount}개 · 코드 ${esc(x.code)}</small></span><span class="pill gray">이 학급과 잇기</span></button>`).join('')}
          <button class="btn mint" id="gs-mk">${icon('plus')}'${esc(cls.name)}' 학급 새로 만들고 명단 보내기</button></div></section>`;
        root.onclick = async e => {
          const b = e.target.closest('[data-g]');
          if (b) { const x = groups.find(y => y.id === b.dataset.g); Object.assign(g, { groupId: x.id, code: x.code, name: x.name }); State.save(); return draw(); }
          if (e.target.closest('#gs-mk')) {
            try {
              const x = await Hub.api('geulsup', '/api/groups', { method: 'POST', body: { name: cls.name || '우리 반', band: bandOf(+cls.grade) } });
              Object.assign(g, { groupId: x.id, code: x.code, name: x.name }); State.save();
              const r = await GS.syncStudents(); UI.toast(`학급을 만들고 학생 ${r.made}명 계정을 만들었어요`); Sound.play('tada'); root.onclick = null; draw();
            } catch (er) { UI.toast(er.message); }
          }
        };
      }

      async function dash(g, me, p) {
        let d = null; try { d = await Hub.api('geulsup', `/api/groups/${g.groupId}`); } catch (e) { if (e.status === 404 || e.status === 403) { g.groupId = null; State.save(); return draw(); } UI.toast(e.message); return; }
        if (!alive) return;
        g.code = d.group.code;
        const sts = Class.students(), reg = sts.filter(s => g.students[s.id]).length;
        const byPid = Object.fromEntries(d.prompts.map(x => [x.id, x]));
        const as = A().slice().sort((a, b) => b.ts - a.ts);
        const linkedPids = new Set(Object.values(g.prompts));
        const orphan = d.prompts.filter(x => !linkedPids.has(x.id));
        actions.innerHTML = `<button class="btn sm mint" id="gs-pull">${icon('download')}모든 글 가져오기</button><button class="btn sm ghost" id="gs-out">로그아웃</button>`;
        root.innerHTML = `<div class="grid g-dash">
          <section class="card s4 gs-code"><div class="small muted">학급 코드</div><div class="big-code">${esc(d.group.code)}</div><div class="small">학생 주소 <b>${esc(p.studentUrl)}</b></div><p class="small muted" style="margin:6px 0 0">학생 기기와 이 PC가 같은 와이파이에 있어야 해요.</p></section>
          <section class="card s8"><h2>${icon('users')}학생 계정 <span class="pill ${reg === sts.length ? 'mint' : 'gold'}">${reg}/${sts.length}명</span></h2>
            <p class="small muted" style="margin:0 0 10px">번호와 이름은 매직클래스 명단을 따라가요. 학생이 비밀번호를 잊으면 이름을 눌러 새로 만들어요.</p>
            <div class="who-grid gs-pins">${sts.map(s => { const m = g.students[s.id]; return `<button class="chip ${m ? 'on' : ''}" data-pin="${s.id}" title="${m ? '눌러서 비밀번호 새로 만들기' : '아직 계정 없음'}">${s.no}. ${esc(s.name)}${m && m.pin ? `<span class="gs-pin"> · ${esc(m.pin)}</span>` : ''}</button>`; }).join('')}</div>
            <div class="row" style="margin-top:10px"><button class="btn sm" id="gs-sync">${icon('reset')}명단 맞추기</button><label class="switch"><input type="checkbox" id="gs-show"><span class="track"></span><span class="small">비밀번호 보기</span></label><button class="btn sm ghost" id="gs-card">${icon('print')}로그인 카드 인쇄</button><span class="grow"></span><span class="small muted">${esc(me.name)} 선생님 · ${esc(d.group.name)}</span></div></section>
          <section class="card s12"><h2>${icon('pen')}글쓰기 과제 ${g.last ? `<span class="small muted">마지막으로 가져온 때 ${MC.ago(g.last)}</span>` : ''}</h2>
            ${as.length ? as.map(a => { const x = byPid[g.prompts[a.id]]; const c = x ? x.counts : null; return `<div class="list-row gs-row"><span>${a.on ? '🌲' : '📕'}</span><span class="grow"><b>${esc(a.title)}</b><small class="muted"> ${x ? `글숲: 제출 ${c.submitted + c.returned + c.done}/${c.total} · 쓰는 중 ${c.draft}` : '아직 글숲에 안 냈어요'}</small></span>${x ? `<button class="btn sm" data-pull="${a.id}">${icon('download')}글 가져오기</button>` : `<button class="btn sm mint" data-push="${a.id}">${icon('upload')}글숲에 내기</button>`}<button class="btn sm ghost" data-open="${a.id}">열기</button></div>`; }).join('') : `<div class="empty"><p>글쓰기 숲에서 과제를 먼저 내 주세요.</p><button class="btn grape" onclick="MC.go('write-lib~')">글감 골라 과제 내기</button></div>`}
            ${orphan.length ? `<div class="fh" style="margin-top:12px">글숲에서 직접 만든 글감</div>${orphan.map(x => `<div class="list-row gs-row"><span>📝</span><span class="grow"><b>${esc(x.title)}</b><small class="muted"> 제출 ${x.counts.submitted + x.counts.returned + x.counts.done}/${x.counts.total}</small></span><button class="btn sm" data-adopt="${x.id}">매직클래스 과제로 가져오기</button></div>`).join('')}` : ''}
          </section></div>`;
        root.querySelector('#gs-show').onchange = e => root.querySelector('.gs-pins').classList.toggle('show', e.target.checked);
        actions.onclick = async e => {
          if (e.target.closest('#gs-pull')) { try { const r = await GS.pullAll(); Sound.play('pop'); UI.toast(r.n ? `글 ${r.n}편을 가져왔어요${r.sub ? ` (새로 제출 ${r.sub}편)` : ''}` : '가져올 글이 아직 없어요'); draw(); } catch (er) { UI.toast(er.message); } }
          if (e.target.closest('#gs-out')) { try { await Hub.api('geulsup', '/api/logout', { method: 'POST', body: {} }); } catch (er) { } draw(); }
        };
        root.onclick = async e => {
          const t = e.target.closest('button'); if (!t) return;
          try {
            if (t.id === 'gs-sync') { const r = await GS.syncStudents(); UI.toast(r.made ? `학생 ${r.made}명 계정을 새로 만들었어요` : '명단이 이미 맞아요'); return draw(); }
            if (t.id === 'gs-card') return GS.printCards();
            if (t.dataset.pin) { const s = Class.byId(t.dataset.pin); if (!g.students[s.id]) return UI.toast('[명단 맞추기]를 먼저 눌러 주세요'); if (!(await UI.confirm(`${s.name} 비밀번호 새로 만들기`, '지금 쓰는 비밀번호는 더 이상 안 돼요.', '새로 만들기', 'mint'))) return; const pin = await GS.resetPin(s.id); UI.toast(`${s.name} 새 비밀번호: ${pin}`); return draw(); }
            if (t.dataset.push) { const a = A().find(x => x.id === t.dataset.push); await GS.syncStudents(); await GS.push(a); Sound.play('pop'); UI.toast('글숲에 과제를 냈어요'); return draw(); }
            if (t.dataset.pull) { const a = A().find(x => x.id === t.dataset.pull); const r = await GS.pull(a); UI.toast(r.n ? `글 ${r.n}편을 가져왔어요` : '아직 쓴 글이 없어요'); return draw(); }
            if (t.dataset.open) return MC.go('write-a~' + t.dataset.open);
            if (t.dataset.adopt) {
              const x = d.prompts.find(y => y.id === t.dataset.adopt);
              const a = { id: uid(), title: x.title, genre: x.genre, desc: x.desc || '', questions: x.questions || [], min: x.minChars || 0, due: x.dueAt ? String(x.dueAt).slice(0, 10) : '', style: (x.settings || {}).style || 'coach', pt: 0, on: x.status === 'open', ts: Date.now() };
              A().unshift(a); g.prompts[a.id] = x.id; State.save();
              const r = await GS.pull(a); UI.toast(`과제로 가져왔어요${r.n ? ` · 글 ${r.n}편` : ''}`); return draw();
            }
          } catch (er) { UI.toast(er.message); }
        };
      }
    }
  };

  /* ================= 소리랩 ================= */
  const SK = 'magicclass-plus:sorilab';
  const Sori = MC.Sorilab = {
    token() { try { return (JSON.parse(localStorage.getItem(SK) || '{}') || {}).token || ''; } catch (e) { return ''; } },
    setToken(t, user) { localStorage.setItem(SK, JSON.stringify({ token: t, nick: user && user.nickname })); },
    nick() { try { return (JSON.parse(localStorage.getItem(SK) || '{}') || {}).nick || ''; } catch (e) { return ''; } },
    /** 가사 자료 → 노래 만들기 */
    async make(x) {
      await Hub.check(true);
      const p = Hub.prog('sorilab');
      if (!Hub.on || !p || !p.up) {
        const body = UI.el(`<div class="col">${!Hub.on ? hubHow('소리랩으로 노래 만들기') : `<div class="row"><span class="lstat">⚪ 소리랩이 꺼져 있어요</span><span class="grow"></span>${p.canStart ? `<button class="btn mint" id="sr-st">켜기</button><button class="btn ghost" id="sr-tt" title="GPU 없이 간단한 소리로 체험">체험 모드로 켜기</button>` : ''}</div>${p.canStart ? '' : '<p class="small">처음 한 번 <code>local/sorilab/setup.bat</code>을 실행해 설치해 주세요 (Python 3.12 필요). 그다음부터는 여기서 켤 수 있어요.</p>'}`}<p class="small muted" style="margin:0">지금은 가사를 복사해 두었어요. 소리랩 화면에 붙여넣어도 돼요.</p></div>`);
        UI.copy(x.body.text || '', '가사를 복사했어요');
        UI.modal({ title: '🎵 소리랩', body, wide: true, buttons: [{ label: '닫기', cls: 'ghost' }], onOpen: (bd, close) => {
          const go = async test => { bd.querySelectorAll('button').forEach(b => b.disabled = true); const r = await Hub.start('sorilab', test); if (!r.ok) { UI.toast(r.error); return; } UI.toast('소리랩을 켜는 중이에요 (처음엔 1분 넘게 걸릴 수 있어요)'); const ok = await Hub.waitUp('sorilab', 90); close(); if (ok) Sori.make(x); else UI.toast('아직 켜지는 중이에요. 잠시 뒤 다시 눌러 주세요.'); };
          const a = bd.querySelector('#sr-st'), b = bd.querySelector('#sr-tt'); if (a) a.onclick = () => go(false); if (b) b.onclick = () => go(true);
        } });
        return;
      }
      if (!Sori.token() || !(await Sori.me())) return Sori.login(() => Sori.make(x));
      let cfg = {}; try { cfg = await Hub.api('sorilab', '/api/config'); } catch (e) { }
      let me = await Sori.me();
      const g = +S().cls.grade || 3;
      const style = g <= 2 ? '초등 저학년이 따라 부르기 쉬운 밝은 동요, 피아노와 실로폰, 느린 박자' : '초등학생이 신나게 부르는 밝은 K-팝 스타일 동요, 쉬운 멜로디, 경쾌한 드럼';
      const body = UI.el(`<div class="col"><div class="row"><span class="pill mint">🟢 소리랩 연결됨</span><span class="small muted grow">${esc(me.nickname || '')} · 크레딧 ${me.credits}</span>${cfg.engine === 'mock' ? '<span class="pill gold">체험 모드 (간단한 소리)</span>' : ''}</div>
        <label class="field">노래 제목<input class="input" id="sr-t" maxlength="80" value="${esc(x.title)}"></label>
        <label class="field">어떤 느낌의 노래? (스타일)<input class="input" id="sr-p" maxlength="500" value="${esc(style)}"></label>
        <label class="field">가사<textarea class="textarea" id="sr-l" style="min-height:200px" maxlength="4000">${esc(x.body.text || '')}</textarea></label>
        <div class="row"><label class="field" style="width:160px">길이<select class="select" id="sr-d"><option value="60">1분</option><option value="90" selected>1분 30초</option><option value="120">2분</option></select></label><p class="small muted grow" style="margin:0">실제 가수·곡 이름은 쓸 수 없어요. 한 번에 ${cfg.versions_per_request || 2}가지 버전이 만들어져요.</p></div></div>`);
      UI.modal({ title: '🎵 소리랩으로 노래 만들기', body, wide: true, buttons: [{ label: '취소', cls: 'ghost' }, { label: '노래 만들기', cls: 'grape', onClick: async bd => {
        try {
          const r = await Hub.api('sorilab', '/api/songs', { method: 'POST', body: { mode: 'custom', title: bd.querySelector('#sr-t').value.trim(), prompt: bd.querySelector('#sr-p').value.trim(), lyrics: bd.querySelector('#sr-l').value.trim(), duration: +bd.querySelector('#sr-d').value, language: 'ko', instrumental: false } });
          x.body.songs = (r.songs || []).map(s => ({ id: s.id, title: s.title, status: s.status, ts: Date.now() })).concat(x.body.songs || []).slice(0, 12);
          Lib.update(x); Lib.use(x, 'sorilab'); Class.log('app', `소리랩 노래 만들기 '${x.title}'`);
          Sound.play('pop'); UI.toast('노래를 만들고 있어요 — 자료 화면에서 진행 상황이 보여요');
          if (!location.hash.startsWith('#lib-' + x.id)) MC.go('lib-' + x.id); else MC.refresh();
        } catch (e) { UI.toast(e.message); if (e.status === 401) { Sori.setToken(''); } return false; }
      } }] });
    },
    async me() { try { return await Hub.api('sorilab', '/api/me'); } catch (e) { return null; } },
    login(then) {
      const body = UI.el(`<div class="col"><p class="small muted" style="margin:0">소리랩(이 PC)에 만든 계정으로 들어가요. 계정이 없으면 바로 체험으로 시작할 수 있어요.</p>
        <label class="field">이메일<input class="input" id="sl-e" type="email" autocomplete="username"></label><label class="field">비밀번호<input class="input" id="sl-p" type="password" autocomplete="current-password"></label>
        <div class="hub-how small"><label class="switch"><input type="checkbox" id="sl-a"><span class="track"></span><span>이용약관·개인정보처리방침에 동의해요</span></label><label class="switch"><input type="checkbox" id="sl-14"><span class="track"></span><span>만 14세 이상(선생님)이에요</span></label></div><div class="small coral-t" id="sl-err"></div></div>`);
      const err = t => { body.querySelector('#sl-err').textContent = t; };
      UI.modal({ title: '🎵 소리랩 로그인', body, buttons: [{ label: '체험으로 시작', cls: 'ghost', onClick: async bd => {
        if (!bd.querySelector('#sl-a').checked || !bd.querySelector('#sl-14').checked) { err('체험으로 시작하려면 두 가지 모두 체크해 주세요.'); return false; }
        try { const r = await Hub.api('sorilab', '/api/auth/guest', { method: 'POST', body: { agree_terms: true, age_14: true } }); Sori.setToken(r.token, r.user); setTimeout(then, 50); } catch (e) { err(e.message); return false; }
      } }, { label: '로그인', onClick: async bd => {
        try { const r = await Hub.api('sorilab', '/api/auth/login', { method: 'POST', body: { email: bd.querySelector('#sl-e').value.trim(), password: bd.querySelector('#sl-p').value } }); Sori.setToken(r.token, r.user); setTimeout(then, 50); } catch (e) { err(e.message); return false; }
      } }] });
    },
    /** 자료 화면의 '소리랩 노래' 칸 */
    block(host, x) {
      const songs = (x.body && x.body.songs) || [];
      if (!songs.length) { host.hidden = true; return () => { }; }
      host.hidden = false;
      let alive = true, timer = null;
      const paint = () => {
        host.innerHTML = `<h2>🎵 소리랩 노래 <span class="pill gray">${songs.length}곡</span></h2><div class="col">${songs.map(s => `<div class="list-row song-row"><b class="grow">${esc(s.title)}</b>${s.status === 'done' && s.url ? `<audio controls preload="none" src="${esc(s.url)}"></audio><a class="btn sm ghost" href="${esc(s.url)}" download="${esc(s.title)}.mp3">${icon('download')}</a>` : s.status === 'failed' ? `<span class="pill coral">만들지 못했어요</span>` : `<span class="pill gold">${s.status === 'running' ? '만드는 중…' : `기다리는 중${s.q ? ` (${s.q}번째)` : '…'}`}</span>`}</div>`).join('')}</div>${Hub.on ? '' : '<p class="small muted" style="margin:6px 0 0">노래를 들으려면 허브로 켜고 소리랩이 켜져 있어야 해요.</p>'}`;
      };
      const refresh = async () => {
        await Hub.check(); if (!alive) return;
        if (!Hub.up('sorilab')) { paint(); return; }
        let changed = false;
        for (const s of songs) {
          if (s.status === 'done' && s.url && s.urlTs && Date.now() - s.urlTs < 5 * 3600e3) continue;
          try { const d = await Hub.api('sorilab', `/api/songs/${s.id}`); s.status = d.status; s.q = d.queue_position; if (d.audio_url) { s.url = '/x/sorilab' + d.audio_url; s.urlTs = Date.now(); } changed = true; } catch (e) { if (e.status === 404) { s.status = 'failed'; changed = true; } }
        }
        if (!alive) return;
        if (changed) State.save(true);
        paint();
        if (songs.some(s => s.status === 'queued' || s.status === 'running')) timer = setTimeout(refresh, 4000);
      };
      paint(); refresh();
      return () => { alive = false; clearTimeout(timer); };
    }
  };

  /* ================= 기존 화면과 잇기 ================= */
  const open0 = MC.openApp;
  MC.openApp = function (id, ctx) {
    ctx = ctx || {};
    if (id === 'sorilab' && ctx.lib) return Sori.make(ctx.lib);
    if (id === 'geulsup') return MC.go('gs');
    return open0(id, ctx);
  };
  Hub.check();
})();
