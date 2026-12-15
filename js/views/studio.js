/* 캐릭터 스튜디오 — 학생마다 캐릭터 하나를 만들면 모든 프로그램에 같은 모습으로
   - 매직클래스: 우리 반·성장 대시보드·학생 프로필·키오스크 (이 도트 그림 그대로)
   - 도트 게임 메이커: 이 도트 그림이 학생의 주인공 (학생 모드·학생용 게임 파일)
   - 꿈잡 키우기: 피부·머리·옷 색, 머리 길이
   - 페르소나 스쿨: 피부·머리 모양·머리색·윗옷·바지·모자 (연결 화면의 명단 맞추기 때 서버로)
   - 구름섬 지식 탐험대: 3D 동물 친구로 — 고른 동물 + 같은 모자·안경·등 장식·목 장식·눈·색
   학생이 각 프로그램에서 직접 바꾼 모습은 스튜디오에서 다시 고칠 때까지 그대로 둬요 (upd 시각 비교)
   MC.Char: get · set · svg · grid · toDot · toCloud · toDream · toPersona · apply · editor */
(function () {
  'use strict';
  const { icon, esc, UI, S, State, Class, Sound, views } = MC;
  const rd = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : (JSON.parse(v) || d); } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  /* 그림·색·옮기기 규칙은 모든 프로그램이 함께 쓰는 js/mc-char.js (window.MCChar) */
  const X = window.MCChar;
  if (!X) return;
  const { COL, PARTS, base, clean, grid, svg } = X;
  const all = () => { const st = S(); if (!st.chars || typeof st.chars !== 'object') st.chars = {}; return st.chars; };
  const get = sid => clean(all()[sid], sid);
  const has = sid => !!all()[sid];
  /** 학생 → SVG (만든 적 없으면 처음 모습) */
  const svgOf = (sid, size) => svg(get(sid), size);

  /* ======================= 프로그램마다 옮기기 ======================= */
  const { toDot, toCloud, toDream, toPersona } = X;

  /** 저장된 캐릭터를 프로그램 자료에 넣기 — 스튜디오에서 고친 것(upd)이 더 새로울 때만 */
  const Apply = {
    /** 구름섬 학급 객체 c (열린 화면의 자료 또는 저장소 자료) */
    cloud(c) {
      if (!c || !c.students) return 0; const M = MC.More; if (!M) return 0;
      let n = 0; M.numbered(99).forEach(({ s, no }) => { const x = c.students[no]; if (!x || !has(s.id)) return; const ch = get(s.id); if ((x.avatarAt || 0) >= ch.upd) return; x.avatar = toCloud(ch); x.avatarAt = ch.upd; n++; });
      return n;
    },
    /** 꿈잡 자료 d (profiles) */
    dream(d) {
      let n = 0; Object.values((d && d.profiles) || {}).forEach(p => { if (!p || p.classId !== 'cmagic' || !p.mcId || !has(p.mcId)) return; const ch = get(p.mcId); if ((p.mcLookUpd || 0) >= ch.upd) return; p.av = toDream(ch); p.mcLookUpd = ch.upd; n++; });
      return n;
    },
    /** 도트 게임: 클래스 코드별 학생 번호 → 그림 */
    dot() {
      const M = MC.More, cls = M && M.DG.cls(null); if (!cls) return 0;
      const map = {}; let n = 0; M.numbered(999).forEach(({ s, no }) => { if (has(s.id)) { map[no] = toDot(get(s.id)); n++; } });
      const all2 = rd('dotGameMaker.v1.chars', {}); all2[cls.code] = map; wr('dotGameMaker.v1.chars', all2);
      return n;
    }
  };
  /** 모든 프로그램에 적용 (화면이 닫혀 있는 프로그램은 저장소로). 결과 문구 */
  async function apply(opt) {
    opt = opt || {};
    const M = MC.More, done = [];
    if (!M) return '';
    // 구름섬
    try { const code = (S().cloudquest || {}).code, d = rd('cloudquest.v1', null); if (code && d && d.classes && d.classes[code]) { const n = Apply.cloud(d.classes[code]); if (n) { wr('cloudquest.v1', d); } done.push('구름섬'); } } catch (e) { }
    // 꿈잡
    try { const d = rd('dreamjob.v1', null); if (d && d.profiles && Object.values(d.profiles).some(p => p && p.classId === 'cmagic')) { if (Apply.dream(d)) wr('dreamjob.v1', d); done.push('꿈잡'); } } catch (e) { }
    // 도트 게임
    try { if (Apply.dot()) done.push('도트 게임'); } catch (e) { }
    // 페르소나 스쿨 (연결되어 있을 때만, 서버로)
    if (opt.persona !== false && M.PS.token() && (S().persona || {}).code) { try { await M.PS.sync(); done.push('페르소나 스쿨'); } catch (e) { if (!opt.quiet) UI.toast('페르소나 스쿨에는 보내지 못했어요: ' + e.message, 3500); } }
    return done.join(' · ');
  }
  function set(sid, c) { all()[sid] = Object.assign(clean(c, sid), { upd: Date.now() }); State.save(); if (MC.bus) MC.bus.emit('points', { sids: [sid], amt: 0, reason: '' }); }

  /* ======================= 꾸미기 화면 (스튜디오·키오스크 함께) ======================= */
  function editor(box, sid, opt) {
    opt = opt || {};
    let c = get(sid), frame = 0, tm = 0;
    const sw = (k, cols) => `<div class="cs-sw">${cols.map(i => `<button class="cs-dot ${c[k] === i ? 'on' : ''}" data-c="${k}" data-v="${i}" style="background:${COL[i]}" aria-label="${k} ${i}"></button>`).join('')}</div>`;
    const opts = (k, list) => `<div class="cs-opts">${list.map(([v, t]) => `<button class="chip ${c[k] === v ? 'on' : ''}" data-o="${k}" data-v="${esc(v)}">${esc(t)}</button>`).join('')}</div>`;
    const draw = () => {
      const s = Class.byId(sid);
      box.innerHTML = `<div class="cs-ed">
        <div class="cs-stage"><div class="cs-big" id="cs-big">${svg(c, opt.kid ? 220 : 192, frame)}</div><b class="cs-nm">${esc(s ? s.name : '')}</b>
          <div class="cs-mini">${[48, 32, 24].map(z => svg(c, z)).join('')}</div>
          <div class="row" style="gap:6px;justify-content:center;flex-wrap:wrap"><button class="btn sm ghost" id="cs-rand">🎲 랜덤</button><button class="btn sm ghost" id="cs-walk">${frame === 2 ? '⏸ 멈추기' : '🚶 걷기'}</button>${opt.kid ? '' : '<button class="btn sm ghost" id="cs-png">🖼️ 그림 저장</button>'}</div>
          <div class="cs-where"><b>이렇게 나와요</b><span>🪄 매직클래스 — 이 그림 그대로</span><span>👾 도트 게임 — 이 그림이 주인공</span><span>🧑‍🚀 꿈잡 — 같은 피부·머리·옷 색</span><span>🏫 페르소나 스쿨 — 같은 머리·옷·모자</span><span>☁️ 구름섬 — ${esc((PARTS.animal.find(a => a[0] === c.animal) || ['', ''])[1])} 친구 + 같은 모자·안경·장식</span></div>
        </div>
        <div class="cs-parts">
          <div class="cs-g"><h4>피부</h4>${sw('skin', [0, 1, 2, 3])}</div>
          <div class="cs-g"><h4>머리 모양</h4><div class="cs-opts">${PARTS.hair.map(([t, v]) => `<button class="chip cs-hb ${c.hair === v ? 'on' : ''}" data-o="hair" data-v="${v}">${svg(Object.assign({}, c, { hair: v, hat: 'none' }), 28)}${esc(t)}</button>`).join('')}</div></div>
          <div class="cs-g"><h4>머리색</h4>${sw('hairColor', [4, 3, 2, 14, 5, 7, 6, 12, 11, 9, 10, 8, 13])}</div>
          <div class="cs-g"><h4>눈</h4>${opts('eyes', PARTS.eyes)}</div>
          <div class="cs-g"><h4>윗옷</h4>${sw('top', [9, 10, 8, 5, 7, 6, 12, 11, 13, 14, 4, 3])}</div>
          <div class="cs-g"><h4>바지</h4>${sw('bottom', [10, 4, 14, 3, 2, 8, 11, 6, 13])}</div>
          <div class="cs-g"><h4>모자</h4>${opts('hat', PARTS.hat)}${c.hat !== 'none' && c.hat !== 'crown' ? sw('hatColor', [10, 6, 12, 8, 5, 11, 7, 4, 13]) : ''}</div>
          <div class="cs-g"><h4>안경</h4>${opts('glasses', PARTS.glasses)}</div>
          <div class="cs-g"><h4>목 장식</h4>${opts('neck', PARTS.neck)}${c.neck !== 'none' ? sw('neckColor', [6, 10, 8, 5, 12, 11, 7, 4]) : ''}</div>
          <div class="cs-g"><h4>등 장식</h4>${opts('back', PARTS.back)}${c.back !== 'none' ? sw('backColor', [12, 6, 9, 8, 5, 11, 13, 7]) : ''}</div>
          <div class="cs-g"><h4>구름섬에서 변신할 동물 <small class="muted">3D 동물 세상</small></h4>${opts('animal', PARTS.animal)}</div>
        </div></div>
        <div class="row" style="justify-content:flex-end;gap:8px;margin-top:14px">${opt.kid ? '' : `<button class="btn ghost" id="cs-reset">처음 모습으로</button>`}<button class="btn mint ${opt.kid ? 'lg' : ''}" id="cs-save">${icon('check')}${opt.kid ? '다 만들었어요!' : '저장하고 모든 프로그램에 적용'}</button></div>`;
    };
    const anim = () => { clearInterval(tm); if (frame === 2) { let f = 0; tm = setInterval(() => { const b = box.querySelector('#cs-big'); if (!b) return clearInterval(tm); f = 1 - f; b.innerHTML = svg(c, opt.kid ? 220 : 192, f); }, 260); } };
    draw();
    box.onclick = async e => {
      const t = e.target.closest('[data-c],[data-o],#cs-rand,#cs-walk,#cs-save,#cs-reset,#cs-png'); if (!t) return;
      if (t.id === 'cs-png') { const b = await (await fetch(X.png(c, 512))).blob(); UI.download(`${Class.name(sid)}_캐릭터.png`, b, 'image/png'); return; }
      if (t.dataset.c) { c[t.dataset.c] = +t.dataset.v; Sound.play('pop'); }
      else if (t.dataset.o) { c[t.dataset.o] = t.dataset.o === 'hair' ? +t.dataset.v : t.dataset.v; Sound.play('pop'); }
      else if (t.id === 'cs-rand') { const p = l => l[Math.floor(Math.random() * l.length)]; c = clean({ skin: p([0, 1, 2, 3]), hair: p([0, 1, 2, 3, 4]), hairColor: p([4, 3, 2, 5, 7, 6, 12, 11]), eyes: p(PARTS.eyes)[0], top: p([5, 6, 7, 8, 9, 10, 11, 12]), bottom: p([10, 4, 14, 3, 8]), neck: p(PARTS.neck)[0], neckColor: p([6, 10, 8, 5]), hat: Math.random() < .55 ? p(PARTS.hat)[0] : 'none', hatColor: p([10, 6, 12, 8, 5]), glasses: Math.random() < .3 ? p(PARTS.glasses)[0] : 'none', back: Math.random() < .5 ? p(PARTS.back)[0] : 'none', backColor: p([12, 6, 9, 8, 5]), animal: p(PARTS.animal)[0] }, sid); Sound.play('pop'); }
      else if (t.id === 'cs-walk') { frame = frame === 2 ? 0 : 2; }
      else if (t.id === 'cs-reset') { c = base(sid); }
      else if (t.id === 'cs-save') {
        clearInterval(tm); set(sid, c); Sound.play('tada');
        const where = await apply({ quiet: !!opt.kid });
        if (opt.onSave) opt.onSave(where); else UI.toast(`저장했어요${where ? ` · ${where}에 적용` : ''}`, 3000);
        return;
      }
      draw(); anim();
    };
    return () => clearInterval(tm);
  }

  /** 반 전체 캐릭터 한 장 (교실 게시·인쇄용 PNG) */
  async function sheet(list) {
    const cols = Math.min(6, list.length), rows = Math.ceil(list.length / cols), cw = 200, ch = 236, top = 70;
    const cv = document.createElement('canvas'); cv.width = cols * cw + 40; cv.height = rows * ch + top + 20;
    const x = cv.getContext('2d'); x.fillStyle = '#fffdf8'; x.fillRect(0, 0, cv.width, cv.height); x.imageSmoothingEnabled = false;
    x.fillStyle = '#1c1917'; x.font = '800 30px Pretendard, sans-serif'; x.fillText(`${S().cls.name} 캐릭터`, 20, 46);
    const load = src => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.src = src; });
    for (let i = 0; i < list.length; i++) {
      const s = list[i], cx = 20 + (i % cols) * cw, cy = top + Math.floor(i / cols) * ch;
      x.fillStyle = '#f1efe8'; x.fillRect(cx + 8, cy + 4, cw - 16, ch - 16);
      x.drawImage(await load(X.png(get(s.id), 176)), cx + 12, cy + 8, 176, 176);
      x.fillStyle = '#1c1917'; x.font = '700 18px Pretendard, sans-serif'; x.textAlign = 'center'; x.fillText(`${s.no}. ${s.name}`, cx + cw / 2, cy + 206); x.textAlign = 'left';
    }
    const b = await new Promise(r => cv.toBlob(r, 'image/png'));
    UI.download(`${S().cls.name}_캐릭터.png`.replace(/[\\/:*?"<>|\s]+/g, '_'), b, 'image/png');
  }

  /* ======================= 캐릭터 스튜디오 화면 ======================= */
  let pick = null;
  views.studio = {
    title: '캐릭터 스튜디오',
    sub: () => '학생마다 캐릭터 하나 — 여기서 만들면 매직클래스·도트 게임·꿈잡·페르소나 스쿨·구름섬에 모두 같은 모습으로 나와요',
    nav: 'studio',
    render(root, param, actions) {
      const list = Class.students();
      let stop = null;
      const kid = param === 'kid';
      actions.innerHTML = kid ? `<button class="btn sm ghost" id="cs-exit">${icon('back')}선생님 화면</button>` : `<button class="btn sm ghost" id="cs-kid">${icon('tablet')}학생이 직접 만들기</button><button class="btn sm ghost" id="cs-sheet">${icon('print')}반 전체 캐릭터 한 장</button><button class="btn sm ghost" id="cs-all">${icon('spark')}모두 다시 적용</button>`;
      const a1 = actions.querySelector('#cs-kid'); if (a1) a1.onclick = () => MC.go('studio-kid');
      const a2 = actions.querySelector('#cs-exit'); if (a2) a2.onclick = () => MC.go('studio');
      const a4 = actions.querySelector('#cs-sheet'); if (a4) a4.onclick = () => sheet(list);
      const a3 = actions.querySelector('#cs-all'); if (a3) a3.onclick = async () => {
        const st = all(); list.forEach(s => { if (!st[s.id]) st[s.id] = Object.assign(base(s.id), { upd: Date.now() }); });
        State.save(); const w = await apply(); UI.toast(w ? `${list.length}명의 캐릭터를 ${w}에 적용했어요` : '저장했어요 — 프로그램을 열면 적용돼요', 3500); draw();
      };
      if (!list.length) { root.innerHTML = `<div class="card empty"><div style="font-size:40px">🎨</div><b>먼저 우리 반 학생을 등록해 주세요.</b></div>`; return; }
      const draw = () => {
        if (stop) { stop(); stop = null; }
        if (kid && !pick) {
          root.innerHTML = `<section class="card"><h2 style="font-size:26px">🎨 내 캐릭터 만들기 — 나는 누구인가요?</h2><div class="cs-who">${list.map(s => `<button data-s="${esc(s.id)}">${svgOf(s.id, 56)}<b>${esc(s.no)}. ${esc(s.name)}</b>${has(s.id) ? '<span>✓</span>' : ''}</button>`).join('')}</div></section>`;
          return;
        }
        const sid = pick && list.some(s => s.id === pick) ? pick : list[0].id; pick = sid;
        root.innerHTML = `${kid ? '' : `<section class="card"><div class="cs-who sm">${list.map(s => `<button data-s="${esc(s.id)}" class="${s.id === sid ? 'on' : ''}">${svgOf(s.id, 40)}<b>${esc(s.name)}</b>${has(s.id) ? '' : '<span class="muted">처음 모습</span>'}</button>`).join('')}</div></section>`}<section class="card" id="cs-box"></section>`;
        stop = editor(root.querySelector('#cs-box'), sid, kid ? { kid: true, onSave: () => { const nm = Class.name(sid); pick = null; draw(); UI.reveal('내 캐릭터 완성!', nm, { sub: '모든 프로그램에서 이 모습으로 만나요' }); } } : { onSave: w => { UI.toast(`${Class.name(sid)} 캐릭터를 저장했어요${w ? ` · ${w}에 적용` : ''}`, 3000); draw(); } });
      };
      root.onclick = e => { const b = e.target.closest('.cs-who [data-s]'); if (!b) return; pick = b.dataset.s; draw(); };
      if (kid) pick = null;
      draw();
      return () => { if (stop) stop(); };
    }
  };

  MC.Char = { COL, PARTS, get, set, has, base, clean, grid, svg, svgOf, png: (sid, size, opt) => X.png(get(sid), size, opt), toDot, toCloud, toDream, toPersona, Apply, apply, editor, open(sid) { pick = sid; MC.go('studio'); } };
})();
