// 앱 진입점: 화면 전환, 게임 선택, 설정, 결과 저장, 교사 관리, 손 커서(드웰) 선택
import { GAMES, byId } from './games/index.js';
import CameraCheck from './games/camera-check.js';
import { GameHost } from './engine.js';
import { Vision } from './vision.js';
import { Sfx } from './audio.js';
import { store, toCSV, DEFAULT_SETTINGS } from './store.js';
import { sanitizeContent } from './content.js';
import { initMaker, quizAnalysisHtml } from './maker.js';
import { initDance } from './dance-ui.js';
import { loadYouTubeApi, YouTubePlayer } from './youtube.js';

export const VERSION = '1.2.0';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DIFF = { easy: '쉬움', normal: '보통', hard: '어려움' };

const app = {
  settings: store.getSettings(),
  content: store.getContent(),
  profile: store.getProfile(),
  vision: new Vision(),
  audio: new Sfx(),
  host: null,
  current: null,
  filter: 'all',
};
app.audio.volume = app.settings.volume;
app.vision.useGpu = app.settings.gpu;

// ------------------------------------------------------------------ 공용 UI
function show(id) {
  $$('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
  window.scrollTo(0, 0);
}
function modal(html, bind) {
  $('#modalCard').innerHTML = html;
  $('#modal').classList.remove('hidden');
  bind?.($('#modalCard'));
  $('#modalCard').querySelector('button')?.focus();
}
function closeModal() { $('#modal').classList.add('hidden'); $('#modalCard').innerHTML = ''; }
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' && !$('#modal').dataset.lock) closeModal(); });
function loading(msg) {
  if (msg === false) return $('#loading').classList.add('hidden');
  $('#loadingText').textContent = msg;
  $('#loading').classList.remove('hidden');
}

// ------------------------------------------------------------------ 홈 (게임 카드)
function renderGrid() {
  const nick = app.profile.nickname;
  const nSets = app.content.quizSets.length;
  const makerCard = `<button class="game-card maker-card" id="cardMaker" data-dwell>
      <div class="emoji">✏️</div>
      <h2>나만의 퀴즈</h2>
      <div class="badges"><span class="badge">☝️ 손가락</span><span class="badge">👆 터치</span><span class="badge pose">🧍 몸 이동</span>
      <span class="badge best">📚 문제집 ${nSets}개</span></div>
      <p>직접 문제를 출제하고 모션으로 풀어요! OX·2~4지선다, 엑셀 붙여넣기, 공유 코드 지원<br><small>📚 전 교과 · 학생 출제 활동 · 형성평가</small></p>
      <div class="dwell-bar"></div>
    </button>`;
  const nDance = dance ? dance.list.length : 0;
  const danceCard = `<button class="game-card dance-home-card" id="cardDance" data-dwell>
      <div class="emoji">💃</div>
      <h2>유튜브 댄스 따라하기</h2>
      <div class="badges"><span class="badge pose">🧍 전신 동작</span><span class="badge best">🎬 댄스 ${nDance}개</span></div>
      <p>유튜브 댄스 영상을 보며 따라 추면 동작 일치도로 점수! 선생님이 한 번 녹화한 동작이 기준이 돼요<br><small>📚 체육 · 표현 활동 · 브레인 브레이크</small></p>
      <div class="dwell-bar"></div>
    </button>`;
  const showSpecial = app.filter === 'all' || app.filter === 'pose';
  $('#grid').innerHTML = (app.filter === 'all' ? makerCard : '') + (showSpecial ? danceCard : '') + GAMES.filter((G) => app.filter === 'all' || G.meta.input === app.filter).map((G) => {
    const m = G.meta;
    const best = store.best(m.id, nick || undefined);
    return `<button class="game-card" data-id="${m.id}" data-dwell>
      <div class="emoji">${m.emoji}</div>
      <h2>${esc(m.title)}</h2>
      <div class="badges"><span class="badge ${m.input === 'pose' ? 'pose' : ''}">${m.input === 'pose' ? '🧍' : '✋'} ${esc(m.category)}</span>
      ${best ? `<span class="badge best">🏆 ${best}</span>` : ''}</div>
      <p>${esc(m.desc)}<br><small>📚 ${esc(m.subject)}</small></p>
      <div class="dwell-bar"></div>
    </button>`;
  }).join('');
  $$('#grid .game-card[data-id]').forEach((el) => el.addEventListener('click', () => openGame(byId(el.dataset.id))));
  $('#cardMaker')?.addEventListener('click', () => openMaker());
  $('#cardDance')?.addEventListener('click', () => { stopDwell(); dance.open(); });
}
let dance = null; // 아래에서 초기화

// ------------------------------------------------------------------ 나만의 퀴즈 (문제 출제)
let maker = null; // 아래에서 초기화 (startGame 등 정의 이후)
function openMaker(note) { stopDwell(); maker.open(note); }
const canEditQuiz = () => app.content.allowStudentMaker || !!app.teacherUnlocked;

$$('#chips .chip').forEach((c) => c.addEventListener('click', () => {
  $$('#chips .chip').forEach((x) => x.classList.toggle('active', x === c));
  app.filter = c.dataset.filter; renderGrid();
}));

$('#nickname').value = app.profile.nickname;
$('#nickname').addEventListener('change', (e) => {
  app.profile.nickname = e.target.value.trim(); store.setProfile(app.profile); renderGrid();
});

// ------------------------------------------------------------------ 카메라
function camStatus(msg, cls = '') {
  const el = $('#camStatus');
  el.textContent = msg; el.className = 'cam-status ' + cls;
}
async function cameraOn() {
  app.audio.unlock();
  try {
    loading('카메라를 켜는 중… (브라우저의 카메라 권한 요청을 “허용”해 주세요)');
    await app.vision.startCamera($('#video'), app.settings.deviceId);
    camStatus('✅ 카메라가 켜졌어요. 영상은 이 컴퓨터 안에서만 처리되고 저장·전송되지 않아요.', 'on');
    $('#btnCamera').textContent = '📷 카메라 끄기';
    return true;
  } catch (e) {
    console.error(e);
    const name = e?.name || '';
    const msg = name === 'NotAllowedError' ? '카메라 권한이 거부되었어요. 주소창 왼쪽 🔒 아이콘에서 카메라를 “허용”으로 바꿔 주세요.'
      : name === 'NotFoundError' ? '연결된 카메라를 찾지 못했어요. 웹캠 연결을 확인해 주세요.'
      : name === 'NotReadableError' ? '다른 프로그램(줌, 팀즈 등)이 카메라를 사용 중이에요. 종료 후 다시 시도해 주세요.'
      : `카메라를 켤 수 없어요: ${e.message || e}`;
    camStatus('⚠️ ' + msg, 'err');
    return false;
  } finally { loading(false); }
}
function cameraOff() {
  app.vision.stopCamera();
  $('#btnCamera').textContent = '📷 카메라 켜기';
  camStatus('카메라가 꺼져 있어요. 카메라 없이도 키보드·마우스로 체험할 수 있어요.');
}
$('#btnCamera').addEventListener('click', async () => {
  if (app.vision.hasCamera) return cameraOff();
  if (await cameraOn()) startDwell();
});

// ------------------------------------------------------------------ 게임 시작
function openGame(G) {
  const m = G.meta;
  let diff = app.settings.difficulty;
  modal(`
    <h2>${m.emoji} ${esc(m.title)}</h2>
    <p class="sub">${esc(m.desc)}</p>
    <h3>🎮 하는 방법</h3>
    <ol>${m.howto.map((h) => `<li>${esc(h)}</li>`).join('')}</ol>
    <p class="hint">⌨️ 카메라 없이: ${esc(m.fallback)}</p>
    <div class="field"><label>난이도</label><div class="seg" id="segDiff">
      ${Object.entries(DIFF).map(([k, v]) => `<button data-v="${k}" class="${k === diff ? 'on' : ''}">${v}</button>`).join('')}</div></div>
    ${m.timed ? `<div class="field"><label>플레이 시간</label><select id="selDur">${[30, 60, 90, 120].map((s) => `<option value="${s}" ${s === app.settings.duration ? 'selected' : ''}>${s}초</option>`).join('')}</select></div>` : ''}
    <div class="modal-actions">
      <button class="btn" id="mCancel">닫기</button>
      <button class="btn" id="mNoCam">⌨️ 카메라 없이</button>
      <button class="btn primary big" id="mStart" data-dwell>📷 모션으로 시작!</button>
    </div>`, (el) => {
    el.querySelectorAll('#segDiff button').forEach((b) => b.addEventListener('click', () => {
      diff = b.dataset.v; el.querySelectorAll('#segDiff button').forEach((x) => x.classList.toggle('on', x === b));
    }));
    const apply = () => {
      app.settings.difficulty = diff;
      const dur = el.querySelector('#selDur'); if (dur) app.settings.duration = Number(dur.value);
      store.setSettings(app.settings);
    };
    el.querySelector('#mCancel').onclick = closeModal;
    el.querySelector('#mNoCam').onclick = () => { apply(); closeModal(); startGame(G, false); };
    el.querySelector('#mStart').onclick = () => { apply(); closeModal(); startGame(G, true); };
  });
}

async function startGame(G, useCamera, opts = {}) {
  app.audio.unlock();
  stopDwell();
  app.current = G;
  app.playOpts = opts;
  if (useCamera) {
    if (!app.vision.hasCamera && !(await cameraOn())) {
      return modal(`<h2>카메라를 사용할 수 없어요</h2><p>${esc($('#camStatus').textContent)}</p>
        <div class="modal-actions"><button class="btn" id="mBack">돌아가기</button><button class="btn primary" id="mKb">⌨️ 카메라 없이 하기</button></div>`, (el) => {
        el.querySelector('#mBack').onclick = closeModal;
        el.querySelector('#mKb').onclick = () => { closeModal(); startGame(G, false); };
      });
    }
    try {
      const kinds = G.meta.input === 'both' ? ['hand', 'pose'] : [G.meta.input];
      for (const k of kinds) await app.vision.ensure(k, loading);
    } catch (e) {
      console.error(e);
      loading(false);
      return modal(`<h2>인식 엔진을 불러오지 못했어요</h2>
        <p>인터넷 연결을 확인하거나, 오프라인 패키지(vendor 폴더)를 설치해 주세요.</p><p class="hint">${esc(e.message || e)}</p>
        <div class="modal-actions"><button class="btn" id="mBack">돌아가기</button><button class="btn primary" id="mKb">⌨️ 카메라 없이 하기</button></div>`, (el) => {
        el.querySelector('#mBack').onclick = closeModal;
        el.querySelector('#mKb').onclick = () => { closeModal(); startGame(G, false); };
      });
    } finally { loading(false); }
  }
  if (G.meta.id === 'dance') {
    try {
      loading('유튜브 플레이어 연결 중…');
      await loadYouTubeApi();
    } catch (e) {
      return modal(`<h2>유튜브를 열 수 없어요</h2><p>${esc(e.message)}</p>
        <div class="modal-actions"><button class="btn primary" id="mBack">돌아가기</button></div>`, (el) => { el.querySelector('#mBack').onclick = closeModal; });
    } finally { loading(false); }
  }
  show('play');
  app.host = new GameHost({
    canvas: $('#canvas'), video: $('#video'), vision: useCamera ? app.vision : null, audio: app.audio,
    settings: app.settings, content: app.content,
    onEnd: (r) => showResult(G, r),
    onExit: () => exitPlay(),
    makeVideoPlayer: (o) => new YouTubePlayer($('#playLayer'), o),
  });
  await app.host.start(G);
  $('#btnPause').textContent = '⏸ 일시정지';
  $('#btnPause').classList.toggle('hidden', !!G.meta.tool);
}

$('#btnPause').addEventListener('click', () => {
  app.host?.togglePause();
  $('#btnPause').textContent = app.host?.state === 'paused' ? '▶ 계속하기' : '⏸ 일시정지';
});
$('#btnQuit').addEventListener('click', () => {
  const G = app.current, game = app.host?.game;
  // 댄스 녹화 중 그만하기: 그때까지 녹화한 동작을 저장
  if (G?.meta.id === 'dance' && G.meta.mode === 'record' && game && app.host.state === 'playing') {
    const r = game.result();
    app.host.stop();
    return showResult(G, { ...r, seconds: Math.round(app.host.elapsed || 0), accuracy: 0, camera: true });
  }
  app.host?.stop(); exitPlay();
});

/** 게임 화면에서 나가기: 나만의 퀴즈·댄스는 각자의 목록 화면으로 */
function exitPlay() {
  if (app.current?.meta.id === 'my-quiz') { closeModal(); show('maker'); startDwell(); return; }
  if (app.current?.meta.id === 'dance') { closeModal(); dance.open(); return; }
  backHome();
}

/** 댄스 결과(녹화 저장 / 오류 / 점수) */
function showDanceSpecial(G, r) {
  if (r.error) {
    dance.open();
    modal(`<h2>영상을 재생할 수 없어요</h2><p>${esc(r.error)}</p>
      <div class="modal-actions"><button class="btn primary" id="mBack">확인</button></div>`, (el) => { el.querySelector('#mBack').onclick = closeModal; });
    return true;
  }
  if (r.record) {
    const res = dance.saveRecording(G.meta.danceId, r.record);
    dance.open(res.ok ? '✅ 기준 동작을 저장했어요. 이제 학생들이 💃 따라하기를 할 수 있어요!' : '');
    modal(res.ok
      ? `<h2>📹 녹화 완료!</h2><div class="result-grid"><div><b>${Math.round(res.duration)}초</b>녹화 길이</div><div><b>${Math.round(res.valid * 100)}%</b>동작 인식률</div></div>
         ${res.valid < 0.7 ? '<p class="hint">⚠️ 인식률이 낮은 구간은 판정하지 않아요. 더 정확하게 하려면 밝은 곳에서 다시 녹화해 보세요.</p>' : '<p class="newbest">학생들이 이 동작을 기준으로 점수를 받아요.</p>'}
         <div class="modal-actions"><button class="btn primary" id="mOk">확인</button></div>`
      : `<h2>녹화를 저장하지 못했어요</h2><p>${esc(res.msg)}</p><div class="modal-actions"><button class="btn primary" id="mOk">확인</button></div>`,
    (el) => { el.querySelector('#mOk').onclick = closeModal; });
    return true;
  }
  return false;
}

function backHome() {
  closeModal();
  show('home');
  renderGrid();
  startDwell();
}

function showResult(G, r) {
  const m = G.meta;
  if (m.id === 'dance' && showDanceSpecial(G, r)) return;
  const isQuiz = m.id === 'my-quiz';
  const isDance = m.id === 'dance';
  const preview = !!app.playOpts?.preview;
  const bestKey = isQuiz ? `my-quiz:${m.quizSetId}` : isDance ? `dance:${m.danceId}` : m.id;
  const prevBest = preview ? 0 : store.best(bestKey, app.profile.nickname || undefined);
  if (!preview) {
    const rec = {
      at: Date.now(), nickname: app.profile.nickname || '익명', group: app.profile.group || '',
      game: bestKey, title: m.title, difficulty: isQuiz || isDance ? m.subject : DIFF[app.settings.difficulty], score: r.score,
      correct: r.correct, total: r.total, accuracy: r.accuracy, seconds: r.seconds, camera: r.camera, extra: r.extra || null,
    };
    store.addRecord(rec);
    if (isQuiz) store.addQuizStats(r.quizSetId, r.qstats);
  }
  if (isQuiz) show('maker'); else if (isDance) dance.open(); else { show('home'); renderGrid(); }
  const review = isQuiz && r.review?.length ? `
    <details class="review" open><summary>📒 오답 노트 (${r.review.length}문제)</summary><ol>
    ${r.review.slice(0, 20).map((v) => `<li><b>${esc(v.q)}</b><br><span class="bad">내 답: ${esc(v.your)}</span> · <span class="good">정답: ${esc(v.answer)}</span>${v.ex ? `<br><small>💡 ${esc(v.ex)}</small>` : ''}</li>`).join('')}
    </ol></details>` : isQuiz ? '<p class="newbest">💯 모든 문제를 맞혔어요!</p>' : '';
  const stars = r.accuracy >= 90 ? 3 : r.accuracy >= 60 ? 2 : 1;
  const extra = r.extra ? Object.entries(r.extra).map(([k, v]) => `<div><b>${esc(v)}</b>${esc(k)}</div>`).join('') : '';
  modal(`
    <h2>${m.emoji} ${esc(m.title)} ${preview ? '미리보기 ' : ''}결과</h2>
    ${preview ? '<p class="hint" style="text-align:center">👀 미리보기는 기록·통계에 저장되지 않아요.</p>' : ''}
    <div class="stars">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
    <div class="result-score">${r.score}점</div>
    ${!preview && r.score > prevBest ? '<p class="newbest">🎉 나의 최고 기록 경신!</p>' : prevBest ? `<p class="hint" style="text-align:center">나의 최고 기록: ${prevBest}점</p>` : ''}
    <div class="result-grid">
      <div><b>${r.correct}/${r.total}</b>${isQuiz ? '정답' : '성공'}</div>
      <div><b>${r.accuracy}%</b>정확도</div>
      <div><b>${r.seconds}초</b>플레이 시간</div>${extra}
    </div>
    ${review}
    <p class="hint" style="text-align:center">${stars === 3 ? '최고예요! 다음엔 더 높은 난이도에 도전해 볼까요?' : stars === 2 ? '잘했어요! 한 번 더 하면 별 3개도 가능해요.' : '좋은 시작이에요! 천천히 다시 도전해 봐요.'}</p>
    <div class="modal-actions">
      <button class="btn" id="mHome" data-dwell>${preview ? '✏️ 편집으로 돌아가기' : isQuiz ? '✏️ 문제집 목록' : isDance ? '💃 댄스 목록' : '🏠 게임 목록'}</button>
      <button class="btn primary big" id="mRetry" data-dwell>🔁 다시 하기</button>
    </div>`, (el) => {
    el.querySelector('#mHome').onclick = isQuiz || isDance ? exitPlay : backHome;
    el.querySelector('#mRetry').onclick = () => { closeModal(); startGame(G, r.camera, app.playOpts); };
  });
  startDwell();
}

$('#btnCheck').addEventListener('click', () => startGame(CameraCheck, true));

// ------------------------------------------------------------------ 설정
$('#btnSettings').addEventListener('click', openSettings);
async function openSettings() {
  const s = app.settings;
  const cams = await Vision.listCameras();
  modal(`
    <h2>⚙️ 설정</h2>
    <div class="field"><label>카메라<small>여러 대일 때 선택</small></label><select id="sCam"><option value="">기본 카메라</option>
      ${cams.map((c, i) => `<option value="${esc(c.deviceId)}" ${c.deviceId === s.deviceId ? 'selected' : ''}>${esc(c.label || '카메라 ' + (i + 1))}</option>`).join('')}</select></div>
    <div class="field"><label>거울 모드<small>내 오른손이 화면 오른쪽에 보여요</small></label><input type="checkbox" id="sMirror" ${s.mirror ? 'checked' : ''}></div>
    <div class="field"><label>뼈대(관절) 표시</label><input type="checkbox" id="sSkel" ${s.showSkeleton ? 'checked' : ''}></div>
    <div class="field"><label>카메라 화면 밝기</label><input type="range" id="sOpacity" min="0" max="1" step="0.05" value="${s.cameraOpacity}"></div>
    <div class="field"><label>인식 민감도<small>손가락이 잘 안 잡히면 높이세요</small></label><input type="range" id="sSens" min="0.6" max="1.4" step="0.05" value="${s.sensitivity}"></div>
    <div class="field"><label>움직임 부드럽게<small>높을수록 반응이 빠름</small></label><input type="range" id="sSmooth" min="0.2" max="1" step="0.05" value="${s.smoothing}"></div>
    <div class="field"><label>효과음 크기</label><input type="range" id="sVol" min="0" max="1" step="0.05" value="${s.volume}"></div>
    <div class="field"><label>손 커서로 메뉴 선택<small>검지를 버튼 위에 1.3초 머무르면 클릭</small></label><input type="checkbox" id="sDwell" ${s.dwellSelect ? 'checked' : ''}></div>
    <div class="field"><label>GPU 가속<small>오래된 PC에서 오류가 나면 끄세요(새로고침 필요)</small></label><input type="checkbox" id="sGpu" ${s.gpu ? 'checked' : ''}></div>
    <div class="modal-actions"><button class="btn" id="sReset">기본값</button><button class="btn primary" id="sSave">저장</button></div>`, (el) => {
    el.querySelector('#sReset').onclick = () => { app.settings = { ...DEFAULT_SETTINGS }; store.setSettings(app.settings); closeModal(); openSettings(); };
    el.querySelector('#sSave').onclick = async () => {
      const camChanged = el.querySelector('#sCam').value !== s.deviceId;
      Object.assign(app.settings, {
        deviceId: el.querySelector('#sCam').value,
        mirror: el.querySelector('#sMirror').checked,
        showSkeleton: el.querySelector('#sSkel').checked,
        cameraOpacity: Number(el.querySelector('#sOpacity').value),
        sensitivity: Number(el.querySelector('#sSens').value),
        smoothing: Number(el.querySelector('#sSmooth').value),
        volume: Number(el.querySelector('#sVol').value),
        dwellSelect: el.querySelector('#sDwell').checked,
        gpu: el.querySelector('#sGpu').checked,
      });
      store.setSettings(app.settings);
      app.audio.volume = app.settings.volume;
      closeModal();
      if (camChanged && app.vision.hasCamera) { cameraOff(); await cameraOn(); }
      startDwell();
    };
  });
}

// ------------------------------------------------------------------ 손 커서(드웰) 메뉴 선택
const dwell = { raf: 0, target: null, t: 0, last: 0 };
async function startDwell() {
  stopDwell();
  if (!app.settings.dwellSelect || !app.vision.hasCamera) return;
  try { await app.vision.ensure('hand'); } catch { return; }
  dwell.last = performance.now();
  const cursor = $('#dwellCursor'), ringEl = $('#dwellRing');
  const loop = (now) => {
    dwell.raf = requestAnimationFrame(loop);
    const dt = (now - dwell.last) / 1000; dwell.last = now;
    if ($('#play').classList.contains('active') || $('#teacher').classList.contains('active')) return hideCursor();
    const det = app.vision.detect({ hand: true });
    if (!det.fresh) return;
    const hd = det.hands[0];
    if (!hd) return hideCursor();
    const tip = hd.lm[8];
    const nx = app.settings.mirror ? 1 - tip.x : tip.x;
    const x = Math.min(1, Math.max(0, (nx - 0.15) / 0.7)) * innerWidth;
    const y = Math.min(1, Math.max(0, (tip.y - 0.15) / 0.7)) * innerHeight;
    cursor.classList.remove('hidden');
    cursor.style.left = x + 'px'; cursor.style.top = y + 'px';
    const el = document.elementFromPoint(x, y)?.closest('[data-dwell]');
    if (el !== dwell.target) { dwell.target?.classList.remove('dwell-hot'); dwell.target = el; dwell.t = 0; el?.classList.add('dwell-hot'); }
    if (el) {
      dwell.t += Math.min(dt, 0.1);
      const p = Math.min(1, dwell.t / 1.3);
      ringEl.style.strokeDashoffset = String(113 * (1 - p));
      if (p >= 1) { dwell.t = -1.2; el.classList.remove('dwell-hot'); app.audio.play('pop'); el.click(); dwell.target = null; }
    } else ringEl.style.strokeDashoffset = '113';
  };
  const hideCursor = () => { cursor.classList.add('hidden'); dwell.target?.classList.remove('dwell-hot'); dwell.target = null; };
  dwell.raf = requestAnimationFrame(loop);
}
function stopDwell() {
  cancelAnimationFrame(dwell.raf);
  $('#dwellCursor').classList.add('hidden');
  dwell.target?.classList.remove('dwell-hot'); dwell.target = null;
}

// ------------------------------------------------------------------ 교사 관리
$('#btnTeacher').addEventListener('click', () => askPin(openTeacher));

/** 교사 PIN 확인 후 onOk 실행 (이번 실행 동안 교사 모드 유지) */
function askPin(onOk, reason = '') {
  if (app.teacherUnlocked) return onOk();
  const first = !store.hasPin();
  modal(`<h2>👩‍🏫 교사 인증</h2>
    ${reason ? `<p class="sub">${esc(reason)}</p>` : ''}
    <p class="sub">${first ? '처음 사용합니다. 교사용 PIN(숫자 4~8자리)을 설정해 주세요.' : '교사용 PIN을 입력해 주세요.'}</p>
    <input id="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="off" style="width:100%;padding:12px;border-radius:12px;background:rgba(0,0,0,.3);border:1px solid var(--line);font-size:22px;letter-spacing:6px">
    ${first ? '<input id="pin2" type="password" inputmode="numeric" maxlength="8" placeholder="PIN 다시 입력" style="width:100%;margin-top:8px;padding:12px;border-radius:12px;background:rgba(0,0,0,.3);border:1px solid var(--line);font-size:22px">' : ''}
    <p id="pinMsg" class="msg err"></p>
    <p class="hint">※ PIN은 학생의 실수로 인한 변경을 막는 간단한 잠금입니다. PIN을 잊으면 브라우저 데이터 삭제 후 다시 설정하세요(기록도 함께 삭제됨).</p>
    <div class="modal-actions"><button class="btn" id="pCancel">취소</button><button class="btn primary" id="pOk">확인</button></div>`, (el) => {
    const pin = el.querySelector('#pin'); pin.focus();
    const ok = async () => {
      const v = pin.value.trim();
      if (!/^\d{4,8}$/.test(v)) { el.querySelector('#pinMsg').textContent = '숫자 4~8자리로 입력해 주세요.'; return; }
      if (first) {
        if (v !== el.querySelector('#pin2').value.trim()) { el.querySelector('#pinMsg').textContent = 'PIN이 서로 달라요.'; return; }
        await store.setPin(v);
      } else if (!(await store.checkPin(v))) { el.querySelector('#pinMsg').textContent = 'PIN이 올바르지 않아요.'; pin.value = ''; return; }
      app.teacherUnlocked = true;
      closeModal(); onOk();
    };
    el.querySelector('#pOk').onclick = ok;
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); });
    el.querySelector('#pCancel').onclick = closeModal;
  });
}

