/* 우리 반 — 학생 카드 보드(점수 주기의 중심) + 학생 통합 프로필 */
(function () {
  const { icon, esc, UI, S, State, Class, today, fmtDate, fmtTime, ago, moodOf, MOODS, sum, addDays, bus, Sound, views } = MC;

  let mode = 'cards', sort = 'no';
  views.class = {
    title: '우리 반',
    sub: () => `${Class.students().length}명 · 카드를 눌러 칭찬하고, 여러 명을 골라 한 번에 줄 수 있어요`,
    render(root, _, actions) {
      const sel = new Set();
      let selecting = false;
      actions.innerHTML = '';
      const segMode = UI.seg([{ value: 'cards', label: '카드', icon: 'apps' }, { value: 'seats', label: '자리', icon: 'seat' }], mode, v => { mode = v; draw(); });
      actions.appendChild(segMode);

      root.innerHTML = `<div class="board-tools">
        <button class="btn ghost sm" id="b-sel">${icon('check')}여러 명 고르기</button>
        <button class="btn ghost sm" id="b-all">${icon('users')}전체 칭찬</button>
        <button class="btn ghost sm" id="b-pick">${icon('hand')}무작위 칭찬</button>
        <span class="grow"></span>
        <select class="select" id="b-sort" style="width:auto;height:34px;font-size:14px"><option value="no">번호순</option><option value="hi">점수 높은 순</option><option value="lo">점수 낮은 순</option><option value="mood">오늘 마음순</option></select>
      </div><div id="board"></div><div id="selbar"></div>`;
      const board = root.querySelector('#board');
      root.querySelector('#b-sort').value = sort;
      root.querySelector('#b-sort').onchange = e => { sort = e.target.value; draw(); };
      root.querySelector('#b-sel').onclick = () => { selecting = !selecting; sel.clear(); draw(); };
      root.querySelector('#b-all').onclick = async () => { const ids = Class.present().map(s => s.id); if (ids.length) { await UI.awardDialog(ids); draw(); } };
      root.querySelector('#b-pick').onclick = async () => {
        const pool = Class.present(); if (!pool.length) return;
        const s = MC.pick(pool); Sound.play('drum');
        setTimeout(() => UI.reveal('오늘의 칭찬 주인공', s.name, { actions: [{ label: '+2 칭찬 주기', cls: 'gold', icon: 'spark', onClick: () => { Class.award(s.id, 2, '무작위 칭찬 주인공'); Sound.play('coin'); draw(); } }] }), 1500);
      };

      function sorted() {
        const t = today();
        const list = Class.students();
        if (sort === 'hi') list.sort((a, b) => Class.earned(b.id) - Class.earned(a.id));
        if (sort === 'lo') list.sort((a, b) => Class.earned(a.id) - Class.earned(b.id));
        if (sort === 'mood') list.sort((a, b) => ((Class.diaryOf(a.id, t) || { mood: 9 }).mood) - ((Class.diaryOf(b.id, t) || { mood: 9 }).mood));
        return list;
      }
      function card(s) {
        const t = today(), d = Class.diaryOf(s.id, t), lv = Class.level(s.id), at = Class.attOf(t, s.id);
        return `<div class="scard ${sel.has(s.id) ? 'sel' : ''} ${at === 'absent' ? 'absent' : ''}" data-id="${s.id}" role="button" tabindex="0" aria-label="${esc(s.name)}">
          <span class="no">${s.no}</span>${d ? `<span class="mood" title="${moodOf(d.mood).t}">${moodOf(d.mood).e}${d.help ? '❗' : ''}</span>` : ''}
          <div class="av lg cs-av">${MC.Char ? MC.Char.svgOf(s.id, 46) : lv.icon}${MC.Char ? `<i>${lv.icon}</i>` : ''}</div><div class="nm">${esc(s.name)}</div>
          <div class="pt">${Class.earned(s.id)}</div><div class="lv">${lv.name}${at === 'absent' ? ' · 결석' : at === 'late' ? ' · 지각' : ''}</div>
          ${s.role ? `<span class="role">${esc(s.role)}</span>` : ''}</div>`;
      }
      function drawSeats() {
        const se = S().seats;
        if (!se.map) return `<div class="card empty">아직 자리 배치를 하지 않았어요.<br><button class="btn sm" style="margin-top:10px" onclick="MC.go('tools-seats')">자리 배치하러 가기</button></div>`;
        const t = today();
        let html = `<div class="stage" style="min-height:0"><div class="room"><div class="chalkboard">칠 판</div><div class="seats" style="grid-template-columns:repeat(${se.cols},minmax(0,1fr));max-width:${se.cols * 170}px">`;
        for (let i = 0; i < se.rows * se.cols; i++) {
          const c = i % se.cols, gap = se.pair && c % 2 === 0 && c < se.cols - 1 ? 'gap' : '';
          if (se.off.includes(i)) { html += `<div class="seat off ${gap}"></div>`; continue; }
          const id = se.map[i], s = id && Class.byId(id);
          if (!s) { html += `<div class="seat ${gap}"><span class="nm muted small"></span></div>`; continue; }
          const d = Class.diaryOf(s.id, t);
          html += `<div class="seat ${gap} ${sel.has(s.id) ? 'sel' : ''} ${Class.attOf(t, s.id) === 'absent' ? 'absent' : ''}" data-id="${s.id}"><span class="nm">${esc(s.name)}</span><span class="small" style="font-weight:800;color:light-dark(#a87800,#ffcf3d)">${Class.earned(s.id)}${d ? ' ' + moodOf(d.mood).e : ''}</span></div>`;
        }
        return html + '</div></div></div>';
      }
      function draw() {
        root.querySelector('#b-sel').classList.toggle('on', selecting);
        if (!Class.students().length) { board.innerHTML = `<div class="card empty">학생이 없어요. <a href="#settings-roster">설정 → 학생 명단</a>에서 등록해 주세요.</div>`; return; }
        board.innerHTML = mode === 'seats' ? drawSeats() : `<div class="sgrid">${sorted().map(card).join('')}</div>`;
        const sb = root.querySelector('#selbar');
        sb.innerHTML = selecting ? `<div class="selbar"><b>${sel.size}명 선택</b><span class="grow"></span>
          <button class="btn sm ghost" id="s-all">모두</button><button class="btn sm ghost" id="s-none">해제</button>
          <button class="btn sm gold" id="s-award" ${sel.size ? '' : 'disabled'}>${icon('spark')}점수 주기</button><button class="btn sm ghost" id="s-x">${icon('x')}</button></div>` : '';
        if (selecting) {
          sb.querySelector('#s-all').onclick = () => { Class.students().forEach(s => sel.add(s.id)); draw(); };
          sb.querySelector('#s-none').onclick = () => { sel.clear(); draw(); };
          sb.querySelector('#s-x').onclick = () => { selecting = false; sel.clear(); draw(); };
          sb.querySelector('#s-award').onclick = async () => { if (await UI.awardDialog([...sel])) { selecting = false; sel.clear(); } draw(); };
        }
      }
      board.addEventListener('click', async e => {
        const c = e.target.closest('[data-id]'); if (!c) return;
        const id = c.dataset.id;
        if (selecting) { sel.has(id) ? sel.delete(id) : sel.add(id); Sound.play('click'); draw(); return; }
        if (e.target.closest('.nm') && mode === 'cards') { MC.go('student-' + id); return; }
        const body = UI.el(`<div class="col"><div class="row"><button class="btn gold grow" data-q="2">${icon('spark')}+1 칭찬</button><button class="btn ghost grow" data-q="r">사유 골라 주기</button></div><button class="btn ghost" data-q="p">${icon('users')}학생 리포트 보기</button></div>`);
        UI.modal({ title: Class.name(id), sub: `지금 ${Class.earned(id)}점 · 상점 잔액 ${Class.wallet(id)}점`, body, buttons: [{ label: '닫기', cls: 'ghost' }], onOpen: (b, close) => b.onclick = async ev => {
          const q = ev.target.closest('[data-q]'); if (!q) return; close();
          if (q.dataset.q === '2') { Class.award(id, 1, '칭찬'); Sound.play('coin'); floatUp(id, '+1'); }
          if (q.dataset.q === 'r') { await UI.awardDialog([id]); draw(); }
          if (q.dataset.q === 'p') MC.go('student-' + id);
        } });
      });
      board.addEventListener('contextmenu', e => { const c = e.target.closest('[data-id]'); if (!c || selecting) return; e.preventDefault(); Class.award(c.dataset.id, 1, '칭찬'); Sound.play('coin'); floatUp(c.dataset.id, '+1'); });
      function floatUp(id, txt) { draw(); const c = board.querySelector(`[data-id="${id}"]`); if (!c) return; const pt = c.querySelector('.pt'); if (pt) pt.classList.add('bump'); const f = UI.el(`<span class="fl" style="color:var(--gold)">${txt}</span>`); c.appendChild(f); setTimeout(() => f.remove(), 800); }
      const off = bus.on('points', () => { if (!document.querySelector('.modal-back')) draw(); });
      draw();
      return off;
    }
  };

  /* ---------------- 학생 프로필 ---------------- */
  views.student = {
    title: p => Class.name(p), nav: 'class', back: 'class',
    sub: p => { const s = Class.byId(p); return s ? `${s.no}번${s.role ? ' · ' + s.role : ''}` : ''; },
    render(root, sid, actions) {
      const s = Class.byId(sid);
      if (!s) { root.innerHTML = '<div class="card empty">학생을 찾을 수 없어요.</div>'; return; }
      const st = S(), t = today();
      const lv = Class.level(sid);
      const pts = st.points.filter(p => p.sid === sid).sort((a, b) => b.ts - a.ts);
      const ds = Class.diaries(sid);
      const attDays = Object.keys(st.att).filter(d => st.att[d][sid] && st.att[d][sid].st !== 'present');
      const tasks = st.tasks.map(x => ({ x, v: (st.taskSt[x.id] || {})[sid] }));
      const counsel = st.counsel.filter(c => c.sid === sid).sort((a, b) => b.ts - a.ts);
      const picks = (st.picks[sid] || 0);
      actions.innerHTML = `<button class="btn sm ghost" id="p-letter">${icon('print')}가정 안내장</button><button class="btn sm gold" id="p-award">${icon('spark')}점수 주기</button>`;
      actions.querySelector('#p-award').onclick = async () => { await UI.awardDialog([sid]); MC.refresh(); };
      actions.querySelector('#p-letter').onclick = () => letter(sid);

      const avg = ds.length ? sum(ds.slice(0, 10).map(d => d.mood)) / Math.min(10, ds.length) : 0;
      root.innerHTML = `<div class="grid g-dash">
        <section class="card s12"><div class="prof-head"><button class="av lg cs-av" style="width:80px;height:80px;font-size:44px" data-go="studio" title="캐릭터 스튜디오에서 꾸미기">${MC.Char ? MC.Char.svgOf(sid, 62) : lv.icon}${MC.Char ? `<i>${lv.icon}</i>` : ''}</button>
          <div class="grow"><h2>${esc(s.name)}</h2><div class="row" style="margin-top:4px"><span class="pill gold">${lv.name} 단계</span>${s.role ? `<span class="pill gray">${esc(s.role)}</span>` : ''}${ds[0] ? `<span class="pill grape">최근 마음 ${moodOf(ds[0].mood).e} ${moodOf(ds[0].mood).t}</span>` : ''}</div>
          ${lv.next ? `<div class="goal-bar" style="margin-top:10px;max-width:360px;height:10px"><i style="width:${lv.prog * 100}%"></i></div><div class="small muted">다음 단계까지 ${lv.next - lv.pos}점</div>` : ''}</div>
          <div><textarea class="textarea" id="memo" placeholder="학생 메모 (특이사항, 알레르기, 연락처 등)" style="min-height:76px;width:min(320px,80vw)">${esc(s.memo || '')}</textarea></div></div>
          <div class="kv"><div><b>${Class.earned(sid)}</b><span>매직 점수</span></div><div><b>${Class.wallet(sid)}</b><span>상점 잔액</span></div><div><b>${ds.length}</b><span>마음일기 · 평균 ${avg ? moodOf(Math.round(avg)).e : '-'}</span></div><div><b>${picks}</b><span>발표자로 뽑힌 횟수</span></div></div></section>

        <section class="card s7"><h2>${icon('heart')}마음 흐름 <span class="muted small">최근 4주</span></h2><div id="heat"></div><div id="dlist" style="margin-top:12px"></div></section>
        <section class="card s5"><h2>${icon('spark')}점수 기록</h2><div id="plist" style="max-height:420px;overflow:auto"></div></section>
        <section class="card s6"><h2>${icon('book')}과제·출결</h2>
          ${tasks.length ? `<table><tbody>${tasks.map(({ x, v }) => `<tr><td>${esc(x.title)}<div class="small muted">${fmtDate(x.due)}</div></td><td class="r">${badge(v)}</td></tr>`).join('')}</tbody></table>` : '<p class="muted small">과제가 없어요.</p>'}
          <div class="small muted" style="margin-top:12px">출결 특이사항</div>
          <div class="chips" style="margin-top:6px">${attDays.length ? attDays.sort().reverse().map(d => `<span class="chip">${fmtDate(d)} ${({ absent: '결석', late: '지각', early: '조퇴' })[st.att[d][sid].st]}${st.att[d][sid].memo ? ' · ' + esc(st.att[d][sid].memo) : ''}</span>`).join('') : '<span class="muted small">없음</span>'}</div></section>
        <section class="card s6"><h2>${icon('chat')}상담·관찰 기록<button class="more" id="c-add">+ 기록 추가</button></h2>
          ${counsel.length ? counsel.map(c => `<div class="diary-entry"><div class="hd"><b>${esc(c.title || '상담')}</b><span class="pill ${c.done ? 'mint' : 'coral'}">${c.done ? '해결' : '진행 중'}</span><span class="muted small">${fmtDate(c.date)}</span></div><p>${esc(c.content)}</p>${c.action ? `<div class="reply">조치: ${esc(c.action)}</div>` : ''}</div>`).join('') : '<p class="muted small">기록이 없어요.</p>'}</section>
      </div>`;

      if (MC.Results) { const g = root.querySelector('.grid'), sec = UI.el(MC.Results.profileSection(sid) || '<i></i>'); if (g && sec && sec.tagName === 'SECTION') { g.children[0].after(sec); const b = sec.querySelector('[data-go]'); if (b) b.onclick = () => MC.go('board'); } }
      const cav = root.querySelector('.prof-head [data-go="studio"]'); if (cav) cav.onclick = () => MC.Char ? MC.Char.open(sid) : MC.go('studio');
      let mt = 0;
      root.querySelector('#memo').oninput = e => { clearTimeout(mt); mt = setTimeout(() => { s.memo = e.target.value; State.save(true); }, 400); };
      root.querySelector('#c-add').onclick = () => MC.counselDialog({ sid });

      /* 마음 히트맵: 최근 28일 */
      const cells = [];
      for (let k = 27; k >= 0; k--) { const d = addDays(t, -k); const e = Class.diaryOf(sid, d); cells.push(`<i title="${fmtDate(d)}${e ? ' ' + moodOf(e.mood).t : ''}" style="${e ? `background:color-mix(in srgb,${moodOf(e.mood).c} 30%,var(--desk))` : ''}">${e ? moodOf(e.mood).e : ''}</i>`); }
      root.querySelector('#heat').innerHTML = `<div class="heat" style="grid-template-columns:repeat(14,minmax(0,1fr))">${cells.join('')}</div>`;
      root.querySelector('#dlist').innerHTML = ds.slice(0, 5).map(d => `<div class="diary-entry"><div class="hd"><span style="font-size:20px">${moodOf(d.mood).e}</span><b>${fmtDate(d.date, true)}</b>${d.emos.map(x => `<span class="pill grape">${esc(x)}</span>`).join('')}${d.help ? '<span class="pill coral">도움 요청</span>' : ''}</div><p>${esc(d.text)}</p>${d.reply ? `<div class="reply">선생님: ${esc(d.reply)}</div>` : ''}</div>`).join('') || '<p class="muted small">아직 마음일기가 없어요.</p>';
      root.querySelector('#plist').innerHTML = pts.map(p => `<div class="list-row"><span class="pill ${p.amt > 0 ? 'gold' : 'coral'}" style="min-width:42px;justify-content:center">${p.amt > 0 ? '+' : ''}${p.amt}</span><span class="grow">${esc(p.reason)}${p.src !== 'manual' ? ` <span class="muted small">· ${srcName(p.src)}</span>` : ''}</span><span class="when muted small">${fmtDate(MC.ymd(p.ts))} ${fmtTime(p.ts)}</span><button class="icon-btn" style="width:30px;height:30px" data-del="${p.id}" title="기록 취소">${icon('x')}</button></div>`).join('') || '<p class="muted small">기록이 없어요.</p>';
      root.querySelector('#plist').onclick = async e => { const b = e.target.closest('[data-del]'); if (!b) return; if (await UI.confirm('점수 기록 취소', '이 기록을 지울까요?', '지우기')) { st.points = st.points.filter(p => p.id !== b.dataset.del); State.save(); MC.refresh(); } };
      return () => clearTimeout(mt);
    }
  };

  const srcName = s => ({ task: '과제 연동', diary: '마음일기', tool: '수업 도구', group: '모둠 점수판', app: '연결 프로그램', shop: '상점', class: '학급', kiosk: '키오스크' })[s] || s;
  const badge = v => v === 'A' ? '<span class="pill blue">◎ 매우 잘함</span>' : v === 'B' ? '<span class="pill mint">○ 잘함</span>' : v === 'C' ? '<span class="pill gold">△ 노력 중</span>' : v === '-' ? '<span class="pill coral">미완료</span>' : '<span class="pill gray">미평가</span>';
  MC.taskBadge = badge;

  /* 가정 안내장 (인쇄용 새 창) */
  function letter(sid) {
    const st = S(), s = Class.byId(sid), t = today(), from = addDays(t, -29);
    const pts = st.points.filter(p => p.sid === sid && MC.ymd(p.ts) >= from);
    const plus = pts.filter(p => p.amt > 0), minus = pts.filter(p => p.amt < 0);
    const top = Object.entries(plus.reduce((m, p) => (m[p.reason] = (m[p.reason] || 0) + 1, m), {})).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const ds = Class.diaries(sid).filter(d => d.date >= from);
    const tasks = st.tasks.filter(x => x.due >= from).map(x => ({ x, v: (st.taskSt[x.id] || {})[sid] }));
    const done = tasks.filter(z => ['A', 'B'].includes(z.v)).length;
    const html = `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${esc(s.name)} 학교생활 안내장</title><style>body{font-family:Pretendard,'Malgun Gothic',sans-serif;max-width:720px;margin:32px auto;padding:0 24px;color:#16201b;line-height:1.7}h1{font-size:26px;margin:0}h2{font-size:17px;border-bottom:2px solid #17342b;padding-bottom:4px;margin-top:26px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #ccd;padding:6px 10px;text-align:left}.sign{margin-top:40px;text-align:right}.m{color:#667}</style></head><body>
      <p class="m">${esc(st.cls.school)} ${esc(st.cls.name)} · ${fmtDate(from)} ~ ${fmtDate(t)}</p><h1>${esc(s.name)} 학생 학교생활 안내장</h1>
      <p>학부모님 안녕하십니까? 지난 한 달 동안 ${esc(s.name)} 학생이 학교에서 지낸 모습을 전해 드립니다.</p>
      <h2>1. 학습 및 생활 태도</h2><table><tr><th>칭찬</th><td>${plus.length}회 (+${sum(plus.map(p => p.amt))}점)${top.length ? ' — ' + top.map(x => `${esc(x[0])} ${x[1]}회`).join(', ') : ''}</td></tr>
      <tr><th>노력할 점</th><td>${minus.length ? `${minus.length}회 — ` + [...new Set(minus.map(p => esc(p.reason)))].join(', ') : '특별히 없음'}</td></tr>
      <tr><th>과제 수행</th><td>${tasks.length ? `${tasks.length}개 중 ${done}개 잘 완료` : '해당 없음'}</td></tr><tr><th>성장 단계</th><td>${Class.level(sid).icon} ${Class.level(sid).name} (누적 ${Class.earned(sid)}점)</td></tr></table>
      <h2>2. 마음 성장</h2><p>${ds.length ? `한 달 동안 마음일기를 ${ds.length}번 썼습니다. 가장 많이 고른 마음은 '${mostEmo(ds)}'입니다.` : '이번 달에는 마음일기 기록이 많지 않았습니다.'}</p>
      <h2>3. 선생님 한마디</h2><p style="min-height:90px;border:1px dashed #aab;padding:10px" contenteditable="true">여기를 눌러 직접 적어 주세요.</p>
      <p class="sign">${new Date().getFullYear()}년 ${new Date().getMonth() + 1}월 ${new Date().getDate()}일<br>담임 교사 ${esc(st.cls.teacher || '________')} (인)</p>
      <script>setTimeout(()=>{try{print()}catch(e){}},400)<\/script></body></html>`;
    const w = window.open('', '_blank');
    if (w) { w.document.write(html); w.document.close(); }
    else { UI.download(`${s.name}_안내장.html`, html, 'text/html'); }
  }
  function mostEmo(ds) { const m = {}; ds.forEach(d => d.emos.forEach(e => m[e] = (m[e] || 0) + 1)); const top = Object.entries(m).sort((a, b) => b[1] - a[1])[0]; return top ? top[0] : moodOf(Math.round(sum(ds.map(d => d.mood)) / ds.length)).t; }
})();
