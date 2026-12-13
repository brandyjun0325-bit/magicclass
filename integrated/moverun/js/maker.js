// ✏️ 나만의 퀴즈 만들기 화면: 문제집 목록 · 편집기 · 불러오기/내보내기 · 공유 코드 · 플레이 방식 선택
import {
  LIMITS, TIME_OPTIONS, MODES, newId, validateQuestion, sanitizeQuizSet, parseTable, tableToQuestions,
  questionsToCSV, CSV_TEMPLATE_ROWS, decodeBytes, encodeShare, decodeShare, importAsNew, answerLabel,
} from './quiz.js';
import { makeQuizGame } from './games/my-quiz.js';

const TYPES = [
  { v: 'ox', label: '⭕❌ OX' },
  { v: 'c2', label: '2지선다' },
  { v: 'c3', label: '3지선다' },
  { v: 'c4', label: '4지선다' },
];
const typeKey = (q) => (q.type === 'ox' ? 'ox' : `c${q.choices.length}`);

export function initMaker(ctx) {
  const { app, store, modal, closeModal, show, startGame, esc, download, $, canEdit, unlock } = ctx;
  const body = () => $('#makerBody');
  let draft = null;      // 편집 중인 문제집
  let dirty = false;

  const sets = () => app.content.quizSets;
  function saveContent() { store.setContent(app.content); app.content = store.getContent(); }
  function msg(text, err = false) {
    const m = $('#makerMsg');
    if (m) { m.textContent = text; m.className = 'msg' + (err ? ' err' : ''); }
  }

  // ---------------------------------------------------------------- 목록
  function renderList(note = '') {
    draft = null; dirty = false;
    const list = sets();
    const edit = canEdit();
    body().innerHTML = `
      ${edit ? `<div class="row maker-tools">
        <button class="btn primary big" id="mkNew" data-dwell>➕ 새 문제집 만들기</button>
        <label class="btn">⬆ 파일 불러오기 (엑셀 CSV / JSON)<input type="file" id="mkFile" accept=".csv,.txt,.json,text/csv,application/json" hidden></label>
        <button class="btn" id="mkCode">🔑 공유 코드로 불러오기</button>
        <button class="btn" id="mkTemplate">⬇ 엑셀 양식 받기</button>
      </div>` : `<div class="row maker-tools"><span class="hint">🔒 문제 만들기는 선생님만 할 수 있도록 설정되어 있어요. 문제 풀기는 누구나 가능해요.</span>
        <button class="btn" id="mkUnlock">👩‍🏫 선생님 로그인</button></div>`}
      <p id="makerMsg" class="msg">${esc(note)}</p>
      ${list.length ? '' : '<p class="hint">아직 문제집이 없어요. ➕ 새 문제집 만들기를 눌러 첫 문제를 출제해 보세요!</p>'}
      <div class="set-grid">${list.map((s) => {
        const ox = s.questions.filter((q) => q.type === 'ox').length;
        return `<div class="set-card">
          <div class="set-head"><h3>${esc(s.title)}</h3><span class="badge">${s.questions.length}문제</span></div>
          <p class="hint">✍️ ${esc(s.author || '익명')} · ⏱ ${s.timeLimit ? s.timeLimit + '초' : '무제한'} · ${ox ? `OX ${ox} / ` : ''}객관식 ${s.questions.length - ox}${s.shuffle ? ' · 🔀 섞기' : ''}</p>
          <div class="row">
            <button class="btn primary" data-act="play" data-id="${esc(s.id)}" data-dwell>▶ 풀기</button>
            ${edit ? `<button class="btn small" data-act="edit" data-id="${esc(s.id)}">✏️ 수정</button>
            <button class="btn small" data-act="copy" data-id="${esc(s.id)}">📋 복제</button>
            <button class="btn small" data-act="share" data-id="${esc(s.id)}">🔗 공유 코드</button>
            <button class="btn small" data-act="csv" data-id="${esc(s.id)}">⬇ CSV</button>
            <button class="btn small danger" data-act="del" data-id="${esc(s.id)}">🗑</button>` : ''}
          </div></div>`;
      }).join('')}</div>`;
    body().querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => onAction(b)));
    if (!edit) { $('#mkUnlock').onclick = () => unlock(() => renderList('🔓 선생님 모드: 문제를 만들고 수정할 수 있어요')); return; }
    $('#mkNew').onclick = () => {
      if (sets().length >= LIMITS.sets) return msg(`문제집은 최대 ${LIMITS.sets}개까지 만들 수 있어요.`, true);
      openEditor({ id: newId('s'), title: '', author: app.profile.nickname || '', timeLimit: 15, shuffle: true, questions: [blankQuestion('c4')] }, true);
    };
    $('#mkTemplate').onclick = () => download('나만의퀴즈_엑셀양식.csv', questionsToCSV(CSV_TEMPLATE_ROWS), 'text/csv;charset=utf-8');
    $('#mkFile').onchange = importFile;
    $('#mkCode').onclick = importCode;
  }

  function onAction(b) {
      const s = sets().find((x) => x.id === b.dataset.id);
      if (!s) return;
      const act = b.dataset.act;
      if (act === 'play') return openPlay(s);
      if (!canEdit()) return;
      if (act === 'edit') openEditor(JSON.parse(JSON.stringify(s)), false);
      if (act === 'copy') addSet({ ...importAsNew(s), title: (s.title + ' (복사본)').slice(0, LIMITS.title) }, '📋 복제했어요');
      if (act === 'csv') download(`${s.title.replace(/[\\/:*?"<>|]/g, '_')}.csv`, questionsToCSV(s.questions), 'text/csv;charset=utf-8');
      if (act === 'share') shareCode(s);
      if (act === 'del' && confirm(`“${s.title}” 문제집을 삭제할까요? 되돌릴 수 없어요.`)) {
        app.content.quizSets = sets().filter((x) => x.id !== s.id);
        saveContent(); store.clearQuizStats(s.id); renderList('🗑 삭제했어요');
      }
  }

  function addSet(set, note) {
    if (!set) return msg('올바른 문제가 없어 추가하지 못했어요.', true);
    if (sets().length >= LIMITS.sets) return msg(`문제집은 최대 ${LIMITS.sets}개까지예요.`, true);
    app.content.quizSets = [...sets(), set];
    saveContent();
    renderList(note);
  }

  async function importFile(e) {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (f.size > 2_000_000) return msg('파일이 너무 커요 (2MB 이하).', true);
    try {
      const text = decodeBytes(new Uint8Array(await f.arrayBuffer()));
      const name = f.name.replace(/\.[^.]+$/, '').slice(0, LIMITS.title) || '불러온 문제집';
      if (/^\s*[{[]/.test(text)) {
        const data = JSON.parse(text);
        const arr = Array.isArray(data) ? data : Array.isArray(data.quizSets) ? data.quizSets : [data];
        const added = arr.map(importAsNew).filter(Boolean);
        if (!added.length) throw new Error('올바른 문제집이 없어요');
        app.content.quizSets = [...sets(), ...added].slice(0, LIMITS.sets);
        saveContent(); renderList(`✅ 문제집 ${added.length}개를 불러왔어요`);
      } else {
        const { questions, errors } = tableToQuestions(parseTable(text));
        if (!questions.length) throw new Error(errors[0] || '문제를 찾지 못했어요. 엑셀 양식을 확인해 주세요.');
        openEditor({ id: newId('s'), title: name, author: app.profile.nickname || '', timeLimit: 15, shuffle: true, questions: questions.slice(0, LIMITS.questions) }, true);
        msg(`✅ ${questions.length}문제를 불러왔어요. 확인 후 [저장]을 눌러 주세요.${errors.length ? ` (건너뛴 줄 ${errors.length}개: ${errors.slice(0, 3).join(' / ')})` : ''}`, !!errors.length);
      }
    } catch (err) { msg('불러오기 실패: ' + err.message, true); }
  }

  function importCode() {
    modal(`<h2>🔑 공유 코드로 불러오기</h2>
      <p class="sub">친구나 선생님이 보내 준 <b>MQZ1-</b>로 시작하는 코드를 붙여넣으세요.</p>
      <textarea id="codeIn" rows="5" placeholder="MQZ1-..."></textarea><p id="codeMsg" class="msg err"></p>
      <div class="modal-actions"><button class="btn" id="cCancel">취소</button><button class="btn primary" id="cOk">불러오기</button></div>`, (el) => {
      el.querySelector('#cCancel').onclick = closeModal;
      el.querySelector('#cOk').onclick = () => {
        try { const s = importAsNew(decodeShare(el.querySelector('#codeIn').value)); closeModal(); addSet(s, `✅ “${s.title}” 문제집을 불러왔어요`); } catch (err) { el.querySelector('#codeMsg').textContent = err.message; }
      };
    });
  }

  function shareCode(s) {
    const code = encodeShare(s);
    modal(`<h2>🔗 공유 코드</h2>
      <p class="sub">이 코드를 복사해서 다른 컴퓨터의 [🔑 공유 코드로 불러오기]에 붙여넣으면 같은 문제집이 생겨요. (메신저·게시판 공유 가능)</p>
      <textarea id="codeOut" rows="6" readonly>${esc(code)}</textarea>
      <p class="hint">${code.length.toLocaleString()}자 · 문제 ${s.questions.length}개</p><p id="copyMsg" class="msg"></p>
      <div class="modal-actions"><button class="btn" id="cClose">닫기</button><button class="btn primary" id="cCopy">📋 복사하기</button></div>`, (el) => {
      el.querySelector('#cClose').onclick = closeModal;
      el.querySelector('#cCopy').onclick = async () => {
        const ta = el.querySelector('#codeOut');
        ta.select();
        try { await navigator.clipboard.writeText(code); } catch { document.execCommand?.('copy'); }
        el.querySelector('#copyMsg').textContent = '✅ 복사했어요';
      };
    });
  }

  // ---------------------------------------------------------------- 편집기
  function blankQuestion(kind = 'c4') {
    if (kind === 'ox') return { id: newId('q'), type: 'ox', q: '', choices: [], answer: -1, ex: '' };
    const n = Number(kind.slice(1));
    return { id: newId('q'), type: 'choice', q: '', choices: Array(n).fill(''), answer: -1, ex: '' };
  }

  function changeType(q, kind) {
    if (kind === 'ox') { q.type = 'ox'; q.choices = []; q.answer = -1; return; }
    const n = Number(kind.slice(1));
    const wasChoice = q.type === 'choice';
    const old = wasChoice ? q.choices : [];
    const prevAns = wasChoice ? q.answer : -1; // OX 정답은 객관식 정답과 의미가 달라 초기화
    q.type = 'choice';
    q.choices = Array.from({ length: n }, (_, i) => old[i] || '');
    q.answer = prevAns >= 0 && prevAns < n ? prevAns : -1;
  }

  function openEditor(set, isNew) {
    draft = set; dirty = isNew && set.questions.some((q) => q.q);
    renderEditor(isNew);
  }

  function renderEditor(isNew = false) {
    const d = draft;
    body().innerHTML = `
      <div class="editor">
        <div class="editor-meta">
          <label>문제집 제목 <input id="eTitle" maxlength="${LIMITS.title}" value="${esc(d.title)}" placeholder="예: 3단원 식물의 한살이 복습"></label>
          <label>만든 사람 <input id="eAuthor" maxlength="${LIMITS.author}" value="${esc(d.author)}" placeholder="닉네임"></label>
          <label>문제당 제한시간 <select id="eTime">${TIME_OPTIONS.map((t) => `<option value="${t}" ${t === d.timeLimit ? 'selected' : ''}>${t ? t + '초' : '무제한'}</option>`).join('')}</select></label>
          <label class="chk"><input type="checkbox" id="eShuffle" ${d.shuffle ? 'checked' : ''}> 문제 순서 섞기</label>
        </div>
        <div class="row">
          <button class="btn small" id="ePaste">📋 엑셀에서 복사해 붙여넣기</button>
          <span class="hint">문제 ${d.questions.length}/${LIMITS.questions}</span>
        </div>
        <div id="qList" class="q-list">${d.questions.map((q, i) => questionHtml(q, i)).join('')}</div>
        <div class="row add-row">
          <button class="btn" data-add="c4">➕ 4지선다</button>
          <button class="btn" data-add="c3">➕ 3지선다</button>
          <button class="btn" data-add="c2">➕ 2지선다</button>
          <button class="btn" data-add="ox">➕ OX 문제</button>
        </div>
        <p id="makerMsg" class="msg"></p>
        <div class="editor-bar">
          <button class="btn" id="eCancel">✖ 취소</button>
          <button class="btn" id="ePreview">👀 미리보기(키보드)</button>
          <button class="btn primary" id="eSave">💾 저장</button>
          <button class="btn good" id="eSavePlay">▶ 저장하고 풀기</button>
        </div>
      </div>`;
    const root = body();
    $('#eTitle').oninput = (e) => { d.title = e.target.value; dirty = true; };
    $('#eAuthor').oninput = (e) => { d.author = e.target.value; dirty = true; };
    $('#eTime').onchange = (e) => { d.timeLimit = Number(e.target.value); dirty = true; };
    $('#eShuffle').onchange = (e) => { d.shuffle = e.target.checked; dirty = true; };
    $('#ePaste').onclick = pasteFromExcel;
    root.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => {
      if (d.questions.length >= LIMITS.questions) return msg(`문제는 최대 ${LIMITS.questions}개까지예요.`, true);
      d.questions.push(blankQuestion(b.dataset.add)); dirty = true; renderEditor();
      root.querySelector('.q-item:last-child textarea')?.focus();
    }));
    bindQuestions();
    $('#eCancel').onclick = () => { if (!dirty || confirm('저장하지 않은 내용이 사라져요. 나갈까요?')) renderList(); };
    $('#ePreview').onclick = () => { const s = validateDraft(); if (s) startGame(makeQuizGame(s, 'touch'), false, { preview: true }); };
    $('#eSave').onclick = () => { const s = commit(); if (s) renderList(`💾 “${s.title}” 저장 완료`); };
    $('#eSavePlay').onclick = () => { const s = commit(); if (s) { renderList(); openPlay(s); } };
    if (isNew) $('#eTitle').focus();
  }

  function questionHtml(q, i) {
    const k = typeKey(q);
    const choices = q.type === 'ox'
      ? `<div class="ox-pick">정답: <button class="btn ${q.answer === 0 ? 'on-o' : ''}" data-ox="0">⭕ O</button><button class="btn ${q.answer === 1 ? 'on-x' : ''}" data-ox="1">❌ X</button></div>`
      : q.choices.map((c, j) => `<label class="choice-row ${q.answer === j ? 'correct' : ''}">
          <input type="radio" name="ans-${q.id}" data-ans="${j}" ${q.answer === j ? 'checked' : ''} title="정답으로 선택">
          <span class="cnum">${j + 1}</span>
          <input data-ch="${j}" maxlength="${LIMITS.choice}" value="${esc(c)}" placeholder="보기 ${j + 1}">
          ${q.answer === j ? '<span class="tag-ok">정답</span>' : ''}</label>`).join('');
    return `<div class="q-item" data-i="${i}">
      <div class="q-head"><b>문제 ${i + 1}</b>
        <select data-type>${TYPES.map((t) => `<option value="${t.v}" ${t.v === k ? 'selected' : ''}>${t.label}</option>`).join('')}</select>
        <span class="grow"></span>
        <button class="btn small" data-move="-1" title="위로" ${i === 0 ? 'disabled' : ''}>▲</button>
        <button class="btn small" data-move="1" title="아래로" ${i === draft.questions.length - 1 ? 'disabled' : ''}>▼</button>
        <button class="btn small" data-dup title="복제">⧉</button>
        <button class="btn small danger" data-remove title="삭제">🗑</button></div>
      <textarea data-q rows="2" maxlength="${LIMITS.q}" placeholder="문제를 입력하세요">${esc(q.q)}</textarea>
      <div class="choices">${choices}</div>
      ${q.type === 'choice' ? '<p class="hint small">● 동그라미를 눌러 정답 보기를 선택하세요.</p>' : ''}
      <input data-ex maxlength="${LIMITS.ex}" value="${esc(q.ex)}" placeholder="해설 (선택) — 정답을 맞힌 뒤 보여 줘요" class="ex-input">
      <p class="q-err msg err"></p></div>`;
  }

  function bindQuestions() {
    body().querySelectorAll('.q-item').forEach((item) => {
      const i = Number(item.dataset.i);
      const q = draft.questions[i];
      const touch = () => { dirty = true; item.querySelector('.q-err').textContent = ''; item.classList.remove('has-err'); };
      item.querySelector('[data-q]').oninput = (e) => { q.q = e.target.value; touch(); };
      item.querySelector('[data-ex]').oninput = (e) => { q.ex = e.target.value; touch(); };
      item.querySelectorAll('[data-ch]').forEach((inp) => { inp.oninput = (e) => { q.choices[Number(inp.dataset.ch)] = e.target.value; touch(); }; });
      item.querySelectorAll('[data-ans]').forEach((r) => { r.onchange = () => { q.answer = Number(r.dataset.ans); touch(); rerenderItem(item, i); }; });
      item.querySelectorAll('[data-ox]').forEach((b) => { b.onclick = () => { q.answer = Number(b.dataset.ox); touch(); rerenderItem(item, i); }; });
      item.querySelector('[data-type]').onchange = (e) => { changeType(q, e.target.value); touch(); rerenderItem(item, i); };
      item.querySelectorAll('[data-move]').forEach((b) => { b.onclick = () => {
        const j = i + Number(b.dataset.move);
        if (j < 0 || j >= draft.questions.length) return;
        [draft.questions[i], draft.questions[j]] = [draft.questions[j], draft.questions[i]]; dirty = true; renderEditor();
      }; });
      item.querySelector('[data-dup]').onclick = () => {
        if (draft.questions.length >= LIMITS.questions) return msg(`문제는 최대 ${LIMITS.questions}개까지예요.`, true);
        draft.questions.splice(i + 1, 0, { ...JSON.parse(JSON.stringify(q)), id: newId('q') }); dirty = true; renderEditor();
      };
      item.querySelector('[data-remove]').onclick = () => {
        if ((q.q || q.choices.some(Boolean)) && !confirm(`문제 ${i + 1}을(를) 삭제할까요?`)) return;
        draft.questions.splice(i, 1); dirty = true; renderEditor();
      };
    });
  }

  function rerenderItem(item, i) {
    const tmp = document.createElement('div');
    tmp.innerHTML = questionHtml(draft.questions[i], i);
    item.replaceWith(tmp.firstElementChild);
    bindQuestions();
  }

  function pasteFromExcel() {
    modal(`<h2>📋 엑셀에서 붙여넣기</h2>
      <p class="sub">엑셀에서 아래 순서의 칸을 선택해 복사(Ctrl+C)한 뒤 여기에 붙여넣기(Ctrl+V) 하세요.</p>
      <p class="hint"><code>문제 | 보기1 | 보기2 | 보기3 | 보기4 | 정답 | 해설</code><br>정답은 번호(1~4) 또는 O/X · OX 문제는 보기 칸을 비워 두세요 · 첫 줄 머리글은 자동으로 건너뜀</p>
      <textarea id="pasteIn" rows="9" placeholder="우리나라의 수도는?\t부산\t서울\t대구\t광주\t2\t서울이에요"></textarea>
      <p id="pasteMsg" class="msg err"></p>
      <div class="modal-actions"><button class="btn" id="pCancel2">취소</button><button class="btn primary" id="pOk2">문제 추가</button></div>`, (el) => {
      el.querySelector('#pCancel2').onclick = closeModal;
      el.querySelector('#pOk2').onclick = () => {
        const { questions, errors } = tableToQuestions(parseTable(el.querySelector('#pasteIn').value));
        if (!questions.length) { el.querySelector('#pasteMsg').textContent = errors[0] || '문제를 찾지 못했어요.'; return; }
        const room = LIMITS.questions - draft.questions.filter((q) => q.q).length;
        draft.questions = [...draft.questions.filter((q) => q.q || q.choices.some(Boolean)), ...questions.slice(0, room)];
        dirty = true; closeModal(); renderEditor();
        msg(`✅ ${Math.min(room, questions.length)}문제를 추가했어요.${errors.length ? ` 건너뛴 줄: ${errors.slice(0, 3).join(' / ')}` : ''}`, !!errors.length);
      };
    });
  }

  /** 편집 내용 검사 → 정상이면 정리된 문제집, 아니면 null(오류 표시) */
  function validateDraft() {
    let first = null;
    body().querySelectorAll('.q-item').forEach((item) => {
      const q = draft.questions[Number(item.dataset.i)];
      const errs = validateQuestion({ ...q, q: (q.q || '').trim() });
      item.querySelector('.q-err').textContent = errs.length ? '⚠️ ' + errs.join(', ') : '';
      item.classList.toggle('has-err', errs.length > 0);
      if (errs.length && !first) first = item;
    });
    if (!draft.title.trim()) { msg('문제집 제목을 입력해 주세요.', true); $('#eTitle').focus(); return null; }
    if (!draft.questions.length) { msg('문제를 1개 이상 만들어 주세요.', true); return null; }
    if (first) { msg('빨간색으로 표시된 문제를 고쳐 주세요.', true); first.scrollIntoView?.({ behavior: 'smooth', block: 'center' }); return null; }
    const s = sanitizeQuizSet({ ...draft, updatedAt: Date.now() });
    if (!s) { msg('저장할 수 없어요. 내용을 확인해 주세요.', true); return null; }
    return s;
  }

  function commit() {
    const s = validateDraft();
    if (!s) return null;
    const list = sets();
    const idx = list.findIndex((x) => x.id === s.id);
    if (idx >= 0) {
      // 문항 내용이 바뀌면 이전 통계가 맞지 않으므로 바뀐 문항 통계는 새 id 로 분리
      const old = list[idx];
      s.questions = s.questions.map((q) => {
        const o = old.questions.find((x) => x.id === q.id);
        const same = o && o.q === q.q && o.answer === q.answer && o.type === q.type && JSON.stringify(o.choices) === JSON.stringify(q.choices);
        return same || !o ? q : { ...q, id: newId('q') };
      });
      app.content.quizSets = list.map((x) => (x.id === s.id ? s : x));
    } else {
      if (list.length >= LIMITS.sets) { msg(`문제집은 최대 ${LIMITS.sets}개까지예요.`, true); return null; }
      app.content.quizSets = [...list, { ...s, createdAt: Date.now() }];
    }
    saveContent();
    dirty = false;
    return app.content.quizSets.find((x) => x.id === s.id);
  }

  // ---------------------------------------------------------------- 플레이 방식 선택
  function openPlay(set) {
    const maxN = Math.max(...set.questions.map((q) => (q.type === 'ox' ? 2 : q.choices.length)));
    let mode = app.settings.quizMode && MODES[app.settings.quizMode] ? app.settings.quizMode : 'touch';
    modal(`<h2>✏️ ${esc(set.title)}</h2>
      <p class="sub">${set.questions.length}문제 · ⏱ ${set.timeLimit ? set.timeLimit + '초' : '무제한'} · ✍️ ${esc(set.author || '익명')}</p>
      <h3>어떻게 답할까요?</h3>
      <div class="mode-pick">${Object.values(MODES).map((m) => `<button class="mode-btn ${m.id === mode ? 'on' : ''}" data-mode="${m.id}" data-dwell>
        <span class="emoji">${m.emoji}</span><b>${m.name}</b><small>${m.desc}</small>
        ${m.id === 'body' && maxN > 2 ? '<small class="warn">보기 3~4개는 화면을 세로 칸으로 나눠요. 넓은 공간 필요</small>' : ''}
        ${m.id === 'body' && !set.timeLimit ? '<small class="warn">제한시간 무제한 → 몸 이동은 10초로 진행</small>' : ''}</button>`).join('')}</div>
      <p class="hint">⌨️ 카메라 없이: 숫자 키 1~4 · OX는 O/X 키 · 마우스 클릭</p>
      <div class="modal-actions">
        <button class="btn" id="qCancel">닫기</button>
        <button class="btn" id="qNoCam">⌨️ 카메라 없이</button>
        <button class="btn primary big" id="qStart" data-dwell>📷 모션으로 시작!</button>
      </div>`, (el) => {
      el.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
        mode = b.dataset.mode; el.querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('on', x === b));
      }));
      const go = (cam) => {
        app.settings.quizMode = mode; store.setSettings(app.settings);
        closeModal();
        startGame(makeQuizGame(set, mode), cam);
      };
      el.querySelector('#qCancel').onclick = closeModal;
      el.querySelector('#qNoCam').onclick = () => go(false);
      el.querySelector('#qStart').onclick = () => go(true);
    });
  }

  return {
    open(note) { show('maker'); renderList(note); },
    openPlay,
    get editing() { return !!draft && dirty; },
  };
}