function openTeacher() {
  stopDwell();
  show('teacher');
  $('#recGame').innerHTML = '<option value="">모든 게임</option><option value="my-quiz">✏️ 나만의 퀴즈 (전체)</option><option value="dance">💃 댄스 (전체)</option>' + GAMES.map((G) => `<option value="${G.meta.id}">${esc(G.meta.title)}</option>`).join('');
  $('#groupName').value = app.profile.group || '';
  $('#allowMaker').checked = !!app.content.allowStudentMaker;
  renderRecords(); renderOx(); renderBubbles(); renderQuizAnalysis();
}
$('#btnTeacherBack').addEventListener('click', () => { app.teacherUnlocked = false; backHome(); });

// 나만의 퀴즈 문항 분석
function renderQuizAnalysis() {
  const sets = app.content.quizSets;
  const sel = $('#qaSet');
  const cur = sel.value;
  sel.innerHTML = sets.map((s) => `<option value="${esc(s.id)}">${esc(s.title)} (${s.questions.length}문제)</option>`).join('');
  if (sets.some((s) => s.id === cur)) sel.value = cur;
  const set = sets.find((s) => s.id === sel.value);
  $('#qaBody').innerHTML = set ? quizAnalysisHtml(set, store.getQuizStats(set.id), esc) : '<p class="hint">문제집이 없어요. 홈 화면의 ✏️ 나만의 퀴즈에서 만들어 보세요.</p>';
}
$('#qaSet').addEventListener('change', renderQuizAnalysis);
$('#btnQaReset').addEventListener('click', () => {
  const id = $('#qaSet').value;
  if (id && confirm('이 문제집의 문항 통계를 초기화할까요?')) { store.clearQuizStats(id); renderQuizAnalysis(); }
});
$('#btnQaOpen').addEventListener('click', () => openMaker());
$('#allowMaker').addEventListener('change', (e) => {
  app.content.allowStudentMaker = e.target.checked; store.setContent(app.content); app.content = store.getContent();
  adminMsg(e.target.checked ? '✅ 학생도 문제를 만들 수 있어요' : '🔒 문제 만들기는 교사 PIN이 필요해요 (풀기는 누구나 가능)');
});
$$('.tab').forEach((t) => t.addEventListener('click', () => {
  $$('.tab').forEach((x) => x.classList.toggle('active', x === t));
  $$('.tab-body').forEach((b) => b.classList.toggle('hidden', b.id !== 'tab-' + t.dataset.tab));
}));

