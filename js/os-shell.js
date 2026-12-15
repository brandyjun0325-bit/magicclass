/* CLASS·OS 메인 셸 — 모든 프로그램을 CLASS·OS 창으로 바로 열고, 자료·결과를 서로 잇기
   - 통합 프로그램 바: 학급 운영 · 수업 자료 · 수업 프로그램을 한 번에 (새 결과·확인할 일 배지)
   - 결과함: 모든 프로그램에서 나온 결과가 바로 보이고, 누르면 그 자리로
   - 통합 세컨드 브레인: 자료·성취기준·과제·프로그램이 어떻게 이어졌는지 지도로, 누르면 바로 열기
   - 숨은 엔진(매직클래스+)이 CLASS·OS ↔ 매직클래스+ ↔ 원본 매직클래스 ↔ 나침반·무브런 자료를 계속 맞춤 */
(function () {
  'use strict';
  const h = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const qs = (s, r) => (r || document).querySelector(s);
  const ago = ts => { const m = Math.round((Date.now() - ts) / 60000); if (m < 1) return '방금'; if (m < 60) return m + '분 전'; const hh = Math.round(m / 60); if (hh < 24) return hh + '시간 전'; const d = Math.round(hh / 24); return d < 8 ? d + '일 전' : new Date(ts).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' }); };
  const say = (t, ic) => { try { toast(t, ic || 'fa-link'); } catch (e) { } };

  /* ---------------- 프로그램 ---------------- */
  const MCU = route => `classroom.html?embed=1#${route}`;
  const APU = (app, a) => `classroom.html?embed=1&for=${app}${a.lib ? '&lib=' + encodeURIComponent(a.lib) : ''}${a.tab ? '&tab=' + encodeURIComponent(a.tab) : ''}${a.codes ? '&codes=' + encodeURIComponent(a.codes) : ''}#open-${app}`;
  const P = [
    // 매직클래스 (원래 화면·메뉴 그대로) — 모두 같은 매직클래스 창에서 해당 메뉴를 열어요
    { id: 'magic', g: '매직클래스', mag: 'students', name: '매직클래스', fa: 'fa-wand-magic-sparkles', c: '#6366f1', d: '학생·출석·제출·과제·과제 현황·상담·매직 점수·외부 자료 (원래 화면 그대로)' },
    { id: 'talk', g: '매직클래스', mag: 'talk', name: 'Magic TALK', fa: 'fa-comments', c: '#818cf8', d: '실시간 학급 소통·질문·익명창·AI 답변' },
    { id: 'game', g: '매직클래스', mag: 'quiz', name: '학생출제 퀴즈·게임', fa: 'fa-gamepad', c: '#a855f7', d: '학생이 낸 문제로 카훗형·방탈출·블록 오비' },
    { id: 'tool', g: '매직클래스', mag: 'tool', name: 'Magic TOOL', fa: 'fa-hand-pointer', c: '#4f46e5', d: '그림 답변·OX·객관식·화이트보드·타이머' },
    { id: 'mastery', g: '매직클래스', mag: 'mastery', name: '완전 학습', fa: 'fa-book-open', c: '#4338ca', d: '중요 개념·한자·복습 슬라이드 · 매직톡 자료' },
    { id: 'points', g: '매직클래스', mag: 'points', name: '매직 점수', fa: 'fa-star', c: '#eab308', d: '칭찬/노력 · 종합 리포트 · 안내장' },
    // 수업 플러스 (매직클래스에 없는 학급 기능)
    { id: 'mc', g: '수업 플러스', name: '오늘', fa: 'fa-sun', c: '#22c55e', d: '오늘 시간표·마음 돌봄·할 일 한눈에', url: a => MCU(a.route || 'today') },
    { id: 'board', g: '수업 플러스', name: '성장 대시보드', fa: 'fa-chart-line', c: '#0ea5e9', d: '모든 프로그램의 결과·점수를 학생별로 한눈에', url: a => MCU(a.route || 'board') },
    { id: 'studio', g: '수업 플러스', name: '캐릭터 스튜디오', fa: 'fa-palette', c: '#ec4899', d: '학생마다 캐릭터 하나 → 모든 프로그램에 같은 모습', url: a => MCU(a.route || 'studio') },
    { id: 'diary', g: '수업 플러스', name: '마음일기', fa: 'fa-heart', c: '#f43f5e', d: '학생 마음 기록·답장·돌봄 알림', url: () => MCU('diary') },
    { id: 'shop', g: '수업 플러스', name: '리워드 상점', fa: 'fa-gift', c: '#f59e0b', d: '매직 점수로 쿠폰 교환', url: () => MCU('shop') },
    { id: 'kiosk', g: '수업 플러스', name: '학생 키오스크', fa: 'fa-tablet-screen-button', c: '#14b8a6', d: '학생 태블릿: 마음일기·과제·퀴즈·글쓰기', tab: 'classroom.html#kiosk' },
    // 수업 자료
    { id: 'make', g: '수업 자료', name: '자료 만들기', fa: 'fa-wand-sparkles', c: '#10b981', d: '엑셀·붙여넣기·AI로 퀴즈·낱말·수업안', url: a => MCU(a.route || 'make') },
    { id: 'lib', g: '수업 자료', name: '자료창고', fa: 'fa-box-archive', c: '#64748b', d: '모든 프로그램의 자료가 모이는 곳', url: a => MCU(a.route || 'lib') },
    { id: 'curri', g: '수업 자료', name: '교육과정', fa: 'fa-flag', c: '#0ea5e9', d: '성취기준 탐색·바구니·자료 없는 성취기준', url: a => MCU(a.route || 'curri') },
    { id: 'write', g: '수업 자료', name: '글쓰기 숲', fa: 'fa-pen-nib', c: '#16a34a', d: '글감 → 학생 글 → 피드백 → 문집 · 글숲 서버', url: a => MCU(a.route || 'write') },
    // 수업 프로그램
    { id: 'chroma', g: '수업 프로그램', app: 'chroma', name: '크로마키 교실무대', fa: 'fa-clapperboard', c: '#ec4899', d: '차시표 → 장면 자동 등록' },
    { id: 'compass', g: '수업 프로그램', app: 'compass', name: '교육과정 나침반', fa: 'fa-compass', c: '#1d4ed8', d: '성취기준 바구니·프로젝트 ↔ 자료창고' },
    { id: 'voicecanvas', g: '수업 프로그램', app: 'voicecanvas', name: 'VoiceCanvas AI', fa: 'fa-microphone-lines', c: '#7c3aed', d: '글·대본 → AI 음성·말하는 사진' },
    { id: 'moverun', g: '수업 프로그램', app: 'moverun', name: '무브런', fa: 'fa-person-running', c: '#f97316', d: '퀴즈를 몸으로 · 기록 → 매직 점수' },
    { id: 'edugame', g: '수업 프로그램', app: 'edugame', name: '에듀 게임 스테이션', fa: 'fa-gamepad', c: '#8b5cf6', d: '게임 15종 + 퀴즈 · 기록 → 매직 점수' },
    { id: 'photo3d', g: '수업 프로그램', app: 'photo3d', name: '사진·자막 3D 스튜디오', fa: 'fa-cube', c: '#06b6d4', d: '사진·글자 → 3D 모델 · 이름표 · 3D 프린터' },
    { id: 'radio', g: '수업 프로그램', app: 'radio', name: '고전 라디오', fa: 'fa-headphones', c: '#ff8a3d', d: '세계 고전 150 듣기 → 대본·글감·퀴즈' },
    { id: 'cloudquest', g: '수업 프로그램', app: 'cloudquest', name: '구름섬 지식 탐험대', fa: 'fa-cloud-sun', c: '#0ea5e9', d: '3D 섬 탐험 퀴즈 · 번호+PIN 로그인 · 결과 → 대시보드' },
    { id: 'dotgame', g: '수업 프로그램', app: 'dotgame', name: '도트 게임 메이커', fa: 'fa-ghost', c: '#ef4444', d: '픽셀 게임 만들기 · 클래스 입장 · 기록 → 매직 점수' },
    { id: 'dreamjob', g: '수업 프로그램', app: 'dreamjob', name: '꿈잡 키우기', fa: 'fa-user-astronaut', c: '#14b8a6', d: '36가지 직업 체험 진로 게임 · 흥미 유형·꿈 직업' },
    { id: 'persona', g: '수업 프로그램', name: '페르소나 스쿨', fa: 'fa-school', c: '#6366f1', d: '내 PC 서버 · 학생 기기로 AI 페르소나 학급', url: a => MCU(a.route || 'persona') },
    { id: 'geulsup', g: '수업 프로그램', name: '글숲 서버', fa: 'fa-tree', c: '#15803d', d: '학생 기기로 글쓰기 (허브)', url: () => MCU('gs') },
    { id: 'apps', g: '수업 프로그램', name: '모든 프로그램', fa: 'fa-grip', c: '#94a3b8', d: '소리랩·웹 프로그램·내 PC 프로그램', url: () => MCU('apps') }
  ];
  P.forEach(p => { if (p.app) p.url = a => APU(p.app, a); });
  const byId = Object.fromEntries(P.map(p => [p.id, p]));
  const APP2P = { chroma: 'chroma', compass: 'compass', voicecanvas: 'voicecanvas', moverun: 'moverun', magicclass: 'magic', geulsup: 'geulsup', classos: null, edugame: 'edugame', photo3d: 'photo3d', radio: 'radio', cloudquest: 'cloudquest', dotgame: 'dotgame', dreamjob: 'dreamjob', persona: 'persona' };

  /* 각 프로그램을 CLASS·OS 창으로 */
  P.filter(p => p.url).forEach(p => {
    APPS['x_' + p.id] = {
      title: p.name, icon: p.fa, sub: p.d, w: 1280, h: 820,
      render(b, a, w) {
        let f = qs('iframe.osx', b);
        if (!f) {
          b.innerHTML = `<iframe class="osx" src="${h(p.url(a))}" title="${h(p.name)}" allow="camera; microphone; fullscreen; clipboard-read; clipboard-write; autoplay; display-capture"></iframe>`;
          w.el.classList.add('osx-win');
          ['route', 'lib', 'tab', 'codes'].forEach(k => delete a[k]);
          return;
        }
        const cw = f.contentWindow, M = cw && cw.MC;
        try {
          if (a.route && M) M.go(a.route);
          else if ((a.lib || a.tab) && M && M.frameApi && p.app) { if (a.lib) M.frameApi.send({ lib: M.Lib.get(a.lib) }); if (a.tab && M.MagicOrig) M.MagicOrig.go(M.frameApi.win, a.tab, M.frameApi); }
          else if (a.route || a.lib || a.tab) f.src = p.url(a);
        } catch (e) { f.src = p.url(a); }
        ['route', 'lib', 'tab', 'codes'].forEach(k => delete a[k]);
      }
    };
  });

  /* 매직클래스: 원래 화면 그대로 한 창에서, 메뉴만 바꿔 열기 */
  APPS.x_magic = {
    title: '매직클래스', icon: 'fa-wand-magic-sparkles', sub: '원래 매직클래스 화면 · 학생·출결·과제·점수는 다른 프로그램과 자동으로 같은 학급', w: 1320, h: 840,
    render(b, a, w) {
      const tab = a.tab || 'students';
      if (a.lib) { try { const M = E(), x = M && M.Lib.get(a.lib); const n = x && eng.contentWindow.MagicSync ? eng.contentWindow.MagicSync.pushWords(x) : 0; if (n) say(`'${x.title}' ${n}개 낱말을 완전 학습에 넣었어요`, 'fa-book-open'); } catch (e) { } }
      let f = qs('iframe.osx', b);
      if (!f) {
        b.innerHTML = `<iframe class="osx" src="integrated/magicclass/index.html#${h(tab)}" title="매직클래스" allow="camera; microphone; fullscreen; clipboard-read; clipboard-write; autoplay"></iframe>`;
        w.el.classList.add('osx-win');
      } else if (a.tab) {
        try { const cw = f.contentWindow; if (cw.location.hash === '#' + tab) cw.MagicLink && cw.MagicLink.go(tab); else cw.location.hash = tab; } catch (e) { f.src = 'integrated/magicclass/index.html#' + tab; }
      }
      delete a.tab; delete a.lib;
    }
  };
  /** 어디서든 프로그램 열기: OS.open('lib', {route:'lib-L1'}) · OS.open('chroma', {lib:'L1'}) */
  function open(id, a) {
    a = a || {};
    const p = byId[id] || byId[APP2P[id]];
    if (!p) { if (APPS[id]) return openApp(id, a); return; }
    if (p.tab) return window.open(p.tab, '_blank');
    if (p.mag) return openApp('x_magic', { tab: a.lib ? 'mastery' : (a.tab || p.mag), lib: a.lib });
    return openApp('x_' + p.id, Object.assign({}, a));
  }
  /** 지도·결과함의 대상 열기 */
  function openTarget(o) {
    if (!o) return;
    if (o.os) return openApp(o.os, {});
    if (o.app) return open(o.app, o);
    const r = o.route || '';
    if (r === 'kiosk') return open('kiosk');
    if (/^mc-/.test(r)) return open('magic', { tab: r.slice(3) });
    const id = /^lib/.test(r) ? 'lib' : /^curri/.test(r) ? 'curri' : /^(write|gs)/.test(r) ? 'write' : /^make/.test(r) ? 'make' : /^diary/.test(r) ? 'diary' : 'mc';
    open(id, { route: r });
  }
  window.OS = { open, openTarget, get S() { return S; }, save: () => save(), refresh: () => tickSoon(0), canOpen: id => !!(byId[id] || byId[APP2P[id]]) };

  /* ---------------- 숨은 엔진 ---------------- */
  const eng = document.createElement('iframe');
  eng.src = 'classroom.html?engine=1'; eng.title = '통합 엔진'; eng.setAttribute('aria-hidden', 'true'); eng.tabIndex = -1;
  eng.style.cssText = 'position:fixed;width:1px;height:1px;left:-9px;top:-9px;opacity:0;pointer-events:none;border:0';
  document.body.appendChild(eng);
  const E = () => { try { const M = eng.contentWindow && eng.contentWindow.MC; return M && M.Bridge ? M : null; } catch (e) { return null; } };

  let tmr = null, lastFeed = '', ready = false;
  function tickSoon(ms) { clearTimeout(tmr); tmr = setTimeout(tick, ms == null ? 400 : ms); }
  let tries = 0;
  function tick() {
    const M = E(); if (!M) { if (++tries === 8) paintBarOnly(); return tickSoon(tries > 20 ? 5000 : 800); }
    try {
      M.State.reload();
      M.Bridge.auto();
      const r = M.Bridge.syncOS(S);
      if (r.os) { save(); refreshWins('students', 'attendance', 'counsel', 'brain'); }
      if (M.syncCompanions && !ready) M.syncCompanions();
      if (!ready) { ready = true; firstRun(M); }
      profile(M);
      if (syncTT(M)) save();
      paint(M);
    } catch (e) { console.warn('통합 엔진', e); }
    tickSoon(4000);
  }
  eng.addEventListener('load', () => tickSoon(100));
  window.addEventListener('storage', e => { if (e.key && /^(magicclass-plus:v1|magic_|ma\.|cc2022_compass|eduquiz:|cloudquest\.v1|dotGameMaker\.v1\.classes|dreamjob\.v1)/.test(e.key)) tickSoon(500); });

  /** 시간표: 매직클래스+ 시간표(교시 시각 포함)를 CLASS·OS 시간표로 */
  function syncTT(M) {
    const tt = M.S().timetable; if (!tt || !tt.periods || typeof PERIODS === 'undefined') return false;
    const rows = tt.periods.map((p, i) => ({ p, i })).filter(x => !/점심/.test(x.p[0])).slice(0, 9);
    const per = rows.map(x => [x.p[1], x.p[2]]);
    const next = {}; for (let wd = 1; wd <= 5; wd++) next[wd] = rows.map(x => ((tt.days || {})[wd] || [])[x.i] || '');
    if (JSON.stringify(per) === JSON.stringify(PERIODS) && JSON.stringify(next) === JSON.stringify(S.tt)) return false;
    PERIODS.splice(0, PERIODS.length, ...per); S.tt = next; return true;
  }
  /** 이름표: 매직클래스+ 학급 정보를 CLASS·OS에도 */
  function profile(M) {
    const c = M.S().cls || {}; if (typeof TEACHER === 'undefined') return;
    const name = String(c.teacher || '').replace(/\s*선생님$/, '');
    Object.assign(TEACHER, { name: name || '선생님', cls: c.name || '우리 반', school: c.school || '' });
    TEACHER.line = [c.school, c.name || '우리 반', name ? name + ' 선생님' : ''].filter(Boolean).join(' · ');
    const el = qs('#osProf'); if (el && el.textContent !== TEACHER.line) el.textContent = TEACHER.line;
  }
  function firstRun(M) {
    // 첫 화면은 언제나 CLASS·OS. 예시 반이면 통합 프로그램 칸 위에 시작 안내만 보여요.
    localStorage.setItem('magicclass-plus:welcome', '1');
  }

  /* ---------------- 대시보드: 통합 프로그램 바 ---------------- */
  const main = qs('main');
  const bar = document.createElement('section');
  bar.id = 'osxBar'; bar.className = 'sec osx-bar fade-up';
  main.parentNode.insertBefore(bar, main);
  function badges(M) {
    const st = M.S(), b = {};
    const sub = (st.writings || []).filter(w => w.status === 'submitted').length; if (sub) b.write = [sub, '확인할 글'];
    const care = M.Class.careList().length; if (care) b.diary = [care, '살필 학생'];
    const pend = M.Bridge.moverunPending().length; if (pend) b.moverun = [pend, '새 기록'];
    const egp = M.Bridge.edugamePending ? M.Bridge.edugamePending().length : 0; if (egp) b.edugame = [egp, '새 기록'];
    const mp = M.Bridge.morePending ? M.Bridge.morePending() : {}; Object.entries(mp).forEach(([k, v]) => { if (v) b[k] = [v, '새 기록']; });
    const songs = (st.lib || []).reduce((n, x) => n + (((x.body || {}).songs) || []).filter(s => s.status === 'queued' || s.status === 'running').length, 0); if (songs) b.apps = [songs, '노래 만드는 중'];
    const ms = (st.lib || []).filter(x => x.src === 'magicclass').reduce((n, x) => n + x.body.items.length, 0); if (ms) b.mastery = [ms, '개념'];
    b.lib = [(st.lib || []).length, '자료'];
    const cc = M.Results && M.Results.careCount ? M.Results.careCount() : 0; if (cc) b.board = [cc, '살펴볼 학생'];
    return b;
  }
  function paintBar(M) {
    const b = badges(M), groups = [...new Set(P.map(p => p.g))];
    const sample = M.S && M.S().sample;
    bar.innerHTML = (sample ? `<div class="osx-start"><i class="fa-solid fa-wand-magic-sparkles"></i><span class="flex-1"><b>지금은 예시 반으로 둘러보는 중이에요.</b> 학년·반, 학생 명단, AI 방식만 정하면 1분 안에 우리 반으로 바뀌고, 모든 프로그램에 같이 반영돼요.</span><button class="btn btn-ac !py-1.5" data-osx-start>우리 반으로 시작하기</button></div>` : '') + (location.protocol === 'file:' ? `<p class="text-[12.5px] mb-2" style="color:#fbbf24"><i class="fa-solid fa-triangle-exclamation"></i> 파일을 바로 열어서 프로그램끼리 자료를 주고받지 못해요. 매직클래스 폴더의 <b>START-Windows.bat</b>(맥: START-Mac.command)으로 켜 주세요.</p>` : '') + `<div class="sec-h"><i class="fa-solid fa-diagram-project text-[13px] muted"></i>통합 프로그램 <span class="sub">누르면 바로 열려요 · 자료와 결과는 자동으로 서로 이어져요</span><button class="ml-auto btn !py-1 !px-2.5 text-xs" data-osx-graph><i class="fa-solid fa-circle-nodes ac"></i>세컨드 브레인 지도</button></div>
      <div class="osx-groups">${groups.map(g => `<div class="osx-g"><p class="osx-gh">${g}</p><div class="osx-tiles">${P.filter(p => p.g === g).map(p => `<button class="osx-tile" data-osx="${p.id}" style="--c:${p.c}" title="${h(p.d)}"><i class="fa-solid ${p.fa}"></i><span class="osx-tn">${h(p.name)}</span>${b[p.id] ? `<span class="osx-bd ${p.id === 'lib' || p.id === 'mastery' ? 'soft' : ''}" title="${h(b[p.id][1])}">${b[p.id][0]}</span>` : ''}</button>`).join('')}</div></div>`).join('')}</div>`;
  }
  /** 시작 마법사: 매직클래스+ 창을 열고 그 안에서 마법사 실행 */
  function startWizard() {
    const w = open('mc', { route: 'today' }); let n = 0;
    const go = () => { try { const f = qs('iframe.osx', w.el), M = f && f.contentWindow && f.contentWindow.MC; if (M && M.startWizard && f.contentWindow.document.querySelector('.view')) return M.startWizard(); } catch (e) { } if (++n < 60) setTimeout(go, 200); };
    go();
  }
  function paintBarOnly() { paintBar({ S: () => ({}), Class: { careList: () => [] }, Bridge: { moverunPending: () => [], edugamePending: () => [] } }); }
  bar.addEventListener('click', e => {
    if (e.target.closest('[data-osx-start]')) return startWizard();
    const t = e.target.closest('[data-osx]'); if (t) return open(t.dataset.osx);
    if (e.target.closest('[data-osx-graph]')) openApp('kgraph');
  });

  /* ---------------- 대시보드: 결과함 ---------------- */
  const cols = main.children;
  const feedSec = document.createElement('section');
  feedSec.id = 'osxFeed'; feedSec.className = 'sec';
  (cols[2] || cols[cols.length - 1]).prepend(feedSec);
  function feedHtml(list, full) {
    return list.length ? list.map((e, i) => `<li class="osx-fi ${e.todo ? 'todo' : ''}" data-fi="${i}"><span class="osx-fic" style="--c:${e.c}"><i class="fa-solid ${e.ic}"></i></span><span class="flex-1 min-w-0"><span class="block text-[12.5px] ${full ? '' : 'truncate'}">${h(e.text)}</span><span class="block text-[10.5px] dim">${h(e.pn)} · ${ago(e.ts)}</span></span>${e.todo ? '<span class="osx-todo">확인</span>' : ''}</li>`).join('') : '<li class="text-center text-sm muted py-6">아직 결과가 없어요. 프로그램에서 활동하면 여기 바로 모여요.</li>';
  }
  let feedList = [];
  function paintFeed(M) {
    feedList = M.Bridge.feed(40);
    const sig = JSON.stringify(feedList.slice(0, 12).map(e => [e.ts, e.text]));
    if (sig === lastFeed) return; lastFeed = sig;
    const todo = feedList.filter(e => e.todo).length;
    feedSec.innerHTML = `<div class="sec-h"><i class="fa-solid fa-inbox text-[13px] muted"></i>결과함 <span class="sub">모든 프로그램</span>${todo ? `<span class="osx-bd ml-1">${todo}</span>` : ''}<button class="ml-auto text-[11px] dim hover:text-white" data-feed-all>모두 보기</button></div><ul class="mt-2 max-h-[340px] overflow-y-auto pr-1 space-y-0.5">${feedHtml(feedList.slice(0, 12))}</ul>`;
    refreshWins('xfeed');
  }
  feedSec.addEventListener('click', e => {
    if (e.target.closest('[data-feed-all]')) return openApp('xfeed');
    const li = e.target.closest('[data-fi]'); if (li) openTarget(feedList[+li.dataset.fi]);
  });
  APPS.xfeed = {
    title: '결과함 · 모든 프로그램', icon: 'fa-inbox', w: 720, h: 640,
    render(b, a, w) {
      const M = E(); if (!M) { b.innerHTML = '<p class="p-6 muted">준비 중…</p>'; return; }
      const list = M.Bridge.feed(200), progs = [...new Set(list.map(e => e.p))];
      w.f = w.f || '';
      const show = list.filter(e => !w.f || e.p === w.f);
      b.innerHTML = `<div class="p-4 space-y-3"><div class="flex flex-wrap gap-1.5"><button class="pill ${!w.f ? 'ac-soft' : ''}" data-ff="">전체 ${list.length}</button>${progs.map(p => `<button class="pill ${w.f === p ? 'ac-soft' : ''}" data-ff="${p}">${h(M.Bridge.PROG[p][0])} ${list.filter(e => e.p === p).length}</button>`).join('')}</div><ul class="space-y-0.5">${feedHtml(show, true)}</ul></div>`;
      b.onclick = e => { const f = e.target.closest('[data-ff]'); if (f) { w.f = f.dataset.ff; return APPS.xfeed.render(b, a, w); } const li = e.target.closest('[data-fi]'); if (li) openTarget(show[+li.dataset.fi]); };
    }
  };

  /* ---------------- 세컨드 브레인 위젯과 잇기 ---------------- */
  const bstat = document.createElement('p');
  bstat.id = 'osxBrain'; bstat.className = 'text-[12px] mono leading-relaxed osx-bstat';
  const bs = qs('#brainStat'); if (bs) bs.after(bstat);
  const bcv = qs('#brainCv');
  if (bcv) bcv.addEventListener('click', e => { e.stopImmediatePropagation(); openApp('kgraph', Brain.hover >= 0 ? { cat: Brain.cl[Brain.hover].id } : {}); }, true);
  const bsearch = qs('#brainSearch');
  if (bsearch) bsearch.addEventListener('submit', e => { e.preventDefault(); e.stopImmediatePropagation(); openApp('kgraph', { q: qs('#brainQ').value.trim() }); }, true);
  const bq = qs('#brainQ'); if (bq) bq.placeholder = '모든 프로그램의 자료·성취기준 검색…';
  function paintBrain(M) {
    const g = M.Bridge.graph();
    const n = k => g.nodes.filter(x => x.kind === k).length;
    bstat.innerHTML = `<span class="ac">●</span> 통합 지도 · 자료 ${n('lib')} · 성취기준 ${n('std')} · 글쓰기 과제 ${n('assign')} · 프로그램 ${n('program')} · 연결 ${g.edges.length} <button class="osx-link" data-osx-graph2>지도 열기 →</button>`;
  }
  bstat.addEventListener('click', e => { if (e.target.closest('[data-osx-graph2]')) openApp('kgraph'); });

  function paint(M) { paintBar(M); paintFeed(M); paintBrain(M); paintNet(M); refreshWins('kgraph'); }

  /* ---------------- 통합 세컨드 브레인 지도 ---------------- */
  /** 지도 그리기 엔진 (창·대시보드 공용). G: 상태, cv: 캔버스, o: {mini, onSelect, onOpen} */
  function Net(cv, G, o) {
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, frames = 0;
    const size = () => { const r = cv.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = Math.max(1, W * dpr); cv.height = Math.max(1, H * dpr); };
    new ResizeObserver(size).observe(cv); size();
    const vis = n => (!G.kind || n.kind === G.kind || n.kind === 'program');
    const match = n => G.q && (n.label + ' ' + (n.title || '') + ' ' + (n.meta || '')).toLowerCase().includes(G.q.toLowerCase());
    const toS = n => [(n.x * G.zoom) + W / 2 + G.ox, (n.y * G.zoom) + H / 2 + G.oy];
    const toW = (x, y) => [(x - W / 2 - G.ox) / G.zoom, (y - H / 2 - G.oy) / G.zoom];
    const R = n => (n.kind === 'program' ? 15 : n.kind === 'std' ? 6 : n.kind === 'tag' ? 5 : 7 + Math.min(8, n.deg * 1.2)) * (o.mini ? .85 : 1);
    function fit() {
      const ns = G.nodes.filter(vis); if (!ns.length || !W) return;
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; ns.forEach(n => { x0 = Math.min(x0, n.x); x1 = Math.max(x1, n.x); y0 = Math.min(y0, n.y); y1 = Math.max(y1, n.y); });
      const z = Math.min((W - 80) / Math.max(60, x1 - x0), (H - 90) / Math.max(60, y1 - y0));
      G.zoom = Math.max(.35, Math.min(1.6, z)); G.ox = -(x0 + x1) / 2 * G.zoom; G.oy = -(y0 + y1) / 2 * G.zoom;
    }
    function step() {
      const ns = G.nodes, k = G.heat; if (k < .004) return;
      for (let i = 0; i < ns.length; i++) { const a1 = ns[i]; for (let j = i + 1; j < ns.length; j++) { const b1 = ns[j]; let dx = a1.x - b1.x, dy = a1.y - b1.y; const d2 = dx * dx + dy * dy + .01; if (d2 > 90000) continue; const f = 1400 / d2; dx *= f; dy *= f; a1.vx += dx; a1.vy += dy; b1.vx -= dx; b1.vy -= dy; } }
      G.edges.forEach(e => { const a1 = G.idx.get(e.a), b1 = G.idx.get(e.b); if (!a1 || !b1) return; const dx = b1.x - a1.x, dy = b1.y - a1.y, d = Math.sqrt(dx * dx + dy * dy) || 1, L = (a1.kind === 'program' || b1.kind === 'program') ? 120 : 70, f = (d - L) * .02; a1.vx += dx / d * f; a1.vy += dy / d * f; b1.vx -= dx / d * f; b1.vy -= dy / d * f; });
      ns.forEach(n => { n.vx -= n.x * .004; n.vy -= n.y * .004; if (n === G.drag) return; n.x += Math.max(-30, Math.min(30, n.vx * k)); n.y += Math.max(-30, Math.min(30, n.vy * k)); n.vx *= .55; n.vy *= .55; });
      G.heat *= .985;
    }
    function draw(t) {
      if (!cv.isConnected) return;
      if (!G.nodes) return requestAnimationFrame(draw);
      step(); frames++;
      if (G.autoFit && frames === 90) fit();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      const sel = G.sel && G.idx.get(G.sel), hov = G.hov && G.idx.get(G.hov);
      const focus = hov || sel, near = new Set(focus ? (G.nb.get(focus.id) || []).flatMap(e => [e.a, e.b]) : []);
      const pulse = .5 + .5 * Math.sin((t || 0) / 500);
      G.edges.forEach(e => {
        const a1 = G.idx.get(e.a), b1 = G.idx.get(e.b); if (!a1 || !b1 || !vis(a1) || !vis(b1)) return;
        const [x1, y1] = toS(a1), [x2, y2] = toS(b1); const on = focus && (e.a === focus.id || e.b === focus.id);
        ctx.strokeStyle = on ? 'rgba(255,255,255,.75)' : focus ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.13)'; ctx.lineWidth = on ? 1.6 : 1;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        if (on) { const f = ((t || 0) / 1400) % 1; ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f, 2, 0, 7); ctx.fill(); }
      });
      G.nodes.forEach(n => {
        if (!vis(n)) return;
        const [x, y] = toS(n); if (x < -40 || y < -40 || x > W + 40 || y > H + 40) return;
        const r = R(n) * Math.max(.7, Math.min(1.4, G.zoom));
        const dim = (focus && n !== focus && !near.has(n.id)) || (G.q && !match(n) && n.kind !== 'program');
        ctx.globalAlpha = dim ? .22 : 1;
        if (n.fresh) { ctx.beginPath(); ctx.arc(x, y, r + 5 + pulse * 5, 0, 7); ctx.fillStyle = `rgba(253,230,138,${.25 * (1 - pulse) + .08})`; ctx.fill(); }
        if (match(n) || n === sel) { ctx.beginPath(); ctx.arc(x, y, r + 6, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fill(); }
        ctx.beginPath(); if (n.kind === 'program') { if (ctx.roundRect) ctx.roundRect(x - r, y - r, r * 2, r * 2, 6); else ctx.rect(x - r, y - r, r * 2, r * 2); } else ctx.arc(x, y, r, 0, 7);
        ctx.fillStyle = n.color; ctx.fill(); ctx.lineWidth = n === sel ? 3 : 1.2; ctx.strokeStyle = n === sel ? '#fff' : 'rgba(0,0,0,.35)'; ctx.stroke();
        if (n.icon && n.kind !== 'program' && r > 8) { ctx.font = `${Math.round(r * 1.05)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n.icon, x, y + 1); }
        const showL = n.kind === 'program' || n === focus || near.has(n.id) || match(n) || G.zoom > 1.25 || (!o.mini && n.kind === 'lib' && G.zoom > .85) || (o.mini && n.kind === 'lib' && n.deg >= 3);
        if (showL) { ctx.font = `${n.kind === 'program' ? 700 : 500} ${n.kind === 'program' ? 12.5 : 11.5}px Pretendard, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; const tt = n.label.length > 22 ? n.label.slice(0, 21) + '…' : n.label; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(tt, x, y + r + 4); ctx.fillStyle = n.kind === 'program' ? '#fff' : 'rgba(255,255,255,.88)'; ctx.fillText(tt, x, y + r + 4); }
        if (n.badge && showL) { ctx.font = '600 10px system-ui'; ctx.fillStyle = '#fde68a'; ctx.fillText(n.badge, x, y + r + 18); }
        ctx.globalAlpha = 1;
      });
      requestAnimationFrame(draw);
    }
    const hit = (mx, my) => { let best = null, bd = 1e9; (G.nodes || []).forEach(n => { if (!vis(n)) return; const [x, y] = toS(n), d = (x - mx) ** 2 + (y - my) ** 2, r = R(n) + 5; if (d < r * r && d < bd) { bd = d; best = n; } }); return best; };
    let down = null;
    cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; const n = hit(mx, my); down = { mx, my, n, ox: G.ox, oy: G.oy, moved: false }; if (n) G.drag = n; try { cv.setPointerCapture(e.pointerId); } catch (er) { } e.stopPropagation(); }, true);
    cv.addEventListener('pointermove', e => {
      const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      if (down) { if (Math.abs(mx - down.mx) + Math.abs(my - down.my) > 4) down.moved = true; if (down.n) { const [wx, wy] = toW(mx, my); down.n.x = wx; down.n.y = wy; G.heat = Math.max(G.heat, .3); } else { G.ox = down.ox + mx - down.mx; G.oy = down.oy + my - down.my; } return; }
      const n = hit(mx, my); G.hov = n ? n.id : null; cv.style.cursor = n ? 'pointer' : 'grab';
      if (o.tip) { if (n) { o.tip.classList.remove('hidden'); o.tip.innerHTML = `<b>${h(n.label)}</b>${n.meta ? `<br><span class="dim">${h(n.meta)}</span>` : ''}${n.badge ? `<br><span style="color:#fde68a">${h(n.badge)}</span>` : ''}<br><span class="dim">누르면 ${n.kind === 'program' ? '프로그램' : '자료'} 열기</span>`; o.tip.style.left = Math.min(W - 200, mx + 14) + 'px'; o.tip.style.top = (my + 14) + 'px'; } else o.tip.classList.add('hidden'); }
    });
    cv.addEventListener('pointerleave', () => { G.hov = null; if (o.tip) o.tip.classList.add('hidden'); });
    cv.addEventListener('pointerup', e => { if (down && !down.moved) { if (o.onSelect) o.onSelect(down.n, e); } G.drag = null; down = null; });
    cv.addEventListener('click', e => e.stopPropagation(), true);
    cv.addEventListener('dblclick', e => { const r = cv.getBoundingClientRect(); const n = hit(e.clientX - r.left, e.clientY - r.top); if (n && o.onOpen) o.onOpen(n); });
    cv.addEventListener('wheel', e => { if (o.mini && !e.ctrlKey && !e.metaKey) return; e.preventDefault(); const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; const [wx, wy] = toW(mx, my); G.zoom = Math.max(.3, Math.min(3, G.zoom * (e.deltaY < 0 ? 1.12 : .89))); G.ox = mx - W / 2 - wx * G.zoom; G.oy = my - H / 2 - wy * G.zoom; }, { passive: false });
    requestAnimationFrame(draw);
    return { fit, match, vis };
  }
  /** 엔진의 새 지도 데이터를 G에 넣기 (위치는 지킴, 새로 생긴 점은 반짝) */
  function loadGraph(G, data) {
    const sig = JSON.stringify([data.nodes.length, data.edges.length, data.nodes.map(n => n.id + (n.badge || '')).join()]);
    if (sig === G.sig) return false;
    const old = new Map((G.nodes || []).map(n => [n.id, n])), fresh = !G.nodes;
    data.nodes.forEach(n => {
      const o2 = old.get(n.id);
      if (o2) { n.x = o2.x; n.y = o2.y; n.vx = n.vy = 0; n.fresh = o2.fresh && Date.now() - o2.fresh < 20000 ? o2.fresh : 0; }
      else { const p = data.edges.find(e => e.a === n.id || e.b === n.id); const q = p && old.get(p.a === n.id ? p.b : p.a); n.x = q ? q.x + (Math.random() - .5) * 60 : (Math.random() - .5) * 600; n.y = q ? q.y + (Math.random() - .5) * 60 : (Math.random() - .5) * 400; n.vx = n.vy = 0; n.fresh = fresh ? 0 : Date.now(); }
    });
    G.nodes = data.nodes; G.edges = data.edges; G.sig = sig;
    G.idx = new Map(G.nodes.map(n => [n.id, n]));
    G.nb = new Map(); G.edges.forEach(e => { (G.nb.get(e.a) || G.nb.set(e.a, []).get(e.a)).push(e); (G.nb.get(e.b) || G.nb.set(e.b, []).get(e.b)).push(e); });
    G.heat = fresh ? 1 : Math.max(G.heat || 0, .35);
    return true;
  }
  const newG = q => ({ tags: false, kind: '', sel: null, q: q || '', zoom: .8, ox: 0, oy: 0, autoFit: true });

  /* 대시보드의 세컨드 브레인 = 통합 지도 (미리보기) */
  let netApi = null;
  const bwrap = qs('#brainWrap');
  const DG = newG('');
  if (bwrap && typeof Brain !== 'undefined') {
    Brain.frame = function () { };                       // 원래 장식 애니메이션은 멈추고
    const old = qs('#brainCv'); if (old) old.style.display = 'none';
    const cv = document.createElement('canvas'); cv.className = 'absolute inset-0 w-full h-full'; cv.id = 'osxNet';
    bwrap.prepend(cv);
    bwrap.style.height = '600px'; bwrap.style.flex = 'none';
    const tip = qs('#brainTip');
    netApi = Net(cv, DG, { mini: true, tip, onSelect: n => { if (n) openTarget(n.open); else openApp('kgraph'); }, onOpen: n => openTarget(n.open) });
    const hint = document.createElement('p'); hint.className = 'osx-nethint'; hint.textContent = '점을 누르면 그 자료·프로그램이 바로 열려요 · 빈 곳을 누르면 크게 보기';
    bwrap.appendChild(hint);
  }
  function paintNet(M) { if (bwrap && loadGraph(DG, M.Bridge.graph()) && netApi) setTimeout(() => netApi.fit(), 1600); }

  const KINDS = [['', '전체'], ['lib', '자료'], ['std', '성취기준'], ['assign', '글쓰기 과제'], ['program', '프로그램']];
  APPS.kgraph = {
    title: '통합 세컨드 브레인 지도', icon: 'fa-circle-nodes', w: 1180, h: 760, sub: '모든 프로그램의 자료가 어떻게 이어졌는지 — 누르면 바로 열려요',
    render(b, a, w) {
      const M = E(); if (!M) { b.innerHTML = '<p class="p-6 muted">통합 엔진을 준비하고 있어요…</p>'; setTimeout(() => refreshWins('kgraph'), 800); return; }
      const G = w.G || (w.G = newG(a.q));
      if (a.q !== undefined) { G.q = a.q; delete a.q; const qi = qs('[data-kq]', b); if (qi) qi.value = G.q; }
      if (a.sel) { G.sel = a.sel; delete a.sel; }
      loadGraph(G, M.Bridge.graph({ tags: G.tags }));
      if (qs('.kg', b)) { if (G.side) G.side(); return; }
      b.innerHTML = `<div class="kg"><div class="kg-main"><div class="kg-top"><div class="flex flex-wrap gap-1.5">${KINDS.map(([k, l]) => `<button class="pill" data-kind="${k}">${l}</button>`).join('')}<label class="pill cursor-pointer"><input type="checkbox" data-tags class="mr-1 align-middle">태그</label></div><input class="inp !py-1 !w-48 ml-auto" data-kq placeholder="찾기" value="${h(G.q)}"><button class="btn !py-1" data-fit title="한눈에 맞추기"><i class="fa-solid fa-expand"></i></button><button class="btn !py-1" data-png title="그림으로 저장"><i class="fa-solid fa-image"></i></button></div><canvas class="kg-cv"></canvas><p class="kg-help">끌어서 옮기기 · 휠로 확대 · 점을 누르면 오른쪽에 자세히 · 두 번 누르면 바로 열기</p></div><aside class="kg-side"></aside></div>`;
      const cv = qs('canvas', b), sideEl = qs('.kg-side', b);
      const net = Net(cv, G, { onSelect: n => { G.sel = n ? n.id : null; side(); }, onOpen: n => openTarget(n.open) });
      const paintChips = () => b.querySelectorAll('[data-kind]').forEach(x => x.classList.toggle('ac-soft', x.dataset.kind === G.kind));
      paintChips(); qs('[data-tags]', b).checked = G.tags;
      b.addEventListener('click', e => {
        const k = e.target.closest('[data-kind]'); if (k) { G.kind = k.dataset.kind; paintChips(); return; }
        if (e.target.closest('[data-fit]')) return net.fit();
        if (e.target.closest('[data-png]')) { const l = document.createElement('a'); l.download = '세컨드브레인_지도.png'; l.href = cv.toDataURL('image/png'); l.click(); return; }
        const go = e.target.closest('[data-go]'); if (go) { const n = G.idx.get(go.dataset.go); if (n) openTarget(n.open); return; }
        const pick = e.target.closest('[data-pick]'); if (pick) { G.sel = pick.dataset.pick; const n = G.idx.get(G.sel); if (n) { G.ox = -n.x * G.zoom; G.oy = -n.y * G.zoom; } side(); return; }
        const mk = e.target.closest('[data-make]'); if (mk) { open('make', { route: mk.dataset.make }); return; }
        const sd = e.target.closest('[data-send]'); if (sd) { const [app, lid] = sd.dataset.send.split('|'); open(app, { lib: lid }); return; }
      });
      qs('[data-tags]', b).onchange = e => { G.tags = e.target.checked; G.sig = ''; refreshWins('kgraph'); };
      qs('[data-kq]', b).oninput = e => { G.q = e.target.value.trim(); const n = G.nodes.find(net.match); if (n && G.q) { G.sel = n.id; G.ox = -n.x * G.zoom; G.oy = -n.y * G.zoom; } side(); };
      function side() {
        const n = G.sel && G.idx.get(G.sel);
        if (!n) {
          const top = G.nodes.filter(x => x.kind === 'lib').sort((a1, b1) => b1.deg - a1.deg).slice(0, 8);
          const lone = G.nodes.filter(x => x.kind === 'lib' && x.deg === 0).slice(0, 6);
          const fresh = G.nodes.filter(x => x.fresh).slice(0, 6);
          sideEl.innerHTML = `<p class="kg-h">한눈에</p><p class="text-[12.5px] muted leading-6">자료 ${G.nodes.filter(x => x.kind === 'lib').length}개가 성취기준·과제·프로그램과 <b class="ac">${G.edges.length}</b>번 이어져 있어요. 점을 누르면 무엇과 이어졌는지 보이고, 두 번 누르면 그 프로그램에서 바로 열려요.</p>
            ${fresh.length ? `<p class="kg-h mt-4" style="color:#fde68a">방금 생긴 것</p>${fresh.map(x => `<button class="kg-row" data-pick="${h(x.id)}"><span class="kg-dot" style="background:${x.color}"></span><span class="truncate">${h(x.label)}</span></button>`).join('')}` : ''}
            <p class="kg-h mt-4">가장 많이 이어진 자료</p>${top.map(x => `<button class="kg-row" data-pick="${h(x.id)}"><span class="kg-dot" style="background:${x.color}"></span><span class="truncate">${h(x.label)}</span><span class="dim ml-auto">${x.deg}</span></button>`).join('')}
            ${lone.length ? `<p class="kg-h mt-4">아직 혼자인 자료</p>${lone.map(x => `<button class="kg-row" data-pick="${h(x.id)}"><span class="kg-dot" style="background:${x.color}"></span><span class="truncate">${h(x.label)}</span></button>`).join('')}<p class="text-[11px] dim mt-1">성취기준을 달거나 다른 프로그램으로 보내면 이어져요.</p>` : ''}`;
          return;
        }
        const links = (G.nb.get(n.id) || []).map(e => ({ e, o: G.idx.get(e.a === n.id ? e.b : e.a) })).filter(x => x.o);
        const lid = n.id.startsWith('l:') ? n.id.slice(2) : '';
        const SEND = { quiz: [['moverun', '무브런으로'], ['talk', '완전 학습·매직톡'], ['voicecanvas', '읽어 주기']], words: [['moverun', '무브런으로'], ['talk', '완전 학습에'], ['voicecanvas', '받아쓰기 음성']], topics: [['chroma', '크로마키 장면']], lesson: [['chroma', '크로마키 장면'], ['compass', '나침반 바구니']], text: [['voicecanvas', '읽어 주기']], stdset: [['compass', '나침반 바구니']], prompt: [] };
        sideEl.innerHTML = `<p class="kg-h">${h(n.kind === 'program' ? '프로그램' : n.kind === 'std' ? '성취기준' : n.kind === 'assign' ? '글쓰기 과제' : n.kind === 'tag' ? '태그' : (n.meta || '자료'))}</p>
          <p class="text-[15px] font-semibold leading-6">${h(n.label)}</p>${n.title && n.title !== n.label ? `<p class="text-[12px] muted mt-1 leading-5">${h(n.title)}</p>` : ''}${n.badge ? `<p class="text-[12px] mt-1" style="color:#fde68a">${h(n.badge)}</p>` : ''}
          <button class="btn btn-ac w-full justify-center mt-3" data-go="${h(n.id)}"><i class="fa-solid fa-arrow-up-right-from-square"></i>${n.kind === 'program' ? '프로그램 열기' : '바로 열기'}</button>
          ${lid ? `<p class="kg-h mt-4">다른 프로그램으로 보내기</p><div class="grid grid-cols-2 gap-1.5">${(SEND[n.type] || []).map(([app, l]) => `<button class="btn !text-[11.5px] justify-center" data-send="${app}|${h(lid)}">${h(l)}</button>`).join('')}<button class="btn !text-[11.5px] justify-center" data-make="make-ai-quiz~${h(lid)}"><i class="fa-solid fa-circle-question"></i>퀴즈 만들기</button><button class="btn !text-[11.5px] justify-center" data-make="make-ai-words~${h(lid)}"><i class="fa-solid fa-font"></i>낱말 카드</button></div>` : ''}
          ${n.kind === 'std' ? `<button class="btn w-full justify-center mt-2 !text-[11.5px]" data-make="make-ai-quiz~std:${h(n.label)}"><i class="fa-solid fa-wand-magic-sparkles"></i>이 성취기준으로 자료 만들기</button>` : ''}
          <p class="kg-h mt-4">이어진 것 ${links.length}</p>${links.map(({ e, o: o2 }) => `<button class="kg-row" data-pick="${h(o2.id)}"><span class="kg-dot" style="background:${o2.color}"></span><span class="truncate">${h(o2.label)}</span><span class="dim ml-auto text-[10.5px] shrink-0">${h(e.k)}</span></button>`).join('') || '<p class="text-[12px] dim">아직 이어진 것이 없어요.</p>'}`;
      }
      G.side = side;
      if (G.q) { const n = G.nodes.find(net.match); if (n) G.sel = n.id; }
      side();
    }
  };

  /* CLASS·OS 기존 '세컨드 브레인'(노트) 창에서도 지도 열기 */
  const brain0 = APPS.brain.render;
  APPS.brain.render = function (b, a, w) {
    brain0.call(this, b, a, w);
    const head = b.querySelector('nav'); if (head && !head.querySelector('[data-osx-kg]')) head.insertAdjacentHTML('afterbegin', '<button data-osx-kg class="w-full flex items-center gap-2 px-3 py-2 mb-1 rounded-lg text-[12.5px] ac-soft"><i class="fa-solid fa-circle-nodes"></i>통합 지도</button>');
    const k = b.querySelector('[data-osx-kg]'); if (k) k.onclick = () => openApp('kgraph');
  };

  tickSoon(300);
})();
