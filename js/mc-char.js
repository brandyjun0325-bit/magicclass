/* 매직클래스 캐릭터 — 모든 프로그램이 함께 쓰는 캐릭터 그림 (캐릭터 스튜디오에서 만든 모습)
   - 매직클래스 밖 프로그램(에듀 게임·원본 매직클래스·CLASS·OS 등)도 이 파일 하나로 같은 캐릭터를 그려요
   - 학생 캐릭터는 같은 브라우저의 매직클래스 저장소(magicclass-plus:v1 → chars)에서 읽어요. 만든 적 없으면 학생마다 정해진 처음 모습
   window.MCChar: COL · PARTS · base · clean · grid · svg · png · toDot · toCloud · toDream · toPersona
                  find({id,no,name}) · svgFor · pngFor · onChange(fn) · decorate(root, opt) */
(function (root) {
  'use strict';
  if (root.MCChar) return;
  const KEY = 'magicclass-plus:v1';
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


  /** PNG (data URL) — 투명 배경, 도트가 또렷하게 (size: 한 변 픽셀) */
  function png(c, size, opt) {
    opt = opt || {};
    const n = size || 256, cv = document.createElement('canvas'); cv.width = n; cv.height = n;
    const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
    if (opt.bg) { x.fillStyle = opt.bg; x.fillRect(0, 0, n, n); }
    const pad = opt.pad == null ? Math.round(n * 0.06) : opt.pad, u = (n - pad * 2) / 16;
    grid(c, opt.frame).forEach((row, y) => row.forEach((col, i) => { if (col) { x.fillStyle = col; x.fillRect(Math.floor(pad + i * u), Math.floor(pad + y * u), Math.ceil(u), Math.ceil(u)); } }));
    return cv.toDataURL('image/png');
  }

  /* ---------- 매직클래스 학생 찾기 (같은 브라우저 저장소) ---------- */
  let cache = null, cacheRaw = null;
  function state() {
    let raw = null; try { raw = localStorage.getItem(KEY); } catch (e) { }
    if (raw === cacheRaw && cache) return cache;
    cacheRaw = raw; let st = null; try { st = JSON.parse(raw || 'null'); } catch (e) { }
    const students = (st && Array.isArray(st.students)) ? st.students : [], chars = (st && st.chars) || {};
    cache = { students, chars, byId: new Map(students.map(s => [String(s.id), s])) };
    return cache;
  }
  const norm = v => String(v == null ? '' : v).replace(/\s+/g, '').trim();
  /** {id, no, name} → 매직클래스 학생 (id 그대로·'mc_' 붙은 id·번호+이름·이름 순서로) */
  function find(q) {
    if (!q) return null; const S = state(); if (!S.students.length) return null;
    const id = q.id == null ? '' : String(q.id);
    if (id && S.byId.has(id)) return S.byId.get(id);
    const m = /^mc[_-](.+)$/.exec(id); if (m && S.byId.has(m[1])) return S.byId.get(m[1]);
    const nm = norm(q.name), no = parseInt(q.no, 10);
    if (nm && no) { const s = S.students.find(x => norm(x.name) === nm && +x.no === no); if (s) return s; }
    if (nm) { const l = S.students.filter(x => norm(x.name) === nm); if (l.length === 1) return l[0]; }
    return null;
  }
  const charOf = s => clean(state().chars[s.id], s.id);
  function svgFor(q, size) { const s = find(q); return s ? svg(charOf(s), size) : ''; }
  function pngFor(q, size, opt) { const s = find(q); return s ? png(charOf(s), size, opt) : ''; }
  /** 매직클래스에서 캐릭터·명단이 바뀌면 */
  function onChange(fn) { root.addEventListener('storage', e => { if (e.key === KEY) { cache = null; try { fn(); } catch (er) { } } }); }

  /** 이름만 쓰인 칸(학생 명단·출석·자리 등) 앞에 캐릭터를 붙여요 — 원래 화면은 건드리지 않고 */
  function decorate(el, opt) {
    opt = opt || {};
    const size = opt.size || 22, sel = opt.selector || 'td,th,button,span,div,p,li,b,strong,h3,h4,label';
    let t = 0;
    const run = () => {
      const S = state(); if (!S.students.length) return;
      const names = new Map(); S.students.forEach(s => { const k = norm(s.name); if (k) names.set(k, names.has(k) ? null : s); });
      el.querySelectorAll(sel).forEach(n => {
        if (n.closest('[data-mcchar-skip],input,textarea,select,[contenteditable="true"]')) return;
        if (n.children.length && !(n.children.length === 1 && n.firstElementChild.classList.contains('mc-char'))) return;
        const txt = norm(n.textContent); if (!txt || txt.length > 12) return;
        const s = names.get(txt); const had = n.firstElementChild && n.firstElementChild.classList.contains('mc-char');
        if (!s) { if (had) n.firstElementChild.remove(); return; }
        const fz = parseFloat(getComputedStyle(n).fontSize) || 16, z = Math.round(Math.max(size, Math.min(48, fz * 1.5)));
        const html = svg(charOf(s), z).replace('class="mc-char"', `class="mc-char" data-mcchar="${String(s.id).replace(/"/g, '')}" style="display:inline-block;vertical-align:middle;margin-right:4px;image-rendering:pixelated"`);
        if (had && n.firstElementChild.outerHTML === html) return;
        if (had) n.firstElementChild.remove();
        n.insertAdjacentHTML('afterbegin', html);
      });
    };
    const kick = () => { clearTimeout(t); t = setTimeout(() => { mo.disconnect(); try { run(); } finally { mo.observe(el, { childList: true, subtree: true, characterData: true }); } }, 120); };
    const mo = new MutationObserver(kick);
    mo.observe(el, { childList: true, subtree: true, characterData: true });
    onChange(kick); kick();
    return { refresh: kick, stop: () => mo.disconnect() };
  }

  root.MCChar = { COL, PARTS, base, clean, grid, svg, png, toDot, toCloud, toDream, toPersona, find, charOf, svgFor, pngFor, onChange, decorate, state };
})(typeof window !== 'undefined' ? window : globalThis);
