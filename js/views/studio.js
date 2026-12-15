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

  /* 페르소나 스쿨과 같은 15색 (0~3은 피부색) — 모든 프로그램에 같은 색으로 옮겨져요 */
  const COL = ['#ffd7b5', '#e8b48a', '#a8714f', '#6b4632', '#2b2b33', '#f6d45a', '#ff7a7a', '#ff9f43', '#58c27d', '#64b5ff', '#3d6ee0', '#a77ee8', '#ff8fc8', '#f4f4f4', '#8c8c98'];
  const PARTS = {
    hair: [['짧은 머리', 0], ['단발', 1], ['긴 머리', 2], ['곱슬', 3], ['묶은 머리', 4]],
    eyes: [['dot', '동글'], ['sparkle', '반짝'], ['sleepy', '졸린'], ['wink', '윙크']],
    neck: [['none', '없음'], ['scarf', '목도리'], ['cape', '망토'], ['bowtie', '나비넥타이']],
    hat: [['none', '없음'], ['cap', '야구모자'], ['crown', '왕관'], ['wizard', '마법사 모자'], ['flower', '꽃'], ['headphones', '헤드폰'], ['ribbon', '리본'], ['tophat', '신사 모자']],
    glasses: [['none', '없음'], ['round', '동그란 안경'], ['sun', '선글라스'], ['star', '별 안경']],
    back: [['none', '없음'], ['backpack', '가방'], ['wings', '날개'], ['balloon', '풍선']],
    animal: [['rabbit', '🐰 토끼'], ['cat', '🐱 고양이'], ['bear', '🐻 곰'], ['fox', '🦊 여우'], ['dog', '🐶 강아지'], ['chick', '🐥 병아리'], ['panda', '🐼 판다'], ['penguin', '🐧 펭귄']]
  };
  const KEYS = { eyes: 1, neck: 1, hat: 1, glasses: 1, back: 1, animal: 1 };
  const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

  /** 처음 모습: 학생마다 조금씩 다르게 (같은 학생은 늘 같은 모습) */
  function base(sid) {
    const h = hash(sid), p = (l, k) => l[(h >>> k) % l.length];
    return { v: 1, skin: (h >>> 3) % 3, hair: (h >>> 5) % 5, hairColor: p([4, 3, 2, 4, 3], 7), eyes: 'dot', top: p([9, 6, 8, 7, 11, 12, 10, 5], 9), bottom: p([10, 4, 14, 3], 12),
      neck: 'none', neckColor: 6, hat: 'none', hatColor: 10, glasses: 'none', back: 'none', backColor: 12, animal: p(PARTS.animal.map(a => a[0]), 14), upd: 0 };
  }
  function clean(c, sid) {
    const d = base(sid || ''), o = Object.assign({}, d), x = c && typeof c === 'object' ? c : {};
    ['skin'].forEach(k => { if (Number.isInteger(x[k]) && x[k] >= 0 && x[k] <= 3) o[k] = x[k]; });
    if (Number.isInteger(x.hair) && x.hair >= 0 && x.hair <= 4) o.hair = x.hair;
    ['hairColor', 'top', 'bottom', 'neckColor', 'hatColor', 'backColor'].forEach(k => { if (Number.isInteger(x[k]) && x[k] >= 0 && x[k] < COL.length) o[k] = x[k]; });
    Object.keys(KEYS).forEach(k => { if (PARTS[k].some(p => p[0] === x[k])) o[k] = x[k]; });
    o.upd = +x.upd || 0;
    return o;
  }
  const all = () => { const st = S(); if (!st.chars || typeof st.chars !== 'object') st.chars = {}; return st.chars; };
  const get = sid => clean(all()[sid], sid);
  const has = sid => !!all()[sid];

  /* ======================= 16×16 도트 그림 ======================= */
  const shade = (hex, amt) => { const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, v + amt)); return '#' + ((1 << 24) | (f(n >> 16 & 255) << 16) | (f(n >> 8 & 255) << 8) | f(n & 255)).toString(16).slice(1); };
  /** 캐릭터 → 16×16 색 배열 (frame 1 = 걷는 모습) */
  function grid(c, frame) {
    c = clean(c);
    const g = Array.from({ length: 16 }, () => Array(16).fill(null));
    const R = (x, y, w, h, col) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && i < 16 && j >= 0 && j < 16) g[j][i] = col; };
    const skin = COL[c.skin], hair = COL[c.hairColor], top = COL[c.top], bot = COL[c.bottom], nc = COL[c.neckColor], hc = COL[c.hatColor], bc = COL[c.backColor];
    const dark = '#2b2b33', eye = '#2b2540';
    // 등 장식 (뒤)
    if (c.back === 'wings') { R(1, 8, 2, 3, bc); R(0, 9, 1, 1, bc); R(13, 8, 2, 3, bc); R(15, 9, 1, 1, bc); R(2, 7, 1, 1, bc); R(13, 7, 1, 1, bc); }
    if (c.back === 'balloon') { R(13, 5, 1, 5, '#8c8c98'); R(12, 1, 3, 3, bc); R(13, 4, 1, 1, bc); R(12, 1, 1, 1, shade(bc, 40)); }
    if (c.neck === 'cape') { R(2, 8, 1, 5, nc); R(13, 8, 1, 5, nc); }
    // 다리·신발
    const lx = frame ? 4 : 5, rx = frame ? 10 : 9;
    R(5, 12, 6, 1, bot); R(lx, 12, 2, 2, bot); R(rx, 12, 2, 2, bot);
    R(lx, 14, 2, 1, dark); R(rx, 14, 2, 1, dark);
    // 몸·팔
    R(4, 8, 8, 4, top); R(4, 11, 8, 1, shade(top, -35));
    R(3, 8, 1, 1, top); R(12, 8, 1, 1, top);
    R(3, 9, 1, 2, skin); R(12, 9, 1, 2, skin);
    // 얼굴
    R(4, 3, 8, 5, skin); g[7][4] = null; g[7][11] = null; R(5, 7, 6, 1, shade(skin, -18));
    // 머리카락
    R(5, 1, 6, 1, hair); R(4, 2, 8, 1, hair);
    if (c.hair === 0) { R(4, 3, 1, 1, hair); R(11, 3, 1, 1, hair); }
    if (c.hair === 1) { R(3, 3, 1, 4, hair); R(12, 3, 1, 4, hair); R(4, 3, 1, 1, hair); R(11, 3, 1, 1, hair); }
    if (c.hair === 2) { R(3, 3, 1, 7, hair); R(12, 3, 1, 7, hair); R(4, 3, 1, 1, hair); R(11, 3, 1, 1, hair); }
    if (c.hair === 3) { R(5, 0, 1, 1, hair); R(7, 0, 2, 1, hair); R(10, 0, 1, 1, hair); R(4, 1, 8, 1, hair); R(3, 2, 1, 3, hair); R(12, 2, 1, 3, hair); R(4, 3, 1, 1, hair); R(11, 3, 1, 1, hair); }
    if (c.hair === 4) { R(4, 3, 1, 1, hair); R(11, 3, 1, 1, hair); R(12, 2, 2, 1, hair); R(13, 3, 1, 3, hair); }
    // 눈·볼·입
    if (c.eyes === 'dot') { R(6, 5, 1, 1, eye); R(9, 5, 1, 1, eye); }
    if (c.eyes === 'sparkle') { R(6, 4, 1, 2, eye); R(9, 4, 1, 2, eye); R(6, 4, 1, 1, '#ffffff'); R(9, 4, 1, 1, '#ffffff'); }
    if (c.eyes === 'sleepy') { R(5, 5, 2, 1, eye); R(9, 5, 2, 1, eye); }
    if (c.eyes === 'wink') { R(6, 5, 1, 1, eye); R(9, 5, 2, 1, eye); R(10, 4, 1, 1, eye); }
    R(5, 6, 1, 1, '#ff9aa8'); R(10, 6, 1, 1, '#ff9aa8'); R(7, 6, 2, 1, '#b8455a');
    // 안경
    if (c.glasses === 'round') { R(5, 5, 1, 1, dark); R(7, 5, 2, 1, dark); R(10, 5, 1, 1, dark); R(5, 4, 3, 1, dark); R(8, 4, 3, 1, dark); }
    if (c.glasses === 'sun') { R(5, 4, 6, 2, dark); R(6, 4, 1, 1, '#64b5ff'); R(9, 4, 1, 1, '#64b5ff'); }
    if (c.glasses === 'star') { R(5, 5, 3, 1, '#f6d45a'); R(8, 5, 3, 1, '#f6d45a'); R(6, 4, 1, 1, '#f6d45a'); R(9, 4, 1, 1, '#f6d45a'); R(6, 5, 1, 1, eye); R(9, 5, 1, 1, eye); }
    // 목 장식·가방끈
    if (c.neck === 'scarf') { R(4, 8, 8, 1, nc); R(10, 9, 1, 2, nc); }
    if (c.neck === 'bowtie') { R(6, 8, 1, 1, nc); R(9, 8, 1, 1, nc); R(7, 8, 2, 1, shade(nc, -40)); }
    if (c.neck === 'cape') R(3, 8, 10, 1, nc);
    if (c.back === 'backpack') { R(5, 8, 1, 3, bc); R(10, 8, 1, 3, bc); R(3, 8, 1, 1, shade(bc, -30)); R(12, 8, 1, 1, shade(bc, -30)); }
    // 모자
    if (c.hat === 'cap') { R(5, 0, 6, 1, hc); R(4, 1, 8, 2, hc); R(3, 3, 10, 1, shade(hc, -40)); R(7, 1, 2, 1, '#f4f4f4'); }
    if (c.hat === 'crown') { R(5, 1, 6, 2, '#f6d45a'); R(5, 0, 1, 1, '#f6d45a'); R(8, 0, 1, 1, '#f6d45a'); R(10, 0, 1, 1, '#f6d45a'); R(7, 2, 2, 1, '#ff7a7a'); }
    if (c.hat === 'wizard') { R(8, 0, 1, 1, hc); R(7, 1, 3, 1, hc); R(5, 2, 6, 1, hc); R(8, 1, 1, 1, '#f6d45a'); R(3, 3, 10, 1, shade(hc, -40)); }
    if (c.hat === 'flower') { R(10, 1, 1, 1, hc); R(9, 2, 1, 1, hc); R(11, 2, 1, 1, hc); R(10, 3, 1, 1, hc); R(10, 2, 1, 1, '#f6d45a'); }
    if (c.hat === 'headphones') { R(5, 0, 6, 1, dark); R(4, 1, 1, 2, dark); R(11, 1, 1, 2, dark); R(3, 3, 1, 3, hc); R(12, 3, 1, 3, hc); }
    if (c.hat === 'ribbon') { R(9, 0, 1, 2, hc); R(11, 0, 1, 2, hc); R(10, 1, 1, 1, shade(hc, -40)); }
    if (c.hat === 'tophat') { R(5, 0, 6, 2, dark); R(5, 1, 6, 1, hc); R(3, 2, 10, 1, dark); }
    return g;
  }
  /** SVG (작은 크기도 또렷하게) */
  function svg(c, size, frame) {
    const g = grid(c, frame); let out = '';
    g.forEach((row, y) => { let x = 0; while (x < 16) { const col = row[x]; if (!col) { x++; continue; } let w = 1; while (x + w < 16 && row[x + w] === col) w++; out += `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${col}"/>`; x += w; } });
    return `<svg class="mc-char" viewBox="0 0 16 16" width="${size || 32}" height="${size || 32}" shape-rendering="crispEdges" aria-hidden="true">${out}</svg>`;
  }
  /** 학생 → SVG (만든 적 없으면 처음 모습) */
  const svgOf = (sid, size) => svg(get(sid), size);

  /* ======================= 프로그램마다 옮기기 ======================= */
  const PICO = ['#000000', '#1D2B53', '#7E2553', '#008751', '#AB5236', '#5F574F', '#C2C3C7', '#FFF1E8', '#FF004D', '#FFA300', '#FFEC27', '#00E436', '#29ADFF', '#83769C', '#FF77A8', '#FFCCAA'];
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const PRGB = PICO.map(rgb);
  const near = h => { const a = rgb(h); let b = 0, bd = 1e9; PRGB.forEach((p, i) => { const d = (p[0] - a[0]) ** 2 * 0.3 + (p[1] - a[1]) ** 2 * 0.59 + (p[2] - a[2]) ** 2 * 0.11; if (d < bd) { bd = d; b = i; } }); return b.toString(16); };
  /** 도트 게임 주인공 그림 2장 (16색 팔레트 글자) */
  const toDot = c => [0, 1].map(f => grid(c, f).map(row => row.map(col => col ? near(col) : '.').join('')).join(''));
  const SPECIES = { rabbit: '#fdfbf7', cat: '#f7c77e', bear: '#a0714f', fox: '#ff8a3d', dog: '#e9cfa6', chick: '#ffe066', panda: '#fdfbf7', penguin: '#3b3f58' };
  /** 구름섬 3D 동물 친구 */
  const toCloud = c => { c = clean(c); return { species: c.animal, body: SPECIES[c.animal], accent: '#ffb6c8', outfit: c.neck, outfitColor: COL[c.neckColor], hat: c.hat, hatColor: COL[c.hatColor], glasses: c.glasses, back: c.back, backColor: COL[c.backColor], eyes: c.eyes, size: 1, tag: true }; };
  /** 꿈잡 키우기 */
  const toDream = c => { c = clean(c); return { skin: COL[c.skin], hair: COL[c.hairColor], style: c.hair === 1 || c.hair === 2 ? 1 : 0, shirt: COL[c.top] }; };
  const PHAT = { none: '없음', cap: '야구모자', crown: '왕관', wizard: '비니', flower: '리본', headphones: '머리띠', ribbon: '리본', tophat: '비니' };
  /** 페르소나 스쿨 (색은 같은 15색의 번호) */
  const toPersona = (c, upd) => { c = clean(c); return { skin: c.skin, hair: c.hairColor, hairStyle: c.hair, shirt: c.top, pants: c.bottom, hat: PHAT[c.hat] || '없음', upd: upd || c.upd || 1 }; };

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
          <div class="row" style="gap:6px;justify-content:center;flex-wrap:wrap"><button class="btn sm ghost" id="cs-rand">🎲 랜덤</button><button class="btn sm ghost" id="cs-walk">${frame === 2 ? '⏸ 멈추기' : '🚶 걷기'}</button></div>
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
      const t = e.target.closest('[data-c],[data-o],#cs-rand,#cs-walk,#cs-save,#cs-reset'); if (!t) return;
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
      actions.innerHTML = kid ? `<button class="btn sm ghost" id="cs-exit">${icon('back')}선생님 화면</button>` : `<button class="btn sm ghost" id="cs-kid">${icon('tablet')}학생이 직접 만들기</button><button class="btn sm ghost" id="cs-all">${icon('spark')}모두 다시 적용</button>`;
      const a1 = actions.querySelector('#cs-kid'); if (a1) a1.onclick = () => MC.go('studio-kid');
      const a2 = actions.querySelector('#cs-exit'); if (a2) a2.onclick = () => MC.go('studio');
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

  MC.Char = { COL, PARTS, get, set, has, base, clean, grid, svg, svgOf, toDot, toCloud, toDream, toPersona, Apply, apply, editor, open(sid) { pick = sid; MC.go('studio'); } };
})();
