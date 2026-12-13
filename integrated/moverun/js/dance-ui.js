// 💃 댄스 따라하기 화면: 영상 등록 · 기준 동작 녹화 · 플레이 설정 · 내보내기/불러오기
import { parseYouTubeId, parseStartTime, parseClock, fmtClock, sanitizeDance, RefTrack, DANCE_LIMITS } from './dance-core.js';
import { makeDanceGame } from './games/dance.js';

export function initDance(ctx) {
  const { app, store, modal, closeModal, show, startGame, esc, download, $, canEdit, unlock } = ctx;
  const body = () => $('#danceBody');
  let dances = store.getDances();

  function save(list, okMsg) {
    if (!store.setDances(list)) { msg('저장 공간이 부족해요. 사용하지 않는 댄스를 삭제하거나 내보낸 뒤 지워 주세요.', true); return false; }
    dances = store.getDances();
    render(okMsg);
    return true;
  }
  function msg(t, err = false) { const m = $('#danceMsg'); if (m) { m.textContent = t; m.className = 'msg' + (err ? ' err' : ''); } }

  function refInfo(d) {
    if (!d.ref) return '<span class="badge warn-badge">⚠️ 기준 동작 없음 → 자유 댄스만 가능</span>';
    const tr = new RefTrack(d.ref.frames);
    return `<span class="badge best">✅ 기준 동작 ${fmtClock(tr.duration)} · 인식률 ${Math.round(tr.validRatio * 100)}%${d.ref.by ? ' · ' + esc(d.ref.by) : ''}</span>`;
  }

  function render(note = '') {
    const edit = canEdit();
    body().innerHTML = `
      <div class="dance-guide">
        <b>사용 순서</b> ① 유튜브 댄스 영상 등록 → ② 선생님이 영상을 보며 한 번 춤춰서 <b>기준 동작 녹화</b> → ③ 학생들이 <b>따라하기</b>로 점수 획득
        <br><small>기준 동작이 없어도 🎵 자유 댄스(움직임 점수)는 바로 할 수 있어요. 영상은 유튜브 공식 플레이어로 재생되며 인터넷 연결이 필요해요.</small>
      </div>
      ${edit ? `<div class="row">
        <button class="btn primary big" id="dnNew" data-dwell>➕ 유튜브 댄스 등록</button>
        <button class="btn" id="dnExport">⬇ 내보내기(파일)</button>
        <label class="btn">⬆ 불러오기<input type="file" id="dnImport" accept=".json,application/json" hidden></label>
      </div>` : `<div class="row"><span class="hint">🔒 댄스 등록·녹화는 선생님만 할 수 있도록 설정되어 있어요. 춤추기는 누구나 가능해요.</span>
        <button class="btn" id="dnUnlock">👩‍🏫 선생님 로그인</button></div>`}
      <p id="danceMsg" class="msg">${esc(note)}</p>
      ${dances.length ? '' : '<p class="hint">아직 등록된 댄스가 없어요. ➕ 유튜브 댄스 등록 버튼으로 영상 주소를 넣어 주세요.</p>'}
      <div class="set-grid">${dances.map((d) => `
        <div class="set-card dance-card">
          <img class="thumb" src="https://i.ytimg.com/vi/${esc(d.videoId)}/mqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer">
          <div class="set-head"><h3>${esc(d.title)}</h3></div>
          <p class="hint">⏱ ${fmtClock(d.start)} ~ ${d.end ? fmtClock(d.end) : '끝까지'} · 🏆 ${store.best('dance:' + d.id, app.profile.nickname || undefined) || 0}점</p>
          <div>${refInfo(d)}</div>
          <div class="row">
            <button class="btn primary" data-act="follow" data-id="${esc(d.id)}" ${d.ref ? '' : 'disabled'} data-dwell>💃 따라하기</button>
            <button class="btn" data-act="free" data-id="${esc(d.id)}" data-dwell>🎵 자유 댄스</button>
            ${edit ? `<button class="btn small" data-act="record" data-id="${esc(d.id)}">📹 ${d.ref ? '다시 녹화' : '기준 동작 녹화'}</button>
            <button class="btn small" data-act="edit" data-id="${esc(d.id)}">✏️</button>
            <button class="btn small danger" data-act="del" data-id="${esc(d.id)}">🗑</button>` : ''}
          </div>
        </div>`).join('')}</div>`;
    body().querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => onAction(b.dataset.act, dances.find((d) => d.id === b.dataset.id))));
    if (!edit) { $('#dnUnlock').onclick = () => unlock(() => render('🔓 선생님 모드')); return; }
    $('#dnNew').onclick = () => editDance(null);
    $('#dnExport').onclick = () => {
      if (!dances.length) return msg('내보낼 댄스가 없어요.', true);
      download(`모션아케이드_댄스_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ type: 'motion-arcade-dances', version: 1, dances }), 'application/json');
    };
    $('#dnImport').onchange = async (e) => {
      const f = e.target.files[0]; e.target.value = '';
      if (!f) return;
      try {
        if (f.size > 8_000_000) throw new Error('파일이 너무 커요');
        const data = JSON.parse(await f.text());
        const list = (Array.isArray(data) ? data : data.dances || []).map(sanitizeDance).filter(Boolean);
        if (!list.length) throw new Error('댄스 데이터가 없어요');
        const ids = new Set(dances.map((d) => d.id));
        const merged = [...dances, ...list.map((d) => (ids.has(d.id) ? { ...d, id: 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) } : d))];
        if (merged.length > DANCE_LIMITS.dances) throw new Error(`댄스는 최대 ${DANCE_LIMITS.dances}개까지예요`);
        save(merged, `✅ 댄스 ${list.length}개를 불러왔어요`);
      } catch (err) { msg('불러오기 실패: ' + err.message, true); }
    };
  }

  function onAction(act, d) {
    if (!d) return;
    if (act === 'follow' || act === 'free') return openPlay(d, act);
    if (!canEdit()) return;
    if (act === 'record') return openRecord(d);
    if (act === 'edit') return editDance(d);
    if (act === 'del' && confirm(`“${d.title}” 댄스와 기준 동작을 삭제할까요?`)) save(dances.filter((x) => x.id !== d.id), '🗑 삭제했어요');
  }

  function editDance(d) {
    const isNew = !d;
    modal(`<h2>${isNew ? '➕ 유튜브 댄스 등록' : '✏️ 댄스 수정'}</h2>
      <div class="form">
        <label>유튜브 주소 <input id="dUrl" placeholder="https://www.youtube.com/watch?v=… 또는 https://youtu.be/…" value="${d ? 'https://youtu.be/' + esc(d.videoId) : ''}"></label>
        <label>제목 <input id="dTitle" maxlength="${DANCE_LIMITS.title}" placeholder="예: 체육 시간 준비운동 댄스" value="${esc(d?.title || '')}"></label>
        <div class="row">
          <label>시작 <input id="dStart" placeholder="0:00" value="${d ? fmtClock(d.start) : ''}" size="6"></label>
          <label>끝 <input id="dEnd" placeholder="끝까지" value="${d?.end ? fmtClock(d.end) : ''}" size="6"></label>
          <span class="hint">구간을 정하면 그 부분만 춤춰요 (분:초)</span>
        </div>
      </div>
      ${!isNew && d.ref ? '<p class="hint">⚠️ 영상이나 구간을 바꾸면 기준 동작이 맞지 않을 수 있어요. 바꾼 뒤에는 다시 녹화해 주세요.</p>' : ''}
      <p class="hint">※ 영상 소유자가 외부 재생을 막은 영상은 재생되지 않아요. 수업 활용이 허락된 영상을 사용해 주세요.</p>
      <p id="dErr" class="msg err"></p>
      <div class="modal-actions"><button class="btn" id="dCancel">취소</button><button class="btn primary" id="dOk">저장</button></div>`, (el) => {
      const url = el.querySelector('#dUrl');
      url.addEventListener('change', () => {
        const t = parseStartTime(url.value);
        if (t && !el.querySelector('#dStart').value) el.querySelector('#dStart').value = fmtClock(t);
      });
      el.querySelector('#dCancel').onclick = closeModal;
      el.querySelector('#dOk').onclick = () => {
        const err = (m) => { el.querySelector('#dErr').textContent = m; };
        const videoId = parseYouTubeId(url.value);
        if (!videoId) return err('유튜브 주소를 확인해 주세요 (watch, youtu.be, shorts 주소 가능).');
        const start = parseClock(el.querySelector('#dStart').value), end = parseClock(el.querySelector('#dEnd').value);
        if (Number.isNaN(start) || Number.isNaN(end)) return err('시간은 1:30 처럼 분:초로 입력해 주세요.');
        if (end !== null && end <= (start || 0)) return err('끝 시간은 시작 시간보다 뒤여야 해요.');
        if (isNew && dances.length >= DANCE_LIMITS.dances) return err(`댄스는 최대 ${DANCE_LIMITS.dances}개까지예요.`);
        const title = el.querySelector('#dTitle').value.trim() || '유튜브 댄스';
        const next = sanitizeDance({ ...(d || {}), title, videoId, start: start || 0, end, ref: d?.ref });
        closeModal();
        save(isNew ? [...dances, next] : dances.map((x) => (x.id === d.id ? next : x)), isNew ? '✅ 등록했어요. 📹 기준 동작 녹화를 해 주세요.' : '✅ 수정했어요');
      };
    });
  }

  function openRecord(d) {
    modal(`<h2>📹 기준 동작 녹화</h2>
      <p class="sub">“${esc(d.title)}”</p>
      <ol>
        <li>카메라에서 <b>2~3m</b> 떨어져 <b>몸 전체(최소 상체와 두 팔)</b>가 보이게 서세요.</li>
        <li>3-2-1 후 영상이 시작되면, 영상 속 춤을 <b>거울처럼</b> 따라 추세요. 이 동작이 학생들의 기준이 돼요.</li>
        <li>영상이 끝나면 자동 저장돼요. 중간에 [그만하기]를 누르면 그때까지 녹화돼요.</li>
      </ol>
      <p class="hint">🔒 영상(카메라 화면)은 저장되지 않고, 팔·다리의 각도 숫자만 이 컴퓨터에 저장돼요.</p>
      <div class="modal-actions"><button class="btn" id="rCancel">취소</button><button class="btn primary big" id="rGo">📹 녹화 시작</button></div>`, (el) => {
      el.querySelector('#rCancel').onclick = closeModal;
      el.querySelector('#rGo').onclick = () => { closeModal(); startGame(makeDanceGame(d, { mode: 'record', rate: 1, flipped: false }), true, { dance: d }); };
    });
  }

  function openPlay(d, mode) {
    let rate = [0.5, 0.75, 1].includes(app.settings.danceRate) ? app.settings.danceRate : 1;
    let flip = !!app.settings.danceFlip;
    modal(`<h2>${mode === 'follow' ? '💃 따라하기' : '🎵 자유 댄스'}</h2>
      <p class="sub">“${esc(d.title)}”</p>
      <ul>
        ${mode === 'follow'
          ? '<li>영상 속 춤을 거울처럼 따라 추세요. 노란 인형이 지금 해야 할 자세예요.</li><li>0.5초마다 PERFECT / GREAT / GOOD / MISS 판정!</li>'
          : '<li>음악에 맞춰 팔·다리를 크게, 신나게 움직일수록 점수가 올라요.</li>'}
        <li>카메라에서 2~3m 떨어져 상체와 두 팔이 다 보이게 서세요.</li>
      </ul>
      <div class="field"><label>재생 속도<small>처음엔 천천히 연습해 보세요</small></label><div class="seg" id="segRate">
        ${[0.5, 0.75, 1].map((r) => `<button data-v="${r}" class="${r === rate ? 'on' : ''}">${r === 1 ? '보통' : r + '배'}</button>`).join('')}</div></div>
      <div class="field"><label>영상 좌우 반전<small>뒤돌아 추는 안무 영상은 켜면 따라 하기 쉬워요</small></label><input type="checkbox" id="pFlip" ${flip ? 'checked' : ''}></div>
      <div class="modal-actions"><button class="btn" id="pCancel3">닫기</button><button class="btn primary big" id="pGo" data-dwell>📷 시작!</button></div>`, (el) => {
      el.querySelectorAll('#segRate button').forEach((b) => b.addEventListener('click', () => {
        rate = Number(b.dataset.v); el.querySelectorAll('#segRate button').forEach((x) => x.classList.toggle('on', x === b));
      }));
      el.querySelector('#pFlip').onchange = (e) => { flip = e.target.checked; };
      el.querySelector('#pCancel3').onclick = closeModal;
      el.querySelector('#pGo').onclick = () => {
        app.settings.danceRate = rate; app.settings.danceFlip = flip; store.setSettings(app.settings);
        closeModal();
        startGame(makeDanceGame(d, { mode, rate, flipped: flip }), true, { dance: d });
      };
    });
  }

  /** 녹화 결과 저장 */
  function saveRecording(danceId, rec) {
    const d = dances.find((x) => x.id === danceId);
    if (!d) return { ok: false, msg: '댄스를 찾을 수 없어요.' };
    const tr = new RefTrack(rec.frames);
    if (tr.length < 30) return { ok: false, msg: '녹화된 동작이 너무 짧아요 (3초 이상 필요).' };
    if (tr.validRatio < 0.3) return { ok: false, msg: `동작 인식률이 ${Math.round(tr.validRatio * 100)}%로 너무 낮아요. 밝은 곳에서 몸 전체가 보이게 다시 녹화해 주세요.` };
    const next = { ...d, ref: { frames: rec.frames, flipped: rec.flipped, by: app.profile.nickname || '선생님', at: Date.now() } };
    if (!store.setDances(dances.map((x) => (x.id === d.id ? next : x)))) return { ok: false, msg: '저장 공간이 부족해요. 다른 댄스를 삭제한 뒤 다시 녹화해 주세요.' };
    dances = store.getDances();
    return { ok: true, duration: tr.duration, valid: tr.validRatio };
  }

  return {
    open(note) { dances = store.getDances(); show('dance'); render(note); },
    refresh(note) { dances = store.getDances(); render(note); },
    saveRecording,
    get list() { return dances; },
  };
}
