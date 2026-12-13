/* 마음일기 — 학생 감정 체크인·일기, 교사 답장, 돌봄 알림, 감정 통계 */
(function () {
  const { icon, esc, UI, S, State, Class, today, fmtDate, fmtTime, ago, addDays, moodOf, MOODS, EMOS, sum, uid, Sound, views } = MC;

  const QUESTIONS = ['오늘 가장 기억에 남는 순간은?', '오늘 나를 웃게 한 일은?', '오늘 고마웠던 사람은 누구인가요?', '요즘 나를 힘들게 하는 일이 있나요?', '내일 기대되는 일은?', '오늘 나에게 칭찬해 주고 싶은 점은?', '오늘 친구와 있었던 일을 적어 보세요.', '지금 내 마음을 날씨로 표현하면?'];
  const qOfDay = d => QUESTIONS[MC.parseYmd(d).getDate() % QUESTIONS.length];
  const STICKERS = ['💛 응원해!', '👍 정말 멋졌어!', '🤗 많이 속상했겠다.', '🤝 쉬는 시간에 선생님이랑 이야기해요.', '🌈 내일은 더 좋은 하루가 될 거야.', '🙏 솔직하게 써 줘서 고마워.'];

  /** 학생용 작성 폼 (키오스크와 교사 대리 입력에서 공통 사용) */
  MC.diaryForm = function (host, sid, onDone, opt) {
    opt = opt || {};
    const t = today();
    const prev = Class.diaryOf(sid, t);
    const f = prev ? { mood: prev.mood, emos: prev.emos.slice(), text: prev.text, help: prev.help } : { mood: 0, emos: [], text: '', help: false };
    const q = qOfDay(t);
    host.innerHTML = `<div class="col" style="gap:18px">
      <div><div style="font-weight:800;font-size:18px;margin-bottom:10px">1. 지금 내 마음은 어때요?</div><div class="mood-pick" id="mp">${MOODS.map(m => `<button class="mood-btn" style="--c:${m.c}" data-v="${m.v}"><span>${m.e}</span>${m.t}</button>`).join('')}</div></div>
      <div id="emo-wrap"><div style="font-weight:800;font-size:18px;margin-bottom:10px">2. 어떤 마음이 들었나요? <span class="muted small">여러 개 골라도 돼요</span></div><div class="chips emo-chips" id="em"></div></div>
      <div><div style="font-weight:800;font-size:18px;margin-bottom:6px">3. 마음일기 <span class="muted small">오늘의 질문: ${esc(q)}</span></div><textarea class="textarea" id="tx" maxlength="600" placeholder="자유롭게 적어 보세요. 선생님만 볼 수 있어요." style="min-height:130px;font-size:17px">${esc(f.text)}</textarea></div>
      <label class="switch" style="background:var(--coral-soft);padding:12px 14px;border-radius:14px"><input type="checkbox" id="hp" ${f.help ? 'checked' : ''}><span class="track"></span><span>선생님께 이야기하고 싶은 게 있어요 <span class="muted small">(선생님만 알 수 있어요)</span></span></label>
      <button class="btn lg mint" id="sv" style="align-self:stretch">${icon('check')}${prev ? '고쳐서 저장하기' : '마음일기 저장하기'}</button></div>`;
    const emWrap = host.querySelector('#em');
    const drawEmo = () => {
      host.querySelectorAll('.mood-btn').forEach(b => b.classList.toggle('on', +b.dataset.v === f.mood));
      const list = f.mood >= 4 ? EMOS.good.concat(EMOS.hard.slice(0, 2)) : f.mood && f.mood <= 2 ? EMOS.hard.concat(EMOS.good.slice(0, 2)) : EMOS.good.slice(0, 6).concat(EMOS.hard.slice(0, 6));
      emWrap.innerHTML = list.map(e => `<button class="chip ${f.emos.includes(e) ? 'on' : ''}" data-e="${e}" style="font-size:16px;padding:8px 14px">${e}</button>`).join('');
    };
    drawEmo();
    host.querySelector('#mp').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; f.mood = +b.dataset.v; Sound.play('pop'); drawEmo(); };
    emWrap.onclick = e => { const b = e.target.closest('[data-e]'); if (!b) return; const x = b.dataset.e; f.emos = f.emos.includes(x) ? f.emos.filter(y => y !== x) : f.emos.concat(x).slice(-4); drawEmo(); };
    host.querySelector('#sv').onclick = () => {
      if (!f.mood) { UI.toast('먼저 지금 마음을 골라 주세요'); return; }
      f.text = host.querySelector('#tx').value.trim(); f.help = host.querySelector('#hp').checked;
      const st = S();
      if (prev) Object.assign(prev, f, { ts: Date.now() });
      else {
        st.diary.push({ id: uid(), sid, date: t, q, ...f, ts: Date.now(), reply: '', replyTs: 0, seen: false });
        const bonus = +st.settings.diaryPoint || 0;
        if (bonus > 0) st.points.push({ id: uid(), sid, amt: bonus, reason: '마음일기 작성', src: 'diary', ts: Date.now() });
      }
      State.save(); Sound.play('chime');
      onDone && onDone(!prev);
    };
  };

  let tab = 'today', date = null, fStudent = '', fMood = 0;
  views.diary = {
    title: '마음일기',
    sub: '학생이 매일 마음을 체크하고 일기를 쓰면, 선생님은 답장하고 살펴볼 친구를 바로 알 수 있어요',
    render(root, _, actions) {
      date = date || today();
      actions.innerHTML = '';
      const tabs = UI.seg([{ value: 'today', label: '오늘의 마음' }, { value: 'list', label: '일기 모아보기' }, { value: 'stats', label: '감정 통계' }], tab, v => { tab = v; draw(); });
      actions.appendChild(tabs);
      const draw = () => { root.innerHTML = ''; ({ today: drawToday, list: drawList, stats: drawStats })[tab](root); };
      draw();
    }
  };

  function drawToday(root) {
    const st = S(), kids = Class.students();
    const ds = st.diary.filter(d => d.date === date);
    const care = date === today() ? Class.careList() : [];
    root.innerHTML = `<div class="row" style="margin-bottom:14px"><button class="icon-btn" id="p">${icon('back')}</button><b style="font-size:18px">${fmtDate(date, true)}</b><button class="icon-btn" id="n" style="transform:rotate(180deg)">${icon('back')}</button>
      <span class="grow"></span><span class="muted small">오늘의 질문: ${esc(qOfDay(date))}</span><button class="btn sm" id="kio">${icon('tablet')}키오스크로 쓰게 하기</button></div>
      <div class="grid g-dash">
        <section class="card s8"><h2>${icon('heart')}우리 반 마음 지도 <span class="muted small">${ds.length} / ${kids.length}명 체크</span></h2><div class="sgrid" id="mg" style="grid-template-columns:repeat(auto-fill,minmax(112px,1fr))"></div></section>
        <section class="card s4"><h2>${icon('bell')}먼저 살펴볼 친구</h2><div id="cl"></div>
          <h2 style="margin-top:18px">${icon('chart')}오늘의 마음 분포</h2>${MOODS.map(m => { const c = ds.filter(d => d.mood === m.v).length; return `<div class="row" style="margin-bottom:6px"><span style="width:26px;font-size:19px">${m.e}</span><span class="small" style="width:72px">${m.t}</span><div class="goal-bar grow" style="height:12px"><i style="width:${ds.length ? c / ds.length * 100 : 0}%;background:${m.c}"></i></div><span class="num small" style="width:26px;text-align:right">${c}</span></div>`; }).join('')}</section>
      </div>`;
    root.querySelector('#p').onclick = () => { date = addDays(date, -1); drawToday(root); };
    root.querySelector('#n').onclick = () => { date = addDays(date, 1); drawToday(root); };
    root.querySelector('#kio').onclick = () => MC.go('kiosk');
    root.querySelector('#mg').innerHTML = kids.map(s => {
      const d = ds.find(x => x.sid === s.id); const m = d && moodOf(d.mood);
      return `<div class="scard" data-id="${s.id}" role="button" tabindex="0" style="${m ? `background:color-mix(in srgb,${m.c} 13%,var(--desk));border-color:color-mix(in srgb,${m.c} 45%,var(--line))` : 'opacity:.6'}">
        <span class="no">${s.no}</span>${d && d.help ? '<span class="mood">❗</span>' : d && d.reply ? '<span class="mood" title="답장함">💌</span>' : ''}
        <div style="font-size:34px;line-height:1.2">${m ? m.e : '·'}</div><div class="nm" style="font-size:15px">${esc(s.name)}</div><div class="small muted">${d ? esc(d.emos.slice(0, 2).join(' · ')) || m.t : Class.attOf(date, s.id) === 'absent' ? '결석' : '아직'}</div></div>`;
    }).join('');
    root.querySelector('#mg').onclick = e => { const c = e.target.closest('[data-id]'); if (!c) return; const d = ds.find(x => x.sid === c.dataset.id); d ? openEntry(d, () => drawToday(root)) : writeFor(c.dataset.id, () => drawToday(root)); };
    root.querySelector('#cl').innerHTML = care.length ? care.map(c => `<button class="alert-row" data-s="${c.s.id}" style="${c.lv < 2 ? 'background:var(--desk2)' : ''}"><span class="av sm">${c.td ? moodOf(c.td.mood).e : '💭'}</span><span class="grow"><b>${esc(c.s.name)}</b>${c.reasons.map(r => `<span class="small" style="display:block;color:var(--ink2)">${esc(r.txt)}</span>`).join('')}</span></button>`).join('') : '<div class="empty" style="padding:12px">🌤️ 오늘은 특별히 살필 친구가 없어요.</div>';
    root.querySelector('#cl').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; const d = Class.diaryOf(b.dataset.s, today()); d ? openEntry(d, () => drawToday(root)) : MC.go('student-' + b.dataset.s); };
  }

  function drawList(root) {
    const st = S();
    let list = st.diary.slice().sort((a, b) => b.ts - a.ts);
    if (fStudent) list = list.filter(d => d.sid === fStudent);
    if (fMood) list = list.filter(d => fMood === 9 ? d.help : d.mood <= fMood);
    root.innerHTML = `<div class="row" style="margin-bottom:14px"><select class="select" id="fs" style="width:auto"><option value="">전체 학생</option>${Class.students().map(s => `<option value="${s.id}" ${fStudent === s.id ? 'selected' : ''}>${s.no}. ${esc(s.name)}</option>`).join('')}</select>
      <select class="select" id="fm" style="width:auto"><option value="0">모든 마음</option><option value="2" ${fMood === 2 ? 'selected' : ''}>😟 속상·힘듦만</option><option value="9" ${fMood === 9 ? 'selected' : ''}>❗ 도움 요청만</option></select><span class="muted small">${list.length}개</span></div><div id="dl"></div>`;
    root.querySelector('#fs').onchange = e => { fStudent = e.target.value; drawList(root); };
    root.querySelector('#fm').onchange = e => { fMood = +e.target.value; drawList(root); };
    root.querySelector('#dl').innerHTML = list.slice(0, 120).map(d => `<div class="diary-entry" data-id="${d.id}" style="cursor:pointer"><div class="hd"><span style="font-size:22px">${moodOf(d.mood).e}</span><b>${esc(Class.name(d.sid))}</b><span class="muted small">${fmtDate(d.date, true)} ${fmtTime(d.ts)}</span>${d.emos.map(x => `<span class="pill grape">${esc(x)}</span>`).join('')}${d.help ? '<span class="pill coral">도움 요청</span>' : ''}<span class="grow"></span>${d.reply ? '<span class="pill mint">답장함</span>' : '<span class="pill gray">답장 전</span>'}</div><p>${esc(d.text) || '<span class="muted">(글 없이 마음만 체크했어요)</span>'}</p>${d.reply ? `<div class="reply">선생님: ${esc(d.reply)}</div>` : ''}</div>`).join('') || '<div class="card empty">해당하는 마음일기가 없어요.</div>';
    root.querySelector('#dl').onclick = e => { const c = e.target.closest('[data-id]'); if (c) openEntry(st.diary.find(d => d.id === c.dataset.id), () => drawList(root)); };
  }

  let period = 14;
  function drawStats(root) {
    const st = S(), t = today(), from = addDays(t, -(period - 1));
    const ds = st.diary.filter(d => d.date >= from);
    const emo = {}; ds.forEach(d => d.emos.forEach(e => emo[e] = (emo[e] || 0) + 1));
    const top = Object.entries(emo).sort((a, b) => b[1] - a[1]).slice(0, 12); const mx = top[0] ? top[0][1] : 1;
    const days = []; for (let k = period - 1; k >= 0; k--) days.push(addDays(t, -k));
    const dayAvg = days.map(d => { const x = ds.filter(y => y.date === d); return x.length ? sum(x.map(y => y.mood)) / x.length : null; });
    root.innerHTML = `<div class="row" style="margin-bottom:14px"><span class="muted small">기간</span><span id="per"></span></div>
      <div class="grid g-dash">
        <section class="card s6"><h2>${icon('chart')}학급 평균 마음 흐름</h2><div class="fig" style="min-height:220px"><svg id="ln"></svg></div></section>
        <section class="card s6"><h2>${icon('heart')}가장 많이 고른 마음 단어</h2>${top.map(([e, c]) => `<div class="row" style="margin-bottom:6px"><span style="width:84px;font-weight:700">${esc(e)}</span><div class="goal-bar grow" style="height:14px"><i style="width:${c / mx * 100}%;background:${EMOS.good.includes(e) ? 'var(--mint)' : 'var(--coral)'}"></i></div><span class="num small" style="width:30px;text-align:right">${c}</span></div>`).join('') || '<p class="muted small">기록이 없어요.</p>'}</section>
        <section class="card s12"><h2>${icon('users')}학생별 마음 달력</h2><div class="tbl-wrap"><table><thead><tr><th>학생</th>${days.map(d => `<th style="text-align:center;padding:4px">${MC.parseYmd(d).getDate()}</th>`).join('')}<th class="r">평균</th></tr></thead><tbody>${Class.students().map(s => { const x = ds.filter(d => d.sid === s.id); return `<tr><td style="white-space:nowrap"><a href="#student-${s.id}">${esc(s.name)}</a></td>${days.map(d => { const e = x.find(y => y.date === d); return `<td style="text-align:center;padding:2px;font-size:17px">${e ? moodOf(e.mood).e : ''}</td>`; }).join('')}<td class="r">${x.length ? (sum(x.map(y => y.mood)) / x.length).toFixed(1) : '-'}</td></tr>`; }).join('')}</tbody></table></div></section>
      </div>`;
    root.querySelector('#per').appendChild(UI.seg([{ value: 7, label: '1주' }, { value: 14, label: '2주' }, { value: 28, label: '4주' }], period, v => { period = +v; drawStats(root); }));
    const svg = root.querySelector('#ln');
    const ro = new ResizeObserver(() => {
      const W = svg.clientWidth, H = svg.clientHeight, L = 34, B = 26, T = 10, R = 10;
      const x = i => L + (W - L - R) * (days.length === 1 ? .5 : i / (days.length - 1)), y = v => T + (H - T - B) * (5 - v) / 4;
      const pts = dayAvg.map((v, i) => v == null ? null : [x(i), y(v)]).filter(Boolean);
      svg.innerHTML = [5, 4, 3, 2, 1].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${y(v) + 5}" text-anchor="end" font-size="14">${moodOf(v).e}</text>`).join('') +
        (pts.length > 1 ? `<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="var(--grape)" stroke-width="3" stroke-linejoin="round"/>` : '') +
        pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="var(--grape)"/>`).join('') +
        days.map((d, i) => (W < 520 ? i % 3 === 0 : i % (period > 14 ? 3 : 1) === 0) ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" font-size="12" fill="var(--ink3)">${MC.parseYmd(d).getDate()}</text>` : '').join('');
    });
    ro.observe(svg);
  }

  function openEntry(d, after) {
    const s = Class.byId(d.sid), m = moodOf(d.mood);
    const body = UI.el(`<div class="col" style="gap:14px">
      <div class="diary-entry" style="margin:0"><div class="hd"><span style="font-size:28px">${m.e}</span><b>${m.t}</b>${d.emos.map(x => `<span class="pill grape">${esc(x)}</span>`).join('')}${d.help ? '<span class="pill coral">선생님께 이야기하고 싶어요</span>' : ''}</div>${d.q ? `<div class="small muted" style="margin-bottom:4px">질문: ${esc(d.q)}</div>` : ''}<p style="font-size:16.5px">${esc(d.text) || '<span class="muted">(글 없이 마음만 체크했어요)</span>'}</p></div>
      <div><div style="font-weight:800;margin-bottom:8px">답장 스티커</div><div class="chips" id="stk">${STICKERS.map(x => `<button class="chip" data-x="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>
      <textarea class="textarea" id="rp" placeholder="학생에게 보낼 답장 (다음에 키오스크를 열면 보여요)" style="min-height:80px">${esc(d.reply)}</textarea>
      <div class="row"><button class="btn sm ghost" id="to-c">${icon('chat')}상담 기록으로 옮기기</button><button class="btn sm ghost" id="to-p">${icon('users')}학생 리포트</button><button class="btn sm ghost" id="to-a">${icon('spark')}응원 점수</button></div></div>`);
    body.querySelector('#stk').onclick = e => { const b = e.target.closest('[data-x]'); if (b) { const ta = body.querySelector('#rp'); ta.value = (ta.value ? ta.value + ' ' : '') + b.dataset.x; } };
    return UI.modal({
      title: `${s ? s.name : ''}의 마음일기`, sub: `${fmtDate(d.date, true)} ${fmtTime(d.ts)}`, body, wide: true,
      onOpen: (b, close) => {
        b.querySelector('#to-c').onclick = () => { close(); MC.counselDialog({ sid: d.sid, title: '마음일기 상담', content: `[${fmtDate(d.date)} 마음일기] ${m.t} · ${d.emos.join(', ')}\n${d.text}` }); };
        b.querySelector('#to-p').onclick = () => { close(); MC.go('student-' + d.sid); };
        b.querySelector('#to-a').onclick = async () => { close(); await UI.awardDialog([d.sid]); };
      },
      buttons: [{ label: '닫기', cls: 'ghost' }, { label: '답장 보내기', cls: 'mint', onClick: b => { const v = b.querySelector('#rp').value.trim(); d.reply = v; d.replyTs = v ? Date.now() : 0; d.seen = false; if (d.help && v) d.helpDone = true; State.save(); UI.toast(v ? '답장을 남겼어요. 학생이 키오스크에서 확인해요.' : '답장을 지웠어요'); } }]
    }).then(() => after && after());
  }
  MC.openDiary = openEntry;

  function writeFor(sid, after) {
    const host = UI.el('<div></div>');
    UI.modal({ title: `${Class.name(sid)} 마음 체크 (선생님이 대신 입력)`, sub: '이야기를 나눈 뒤 함께 기록할 때 사용하세요.', body: host, wide: true, buttons: [{ label: '닫기', cls: 'ghost' }],
      onOpen: (b, close) => MC.diaryForm(host, sid, () => { close(); UI.toast('저장했어요'); after && after(); }) });
  }
})();
