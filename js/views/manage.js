/* 과제·제출 / 상담 기록 / 리워드 상점 */
(function () {
  const { icon, esc, UI, S, State, Class, today, fmtDate, ago, uid, sum, moodOf, Sound, views } = MC;
  const TV = [['A', '◎', '매우 잘함', 3, 'blue'], ['B', '○', '잘함', 2, 'mint'], ['C', '△', '노력 중', 1, 'gold'], ['-', '−', '미완료', 0, 'coral']];

  /** 과제 평가 → 매직 점수 자동 연동 (과제당 1건, 다시 평가하면 갱신) */
  function setTask(tid, sid, v) {
    const st = S(); st.taskSt[tid] = st.taskSt[tid] || {};
    if (v) st.taskSt[tid][sid] = v; else delete st.taskSt[tid][sid];
    st.points = st.points.filter(p => !(p.src === 'task' && p.ref === tid && p.sid === sid));
    const tv = TV.find(x => x[0] === v); const task = st.tasks.find(x => x.id === tid);
    if (tv && tv[3] > 0) st.points.push({ id: uid(), sid, amt: tv[3], reason: `${task ? task.title : '과제'} ${tv[1]}`, src: 'task', ref: tid, ts: Date.now() });
  }
  MC.setTask = setTask;

  let tab = 'tasks', openTask = null;
  views.tasks = {
    title: '과제·제출',
    sub: '과제 평가는 매직 점수(◎3 ○2 △1)로 자동 연동돼요. 학생은 키오스크에서 스스로 체크할 수 있어요',
    render(root, param, actions) {
      if (param === 'subs') tab = 'subs';
      actions.innerHTML = '';
      actions.appendChild(UI.seg([{ value: 'tasks', label: '과제 평가' }, { value: 'subs', label: '제출물 확인' }], tab, v => { tab = v; draw(); }));
      const draw = () => tab === 'tasks' ? drawTasks(root) : drawSubs(root);
      draw();
    }
  };

  function drawTasks(root) {
    const st = S(), kids = Class.students();
    const tasks = st.tasks.slice().sort((a, b) => b.due.localeCompare(a.due));
    if (!openTask || !st.tasks.find(x => x.id === openTask)) openTask = tasks[0] && tasks[0].id;
    root.innerHTML = `<div class="tool-split" style="grid-template-columns:300px minmax(0,1fr)">
      <aside class="side"><div class="row"><h4 class="grow" style="margin:0">과제 목록</h4><button class="btn sm" id="t-add">${icon('plus')}새 과제</button></div>
        <div class="col" style="gap:6px">${tasks.map(x => { const sub = st.subjects.find(s => s.id === x.subj); const done = kids.filter(s => ['A', 'B'].includes((st.taskSt[x.id] || {})[s.id])).length; return `<button class="btn ghost ${x.id === openTask ? 'on' : ''}" data-t="${x.id}" style="height:auto;padding:10px 12px;justify-content:flex-start;text-align:left;white-space:normal;flex-direction:column;align-items:flex-start;gap:2px"><span class="small muted">${esc(sub ? sub.name : '')} · ${fmtDate(x.due)}${x.due < today() ? '' : x.due === today() ? ' · 오늘 마감' : ' · 예정'}</span><b>${esc(x.title)}</b><span class="small">${done}/${kids.length} 완료</span></button>`; }).join('') || '<p class="muted small">과제를 추가해 보세요.</p>'}</div>
        <div class="small muted">과목: ${st.subjects.map(s => esc(s.name)).join(', ')} <button class="btn text sm" id="s-add">+ 과목</button></div></aside>
      <section class="card" id="tp"></section></div>`;
    root.querySelector('#t-add').onclick = () => taskDialog(null, () => drawTasks(root));
    root.querySelector('#s-add').onclick = async () => { const v = await UI.prompt('새 과목 이름', ''); if (v && v.trim()) { st.subjects.push({ id: uid(), name: v.trim() }); State.save(); drawTasks(root); } };
    root.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { openTask = b.dataset.t; drawTasks(root); });
    const tp = root.querySelector('#tp');
    const task = st.tasks.find(x => x.id === openTask);
    if (!task) { tp.innerHTML = '<div class="empty">왼쪽에서 과제를 고르거나 새 과제를 만들어 주세요.</div>'; return; }
    const S2 = st.taskSt[task.id] || {};
    const cnt = TV.map(v => kids.filter(s => S2[s.id] === v[0]).length);
    tp.innerHTML = `<h2>${esc(task.title)}<span class="grow"></span><button class="more" id="t-edit">편집</button></h2>
      <div class="row" style="margin-bottom:12px">${TV.map((v, i) => `<span class="pill ${v[4]}">${v[1]} ${v[2]} ${cnt[i]}</span>`).join('')}<span class="pill gray">미평가 ${kids.length - sum(cnt)}</span><span class="grow"></span><button class="btn sm ghost" id="t-allA">전원 ◎</button><button class="btn sm ghost" id="t-rest">남은 학생 −</button></div>
      <div class="tbl-wrap"><table><tbody>${kids.map(s => `<tr><td style="white-space:nowrap">${s.no}. <b>${esc(s.name)}</b>${S2[s.id + '_self'] ? ' <span class="pill grape">자가 체크</span>' : ''}</td><td><div class="seg" data-s="${s.id}">${TV.map(v => `<button class="${S2[s.id] === v[0] ? 'on' : ''}" data-v="${v[0]}" title="${v[2]}">${v[1]} <span class="small">${v[2]}</span></button>`).join('')}</div></td></tr>`).join('')}</tbody></table></div>`;
    tp.querySelector('#t-edit').onclick = () => taskDialog(task, () => drawTasks(root));
    tp.querySelector('#t-allA').onclick = () => { kids.forEach(s => setTask(task.id, s.id, 'A')); State.save(); Sound.play('tada'); drawTasks(root); };
    tp.querySelector('#t-rest').onclick = () => { kids.forEach(s => { if (!S2[s.id]) setTask(task.id, s.id, '-'); }); State.save(); drawTasks(root); };
    tp.querySelector('tbody').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const sid = b.closest('[data-s]').dataset.s; const v = b.dataset.v; setTask(task.id, sid, S2[sid] === v ? null : v); delete (st.taskSt[task.id] || {})[sid + '_self']; State.save(); Sound.play('click'); drawTasks(root); };
  }

  function taskDialog(task, after) {
    const st = S();
    const body = UI.el(`<div class="col"><label class="field">과목<select class="select" id="ts">${st.subjects.map(s => `<option value="${s.id}" ${task && task.subj === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
      <label class="field">과제 제목<input class="input" id="tt" value="${esc(task ? task.title : '')}" placeholder="예: 국어활동 12쪽 풀기"></label>
      <label class="field">마감일<input class="input" type="date" id="td" value="${task ? task.due : today()}"></label></div>`);
    const btns = [{ label: '취소', cls: 'ghost' }];
    if (task) btns.push({ label: '삭제', cls: 'coral', onClick: async () => { if (!(await UI.confirm('과제 삭제', '평가 기록과 연동된 점수도 함께 지워져요.', '삭제'))) return false; st.tasks = st.tasks.filter(x => x.id !== task.id); delete st.taskSt[task.id]; st.points = st.points.filter(p => !(p.src === 'task' && p.ref === task.id)); State.save(); after(); } });
    btns.push({ label: '저장', onClick: b => { const title = b.querySelector('#tt').value.trim(); if (!title) { UI.toast('제목을 적어 주세요'); return false; } const v = { subj: b.querySelector('#ts').value, title, due: b.querySelector('#td').value || today() }; if (task) Object.assign(task, v); else { const n = { id: uid(), ...v }; st.tasks.push(n); openTask = n.id; } State.save(); after(); } });
    UI.modal({ title: task ? '과제 편집' : '새 과제', body, buttons: btns });
  }

  function drawSubs(root) {
    const st = S(), kids = Class.students();
    root.innerHTML = `<div class="row" style="margin-bottom:14px"><span class="muted small grow">가정통신문, 동의서처럼 냈는지 안 냈는지만 확인하는 제출물이에요. 이름을 누르면 바뀌어요.</span><button class="btn sm" id="u-add">${icon('plus')}새 제출물</button></div><div class="col" id="ul" style="gap:16px"></div>`;
    root.querySelector('#u-add').onclick = async () => { const v = await UI.prompt('새 제출물', '', '예: 현장체험학습 동의서'); if (v && v.trim()) { st.subs.unshift({ id: uid(), title: v.trim(), date: today() }); State.save(); drawSubs(root); } };
    root.querySelector('#ul').innerHTML = st.subs.map(u => { const m = st.subSt[u.id] || {}; const n = kids.filter(s => m[s.id]).length; return `<section class="card" data-u="${u.id}"><h2>${esc(u.title)} <span class="pill ${n === kids.length ? 'mint' : 'coral'}">${n}/${kids.length}</span><span class="muted small">${fmtDate(u.date)}</span><span class="grow"></span><button class="more" data-a="copy">미제출 명단 복사</button><button class="more" data-a="all">전원 제출</button><button class="more" data-a="del">삭제</button></h2><div class="chips">${kids.map(s => `<button class="chip ${m[s.id] ? 'on' : ''}" data-s="${s.id}">${m[s.id] ? '✓ ' : ''}${s.no}. ${esc(s.name)}</button>`).join('')}</div></section>`; }).join('') || '<div class="card empty">제출물이 없어요.</div>';
    root.querySelector('#ul').onclick = async e => {
      const card = e.target.closest('[data-u]'); if (!card) return; const id = card.dataset.u; st.subSt[id] = st.subSt[id] || {};
      const s = e.target.closest('[data-s]'); const a = e.target.closest('[data-a]');
      if (s) { st.subSt[id][s.dataset.s] = !st.subSt[id][s.dataset.s]; Sound.play('click'); }
      else if (a && a.dataset.a === 'all') kids.forEach(k => st.subSt[id][k.id] = true);
      else if (a && a.dataset.a === 'copy') { const miss = kids.filter(k => !st.subSt[id][k.id]).map(k => k.name); UI.copy(miss.length ? `[${st.subs.find(u => u.id === id).title}] 미제출: ${miss.join(', ')}` : '모두 제출했어요', '미제출 명단을 복사했어요'); return; }
      else if (a && a.dataset.a === 'del') { if (!(await UI.confirm('제출물 삭제', '이 제출물 기록을 지울까요?', '삭제'))) return; st.subs = st.subs.filter(u => u.id !== id); delete st.subSt[id]; }
      else return;
      State.save(); drawSubs(root);
    };
  }

  /* ---------------- 상담 기록 ---------------- */
  MC.counselDialog = function (pre, after) {
    pre = pre || {};
    const st = S(); const ex = pre.id ? st.counsel.find(c => c.id === pre.id) : null; const c = ex || {};
    const body = UI.el(`<div class="col">
      <div class="row"><label class="field grow">학생<select class="select" id="cs">${Class.students().map(s => `<option value="${s.id}" ${(c.sid || pre.sid) === s.id ? 'selected' : ''}>${s.no}. ${esc(s.name)}</option>`).join('')}</select></label><label class="field">날짜<input class="input" type="date" id="cd" value="${c.date || today()}"></label></div>
      <label class="field">주제<input class="input" id="ct" value="${esc(c.title || pre.title || '')}" placeholder="예: 교우 관계, 학습 습관, 학부모 전화"></label>
      <label class="field">상담 내용 및 관찰 사항<textarea class="textarea" id="cc">${esc(c.content || pre.content || '')}</textarea></label>
      <label class="field">조치 및 다음 약속<textarea class="textarea" id="ca" style="min-height:70px">${esc(c.action || '')}</textarea></label>
      <div id="cdn"></div></div>`);
    let done = !!c.done;
    body.querySelector('#cdn').appendChild(UI.switchEl('해결 완료', done, v => done = v));
    const btns = [{ label: '취소', cls: 'ghost' }];
    if (ex) btns.push({ label: '삭제', cls: 'coral', onClick: async () => { if (!(await UI.confirm('상담 기록 삭제', '되돌릴 수 없어요.', '삭제'))) return false; st.counsel = st.counsel.filter(x => x.id !== ex.id); State.save(); after ? after() : MC.refresh(); } });
    btns.push({ label: '저장', onClick: b => { const v = { sid: b.querySelector('#cs').value, date: b.querySelector('#cd').value || today(), title: b.querySelector('#ct').value.trim(), content: b.querySelector('#cc').value.trim(), action: b.querySelector('#ca').value.trim(), done }; if (!v.content) { UI.toast('내용을 적어 주세요'); return false; } if (ex) Object.assign(ex, v); else st.counsel.push({ id: uid(), ...v, ts: Date.now(), by: st.cls.teacher || '담임' }); State.save(); UI.toast('상담 기록을 저장했어요'); after ? after() : MC.refresh(); } });
    return UI.modal({ title: ex ? '상담 기록 편집' : '상담·관찰 기록', body, wide: true, buttons: btns });
  };

  let cFilter = 'open';
  views.counsel = {
    title: '상담 기록',
    sub: '마음일기에서 바로 옮겨 올 수 있고, 학생 리포트와 가정 안내장에 함께 정리돼요',
    render(root, _, actions) {
      actions.innerHTML = `<button class="btn sm" id="c-new">${icon('plus')}새 기록</button>`;
      actions.querySelector('#c-new').onclick = () => MC.counselDialog({}, draw);
      const draw = () => {
        const st = S();
        let list = st.counsel.slice().sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts);
        if (cFilter === 'open') list = list.filter(c => !c.done);
        root.innerHTML = `<div class="row" style="margin-bottom:14px" id="cf"></div><div id="cl"></div>`;
        root.querySelector('#cf').appendChild(UI.seg([{ value: 'open', label: `진행 중 ${st.counsel.filter(c => !c.done).length}` }, { value: 'all', label: `전체 ${st.counsel.length}` }], cFilter, v => { cFilter = v; draw(); }));
        root.querySelector('#cl').innerHTML = list.map(c => { const recent = Class.diaries(c.sid)[0]; return `<div class="diary-entry" data-id="${c.id}" style="cursor:pointer"><div class="hd"><b style="font-size:16.5px">${esc(Class.name(c.sid))}</b><span class="pill gray">${esc(c.title || '상담')}</span><span class="pill ${c.done ? 'mint' : 'coral'}">${c.done ? '해결' : '진행 중'}</span><span class="muted small">${fmtDate(c.date, true)}</span><span class="grow"></span>${recent ? `<span class="small muted">최근 마음 ${moodOf(recent.mood).e}</span>` : ''}</div><p>${esc(c.content)}</p>${c.action ? `<div class="reply">조치: ${esc(c.action)}</div>` : ''}</div>`; }).join('') || `<div class="card empty">${cFilter === 'open' ? '진행 중인 상담이 없어요.' : '상담 기록이 없어요.'}</div>`;
        root.querySelector('#cl').onclick = e => { const c = e.target.closest('[data-id]'); if (c) MC.counselDialog({ id: c.dataset.id }, draw); };
      };
      draw();
    }
  };

  /* ---------------- 리워드 상점 ---------------- */
  views.shop = {
    title: '리워드 상점',
    sub: '모은 매직 점수로 학급 쿠폰을 교환해요. 누적 점수(성장 단계)는 줄지 않고 상점 잔액만 차감돼요',
    render(root, _, actions) {
      actions.innerHTML = `<button class="btn sm" id="i-add">${icon('plus')}쿠폰 추가</button>`;
      actions.querySelector('#i-add').onclick = () => itemDialog(null, draw);
      function draw() {
        const st = S();
        const pend = st.buys.filter(b => b.status === 'pending');
        const recent = st.buys.filter(b => b.status !== 'pending').sort((a, b) => b.ts - a.ts).slice(0, 12);
        root.innerHTML = `${pend.length ? `<section class="card" style="margin-bottom:16px;border-color:var(--gold)"><h2>${icon('bell')}학생들의 교환 신청 ${pend.length}건</h2>${pend.map(b => `<div class="list-row"><span style="font-size:22px">${esc(b.icon)}</span><span class="grow"><b>${esc(Class.name(b.sid))}</b> · ${esc(b.name)} <span class="muted small">${ago(b.ts)} · 키오스크</span></span><span class="pill gold">${b.cost}점</span><button class="btn sm mint" data-ok="${b.id}">승인</button><button class="btn sm ghost" data-no="${b.id}">거절</button></div>`).join('')}</section>` : ''}
          <div class="shop">${st.shop.map(it => `<div class="item"><div class="row"><span class="ic">${esc(it.icon)}</span><span class="grow"></span><button class="icon-btn" data-edit="${it.id}" aria-label="편집">${icon('edit')}</button></div><b>${esc(it.name)}</b><span class="small muted">${esc(it.desc || '')}</span><div class="row" style="margin-top:auto"><span class="price grow">${it.cost}점</span><button class="btn sm gold" data-buy="${it.id}">교환하기</button></div></div>`).join('')}</div>
          <section class="card" style="margin-top:16px"><h2>${icon('clock')}최근 교환 내역</h2>${recent.map(b => `<div class="list-row"><span style="font-size:20px">${esc(b.icon)}</span><span class="grow"><b>${esc(Class.name(b.sid))}</b> · ${esc(b.name)}</span><span class="pill ${b.status === 'rejected' ? 'gray' : b.used ? 'gray' : 'mint'}">${b.status === 'rejected' ? '거절' : b.used ? '사용함' : '사용 전'}</span>${b.status === 'ok' && !b.used ? `<button class="btn sm ghost" data-use="${b.id}">사용 처리</button>` : ''}<span class="when muted small">${ago(b.ts)}</span></div>`).join('') || '<p class="muted small">아직 교환 내역이 없어요.</p>'}</section>`;
      }
      root.onclick = async e => {
        const st = S(), d = e.target.closest('[data-ok],[data-no],[data-use],[data-buy],[data-edit]'); if (!d) return;
        if (d.dataset.ok) { st.buys.find(b => b.id === d.dataset.ok).status = 'ok'; Sound.play('coin'); }
        if (d.dataset.no) st.buys.find(b => b.id === d.dataset.no).status = 'rejected';
        if (d.dataset.use) st.buys.find(b => b.id === d.dataset.use).used = true;
        if (d.dataset.edit) return itemDialog(st.shop.find(x => x.id === d.dataset.edit), draw);
        if (d.dataset.buy) {
          const it = st.shop.find(x => x.id === d.dataset.buy);
          const body = UI.el(`<div class="chips">${Class.students().map(s => { const w = Class.wallet(s.id); return `<button class="chip ${w < it.cost ? 'off' : ''}" data-s="${s.id}" ${w < it.cost ? 'disabled' : ''}>${esc(s.name)} <span class="muted small">${w}</span></button>`; }).join('')}</div>`);
          return UI.modal({ title: `${it.icon} ${it.name} 교환`, sub: `${it.cost}점이 필요해요. 잔액이 부족한 학생은 흐리게 보여요.`, body, wide: true, buttons: [{ label: '닫기', cls: 'ghost' }], onOpen: (b, close) => b.onclick = ev => { const c = ev.target.closest('[data-s]:not([disabled])'); if (!c) return; st.buys.push({ id: uid(), sid: c.dataset.s, itemId: it.id, name: it.name, icon: it.icon, cost: it.cost, status: 'ok', used: false, ts: Date.now() }); State.save(); close(); Sound.play('tada'); UI.toast(`${Class.name(c.dataset.s)} — ${it.name} 교환 완료`); draw(); } });
        }
        State.save(); draw();
      };
      draw();
    }
  };
  function itemDialog(it, after) {
    const st = S();
    const body = UI.el(`<div class="col"><div class="row"><label class="field" style="width:90px">아이콘<input class="input" id="ii" value="${esc(it ? it.icon : '🎁')}" maxlength="4"></label><label class="field grow">이름<input class="input" id="in" value="${esc(it ? it.name : '')}"></label><label class="field" style="width:100px">점수<input class="input" type="number" id="ic" value="${it ? it.cost : 20}" min="1"></label></div><label class="field">설명<input class="input" id="id" value="${esc(it ? it.desc : '')}"></label></div>`);
    const btns = [{ label: '취소', cls: 'ghost' }];
    if (it) btns.push({ label: '삭제', cls: 'coral', onClick: () => { st.shop = st.shop.filter(x => x.id !== it.id); State.save(); after(); } });
    btns.push({ label: '저장', onClick: b => { const v = { icon: b.querySelector('#ii').value || '🎁', name: b.querySelector('#in').value.trim(), cost: Math.max(1, +b.querySelector('#ic').value || 1), desc: b.querySelector('#id').value.trim() }; if (!v.name) { UI.toast('이름을 적어 주세요'); return false; } if (it) Object.assign(it, v); else st.shop.push({ id: uid(), ...v }); State.save(); after(); } });
    UI.modal({ title: it ? '쿠폰 편집' : '새 쿠폰', body, buttons: btns });
  }
})();