function filteredRecords() {
  const g = $('#recGame').value, n = $('#recName').value.trim();
  const gameOk = (r) => !g || r.game === g || ((g === 'my-quiz' || g === 'dance') && String(r.game).startsWith(g + ':'));
  return store.getRecords().filter((r) => gameOk(r) && (!n || String(r.nickname).includes(n))).reverse();
}
function renderRecords() {
  const list = filteredRecords();
  const players = new Set(list.map((r) => r.nickname)).size;
  const avgAcc = list.length ? Math.round(list.reduce((s, r) => s + (r.accuracy || 0), 0) / list.length) : 0;
  const mins = Math.round(list.reduce((s, r) => s + (r.seconds || 0), 0) / 60);
  $('#recSummary').innerHTML = `<div>플레이 <b>${list.length}</b>회</div><div>참여 <b>${players}</b>명</div><div>평균 정확도 <b>${avgAcc}%</b></div><div>총 활동 <b>${mins}</b>분</div>`;
  $('#recTable tbody').innerHTML = list.slice(0, 500).map((r) => `<tr><td>${esc(new Date(r.at).toLocaleString('ko-KR'))}</td><td>${esc(r.nickname)}</td><td>${esc(r.group)}</td><td>${esc(r.title)}</td><td>${esc(r.difficulty)}</td><td>${r.score}</td><td>${r.accuracy}% (${r.correct}/${r.total})</td><td>${r.seconds}초</td><td>${r.camera ? '📷 모션' : '⌨️'}</td></tr>`).join('') || '<tr><td colspan="9">아직 기록이 없어요.</td></tr>';
}
$('#recGame').addEventListener('change', renderRecords);
$('#recName').addEventListener('input', renderRecords);
$('#btnExport').addEventListener('click', () => {
  download(`모션아케이드_학습기록_${new Date().toISOString().slice(0, 10)}.csv`, toCSV(filteredRecords()), 'text/csv;charset=utf-8');
});
$('#btnClearRec').addEventListener('click', () => {
  if (confirm('모든 학습 기록을 삭제할까요? 되돌릴 수 없어요.\n(필요하면 먼저 CSV로 내보내세요)')) { store.clearRecords(); renderRecords(); }
});

