/* 오늘 — 하루의 시작 화면. 모든 모듈의 '지금 해야 할 일'이 모이는 곳 */
(function () {
  const { icon, esc, UI, S, State, Class, today, fmtTime, ago, moodOf, MOODS, sum, views } = MC;

  views.today = {
    title: '오늘',
    sub: () => `${S().cls.school ? S().cls.school + ' ' : ''}${S().cls.name}`,
    render(root, _, actions) {
      const st = S(), t = today();
      const kids = Class.students(), N = kids.length;
      const present = Class.present(t);
      const absent = kids.filter(s => Class.attOf(t, s.id) === 'absent');
      const late = kids.filter(s => Class.attOf(t, s.id) === 'late');
      const todayPts = st.points.filter(p => MC.ymd(p.ts) === t);
      const plusPts = sum(todayPts.filter(p => p.amt > 0).map(p => p.amt));
      const diaries = st.diary.filter(d => d.date === t);
      const avgMood = diaries.length ? sum(diaries.map(d => d.mood)) / diaries.length : 0;
      const care = Class.careList();
      const task = st.tasks.filter(x => x.due <= t).sort((a, b) => b.due.localeCompare(a.due))[0];
      const taskDone = task ? kids.filter(s => ['A', 'B'].includes((st.taskSt[task.id] || {})[s.id])).length : 0;
      const g = Class.goal();
      const h = new Date().getHours();
      const greet = h < 12 ? '좋은 아침이에요' : h < 17 ? '오늘 수업도 힘내세요' : '오늘 하루도 수고하셨어요';

      actions.innerHTML = `<button class="btn sm ghost" id="go-kiosk">${icon('tablet')}학생 키오스크</button>`;
      actions.querySelector('#go-kiosk').onclick = () => MC.go('kiosk');

      root.innerHTML = `
      ${st.sample ? `<div class="card" style="margin-bottom:16px;display:flex;gap:12px;align-items:center;flex-wrap:wrap;background:var(--gold-soft);border-color:transparent;box-shadow:none"><b>지금 보이는 반은 예시 데이터예요.</b><span class="muted small" style="flex:1 1 220px">둘러본 뒤 우리 반 명단으로 시작하세요.</span><button class="btn sm" id="start-real">${icon('users')}우리 반으로 시작하기</button></div>` : ''}
      <div class="hello"><div class="grow"><h2>${greet}, ${esc(st.cls.teacher || '')}${st.cls.teacher ? ' ' : ''}선생님</h2>
        <p>${N ? `출석 ${present.length}명 · 마음 체크 ${diaries.length}명 · 오늘 칭찬 ${todayPts.filter(p => p.amt > 0).length}번` : '먼저 설정에서 학생 명단을 등록해 주세요.'}</p></div>
        <div class="row"><button class="btn ghost" id="q-att">${icon('check')}출석 부르기</button><button class="btn gold" id="q-award">${icon('spark')}칭찬하기</button></div></div>

      <div class="stat-row" style="margin-bottom:16px">
        <button class="stat" data-go="attend"><div class="k">${icon('check')}출석</div><div class="v">${present.length}<small> / ${N}</small></div><div class="d">${absent.length ? '결석 ' + absent.map(s => esc(s.name)).join(', ') : '전원 출석'}${late.length ? ` · 지각 ${late.length}` : ''}</div></button>
        <button class="stat" data-go="class"><div class="k">${icon('spark')}오늘 모은 점수</div><div class="v">+${plusPts}</div><div class="d">학급 목표 ${Math.round(g.pct * 100)}% 달성</div></button>
        <button class="stat" data-go="diary"><div class="k">${icon('heart')}마음 체크</div><div class="v">${diaries.length}<small> / ${present.length}</small> ${avgMood ? moodOf(Math.round(avgMood)).e : ''}</div><div class="d">${care.filter(c => c.lv >= 2).length ? `<b style="color:var(--coral)">돌봄 필요 ${care.filter(c => c.lv >= 2).length}명</b>` : '돌봄 알림 없음'}</div></button>
        <button class="stat" data-go="tasks"><div class="k">${icon('book')}과제 완료</div><div class="v">${task ? Math.round(taskDone / Math.max(1, N) * 100) : 0}<small>%</small></div><div class="d">${task ? esc(task.title) : '등록된 과제 없음'}</div></button>
      </div>

      <div class="grid g-dash">
        <section class="card s7"><h2>${icon('clock')}<span id="tt-h">오늘 시간표</span><button class="more" data-go="settings-timetable">시간표 편집</button></h2><div class="tl" id="tt"></div></section>
        <section class="card s5"><h2>${icon('heart')}마음 돌봄<button class="more" data-go="diary">마음일기 열기</button></h2>
          ${diaries.length ? `<div class="mood-strip" title="오늘 학급 마음 분포">${MOODS.map(m => { const c = diaries.filter(d => d.mood === m.v).length; return c ? `<i style="flex:${c};background:${m.c}" title="${m.t} ${c}명"></i>` : ''; }).join('')}</div>
          <div class="row small muted" style="margin:6px 0 12px">${MOODS.map(m => { const c = diaries.filter(d => d.mood === m.v).length; return c ? `<span>${m.e} ${c}</span>` : ''; }).join('')}</div>` : '<p class="muted small">아직 오늘 마음을 체크한 학생이 없어요. 아침 활동 때 키오스크를 열어 두세요.</p>'}
          <div id="care"></div></section>

        <section class="card s7"><h2>${icon('note')}알림장 <span class="pill gray">${MC.fmtDate(t, true)}</span></h2>
          <textarea class="textarea" id="notice" placeholder="오늘 알림장을 적어 두면 큰 화면 표시, 복사, AI 음성 읽어주기를 바로 할 수 있어요.">${esc(st.notice.date === t ? st.notice.text : '')}</textarea>
          <div class="row" style="margin-top:10px"><button class="btn sm ghost" id="n-copy">${icon('copy')}복사</button><button class="btn sm ghost" id="n-big">${icon('screen')}큰 화면에 띄우기</button><button class="btn sm grape" id="n-voice">${icon('mic')}AI 음성으로 읽어주기</button><span class="grow"></span><span class="small muted" id="n-saved"></span></div></section>
        <section class="card s5"><h2>${icon('flag')}학급 목표<button class="more" id="goal-edit">목표 바꾸기</button></h2>
          <div class="row" style="align-items:baseline"><b style="font-size:17px" class="grow">${esc(g.reward)}</b><span class="num" style="font-size:22px">${g.got}<span class="muted" style="font-size:14px"> / ${g.target}점</span></span></div>
          <div class="goal-bar" style="margin:10px 0 14px"><i style="width:${g.pct * 100}%"></i></div>
          <div class="small muted" style="margin-bottom:6px">이번 주 성장 TOP 5</div><div id="top5"></div></section>

        <section class="card s12 make-today"><h2>${icon('spark')}오늘 뭐 만들까요?<span class="grow"></span><button class="more" data-go="make">자료 만들기 전체</button></h2><div id="mk"></div></section>
        <section class="card s12"><h2>${icon('bolt')}바로 실행 <span class="small muted" style="font-weight:500">수업 도구 · 함께 들어 있는 프로그램 · 웹 프로그램</span><span class="grow"></span><button class="more" data-go="apps">모든 프로그램</button></h2><div class="quick" id="quick"></div></section>
        ${MC.Lib.all().length ? `<section class="card s12"><h2>${icon('note')}최근 자료 <span class="pill gray">${MC.Lib.all().length}</span><span class="grow"></span><button class="more" data-go="lib">자료창고</button></h2><div class="lgrid" id="recent"></div></section>` : ''}
        <section class="card s6"><h2>${icon('bell')}확인할 일</h2><div id="todo"></div></section>
        <section class="card s6 feed"><h2>${icon('clock')}최근 활동</h2><div id="feed"></div></section>
      </div>`;

      root.querySelectorAll('[data-go]').forEach(b => b.onclick = () => MC.go(b.dataset.go));
      root.querySelector('#q-att').onclick = () => MC.go('attend');
      root.querySelector('#q-award').onclick = async () => { const ids = await UI.pickStudents('칭찬할 학생 고르기'); if (ids && ids.length) await UI.awardDialog(ids); MC.refresh(); };
      const sr = root.querySelector('#start-real'); if (sr) sr.onclick = () => MC.startWizard ? MC.startWizard() : MC.go('settings-roster');

      /* 시간표 */
      let per = Class.period(); let preview = '';
      if (!per.some(p => p.subj)) { const nd = Class.nextSchoolDay(); if (nd !== t) { per = Class.period(nd); preview = nd; } }
      const apps = st.apps;
      const ttEl = root.querySelector('#tt');
      const anyNow = per.some(p => p.now);
      ttEl.innerHTML = per.filter(p => p.subj || p.label === '점심').map(p => {
        const app = apps.find(a => a.id === p.app);
        return `<div class="tl-row ${p.now ? 'now' : ''}"><span class="t">${esc(p.start)}</span>
          <div><span class="s">${esc(p.label)} · ${esc(p.subj || '점심시간')}</span>${p.now ? ' <span class="pill mint">지금</span>' : ''}${p.topic ? `<div class="small muted">${esc(p.topic)}</div>` : ''}</div>
          <div class="row">${p.subj ? `<button class="btn sm text" data-topic="${p.i}" title="수업 주제 적기">${icon('edit')}</button>` : ''}${app ? `<button class="btn sm ghost" data-app="${app.id}" data-p="${p.i}">${esc(app.icon)} ${esc(app.name)}</button>` : ''}</div></div>`;
      }).join('') || '<p class="muted small">오늘은 등록된 수업이 없어요. 주말이거나 시간표가 비어 있어요.</p>';
      if (preview) root.querySelector('#tt-h').textContent = `다음 수업일 · ${MC.fmtDate(preview, true)}`;
      if (!anyNow && per.some(p => p.subj)) ttEl.insertAdjacentHTML('beforeend', '<p class="small muted" style="margin:8px 0 0">교시마다 수업 주제와 쓸 프로그램을 연결해 두면 이 자리에서 바로 실행돼요.</p>');
      ttEl.onclick = async e => {
        const a = e.target.closest('[data-app]');
        if (a) { const p = per[+a.dataset.p]; MC.launchApp(a.dataset.app, { topic: p.topic || p.subj }); return; }
        const tp = e.target.closest('[data-topic]');
        if (tp) { const i = +tp.dataset.topic; const v = await UI.prompt(`${per[i].label} ${per[i].subj} 수업 주제`, per[i].topic, '랩 스튜디오·AI 음성 같은 연결 프로그램에 주제로 함께 넘어가요.'); if (v !== null) { st.timetable.topics[(preview || t) + '-' + i] = v.trim(); State.save(); MC.refresh(); } }
      };

      /* 돌봄 */
      const ce = root.querySelector('#care');
      ce.innerHTML = care.length ? care.slice(0, 5).map(c => `<button class="alert-row" data-s="${c.s.id}" style="${c.lv < 2 ? 'background:var(--desk2)' : ''}"><span class="av sm">${c.td ? moodOf(c.td.mood).e : '💭'}</span><span class="grow"><b>${esc(c.s.name)}</b><span class="small" style="display:block;color:var(--ink2)">${esc(c.reasons[0].txt)}</span></span>${icon('back', 'style="transform:rotate(180deg);width:16px"')}</button>`).join('') : '<div class="empty" style="padding:14px">🌤️ 지금은 특별히 살필 학생이 없어요.</div>';
      ce.onclick = e => { const b = e.target.closest('[data-s]'); if (b) MC.go('student-' + b.dataset.s); };

      /* 알림장 */
      const nt = root.querySelector('#notice');
      let tmr = 0;
      nt.oninput = () => { clearTimeout(tmr); tmr = setTimeout(() => { st.notice = { date: t, text: nt.value }; State.save(true); root.querySelector('#n-saved').textContent = '자동 저장됨'; }, 400); };
      root.querySelector('#n-copy').onclick = () => UI.copy(nt.value || '', '알림장을 복사했어요');
      root.querySelector('#n-big').onclick = () => { if (!nt.value.trim()) return UI.toast('먼저 알림장을 적어 주세요'); bigText('오늘의 알림장', nt.value); };
      root.querySelector('#n-voice').onclick = () => { if (!nt.value.trim()) return UI.toast('먼저 알림장을 적어 주세요'); MC.launchApp('voicecanvas', { text: `${st.cls.name} 알림장입니다.\n` + nt.value, page: 'quick' }); };

      /* 목표 */
      root.querySelector('#goal-edit').onclick = () => MC.go('settings-class');
      const wk = MC.addDays(t, -6);
      const ranking = kids.map(s => ({ s, p: sum(st.points.filter(x => x.sid === s.id && x.amt > 0 && MC.ymd(x.ts) >= wk).map(x => x.amt)) })).sort((a, b) => b.p - a.p).slice(0, 5);
      root.querySelector('#top5').innerHTML = ranking.filter(r => r.p > 0).map((r, i) => `<div class="list-row"><span class="num" style="width:20px;color:var(--ink3)">${i + 1}</span><span class="av sm">${Class.level(r.s.id).icon}</span><b class="grow">${esc(r.s.name)}</b><span class="pill gold">+${r.p}</span></div>`).join('') || '<p class="muted small">이번 주 기록이 아직 없어요.</p>';

      /* 오늘 뭐 만들까요 */
      const now = per.find(p => p.now) || per.find(p => p.subj) || {};
      const topic = now.topic || '';
      const ways = MC.MAKE_WAYS || [];
      const mk = root.querySelector('#mk');
      mk.innerHTML = `<div class="make-grid">${ways.map(w => `<button class="make-way sm" data-go="${w[0]}"><span>${w[1]}</span><b>${w[2]}</b><small>${w[3]}</small></button>`).join('')}</div>
        ${now.subj ? `<div class="now-make"><span>${esc(now.label || '')} <b>${esc(now.subj)}</b>${topic ? ` · ${esc(topic)}` : ' <span class="muted">(주제를 적으면 더 잘 만들어요)</span>'}</span><span class="grow"></span>${['quiz', 'words', 'worksheet', 'song'].map(id => { const r = MC.Lib.RECIPES.find(x => x.id === id); return `<button class="btn sm ghost" data-go="make-ai-${id}~topic:${encodeURIComponent((now.subj || '') + '|' + topic)}">${r.icon} ${esc(r.name)}</button>`; }).join('')}</div>` : ''}`;
      mk.onclick = e => { const b = e.target.closest('[data-go]'); if (b) MC.go(b.dataset.go); };
      const rc = root.querySelector('#recent');
      if (rc) { rc.innerHTML = MC.Lib.all().slice().sort((a, b) => (b.upd || b.ts) - (a.upd || a.ts)).slice(0, 4).map(MC.libCard).join(''); rc.onclick = e => { const c = e.target.closest('[data-lib]'); if (c) MC.go('lib-' + c.dataset.lib); }; }

      /* 바로 실행 */
      const tools = MC.TOOLS || [];
      root.querySelector('#quick').innerHTML = tools.slice(0, 6).map(x => `<button class="qt" style="--c:${x.color}" data-tool="${x.id}"><i>${icon(x.icon)}</i>${esc(x.name)}</button>`).join('') +
        Object.entries(MC.INTEG || {}).map(([k, a]) => `<button class="qt" style="--c:${a.color}" data-integ="${k}"><i style="font-size:22px;font-style:normal">${a.icon}</i>${esc(a.name.replace(/ (PRO|AI|교사 운영체제)$/, '').replace('초등 ', ''))}</button>`).join('') +
        apps.filter(a => a.id !== 'voicecanvas').slice(0, 6).map(a => `<button class="qt" style="--c:${a.color}" data-app="${a.id}"><i style="font-size:22px;font-style:normal">${esc(a.icon)}</i>${esc(a.short || a.name.slice(0, 8))}</button>`).join('');
      root.querySelector('#quick').onclick = e => { const a = e.target.closest('[data-tool]'); if (a) return MC.go('tools-' + a.dataset.tool); const i = e.target.closest('[data-integ]'); if (i) return MC.openApp(i.dataset.integ, {}); const b = e.target.closest('[data-app]'); if (b) MC.launchApp(b.dataset.app, {}); };

      /* 확인할 일 */
      const todo = [];
      const helpNoReply = diaries.filter(d => d.help && !d.reply);
      if (helpNoReply.length) todo.push(['coral', `도움을 요청한 학생 ${helpNoReply.length}명에게 답장하기`, 'diary']);
      const noDiary = present.filter(s => !Class.diaryOf(s.id, t)).length;
      if (noDiary && present.length) todo.push(['grape', `마음 체크 안 한 학생 ${noDiary}명`, 'diary']);
      const pend = st.buys.filter(b => b.status === 'pending');
      if (pend.length) todo.push(['gold', `리워드 교환 신청 ${pend.length}건 승인하기`, 'shop']);
      st.subs.forEach(u => { const miss = kids.filter(s => !(st.subSt[u.id] || {})[s.id]).length; if (miss) todo.push(['blue', `'${u.title}' 미제출 ${miss}명`, 'tasks-subs']); });
      st.tasks.filter(x => x.due <= t).forEach(x => { const none = kids.filter(s => !(st.taskSt[x.id] || {})[s.id]).length; if (none) todo.push(['mint', `'${x.title}' 평가 안 한 학생 ${none}명`, 'tasks']); });
      const wCheck = (st.writings || []).filter(w => w.status === 'submitted').length;
      if (wCheck) todo.unshift(['blue', `글쓰기 숲 — 확인할 글 ${wCheck}편`, 'write']);
      const wCare = (st.writings || []).filter(w => w.care && !w.careSeen && w.status !== 'draft');
      if (wCare.length) todo.unshift(['coral', `글에 걱정되는 표현 — ${wCare.map(w => Class.name(w.sid)).join(', ')}`, 'write-w~' + wCare[0].id]);
      (st.kq || []).filter(k => k.on).forEach(k => { const x = MC.Lib.get(k.lib); if (!x) return; const n = new Set((st.quizRes || []).filter(r => r.lib === x.id).map(r => r.sid)).size; if (n) todo.push(['blue', `퀴즈 '${x.title}' ${n}명 풀었어요 — 결과 보기`, 'lib-' + x.id]); });
      const openC = st.counsel.filter(c => !c.done).length;
      if (openC) todo.push(['gray', `진행 중인 상담 ${openC}건`, 'counsel']);
      root.querySelector('#todo').innerHTML = todo.length ? todo.slice(0, 7).map(x => `<div class="list-row" style="cursor:pointer" data-go2="${x[2]}"><span class="pill ${x[0]}">●</span><span class="grow">${esc(x[1])}</span>${icon('back', 'style="transform:rotate(180deg);width:16px;color:var(--ink3)"')}</div>`).join('') : '<div class="empty">✨ 모두 처리했어요!</div>';
      root.querySelector('#todo').onclick = e => { const r = e.target.closest('[data-go2]'); if (r) MC.go(r.dataset.go2); };

      /* 최근 활동 */
      const feed = [];
      st.points.slice(-40).forEach(p => feed.push({ ts: p.ts, html: `<span class="pill ${p.amt > 0 ? 'gold' : 'coral'}">${p.amt > 0 ? '+' : ''}${p.amt}</span><span>${p.sid ? `<b>${esc(Class.name(p.sid))}</b> ` : '<b>우리 반</b> '}${esc(p.reason)}</span>` }));
      st.diary.slice(-30).forEach(d => feed.push({ ts: d.ts, html: `<span style="font-size:18px">${moodOf(d.mood).e}</span><span><b>${esc(Class.name(d.sid))}</b> 마음일기를 썼어요</span>` }));
      st.lessons.slice(0, 20).forEach(l => feed.push({ ts: l.ts, html: `<span class="pill blue">수업</span><span>${esc(l.text)}</span>` }));
      feed.sort((a, b) => b.ts - a.ts);
      root.querySelector('#feed').innerHTML = feed.slice(0, 8).map(f => `<div class="list-row">${f.html}<span class="when">${ago(f.ts)}</span></div>`).join('') || '<div class="empty">아직 활동이 없어요.</div>';

      return () => clearTimeout(tmr);
    }
  };

  function bigText(title, text) {
    const back = UI.el(`<div class="reveal-back" style="background:var(--rail)"><div style="max-width:1100px;width:100%;color:#eaf5ee"><div style="font-size:clamp(22px,3vw,34px);opacity:.7;font-weight:700;margin-bottom:12px">${esc(title)}</div><div style="font-size:clamp(26px,4.2vw,58px);font-weight:800;line-height:1.5;white-space:pre-wrap">${esc(text)}</div><div style="opacity:.5;margin-top:24px">화면을 누르면 닫혀요</div></div></div>`);
    back.onclick = () => back.remove(); document.body.appendChild(back);
  }
  MC.bigText = bigText;
})();
