/* 자료창고 화면 — 목록 · 자료 상세(편집 + 이 자료로 할 수 있는 일 + 연결된 자료) · 지식 지도 */
(function () {
  'use strict';
  const { icon, esc, UI, S, State, Class, ago, uid, today, views, Sound } = MC;
  const Lib = MC.Lib, T = Lib.TYPES, Curri = MC.Curri;

  const chip = c => { const s = Curri.std(c); return `<span class="std-chip" title="${esc(s ? s.t : c)}" data-std="${esc(c)}">${esc(c)}</span>`; };
  const typeBadge = x => `<span class="tbadge" style="--c:${T[x.type].color}">${T[x.type].icon} ${x.type === 'text' && x.body.kind ? Lib.TEXT_KINDS[x.body.kind] || T.text.name : T[x.type].name}</span>`;
  MC.libCard = x => `<button class="lcard" data-lib="${x.id}" style="--c:${T[x.type].color}">
      <div class="row" style="gap:6px">${typeBadge(x)}<span class="grow"></span>${x.fav ? '<span title="즐겨찾기">⭐</span>' : ''}<span class="small muted">${esc(Lib.size(x))}</span></div>
      <b class="lt">${esc(x.title)}</b>
      <span class="lp">${esc(Lib.toText(x, 140).replace(/\n/g, ' · '))}</span>
      <div class="row lm">${x.sub ? `<span class="pill gray">${esc(x.sub)}</span>` : ''}${(x.stds || []).slice(0, 2).map(chip).join('')}${(x.stds || []).length > 2 ? `<span class="small muted">+${x.stds.length - 2}</span>` : ''}<span class="grow"></span><span class="small muted">${esc(Lib.SRC[x.src] || '')} · ${ago(x.upd || x.ts)}</span></div></button>`;

  /* ================= 목록 ================= */
  let filt = { type: '', sub: '', q: '', mode: 'list', tag: '' };
  views.lib = {
    title: p => p ? ((Lib.get(p) || {}).title || '자료') : '자료창고',
    sub: p => p ? '' : '모든 프로그램에서 만든 자료가 쌓이고 서로 연결돼요 — 자료를 누르면 다른 자료·프로그램으로 바로 이어져요',
    nav: 'lib', back: p => p ? 'lib' : '',
    render(root, param, actions) {
      if (param === 'map') { filt.mode = 'map'; param = ''; }
      if (param) return detail(root, param, actions);
      actions.innerHTML = `<button class="btn sm grape" onclick="MC.go('make')">${icon('plus')}자료 만들기</button>`;
      const st = S(), all = Lib.all();
      const subs = [...new Set(all.map(x => x.sub).filter(Boolean))];
      const tags = Object.entries(all.reduce((m, x) => { (x.tags || []).forEach(t => m[t] = (m[t] || 0) + 1); return m; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 14);
      root.innerHTML = `<div class="lib-top"><div class="row grow"><div class="search grow">${icon('search')}<input class="input" id="lq" placeholder="자료 제목·내용·성취기준 코드 검색" value="${esc(filt.q)}"></div></div><div id="lmode"></div></div>
        <div class="lib-layout"><aside class="lib-side card">
          <div class="fh">유형</div><button class="fbtn ${!filt.type ? 'on' : ''}" data-ft="">전체 <span>${all.length}</span></button>
          ${Object.entries(T).map(([k, v]) => { const n = all.filter(x => x.type === k).length; return n ? `<button class="fbtn ${filt.type === k ? 'on' : ''}" data-ft="${k}">${v.icon} ${v.name}<span>${n}</span></button>` : ''; }).join('')}
          ${subs.length ? `<div class="fh">교과</div><button class="fbtn ${!filt.sub ? 'on' : ''}" data-fs="">전체</button>${subs.map(s => `<button class="fbtn ${filt.sub === s ? 'on' : ''}" data-fs="${esc(s)}">${esc(s)}<span>${all.filter(x => x.sub === s).length}</span></button>`).join('')}` : ''}
          ${tags.length ? `<div class="fh">태그</div><div class="chips">${tags.map(([t]) => `<button class="chip ${filt.tag === t ? 'on' : ''}" data-tg="${esc(t)}">#${esc(t)}</button>`).join('')}</div>` : ''}
        </aside><div id="lmain"></div></div>`;
      root.querySelector('#lmode').appendChild(UI.seg([{ value: 'list', label: '목록', icon: 'apps' }, { value: 'map', label: '지식 지도', icon: 'spark' }], filt.mode, v => { filt.mode = v; drawMain(); }));
      let stopMap = null;
      function drawMain() {
        if (stopMap) { stopMap(); stopMap = null; }
        const main = root.querySelector('#lmain');
        const list = Lib.search(filt.q, { type: filt.type, sub: filt.sub, tag: filt.tag }).sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || (b.upd || b.ts) - (a.upd || a.ts));
        if (filt.mode === 'map') { main.innerHTML = '<div class="card kmap-card"><canvas id="kmap"></canvas><div class="kmap-legend" id="kleg"></div><div class="kmap-tip" id="ktip" hidden></div></div>'; stopMap = knowledgeMap(main, list); return; }
        if (!all.length) { main.innerHTML = emptyState(); return; }
        main.innerHTML = list.length ? `<div class="lgrid">${list.map(MC.libCard).join('')}</div>` : '<div class="card empty">찾는 자료가 없어요.</div>';
      }
      root.addEventListener('click', e => {
        const c = e.target.closest('[data-lib]'); if (c) return MC.go('lib-' + c.dataset.lib);
        const ft = e.target.closest('[data-ft]'); if (ft) { filt.type = ft.dataset.ft; return views.lib.render(root, '', actions); }
        const fs = e.target.closest('[data-fs]'); if (fs) { filt.sub = fs.dataset.fs; return views.lib.render(root, '', actions); }
        const tg = e.target.closest('[data-tg]'); if (tg) { filt.tag = filt.tag === tg.dataset.tg ? '' : tg.dataset.tg; return views.lib.render(root, '', actions); }
        const go = e.target.closest('[data-go]'); if (go) MC.go(go.dataset.go);
      });
      let tmr; root.querySelector('#lq').oninput = e => { clearTimeout(tmr); tmr = setTimeout(() => { filt.q = e.target.value; drawMain(); }, 160); };
      drawMain();
      return () => stopMap && stopMap();
    }
  };
  function emptyState() {
    return `<div class="card" style="padding:28px"><h2 style="font-size:20px">${icon('spark')}첫 자료를 만들어 볼까요?</h2><p class="muted">어떤 방법이든 한 번 만들면 퀴즈쇼·ZEP·학습지·키오스크·다른 프로그램에서 바로 다시 쓸 수 있어요.</p>
      <div class="make-grid">${MAKE_WAYS.map(w => `<button class="make-way" data-go="${w[0]}"><span>${w[1]}</span><b>${w[2]}</b><small>${w[3]}</small></button>`).join('')}</div></div>`;
  }
  const MAKE_WAYS = [['make-file', '📥', '엑셀·파일 불러오기', '문제·낱말·차시표가 담긴 엑셀/CSV'], ['make-paste', '📋', '붙여넣기', '한글·워드·웹에서 복사한 문제나 글'], ['make-ai', '✨', 'AI로 만들기', '성취기준·주제만 고르면 문항·자료 생성'], ['make-new', '✍️', '직접 만들기', '빈 퀴즈·낱말 카드·글에서 시작']];
  MC.MAKE_WAYS = MAKE_WAYS;

  /* ================= 상세 ================= */
  function detail(root, id, actions) {
    const x = Lib.get(id);
    if (!x) { root.innerHTML = '<div class="card empty">자료를 찾을 수 없어요. 지워졌을 수 있어요.</div>'; return; }
    actions.innerHTML = `<button class="icon-btn" id="d-fav" title="즐겨찾기">${x.fav ? '⭐' : '☆'}</button><button class="btn sm ghost" id="d-dup">${icon('copy')}복제</button><button class="btn sm ghost" id="d-del">${icon('trash')}삭제</button>`;
    actions.querySelector('#d-fav').onclick = () => { Lib.update(x, { fav: !x.fav }); MC.refresh(); };
    actions.querySelector('#d-dup').onclick = () => { const y = Lib.derive(x, { type: x.type, title: x.title + ' (복사본)', body: JSON.parse(JSON.stringify(x.body)) }); MC.go('lib-' + y.id); };
    actions.querySelector('#d-del').onclick = async () => { if (await UI.confirm('자료 삭제', `'${x.title}'을 지울까요? 이 자료로 만든 다른 자료는 남아요.`, '삭제')) { Lib.remove(x.id); MC.go('lib'); } };
    root.innerHTML = `<div class="ldetail"><div class="lmain col" style="gap:16px">
        <section class="card"><div class="row" style="margin-bottom:10px">${typeBadge(x)}<span class="small muted">${esc(Lib.SRC[x.src] || '')}에서 · ${MC.fmtDate(MC.ymd(x.ts))} 만듦</span><span class="grow"></span><span class="small muted" id="saved"></span></div>
          <input class="input title-input" id="d-title" value="${esc(x.title)}">
          <div class="row" style="margin-top:10px"><label class="field" style="width:130px">교과<input class="input" id="d-sub" list="sublist" value="${esc(x.sub || '')}" placeholder="예: 과학"></label><datalist id="sublist">${MC.Curri.data.subjects.map(s => `<option value="${esc(s.name)}">`).join('')}</datalist>
            <label class="field" style="width:90px">학년<input class="input" id="d-grade" type="number" min="1" max="6" value="${esc(x.grade || '')}"></label>
            <label class="field grow">태그 (쉼표로)<input class="input" id="d-tags" value="${esc((x.tags || []).join(', '))}" placeholder="예: 2단원, 복습"></label></div>
          <div class="std-row"><span class="small muted">성취기준</span>${(x.stds || []).map(c => `<span class="std-chip on" title="${esc(Curri.label(c))}">${esc(c)} <button data-unstd="${esc(c)}" aria-label="빼기">×</button></span>`).join('')}<button class="btn sm ghost" id="d-std">${icon('plus')}연결</button><span id="d-sug"></span></div>
        </section>
        ${x.type === 'text' ? '<section class="card" id="songs" hidden></section>' : ''}
        <section class="card" id="ed"></section>
        ${x.type === 'quiz' ? '<section class="card" id="qres"></section>' : ''}
      </div><aside class="lside col" style="gap:16px">
        <section class="card"><h2>${icon('bolt')}이 자료로 할 수 있는 일</h2><div id="acts"></div></section>
        <section class="card"><h2>${icon('link')}연결된 자료</h2><div id="rel"></div></section>
      </aside></div>`;
    const saved = () => { const s = root.querySelector('#saved'); s.textContent = '저장됨 ✓'; clearTimeout(saved.t); saved.t = setTimeout(() => s.textContent = '', 1400); };
    const meta = () => { Lib.update(x, { title: root.querySelector('#d-title').value.trim() || x.title, sub: root.querySelector('#d-sub').value.trim(), grade: root.querySelector('#d-grade').value, tags: root.querySelector('#d-tags').value.split(',').map(s => s.trim()).filter(Boolean) }); saved(); };
    ['#d-title', '#d-sub', '#d-grade', '#d-tags'].forEach(s => root.querySelector(s).onchange = meta);
    root.querySelector('#d-std').onclick = async () => { const codes = await MC.pickStds(x.stds || [], { text: Lib.toText(x, 1500) + ' ' + x.title, sub: x.sub, grade: x.grade }); if (codes) { Lib.update(x, { stds: codes }); MC.refresh(); } };
    root.querySelectorAll('[data-unstd]').forEach(b => b.onclick = () => { Lib.update(x, { stds: x.stds.filter(c => c !== b.dataset.unstd) }); MC.refresh(); });
    if (!(x.stds || []).length) {
      const sg = Curri.suggest(x.title + ' ' + Lib.toText(x, 2000), { band: x.grade ? Curri.band(+x.grade) : '', subj: (Curri.subjByName(x.sub) || {}).id }, 3);
      if (sg.length) root.querySelector('#d-sug').innerHTML = `<span class="small muted">추천:</span>${sg.map(s => `<button class="std-chip sug" data-addstd="${s.c}" title="${esc(s.t)}">+ ${s.c}</button>`).join('')}`;
      root.querySelectorAll('[data-addstd]').forEach(b => b.onclick = () => { Lib.update(x, { stds: (x.stds || []).concat(b.dataset.addstd) }); MC.refresh(); });
    }
    editor(root.querySelector('#ed'), x, saved);
    if (x.type === 'quiz') quizResults(root.querySelector('#qres'), x);
    drawActs(root.querySelector('#acts'), x);
    const rel = Lib.related(x);
    root.querySelector('#rel').innerHTML = rel.length ? rel.slice(0, 12).map(r => `<button class="rel" data-lib="${r.x.id}"><span>${T[r.x.type].icon}</span><span class="grow"><b>${esc(r.x.title)}</b><small>${esc(r.why)}</small></span></button>`).join('') : `<p class="small muted" style="margin:0">성취기준이나 태그를 연결하면 관련 자료가 여기 모여요. 이 자료로 새 자료를 만들면 '계보'로 이어져요.</p>`;
    root.querySelector('#rel').onclick = e => { const b = e.target.closest('[data-lib]'); if (b) MC.go('lib-' + b.dataset.lib); };
    if (x.type === 'text' && MC.Sorilab) return MC.Sorilab.block(root.querySelector('#songs'), x);
  }

  /* ---------- 유형별 편집기 ---------- */
  function editor(host, x, saved) {
    const b = x.body;
    const commit = () => { x.upd = Date.now(); State.save(true); saved(); };
    if (x.type === 'quiz') {
      const draw = () => {
        host.innerHTML = `<h2>${icon('edit')}문항 <span class="pill gray">${b.items.length}</span><span class="grow"></span><button class="btn sm ghost" id="q-add">${icon('plus')}문항 추가</button><button class="btn sm ghost" id="q-shuf">${icon('shuffle')}보기 섞기</button></h2>
          <div class="qedit">${b.items.map((q, i) => `<div class="qrow" data-i="${i}"><div class="row"><b class="qn">${i + 1}</b><textarea class="textarea q-q" rows="1">${esc(q.q)}</textarea><select class="select q-k" style="width:96px"><option value="mc" ${q.kind === 'mc' ? 'selected' : ''}>객관식</option><option value="ox" ${q.kind === 'ox' ? 'selected' : ''}>OX</option><option value="short" ${q.kind === 'short' ? 'selected' : ''}>단답</option></select><button class="icon-btn q-del" title="문항 삭제">${icon('trash')}</button></div>
            ${q.kind === 'mc' ? `<div class="qch">${q.ch.map((c, k) => `<label class="${q.a === k ? 'ok' : ''}"><input type="radio" name="a${i}" value="${k}" ${q.a === k ? 'checked' : ''} title="정답으로"><span>${'①②③④⑤⑥'[k]}</span><input class="input q-c" data-k="${k}" value="${esc(c)}"></label>`).join('')}${q.ch.length < 6 ? `<button class="btn sm text q-ca">+ 보기</button>` : ''}</div>`
              : q.kind === 'ox' ? `<div class="row qch"><span class="small muted">정답</span>${['O', 'X'].map(v => `<button class="btn sm ${q.a === v ? 'mint' : 'ghost'} q-ox" data-v="${v}">${v}</button>`).join('')}</div>`
              : `<div class="row qch"><span class="small muted">정답</span><input class="input q-a" value="${esc(q.a)}" style="max-width:260px"></div>`}
            <input class="input q-ex" value="${esc(q.ex || '')}" placeholder="해설 (선택)"></div>`).join('') || '<div class="empty">문항이 없어요. [문항 추가]를 눌러 보세요.</div>'}</div>`;
        host.querySelectorAll('.q-q').forEach(t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; });
      };
      draw();
      host.addEventListener('input', e => {
        const r = e.target.closest('.qrow'); if (!r) return; const q = b.items[+r.dataset.i];
        if (e.target.classList.contains('q-q')) { q.q = e.target.value; e.target.style.height = 'auto'; e.target.style.height = e.target.scrollHeight + 'px'; }
        if (e.target.classList.contains('q-c')) q.ch[+e.target.dataset.k] = e.target.value;
        if (e.target.classList.contains('q-a')) q.a = e.target.value;
        if (e.target.classList.contains('q-ex')) q.ex = e.target.value;
        clearTimeout(host._t); host._t = setTimeout(commit, 400);
      });
      host.addEventListener('change', e => {
        const r = e.target.closest('.qrow'); if (!r) return; const q = b.items[+r.dataset.i];
        if (e.target.type === 'radio') { q.a = +e.target.value; commit(); draw(); }
        if (e.target.classList.contains('q-k')) { const k = e.target.value; if (k === 'mc') { q.ch = q.ch.length ? q.ch : [String(q.a || ''), '', '', '']; q.a = 0; } else if (k === 'ox') { q.a = 'O'; q.ch = []; } else { q.a = q.kind === 'mc' ? (q.ch[q.a] || '') : q.a; q.ch = []; } q.kind = k; commit(); draw(); }
      });
      host.addEventListener('click', e => {
        const r = e.target.closest('.qrow');
        if (e.target.closest('#q-add')) { b.items.push({ q: '', kind: 'mc', ch: ['', '', '', ''], a: 0, ex: '' }); commit(); draw(); host.querySelector('.qrow:last-child .q-q').focus(); return; }
        if (e.target.closest('#q-shuf')) { b.items.forEach(q => { if (q.kind !== 'mc') return; const ans = q.ch[q.a]; q.ch = MC.shuffle(q.ch); q.a = q.ch.indexOf(ans); }); commit(); draw(); UI.toast('보기 순서를 섞었어요'); return; }
        if (!r) return; const q = b.items[+r.dataset.i];
        if (e.target.closest('.q-del')) { b.items.splice(+r.dataset.i, 1); commit(); draw(); }
        if (e.target.closest('.q-ca')) { q.ch.push(''); commit(); draw(); }
        const ox = e.target.closest('.q-ox'); if (ox) { q.a = ox.dataset.v; commit(); draw(); }
      });
      return;
    }
    if (x.type === 'words') {
      const draw = () => {
        host.innerHTML = `<h2>${icon('edit')}낱말 카드 <span class="pill gray">${b.items.length}</span><span class="grow"></span><button class="btn sm ghost" id="w-add">${icon('plus')}추가</button></h2>
          <div class="wedit">${b.items.map((w, i) => `<div class="row" data-i="${i}"><input class="input w-t" value="${esc(w.t)}" placeholder="낱말" style="width:32%"><input class="input w-d grow" value="${esc(w.d)}" placeholder="뜻"><button class="icon-btn w-del">${icon('x')}</button></div>`).join('')}</div>`;
      };
      draw();
      host.addEventListener('input', e => { const r = e.target.closest('[data-i]'); if (!r) return; const w = b.items[+r.dataset.i]; if (e.target.classList.contains('w-t')) w.t = e.target.value; else w.d = e.target.value; clearTimeout(host._t); host._t = setTimeout(commit, 400); });
      host.addEventListener('click', e => { if (e.target.closest('#w-add')) { b.items.push({ t: '', d: '' }); commit(); draw(); host.querySelector('.wedit .row:last-child .w-t').focus(); } const d = e.target.closest('.w-del'); if (d) { b.items.splice(+d.closest('[data-i]').dataset.i, 1); commit(); draw(); } });
      return;
    }
    if (x.type === 'prompt') {
      const G = MC_WRITE.GENRES;
      host.innerHTML = `<h2>${icon('edit')}글감</h2><div class="col"><div class="row"><label class="field" style="width:160px">갈래<select class="select" id="p-g">${Object.entries(G).map(([k, v]) => `<option value="${k}" ${b.genre === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></label><label class="field" style="width:140px">권장 글자 수<input class="input" type="number" id="p-m" value="${b.min || 200}"></label></div>
        <label class="field">학생 안내<textarea class="textarea" id="p-d">${esc(b.desc || '')}</textarea></label><label class="field">생각 열기 질문 (한 줄에 하나)<textarea class="textarea" id="p-q">${esc((b.questions || []).join('\n'))}</textarea></label></div>`;
      host.oninput = () => { b.genre = host.querySelector('#p-g').value; b.min = +host.querySelector('#p-m').value || 0; b.desc = host.querySelector('#p-d').value; b.questions = host.querySelector('#p-q').value.split('\n').map(s => s.trim()).filter(Boolean); clearTimeout(host._t); host._t = setTimeout(commit, 400); };
      host.onchange = host.oninput;
      return;
    }
    if (x.type === 'topics') {
      const draw = () => {
        host.innerHTML = `<h2>${icon('edit')}차시·장면 <span class="pill gray">${b.rows.length}</span><span class="grow"></span><button class="btn sm ghost" id="t-add">${icon('plus')}줄 추가</button></h2><div class="tbl-wrap"><table class="tbl"><tr><th>학년</th><th>학기</th><th>교과</th><th>단원</th><th>차시</th><th>장면</th><th></th></tr>
          ${b.rows.map((r, i) => `<tr data-i="${i}">${['g', 'sem', 'subj', 'unit', 'les', 'scene'].map(k => `<td><input class="input sm" data-k="${k}" value="${esc(r[k] == null ? '' : r[k])}"></td>`).join('')}<td><button class="icon-btn t-del">${icon('x')}</button></td></tr>`).join('')}</table></div>`;
      };
      draw();
      host.addEventListener('input', e => { const r = e.target.closest('[data-i]'); if (!r || !e.target.dataset.k) return; b.rows[+r.dataset.i][e.target.dataset.k] = e.target.value; clearTimeout(host._t); host._t = setTimeout(commit, 400); });
      host.addEventListener('click', e => { if (e.target.closest('#t-add')) { const last = b.rows[b.rows.length - 1] || {}; b.rows.push({ g: last.g || x.grade || '', sem: last.sem || '', subj: last.subj || x.sub || '', unit: last.unit || x.title, les: `${b.rows.length + 1}차시`, scene: '' }); commit(); draw(); } const d = e.target.closest('.t-del'); if (d) { b.rows.splice(+d.closest('[data-i]').dataset.i, 1); commit(); draw(); } });
      return;
    }
    if (x.type === 'table') {
      host.innerHTML = `<h2>${icon('apps')}표 <span class="pill gray">${b.rows.length}줄</span></h2><div class="tbl-wrap" style="max-height:420px"><table class="tbl"><tr>${b.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${b.rows.slice(0, 200).map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div><p class="small muted">오른쪽 [표를 다른 자료로]에서 어떤 열이 문제·정답·낱말인지 정하면 퀴즈나 낱말 카드로 바뀌어요.</p>`;
      return;
    }
    if (x.type === 'stdset') {
      host.innerHTML = `<h2>${icon('flag')}성취기준</h2>${(x.stds || []).map(c => { const s = Curri.std(c); return `<div class="list-row"><span class="std-chip on">${esc(c)}</span><span class="grow small">${esc(s ? s.t : '')}</span></div>`; }).join('') || '<p class="muted">위 [연결]로 성취기준을 넣어 주세요.</p>'}`;
      return;
    }
    host.innerHTML = `<h2>${icon('edit')}내용${x.type === 'text' ? `<span class="grow"></span><select class="select" id="t-kind" style="width:150px">${Object.entries(Lib.TEXT_KINDS).map(([k, v]) => `<option value="${k}" ${b.kind === k ? 'selected' : ''}>${v}</option>`).join('')}</select>` : ''}</h2><textarea class="textarea" id="t-text" style="min-height:360px">${esc(b.text || '')}</textarea>`;
    host.querySelector('#t-text').oninput = e => { b.text = e.target.value; clearTimeout(host._t); host._t = setTimeout(commit, 500); };
    const k = host.querySelector('#t-kind'); if (k) k.onchange = () => { b.kind = k.value; commit(); MC.refresh(); };
  }

  /* ---------- 퀴즈 결과 분석 (키오스크·퀴즈쇼 결과가 쌓이면) ---------- */
  function quizResults(host, x) {
    if (MC.QBank) {
      const R = MC.QBank.results(x);
      host.innerHTML = `<h2>${icon('chart')}학생 결과 <span class="small muted">모든 프로그램</span><button class="more" data-go="board-q~${esc(x.id)}">성장 대시보드 →</button></h2>${R.any ? MC.QBank.panel(R) : `<p class="muted small" style="margin:0">아직 푼 기록이 없어요. <b>🚀 모든 프로그램에 출제</b>를 누르면 키오스크·무브런·에듀 게임·구름섬·도트 게임·페르소나 스쿨에서 같은 문제를 풀고, 결과가 여기와 성장 대시보드에 모여요.</p>`}`;
      host.onclick = e => { const g = e.target.closest('[data-go]'); if (g) return MC.go(g.dataset.go); const r = e.target.closest('[data-sid]'); if (r) MC.go('student-' + r.dataset.sid); };
      return;
    }
    const res = (S().quizRes || []).filter(r => r.lib === x.id);
    const mr = x.mr || {}, mrN = Object.values(mr).reduce((a, v) => Math.max(a, v.t || 0), 0);
    const eg = x.eg || {}, egN = Object.values(eg).reduce((a, v) => Math.max(a, v.t || 0), 0);
    if (!res.length && !mrN && !egN) { host.innerHTML = `<h2>${icon('chart')}학생 결과</h2><p class="muted small" style="margin:0">학생 키오스크에서 풀면 문항별 정답률과 학생별 점수가 여기 쌓여요. 많이 틀린 문항으로 보충 자료도 만들 수 있어요.</p>`; return; }
    const its = x.body.items, n = its.length;
    const rate = its.map((q, i) => { const tried = res.filter(r => r.ans && r.ans[i] != null); const m = mr[i] || { t: 0, c: 0 }, g = eg[i] || { t: 0, c: 0 }; const t = tried.length + m.t + g.t; return t ? (tried.filter(r => r.ok && r.ok[i]).length + m.c + g.c) / t : null; });
    const avg = res.length ? Math.round(MC.sum(res.map(r => r.score / r.total)) / res.length * 100) : null;
    const hard = rate.map((r, i) => ({ r, i })).filter(o => o.r != null && o.r < 0.6).sort((a, b) => a.r - b.r);
    host.innerHTML = `<h2>${icon('chart')}학생 결과 ${res.length ? `<span class="pill blue">키오스크 ${res.length}명 · 평균 ${avg}점</span>` : ''}${mrN ? `<span class="pill gold">🕹️ 무브런 ${mrN}번 풀이</span>` : ''}${egN ? `<span class="pill grape">🎮 에듀 게임 ${egN}번 풀이</span>` : ''}</h2>
      <div class="qbars">${rate.map((r, i) => `<div title="${i + 1}번 ${esc(its[i].q)}"><i style="height:${r == null ? 0 : Math.max(6, r * 100)}%;background:${r == null ? 'var(--line)' : r < 0.6 ? 'var(--coral)' : r < 0.8 ? 'var(--gold)' : 'var(--mint)'}"></i><span>${i + 1}</span></div>`).join('')}</div>
      ${hard.length ? `<div class="row" style="margin-top:10px"><span class="small"><b>많이 틀린 문항:</b> ${hard.slice(0, 5).map(o => `${o.i + 1}번(${Math.round(o.r * 100)}%)`).join(', ')}</span><span class="grow"></span><button class="btn sm grape" id="remedial">${icon('spark')}보충 자료 만들기</button></div>` : ''}
      <details style="margin-top:10px"><summary class="small muted">학생별 점수</summary>${res.slice().sort((a, b) => b.ts - a.ts).map(r => `<div class="list-row small"><b>${esc(Class.name(r.sid))}</b><span class="grow"></span><span>${r.score}/${r.total}</span><span class="muted">${ago(r.ts)}</span></div>`).join('')}</details>`;
    const rb = host.querySelector('#remedial');
    if (rb) rb.onclick = async () => {
      const wrong = { ...x, title: x.title + ' — 많이 틀린 문항', body: { items: hard.map(o => its[o.i]) } };
      const r = Lib.RECIPES.find(r => r.id === 'remedial');
      const y = await Lib.runRecipe(r, { src: [wrong], sub: x.sub, grade: x.grade, stds: x.stds, title: x.title + ' 보충 자료' });
      if (y) { y.from = [x.id]; State.save(); MC.go('lib-' + y.id); }
    };
  }

  /* ---------- 할 수 있는 일 ---------- */
  function actionsFor(x) {
    const A = [], add = (g, ic, label, run, cls) => A.push({ g, ic, label, run, cls });
    const t = x.type, b = x.body;
    const hasQuiz = t === 'quiz' && b.items.length;
    if (hasQuiz) {
      if (MC.QBank) add('수업에서 바로', '🚀', '모든 프로그램에 출제 (키오스크·무브런·에듀 게임·구름섬·도트 게임·페르소나)', () => MC.QBank.deploy(x), 'hot');
      add('수업에서 바로', '📺', '퀴즈쇼 (큰 화면)', () => MC.go('quizshow-' + x.id), 'hot');
      add('수업에서 바로', '📱', '학생 키오스크로 풀기', () => assignKiosk(x));
      add('수업에서 바로', '🕹️', '무브런: 몸으로 푸는 퀴즈 (웹캠)', () => MC.openApp('moverun', { lib: x }), 'hot');
      add('수업에서 바로', '🎮', '에듀 게임 스테이션: 게임하며 푸는 퀴즈', () => MC.openApp('edugame', { lib: x }), 'hot');
      add('수업에서 바로', '☁️', '구름섬 지식 탐험대: 3D 섬 수호자 문제로', () => MC.openApp('cloudquest', { lib: x }));
      add('수업에서 바로', '👾', '도트 게임 메이커: 우리 반 게임 속 퀴즈로', () => MC.openApp('dotgame', { lib: x }));
      add('다른 프로그램으로', '🏫', '페르소나 스쿨: 활동 장소 상황 퀴즈로 (내 PC 서버)', () => MC.More ? MC.More.PS.sendQuiz(x) : MC.go('persona'));
      add('수업에서 바로', '🎧', '듣기평가로 읽어 주기', () => voice(x, Lib.Export.voiceScript(x, { answers: false })));
    }
    if (t === 'words') {
      add('수업에서 바로', '🃏', '낱말 카드 넘기기 (큰 화면)', () => MC.go('quizshow-' + x.id + '~cards'), 'hot');
      add('수업에서 바로', '🕹️', '무브런: 뜻 보고 낱말 고르기 (웹캠)', () => MC.openApp('moverun', { lib: x }));
      add('수업에서 바로', '🎮', '에듀 게임 스테이션: 뜻 보고 낱말 고르기', () => MC.openApp('edugame', { lib: x }));
      add('다른 프로그램으로', '🧠', '매직클래스 완전 학습에 넣기', () => MC.openApp('magicclass', { lib: x }));
      add('수업에서 바로', '🎧', '받아쓰기 불러 주기', () => voice(x, Lib.Export.voiceScript(x)));
    }
    if (t === 'prompt') add('수업에서 바로', '🌲', '글쓰기 숲 과제로 내기', () => MC.writeAssign(x), 'hot');
    if (t === 'text') {
      add('수업에서 바로', '🎙️', 'VoiceCanvas로 읽어 주기', () => voice(x, b.text), 'hot');
      add('수업에서 바로', '📺', '큰 화면에 띄우기', () => MC.bigText(x.title, b.text));
    }
    if (t === 'topics' || t === 'lesson') add('다른 프로그램으로', '🎬', '크로마키 교실무대 배경으로', () => MC.openApp('chroma', { lib: x }), t === 'topics' ? 'hot' : '');
    if (t === 'text' && b.kind === 'lyrics') {
      add('다른 프로그램으로', '🎵', '소리랩에서 노래 만들기', () => MC.openApp('sorilab', { lib: x }), 'hot');
      add('다른 프로그램으로', '🎧', '랩 스튜디오로 (가사 복사)', () => { UI.copy(b.text, '가사를 복사했어요'); MC.launchApp('rap', { topic: x.title }); });
    }
    if (hasQuiz) add('다른 프로그램으로', '🗺️', '퀴즈 탐험대로 (문제 복사)', () => { UI.copy(Lib.toText(x), '문제를 복사했어요 — 퀴즈 탐험대에 붙여넣기 하세요'); MC.launchApp('quiz', {}); });
    if (x.src === 'radio' && x.rid != null) add('수업에서 바로', '📻', '고전 라디오로 듣기', () => MC.openApp('radio', { lib: x }), 'hot');
    add('다른 프로그램으로', '🧊', '사진·자막 3D 스튜디오: 제목을 입체 글자로', () => MC.openApp('photo3d', { lib: x }));
    if (t === 'stdset' || (x.stds || []).length) add('다른 프로그램으로', '🧭', '교육과정 나침반 바구니에 담기', () => MC.openApp('compass', { lib: x }));
    add('다른 프로그램으로', '🧠', 'CLASS·OS 세컨드 브레인에 저장', () => MC.openApp('classos', { lib: x }));
    if (hasQuiz) {
      add('파일로 내보내기', '🟣', 'ZEP 골든벨 파일 (CSV)', () => zep(x, 'golden'));
      if (b.items.some(q => q.kind === 'ox')) add('파일로 내보내기', '⭕', 'ZEP OX 퀴즈 파일 (CSV)', () => zep(x, 'ox'));
      if (b.items.some(q => q.kind === 'mc')) add('파일로 내보내기', '🔢', 'ZEP 객관식 파일 (CSV)', () => zep(x, 'mc'));
    }
    if (t === 'words') add('파일로 내보내기', '🟣', 'ZEP 골든벨 파일 (뜻→낱말)', () => zep({ ...x, body: { items: b.items.map(w => ({ q: w.d, kind: 'short', ch: [], a: w.t })) } }, 'golden'));
    if (['quiz', 'words', 'prompt', 'text', 'lesson', 'note'].includes(t)) add('파일로 내보내기', '🖨️', t === 'quiz' ? '학습지 인쇄 (정답지 포함)' : '인쇄 · PDF', () => Lib.Export.print(x));
    if (['quiz', 'words', 'topics', 'table'].includes(t)) add('파일로 내보내기', '📗', '엑셀 파일로', () => { Lib.Export.xlsx(x); Lib.use(x, 'xlsx'); });
    add('파일로 내보내기', '📋', '내용 복사', () => UI.copy(Lib.toText(x), '복사했어요'));
    // 다른 자료로
    if (t === 'words') { add('이걸로 다른 자료 만들기', '❓', '객관식 퀴즈 (낱말→뜻)', () => conv(x, 'quiz', Lib.Convert.wordsToQuiz(b.items), '퀴즈')); add('이걸로 다른 자료 만들기', '❓', '객관식 퀴즈 (뜻→낱말)', () => conv(x, 'quiz', Lib.Convert.wordsToQuiz(b.items, 'term'), '퀴즈 (뜻→낱말)')); add('이걸로 다른 자료 만들기', '✍️', '단답형 퀴즈', () => conv(x, 'quiz', Lib.Convert.wordsToQuiz(b.items, 'short'), '단답 퀴즈')); }
    if (hasQuiz) add('이걸로 다른 자료 만들기', '🔤', '낱말 카드로 (정답·문제)', () => conv(x, 'words', Lib.Convert.quizToWords(b.items), '낱말 카드'));
    if (t === 'table') add('이걸로 다른 자료 만들기', '🔁', '표를 퀴즈·낱말 카드로', () => MC.tableConvert(x), 'hot');
    if (t === 'prompt') add('이걸로 다른 자료 만들기', '🌲', '글쓰기 숲에서 미리보기', () => MC.writeAssign(x));
    const ai = Lib.RECIPES.filter(r => r.out !== t && r.id !== 'remedial');
    ai.forEach(r => add('AI로 이어서 만들기', r.icon, r.name, () => MC.go(`make-ai-${r.id}~${x.id}`)));
    return A;
  }
  function drawActs(host, x) {
    const A = actionsFor(x), groups = [...new Set(A.map(a => a.g))];
    host.innerHTML = groups.map(g => `<div class="agroup"><div class="fh">${esc(g)}${g.startsWith('AI') ? ` <span class="pill ${MC.AI.ready() ? 'grape' : 'gray'}">${MC.AI.ready() ? 'AI 연결됨' : '복사·붙여넣기'}</span>` : ''}</div><div class="abtns ${g.startsWith('AI') ? 'small' : ''}">${A.map((a, i) => a.g === g ? `<button class="abtn ${a.cls || ''}" data-a="${i}"><span>${a.ic}</span>${esc(a.label)}</button>` : '').join('')}</div></div>`).join('');
    host.onclick = e => { const b = e.target.closest('[data-a]'); if (b) A[+b.dataset.a].run(); };
  }
  function conv(x, type, body, suffix) { const y = Lib.derive(x, { type, title: `${x.title} ${suffix}`, body: type === 'quiz' || type === 'words' ? { items: body } : body }); UI.toast(`'${y.title}'을 만들었어요`); Sound.play('pop'); MC.go('lib-' + y.id); }
  function voice(x, text) { Lib.use(x, 'voice'); MC.launchApp('voicecanvas', { text, page: 'quick' }); }
  function zep(x, kind) {
    const r = kind === 'ox' ? Lib.Export.zepOX(x) : kind === 'mc' ? Lib.Export.zepMC(x) : Lib.Export.zepGolden(x);
    if (!r.count) return UI.toast(r.note || '내보낼 문항이 없어요');
    const name = { golden: '골든벨', ox: 'OX퀴즈', mc: '객관식' }[kind];
    const body = UI.el(`<div class="col"><div class="zep-how"><b>ZEP에서 올리는 방법</b><ol><li>아래 [파일 받기]로 CSV 파일을 저장해요.</li><li>ZEP 맵에서 ${name} 미니게임 설정 → <b>파일 업로드</b>를 눌러 저장한 파일을 올려요.</li><li>문제가 잘 들어갔는지 미리보기로 확인해요.</li></ol></div>
      <pre class="ai-prompt" style="max-height:200px">${esc(r.csv.split('\n').slice(0, 8).join('\n'))}${r.count > 8 ? `\n… (모두 ${r.count}문항)` : ''}</pre>
      ${r.note ? `<p class="small" style="color:var(--coral);margin:0">${esc(r.note)}</p>` : ''}<p class="small muted" style="margin:0">문제 안의 쉼표(,)는 ZEP 규칙에 맞게 '，'로 바꿨어요. 파일 형식이 바뀌면 [복사]로 붙여넣기 해 주세요.</p></div>`);
    UI.modal({ title: `ZEP ${name} 파일 · ${r.count}문항`, body, wide: true, buttons: [{ label: '복사', cls: 'ghost', onClick: () => { UI.copy(r.csv); return false; } }, { label: '파일 받기', cls: 'grape', onClick: () => { Lib.Export.csv(`${Lib.fname(x)}_ZEP_${name}.csv`, r.csv); Lib.use(x, 'zep'); } }] });
  }
  function assignKiosk(x) {
    const st = S(); st.kq = st.kq || [];
    const ex = st.kq.find(k => k.lib === x.id && k.on);
    const body = UI.el(`<div class="col"><p class="muted" style="margin:0">학생이 키오스크(교실 태블릿)에서 이름을 누르고 <b>퀴즈 풀기</b>로 풀어요. 결과는 이 자료의 '학생 결과'에 쌓여요.</p>
      <div class="row"><label class="field" style="width:160px">맞힌 문항당 점수<input class="input" type="number" id="kp" min="0" max="5" value="${ex ? ex.pt : 1}"></label><label class="field" style="width:160px">다시 풀기<select class="select" id="kr"><option value="1">허용 (최고 점수만 반영)</option><option value="0" ${ex && !ex.retry ? 'selected' : ''}>한 번만</option></select></label></div></div>`);
    UI.modal({ title: `'${x.title}' 키오스크 퀴즈`, body, buttons: [{ label: '취소', cls: 'ghost' }, ...(ex ? [{ label: '내리기', cls: 'coral', onClick: () => { ex.on = false; State.save(); UI.toast('키오스크에서 내렸어요'); } }] : []), { label: ex ? '저장' : '학생에게 내기', cls: 'blue', onClick: b => { const v = { pt: +b.querySelector('#kp').value || 0, retry: b.querySelector('#kr').value === '1' }; if (ex) Object.assign(ex, v); else st.kq.unshift({ id: uid(), lib: x.id, on: true, ts: Date.now(), ...v }); State.save(); Lib.use(x, 'kiosk'); Class.log('lib', `키오스크 퀴즈 '${x.title}' 출제`); UI.toast('학생 키오스크에 퀴즈를 냈어요'); } }] });
  }
  MC.assignKiosk = assignKiosk;

  /** 표 → 퀴즈/낱말 (열 지정) */
  MC.tableConvert = function (x) {
    const head = x.body.head, opt = head.map((h, i) => `<option value="${i}">${esc(h || (i + 1) + '열')}</option>`).join('');
    const sel = (id, label, none) => `<label class="field grow">${label}<select class="select" id="${id}">${none ? '<option value="">없음</option>' : ''}${opt}</select></label>`;
    const body = UI.el(`<div class="col"><div id="cv-t"></div><div id="cv-q" class="col"><div class="row">${sel('q-q', '문제 열')}${sel('q-a', '정답 열')}${sel('q-e', '해설 열', true)}</div><label class="field">보기 열 (여러 개 선택)<div class="chips" id="q-ch">${head.map((h, i) => `<button class="chip" data-i="${i}">${esc(h || (i + 1) + '열')}</button>`).join('')}</div></label></div><div id="cv-w" class="row" hidden>${sel('w-t', '낱말 열')}${sel('w-d', '뜻 열')}</div></div>`);
    let type = 'quiz'; const chs = new Set();
    body.querySelector('#cv-t').appendChild(UI.seg([{ value: 'quiz', label: '❓ 퀴즈' }, { value: 'words', label: '🔤 낱말 카드' }], type, v => { type = v; body.querySelector('#cv-q').hidden = v !== 'quiz'; body.querySelector('#cv-w').hidden = v !== 'words'; }));
    body.querySelector('#q-a').value = head.length > 1 ? 1 : 0; body.querySelector('#w-d').value = head.length > 1 ? 1 : 0;
    body.querySelector('#q-ch').onclick = e => { const c = e.target.closest('[data-i]'); if (!c) return; chs.has(+c.dataset.i) ? chs.delete(+c.dataset.i) : chs.add(+c.dataset.i); c.classList.toggle('on'); };
    UI.modal({ title: '표를 다른 자료로 바꾸기', body, wide: true, buttons: [{ label: '취소', cls: 'ghost' }, { label: '만들기', onClick: b => {
      const v = id => b.querySelector(id).value === '' ? null : +b.querySelector(id).value;
      const map = type === 'quiz' ? { q: v('#q-q'), a: v('#q-a'), ex: v('#q-e'), ch: [...chs] } : { t: v('#w-t'), d: v('#w-d') };
      const out = Lib.fromRows([head].concat(x.body.rows), type, map, true);
      if (!out.items.length) { UI.toast('만들 수 있는 줄이 없어요'); return false; }
      conv(x, type, out.items, type === 'quiz' ? '퀴즈' : '낱말 카드');
    } }] });
  };

  /* ================= 지식 지도 ================= */
  function knowledgeMap(main, items) {
    const cv = main.querySelector('#kmap'), ctx = cv.getContext('2d'), tip = main.querySelector('#ktip');
    const nodes = [], idx = {}, edges = [];
    const addN = (id, o) => { if (idx[id] != null) return idx[id]; idx[id] = nodes.length; nodes.push(Object.assign({ id, x: Math.random() * 600 - 300, y: Math.random() * 400 - 200, vx: 0, vy: 0, deg: 0 }, o)); return idx[id]; };
    items.forEach(x => addN(x.id, { kind: 'lib', x0: x, label: x.title, color: T[x.type].color, r: 9 }));
    items.forEach(x => {
      (x.from || []).forEach(f => { if (idx[f] != null) edges.push([idx[f], idx[x.id], 'from']); });
      (x.stds || []).forEach(c => { const s = Curri.std(c); const subj = s && Curri.SUBJ[s.s]; const i = addN('S:' + c, { kind: 'std', label: c, full: s ? s.t : c, color: subj ? subj.color : '#94a3b8', r: 6 }); edges.push([idx[x.id], i, 'std']); });
      if (x.sub) { const i = addN('U:' + x.sub, { kind: 'sub', label: x.sub, color: '#17342b', r: 14 }); edges.push([idx[x.id], i, 'sub']); }
    });
    edges.forEach(([a, b]) => { nodes[a].deg++; nodes[b].deg++; });
    nodes.forEach(n => { if (n.kind === 'lib') n.r = 8 + Math.min(8, n.deg * 1.4); if (n.kind === 'std') n.r = 5 + Math.min(6, n.deg); });
    main.querySelector('#kleg').innerHTML = `<span><i style="background:#17342b"></i>교과</span>${Object.entries(T).filter(([k]) => items.some(x => x.type === k)).map(([k, v]) => `<span><i style="background:${v.color}"></i>${v.name}</span>`).join('')}<span><i class="ring"></i>성취기준</span><span class="muted">자료 ${items.length} · 성취기준 ${nodes.filter(n => n.kind === 'std').length} · 연결 ${edges.length}</span>`;
    if (!items.length) { main.querySelector('#kleg').innerHTML += '<span>자료를 만들면 지도가 그려져요</span>'; }
    let W = 0, H = 0, raf = 0, hover = -1, drag = -1, cam = { x: 0, y: 0, k: 1 }, alpha = 1;
    const resize = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
    const ro = new ResizeObserver(resize); ro.observe(cv); resize();
    const dark = matchMedia('(prefers-color-scheme: dark)').matches;
    function step() {
      if (alpha > 0.02) {
        for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j]; let dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy + 0.01; if (d2 > 90000) continue;
          const f = 900 / d2 * alpha; dx *= f; dy *= f; a.vx += dx; a.vy += dy; b.vx -= dx; b.vy -= dy;
        }
        edges.forEach(([i, j, k]) => { const a = nodes[i], b = nodes[j]; const L0 = k === 'sub' ? 110 : k === 'std' ? 60 : 70; const dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1; const f = (d - L0) / d * 0.04 * alpha; a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f; });
        nodes.forEach((n, i) => { if (i === drag) return; n.vx -= n.x * 0.004 * alpha; n.vy -= n.y * 0.004 * alpha; n.x += n.vx; n.y += n.vy; n.vx *= 0.82; n.vy *= 0.82; });
        alpha *= 0.992;
      }
      draw(); raf = requestAnimationFrame(step);
    }
    const sx = n => W / 2 + (n.x + cam.x) * cam.k, sy = n => H / 2 + (n.y + cam.y) * cam.k;
    function draw() {
      ctx.clearRect(0, 0, W, H);
      const hl = hover >= 0 ? new Set([hover, ...edges.filter(e => e[0] === hover || e[1] === hover).flatMap(e => [e[0], e[1]])]) : null;
      edges.forEach(([i, j, k]) => { const a = nodes[i], b = nodes[j]; ctx.strokeStyle = hl && !(hl.has(i) && hl.has(j)) ? (dark ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.04)') : k === 'from' ? 'rgba(139,92,246,.7)' : k === 'std' ? (dark ? 'rgba(147,184,255,.35)' : 'rgba(29,78,216,.25)') : (dark ? 'rgba(255,255,255,.12)' : 'rgba(23,52,43,.14)'); ctx.lineWidth = k === 'from' ? 2 : 1; if (k === 'from') ctx.setLineDash([4, 3]); else ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(sx(a), sy(a)); ctx.lineTo(sx(b), sy(b)); ctx.stroke(); });
      ctx.setLineDash([]);
      nodes.forEach((n, i) => {
        const dim = hl && !hl.has(i); ctx.globalAlpha = dim ? 0.25 : 1;
        ctx.beginPath(); ctx.arc(sx(n), sy(n), n.r * Math.sqrt(cam.k), 0, Math.PI * 2);
        if (n.kind === 'std') { ctx.fillStyle = dark ? '#18201c' : '#fff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = n.color; ctx.stroke(); }
        else { ctx.fillStyle = n.color; ctx.fill(); if (i === hover) { ctx.lineWidth = 3; ctx.strokeStyle = dark ? '#fff' : '#111'; ctx.stroke(); } }
        if (n.kind !== 'std' || i === hover || cam.k > 1.4) { ctx.font = `${n.kind === 'sub' ? 800 : 600} ${n.kind === 'sub' ? 14 : 12}px Pretendard Variable, sans-serif`; ctx.fillStyle = dark ? '#e9efe9' : '#16201b'; ctx.textAlign = 'center'; const t = n.label.length > 16 ? n.label.slice(0, 15) + '…' : n.label; ctx.fillText(t, sx(n), sy(n) + n.r * Math.sqrt(cam.k) + 14); }
        ctx.globalAlpha = 1;
      });
    }
    const pick = e => { const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; let best = -1, bd = 1e9; nodes.forEach((n, i) => { const d = Math.hypot(sx(n) - mx, sy(n) - my); if (d < n.r * Math.sqrt(cam.k) + 6 && d < bd) { bd = d; best = i; } }); return best; };
    let pan = null, moved = false;
    cv.onpointerdown = e => { moved = false; const i = pick(e); if (i >= 0) drag = i; else pan = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = e => {
      if (drag >= 0) { moved = true; const r = cv.getBoundingClientRect(); nodes[drag].x = (e.clientX - r.left - W / 2) / cam.k - cam.x; nodes[drag].y = (e.clientY - r.top - H / 2) / cam.k - cam.y; alpha = Math.max(alpha, 0.3); return; }
      if (pan) { moved = true; cam.x = pan.cx + (e.clientX - pan.x) / cam.k; cam.y = pan.cy + (e.clientY - pan.y) / cam.k; return; }
      hover = pick(e); cv.style.cursor = hover >= 0 ? 'pointer' : 'grab';
      if (hover >= 0) { const n = nodes[hover]; tip.hidden = false; tip.style.left = (e.offsetX + 14) + 'px'; tip.style.top = (e.offsetY + 10) + 'px'; tip.innerHTML = n.kind === 'lib' ? `<b>${esc(n.label)}</b><br><span>${T[n.x0.type].name} · ${esc(Lib.size(n.x0))} · 연결 ${n.deg}</span>` : n.kind === 'std' ? `<b>${esc(n.label)}</b><br><span>${esc(n.full)}</span>` : `<b>${esc(n.label)}</b><br><span>자료 ${n.deg}개</span>`; } else tip.hidden = true;
    };
    cv.onpointerup = e => { if (!moved) { const i = pick(e); if (i >= 0) { const n = nodes[i]; if (n.kind === 'lib') MC.go('lib-' + n.id); else if (n.kind === 'std') MC.go('curri-' + n.label); else { filt.sub = n.label; filt.mode = 'list'; MC.refresh(); } } } drag = -1; pan = null; };
    cv.onwheel = e => { e.preventDefault(); cam.k = MC.clamp(cam.k * (e.deltaY < 0 ? 1.1 : 0.9), 0.3, 3); };
    step();
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }
})();