function renderOx() {
  $('#oxText').value = app.content.ox.map((i) => `${i.q} | ${i.a}${i.ex ? ' | ' + i.ex : ''}`).join('\n');
}
$('#btnOxSave').addEventListener('click', () => {
  const lines = $('#oxText').value.split('\n').map((l) => l.trim()).filter(Boolean);
  const bad = [];
  const ox = lines.map((l, i) => {
    const [q, a, ...ex] = l.split('|').map((x) => x.trim());
    if (!q || !/^[OoXx]$/.test(a || '')) bad.push(i + 1);
    return { q, a: (a || '').toUpperCase(), ex: ex.join(' | ') };
  });
  const msg = $('#oxMsg');
  if (bad.length) { msg.className = 'msg err'; msg.textContent = `${bad.slice(0, 5).join(', ')}번째 줄 형식을 확인해 주세요 (문장 | O 또는 X).`; return; }
  if (ox.length < 3) { msg.className = 'msg err'; msg.textContent = '문항은 3개 이상 필요해요.'; return; }
  app.content = sanitizeContent({ ...app.content, ox });
  store.setContent(app.content);
  msg.className = 'msg'; msg.textContent = `✅ ${app.content.ox.length}개 문항 저장 완료`;
});

function renderBubbles() {
  const sets = app.content.bubbleSets;
  $('#bubbleActive').innerHTML = `<option value="-1">🎲 무작위</option>` + sets.map((s, i) => `<option value="${i}" ${i === app.content.activeBubbleSet ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
  $('#bubbleList').innerHTML = sets.map((s, i) => `<div class="bubble-item"><div><b>${esc(s.name)}</b>
    <small>${s.generator ? '숫자 자동 생성' : `정답: ${esc(s.targets.join(', '))}<br>오답: ${esc(s.distractors.join(', '))}`}</small></div>
    <button class="btn small danger" data-del="${i}">삭제</button></div>`).join('');
  $$('#bubbleList [data-del]').forEach((b) => b.addEventListener('click', () => {
    if (app.content.bubbleSets.length <= 1) return alert('주제는 1개 이상 있어야 해요.');
    app.content.bubbleSets.splice(Number(b.dataset.del), 1);
    app.content.activeBubbleSet = -1;
    app.content = sanitizeContent(app.content); store.setContent(app.content); renderBubbles();
  }));
}
$('#bubbleActive').addEventListener('change', (e) => {
  app.content.activeBubbleSet = Number(e.target.value); store.setContent(app.content);
});
$('#btnBubbleAdd').addEventListener('click', () => {
  const split = (v) => v.split(/[,，]/).map((x) => x.trim()).filter(Boolean);
  const set = { name: $('#bName').value.trim(), targets: split($('#bTargets').value), distractors: split($('#bDistractors').value) };
  const msg = $('#bMsg');
  if (!set.name || set.targets.length < 2 || set.distractors.length < 2) { msg.className = 'msg err'; msg.textContent = '이름과 정답·오답 낱말을 각각 2개 이상 입력해 주세요.'; return; }
  app.content.bubbleSets.push(set);
  app.content = sanitizeContent(app.content); store.setContent(app.content);
  $('#bName').value = $('#bTargets').value = $('#bDistractors').value = '';
  msg.className = 'msg'; msg.textContent = '✅ 추가했어요'; renderBubbles();
});

$('#btnGroupSave').addEventListener('click', () => {
  app.profile.group = $('#groupName').value.trim(); store.setProfile(app.profile); adminMsg('✅ 저장했어요');
});
$('#btnContentExport').addEventListener('click', () => download('모션아케이드_콘텐츠.json', JSON.stringify(app.content, null, 2), 'application/json'));
$('#contentImport').addEventListener('change', async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try {
    if (f.size > 1_000_000) throw new Error('파일이 너무 커요');
    const data = JSON.parse(await f.text());
    // 파일에 나만의 퀴즈가 없으면 현재 문제집·설정을 유지
    if (!Array.isArray(data.quizSets)) data.quizSets = app.content.quizSets;
    if (typeof data.allowStudentMaker !== 'boolean') data.allowStudentMaker = app.content.allowStudentMaker;
    app.content = sanitizeContent(data);
    store.setContent(app.content); renderOx(); renderBubbles(); renderQuizAnalysis(); adminMsg('✅ 콘텐츠를 불러왔어요');
  } catch (err) { adminMsg('불러오기 실패: ' + err.message, true); }
  e.target.value = '';
});
$('#btnContentReset').addEventListener('click', () => {
  if (!confirm('OX 문항과 버블 주제를 기본값으로 되돌릴까요?\n(나만의 퀴즈 문제집은 그대로 유지돼요)')) return;
  const keep = { quizSets: app.content.quizSets, allowStudentMaker: app.content.allowStudentMaker };
  store.resetContent(); app.content = sanitizeContent({ ...store.getContent(), ...keep }); store.setContent(app.content);
  renderOx(); renderBubbles(); adminMsg('✅ 기본 콘텐츠로 초기화했어요');
});
$('#btnPinChange').addEventListener('click', async () => {
  const v = $('#newPin').value.trim();
  if (!/^\d{4,8}$/.test(v)) return adminMsg('PIN은 숫자 4~8자리예요.', true);
  await store.setPin(v); $('#newPin').value = ''; adminMsg('✅ PIN을 변경했어요');
});
function adminMsg(t, err) { const m = $('#adminMsg'); m.textContent = t; m.className = 'msg' + (err ? ' err' : ''); }

function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ------------------------------------------------------------------ 안내
$('#btnPrivacy').addEventListener('click', () => modal(`
  <h2>🔒 개인정보 · 안전 안내</h2>
  <ul>
    <li><b>영상은 저장·전송되지 않습니다.</b> 카메라 영상은 이 브라우저 안에서 실시간으로 관절 위치만 계산하고 즉시 버립니다.</li>
    <li>학습 기록(닉네임, 점수, 정확도)은 <b>이 컴퓨터의 브라우저에만</b> 저장됩니다. 실명 대신 닉네임·번호 사용을 권장합니다.</li>
    <li>인식 엔진(MediaPipe, Apache-2.0)은 처음 실행 시 인터넷에서 내려받아 캐시합니다. 오프라인 패키지를 설치하면 외부 접속 없이 동작합니다.</li>
    <li><b>안전:</b> 전신 게임 전 주변 2m 안의 책상·의자를 치우고, 미끄럽지 않은 바닥에서 하세요. 어지럽거나 아프면 바로 멈춥니다.</li>
    <li>몸이 불편한 학생은 ‘카메라 없이’ 모드(키보드·마우스·터치)로 함께 참여할 수 있습니다.</li>
  </ul>
  <div class="modal-actions"><button class="btn primary" id="mOk">확인</button></div>`, (el) => { el.querySelector('#mOk').onclick = closeModal; }));
$('#btnAbout').addEventListener('click', () => modal(`
  <h2>ⓘ 무브런 모션 아케이드</h2>
  <p>버전 ${VERSION}</p>
  <p>웹캠만으로 손가락·손모양·팔·전신 동작을 인식하는 교실용 학습 게임 모음입니다. 설치 없이 크롬/엣지 브라우저에서 실행됩니다.</p>
  <ul>${GAMES.map((G) => `<li>${G.meta.emoji} <b>${esc(G.meta.title)}</b> — ${esc(G.meta.category)} · ${esc(G.meta.subject)}</li>`).join('')}</ul>
  <p class="hint">오픈소스: MediaPipe Tasks Vision (Apache License 2.0, Google). 효과음은 실시간 합성음으로 외부 음원을 사용하지 않습니다.</p>
  <div class="modal-actions"><button class="btn primary" id="mOk">닫기</button></div>`, (el) => { el.querySelector('#mOk').onclick = closeModal; }));

// ------------------------------------------------------------------ 나만의 퀴즈 화면 연결
maker = initMaker({
  app, store, modal, closeModal, show, startGame, esc, download, $,
  canEdit: canEditQuiz,
  unlock: (cb) => askPin(cb, '문제를 만들거나 수정하려면 선생님 인증이 필요해요.'),
});
dance = initDance({
  app, store, modal, closeModal, show, startGame, esc, download, $,
  canEdit: canEditQuiz,
  unlock: (cb) => askPin(cb, '댄스를 등록하거나 기준 동작을 녹화하려면 선생님 인증이 필요해요.'),
});
$('#btnDanceBack').addEventListener('click', backHome);
$('#btnMakerBack').addEventListener('click', () => {
  if (maker.editing && !confirm('저장하지 않은 문제가 있어요. 나갈까요?')) return;
  backHome();
});

// ------------------------------------------------------------------ 시작
$('#ver').textContent = 'v' + VERSION;
renderGrid();
if (!window.isSecureContext) camStatus('⚠️ 이 주소에서는 카메라를 쓸 수 없어요. start.bat 으로 실행하거나 https 주소로 접속해 주세요.', 'err');
else if (location.protocol === 'file:') camStatus('ℹ️ 파일로 바로 열었어요. 카메라가 안 켜지면 start.bat 으로 실행해 주세요. (카메라 없이 체험 가능)');
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('SW 등록 실패', e));
}
window.__app = app; // 디버그용
