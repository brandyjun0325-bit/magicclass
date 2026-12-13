/* 연결 프로그램 — 외부 수업 프로그램을 학급 흐름에 묶습니다
   실행 시: 명단·모둠·주제 자동 복사 / VoiceCanvas에는 글을 바로 넘김
   돌아오면: 결과를 매직 점수로 반영하고 수업 기록에 남김 */
(function () {
  const { icon, esc, UI, S, State, Class, today, ago, uid, Sound, views } = MC;
  const HANDOFF_KEY = 'magicclass-plus:voice-handoff';
  const HO = { voice: '글을 넘겨 바로 읽어 줘요', roster: '실행할 때 학생 명단 복사', groups: '실행할 때 모둠 명단 복사', topic: '실행할 때 수업 주제 복사', none: '그냥 열기' };
  let pending = null;

  function currentTopic() { const p = Class.period().find(x => x.now) || Class.period().find(x => x.subj); return p ? (p.topic || p.subj) : ''; }

  MC.launchApp = async function (id, ctx) {
    ctx = ctx || {};
    const st = S(), app = st.apps.find(a => a.id === id); if (!app) return;
    let note = '';
    if (app.handoff === 'voice') {
      let text = ctx.text;
      if (!text) { const r = await voiceDialog(app); if (!r) return; text = r.text; ctx.page = r.page; }
      try { localStorage.setItem(HANDOFF_KEY, JSON.stringify({ text, page: ctx.page || 'quick', ts: Date.now() })); } catch (e) { }
      await UI.copy(text, '글을 복사해 두었어요');
      note = '글을 넘겼어요';
      if (!/^https?:/.test(app.url)) {
        const ok = await fetch(app.url, { method: 'HEAD' }).then(r => r.ok).catch(() => false);
        if (!ok) { UI.modal({ title: 'VoiceCanvas AI를 이 화면에서는 열 수 없어요', sub: '배포한 매직클래스 폴더(integrated/voicecanvas.html)에서 함께 열려요. 넘길 글은 클립보드에 복사해 두었어요.', buttons: [{ label: '확인', cls: 'ghost' }] }); return; }
      }
    } else if (app.handoff === 'roster') { await UI.copy(Class.present().map(s => s.name).join('\n'), `출석한 학생 ${Class.present().length}명 명단을 복사했어요 — 프로그램에 붙여넣기 하세요`); note = '명단 복사'; }
    else if (app.handoff === 'groups') { const g = st.groups.list; await UI.copy(g.length ? g.map((m, i) => `${i + 1}모둠: ${m.map(Class.name).join(', ')}`).join('\n') : Class.present().map(s => s.name).join('\n'), g.length ? '모둠 명단을 복사했어요' : '모둠이 없어 학생 명단을 복사했어요'); note = '모둠 복사'; }
    else if (app.handoff === 'topic') { const t = ctx.topic || currentTopic(); if (t) { await UI.copy(t, `주제 '${t}'를 복사했어요 — 붙여넣기 하세요`); note = '주제: ' + t; } }
    const url = app.handoff === 'voice' && !/^https?:/.test(app.url) ? app.url + '#' + (ctx.page || 'quick') : app.url;
    pending = { id, ts: Date.now(), note };
    app.uses = (app.uses || 0) + 1; app.lastUsed = Date.now();
    Class.log('app', `${app.name} 실행${note ? ' · ' + note : ''}`); State.save(true);
    let w = null;
    try { w = window.open(url, '_blank'); if (w) w.opener = null; } catch (e) { w = null; }
    if (!w) {
      const body = UI.el(`<div class="col"><p class="muted" style="margin:0">브라우저가 새 창을 막았어요. 아래 버튼을 눌러 열어 주세요.</p><a class="btn lg" href="${esc(url)}" target="_blank" rel="noopener" style="text-decoration:none">${esc(app.icon)} ${esc(app.name)} 열기 ${icon('ext')}</a></div>`);
      UI.modal({ title: app.name, body, buttons: [{ label: '닫기', cls: 'ghost' }], onOpen: (b, close) => b.querySelector('a').addEventListener('click', () => setTimeout(close, 100)) });
    }
  };

  /* 돌아오면 결과 반영 배너 */
  function onReturn() {
    if (!pending || document.visibilityState !== 'visible') return;
    if (Date.now() - pending.ts < 20000) return;
    const p = pending; pending = null;
    const app = S().apps.find(a => a.id === p.id); if (!app || app.handoff === 'voice') return;
    const bar = UI.el(`<div class="selbar" style="position:fixed;left:50%;transform:translateX(-50%);top:14px;bottom:auto;width:min(720px,calc(100% - 24px));z-index:120"><span style="font-size:22px">${esc(app.icon)}</span><b class="grow">${esc(app.name)} 활동은 어땠나요?</b><button class="btn sm gold" id="r-aw">${icon('spark')}결과 점수 주기</button><button class="btn sm ghost" id="r-all">참여 +1 (출석생 전원)</button><button class="btn sm ghost" id="r-x">${icon('x')}</button></div>`);
    document.body.appendChild(bar);
    const close = () => bar.remove();
    bar.querySelector('#r-x').onclick = close;
    bar.querySelector('#r-all').onclick = () => { Class.award(Class.present().map(s => s.id), 1, `${app.name} 참여`, 'app'); Sound.play('coin'); UI.toast('출석한 학생 모두 +1'); close(); };
    bar.querySelector('#r-aw').onclick = async () => { close(); const ids = await UI.pickStudents(`${app.name} — 잘한 학생 고르기`, [], '우승·우수 학생을 고르면 사유와 점수를 정할 수 있어요.'); if (ids && ids.length) UI.awardDialog(ids, { src: 'app' }); };
    setTimeout(close, 60000);
  }
  document.addEventListener('visibilitychange', onReturn);
  window.addEventListener('focus', onReturn);

  function voiceDialog(app) {
    const st = S(), t = today();
    const replies = st.diary.filter(d => d.reply && d.date >= MC.addDays(t, -2));
    const src = [
      ['알림장', st.notice.date === t && st.notice.text ? `${st.cls.name} 알림장입니다.\n${st.notice.text}` : ''],
      ['학급 목표 안내', `우리 반 목표까지 ${Math.max(0, Class.goal().target - Class.goal().got)}점 남았어요! 목표를 이루면 ${Class.goal().reward}! 모두 힘내요.`],
      ['오늘의 칭찬왕', (() => { const t5 = Class.students().map(s => ({ s, p: MC.sum(st.points.filter(x => x.sid === s.id && x.amt > 0 && MC.ymd(x.ts) === t).map(x => x.amt)) })).sort((a, b) => b.p - a.p).filter(x => x.p > 0).slice(0, 3); return t5.length ? `오늘의 칭찬왕을 발표합니다! ${t5.map(x => x.s.name).join(', ')}! 모두 박수!` : ''; })()],
      ['마음일기 질문', '오늘 하루 어땠나요? 마음일기에 지금 내 마음을 솔직하게 적어 보세요.']
    ].filter(x => x[1]);
    let page = 'quick';
    const body = UI.el(`<div class="col"><div class="chips" id="vs">${src.map((x, i) => `<button class="chip" data-i="${i}">${esc(x[0])}</button>`).join('')}</div><textarea class="textarea" id="vt" style="min-height:150px" placeholder="읽어 줄 글을 적거나 위에서 골라 주세요."></textarea><div id="vp"></div>${replies.length ? `<p class="small muted" style="margin:0">최근 마음일기 답장 ${replies.length}개는 학생 개인 정보라 넘기지 않아요.</p>` : ''}</div>`);
    body.querySelector('#vp').appendChild(UI.seg([{ value: 'quick', label: '🎙️ 바로 음성 만들기' }, { value: 'photo', label: '🖼️ 말하는 사진' }], page, v => page = v));
    body.querySelector('#vs').onclick = e => { const b = e.target.closest('[data-i]'); if (b) body.querySelector('#vt').value = src[+b.dataset.i][1]; };
    let out = null;
    return UI.modal({ title: `${app.icon} ${app.name}로 보내기`, sub: '글을 넘기면 VoiceCanvas에서 입력 칸이 자동으로 채워져요.', body, wide: true, buttons: [{ label: '취소', cls: 'ghost' }, { label: '보내고 열기', cls: 'grape', onClick: b => { const t = b.querySelector('#vt').value.trim(); if (!t) { UI.toast('읽어 줄 글을 적어 주세요'); return false; } out = { text: t, page }; } }] }).then(() => out);
  }

  views.apps = {
    title: '연결 프로그램',
    sub: '수업에 쓰는 프로그램을 한곳에서 — 명단·주제를 넘겨 주고, 활동 결과는 매직 점수로 돌아와요',
    render(root, _, actions) {
      actions.innerHTML = `<button class="btn sm" id="ap-add">${icon('plus')}프로그램 추가</button>`;
      actions.querySelector('#ap-add').onclick = () => appDialog(null, draw);
      function draw() {
        const st = S();
        const vc = st.apps.find(a => a.handoff === 'voice');
        const logs = st.lessons.filter(l => l.type === 'app').slice(0, 10);
        root.innerHTML = `${vc ? `<section class="card" style="margin-bottom:16px;background:linear-gradient(120deg,color-mix(in srgb,${vc.color} 12%,var(--desk)),var(--desk));display:grid;grid-template-columns:minmax(0,1fr) auto;gap:16px;align-items:center">
            <div><h2 style="margin-bottom:6px"><span style="font-size:24px">${esc(vc.icon)}</span>${esc(vc.name)}<span class="pill grape">함께 들어 있음</span></h2><p class="muted" style="margin:0">알림장·학급 목표·칭찬왕 발표를 AI 목소리나 말하는 사진으로 들려주세요. 매직클래스에서 고른 글이 VoiceCanvas 입력 칸에 자동으로 들어가요.</p></div>
            <div class="row"><button class="btn grape" data-open="${vc.id}">${icon('mic')}글 보내고 열기</button></div></section>` : ''}
          <div class="shop">${st.apps.filter(a => a !== vc).map(a => `<div class="item" style="border-top:4px solid ${a.color}"><div class="row"><span class="ic">${esc(a.icon)}</span><span class="grow"></span><button class="icon-btn" data-edit="${a.id}" aria-label="편집">${icon('edit')}</button></div><b>${esc(a.name)}</b><span class="small muted">${esc(a.desc)}</span>${a.tags ? `<span class="small" style="color:var(--ink2)">${esc(a.tags)}</span>` : ''}
            <div class="row" style="margin-top:auto;padding-top:6px"><span class="pill gray">${esc(HO[a.handoff] || '')}</span></div>
            <div class="row"><button class="btn sm grow" data-open="${a.id}" style="background:${a.color}">${icon('ext')}열기</button>${a.uses ? `<span class="small muted">${a.uses}회 · ${ago(a.lastUsed)}</span>` : ''}</div></div>`).join('')}</div>
          <div class="grid g-dash" style="margin-top:16px">
            <section class="card s6"><h2>${icon('clock')}시간표에 연결하기</h2><p class="muted small" style="margin-top:0">교시마다 쓸 프로그램을 정해 두면 '오늘' 화면 시간표에 실행 버튼이 생겨요.</p><button class="btn ghost" onclick="MC.go('settings-timetable')">${icon('cal')}시간표 편집으로</button></section>
            <section class="card s6"><h2>${icon('note')}최근 수업 기록</h2>${logs.map(l => `<div class="list-row small"><span class="grow">${esc(l.text)}</span><span class="when muted">${ago(l.ts)}</span></div>`).join('') || '<p class="muted small">아직 기록이 없어요.</p>'}</section></div>`;
      }
      root.onclick = e => { const o = e.target.closest('[data-open]'); if (o) return MC.launchApp(o.dataset.open, {}); const ed = e.target.closest('[data-edit]'); if (ed) appDialog(S().apps.find(a => a.id === ed.dataset.edit), draw); };
      draw();
    }
  };

  MC.appDialog = appDialog;
  function appDialog(a, after) {
    const st = S();
    const body = UI.el(`<div class="col"><div class="row"><label class="field" style="width:84px">아이콘<input class="input" id="ai" value="${esc(a ? a.icon : '🧩')}" maxlength="4"></label><label class="field grow">이름<input class="input" id="an" value="${esc(a ? a.name : '')}"></label><label class="field" style="width:84px">색<input class="input" type="color" id="ac" value="${a ? a.color : '#3b82f6'}" style="padding:4px"></label></div>
      <label class="field">주소<input class="input" id="au" value="${esc(a ? a.url : 'https://')}"></label><label class="field">설명<input class="input" id="ad" value="${esc(a ? a.desc : '')}"></label><label class="field">쓰임 (태그)<input class="input" id="at" value="${esc(a ? a.tags : '')}" placeholder="예: 복습 · 형성평가"></label>
      <label class="field">실행할 때<select class="select" id="ah">${Object.entries(HO).filter(([k]) => k !== 'voice' || (a && a.handoff === 'voice')).map(([k, v]) => `<option value="${k}" ${a && a.handoff === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>`);
    const btns = [{ label: '취소', cls: 'ghost' }];
    if (a) btns.push({ label: '삭제', cls: 'coral', onClick: async () => { if (!(await UI.confirm('프로그램 삭제', `'${a.name}'을 목록에서 뺄까요?`, '삭제'))) return false; st.apps = st.apps.filter(x => x.id !== a.id); st.removedApps = (st.removedApps || []).concat(a.id); State.save(); after(); } });
    btns.push({ label: '저장', onClick: b => { const v = { icon: b.querySelector('#ai').value || '🧩', name: b.querySelector('#an').value.trim(), color: b.querySelector('#ac').value, url: b.querySelector('#au').value.trim(), desc: b.querySelector('#ad').value.trim(), tags: b.querySelector('#at').value.trim(), handoff: b.querySelector('#ah').value }; if (!v.name || !v.url) { UI.toast('이름과 주소를 적어 주세요'); return false; } if (a) Object.assign(a, v); else st.apps.push({ id: uid(), ...v }); State.save(); after(); } });
    UI.modal({ title: a ? '프로그램 편집' : '프로그램 추가', body, wide: true, buttons: btns });
  }
})();
