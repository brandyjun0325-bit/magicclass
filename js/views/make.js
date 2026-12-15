/* 자료 만들기 — 엑셀·파일 / 붙여넣기 / AI / 직접 만들기 → 자료창고에 저장 → 바로 다음 활용으로 */
(function () {
  'use strict';
  const { icon, esc, UI, S, State, Class, uid, views, Sound } = MC;
  const Lib = MC.Lib, T = Lib.TYPES, Curri = MC.Curri;
  const TYPE_OPTS = [['quiz', '❓ 퀴즈'], ['words', '🔤 낱말 카드'], ['topics', '🎬 차시·장면'], ['roster', '👥 학생 명단'], ['table', '📊 그냥 표로']];
  const COLS = {
    quiz: [['q', '문제'], ['a', '정답'], ['ch', '보기 (여러 개)', 1], ['ex', '해설', 0, 1]],
    words: [['t', '낱말'], ['d', '뜻']],
    topics: [['g', '학년'], ['sem', '학기', 0, 1], ['subj', '교과', 0, 1], ['unit', '단원'], ['les', '차시', 0, 1], ['scene', '장면']],
    roster: [['no', '번호', 0, 1], ['name', '이름']], table: []
  };

  views.make = {
    title: p => ({ file: '엑셀·파일로 만들기', paste: '붙여넣어 만들기', ai: 'AI로 만들기', new: '직접 만들기' })[(p || '').split('-')[0]] || '자료 만들기',
    sub: p => p ? '' : '어떤 방법으로 만들어도 자료창고에 쌓이고, 퀴즈쇼·ZEP·학습지·다른 프로그램에서 바로 쓸 수 있어요',
    nav: 'make', back: p => p ? 'make' : '',
    render(root, param, actions) {
      const [mode, ...rest] = (param || '').split('-'); const arg = rest.join('-');
      if (mode === 'file') return fileFlow(root, null);
      if (mode === 'paste') return pasteFlow(root);
      if (mode === 'ai') return aiFlow(root, arg, actions);
      if (mode === 'new') return newFlow(root, arg);
      hub(root, actions);
    }
  };

  /* ---------- 허브 ---------- */
  function hub(root, actions) {
    const recent = Lib.all().slice().sort((a, b) => (b.upd || b.ts) - (a.upd || a.ts)).slice(0, 6);
    root.innerHTML = `<div class="make-grid big">${MC.MAKE_WAYS.map(w => `<button class="make-way" data-go="${w[0]}"><span>${w[1]}</span><b>${w[2]}</b><small>${w[3]}</small></button>`).join('')}</div>
      <div class="drop-hint card" id="drop">${icon('upload')}<b>여기에 엑셀·CSV·텍스트 파일을 끌어다 놓아도 돼요</b><span class="small muted">문제지·낱말표·차시표·명단을 알아서 알아봐요</span><button class="btn sm mint" id="tpl-q0" style="margin-top:8px">${icon('download')}통합 문제 템플릿 — 한 번 올리면 모든 프로그램에 같은 문제</button></div>
      <section class="card" style="margin-top:16px"><h2>${icon('spark')}AI 레시피 <span class="pill ${MC.AI.ready() ? 'grape' : 'gray'}">${MC.AI.ready() ? MC.AI.label() + ' 연결됨' : '키 없이 복사·붙여넣기로 사용'}</span><span class="grow"></span>${MC.AI.ready() ? '' : `<button class="btn sm ghost" onclick="MC.go('settings-ai')">${icon('bolt')}버튼 한 번으로 만들기 설정</button>`}</h2>
        <div class="recipe-grid">${Lib.RECIPES.filter(r => r.id !== 'remedial').map(r => `<button class="recipe" data-go="make-ai-${r.id}"><span>${r.icon}</span><b>${esc(r.name)}</b><small>${esc(r.desc)}</small></button>`).join('')}</div>
        <div class="fh" style="margin-top:14px">학생 기록으로 (이름은 가려서 보내요)</div>
        <div class="recipe-grid">${Lib.STUDENT_RECIPES.map(r => `<button class="recipe" data-sr="${r.id}"><span>${r.icon}</span><b>${esc(r.name)}</b><small>${esc(r.desc)}</small></button>`).join('')}</div></section>
      ${recent.length ? `<section class="card" style="margin-top:16px"><h2>${icon('clock')}최근 자료 — 이어서 다른 자료 만들기<span class="grow"></span><button class="btn sm text" onclick="MC.go('lib')">자료창고 전체 →</button></h2><div class="lgrid">${recent.map(MC.libCard).join('')}</div></section>` : ''}`;
    root.onclick = e => {
      const g = e.target.closest('[data-go]'); if (g) return MC.go(g.dataset.go);
      const l = e.target.closest('[data-lib]'); if (l) return MC.go('lib-' + l.dataset.lib);
      const sr = e.target.closest('[data-sr]'); if (sr) return studentRecipe(Lib.STUDENT_RECIPES.find(r => r.id === sr.dataset.sr));
    };
    dropZone(root.querySelector('#drop'), f => { MC._pendingFile = f; MC.go('make-file'); });
    const t0 = root.querySelector('#tpl-q0'); if (t0) t0.addEventListener('click', e => { e.stopPropagation(); if (MC.QBank) MC.QBank.template(); }, true);
  }
  function dropZone(el, onFile) {
    if (!el) return;
    el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('over'); });
    el.addEventListener('dragleave', () => el.classList.remove('over'));
    el.addEventListener('drop', e => { e.preventDefault(); el.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) onFile(f); });
    el.addEventListener('click', async () => { const f = await UI.pickFile('.xlsx,.xls,.xlsm,.ods,.csv,.tsv,.txt,.md,.json'); if (f) onFile(f); });
  }

  /* ---------- 표 → 자료 (파일·붙여넣기 공용) ---------- */
  function fileFlow(root, preset) {
    root.innerHTML = `<div class="steps-bar"><span class="on">1 파일 고르기</span><span>2 무엇인지 확인</span><span>3 저장하고 바로 쓰기</span></div>
      <div class="drop-hint card big" id="drop">${icon('upload')}<b>엑셀·CSV 파일을 끌어다 놓거나 눌러서 고르세요</b><span class="small muted">xlsx · xls · csv · tsv · txt — 첫 줄에 '문제/정답/보기1…', '낱말/뜻', '학년/단원/차시' 같은 머리글이 있으면 더 정확해요</span>
        <div class="row" style="margin-top:10px;justify-content:center"><button class="btn sm mint" id="tpl-q">${icon('download')}통합 문제 템플릿 (모든 프로그램 공용)</button><button class="btn sm ghost" id="tpl-w">${icon('download')}낱말 엑셀 양식</button><button class="btn sm ghost" id="tpl-t">${icon('download')}차시표 양식</button></div></div><div id="flow"></div>`;
    const flow = root.querySelector('#flow');
    root.querySelector('#tpl-q').onclick = e => { e.stopPropagation(); if (MC.QBank) MC.QBank.template(); };
    root.querySelector('#tpl-w').onclick = e => { e.stopPropagation(); template('낱말 양식', [['낱말', '뜻'], ['광합성', '식물이 빛으로 양분을 만드는 일'], ['증발', '액체가 기체로 바뀌는 현상']]); };
    root.querySelector('#tpl-t').onclick = e => { e.stopPropagation(); template('차시표 양식', [['학년', '학기', '교과', '단원', '차시', '장면'], [4, 1, '과학', '식물의 한살이', '1차시', '씨앗 관찰 교실'], [4, 1, '과학', '식물의 한살이', '2차시', '강낭콩 텃밭']]); };
    const go = async f => {
      flow.innerHTML = '<div class="card empty">읽는 중…</div>';
      try {
        const r = await Lib.readFile(f);
        root.querySelector('#drop').classList.add('small');
        if (r.json) return importJson(flow, r);
        if (!r.sheets.length && r.text) return textResult(flow, r.text, f.name.replace(/\.[^.]+$/, ''), 'excel');
        if (!r.sheets.length) { flow.innerHTML = '<div class="card empty">파일에서 내용을 찾지 못했어요.</div>'; return; }
        tableFlow(flow, r.sheets, f.name.replace(/\.[^.]+$/, ''), 'excel');
      } catch (e) { flow.innerHTML = `<div class="card empty">파일을 읽지 못했어요: ${esc(e.message)}</div>`; }
    };
    dropZone(root.querySelector('#drop'), go);
    const pf = preset || MC._pendingFile; MC._pendingFile = null;
    if (pf) go(pf);
  }
  function template(name, rows) { const x = { title: name, type: 'table', body: { head: rows[0], rows: rows.slice(1) } }; Lib.Export.xlsx(x); }

  function tableFlow(flow, sheets, baseName, src) {
    let si = 0;
    const draw = () => {
      const sh = sheets[si], rows = sh.rows, det = Lib.detect(rows);
      let type = det.type, map = JSON.parse(JSON.stringify(det.map || {})), hasHead = det.hasHead;
      if (!map.ch) map.ch = [];
      flow.innerHTML = `${sheets.length > 1 ? `<div class="row" style="margin:12px 0"><span class="small muted">시트</span><div id="sheets"></div><span class="grow"></span><button class="btn sm ghost" id="all">${icon('download')}모든 시트를 각각 저장 (${sheets.length})</button></div>` : ''}
        <div class="make2"><section class="card"><h2>${icon('search')}이렇게 알아봤어요 <span class="pill blue">${esc(det.why)}</span></h2>
          <div class="row" style="margin-bottom:10px"><span class="small muted">무엇으로 만들까요?</span><div id="tsel"></div></div>
          <label class="switch" style="margin-bottom:10px"><input type="checkbox" id="hh" ${hasHead ? 'checked' : ''}><span class="track"></span><span>첫 줄은 머리글(제목 줄)이에요</span></label>
          <div id="cols"></div><div class="tbl-wrap" id="prev" style="max-height:340px;margin-top:10px"></div></section>
        <section class="card"><h2>${icon('check')}미리보기 <span class="pill gray" id="cnt"></span></h2><div id="out" class="mk-out"></div>
          <div class="col" style="margin-top:12px;gap:10px" id="metaf"></div></section></div>`;
      if (sheets.length > 1) {
        flow.querySelector('#sheets').appendChild(UI.seg(sheets.map((s, i) => ({ value: i, label: s.name })), si, v => { si = +v; draw(); }));
        flow.querySelector('#all').onclick = () => { let n = 0; sheets.forEach(s => { const d = Lib.detect(s.rows); if (d.type === 'roster') return; const body = Lib.fromRows(s.rows, d.type, d.map, d.hasHead); if (save({ type: d.type, body, title: `${baseName} - ${s.name}`, src }, true)) n++; }); UI.toast(`${n}개 자료로 저장했어요`); MC.go('lib'); };
      }
      const meta = metaFields(flow.querySelector('#metaf'), baseName + (sheets.length > 1 ? ' - ' + sh.name : ''));
      flow.querySelector('#tsel').appendChild(UI.seg(TYPE_OPTS.map(([v, l]) => ({ value: v, label: l })), type, v => { type = v; if (v !== det.type) map = guessMap(rows, v, hasHead); else map = JSON.parse(JSON.stringify(det.map)); if (!map.ch) map.ch = []; cols(); out(); }));
      flow.querySelector('#hh').onchange = e => { hasHead = e.target.checked; cols(); out(); };
      const head = () => hasHead ? rows[0] : rows[0].map((_, i) => `${i + 1}열`);
      function cols() {
        const box = flow.querySelector('#cols'), h = head();
        box.innerHTML = COLS[type].length ? `<div class="colmap">${COLS[type].map(([k, label, multi, opt]) => multi ? `<label class="field">${label}<div class="chips">${h.map((x, i) => `<button class="chip ${map.ch.includes(i) ? 'on' : ''}" data-ch="${i}">${esc(x || i + 1 + '열')}</button>`).join('')}</div></label>`
          : `<label class="field">${label}<select class="select" data-k="${k}">${opt ? '<option value="">없음</option>' : ''}${h.map((x, i) => `<option value="${i}" ${map[k] === i ? 'selected' : ''}>${esc(x || i + 1 + '열')}</option>`).join('')}</select></label>`).join('')}</div>` : '<p class="small muted" style="margin:0">표 그대로 저장해요. 나중에 자료 화면에서 열을 정해 퀴즈·낱말로 바꿀 수 있어요.</p>';
        box.onchange = e => { const k = e.target.dataset.k; if (k) { map[k] = e.target.value === '' ? null : +e.target.value; out(); } };
        box.onclick = e => { const c = e.target.closest('[data-ch]'); if (!c) return; const i = +c.dataset.ch; map.ch = map.ch.includes(i) ? map.ch.filter(x => x !== i) : map.ch.concat(i).sort((a, b) => a - b); c.classList.toggle('on'); out(); };
        flow.querySelector('#prev').innerHTML = `<table class="tbl">${rows.slice(0, 8).map((r, ri) => `<tr class="${ri === 0 && hasHead ? 'hd' : ''}">${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>${rows.length > 8 ? `<p class="small muted">… 모두 ${rows.length}줄</p>` : ''}`;
      }
      let body = null;
      function out() {
        body = type === 'table' ? Lib.fromRows(rows, 'table', {}, hasHead) : Lib.fromRows(rows, type, map, hasHead);
        flow.querySelector('#cnt').textContent = Lib.size({ type: type === 'roster' ? 'words' : type, body }).replace('개', type === 'roster' ? '명' : '개');
        flow.querySelector('#out').innerHTML = previewBody(type, body);
      }
      cols(); out();
      const act = UI.el(`<div class="row"><span class="grow"></span><button class="btn lg grape" id="save">${icon('check')}저장하고 바로 쓰기</button></div>`);
      flow.querySelector('#metaf').appendChild(act);
      act.querySelector('#save').onclick = () => {
        if (type === 'roster') return importRoster(body.items);
        const x = save({ type, body, title: meta().title, sub: meta().sub, grade: meta().grade, stds: meta().stds, src });
        if (x) nextSteps(flow, x);
      };
    };
    draw();
  }
  function guessMap(rows, type, hasHead) {
    const m = Lib.headerMap(hasHead ? rows[0] : []), w = rows[0].length; m.ch = m.ch || [];
    if (type === 'quiz') { if (m.q == null) m.q = 0; if (m.a == null) m.a = Math.min(1, w - 1); }
    if (type === 'words') { if (m.t == null) m.t = 0; if (m.d == null) m.d = Math.min(1, w - 1); }
    if (type === 'topics') { ['g', 'sem', 'subj', 'unit', 'les', 'scene'].forEach((k, i) => { if (m[k] == null && i < w) m[k] = i; }); }
    if (type === 'roster') { if (m.name == null) m.name = w > 1 ? 1 : 0; }
    return m;
  }
  function previewBody(type, body) {
    if (type === 'quiz') return body.items.length ? body.items.slice(0, 6).map((q, i) => `<div class="pq"><b>${i + 1}. ${esc(q.q)}</b>${q.kind === 'mc' ? `<div class="small">${q.ch.map((c, k) => `<span class="${k === q.a ? 'ans' : ''}">${'①②③④⑤⑥'[k]} ${esc(c)}</span>`).join(' ')}</div>` : `<div class="small"><span class="ans">${q.kind === 'ox' ? 'OX · ' : '단답 · '}정답 ${esc(q.a)}</span></div>`}</div>`).join('') + (body.items.length > 6 ? `<p class="small muted">… 외 ${body.items.length - 6}문항</p>` : '') : '<div class="empty">문제 열·정답 열을 골라 주세요</div>';
    if (type === 'words') return body.items.slice(0, 10).map(w => `<div class="list-row small"><b>${esc(w.t)}</b><span class="grow muted">${esc(w.d)}</span></div>`).join('') || '<div class="empty">낱말 열을 골라 주세요</div>';
    if (type === 'topics') return body.rows.slice(0, 8).map(r => `<div class="list-row small"><span class="pill gray">${esc(r.les || '')}</span><b>${esc(r.unit)}</b><span class="grow muted">${esc(r.scene)}</span></div>`).join('') || '<div class="empty">단원·장면 열을 골라 주세요</div>';
    if (type === 'roster') return `<div class="chips">${body.items.map(s => `<span class="chip">${s.no}. ${esc(s.name)}</span>`).join('')}</div>`;
    return `<p class="small muted">${body.rows.length}줄 · ${body.head.length}열 표</p>`;
  }
  function metaFields(host, title) {
    const g = S().cls.grade || '';
    host.innerHTML = `<label class="field">자료 이름<input class="input" id="m-t" value="${esc(title)}"></label>
      <div class="row"><label class="field grow">교과<input class="input" id="m-s" list="m-sl" placeholder="예: 과학"></label><datalist id="m-sl">${Curri.data.subjects.map(s => `<option value="${esc(s.name)}">`).join('')}</datalist><label class="field" style="width:90px">학년<input class="input" type="number" min="1" max="6" id="m-g" value="${esc(g)}"></label></div>
      <div class="row"><span class="small muted">성취기준</span><span id="m-std" class="chips"></span><button class="btn sm ghost" id="m-pick">${icon('plus')}연결 (선택)</button></div>`;
    const sub = Curri.subjByName(title); if (sub) host.querySelector('#m-s').value = sub.name;
    let stds = [];
    const drawStd = () => host.querySelector('#m-std').innerHTML = stds.map(c => `<span class="std-chip on">${esc(c)}</span>`).join('');
    host.querySelector('#m-pick').onclick = async () => { const c = await MC.pickStds(stds, { text: host.querySelector('#m-t').value, sub: host.querySelector('#m-s').value, grade: host.querySelector('#m-g').value }); if (c) { stds = c; drawStd(); } };
    return () => ({ title: host.querySelector('#m-t').value.trim() || title, sub: host.querySelector('#m-s').value.trim(), grade: host.querySelector('#m-g').value, stds });
  }
  function save(it, silent) {
    const b = it.body;
    if ((it.type === 'quiz' || it.type === 'words') && !b.items.length) { UI.toast('저장할 내용이 없어요'); return null; }
    if (it.type === 'topics' && !b.rows.length) { UI.toast('저장할 줄이 없어요'); return null; }
    const x = Lib.add(Object.assign({ tags: [] }, it), { silent });
    if (!silent) Sound.play('pop');
    return x;
  }
  async function importRoster(items) {
    if (!items.length) return UI.toast('이름을 찾지 못했어요');
    const st = S(), has = st.students.length;
    const r = await UI.modal({ title: `학생 ${items.length}명 명단`, sub: has ? `지금 우리 반에 ${has}명이 있어요. 어떻게 할까요?` : '우리 반 명단으로 넣을까요?', body: `<div class="chips">${items.map(s => `<span class="chip">${s.no}. ${esc(s.name)}</span>`).join('')}</div>`, wide: true, buttons: [{ label: '취소', cls: 'ghost', value: null }, ...(has ? [{ label: '없는 학생만 추가', cls: 'ghost', value: 'add' }] : []), { label: has ? '명단 바꾸기 (기록 유지)' : '넣기', value: 'replace' }] });
    if (!r) return;
    items.forEach(s => {
      const ex = st.students.find(x => x.name === s.name) || (r === 'replace' && st.students.find(x => x.no === s.no));
      if (ex) { if (r === 'replace') { ex.no = s.no; ex.name = s.name; } }
      else st.students.push({ id: uid(), no: s.no, name: s.name, memo: '' });
    });
    State.save(); UI.toast('명단을 반영했어요'); MC.go('class');
  }
  function importJson(flow, r) {
    const j = r.json;
    const items = Array.isArray(j) ? j : (j.lib || j.items || []);
    if (j && j.v && j.students) { flow.innerHTML = '<div class="card empty">학급 백업 파일이에요. 설정 → 데이터에서 불러오세요.</div>'; return; }
    const ok = items.filter(x => x && x.type && T[x.type] && x.body);
    if (!ok.length) { flow.innerHTML = '<div class="card empty">자료창고 형식의 JSON이 아니에요.</div>'; return; }
    ok.forEach(x => Lib.add(Object.assign({}, x, { id: undefined, src: x.src || 'excel' }), { silent: true }));
    State.save(); UI.toast(`${ok.length}개 자료를 들여왔어요`); MC.go('lib');
  }

  /* ---------- 저장 후: 바로 다음 활용 ---------- */
  function nextSteps(host, x) {
    const quiz = x.type === 'quiz', words = x.type === 'words';
    const A = [
      quiz && ['🟣', 'ZEP 골든벨 파일 받기', () => { const r = Lib.Export.zepGolden(x); Lib.Export.csv(`${Lib.fname(x)}_ZEP_골든벨.csv`, r.csv); Lib.use(x, 'zep'); UI.toast(`ZEP 골든벨 ${r.count}문항 파일을 받았어요`); }],
      quiz && x.body.items.some(q => q.kind === 'ox') && ['⭕', 'ZEP OX 파일 받기', () => { const r = Lib.Export.zepOX(x); Lib.Export.csv(`${Lib.fname(x)}_ZEP_OX.csv`, r.csv); Lib.use(x, 'zep'); }],
      quiz && x.body.items.some(q => q.kind === 'mc') && ['🔢', 'ZEP 객관식 파일 받기', () => { const r = Lib.Export.zepMC(x); Lib.Export.csv(`${Lib.fname(x)}_ZEP_객관식.csv`, r.csv); Lib.use(x, 'zep'); }],
      quiz && ['📺', '퀴즈쇼로 바로 풀기', () => MC.go('quizshow-' + x.id)],
      quiz && ['📱', '학생 키오스크에 내기', () => MC.assignKiosk(x)],
      (quiz || words) && ['🖨️', '학습지 인쇄', () => Lib.Export.print(x)],
      words && ['🃏', '낱말 카드 넘기기', () => MC.go('quizshow-' + x.id + '~cards')],
      words && ['❓', '퀴즈로 바꾸기', () => { const y = Lib.derive(x, { type: 'quiz', title: x.title + ' 퀴즈', body: { items: Lib.Convert.wordsToQuiz(x.body.items) } }); MC.go('lib-' + y.id); }],
      x.type === 'topics' && ['🎬', '크로마키 교실무대로 보내기', () => MC.openApp('chroma', { lib: x })],
      ['📂', '자료 열어 고치기 · 다른 활용', () => MC.go('lib-' + x.id)]
    ].filter(Boolean);
    host.innerHTML = `<section class="card next-card"><div class="done-mark">✓</div><h2 style="justify-content:center">'${esc(x.title)}' 저장 완료 <span class="pill gray">${esc(Lib.size(x))}</span></h2><p class="muted" style="text-align:center;margin-top:0">자료창고에 들어갔어요. 바로 이어서 써 보세요.</p>
      <div class="abtns center">${A.map((a, i) => `<button class="abtn ${i === 0 ? 'hot' : ''}" data-i="${i}"><span>${a[0]}</span>${esc(a[1])}</button>`).join('')}</div></section>`;
    host.onclick = e => { const b = e.target.closest('[data-i]'); if (b) A[+b.dataset.i][2](); };
    host.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  MC.nextSteps = nextSteps;

  /* ---------- 붙여넣기 ---------- */
  function pasteFlow(root) {
    root.innerHTML = `<div class="make2"><section class="card"><h2>${icon('copy')}여기에 붙여넣으세요</h2><p class="small muted" style="margin-top:0">한글·워드 문제지, 엑셀에서 복사한 칸, '낱말 | 뜻' 목록, 읽기 지문, AI가 만든 답 — 무엇이든 알아서 정리해요.</p>
      <textarea class="textarea" id="pt" style="min-height:380px" placeholder="1. 식물이 양분을 만드는 곳은?\n① 뿌리 ② 잎 ③ 줄기 ④ 꽃\n정답: ②\n\n2. 물은 0℃에서 언다.\n정답: O"></textarea></section><div id="flow"><section class="card empty">왼쪽에 붙여넣으면 무엇인지 알아보고 미리 보여 드려요.</section></div></div>`;
    const flow = root.querySelector('#flow'); let tmr;
    root.querySelector('#pt').oninput = e => { clearTimeout(tmr); tmr = setTimeout(() => analyze(e.target.value), 300); };
    function analyze(t) {
      if (!t.trim()) { flow.innerHTML = '<section class="card empty">왼쪽에 붙여넣어 주세요.</section>'; return; }
      const r = Lib.sniff(t), guessTitle = (t.trim().split('\n')[0] || '').replace(/^\d+[.)]\s*/, '').slice(0, 30);
      if (r.type === 'rows') { const ff = UI.el('<div></div>'); flow.innerHTML = ''; flow.appendChild(ff); return tableFlow(ff, [{ name: '붙여넣기', rows: r.rows }], '붙여넣은 표', 'paste'); }
      if (r.type === 'quiz' || r.type === 'words') return itemsResult(flow, r.type, r.items, t);
      textResult(flow, t, guessTitle, 'paste');
    }
    function itemsResult(flow, type, items, raw) {
      flow.innerHTML = `<section class="card"><h2>${icon('search')}${type === 'quiz' ? `퀴즈 ${items.length}문항` : `낱말 ${items.length}개`}로 알아봤어요<span class="grow"></span><button class="btn sm text" id="astext">글로 저장할래요</button></h2><div class="mk-out">${previewBody(type, { items })}</div><div class="col" id="metaf" style="margin-top:12px;gap:10px"></div></section>`;
      const meta = metaFields(flow.querySelector('#metaf'), type === 'quiz' ? '붙여넣은 퀴즈' : '낱말 카드');
      const act = UI.el(`<div class="row"><span class="grow"></span><button class="btn lg grape">${icon('check')}저장하고 바로 쓰기</button></div>`); flow.querySelector('#metaf').appendChild(act);
      act.querySelector('button').onclick = () => { const m = meta(); const x = save({ type, body: { items }, ...m, src: 'paste' }); if (x) nextSteps(flow, x); };
      flow.querySelector('#astext').onclick = () => textResult(flow, raw, (raw.split('\n')[0] || '').slice(0, 30), 'paste');
    }
  }
  function textResult(flow, text, title, src) {
    flow.innerHTML = `<section class="card"><h2>${icon('note')}글 자료로 저장해요</h2><div class="row" style="margin-bottom:10px"><span class="small muted">어떤 글인가요?</span><div id="kind"></div></div>
      <div class="ptext">${esc(text.slice(0, 1200))}${text.length > 1200 ? '…' : ''}</div><div class="col" id="metaf" style="margin-top:12px;gap:10px"></div></section>`;
    const KIND = [['reading', '📄 읽기 자료'], ['script', '🎭 대본'], ['lyrics', '🎵 가사'], ['worksheet', '📝 활동지'], ['letter', '✉️ 안내문'], ['note', '🗒️ 메모'], ['prompt', '✏️ 글감']];
    let kind = /^[^\n:]{1,8}:\s/m.test(text) && (text.match(/^[^\n:]{1,8}:\s/gm) || []).length >= 3 ? 'script' : /\[(verse|chorus|후렴)/i.test(text) ? 'lyrics' : 'reading';
    flow.querySelector('#kind').appendChild(UI.seg(KIND.map(([v, l]) => ({ value: v, label: l })), kind, v => kind = v));
    const meta = metaFields(flow.querySelector('#metaf'), title || '붙여넣은 글');
    const act = UI.el(`<div class="row"><span class="grow"></span><button class="btn lg grape">${icon('check')}저장</button></div>`); flow.querySelector('#metaf').appendChild(act);
    act.querySelector('button').onclick = () => {
      const m = meta();
      const it = kind === 'note' ? { type: 'note', body: { text } } : kind === 'prompt' ? { type: 'prompt', body: { genre: 'free', desc: text.trim().slice(0, 400), questions: [], min: 200 } } : { type: 'text', body: { text, kind } };
      const x = save({ ...it, ...m, src }); if (x) MC.go('lib-' + x.id);
    };
  }

  /* ---------- AI 레시피 ---------- */
  function aiFlow(root, arg, actions) {
    const [rid, srcId] = (arg || '').split('~');
    let r = Lib.RECIPES.find(x => x.id === rid) || Lib.RECIPES[0];
    const st = S();
    const preTopic = srcId && srcId.startsWith('topic:') ? decodeURIComponent(srcId.slice(6)).split('|') : null;
    const preStd = srcId && srcId.startsWith('std:') ? decodeURIComponent(srcId.slice(4)).split(',').filter(c => Curri.std(c)) : [];
    const src = srcId && !preStd.length && !preTopic ? [Lib.get(srcId)].filter(Boolean) : [];
    const per = Class.period().find(p => p.now) || {};
    const ctx = { grade: (src[0] && src[0].grade) || st.cls.grade || '', sub: (src[0] && src[0].sub) || per.subj || '', topic: (src[0] && (src[0].unit || src[0].title)) || per.topic || '', stds: src[0] ? (src[0].stds || []).slice() : preStd, src: src.slice(), extra: '' };
    if (preTopic) { ctx.sub = preTopic[0] || ctx.sub; ctx.topic = preTopic[1] || ''; }
    if (preStd.length) { const s0 = Curri.std(preStd[0]); ctx.grade = ctx.grade && Curri.band(+ctx.grade) === s0.b ? ctx.grade : s0.b; ctx.sub = (Curri.SUBJ[s0.s] || {}).name || ctx.sub; ctx.topic = Curri.area(s0) || ctx.topic; }
    const opts = Object.assign({}, r.opts);
    actions.innerHTML = `<span class="pill ${MC.AI.ready() ? 'grape' : 'gray'}">${MC.AI.ready() ? '✨ ' + MC.AI.label() : '복사·붙여넣기 방식'}</span><button class="btn sm ghost" onclick="MC.go('settings-ai')">${icon('gear')}AI 설정</button>`;
    root.innerHTML = `<div class="make2 ai-make"><section class="card"><h2>${icon('spark')}무엇을 만들까요?</h2><div class="recipe-grid sm" id="rs"></div></section>
      <section class="card"><h2>${icon('edit')}재료</h2><div class="col" style="gap:12px">
        <div class="row"><label class="field" style="width:90px">학년<input class="input" type="number" min="1" max="6" id="c-g" value="${esc(ctx.grade)}"></label><label class="field grow">교과<input class="input" id="c-s" list="c-sl" value="${esc(ctx.sub)}"></label><datalist id="c-sl">${Curri.data.subjects.map(s => `<option value="${esc(s.name)}">`).join('')}</datalist></label></div>
        <label class="field">주제·단원<input class="input" id="c-t" value="${esc(ctx.topic)}" placeholder="예: 식물의 한살이, 분수의 덧셈"></label>
        <div class="field"><span>성취기준 <span class="muted">(고르면 더 정확해요)</span></span><div class="row"><span id="c-std" class="chips grow"></span><button class="btn sm ghost" id="c-pick">${icon('flag')}고르기</button></div></div>
        <div class="field"><span>재료로 쓸 자료 <span class="muted">(자료창고에서)</span></span><div class="row"><span id="c-src" class="chips grow"></span><button class="btn sm ghost" id="c-lib">${icon('plus')}자료 고르기</button></div></div>
        <div id="c-opt"></div>
        <label class="field">더 바라는 점 <span class="muted">(선택)</span><input class="input" id="c-x" placeholder="예: 우리 반은 독서를 좋아해요 / 실생활 예시를 많이"></label>
        <button class="btn lg grape" id="run">${icon('spark')}<span id="run-l"></span></button>
        <p class="small muted" id="howto" style="margin:0"></p></div></section></div>`;
    const drawR = () => { root.querySelector('#rs').innerHTML = Lib.RECIPES.filter(x => x.id !== 'remedial').map(x => `<button class="recipe ${x === r ? 'on' : ''}" data-r="${x.id}"><span>${x.icon}</span><b>${esc(x.name)}</b><small>${esc(x.desc)}</small></button>`).join(''); };
    const drawOpt = () => {
      const o = root.querySelector('#c-opt');
      const f = [];
      if (opts.n != null) f.push(`<label class="field" style="width:130px">${r.id === 'quiz' ? '문항 수' : r.id === 'words' ? '낱말 수' : r.id === 'unitplan' ? '차시 수' : '등장인물 수'}<input class="input" type="number" id="o-n" min="1" max="30" value="${opts.n}"></label>`);
      if (opts.mix != null) f.push(`<label class="field grow">문항 구성<select class="select" id="o-mix">${['객관식 위주로 OX 2문항 포함', '객관식만', 'OX만', '단답형만', '객관식·OX·단답 골고루'].map(m => `<option ${opts.mix === m ? 'selected' : ''}>${m}</option>`).join('')}</select></label>`);
      if (opts.len != null) f.push(`<label class="field" style="width:150px">길이 (글자)<input class="input" type="number" id="o-len" step="100" value="${opts.len}"></label>`);
      o.innerHTML = f.length ? `<div class="row">${f.join('')}</div>` : '';
      o.oninput = () => { const g = id => o.querySelector(id); if (g('#o-n')) opts.n = +g('#o-n').value; if (g('#o-mix')) opts.mix = g('#o-mix').value; if (g('#o-len')) opts.len = +g('#o-len').value; };
      o.onchange = o.oninput;
      root.querySelector('#run-l').textContent = MC.AI.ready() ? `${r.name} 만들기` : `${r.name} — 부탁할 말 만들기`;
      root.querySelector('#howto').innerHTML = MC.AI.ready() ? `${esc(MC.AI.label())}로 바로 만들어 자료창고에 저장해요.` : `키가 없어도 돼요: 부탁할 말을 복사해 ChatGPT·Gemini·Claude에 붙여넣고, 답을 다시 붙여넣으면 자동으로 정리돼요. <a href="#settings-ai">버튼 한 번으로 만들려면 AI 연결 →</a>`;
    };
    const drawCtx = () => {
      root.querySelector('#c-std').innerHTML = ctx.stds.map(c => `<span class="std-chip on" title="${esc(Curri.label(c))}">${esc(c)} <button data-rm-std="${esc(c)}">×</button></span>`).join('') || '<span class="small muted">없음</span>';
      root.querySelector('#c-src').innerHTML = ctx.src.map(x => `<span class="chip on">${T[x.type].icon} ${esc(x.title)} <button data-rm-src="${x.id}">×</button></span>`).join('') || '<span class="small muted">없음 — 주제만으로도 만들 수 있어요</span>';
    };
    drawR(); drawOpt(); drawCtx();
    const read = () => { ctx.grade = root.querySelector('#c-g').value; ctx.sub = root.querySelector('#c-s').value.trim(); ctx.topic = root.querySelector('#c-t').value.trim(); ctx.extra = root.querySelector('#c-x').value.trim(); };
    root.addEventListener('click', async e => {
      const rb = e.target.closest('[data-r]'); if (rb) { r = Lib.RECIPES.find(x => x.id === rb.dataset.r); Object.keys(opts).forEach(k => delete opts[k]); Object.assign(opts, r.opts); drawR(); drawOpt(); return; }
      const rs = e.target.closest('[data-rm-std]'); if (rs) { ctx.stds = ctx.stds.filter(c => c !== rs.dataset.rmStd); drawCtx(); return; }
      const rl = e.target.closest('[data-rm-src]'); if (rl) { ctx.src = ctx.src.filter(x => x.id !== rl.dataset.rmSrc); drawCtx(); return; }
      if (e.target.closest('#c-pick')) { read(); const c = await MC.pickStds(ctx.stds, { text: ctx.topic + ' ' + ctx.src.map(x => x.title).join(' '), sub: ctx.sub, grade: ctx.grade }); if (c) { ctx.stds = c; drawCtx(); } return; }
      if (e.target.closest('#c-lib')) { const ids = await MC.pickLib(ctx.src.map(x => x.id)); if (ids) { ctx.src = ids.map(Lib.get).filter(Boolean); if (ctx.src[0] && !root.querySelector('#c-t').value) root.querySelector('#c-t').value = ctx.src[0].title; drawCtx(); } return; }
      if (e.target.closest('#run')) {
        read();
        if (!ctx.topic && !ctx.stds.length && !ctx.src.length) { UI.toast('주제·성취기준·재료 자료 중 하나는 알려 주세요'); root.querySelector('#c-t').focus(); return; }
        const x = await Lib.runRecipe(r, ctx, opts);
        if (x) { Sound.play('tada'); UI.toast(`'${x.title}'을 만들었어요`); MC.go('lib-' + x.id); }
      }
    });
  }

  /* ---------- 학생 기록 레시피 ---------- */
  async function studentRecipe(r) {
    const st = Class.students(); if (!st.length) return UI.toast('먼저 학생을 등록해 주세요');
    const body = UI.el(`<div class="col"><label class="field">학생<select class="select" id="sr-s">${st.map(s => `<option value="${s.id}">${s.no}. ${esc(s.name)}</option>`).join('')}</select></label>
      <label class="field">덧붙일 관찰 메모 (선택)<textarea class="textarea" id="sr-x" placeholder="예: 과학 실험에서 모둠을 잘 이끎"></textarea></label>
      <details><summary class="small muted">AI에 보낼 기록 미리 보기</summary><pre class="ai-prompt" id="sr-p" style="max-height:200px"></pre></details>
      <p class="small muted" style="margin:0">칭찬 사유·과제 평가·글쓰기·퀴즈 기록만 보내요. 마음일기는 보내지 않아요.${MC.AI.cfg().mask ? ' 이름은 [학생NN]으로 바꿔서 보내요.' : ''}</p></div>`);
    const upd = () => body.querySelector('#sr-p').textContent = MC.AI.mask(Lib.studentFacts(body.querySelector('#sr-s').value));
    body.querySelector('#sr-s').onchange = upd; upd();
    let sid = null, extra = '';
    const ok = await UI.modal({ title: `${r.icon} ${r.name}`, body, wide: true, buttons: [{ label: '취소', cls: 'ghost', value: false }, { label: '만들기', cls: 'grape', value: true, onClick: b => { sid = b.querySelector('#sr-s').value; extra = b.querySelector('#sr-x').value.trim(); } }] });
    if (!ok) return;
    const text = await MC.AI.ask({ title: `${r.name} · ${Class.name(sid)}`, prompt: r.prompt(sid, extra) });
    if (!text) return;
    const out = UI.el(`<div class="col"><textarea class="textarea" style="min-height:260px">${esc(text)}</textarea><p class="small muted" style="margin:0">${text.replace(/\s/g, '').length}자 (공백 제외) · AI 초안이에요. 사실과 다른 내용이 없는지 꼭 확인하세요.</p></div>`);
    UI.modal({ title: `${r.name} — ${Class.name(sid)}`, body: out, wide: true, buttons: [{ label: '닫기', cls: 'ghost' }, { label: '상담 기록에 저장', cls: 'ghost', onClick: b => { const s = S(); s.counsel = s.counsel || []; s.counsel.push({ id: uid(), sid, date: MC.today(), title: `${r.name} (AI 초안)`, content: b.querySelector('textarea').value, action: '', done: false, ts: Date.now(), by: s.cls.teacher || '담임' }); State.save(); UI.toast('상담 기록에 저장했어요'); } }, { label: '복사', onClick: b => { UI.copy(b.querySelector('textarea').value); return false; } }] });
  }
  MC.studentRecipe = studentRecipe;

  /* ---------- 직접 만들기 ---------- */
  function newFlow(root, type) {
    const BLANK = {
      quiz: () => ({ items: [{ q: '', kind: 'mc', ch: ['', '', '', ''], a: 0, ex: '' }] }), words: () => ({ items: [{ t: '', d: '' }] }),
      text: () => ({ text: '', kind: 'reading' }), lesson: () => ({ text: '학습 목표:\n도입 (5분):\n전개1 (15분):\n전개2 (15분):\n정리 (5분):\n평가:\n준비물:' }),
      prompt: () => ({ genre: 'free', desc: '', questions: [], min: 200 }), topics: () => ({ rows: [{ g: S().cls.grade || '', sem: '', subj: '', unit: '', les: '1차시', scene: '' }] }),
      note: () => ({ text: '' }), stdset: () => ({ codes: [] })
    };
    if (type && BLANK[type]) { const x = Lib.add({ type, title: `새 ${T[type].name}`, body: BLANK[type](), src: 'manual' }); if (type === 'stdset') return MC.go('curri'); return MC.go('lib-' + x.id); }
    root.innerHTML = `<div class="make-grid">${Object.entries(T).filter(([k]) => BLANK[k] && k !== 'stdset').map(([k, v]) => `<button class="make-way" data-go="make-new-${k}" style="--c:${v.color}"><span>${v.icon}</span><b>${v.name}</b><small>${({ quiz: '객관식·OX·단답 문항', words: '낱말과 뜻 카드', text: '읽기 지문·대본·가사', lesson: '40분 수업 흐름', prompt: '글쓰기 숲 과제', topics: '단원 차시·장면 표', note: '자유 메모' })[k]}</small></button>`).join('')}</div>`;
    root.onclick = e => { const g = e.target.closest('[data-go]'); if (g) MC.go(g.dataset.go); };
  }

  /* ---------- 자료 고르기 (공용) ---------- */
  MC.pickLib = function (preset, f) {
    f = f || {};
    const sel = new Set(preset || []); let q = '';
    const body = UI.el(`<div class="col"><div class="search">${icon('search')}<input class="input" id="pl-q" placeholder="자료 검색"></div><div id="pl" class="pick-list"></div></div>`);
    const draw = () => { const list = Lib.search(q, f).slice(0, 80); body.querySelector('#pl').innerHTML = list.map(x => `<button class="rel ${sel.has(x.id) ? 'on' : ''}" data-id="${x.id}"><span>${T[x.type].icon}</span><span class="grow"><b>${esc(x.title)}</b><small>${T[x.type].name} · ${esc(Lib.size(x))}${x.sub ? ' · ' + esc(x.sub) : ''}</small></span>${sel.has(x.id) ? '✓' : ''}</button>`).join('') || '<div class="empty">자료가 없어요</div>'; };
    draw();
    body.querySelector('#pl-q').oninput = e => { q = e.target.value; draw(); };
    body.querySelector('#pl').onclick = e => { const b = e.target.closest('[data-id]'); if (!b) return; sel.has(b.dataset.id) ? sel.delete(b.dataset.id) : (f.single && sel.clear(), sel.add(b.dataset.id)); draw(); };
    return UI.modal({ title: '자료창고에서 고르기', body, wide: true, buttons: [{ label: '취소', cls: 'ghost', value: null }, { label: '고르기', value: 'ok' }] }).then(v => v === 'ok' ? [...sel] : null);
  };
})();