/** 교사용 문항 분석 표 HTML */
export function quizAnalysisHtml(set, stats, esc) {
  const rows = set.questions.map((q, i) => {
    const st = stats[q.id] || { tries: 0, correct: 0 };
    const rate = st.tries ? Math.round((st.correct / st.tries) * 100) : null;
    return { i, q, st, rate };
  });
  const tried = rows.filter((r) => r.rate !== null);
  const avg = tried.length ? Math.round(tried.reduce((s, r) => s + r.rate, 0) / tried.length) : 0;
  const hard = [...tried].sort((a, b) => a.rate - b.rate).slice(0, 3).filter((r) => r.rate < 70);
  return `
    <div class="summary"><div>문항 <b>${set.questions.length}</b>개</div><div>풀이 <b>${Math.max(0, ...rows.map((r) => r.st.tries))}</b>회</div><div>평균 정답률 <b>${avg}%</b></div></div>
    ${hard.length ? `<p class="hint">🔎 다시 지도하면 좋은 문항: ${hard.map((r) => `<b>${r.i + 1}번</b>(${r.rate}%)`).join(', ')}</p>` : ''}
    <div class="table-wrap"><table><thead><tr><th>#</th><th>문제</th><th>정답</th><th>시도</th><th>정답률</th></tr></thead><tbody>
    ${rows.map((r) => `<tr><td>${r.i + 1}</td><td class="wrap">${esc(r.q.q)}</td><td>${esc(answerLabel(r.q))}</td><td>${r.st.tries}</td>
      <td>${r.rate === null ? '-' : `<div class="bar"><span style="width:${r.rate}%;background:${r.rate >= 80 ? 'var(--good)' : r.rate >= 50 ? 'var(--warn)' : 'var(--bad)'}"></span></div> ${r.rate}%`}</td></tr>`).join('')}
    </tbody></table></div>`;
}
