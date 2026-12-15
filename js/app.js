/* 매직클래스 App — 셸, 라우팅, 내비게이션, 미니 타이머, 큰 화면 모드 */
(function () {
  'use strict';
  const { icon, esc, UI, S, State, Class, Timer, fmtMs, bus, Sound, views } = MC;

  const NAV = [
    ['h', '학급 운영'],
    ['today', '오늘', 'today'],
    ['class', '우리 반', 'users'],
    ['board', '성장 대시보드', 'chart'],
    ['studio', '캐릭터 스튜디오', 'crown'],
    ['attend', '출석', 'check'],
    ['diary', '마음일기', 'heart'],
    ['tasks', '과제·제출', 'book'],
    ['counsel', '상담 기록', 'chat'],
    ['shop', '리워드 상점', 'gift'],
    ['h', '매직클래스 (원래 화면)'],
    ['mc-students', '매직클래스', 'spark'],
    ['mc-talk', 'Magic TALK', 'chat'],
    ['mc-quiz', '학생출제 퀴즈·게임', 'star'],
    ['mc-tool', 'Magic TOOL', 'hand'],
    ['mc-mastery', '완전 학습', 'book'],
    ['h', '수업 만들기'],
    ['make', '자료 만들기', 'spark'],
    ['lib', '자료창고', 'note'],
    ['curri', '교육과정', 'flag'],
    ['write', '글쓰기 숲', 'pen'],
    ['tools', '수업 도구', 'tools'],
    ['h', '프로그램'],
    ['apps', '모든 프로그램', 'apps'],
    ['h', '도구'],
    ['kiosk', '학생 키오스크', 'tablet'],
    ['settings', '설정', 'gear']
  ];
  const MOB = [['today', '오늘', 'today'], ['class', '우리 반', 'users'], ['make', '만들기', 'spark'], ['lib', '자료창고', 'note'], ['more', '더보기', 'more']];

  const root = document.getElementById('app');
  root.innerHTML = `<div class="shell">
    <nav class="rail" aria-label="주 메뉴">
      <a class="brand" href="#today"><svg class="logo" viewBox="0 0 40 40"><rect width="40" height="40" rx="11" fill="#eaf5ee"/><path d="M9 29l8-17 4 9 3-5 7 13z" fill="#17342b"/><circle cx="29" cy="11" r="4" fill="#f5b400"/><path d="M29 4v3M29 15v3M22 11h3M33 11h3" stroke="#f5b400" stroke-width="1.6" stroke-linecap="round"/></svg>
        <span><b>수업 플러스</b><small id="rail-cls"></small></span></a>
      <div id="nav"></div><div class="grow"></div>
      <div class="rail-foot">모든 기록은 이 기기의 브라우저에만 저장돼요.<br>설정 → 백업으로 옮길 수 있어요.</div>
    </nav>
    <div class="main"><header class="topbar" id="topbar"></header><main class="view" id="view" tabindex="-1"></main><nav class="mob-tabs" id="mob"></nav></div>
  </div><button class="btn ghost sm present-exit" id="present-exit">${icon('x')}큰 화면 끝내기</button>`;

  const $ = id => document.getElementById(id);
  let current = null;

  function badges() {
    const care = Class.careList().filter(c => c.lv >= 2).length;
    const buys = S().buys.filter(b => b.status === 'pending').length;
    const wr = (S().writings || []).filter(w => w.status === 'submitted').length;
    return { diary: care, shop: buys, write: wr };
  }
  function drawNav(active) {
    const b = badges();
    $('nav').innerHTML = NAV.map(n => n[0] === 'h' ? `<div class="nav-h">${n[1]}</div>` :
      `<a class="nav ${n[0] === active ? 'on' : ''}" href="#${n[0]}">${icon(n[2])}<span>${n[1]}</span>${b[n[0]] ? `<span class="badge">${b[n[0]]}</span>` : ''}</a>`).join('');
    $('mob').innerHTML = MOB.map(m => `<button class="${m[0] === active ? 'on' : ''}" data-r="${m[0]}">${icon(m[2])}${m[1]}</button>`).join('');
    $('rail-cls').textContent = `${S().cls.name}${S().cls.teacher ? ' · ' + S().cls.teacher + ' 선생님' : ''}`;
  }
  $('mob').onclick = e => {
    const b = e.target.closest('[data-r]'); if (!b) return;
    if (b.dataset.r !== 'more') return go(b.dataset.r);
    const body = UI.el(`<div class="col">${NAV.filter(n => n[0] !== 'h').map(n => `<button class="btn ghost" data-r="${n[0]}" style="justify-content:flex-start;height:50px">${icon(n[2])}${n[1]}</button>`).join('')}</div>`);
    UI.modal({ title: '전체 메뉴', body, buttons: [{ label: '닫기', cls: 'ghost' }], onOpen: (bd, close) => bd.onclick = ev => { const x = ev.target.closest('[data-r]'); if (x) { close(); go(x.dataset.r); } } });
  };

  function topbar(v, param) {
    const tb = $('topbar');
    const d = new Date();
    const t = typeof v.title === 'function' ? v.title(param) : v.title;
    tb.innerHTML = `${v.back ? `<button class="icon-btn" id="tb-back" aria-label="뒤로">${icon('back')}</button>` : ''}
      <div><h1>${esc(t)}</h1>${v.sub ? `<div class="sub">${esc(typeof v.sub === 'function' ? v.sub(param) : v.sub)}</div>` : ''}</div>
      <div class="grow"></div><div class="row" id="tb-actions"></div>
      <button class="tb-search" id="tb-k" title="찾기·바로 가기 (Ctrl+K)">${icon('search')}<span>찾기·바로 가기</span><kbd>Ctrl K</kbd></button>
      <button class="ai-pill ${MC.AI && MC.AI.ready() ? 'on' : ''}" id="tb-ai" title="AI 연결 설정">✨ ${MC.AI && MC.AI.ready() ? esc(MC.AI.label()) : 'AI 연결'}</button>
      <span class="pill gray tb-date" title="오늘">${d.getMonth() + 1}월 ${d.getDate()}일 (${MC.DOW[d.getDay()]})</span>
      <button class="icon-btn" id="tb-sound" title="효과음 켜기/끄기">${icon(S().settings.sound ? 'vol' : 'mute')}</button>
      <button class="icon-btn" id="tb-present" title="큰 화면 (TV·전자칠판)">${icon('screen')}</button>`;
    if ($('tb-back')) $('tb-back').onclick = () => history.length > 1 ? history.back() : go(v.back);
    $('tb-sound').onclick = () => { S().settings.sound = !S().settings.sound; State.save(true); topbar(v, param); UI.toast(S().settings.sound ? '효과음을 켰어요' : '효과음을 껐어요'); };
    $('tb-present').onclick = () => present(true);
    $('tb-k').onclick = () => palette();
    $('tb-ai').onclick = () => go('settings-ai');
  }

  function present(on) {
    document.body.classList.toggle('present', on);
    if (on) { try { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => { }); } catch (e) { } UI.toast('큰 화면 모드 · Esc로 끝내요'); }
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
  }
  $('present-exit').onclick = () => present(false);
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) document.body.classList.remove('present'); });

  function go(r) { if (location.hash !== '#' + r) location.hash = r; else route(); }
  MC.go = go;
  MC.present = present;

  function route() {
    const h = (location.hash || '').replace(/^#/, '') || 'today';
    let [id, ...rest] = h.split('-');
    let param = rest.join('-'); try { param = decodeURIComponent(param); } catch (e) { }
    if (!views[id]) { id = 'today'; param = ''; }
    if (current && current.cleanup) { try { current.cleanup(); } catch (e) { console.error(e); } }
    const v = views[id];
    document.body.classList.toggle('kiosk-mode', id === 'kiosk');
    drawNav(typeof v.nav === 'function' ? v.nav(param) : (v.nav || id));
    topbar(v, param);
    const view = $('view'); view.innerHTML = ''; view.scrollTop = 0;
    const wrap = UI.el('<div class="wrap"></div>'); view.appendChild(wrap);
    let cleanup = null;
    try { cleanup = v.render(wrap, param, $('tb-actions')); }
    catch (e) { console.error(e); wrap.innerHTML = `<div class="card empty">화면을 여는 중 문제가 생겼어요.<br><b>${esc(e.message)}</b></div>`; }
    current = { id, cleanup, param };
    document.title = (typeof v.title === 'function' ? v.title(param) : v.title) + ' · 매직클래스';
    mini();
  }
  MC.refresh = () => route();
  /* 원본 매직클래스·다른 창에서 바뀐 기록 바로 반영 (입력 중이면 잠시 뒤에) */
  window.addEventListener('storage', e => {
    if (e.key !== State.KEY) return;
    const go = () => { const ae = document.activeElement; if (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName) && document.querySelector('.view')?.contains(ae)) return setTimeout(go, 1500); if (State.reload()) { if (!document.body.classList.contains('framed')) route(); MC.redrawNav && MC.redrawNav(); } };
    clearTimeout(window.__mcReload); window.__mcReload = setTimeout(go, 300);
  });
  MC.redrawNav = () => { if (!current) return drawNav(''); const v = views[current.id]; drawNav(typeof v.nav === 'function' ? v.nav(current.param) : (v.nav || current.id)); };

  /* ---------- 미니 타이머 ---------- */
  let miniEl = null;
  function mini() {
    const onTimer = location.hash === '#tools-timer' || location.hash === '#tools';
    if (onTimer || !Timer.active()) { if (miniEl) { miniEl.remove(); miniEl = null; } return; }
    const s = Timer.get();
    if (!miniEl) {
      miniEl = UI.el(`<div class="mini-timer" title="타이머로 이동"><span class="t"></span><button class="icon-btn" data-a="t" aria-label="재생/정지"></button></div>`);
      miniEl.onclick = e => { if (e.target.closest('[data-a]')) { e.stopPropagation(); Timer.get().finished ? Timer.reset() : Timer.toggle(); return; } go('tools-timer'); };
      document.body.appendChild(miniEl);
    }
    miniEl.querySelector('.t').textContent = (s.label ? s.label + ' ' : '') + fmtMs(s.remaining);
    miniEl.querySelector('[data-a]').innerHTML = icon(s.finished ? 'x' : s.running ? 'pause' : 'play');
    miniEl.classList.toggle('warn', s.running && s.remaining <= 10000);
    miniEl.classList.toggle('done', !!s.finished);
  }
  bus.on('timer', mini);
  bus.on('timer:done', () => { if (!location.hash.startsWith('#tools')) UI.toast('⏰ 타이머가 끝났어요!', 4000); });
  bus.on('change', () => MC.redrawNav && current && MC.redrawNav());
  bus.on('ai', () => { if (current) topbar(views[current.id], current.param); });

  /* ---------- 레벨업 알림 ---------- */
  bus.on('points', ({ sids, amt }) => {
    if (amt <= 0) return;
    sids.forEach(sid => {
      const lv = Class.level(sid);
      const before = Class.level ? MC.LEVELS.filter(l => lv.pos - amt >= l[0]).length : 0;
      if (lv.n > before) { Sound.play('levelup'); UI.toast(`${lv.icon} ${Class.name(sid)} — '${lv.name}' 단계로 성장했어요!`, 3200); }
    });
    const g = Class.goal();
    if (g.got >= g.target && g.got - amt * Math.max(1, sids.length) < g.target) setTimeout(() => UI.reveal('학급 목표 달성!', g.reward || '축하해요', { sub: `모두 함께 ${g.got}점을 모았어요` }), 400);
  });

  /* ---------- 찾기·바로 가기 (Ctrl+K) ---------- */
  function palette() {
    if (document.querySelector('.pal-back')) return;
    const Lib = MC.Lib, Curri = MC.Curri;
    const base = [
      ...NAV.filter(n => n[0] !== 'h').map(n => ({ ic: icon(n[2]), t: n[1], s: '화면', go: n[0] })),
      { ic: '📥', t: '엑셀·파일로 자료 만들기', s: '만들기', go: 'make-file' }, { ic: '📋', t: '붙여넣어 자료 만들기', s: '만들기', go: 'make-paste' },
      ...Lib.RECIPES.filter(r => r.id !== 'remedial').map(r => ({ ic: r.icon, t: `AI로 ${r.name}`, s: 'AI 만들기', go: 'make-ai-' + r.id })),
      ...Object.entries(MC.INTEG || {}).map(([k, a]) => ({ ic: a.icon, t: a.name, s: '프로그램', run: () => MC.openApp(k, {}) })),
      ...Object.entries(MC.LOCAL || {}).map(([k, a]) => ({ ic: a.icon, t: a.name, s: '내 PC 프로그램', run: () => MC.openApp(k, {}) })),
      ...S().apps.filter(a => a.id !== 'voicecanvas').map(a => ({ ic: a.icon, t: a.name, s: '웹 프로그램', run: () => MC.launchApp(a.id, {}) })),
      { ic: '✨', t: 'AI 연결 설정', s: '설정', go: 'settings-ai' }, { ic: '⏱️', t: '타이머', s: '수업 도구', go: 'tools-timer' }, { ic: '🎲', t: '뽑기', s: '수업 도구', go: 'tools-pick' }
    ];
    const back = UI.el(`<div class="pal-back"><div class="pal"><div class="pal-in">${icon('search')}<input id="pq" placeholder="화면·자료·학생·성취기준·프로그램 찾기" autocomplete="off"></div><div class="pal-list" id="pl"></div><div class="pal-foot"><span>↑↓ 고르기</span><span>Enter 열기</span><span>Esc 닫기</span></div></div></div>`);
    let list = [], sel = 0;
    const q = back.querySelector('#pq'), pl = back.querySelector('#pl');
    const draw = () => {
      const v = q.value.trim().toLowerCase(), m = t => !v || t.toLowerCase().includes(v);
      list = base.filter(x => m(x.t + ' ' + x.s));
      if (v) {
        list = list.concat(Lib.search(v).slice(0, 8).map(x => ({ ic: Lib.TYPES[x.type].icon, t: x.title, s: '자료 · ' + Lib.TYPES[x.type].name, go: 'lib-' + x.id })));
        list = list.concat(Class.students().filter(s => s.name.includes(v)).slice(0, 5).map(s => ({ ic: '🧒', t: s.name, s: '학생', go: 'class' })));
        list = list.concat(Curri.search(v).slice(0, 6).map(s => ({ ic: '🎯', t: `[${s.c}] ${s.t}`, s: '성취기준', go: 'curri-' + s.c })));
      } else list = Lib.all().slice().sort((a, b) => (b.upd || b.ts) - (a.upd || a.ts)).slice(0, 4).map(x => ({ ic: Lib.TYPES[x.type].icon, t: x.title, s: '최근 자료', go: 'lib-' + x.id })).concat(list);
      sel = Math.min(sel, Math.max(0, list.length - 1));
      pl.innerHTML = list.slice(0, 40).map((x, i) => `<button class="pal-i ${i === sel ? 'on' : ''}" data-i="${i}"><span class="pi">${x.ic}</span><span class="grow">${esc(x.t)}</span><span class="small muted">${esc(x.s)}</span></button>`).join('') || '<div class="empty">찾는 것이 없어요</div>';
      const on = pl.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' });
    };
    const close = () => { back.remove(); };
    const open = i => { const x = list[i]; if (!x) return; close(); x.run ? x.run() : go(x.go); };
    q.oninput = () => { sel = 0; draw(); };
    q.onkeydown = e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, list.length - 1); draw(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); draw(); }
      else if (e.key === 'Enter' && !e.isComposing) open(sel);
      else if (e.key === 'Escape') close();
    };
    pl.onclick = e => { const b = e.target.closest('[data-i]'); if (b) open(+b.dataset.i); };
    back.onmousedown = e => { if (e.target === back) close(); };
    document.body.appendChild(back); draw(); q.focus();
  }
  MC.palette = palette;

  /* ---------- 단축키 ---------- */
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K') && !document.body.classList.contains('kiosk-mode')) { e.preventDefault(); palette(); return; }
    if (e.key === 'Escape' && document.body.classList.contains('present') && !document.querySelector('.modal-back,.reveal-back')) present(false);
  });

  window.addEventListener('hashchange', route);
  const unlock = () => { Sound.ensure(); document.removeEventListener('pointerdown', unlock); };
  document.addEventListener('pointerdown', unlock);
  MC.boot = route;
})();
