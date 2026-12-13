/* 교육과정 — 2022 개정 초등 성취기준 611개 · 바구니 · 자료 연결 현황 · 교육과정 나침반 연계 */
(function () {
  'use strict';
  const { icon, esc, UI, S, State, views } = MC;
  const Lib = MC.Lib, T = Lib.TYPES, Curri = MC.Curri, C = Curri.data;
  let f = { band: '', subj: '', q: '', only: '' };

  const basket = () => { const st = S(); if (!st.basket) st.basket = []; return st.basket; };
  const linked = () => { const m = {}; Lib.all().forEach(x => (x.stds || []).forEach(c => (m[c] = m[c] || []).push(x))); return m; };
  const subjName = id => (Curri.SUBJ[id] || {}).name || id;

  views.curri = {
    title: p => p ? `[${p}]` : '교육과정',
    sub: p => p ? subjName((Curri.std(p) || {}).s) + ' · ' + (Curri.BAND[(Curri.std(p) || {}).b] || '') : '2022 개정 초등 성취기준 611개 — 자료와 이어 두면 지식 지도가 되고, 어느 성취기준에 자료가 부족한지 보여요',
    nav: 'curri', back: p => p ? 'curri' : '',
    render(root, param, actions) {
      if (param) return detail(root, param, actions);
      if (!f.band) { const g = +S().cls.grade; f.band = g ? String(Curri.band(g)) : '4'; }
      actions.innerHTML = `<button class="btn sm ghost" id="cmp">${icon('ext')}교육과정 나침반 열기</button>`;
      actions.querySelector('#cmp').onclick = () => MC.openApp('compass', {});
      root.innerHTML = `<div class="curri-top"><div id="bands"></div><div class="search grow">${icon('search')}<input class="input" id="cq" placeholder="성취기준 낱말·코드 검색 (예: 분수, 4과)" value="${esc(f.q)}"></div><div id="only"></div></div>
        <div class="chips" id="subs" style="margin:10px 0 14px"></div>
        <div class="curri-layout"><div id="list"></div><aside class="col" style="gap:16px"><section class="card" id="bk"></section><section class="card" id="cov"></section></aside></div>`;
      root.querySelector('#bands').appendChild(UI.seg([{ value: '2', label: '1~2학년' }, { value: '4', label: '3~4학년' }, { value: '6', label: '5~6학년' }], f.band, v => { f.band = v; f.subj = ''; draw(); }));
      root.querySelector('#only').appendChild(UI.seg([{ value: '', label: '전체' }, { value: 'has', label: '자료 있음' }, { value: 'none', label: '자료 없음' }], f.only, v => { f.only = v; drawList(); }));
      let tmr; root.querySelector('#cq').oninput = e => { clearTimeout(tmr); tmr = setTimeout(() => { f.q = e.target.value; drawList(); }, 150); };
      const draw = () => { drawSubs(); drawList(); drawBasket(); drawCov(); };
      function drawSubs() {
        const subs = C.subjects.filter(s => s.bands.includes(+f.band));
        root.querySelector('#subs').innerHTML = `<button class="chip ${!f.subj ? 'on' : ''}" data-sj="">전체</button>` + subs.map(s => `<button class="chip ${f.subj === s.id ? 'on' : ''}" data-sj="${s.id}" style="--cc:${s.color}"><i class="dot" style="background:${s.color}"></i>${esc(s.name)}</button>`).join('');
      }
      function drawList() {
        const L = linked(), bk = new Set(basket());
        let list = Curri.search(f.q, { band: f.q && /\d/.test(f.q) ? '' : f.band, subj: f.subj });
        if (f.only) list = list.filter(s => f.only === 'has' ? L[s.c] : !L[s.c]);
        const groups = []; list.forEach(s => { const k = `${s.b}|${s.s}|${s.a}`; let g = groups[groups.length - 1]; if (!g || g.k !== k) groups.push(g = { k, s, items: [] }); g.items.push(s); });
        root.querySelector('#list').innerHTML = groups.length ? groups.slice(0, 60).map(g => `<section class="card curri-g"><div class="cg-h"><i class="dot" style="background:${(Curri.SUBJ[g.s.s] || {}).color}"></i><b>${esc(subjName(g.s.s))}</b><span class="muted">${esc(Curri.area(g.s))}</span><span class="grow"></span><span class="small muted">${Curri.BAND[g.s.b]}</span></div>
          ${g.items.map(s => `<div class="std-row2"><button class="std-chip" data-go="${esc(s.c)}">${esc(s.c)}</button><span class="grow st-t" data-go="${esc(s.c)}">${esc(s.t)}</span>${L[s.c] ? `<span class="pill mint" title="연결된 자료">${L[s.c].length}</span>` : ''}<button class="icon-btn bk ${bk.has(s.c) ? 'on' : ''}" data-bk="${esc(s.c)}" title="바구니에 담기">${bk.has(s.c) ? '★' : '☆'}</button></div>`).join('')}</section>`).join('') + (groups.length > 60 ? '<p class="small muted">검색어로 더 좁혀 보세요.</p>' : '') : '<div class="card empty">찾는 성취기준이 없어요.</div>';
      }
      function drawBasket() {
        const b = basket();
        root.querySelector('#bk').innerHTML = `<h2>⭐ 바구니 <span class="pill gray">${b.length}</span><span class="grow"></span>${b.length ? '<button class="btn sm text" id="bk-x">비우기</button>' : ''}</h2>
          ${b.length ? b.map(c => `<div class="list-row small"><span class="std-chip on" data-go="${esc(c)}">${esc(c)}</span><span class="grow ellip">${esc((Curri.std(c) || {}).t || '')}</span><button class="icon-btn" data-bk="${esc(c)}">${icon('x')}</button></div>`).join('') : '<p class="small muted" style="margin:0">☆를 눌러 이번 단원·프로젝트에 쓸 성취기준을 담아 두세요. 담은 성취기준으로 AI 자료를 만들거나 나침반에서 재구성할 수 있어요.</p>'}
          ${b.length ? `<div class="col" style="gap:8px;margin-top:10px"><button class="btn grape" id="bk-ai">${icon('spark')}이 성취기준으로 자료 만들기</button><div class="row"><button class="btn sm ghost grow" id="bk-save">${icon('download')}묶음으로 저장</button><button class="btn sm ghost grow" id="bk-cmp">🧭 나침반에서 열기</button></div></div>` : ''}`;
      }
      function drawCov() {
        const L = linked(), subs = C.subjects.filter(s => s.bands.includes(+f.band));
        const rows = subs.map(s => { const all = C.standards.filter(x => x.b === +f.band && x.s === s.id); const got = all.filter(x => L[x.c]).length; return { s, n: all.length, got }; });
        const tot = MC.sum(rows.map(r => r.n)), got = MC.sum(rows.map(r => r.got));
        root.querySelector('#cov').innerHTML = `<h2>${icon('chart')}자료 연결 현황 <span class="pill ${got ? 'mint' : 'gray'}">${Curri.BAND[f.band]} ${got}/${tot}</span></h2>
          ${rows.map(r => `<button class="cov-row" data-sj="${r.s.id}"><span>${esc(r.s.name)}</span><span class="bar"><i style="width:${r.n ? r.got / r.n * 100 : 0}%;background:${r.s.color}"></i></span><span class="small muted">${r.got}/${r.n}</span></button>`).join('')}
          <p class="small muted" style="margin:8px 0 0">자료에 성취기준을 연결하면 채워져요. 비어 있는 곳은 '자료 없음'으로 모아 볼 수 있어요.</p>`;
      }
      root.addEventListener('click', async e => {
        const bk = e.target.closest('[data-bk]');
        if (bk) { const b = basket(), c = bk.dataset.bk; const i = b.indexOf(c); i >= 0 ? b.splice(i, 1) : b.push(c); State.save(true); drawList(); drawBasket(); return; }
        const sj = e.target.closest('[data-sj]'); if (sj) { f.subj = f.subj === sj.dataset.sj ? '' : sj.dataset.sj; drawSubs(); drawList(); return; }
        const g = e.target.closest('[data-go]'); if (g) return MC.go('curri-' + g.dataset.go);
        if (e.target.closest('#bk-x')) { S().basket = []; State.save(true); drawList(); drawBasket(); return; }
        if (e.target.closest('#bk-ai')) return MC.go('make-ai-quiz~std:' + encodeURIComponent(basket().join(',')));
        if (e.target.closest('#bk-save')) { const name = await UI.prompt('성취기준 묶음 이름', `${Curri.BAND[f.band]} 성취기준 묶음`); if (!name) return; const s0 = Curri.std(basket()[0]); const x = Lib.add({ type: 'stdset', title: name, body: { codes: basket().slice() }, stds: basket().slice(), sub: s0 ? subjName(s0.s) : '', grade: s0 ? s0.b : '', src: 'curri' }); MC.go('lib-' + x.id); return; }
        if (e.target.closest('#bk-cmp')) return MC.openApp('compass', { codes: basket().slice() });
      });
      draw();
    }
  };

  function detail(root, code, actions) {
    const s = Curri.std(code);
    if (!s) { root.innerHTML = '<div class="card empty">성취기준을 찾을 수 없어요.</div>'; return; }
    const items = Lib.all().filter(x => (x.stds || []).includes(code));
    const sibs = C.standards.filter(x => x.b === s.b && x.s === s.s && x.a === s.a && x.c !== code);
    const inB = basket().includes(code);
    actions.innerHTML = `<button class="btn sm ${inB ? 'gold' : 'ghost'}" id="d-bk">${inB ? '★ 바구니에 있음' : '☆ 바구니에 담기'}</button>`;
    actions.querySelector('#d-bk').onclick = () => { const b = basket(); inB ? b.splice(b.indexOf(code), 1) : b.push(code); State.save(true); MC.refresh(); };
    const subj = Curri.SUBJ[s.s] || {};
    root.innerHTML = `<section class="card std-hero" style="--c:${subj.color}"><div class="row"><span class="std-chip on">${esc(code)}</span><span class="pill gray">${esc(subj.name)}</span><span class="pill gray">${Curri.BAND[s.b]}</span><span class="small muted">${esc(Curri.area(s))}</span></div><p class="std-text">${esc(s.t)}</p></section>
      <div class="grid g-dash" style="margin-top:16px"><section class="card s8"><h2>${icon('link')}이 성취기준과 연결된 자료 <span class="pill gray">${items.length}</span><span class="grow"></span><button class="btn sm ghost" id="d-link">${icon('plus')}자료 연결</button></h2>
        ${items.length ? `<div class="lgrid">${items.map(MC.libCard).join('')}</div>` : '<p class="muted">아직 없어요. 오른쪽에서 AI로 만들거나, 이미 있는 자료를 연결해 보세요.</p>'}</section>
        <section class="card s4"><h2>${icon('spark')}이 성취기준으로 만들기</h2><div class="abtns">${Lib.RECIPES.filter(r => r.id !== 'remedial').map(r => `<button class="abtn" data-r="${r.id}"><span>${r.icon}</span>${esc(r.name)}</button>`).join('')}</div></section>
        <section class="card s12"><h2>${icon('flag')}같은 영역의 성취기준</h2>${sibs.map(x => `<div class="std-row2"><button class="std-chip" data-go="${esc(x.c)}">${esc(x.c)}</button><span class="grow st-t" data-go="${esc(x.c)}">${esc(x.t)}</span></div>`).join('') || '<p class="muted small">없어요</p>'}</section></div>`;
    root.onclick = async e => {
      const r = e.target.closest('[data-r]'); if (r) return MC.go(`make-ai-${r.dataset.r}~std:${encodeURIComponent(code)}`);
      const g = e.target.closest('[data-go]'); if (g) return MC.go('curri-' + g.dataset.go);
      const l = e.target.closest('[data-lib]'); if (l) return MC.go('lib-' + l.dataset.lib);
      if (e.target.closest('#d-link')) { const ids = await MC.pickLib(items.map(x => x.id)); if (!ids) return; Lib.all().forEach(x => { const has = (x.stds || []).includes(code), want = ids.includes(x.id); if (want && !has) x.stds = (x.stds || []).concat(code); if (!want && has) x.stds = x.stds.filter(c => c !== code); }); State.save(); MC.refresh(); }
    };
  }

  /** 성취기준 고르기 (공용) — 추천 + 검색 */
  MC.pickStds = function (preset, o) {
    o = o || {};
    const sel = new Set(preset || []);
    const subj = Curri.subjByName(o.sub);
    let band = o.grade ? String(Curri.band(+o.grade)) : (S().cls.grade ? String(Curri.band(+S().cls.grade)) : ''), sj = subj ? subj.id : '', q = '';
    const sug = o.text ? Curri.suggest(o.text, { band, subj: sj }, 6) : [];
    const body = UI.el(`<div class="col">${sug.length ? `<div><div class="fh">추천 (내용과 겹치는 낱말 기준)</div><div id="ps-sug"></div></div>` : ''}
      <div class="row"><div id="ps-b"></div><select class="select" id="ps-s" style="width:150px"><option value="">모든 교과</option>${C.subjects.map(s => `<option value="${s.id}" ${sj === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><div class="search grow">${icon('search')}<input class="input" id="ps-q" placeholder="낱말·코드"></div></div>
      <div id="ps-l" class="pick-list"></div><div class="small muted" id="ps-n"></div></div>`);
    const row = s => `<button class="rel ${sel.has(s.c) ? 'on' : ''}" data-c="${esc(s.c)}"><span class="std-chip ${sel.has(s.c) ? 'on' : ''}">${esc(s.c)}</span><span class="grow small">${esc(s.t)}</span>${sel.has(s.c) ? '✓' : ''}</button>`;
    const draw = () => {
      if (sug.length) body.querySelector('#ps-sug').innerHTML = sug.map(row).join('');
      const list = Curri.search(q, { band: q && /\d/.test(q) ? '' : band, subj: sj }).slice(0, 120);
      body.querySelector('#ps-l').innerHTML = list.map(row).join('') || '<div class="empty">없어요</div>';
      body.querySelector('#ps-n').textContent = `${sel.size}개 골랐어요`;
    };
    body.querySelector('#ps-b').appendChild(UI.seg([{ value: '', label: '전체' }, { value: '2', label: '1~2' }, { value: '4', label: '3~4' }, { value: '6', label: '5~6' }], band, v => { band = v; draw(); }));
    body.querySelector('#ps-s').onchange = e => { sj = e.target.value; draw(); };
    body.querySelector('#ps-q').oninput = e => { q = e.target.value; draw(); };
    body.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; sel.has(b.dataset.c) ? sel.delete(b.dataset.c) : sel.add(b.dataset.c); draw(); };
    draw();
    return UI.modal({ title: '성취기준 고르기', body, wide: true, autofocus: false, buttons: [{ label: '취소', cls: 'ghost', value: null }, { label: '고르기', value: 'ok' }] }).then(v => v === 'ok' ? [...sel] : null);
  };
})();
