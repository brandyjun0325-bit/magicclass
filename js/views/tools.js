/* 수업 도구 (쌤툴 통합) — 모든 도구가 같은 학급 명단·출결·점수를 씁니다 */
(function () {
  const { icon, esc, UI, S, State, Class, today, uid, shuffle, pick, clamp, sum, Sound, Confetti, Timer, fmtMs, bus, hotkeyOk, views } = MC;
  const TC = ['#ff5a5f', '#12b886', '#3b82f6', '#f5b400', '#8b5cf6', '#ff8a3d', '#0ea5e9', '#16a34a', '#e0559b', '#8a5a44'];
  const T = [];
  const reg = t => T.push(t);
  MC.TOOLS = T;

  let last = 'timer';
  views.tools = {
    title: '수업 도구', nav: 'tools',
    sub: '타이머·뽑기·모둠·자리·점수판 — 결석생은 자동으로 빠지고, 결과는 매직 점수로 이어져요',
    render(root, param, actions) {
      const id = T.find(t => t.id === param) ? param : last; last = id;
      const tool = T.find(t => t.id === id);
      actions.innerHTML = `<button class="btn sm ghost" id="t-big">${icon('screen')}큰 화면</button>`;
      actions.querySelector('#t-big').onclick = () => MC.present(true);
      root.innerHTML = `<div class="tool-tabs">${T.map(t => `<a class="tool-tab ${t.id === id ? 'on' : ''}" style="--c:${t.color}" href="#tools-${t.id}">${icon(t.icon)}${t.name}</a>`).join('')}</div><div id="tb"></div>`;
      return tool.mount(root.querySelector('#tb'));
    }
  };

  /* ---------------- 타이머 ---------------- */
  reg({ id: 'timer', name: '타이머', icon: 'timer', color: '#ff5a5f', mount(host) {
    host.innerHTML = `<div class="stage"><input class="input" id="lb" placeholder="활동 이름 (예: 모둠 토의)" style="max-width:320px;text-align:center;font-weight:700"><div class="timer-ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="none" stroke="var(--line)" stroke-width="7"/><circle id="arc" cx="50" cy="50" r="45" fill="none" stroke="var(--coral)" stroke-width="7" stroke-linecap="round" stroke-dasharray="282.7"/></svg><div class="timer-face" id="fc"></div></div>
      <div class="presets">${[1, 3, 5, 10, 15, 20].map(m => `<button class="btn ghost" data-m="${m}">${m}분</button>`).join('')}<button class="btn ghost" data-add="60">+1분</button><button class="btn ghost" data-add="10">+10초</button></div>
      <div class="row"><button class="btn lg" id="go"></button><button class="btn lg ghost" id="rs">${icon('reset')}다시</button></div><div class="muted small"><span class="kbd">Space</span> 시작/정지 · 다른 화면으로 가도 오른쪽 아래에서 계속 보여요</div></div>`;
    const s0 = Timer.get(); host.querySelector('#lb').value = s0.label || '';
    const draw = () => { const s = Timer.get(); host.querySelector('#fc').textContent = fmtMs(s.remaining); host.querySelector('#arc').setAttribute('stroke-dashoffset', 282.7 * (1 - (s.duration ? s.remaining / s.duration : 0))); host.querySelector('#arc').setAttribute('stroke', s.remaining <= 10000 && s.running ? 'var(--coral)' : 'var(--mint)'); host.querySelector('#go').innerHTML = s.running ? icon('pause') + '일시정지' : icon('play') + (s.finished ? '다시 시작' : '시작'); host.querySelector('#fc').style.color = s.finished ? 'var(--coral)' : ''; };
    host.querySelector('.presets').onclick = e => { const b = e.target.closest('[data-m],[data-add]'); if (!b) return; if (b.dataset.m) Timer.set(+b.dataset.m * 60000, host.querySelector('#lb').value.trim()); else Timer.add(+b.dataset.add * 1000); Sound.play('click'); };
    host.querySelector('#lb').oninput = e => { Timer.s.label = e.target.value.trim(); };
    host.querySelector('#go').onclick = () => { Timer.toggle(); if (Timer.s.running) Class.log('timer', `타이머 ${fmtMs(Timer.s.duration)}${Timer.s.label ? ' · ' + Timer.s.label : ''}`); };
    host.querySelector('#rs').onclick = () => Timer.reset();
    const key = e => { if (e.code === 'Space' && hotkeyOk(e)) { e.preventDefault(); Timer.toggle(); } };
    document.addEventListener('keydown', key);
    const off = bus.on('timer', draw); draw();
    return () => { off(); document.removeEventListener('keydown', key); };
  } });

  /* ---------------- 학생 뽑기 ---------------- */
  const session = { used: new Set(), excl: new Set() };
  reg({ id: 'picker', name: '학생 뽑기', icon: 'hand', color: '#8b5cf6', mount(host) {
    let fair = true, noRepeat = true, n = 1, busy = false;
    host.innerHTML = `<div class="tool-split"><div class="stage"><div class="pick-name" id="nm">누가 뽑힐까요?</div><div class="row" id="acts"></div><button class="btn lg grape" id="go">${icon('shuffle')}뽑기</button><div class="muted small" id="info"></div></div>
      <aside class="side"><div><h4>뽑기 방식</h4><div class="col" id="opts"></div></div><div><h4>몇 명?</h4><div id="cnt"></div></div><div><h4>후보 <span class="muted small">눌러서 빼기</span></h4><div class="chips" id="pool"></div><button class="btn sm ghost" id="rs" style="margin-top:8px">${icon('reset')}뽑힌 기록 초기화</button></div></aside></div>`;
    const opts = host.querySelector('#opts');
    opts.appendChild(UI.switchEl('공평하게 (덜 뽑힌 학생 먼저)', fair, v => fair = v));
    opts.appendChild(UI.switchEl('이번 시간에 뽑힌 학생 제외', noRepeat, v => noRepeat = v));
    host.querySelector('#cnt').appendChild(UI.seg([1, 2, 3, 4].map(v => ({ value: v, label: v + '명' })), n, v => n = +v));
    const pool = () => Class.present().filter(s => !session.excl.has(s.id) && !(noRepeat && session.used.has(s.id)));
    const drawPool = () => { host.querySelector('#pool').innerHTML = Class.students().map(s => { const ab = Class.attOf(today(), s.id) === 'absent'; return `<button class="chip ${session.excl.has(s.id) || ab ? 'off' : session.used.has(s.id) ? '' : 'on'}" data-id="${s.id}" ${ab ? 'disabled title="결석"' : ''}>${esc(s.name)}${S().picks[s.id] ? ` <span class="muted small">${S().picks[s.id]}</span>` : ''}</button>`; }).join(''); host.querySelector('#info').textContent = `후보 ${pool().length}명 · 결석 ${Class.students().length - Class.present().length}명 자동 제외`; };
    host.querySelector('#pool').onclick = e => { const c = e.target.closest('[data-id]'); if (!c) return; const id = c.dataset.id; session.excl.has(id) ? session.excl.delete(id) : session.excl.add(id); drawPool(); };
    host.querySelector('#rs').onclick = () => { session.used.clear(); drawPool(); UI.toast('이번 시간 뽑힌 기록을 지웠어요'); };
    host.querySelector('#go').onclick = () => {
      if (busy) return; let p = pool();
      if (!p.length) { UI.toast('뽑을 학생이 없어요. 뽑힌 기록을 초기화해 보세요.'); return; }
      let res;
      if (fair) { const mn = Math.min(...p.map(s => S().picks[s.id] || 0)); const low = shuffle(p.filter(s => (S().picks[s.id] || 0) === mn)); res = low.concat(shuffle(p.filter(s => (S().picks[s.id] || 0) !== mn)).sort((a, b) => (S().picks[a.id] || 0) - (S().picks[b.id] || 0))).slice(0, n); }
      else res = shuffle(p).slice(0, n);
      busy = true; const nm = host.querySelector('#nm'); nm.classList.add('rolling'); Sound.play('drum'); host.querySelector('#acts').innerHTML = '';
      const names = Class.present().map(s => s.name), t0 = performance.now();
      const step = () => { if (performance.now() - t0 < 1500) { nm.textContent = pick(names); setTimeout(step, 70); return; }
        busy = false; nm.classList.remove('rolling'); nm.textContent = res.map(s => s.name).join(', '); Sound.play('tada'); Confetti.burst(60);
        res.forEach(s => { session.used.add(s.id); S().picks[s.id] = (S().picks[s.id] || 0) + 1; }); Class.log('pick', `발표자 뽑기: ${res.map(s => s.name).join(', ')}`); State.save(true); drawPool();
        host.querySelector('#acts').innerHTML = `<button class="btn gold" id="aw">${icon('spark')}발표 칭찬 +1</button><button class="btn ghost" id="aw2">사유 골라 주기</button>`;
        host.querySelector('#aw').onclick = () => { Class.award(res.map(s => s.id), 1, '발표 참여', 'tool'); Sound.play('coin'); UI.toast(`${res.map(s => s.name).join(', ')} +1`); host.querySelector('#acts').innerHTML = ''; };
        host.querySelector('#aw2').onclick = () => UI.awardDialog(res.map(s => s.id), { src: 'tool' });
      };
      step();
    };
    const key = e => { if ((e.code === 'Space' || e.key === 'Enter') && hotkeyOk(e)) { e.preventDefault(); host.querySelector('#go').click(); } };
    document.addEventListener('keydown', key); drawPool();
    return () => document.removeEventListener('keydown', key);
  } });

  /* ---------------- 모둠 나누기 ---------------- */
  reg({ id: 'groups', name: '모둠 나누기', icon: 'groups', color: '#12b886', mount(host) {
    const g = S().groups; let by = 'count', k = 4, balance = true;
    host.innerHTML = `<div class="tool-split"><div class="stage" style="justify-content:flex-start"><div class="row"><button class="btn lg mint" id="go">${icon('shuffle')}모둠 나누기</button></div><div class="groups-out" id="out"></div><div class="row" id="acts"></div></div>
      <aside class="side"><div><h4>나누는 기준</h4><div id="by"></div></div><div><h4 id="kl"></h4><div class="row"><button class="btn sm ghost" id="km">−</button><b class="num" id="kv" style="font-size:22px;min-width:30px;text-align:center"></b><button class="btn sm ghost" id="kp">+</button></div></div><div class="col" id="op"></div>
      <div class="small muted">출석한 ${Class.present().length}명으로 나눠요. '떨어뜨릴 학생' 조건은 자리 배치 도구와 함께 써요.</div></aside></div>`;
    host.querySelector('#by').appendChild(UI.seg([{ value: 'count', label: '모둠 수' }, { value: 'size', label: '모둠당 인원' }], by, v => { by = v; k = v === 'count' ? 4 : 4; drawK(); }));
    host.querySelector('#op').appendChild(UI.switchEl('점수 고르게 섞기', balance, v => balance = v));
    const drawK = () => { host.querySelector('#kl').textContent = by === 'count' ? '모둠 수' : '모둠당 인원'; host.querySelector('#kv').textContent = k; };
    host.querySelector('#km').onclick = () => { k = clamp(k - 1, 2, 12); drawK(); };
    host.querySelector('#kp').onclick = () => { k = clamp(k + 1, 2, 12); drawK(); };
    const draw = () => {
      const out = host.querySelector('#out');
      if (!g.list.length) { out.innerHTML = '<p class="muted" style="grid-column:1/-1;text-align:center">버튼을 누르면 출석한 학생으로 모둠을 만들어요.</p>'; host.querySelector('#acts').innerHTML = ''; return; }
      out.innerHTML = g.list.map((m, i) => `<div class="gbox" style="--c:${TC[i % TC.length]}"><div class="hd"><span>${i + 1}모둠</span><button class="btn sm" style="background:rgba(255,255,255,.25);height:28px" data-aw="${i}">${icon('spark')}칭찬</button></div><ul>${m.map(id => `<li>${Class.level(id).icon} ${esc(Class.name(id))}</li>`).join('')}</ul></div>`).join('');
      host.querySelector('#acts').innerHTML = `<button class="btn ghost" id="to-sb">${icon('score')}모둠 점수판으로 보내기</button><button class="btn ghost" id="to-seat">${icon('seat')}모둠대로 자리 앉히기</button><button class="btn ghost" id="cp">${icon('copy')}명단 복사</button>`;
      host.querySelector('#to-sb').onclick = () => { S().teams = g.list.map((m, i) => ({ name: (i + 1) + '모둠', score: 0, members: m.slice() })); State.save(); MC.go('tools-score'); };
      host.querySelector('#to-seat').onclick = () => seatByGroups(g.list);
      host.querySelector('#cp').onclick = () => UI.copy(g.list.map((m, i) => `${i + 1}모둠: ${m.map(Class.name).join(', ')}`).join('\n'), '모둠 명단을 복사했어요');
    };
    host.querySelector('#out').onclick = async e => { const b = e.target.closest('[data-aw]'); if (b) await UI.awardDialog(g.list[+b.dataset.aw], { src: 'group' }); };
    host.querySelector('#go').onclick = () => {
      const kids = Class.present(); if (kids.length < 2) return UI.toast('학생이 부족해요');
      const G = by === 'count' ? clamp(k, 2, kids.length) : Math.max(1, Math.round(kids.length / k));
      let order = balance ? kids.slice().sort((a, b) => Class.earned(b.id) - Class.earned(a.id) + (Math.random() - .5) * 6) : shuffle(kids);
      const sep = S().seats.sep || [];
      let best = null, bestBad = 1e9;
      for (let tries = 0; tries < 60; tries++) {
        const list = Array.from({ length: G }, () => []);
        const seq = balance ? order : shuffle(order);
        seq.forEach((s, i) => { const r = Math.floor(i / G), c = i % G; list[r % 2 ? G - 1 - c : c].push(s.id); });
        list.forEach((m, i) => list[i] = shuffle(m));
        const bad = sep.filter(([a, b]) => list.some(m => m.includes(a) && m.includes(b))).length;
        if (bad < bestBad) { best = shuffle(list); bestBad = bad; } if (!bad) break;
        if (balance) order = order.map(s => s).sort(() => Math.random() - .5).sort((a, b) => Math.round((Class.earned(b.id) - Class.earned(a.id)) / 8));
      }
      g.list = best; g.ts = Date.now(); State.save(); Sound.play('tada'); Confetti.burst(60); Class.log('groups', `모둠 ${G}개 구성`); draw();
    };
    drawK(); draw();
  } });

  function seatByGroups(list) {
    const se = S().seats; const cols = se.cols;
    const seq = []; list.forEach(m => m.forEach(id => seq.push(id)));
    const total = se.rows * cols; const need = seq.length + se.off.length;
    if (need > total) { se.rows = Math.ceil(need / cols); }
    const map = Array(se.rows * cols).fill(null); let k = 0;
    for (let i = 0; i < map.length && k < seq.length; i++) if (!se.off.includes(i)) map[i] = seq[k++];
    se.map = map; State.save(); UI.toast('모둠 순서대로 자리에 앉혔어요'); MC.go('tools-seats');
  }

  /* ---------------- 자리 배치 ---------------- */
  reg({ id: 'seats', name: '자리 배치', icon: 'seat', color: '#0ea5e9', mount(host) {
    const se = S().seats; let edit = false, sel = null, view = 'student';
    host.innerHTML = `<div class="tool-split"><div class="stage" style="justify-content:flex-start"><div class="row no-print"><button class="btn lg blue" id="go">${icon('shuffle')}자리 바꾸기</button><span class="muted small" id="hint"></span></div><div class="room" id="room"></div></div>
      <aside class="side no-print"><div><h4>교실 모양</h4><div class="row"><span class="grow">줄 (앞→뒤)</span><button class="btn sm ghost" data-d="r-">−</button><b class="num" id="rv"></b><button class="btn sm ghost" data-d="r+">+</button></div><div class="row" style="margin-top:6px"><span class="grow">칸 (좌→우)</span><button class="btn sm ghost" data-d="c-">−</button><b class="num" id="cv"></b><button class="btn sm ghost" data-d="c+">+</button></div></div>
      <div class="col" id="op"></div><div><h4>떨어뜨려 앉힐 학생</h4><div class="row"><select class="select" id="sa" style="flex:1"></select><select class="select" id="sb" style="flex:1"></select><button class="btn sm" id="sadd">${icon('plus')}</button></div><div class="col" id="sl" style="gap:6px;margin-top:8px"></div></div>
      <button class="btn ghost" id="ed">${icon('x')}빈 자리 지정</button><button class="btn ghost" id="pr">${icon('print')}자리표 인쇄</button></aside></div>`;
    const opt = host.querySelector('#op');
    opt.appendChild(UI.switchEl('2인 짝 책상', se.pair, v => { se.pair = v; State.save(true); draw(); }));
    opt.appendChild(UI.switchEl('교사 시점으로 보기', false, v => { view = v ? 'teacher' : 'student'; draw(); }));
    opt.appendChild(UI.switchEl('지난번과 같은 자리 피하기', se.avoid !== false, v => { se.avoid = v; State.save(true); }));
    const opts = () => Class.students().map(s => `<option value="${s.id}">${s.no}. ${esc(s.name)}</option>`).join('');
    host.querySelector('#sa').innerHTML = opts(); host.querySelector('#sb').innerHTML = opts(); host.querySelector('#sb').selectedIndex = 1;
    const drawSep = () => { host.querySelector('#sl').innerHTML = se.sep.map((p, i) => `<div class="row small" style="background:var(--desk2);border-radius:10px;padding:4px 8px">${esc(Class.name(p[0]))} ↔ ${esc(Class.name(p[1]))}<span class="grow"></span><button class="icon-btn" style="width:28px;height:28px" data-x="${i}">${icon('x')}</button></div>`).join('') || '<span class="muted small">없음 (모둠 나누기에도 적용돼요)</span>'; };
    host.querySelector('#sadd').onclick = () => { const a = host.querySelector('#sa').value, b = host.querySelector('#sb').value; if (a === b) return UI.toast('서로 다른 학생을 고르세요'); se.sep.push([a, b]); State.save(true); drawSep(); };
    host.querySelector('#sl').onclick = e => { const b = e.target.closest('[data-x]'); if (b) { se.sep.splice(+b.dataset.x, 1); State.save(true); drawSep(); } };
    host.querySelector('.side').addEventListener('click', e => { const d = e.target.closest('[data-d]'); if (!d) return; const [w, op] = [d.dataset.d[0], d.dataset.d[1]]; if (w === 'r') se.rows = clamp(se.rows + (op === '+' ? 1 : -1), 1, 10); else se.cols = clamp(se.cols + (op === '+' ? 1 : -1), 2, 10); se.map = null; se.off = se.off.filter(i => i < se.rows * se.cols); State.save(true); draw(); });
    host.querySelector('#ed').onclick = () => { edit = !edit; host.querySelector('#ed').classList.toggle('on', edit); draw(); };
    host.querySelector('#pr').onclick = () => printSeats();
    const near = (i, j) => { const ri = Math.floor(i / se.cols), ci = i % se.cols, rj = Math.floor(j / se.cols), cj = j % se.cols; return Math.abs(ri - rj) + Math.abs(ci - cj) === 1; };
    host.querySelector('#go').onclick = () => {
      const kids = Class.students().map(s => s.id); const free = []; for (let i = 0; i < se.rows * se.cols; i++) if (!se.off.includes(i)) free.push(i);
      if (kids.length > free.length) { se.rows = Math.ceil((kids.length + se.off.length) / se.cols); return host.querySelector('#go').click(); }
      const prev = {}; (se.map || []).forEach((id, i) => { if (id) prev[id] = i; });
      let best = null, bs = 1e9;
      for (let t = 0; t < 300; t++) {
        const order = shuffle(kids), map = Array(se.rows * se.cols).fill(null); order.forEach((id, k) => map[free[k]] = id);
        let bad = 0; se.sep.forEach(([a, b]) => { const ia = map.indexOf(a), ib = map.indexOf(b); if (ia >= 0 && ib >= 0 && near(ia, ib)) bad += 10; });
        if (se.avoid !== false) order.forEach(id => { if (prev[id] !== undefined && map[prev[id]] === id) bad++; });
        if (bad < bs) { bs = bad; best = map; } if (!bad) break;
      }
      se.map = best; State.save(); Sound.play('drum');
      const cells = host.querySelectorAll('.seat:not(.off) .nm'); const names = Class.students().map(s => s.name); const t0 = performance.now();
      const roll = () => { if (performance.now() - t0 < 1300) { cells.forEach(c => c.textContent = pick(names)); setTimeout(roll, 70); return; } draw(); Sound.play('tada'); Confetti.burst(); Class.log('seats', '자리 바꾸기'); };
      roll();
    };
    function draw() {
      host.querySelector('#rv').textContent = se.rows; host.querySelector('#cv').textContent = se.cols;
      host.querySelector('#hint').textContent = edit ? '사용하지 않을 책상을 누르세요' : se.map ? '두 자리를 차례로 누르면 서로 바뀌어요' : '버튼을 누르면 자리를 정해요';
      const room = host.querySelector('#room'); const t = today();
      const gIdx = {}; (S().groups.list || []).forEach((m, i) => m.forEach(id => gIdx[id] = i));
      const order = []; for (let i = 0; i < se.rows * se.cols; i++) order.push(i); if (view === 'teacher') order.reverse();
      room.style.flexDirection = view === 'teacher' ? 'column-reverse' : 'column';
      room.innerHTML = `<div class="chalkboard">칠 판</div><div class="seats" style="grid-template-columns:repeat(${se.cols},minmax(0,1fr));max-width:${se.cols * 170}px">${order.map(i => {
        const c = view === 'teacher' ? se.cols - 1 - i % se.cols : i % se.cols; const gap = se.pair && c % 2 === 0 && c < se.cols - 1 ? 'gap' : '';
        if (se.off.includes(i)) return `<div class="seat off ${gap}" data-i="${i}"></div>`;
        const id = se.map && se.map[i]; const ab = id && Class.attOf(t, id) === 'absent';
        return `<div class="seat ${gap} ${sel === i ? 'sel' : ''} ${ab ? 'absent' : ''}" data-i="${i}">${id && gIdx[id] !== undefined ? `<span class="g" style="background:${TC[gIdx[id] % TC.length]}">${gIdx[id] + 1}</span>` : ''}<span class="nm">${id ? esc(Class.name(id)) : ''}</span></div>`;
      }).join('')}</div>`;
    }
    host.querySelector('#room').onclick = e => {
      const c = e.target.closest('[data-i]'); if (!c) return; const i = +c.dataset.i;
      if (edit) { se.off.includes(i) ? se.off.splice(se.off.indexOf(i), 1) : se.off.push(i); if (se.map) se.map[i] = null; State.save(true); draw(); return; }
      if (!se.map || se.off.includes(i)) return;
      if (sel === null) { sel = i; Sound.play('click'); } else { if (sel !== i) { const t = se.map[sel]; se.map[sel] = se.map[i]; se.map[i] = t; Sound.play('pop'); State.save(true); } sel = null; }
      draw();
    };
    function printSeats() {
      const t = host.querySelector('#room').innerHTML;
      const w = window.open('', '_blank'); const css = [...document.styleSheets].map(s => { try { return [...s.cssRules].map(r => r.cssText).join('\n'); } catch (e) { return ''; } }).join('\n');
      const html = `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>자리표</title><style>${css}body{background:#fff;padding:24px}</style></head><body><h2 style="text-align:center">${esc(S().cls.name)} 자리표 (${MC.fmtDate(today())})</h2><div class="room">${t}</div><script>setTimeout(()=>{try{print()}catch(e){}},500)<\/script></body></html>`;
      if (w) { w.document.write(html); w.document.close(); } else UI.download('자리표.html', html, 'text/html');
    }
    drawSep(); draw();
  } });

  /* ---------------- 모둠 점수판 ---------------- */
  reg({ id: 'score', name: '모둠 점수판', icon: 'score', color: '#f5b400', mount(host) {
    const st = S(); if (!st.teams.length) st.teams = [1, 2, 3, 4].map(i => ({ name: i + '모둠', score: 0, members: [] }));
    let step = 1; const undo = [];
    host.innerHTML = `<div class="stage" style="justify-content:flex-start"><div class="row" id="bar"></div><div class="groups-out" id="tg" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr))"></div></div>`;
    const bar = host.querySelector('#bar');
    bar.appendChild(UI.seg([1, 2, 5, 10].map(v => ({ value: v, label: '+' + v })), step, v => step = +v));
    bar.insertAdjacentHTML('beforeend', `<button class="btn sm ghost" id="add">${icon('plus')}팀</button><button class="btn sm ghost" id="un">${icon('undo')}되돌리기</button><button class="btn sm ghost" id="rs">${icon('reset')}0점으로</button><button class="btn sm ghost" id="fromg">${icon('groups')}현재 모둠 불러오기</button><button class="btn sm gold" id="fin">${icon('crown')}결과를 매직 점수로</button>`);
    const draw = () => {
      const sorted = st.teams.map(t => t.score).sort((a, b) => b - a); const allZero = st.teams.every(t => !t.score);
      host.querySelector('#tg').innerHTML = st.teams.map((t, i) => { const rk = sorted.indexOf(t.score) + 1; return `<div class="gbox" style="--c:${TC[i % TC.length]};background:var(--desk);box-shadow:var(--shadow),inset 0 0 0 1px var(--line)" data-i="${i}"><div class="hd"><span data-nm>${esc(t.name)}</span>${allZero ? '' : `<span>${rk === 1 ? '👑 ' : ''}${rk}위</span>`}</div><div class="num" style="font-size:clamp(48px,7vw,96px);text-align:center;color:var(--c);cursor:pointer;line-height:1.2" data-p>${t.score}</div><div class="small muted" style="text-align:center;min-height:20px;padding:0 8px">${t.members.length ? esc(t.members.map(Class.name).join(' · ')) : ''}</div><div class="row" style="padding:10px"><button class="btn ghost grow" data-m>−${step}</button><button class="btn grow" style="background:var(--c)" data-p>+${step}</button></div></div>`; }).join('');
    };
    host.querySelector('#tg').onclick = async e => {
      const card = e.target.closest('[data-i]'); if (!card) return; const t = st.teams[+card.dataset.i];
      if (e.target.closest('[data-nm]')) { const v = await UI.prompt('팀 이름', t.name); if (v) { t.name = v.trim().slice(0, 16); State.save(true); draw(); } return; }
      const d = e.target.closest('[data-p]') ? step : e.target.closest('[data-m]') ? -step : 0; if (!d) return;
      undo.push(JSON.stringify(st.teams)); t.score += d; State.save(true); Sound.play(d > 0 ? 'coin' : 'boing'); draw();
    };
    bar.querySelector('#add').onclick = () => { st.teams.push({ name: (st.teams.length + 1) + '모둠', score: 0, members: [] }); State.save(true); draw(); };
    bar.querySelector('#un').onclick = () => { if (!undo.length) return UI.toast('되돌릴 기록이 없어요'); st.teams = JSON.parse(undo.pop()); State.save(true); draw(); };
    bar.querySelector('#rs').onclick = async () => { if (await UI.confirm('점수 초기화', '모든 팀 점수를 0으로 할까요?', '초기화')) { undo.push(JSON.stringify(st.teams)); st.teams.forEach(t => t.score = 0); State.save(true); draw(); } };
    bar.querySelector('#fromg').onclick = () => { if (!st.groups.list.length) return UI.toast('먼저 모둠 나누기를 해 주세요'); st.teams = st.groups.list.map((m, i) => ({ name: (i + 1) + '모둠', score: 0, members: m.slice() })); State.save(true); draw(); };
    bar.querySelector('#fin').onclick = async () => {
      const ranked = st.teams.map(t => t).sort((a, b) => b.score - a.score);
      if (!ranked.some(t => t.members.length)) return UI.toast('팀에 학생이 없어요. "현재 모둠 불러오기"로 모둠을 연결해 주세요.');
      const rw = [3, 2, 1];
      const body = `<div class="col">${ranked.slice(0, 3).map((t, i) => `<div class="list-row"><span style="font-size:22px">${['🥇', '🥈', '🥉'][i]}</span><b class="grow">${esc(t.name)} (${t.score}점)</b><span class="pill gold">구성원 +${rw[i]}</span></div>`).join('')}<p class="small muted">나머지 팀 구성원에게는 참여 점수 +1을 줘요.</p></div>`;
      if (!(await UI.modal({ title: '모둠 결과를 매직 점수로 반영할까요?', body, buttons: [{ label: '취소', cls: 'ghost', value: false }, { label: '반영하기', cls: 'gold', value: true }] }))) return;
      ranked.forEach((t, i) => { if (t.members.length) Class.award(t.members, rw[i] || 1, `모둠 활동 ${i < 3 ? (i + 1) + '위' : '참여'}`, 'group'); });
      Class.log('score', `모둠 점수판 결과 반영 (1위 ${ranked[0].name})`); State.save(); Sound.play('tada'); Confetti.burst(); UI.toast('매직 점수에 반영했어요');
    };
    const key = e => { if (!hotkeyOk(e)) return; const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code || ''); if (m && +m[1] <= st.teams.length) { undo.push(JSON.stringify(st.teams)); st.teams[+m[1] - 1].score += e.shiftKey ? -step : step; State.save(true); Sound.play('coin'); draw(); } };
    document.addEventListener('keydown', key); draw();
    return () => document.removeEventListener('keydown', key);
  } });

  /* ---------------- 소음 측정 + 조용 챌린지 ---------------- */
  reg({ id: 'noise', name: '소음 측정', icon: 'noise', color: '#16a34a', mount(host) {
    let stream = null, raf = 0, ctx = null, thr = 55, quietMs = 0, challenge = 0, endAt = 0, lastT = 0, over = 0;
    host.innerHTML = `<div class="tool-split"><div class="stage"><div class="noise-face" id="fc">🤫</div><div class="noise-meter"><i id="bar" style="width:0"></i><b id="th"></b></div><div class="num" id="lv" style="font-size:28px">-</div><div class="row"><button class="btn lg mint" id="on">${icon('mic')}마이크 켜기</button></div><div id="ch" class="col" style="align-items:center"></div></div>
      <aside class="side"><div><h4>기준 소리 크기</h4><input type="range" id="thr" min="20" max="90" value="${thr}" style="width:100%"></div><div><h4>조용 챌린지</h4><p class="small muted" style="margin:0 0 8px">정한 시간 동안 기준을 80% 넘게 지키면 학급 목표에 +${S().settings.goalBonusQuiet}점!</p><div class="row">${[3, 5, 10].map(m => `<button class="btn sm ghost" data-c="${m}">${m}분 도전</button>`).join('')}</div></div></aside></div>`;
    const thEl = host.querySelector('#th'); const setTh = () => thEl.style.left = thr + '%'; setTh();
    host.querySelector('#thr').oninput = e => { thr = +e.target.value; setTh(); };
    host.querySelector('#on').onclick = async () => {
      if (stream) return stop();
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
      catch (e) { UI.toast('마이크를 쓸 수 없어요. 브라우저 권한을 확인하거나 배포된 주소에서 열어 주세요.', 4000); return; }
      ctx = new (window.AudioContext || window.webkitAudioContext)(); const an = ctx.createAnalyser(); an.fftSize = 1024; ctx.createMediaStreamSource(stream).connect(an); const buf = new Float32Array(an.fftSize);
      host.querySelector('#on').innerHTML = icon('x') + '마이크 끄기'; lastT = performance.now();
      const loop = () => {
        an.getFloatTimeDomainData(buf); const rms = Math.sqrt(sum(Array.from(buf, v => v * v)) / buf.length); const lv = clamp(Math.round((20 * Math.log10(rms + 1e-6) + 70) * 1.25), 0, 100);
        const now = performance.now(), dt = now - lastT; lastT = now;
        const bar = host.querySelector('#bar'); bar.style.width = lv + '%'; bar.style.background = lv > thr ? 'var(--coral)' : lv > thr * .8 ? 'var(--gold)' : 'var(--mint)';
        host.querySelector('#fc').textContent = lv > thr ? '😵' : lv > thr * .8 ? '😐' : '🤫'; host.querySelector('#lv').textContent = lv;
        if (challenge) { if (lv > thr) over += dt; else quietMs += dt; const left = endAt - Date.now(); host.querySelector('#ch').innerHTML = `<b>조용 챌린지 ${fmtMs(Math.max(0, left))}</b><span class="small muted">지킨 비율 ${Math.round(quietMs / Math.max(1, quietMs + over) * 100)}%</span>`; if (left <= 0) finish(); }
        raf = requestAnimationFrame(loop);
      };
      loop();
    };
    host.querySelector('.side').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; if (!stream) return UI.toast('먼저 마이크를 켜 주세요'); challenge = +b.dataset.c; endAt = Date.now() + challenge * 60000; quietMs = over = 0; Sound.play('quiet'); };
    function finish() { const r = quietMs / Math.max(1, quietMs + over); challenge = 0; host.querySelector('#ch').innerHTML = ''; if (r >= .8) { Class.classBonus(+S().settings.goalBonusQuiet || 5, '조용 챌린지 성공'); UI.reveal('조용 챌린지 성공!', `+${S().settings.goalBonusQuiet}점`, { sub: `기준을 ${Math.round(r * 100)}% 지켰어요` }); Sound.play('tada'); } else { UI.toast(`아쉬워요! ${Math.round(r * 100)}% 지켰어요. 다시 도전해 봐요.`, 3500); } }
    function stop() { cancelAnimationFrame(raf); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; if (ctx) ctx.close(); ctx = null; challenge = 0; host.querySelector('#on').innerHTML = icon('mic') + '마이크 켜기'; }
    return stop;
  } });

  /* ---------------- 화면 신호 ---------------- */
  reg({ id: 'signal', name: '화면 신호', icon: 'signal', color: '#ff8a3d', mount(host) {
    const CARDS = [['👀', '집중!', '#17342b', 'dingdong'], ['🤫', '조용히 해요', '#3b82f6', 'quiet'], ['🗣️', '모둠 활동 시간', '#12b886', 'chime'], ['🧹', '정리 시간', '#f59f00', 'chime'], ['✋', '손 들고 말해요', '#8b5cf6', 'pop'], ['🚶', '자리에 앉아요', '#ff5a5f', 'alarm'], ['👏', '박수!', '#e0559b', 'clap'], ['🎉', '잘했어요!', '#16a34a', 'tada']];
    host.innerHTML = `<div class="stage"><div class="groups-out" style="grid-template-columns:repeat(auto-fill,minmax(170px,1fr))">${CARDS.map((c, i) => `<button class="gbox" data-i="${i}" style="border:0;cursor:pointer;background:${c[2]};color:#fff;padding:22px 10px;font-size:20px;font-weight:800;display:flex;flex-direction:column;align-items:center;gap:6px"><span style="font-size:44px">${c[0]}</span>${c[1]}</button>`).join('')}<button class="gbox" id="cu" style="border:2px dashed var(--line);cursor:pointer;padding:22px 10px;font-size:18px;font-weight:800;background:var(--desk)">${icon('edit')}<br>직접 쓰기</button></div><p class="muted small">누르면 화면 가득 크게 띄우고 소리로 알려 줘요.</p></div>`;
    const show = (e, t, c, s) => { Sound.play(s); const back = UI.el(`<div class="reveal-back" style="background:${c}"><div class="signal" style="color:#fff"><div style="font-size:clamp(80px,14vw,180px)">${esc(e)}</div>${esc(t)}</div></div>`); back.onclick = () => back.remove(); document.body.appendChild(back); };
    host.onclick = async ev => { const b = ev.target.closest('[data-i]'); if (b) { const c = CARDS[+b.dataset.i]; return show(...c); } if (ev.target.closest('#cu')) { const v = await UI.prompt('화면에 띄울 말', ''); if (v && v.trim()) show('📢', v.trim(), '#17342b', 'dingdong'); } };
  } });

  /* ---------------- 주사위 ---------------- */
  reg({ id: 'dice', name: '주사위', icon: 'dice', color: '#e0559b', mount(host) {
    let n = 2;
    host.innerHTML = `<div class="stage"><div class="row" id="dc" style="gap:18px;justify-content:center"></div><div class="num" id="tot" style="font-size:28px"></div><div class="row" id="cnt"></div><button class="btn lg" id="go" style="background:#e0559b">${icon('dice')}굴리기</button></div>`;
    host.querySelector('#cnt').appendChild(UI.seg([1, 2, 3, 4].map(v => ({ value: v, label: v + '개' })), n, v => { n = +v; roll(true); }));
    const face = v => `<div style="width:clamp(90px,14vw,150px);aspect-ratio:1;border-radius:24%;background:var(--desk);box-shadow:var(--shadow),inset 0 0 0 2px var(--line);display:grid;place-items:center;font-size:clamp(56px,9vw,96px);font-weight:900">${'⚀⚁⚂⚃⚄⚅'[v - 1]}</div>`;
    function roll(quiet) { const vals = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 6)); if (quiet) { host.querySelector('#dc').innerHTML = vals.map(face).join(''); host.querySelector('#tot').textContent = ''; return; } Sound.play('dice'); let k = 0; const it = setInterval(() => { host.querySelector('#dc').innerHTML = Array.from({ length: n }, () => face(1 + Math.floor(Math.random() * 6))).join(''); if (++k > 8) { clearInterval(it); host.querySelector('#dc').innerHTML = vals.map(face).join(''); host.querySelector('#tot').textContent = n > 1 ? '합계 ' + sum(vals) : ''; } }, 60); }
    host.querySelector('#go').onclick = () => roll();
    const key = e => { if (e.code === 'Space' && hotkeyOk(e)) { e.preventDefault(); roll(); } }; document.addEventListener('keydown', key); roll(true);
    return () => document.removeEventListener('keydown', key);
  } });

  /* ---------------- 판서 ---------------- */
  reg({ id: 'board', name: '판서', icon: 'pen', color: '#17342b', mount(host) {
    let color = '#16201b', w = 4, er = false; const hist = [];
    host.innerHTML = `<div class="col"><div class="row">${['#16201b', '#ff5a5f', '#3b82f6', '#12b886', '#f5b400', '#8b5cf6'].map(c => `<button class="icon-btn" data-c="${c}" style="background:${c};border-radius:50%;width:32px;height:32px;box-shadow:inset 0 0 0 3px var(--desk)"></button>`).join('')}<span id="ws"></span><button class="btn sm ghost" id="er">${icon('eraser')}지우개</button><button class="btn sm ghost" id="un">${icon('undo')}</button><button class="btn sm ghost" id="cl">${icon('trash')}모두 지우기</button></div><canvas class="board-canvas" id="cv"></canvas></div>`;
    host.querySelector('#ws').appendChild(UI.seg([{ value: 3, label: '얇게' }, { value: 7, label: '보통' }, { value: 14, label: '굵게' }], 3, v => w = +v));
    const cv = host.querySelector('#cv'), x = cv.getContext('2d');
    const fit = () => { const img = cv.width ? x.getImageData(0, 0, cv.width, cv.height) : null; const r = cv.getBoundingClientRect(), dpr = devicePixelRatio || 1; cv.width = r.width * dpr; cv.height = r.height * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.lineCap = x.lineJoin = 'round'; if (img) x.putImageData(img, 0, 0); };
    const ro = new ResizeObserver(fit); ro.observe(cv);
    let drawing = false, lx = 0, ly = 0;
    const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.onpointerdown = e => { drawing = true; cv.setPointerCapture(e.pointerId); [lx, ly] = pos(e); hist.push(x.getImageData(0, 0, cv.width, cv.height)); if (hist.length > 30) hist.shift(); };
    cv.onpointermove = e => { if (!drawing) return; const [nx, ny] = pos(e); x.globalCompositeOperation = er ? 'destination-out' : 'source-over'; x.strokeStyle = color; x.lineWidth = er ? w * 4 : w * (e.pressure ? .6 + e.pressure : 1); x.beginPath(); x.moveTo(lx, ly); x.lineTo(nx, ny); x.stroke(); lx = nx; ly = ny; };
    cv.onpointerup = () => drawing = false;
    host.querySelector('.row').addEventListener('click', e => { const c = e.target.closest('[data-c]'); if (c) { color = c.dataset.c; er = false; host.querySelector('#er').classList.remove('on'); } });
    host.querySelector('#er').onclick = () => { er = !er; host.querySelector('#er').classList.toggle('on', er); };
    host.querySelector('#un').onclick = () => { const h = hist.pop(); if (h) x.putImageData(h, 0, 0); };
    host.querySelector('#cl').onclick = () => { hist.push(x.getImageData(0, 0, cv.width, cv.height)); x.clearRect(0, 0, cv.width, cv.height); };
    return () => ro.disconnect();
  } });

  /* ---------------- QR 코드 ---------------- */
  reg({ id: 'qr', name: 'QR 코드', icon: 'qr', color: '#4b5751', mount(host) {
    const apps = S().apps;
    host.innerHTML = `<div class="tool-split"><div class="stage"><div class="qr-box" id="qb"></div><b id="qt" style="font-size:20px;text-align:center;word-break:break-all"></b></div>
      <aside class="side"><label class="field">주소나 글<textarea class="textarea" id="qi" style="min-height:90px" placeholder="https://..."></textarea></label><button class="btn" id="mk">${icon('qr')}QR 만들기</button><div><h4>연결 프로그램 바로 만들기</h4><div class="col" style="gap:6px">${apps.filter(a => /^https?:/.test(a.url)).map(a => `<button class="btn sm ghost" data-u="${esc(a.url)}" style="justify-content:flex-start">${esc(a.icon)} ${esc(a.name)}</button>`).join('')}</div></div></aside></div>`;
    const make = txt => {
      const qb = host.querySelector('#qb'); qb.innerHTML = ''; host.querySelector('#qt').textContent = txt;
      const go = () => { try { new window.QRCode(qb, { text: txt, width: Math.min(360, innerWidth - 120), height: Math.min(360, innerWidth - 120), correctLevel: window.QRCode.CorrectLevel.M }); } catch (e) { qb.textContent = 'QR을 만들지 못했어요.'; } };
      if (window.QRCode) return go();
      const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'; s.onload = go; s.onerror = () => qb.textContent = 'QR 라이브러리를 불러오지 못했어요 (인터넷 연결 확인).'; document.head.appendChild(s);
    };
    host.querySelector('#mk').onclick = () => { const v = host.querySelector('#qi').value.trim(); if (v) make(v); };
    host.querySelector('.side').addEventListener('click', e => { const b = e.target.closest('[data-u]'); if (b) { host.querySelector('#qi').value = b.dataset.u; make(b.dataset.u); } });
    host.querySelector('#qt').textContent = 'QR로 만들 주소를 입력하세요';
  } });
})();
