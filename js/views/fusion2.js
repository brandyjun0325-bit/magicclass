/* 함께 들어 있는 프로그램 더하기 2 (2026-12)
   구름섬 지식 탐험대 · 도트 게임 메이커 · 꿈잡 키우기 · 페르소나 스쿨(내 PC 서버)
   - 공통: 프로그램을 열면 '우리 반' 명단이 그 프로그램의 학급·학생 명단이 돼요 (번호·이름 그대로, 로그인 PIN은 프로그램이 처음 한 번 만듦)
   - 학생 기록은 같은 브라우저 저장소에서 바로 읽어 성장 대시보드(board.js)에 모으고, 새 기록은 [결과 가져오기]로 매직 점수에
   - 페르소나 스쿨은 선생님 PC에서 켜는 서버라서 '페르소나 스쿨 연결' 화면(#persona)에서 로그인·명단 맞추기·결과 불러오기를 해요
   MC.More = { CQ, DG, DJ, PS } — board.js·bridge.js·os-shell.js가 함께 씀 */
(function () {
  'use strict';
  const { icon, esc, UI, S, State, Class, Sound, views, ago, bus } = MC;
  const Lib = MC.Lib, INTEG = MC.INTEG, LOCAL = MC.LOCAL;
  if (!INTEG || !Lib) return;
  const rd = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : (JSON.parse(v) || d); } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { UI.toast('브라우저 저장 공간이 부족해요'); return false; } };
  const pin4 = () => String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rid = n => { let s = ''; for (let i = 0; i < n; i++) s += ABC[Math.floor(Math.random() * ABC.length)]; return s; };
  const sub = k => { const st = S(); if (!st[k] || typeof st[k] !== 'object') st[k] = {}; return st[k]; };
  const since = k => Math.max(sub(k).last || 0, S().cls.since || 0);
  const clsName = n => String(S().cls.name || '우리 반').slice(0, n || 40);
  const absUrl = rel => { try { return new URL(rel, location.href).href; } catch (e) { return rel; } };
  const b64e = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  /** 우리 반 명단 → 번호가 겹치지 않는 목록 (번호가 없거나 겹치면 빈 번호를 채움) */
  function numbered(max) {
    const used = new Set(), out = [], later = [];
    Class.students().forEach(s => { const n = parseInt(s.no, 10); if (n >= 1 && n <= max && !used.has(n)) { used.add(n); out.push({ s, no: n }); } else later.push(s); });
    let k = 1; later.forEach(s => { while (used.has(k)) k++; if (k > max) return; used.add(k); out.push({ s, no: k }); });
    return out.sort((a, b) => a.no - b.no);
  }
  const byNo = max => new Map(numbered(max).map(o => [o.no, o.s]));

  /** 자료창고 퀴즈 문항 → { kind, q, ch, a(정답 번호·O/X·답 목록), ex } (형식이 맞지 않으면 null) */
  function items(x) {
    return ((x.body || {}).items || []).map(q => {
      const t = String(q.q || '').trim(); if (!t) return null;
      const ex = q.ex || '', hint = q.hint || '';
      if (q.kind === 'ox') { const a = String(q.a).trim().toUpperCase(); return a === 'O' || a === 'X' ? { kind: 'ox', q: t, a, ex, hint } : null; }
      if (q.kind === 'mc') { const ch = (q.ch || []).map(c => String(c).trim()); return ch.length >= 2 && ch.every(Boolean) && new Set(ch).size === ch.length && +q.a >= 0 && +q.a < ch.length ? { kind: 'mc', q: t, ch, a: +q.a, ex, hint } : null; }
      const acc = String(q.a == null ? '' : q.a).split(/\s*[|;]\s*/).map(s => s.trim()).filter(Boolean);
      return acc.length ? { kind: 'short', q: t, a: acc, ex, hint } : null;
    });
  }

  /** 프로그램마다 같은 문항 번호 (결과를 자료창고 문항으로 되돌려 모을 때 씀) */
  const cqId = (x, i) => 'mc_' + String(x.id).replace(/[^\w]/g, '').slice(-10) + '_' + i;
  const psId = (x, i) => ('m' + String(x.id).replace(/[^\w]/g, '').slice(-12) + '_' + i).slice(0, 30);

  /* ======================= 공통 화면 조각 ======================= */
  /** 새 기록 → 매직 점수 (학생마다 한 줄, 점수는 규칙대로 미리 계산) */
  function awardModal(o) {
    if (!o.rows.length) { UI.toast('새로 가져올 기록이 없어요'); return; }
    const body = UI.el(`<div class="col"><p class="small muted" style="margin:0">${esc(o.rule)}</p>
      <div class="mr-list">${o.rows.map((r, i) => `<label class="list-row small"><input type="checkbox" data-i="${i}" ${r.s && r.g ? 'checked' : ''} ${r.s ? '' : 'disabled'}><b>${esc(r.s ? r.s.name : r.who || '?')}</b>${r.s ? '' : '<span class="pill gray">명단에 없음</span>'}<span class="grow">${esc(r.text)}</span><span class="pill ${r.g ? 'gold' : 'gray'}">${r.g ? '+' + r.g : '기록만'}</span></label>`).join('')}</div></div>`);
    UI.modal({ title: o.title, body, wide: true, buttons: [
      { label: '점수 없이 기록만', cls: 'ghost', onClick: () => { o.done(0); } },
      { label: '매직 점수 주기', onClick: bd => {
        let n = 0;
        o.rows.forEach((r, i) => { if (!r.s || !r.g || !bd.querySelector(`[data-i="${i}"]`).checked) return; Class.award(r.s.id, r.g, o.reason(r), o.src); n++; });
        o.done(n);
      } }] });
  }
  function finish(name, k, n) {
    Class.log('app', `${name} 기록 ${k}건 가져오기${n ? ` · ${n}명 점수 반영` : ''}`); State.save(); Sound.play('coin');
    UI.toast(n ? `${n}명에게 매직 점수를 줬어요` : '기록을 가져왔어요');
    if (bus) bus.emit('points', { sids: [], amt: 0, reason: '' }); // 성장 대시보드 다시 그리기
  }

  /** 학생 로그인 카드: 화면에서 확인 → 인쇄 (자르는 카드) */
  function cardsModal(o) {
    const body = UI.el(`<div class="col">
      <div class="local-how">${o.info.map(([k, v]) => `<div><b>${esc(k)}</b> ${v}</div>`).join('')}<ol style="margin-top:8px">${o.how.map(h => `<li>${esc(h)}</li>`).join('')}</ol></div>
      ${o.note ? `<p class="small muted" style="margin:0">${esc(o.note)}</p>` : ''}
      <div class="tbl-wrap"><table><thead><tr><th class="r">번호</th><th>이름</th><th>${esc(o.loginLabel || '로그인')}</th><th>${esc(o.pinLabel || 'PIN')}</th></tr></thead><tbody>${o.rows.map(r => `<tr><td class="r">${esc(r.no)}</td><td>${esc(r.name)}</td><td>${esc(r.login)}</td><td><b>${esc(r.pin)}</b></td></tr>`).join('')}</tbody></table></div></div>`);
    const btns = [{ label: '닫기', cls: 'ghost' }];
    if (o.link) btns.push({ label: o.linkLabel || '학생 링크 복사', cls: 'ghost', onClick: () => { UI.copy(o.link, o.linkMsg || '학생 기기에서 열 링크를 복사했어요'); return false; } });
    btns.push({ label: '카드 인쇄', onClick: () => { printCards(o); return false; } });
    UI.modal({ title: o.title, sub: o.sub, body, wide: true, buttons: btns });
  }
  function printCards(o) {
    const html = `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${esc(o.title)}</title><style>
      body{font-family:'Pretendard','Malgun Gothic',sans-serif;margin:16px;color:#111}h1{font-size:18px;margin:0 0 4px}.m{color:#555;font-size:13px;margin:0 0 12px}
      .g{display:grid;grid-template-columns:repeat(3,1fr);gap:0}.c{border:1px dashed #999;padding:12px 14px;break-inside:avoid;min-height:120px}
      .c .p{font-size:12px;color:#666}.c .n{font-size:20px;font-weight:800;margin:4px 0}.c .k{font-size:14px;margin:2px 0}.c .k b{font-size:18px;letter-spacing:2px}
      .how{font-size:12px;color:#333;margin:6px 0 0;padding-left:16px}@media print{.noprint{display:none}}
      .noprint{position:fixed;right:16px;top:16px}.noprint button{font:inherit;padding:8px 14px;border-radius:8px;border:0;background:#17342b;color:#fff;font-weight:700;cursor:pointer}
    </style></head><body><div class="noprint"><button onclick="print()">인쇄 · PDF 저장</button></div>
    <h1>${esc(o.title)}</h1><p class="m">${esc(clsName())} · ${o.info.map(([k, v]) => `${esc(k)} ${String(v).replace(/<[^>]+>/g, '')}`).join(' · ')}</p>
    <div class="g">${o.rows.map(r => `<div class="c"><div class="p">${esc(o.prog)} · ${esc(clsName())}</div><div class="n">${esc(r.no)}번 ${esc(r.name)}</div>
      <div class="k">${esc(o.loginLabel || '로그인')}: <b>${esc(r.login)}</b></div><div class="k">${esc(o.pinLabel || 'PIN')}: <b>${esc(r.pin)}</b></div>
      <ol class="how">${o.how.map(h => `<li>${esc(h)}</li>`).join('')}</ol></div>`).join('')}</div>
    <script>setTimeout(function(){try{print()}catch(e){}},400)<\/script></body></html>`;
    const w = window.open('', '_blank');
    if (!w) { UI.download(`${o.prog}_로그인카드.html`, html, 'text/html'); return; }
    w.document.write(html); w.document.close();
  }

  /* ======================= 구름섬 지식 탐험대 ======================= */
  const CQK = 'cloudquest.v1';
  const CQ = {
    st: () => sub('cloudquest'),
    api(w) { try { return w && w.CQ && w.CQ.load && w.CQ.getClass ? w.CQ : null; } catch (e) { return null; } },
    data(w) { const A = CQ.api(w); return A ? A.load() : (rd(CQK, {}) || {}); },
    cls(w) { const code = CQ.st().code, d = CQ.data(w); return code && d.classes ? d.classes[code] || null : null; },
    /** 우리 반 명단 → 구름섬 학급 (구름섬 화면이 열려 있을 때, 그 화면의 기능으로). 알릴 말 */
    sync(w) {
      const A = CQ.api(w), list = numbered(99); if (!A || !list.length) return '';
      const st = CQ.st(), name = clsName();
      let c = st.code ? A.getClass(st.code) : null, made = false;
      if (!c) {
        const r = A.createClass({ name, grade: S().cls.grade ? S().cls.grade + '학년' : '', subject: '매직클래스 우리 반' }); if (!r.ok) return '';
        c = r.cls; st.code = r.code; st.snap = {}; made = true; State.save(true);
      }
      let add = 0, ren = 0, ch = made;
      if (c.name !== name) { c.name = name; ch = true; }
      list.forEach(({ s, no }) => {
        const nick = String(s.name || '').trim().slice(0, 12) || no + '번 탐험가', x = c.students[no];
        if (!x) { if (A.addStudent(c.code, no, nick).ok) add++; } else if (x.nick !== nick) { x.nick = nick; ren++; }
      });
      const looks = MC.Char ? MC.Char.Apply.cloud(c) : 0;
      if (!ch && !add && !ren && !looks) return '';
      A.save();
      if (!ch && !add && !ren) return `캐릭터 스튜디오의 캐릭터 ${looks}명을 구름섬 동물 친구로 적용했어요`;
      return made ? `구름섬에 '${name}' 학급(코드 ${c.code})을 만들고 우리 반 ${list.length}명을 학생 로그인 명단에 넣었어요` : add || ren ? `우리 반 명단을 구름섬 학급에 맞췄어요${add ? ` · 새 학생 ${add}명` : ''}${ren ? ` · 이름 ${ren}명` : ''}` : '';
    },
    /** 학생별 누적 기록 (번호 = 우리 반 번호) */
    rows() {
      const c = CQ.cls(null); if (!c) return [];
      const m = byNo(99), total = (c.islands || []).length || 6;
      return Object.values(c.students || {}).filter(x => x && !x.preview).map(x => {
        const p = x.progress || {}; let ok = 0, tot = 0, q = 0;
        Object.values(p.attempts || {}).forEach(a => { tot += +a.t || 0; ok += +a.c || 0; if (+a.c > 0) q++; });
        const xp = +p.xp || 0;
        return { s: m.get(+x.num) || null, who: x.nick, no: +x.num, xp, lv: Math.floor(xp / 50) + 1, cleared: (p.cleared || []).length, total, ok, tot, q, coins: (p.coins || []).length, last: +p.last || 0, done: !!p.finished };
      });
    },
    /** 지난번 점수 준 뒤로 새로 맞힌 문제·통과한 섬 */
    pending() {
      const snap = CQ.st().snap || {};
      return CQ.rows().filter(r => r.s).map(r => { const o = snap[r.no] || {}; return Object.assign(r, { dq: Math.max(0, r.q - (o.q || 0)), dcl: Math.max(0, r.cleared - (o.cl || 0)) }); }).filter(r => r.dq || r.dcl);
    },
    pull() {
      const rows = CQ.pending();
      awardModal({ title: `☁️ 구름섬 새 기록 (${rows.length}명)`, rule: '새로 맞힌 문제 3개마다 1점 · 섬을 하나 통과할 때마다 1점 (한 번에 학생마다 최대 5점)',
        rows: rows.map(r => ({ s: r.s, r, g: Math.min(5, Math.floor(r.dq / 3) + r.dcl), text: `새로 맞힌 문제 ${r.dq}개${r.dcl ? ` · 섬 ${r.dcl}개 통과` : ''} · Lv.${r.lv} · 섬 ${r.cleared}/${r.total}` })),
        src: 'cloudquest', reason: o => `구름섬 지식 탐험대 ${o.r.dcl ? `섬 ${o.r.dcl}개 통과` : `문제 ${o.r.dq}개 맞힘`}`,
        done: n => { const st = CQ.st(); st.snap = {}; CQ.rows().forEach(r => { st.snap[r.no] = { q: r.q, cl: r.cleared }; }); st.last = Date.now(); finish('구름섬 지식 탐험대', rows.length, n); } });
      return null;
    },
    /** 자료창고 퀴즈 → 구름섬 문제 (구름섬 검사 규칙과 같게) */
    toQs(x) {
      const all = items(x), list = [];
      all.forEach((q, i) => {
        if (!q) return;
        const b = { id: cqId(x, i), q: q.q.slice(0, 300), hint: String(q.hint || '').slice(0, 200), explain: String(q.ex || '').slice(0, 300) };
        if (q.kind === 'mc') list.push(Object.assign(b, { type: 'mc', choices: q.ch.slice(), answer: q.ch[q.a] }));
        else if (q.kind === 'ox') list.push(Object.assign(b, { type: 'ox', choices: ['O', 'X'], answer: q.a }));
        else list.push(Object.assign(b, { type: 'short', choices: [], answer: q.a.join('|') }));
      });
      return { list, skip: all.length - list.length };
    },
    /** 섬 idx에 넣기 (열린 화면 또는 저장소). 넣은 문항 수, 학급이 아직 없으면 null */
    put(w, x, idx, rep) {
      const A = CQ.api(w), code = CQ.st().code, d = A ? A.load() : rd(CQK, null), c = code && d && d.classes ? d.classes[code] : null;
      if (!c) return null;
      const { list } = CQ.toQs(x); if (!list.length) return 0;
      const isl = c.islands[idx] || c.islands[0], ids = new Set(list.map(q => q.id));
      isl.questions = rep ? list.slice() : isl.questions.filter(q => !ids.has(q.id)).concat(list);
      if (A) A.save(); else wr(CQK, d);
      const st = CQ.st(); st.sets = st.sets || {}; st.sets[x.id] = c.islands.indexOf(isl); State.save(true);
      Lib.use(x, 'cloudquest'); Class.log('app', `구름섬 '${isl.name}'에 '${x.title}' ${list.length}문항`);
      return list.length;
    },
    /** 자료창고 퀴즈 → 고른 섬의 수호자 문제 */
    send(w, x) {
      const A = CQ.api(w); if (!A) return false;
      if (x.type !== 'quiz') return `'${x.title}'은 퀴즈가 아니라서 구름섬 문제로 넣을 수 없어요`;
      if (!CQ.cls(w)) CQ.sync(w);
      const c = CQ.cls(w); if (!c) return '먼저 우리 반 학생 명단을 등록해 주세요';
      const { list, skip } = CQ.toQs(x);
      if (!list.length) return `'${x.title}'에는 구름섬에 넣을 수 있는 문항이 없어요`;
      const prev = (CQ.st().sets || {})[x.id];
      let pick = prev != null && c.islands[prev] ? +prev : 0;
      const body = UI.el(`<div class="col"><p class="small muted" style="margin:0">'${esc(x.title)}' ${list.length}문항을 어느 섬의 수호자 문제로 넣을까요?${skip ? ` (${skip}문항은 형식이 맞지 않아 빼요)` : ''} 섬마다 ${esc(c.settings && c.settings.passCount || 3)}문제를 맞히면 통과해요.</p>
        <div class="who-grid">${c.islands.map((isl, i) => `<button class="chip ${i === pick ? 'on' : ''}" data-i="${i}">${i + 1}. ${esc(isl.name)} <small class="muted">${isl.questions.length}문항</small></button>`).join('')}</div>
        <label class="switch"><input type="checkbox" id="cq-rep" checked><span class="track"></span><span>이 섬의 원래 예시 문제는 지우고 바꾸기</span></label></div>`);
      body.querySelector('.who-grid').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; pick = +b.dataset.i; body.querySelectorAll('[data-i]').forEach(y => y.classList.toggle('on', y === b)); };
      UI.modal({ title: '☁️ 구름섬 문제로 넣기', body, wide: true, buttons: [{ label: '취소', cls: 'ghost' }, { label: '넣기', onClick: bd => {
        const isl = c.islands[pick]; if (!isl) return false;
        CQ.put(w, x, pick, bd.querySelector('#cq-rep').checked);
        UI.toast(`'${isl.name}'에 ${list.length}문항을 넣었어요 — 학생은 그 섬의 수호자에게 가서 풀어요`, 3500);
      } }] });
      return null;
    },
    cards(w) {
      const c = CQ.cls(w); if (!c) return UI.toast('먼저 우리 반 학생 명단을 등록해 주세요');
      const A = CQ.api(w), m = byNo(99);
      const link = A ? absUrl('integrated/cloudquest.html') + '#join=' + A.exportShare(c.code) : '';
      cardsModal({ title: '☁️ 구름섬 학생 로그인 카드', prog: '구름섬 지식 탐험대', loginLabel: '번호', pinLabel: 'PIN',
        info: [['학급 코드', `<b>${esc(c.code)}</b>`], ['학생 기기', link ? '[학생 링크 복사]로 링크를 보내면 학급 정보가 함께 들어가요' : '구름섬 화면을 연 뒤 이 버튼을 누르면 학생 링크도 만들어요']], link,
        how: ['구름섬 지식 탐험대 첫 화면', `학급 코드 ${c.code} · 번호 · PIN 4자리 입력`, '[탐험 시작]'],
        note: '각자 기기에서 한 기록은 학생이 만든 결과 코드를 구름섬 교사 화면에서 받으면 이 컴퓨터에 모여요.',
        rows: Object.values(c.students).filter(x => !x.preview).sort((a, b) => a.num - b.num).map(x => ({ no: x.num, name: (m.get(+x.num) || {}).name || x.nick, login: x.num + '번', pin: x.pin || '(학생 기기에서 바꿈)' })) });
    }
  };
  INTEG.cloudquest = {
    name: '구름섬 지식 탐험대', icon: '☁️', color: '#0ea5e9', file: 'integrated/cloudquest.html',
    desc: '3D 구름섬 6곳을 돌며 수호자 문제 풀기 · 번호+PIN 학생 로그인 · 레벨·통과한 섬·정답률',
    takes: '우리 반 명단 → 학급·학생 로그인 · 퀴즈 → 섬 수호자 문제', gives: '학생별 레벨·섬 통과·정답률 → 성장 대시보드 · 매직 점수',
    onload(w, ctx, api) { const m = CQ.sync(w); if (m) api.say('✓ ' + m); },
    send(w, ctx) { const x = ctx.lib; if (!x) return false; return CQ.send(w, x); },
    pull() { return CQ.pull(); },
    tools: [
      { label: '자료창고 퀴즈 보내기', pick: { type: ['quiz'] } },
      { label: '학생 로그인 카드', run: w => CQ.cards(w) },
      { label: '우리 반 명단 맞추기', run: (w, api) => { if (!Class.students().length) return api.say('먼저 학생 명단을 등록해 주세요', 'warn'); if (!CQ.api(w)) return api.say('구름섬이 아직 준비되지 않았어요. 잠시 뒤 다시 눌러 주세요.', 'warn'); api.say('✓ ' + (CQ.sync(w) || '이미 우리 반 명단과 같아요')); } }
    ]
  };

  /* ======================= 도트 게임 메이커 ======================= */
  const DGK = 'dotGameMaker.v1';
  const DG = {
    st: () => sub('dotgame'),
    api(w) { try { return w && w.__dgm && w.__dgm.getClasses && w.DotClass ? w : null; } catch (e) { return null; } },
    list(w) { const A = DG.api(w); if (A) return A.__dgm.getClasses(); const a = rd(DGK + '.classes', []); return Array.isArray(a) ? a : []; },
    cls(w) { const id = DG.st().cls; return id ? DG.list(w).find(c => c && c.id === id) || null : null; },
    /** 우리 반 명단 → 도트 게임 클래스 (화면이 열려 있으면 그 화면의 명단을, 아니면 저장된 명단을 고침) */
    sync(w) {
      const list = numbered(999); if (!list.length) return '';
      const A = DG.api(w), arr = DG.list(w), st = DG.st(), name = clsName();
      const looks = () => { try { if (MC.Char) MC.Char.Apply.dot(); } catch (e) { } };
      let c = st.cls ? arr.find(x => x && x.id === st.cls) : null, made = false;
      if (!c) {
        if (A) c = A.DotClass.newClass(name, arr);
        else { let code; do code = rid(6); while (arr.some(x => x && x.code === code)); c = { id: rid(10), code, name, createdAt: new Date().toISOString(), students: [], project: null, gameId: null, assignedAt: null, records: [] }; }
        arr.unshift(c); st.cls = c.id; made = true; State.save(true);
      }
      let add = 0, ren = 0, ch = made;
      if (c.name !== name) { c.name = name; ch = true; }
      list.forEach(({ s, no }) => {
        const nm = String(s.name || '').trim().slice(0, 20) || no + '번', x = c.students.find(y => +y.no === no);
        if (!x) { c.students.push({ no, name: nm, pin: A ? A.DotClass.newPin() : pin4() }); add++; } else if (x.name !== nm) { x.name = nm; ren++; }
      });
      if (!ch && !add && !ren) { looks(); return ''; }
      c.students.sort((a, b) => a.no - b.no);
      wr(DGK + '.classes', arr); looks();
      return made ? `도트 게임에 '${name}' 클래스(코드 ${c.code})를 만들고 우리 반 ${list.length}명을 넣었어요` : add || ren ? `우리 반 명단을 도트 게임 클래스에 맞췄어요${add ? ` · 새 학생 ${add}명` : ''}${ren ? ` · 이름 ${ren}명` : ''}` : '';
    },
    /** 이 클래스의 모든 판 기록 */
    recs() {
      const c = DG.cls(null); if (!c) return [];
      const m = byNo(999), names = new Map((c.students || []).map(x => [+x.no, x.name]));
      const title = (c.project && c.project.settings && c.project.settings.name) || '도트 게임';
      return (c.records || []).filter(r => r && r.at).map(r => ({ r, s: m.get(+r.no) || null, who: names.get(+r.no) || r.no + '번', ts: Date.parse(r.at) || 0, title }));
    },
    pending() { const t = since('dotgame'); return DG.recs().filter(o => o.ts > t); },
    pull() {
      const recs = DG.pending(); if (!recs.length) { UI.toast('새로 가져올 기록이 없어요'); return null; }
      const g = new Map();
      recs.forEach(o => { const k = o.s ? o.s.id : 'n' + o.r.no; const x = g.get(k) || { s: o.s, who: o.who, n: 0, win: 0, ok: 0, tot: 0, best: 0 }; x.n++; if (o.r.win) x.win++; x.ok += +o.r.correct || 0; x.tot += (+o.r.correct || 0) + (+o.r.wrong || 0); x.best = Math.max(x.best, +o.r.score || 0); g.set(k, x); });
      const rows = [...g.values()].map(x => ({ s: x.s, who: x.who, x, g: Math.min(3, 1 + (x.win ? 1 : 0) + (x.tot && x.ok / x.tot >= 0.8 ? 1 : 0)), text: `${x.n}판 · 클리어 ${x.win}번${x.tot ? ` · 퀴즈 ${x.ok}/${x.tot}` : ''} · 최고 ${x.best.toLocaleString()}점` }));
      awardModal({ title: `👾 도트 게임 새 기록 ${recs.length}판`, rule: '참여 1점 · 한 번이라도 클리어하면 +1 · 퀴즈 정답률 80% 이상이면 +1 (학생마다 최대 3점)', rows,
        src: 'dotgame', reason: o => `도트 게임 ${o.x.n}판${o.x.win ? ` · 클리어 ${o.x.win}번` : ''}${o.x.tot ? ` · 퀴즈 ${o.x.ok}/${o.x.tot}` : ''}`,
        done: n => { const st = DG.st(); st.last = Math.max(st.last || 0, ...recs.map(o => o.ts)); finish('도트 게임', recs.length, n); } });
      return null;
    },
    /** 자료창고 퀴즈 → 도트 게임 퀴즈 (객관식 4지선다까지·OX) */
    toQs(x) {
      const all = items(x), list = [];
      all.forEach(q => {
        if (!q) return;
        if (q.kind === 'ox') list.push({ q: q.q.slice(0, 200), choices: ['O', 'X', '', ''], answer: q.a === 'O' ? 0 : 1, explain: String(q.ex || '').slice(0, 200) });
        else if (q.kind === 'mc' && q.ch.length <= 4) { const ch = q.ch.map(c => c.slice(0, 60)); while (ch.length < 4) ch.push(''); list.push({ q: q.q.slice(0, 200), choices: ch, answer: q.a, explain: String(q.ex || '').slice(0, 200) }); }
      });
      return { list, skip: all.length - list.length };
    },
    /** 게임 퀴즈로 넣기 (열린 화면 또는 저장소). assign이면 우리 반 클래스에 바로 배정 (맵에 시작 위치가 있을 때) */
    put(w, x, rep, assign) {
      const A = DG.api(w), p = A ? A.__dgm.getProject() : rd(DGK, null);
      if (!p || !p.settings) return null;
      const { list } = DG.toQs(x); if (!list.length) return { n: 0 };
      p.quizzes = (rep ? [] : (p.quizzes || [])).concat(list).slice(0, 200);
      try { localStorage.setItem(DGK, JSON.stringify(p)); } catch (e) { UI.toast('브라우저 저장 공간이 부족해요'); }
      let assigned = false;
      if (assign) {
        const arr = DG.list(w), c = arr.find(y => y && y.id === DG.st().cls);
        if (c && p.map && (p.map.rows || []).some(r => String(r).indexOf('P') >= 0)) { c.project = JSON.parse(JSON.stringify(p)); c.gameId = rid(8); c.assignedAt = new Date().toISOString(); wr(DGK + '.classes', arr); assigned = true; }
      }
      try { const tab = A && A.document.querySelector('#tabs button[data-tab="quiz"]'); if (tab && !A.document.getElementById('teacherMode').hidden) tab.click(); } catch (e) { }
      Lib.use(x, 'dotgame'); Class.log('app', `도트 게임 퀴즈로 '${x.title}' ${list.length}문항${assigned ? ' · 우리 반에 배정' : ''}`);
      return { n: list.length, assigned };
    },
    /** 자료창고 퀴즈 → 지금 만들고 있는 게임의 퀴즈 */
    send(w, x) {
      const A = DG.api(w); if (!A) return false;
      if (x.type !== 'quiz') return `'${x.title}'은 퀴즈가 아니라서 게임 퀴즈로 넣을 수 없어요`;
      const { list, skip } = DG.toQs(x);
      if (!list.length) return `'${x.title}'에는 게임에 넣을 수 있는 문항(객관식 4지선다 이하·OX)이 없어요`;
      const p = A.__dgm.getProject(); if (!p) return false;
      const had = (p.quizzes || []).length;
      const run = rep => {
        DG.put(w, x, rep, false);
        UI.toast(`'${x.title}' ${list.length}문항을 게임 퀴즈로 넣었어요${skip ? ` (${skip}문항 제외)` : ''} — 클래스 탭에서 [게임 배정]을 누르면 학생 게임에 들어가요`, 4500);
      };
      if (!had) { run(true); return null; }
      UI.modal({ title: '👾 게임 퀴즈로 넣기', sub: `지금 게임에 퀴즈 ${had}문항이 있어요.`, buttons: [{ label: '취소', cls: 'ghost' }, { label: '뒤에 붙이기', cls: 'ghost', onClick: () => run(false) }, { label: '이 퀴즈로 바꾸기', onClick: () => run(true) }] });
      return null;
    },
    cards(w) {
      const c = DG.cls(w); if (!c) return UI.toast('먼저 우리 반 학생 명단을 등록해 주세요');
      cardsModal({ title: '👾 도트 게임 학생 입장 카드', prog: '도트 게임 메이커', loginLabel: '번호', pinLabel: 'PIN',
        info: [['클래스 코드', `<b>${esc(c.code)}</b>`], ['게임', c.project ? esc((c.project.settings || {}).name || '배정됨') : '아직 배정 안 함 — 클래스 탭에서 [게임 배정]']],
        how: ['도트 게임 메이커 첫 화면 [학생]', `클래스 코드 ${c.code} 입력`, '번호 고르고 PIN 4자리'],
        note: '다른 기기에서 할 때는 클래스 탭의 [학생용 게임 파일]을 나눠 주고, 학생이 보낸 결과 파일을 [결과 합치기]로 받으면 여기에 모여요.',
        rows: c.students.map(x => ({ no: x.no, name: x.name, login: x.no + '번', pin: x.pin })) });
    }
  };
  INTEG.dotgame = {
    name: '도트 게임 메이커', icon: '👾', color: '#ef4444', file: 'integrated/dotgame.html',
    desc: '픽셀 캐릭터·맵·퀴즈로 우리 반 게임 만들기 · 클래스 코드+번호+PIN 입장 · 판 기록·문항 정답률',
    takes: '우리 반 명단 → 클래스·학생 PIN · 퀴즈 → 게임 속 퀴즈', gives: '판수·클리어·퀴즈 정답률 → 성장 대시보드 · 매직 점수',
    before() { return DG.sync(null); },
    onload(w) { DG.sync(w); },
    send(w, ctx) { const x = ctx.lib; if (!x) return false; return DG.send(w, x); },
    pull() { return DG.pull(); },
    tools: [
      { label: '자료창고 퀴즈 보내기', pick: { type: ['quiz'] } },
      { label: '학생 입장 카드', run: w => DG.cards(w) },
      { label: '우리 반 명단 맞추기', run: (w, api) => { if (!Class.students().length) return api.say('먼저 학생 명단을 등록해 주세요', 'warn'); api.say('✓ ' + (DG.sync(w) || '이미 우리 반 명단과 같아요')); } }
    ]
  };

  /* ======================= 꿈잡 키우기 ======================= */
  const DJK = 'dreamjob.v1', DJC = 'cmagic', DJJ = 'magicclass-plus:dreamjob-jobs';
  const SHIRTS = ['#ffb84d', '#6cc08b', '#7aa6e8', '#e57373', '#b39ddb'], HAIRS = ['#3b2a20', '#111111', '#8a5a2b'], SKINS = ['#fde0c5', '#f5d0a9', '#d9a77a'];
  const DJ = {
    st: () => sub('dreamjob'),
    api(w) { try { return w && w.DJ && w.DJ.state && w.DJ.save ? w.DJ : null; } catch (e) { return null; } },
    data(w) { const A = DJ.api(w); if (A) return A.state(); const d = rd(DJK, null); return d && d.v === 1 ? d : { v: 1, profiles: {}, current: null, teacher: null, sound: true }; },
    /** 직업 이름표 (꿈잡 화면을 한 번 열면 저장해 둠) */
    dict() { return rd(DJJ, { jobs: {}, types: {} }); },
    cacheDict(w) {
      try {
        const jobs = {}, types = {};
        (w.DJ.JOBS || []).forEach(j => { jobs[j.id] = [j.n, j.e, j.t]; });
        const T = w.DJ_TYPES || {}; Object.keys(T).forEach(k => { types[k] = [T[k].short || T[k].name, T[k].e, T[k].name]; });
        if (Object.keys(jobs).length && JSON.stringify({ jobs, types }) !== localStorage.getItem(DJJ)) wr(DJJ, { jobs, types });
      } catch (e) { }
    },
    missions() { const u = () => Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 7); return [{ id: u(), k: 'all6' }, { id: u(), k: 'count', n: 10 }, { id: u(), k: 'reflect', n: 3 }, { id: u(), k: 'dream' }]; },
    classCode(d) { d = d || DJ.data(null); const m = ((((d.teacher || {}).classes || {})[DJC] || {}).missions) || (Object.values(d.profiles || {}).find(p => p && p.classId === DJC && (p.missions || []).length) || {}).missions || []; return 'DJC1.' + b64e(JSON.stringify({ i: DJC, n: clsName(30), m })); },
    /** 우리 반 명단 → 학생 캐릭터(이 기기) + 선생님 학급. 알릴 말 */
    sync(w) {
      const list = numbered(99); if (!list.length) return '';
      const A = DJ.api(w), d = DJ.data(w), name = clsName(30);
      d.profiles = d.profiles || {};
      const mine = Object.values(d.profiles).filter(p => p && p.classId === DJC);
      const tcl = d.teacher && d.teacher.classes ? d.teacher.classes[DJC] : null;
      const missions = (tcl && tcl.missions) || (mine.find(p => (p.missions || []).length) || {}).missions || DJ.missions();
      let add = 0, ren = 0, ch = false;
      if (d.teacher) {
        d.teacher.classes = d.teacher.classes || {};
        if (!tcl) { d.teacher.classes[DJC] = { id: DJC, name, missions, students: {}, created: Date.now() }; ch = true; }
        else if (tcl.name !== name) { tcl.name = name; ch = true; }
      }
      list.forEach(({ s, no }, i) => {
        const nick = String(s.name || '').trim().slice(0, 10) || no + '번';
        let p = mine.find(x => x.mcId === s.id) || mine.find(x => !x.mcId && String(x.no) === String(no) && x.nick === nick);
        if (!p) {
          const id = Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 7);
          p = { id, nick, no: String(no), classId: DJC, className: name, missions, av: MC.Char ? MC.Char.toDream(MC.Char.get(s.id)) : { skin: SKINS[i % 3], hair: HAIRS[i % 3], style: i % 2, shirt: SHIRTS[i % 5] },
            xp: 0, coins: 50, stats: { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 }, jobs: {}, notes: [], dreams: [], badges: [], items: [], equip: { hat: '', pet: '', bg: '', shirt: '', badge: '' }, claimed: [], created: Date.now(), updated: Date.now(), plays: 0, mcId: s.id };
          d.profiles[id] = p; mine.push(p); add++;
          return;
        }
        if (p.mcId !== s.id) { p.mcId = s.id; ch = true; }
        if (p.nick !== nick) { p.nick = nick; ren++; }
        if (String(p.no) !== String(no)) { p.no = String(no); ch = true; }
        if (p.className !== name) { p.className = name; ch = true; }
        if (!(p.missions || []).length) { p.missions = missions; ch = true; }
      });
      const looks = MC.Char ? MC.Char.Apply.dream(d) : 0;
      if (!add && !ren && !ch && !looks) return '';
      if (A) { A.save(); try { const v = A.view(); if (!v || v.screen === 'title') A.render(); } catch (e) { } } else wr(DJK, d);
      return add ? `꿈잡 첫 화면에 우리 반 ${add}명의 캐릭터를 만들었어요 — 학생은 자기 이름을 눌러 시작해요` : ren ? `우리 반 이름 ${ren}명을 꿈잡 캐릭터에 맞췄어요` : looks ? `캐릭터 스튜디오의 모습 ${looks}명을 꿈잡에 적용했어요` : '';
    },
    lv(xp) { let lv = 1, rest = +xp || 0; while (rest >= 60 + (lv - 1) * 20 && lv < 30) { rest -= 60 + (lv - 1) * 20; lv++; } return lv; },
    /** 학생별 누적 기록: 이 기기의 캐릭터 + 다른 기기에서 받은 제출 코드 중 새것 */
    rows() {
      const d = DJ.data(null), D = DJ.dict(), ids = new Map(Class.students().map(s => [s.id, s])), m = byNo(99), out = new Map();
      const put = (s, r) => { if (!s) return; const o = out.get(s.id); if (o && o.u >= r.u) return; out.set(s.id, Object.assign(r, { s })); };
      Object.values(d.profiles || {}).forEach(p => {
        if (!p || p.classId !== DJC) return;
        const jobs = {}; Object.entries(p.jobs || {}).forEach(([k, r]) => { if (r && r.plays > 0) jobs[k] = { plays: +r.plays, best: +r.best || 0, like: r.like == null ? -1 : +r.like, last: +r.last || 0 }; });
        put((p.mcId && ids.get(p.mcId)) || m.get(+p.no), { pid: p.id, xp: +p.xp || 0, jobs, notes: (p.notes || []).length, dreams: p.dreams || [], badges: (p.badges || []).length, plays: +p.plays || 0, u: +p.updated || 0 });
      });
      const tc = d.teacher && d.teacher.classes && d.teacher.classes[DJC];
      Object.values((tc && tc.students) || {}).forEach(o => {
        if (!o) return; const p = (d.profiles || {})[o.k];
        const jobs = {}; Object.entries(o.j || {}).forEach(([k, a]) => { if (Array.isArray(a) && a[0] > 0) jobs[k] = { plays: +a[0], best: +a[1] || 0, like: a[2] == null ? -1 : +a[2], last: +a[3] || 0 }; });
        put((p && p.mcId && ids.get(p.mcId)) || m.get(+o.no) || Class.students().find(x => x.name === o.n), { pid: o.k, xp: +o.xp || 0, jobs, notes: (o.r || []).length, dreams: o.d || [], badges: (o.b || []).length, plays: +o.pl || 0, u: +o.u || 0 });
      });
      return [...out.values()].map(r => {
        const ks = Object.keys(r.jobs), like = {};
        ks.forEach(k => { const t = (D.jobs[k] || [])[2], l = r.jobs[k].like; if (t && l >= 0) { const o = like[t] = like[t] || { s: 0, n: 0 }; o.s += l; o.n++; } });
        const top = Object.keys(like).sort((a, b) => like[b].s - like[a].s || like[b].s / like[b].n - like[a].s / like[a].n)[0];
        return Object.assign(r, { lv: DJ.lv(r.xp), n: ks.length, stars3: ks.filter(k => r.jobs[k].best >= 3).length, last: Math.max(r.u, ...ks.map(k => r.jobs[k].last)), top: top ? (D.types[top] || [top])[0] : '', topE: top ? (D.types[top] || [])[1] || '' : '', dreamNames: r.dreams.map(k => (D.jobs[k] || [k])[0]) });
      });
    },
    jobName(k) { const j = DJ.dict().jobs[k]; return j ? `${j[1] || ''} ${j[0]}`.trim() : k; },
    pending() {
      const snap = DJ.st().snap || {};
      return DJ.rows().map(r => { const o = snap[r.s.id] || {}; return Object.assign(r, { dj: Math.max(0, r.n - (o.j || 0)), dn: Math.max(0, r.notes - (o.n || 0)) }); }).filter(r => r.dj || r.dn);
    },
    pull() {
      const rows = DJ.pending();
      awardModal({ title: `🧑‍🚀 꿈잡 키우기 새 기록 (${rows.length}명)`, rule: '새로 체험한 직업 1개마다 1점 · 체험 소감을 쓰면 +1 (학생마다 최대 3점)',
        rows: rows.map(r => ({ s: r.s, r, g: Math.min(3, r.dj + (r.dn ? 1 : 0)), text: `새 직업 ${r.dj}개${r.dn ? ` · 소감 ${r.dn}개` : ''} · Lv.${r.lv} · ${r.n}/36 직업` })),
        src: 'dreamjob', reason: o => `꿈잡 키우기 직업 체험${o.r.dj ? ` ${o.r.dj}개` : ''}${o.r.dn ? ` · 소감 ${o.r.dn}개` : ''}`,
        done: n => { const st = DJ.st(); st.snap = {}; DJ.rows().forEach(r => { st.snap[r.s.id] = { j: r.n, n: r.notes }; }); st.last = Date.now(); finish('꿈잡 키우기', rows.length, n); } });
      return null;
    },
    cards(w) {
      const d = DJ.data(w), m = byNo(99);
      const mine = Object.values(d.profiles || {}).filter(p => p && p.classId === DJC);
      if (!mine.length) return UI.toast('먼저 우리 반 학생 명단을 등록해 주세요');
      const code = DJ.classCode(d);
      cardsModal({ title: '🧑‍🚀 꿈잡 키우기 시작 안내', prog: '꿈잡 키우기', loginLabel: '캐릭터', pinLabel: '비밀번호',
        info: [['이 컴퓨터·태블릿', '첫 화면의 캐릭터 목록에서 자기 이름을 눌러요 (비밀번호 없음)'], ['학생 각자 기기', '[학급 코드 복사]로 받은 코드를 캐릭터 만들 때 넣어요. 다 하면 [선생님께]에서 제출 코드를 보내요']],
        link: code, linkLabel: '학급 코드 복사', linkMsg: '꿈잡 학급 코드를 복사했어요', how: ['꿈잡 키우기 첫 화면', '내 이름 캐릭터 누르기', '꿈 마을에서 직업 체험'],
        note: '학생 기기에서 받은 제출 코드는 꿈잡 교사 화면의 [제출 코드 받기]에 붙여 넣으면 이 컴퓨터에 모여요.',
        rows: mine.sort((a, b) => (+a.no || 999) - (+b.no || 999)).map(p => ({ no: p.no, name: (m.get(+p.no) || {}).name || p.nick, login: p.nick, pin: '없음 (이름 누르기)' })) });
    }
  };
  INTEG.dreamjob = {
    name: '꿈잡 키우기', icon: '🧑‍🚀', color: '#14b8a6', file: 'integrated/dreamjob.html',
    desc: '36가지 직업 체험 진로 게임 · 꿈 마을 탐험 · 흥미 유형(RIASEC)·꿈 직업 · 교사 미션',
    takes: '우리 반 명단 → 학생 캐릭터·학급', gives: '레벨·체험한 직업·흥미 유형·꿈 직업 → 성장 대시보드 · 매직 점수',
    onload(w, ctx, api) { DJ.cacheDict(w); const m = DJ.sync(w); if (m) api.say('✓ ' + m); },
    pull() { return DJ.pull(); },
    tools: [
      { label: '시작 안내·학급 코드', run: w => DJ.cards(w) },
      { label: '우리 반 명단 맞추기', run: (w, api) => { if (!Class.students().length) return api.say('먼저 학생 명단을 등록해 주세요', 'warn'); if (!DJ.api(w)) return api.say('꿈잡이 아직 준비되지 않았어요. 잠시 뒤 다시 눌러 주세요.', 'warn'); api.say('✓ ' + (DJ.sync(w) || '이미 우리 반 명단과 같아요')); } }
    ]
  };

  /* ======================= 페르소나 스쿨 (내 PC 서버) ======================= */
  const PSK = 'magicclass-plus:persona-token';
  const PSTASK = [['clean', '🧹 교실 청소'], ['organize', '🗂️ 사물함 정리'], ['read', '📚 책 읽기'], ['shelve', '📖 책 정리 돕기'], ['serve', '🍱 배식 돕기'], ['calmdown', '🌈 마음 가라앉히기'], ['present', '🎤 발표 연습'], ['experiment', '🔬 실험 준비'], ['water', '🌱 화단 물주기'], ['exercise', '🏃 운동하기'], ['playtogether', '🤝 친구와 함께 놀기']];
  const PS = {
    st: () => sub('persona'),
    url() { return String(PS.st().url || 'http://localhost:3000').trim().replace(/\/+$/, ''); },
    token() { try { return localStorage.getItem(PSK) || ''; } catch (e) { return ''; } },
    setToken(t) { try { if (t) localStorage.setItem(PSK, t); else localStorage.removeItem(PSK); } catch (e) { } },
    async api(path, opt) {
      opt = opt || {};
      const c = new AbortController(), tm = setTimeout(() => c.abort(), opt.timeout || 8000);
      const h = { 'Content-Type': 'application/json' }, t = PS.token(); if (t && !opt.noAuth) h.Authorization = 'Bearer ' + t;
      let r;
      try { r = await fetch(PS.url() + path, { method: opt.method || 'GET', headers: h, body: opt.body ? JSON.stringify(opt.body) : undefined, signal: c.signal, cache: 'no-store' }); }
      catch (e) { const er = new Error('페르소나 스쿨 서버에 연결하지 못했어요. 서버가 켜져 있는지, 주소가 맞는지 확인해 주세요.'); er.status = 0; throw er; }
      finally { clearTimeout(tm); }
      let d = {}; try { d = await r.json(); } catch (e) { }
      if (!r.ok) { if (r.status === 401 && !opt.noAuth) PS.setToken(''); const er = new Error(d.error || `오류가 났어요 (${r.status})`); er.status = r.status; throw er; }
      return d;
    },
    /** 서버 상태: on(연결 가능) · old(켜져 있지만 연결 기능 없음) · off */
    async check() {
      try { const d = await PS.api('/api/info', { noAuth: true, timeout: 3000 }); return d.magicclass ? { s: 'on', d } : { s: 'old', d }; }
      catch (e) {
        try { const c = new AbortController(); setTimeout(() => c.abort(), 2500); await fetch(PS.url() + '/api/info', { mode: 'no-cors', signal: c.signal, cache: 'no-store' }); return { s: 'old' }; }
        catch (e2) { return { s: 'off' }; }
      }
    },
    /** 우리 반 명단 → 페르소나 스쿨 클래스·학생 계정 (새 학생 비밀번호는 이때 한 번만 받음) */
    async sync() {
      const C = MC.Char, st = PS.st(), list = numbered(60).map(({ s, no }) => Object.assign({ mcId: String(s.id), no, name: s.name }, C && C.has(s.id) ? { look: C.toPersona(C.get(s.id)) } : {}));
      if (!list.length) throw new Error('먼저 학생 명단을 등록해 주세요');
      const ac = String((rd('classos.teacher.v1', {}) || {}).accent || '255 106 74').trim().split(/\s+/).join(' '), brand = /^\d{1,3} \d{1,3} \d{1,3}$/.test(ac) ? ac : '255 106 74';
      const d = await PS.api('/api/mc/sync', { method: 'POST', body: { code: st.code || '', name: clsName(20), students: list, brand } });
      if (d.created) { st.snap = {}; st.pins = {}; st.report = null; }
      st.code = d.code; st.name = d.name; st.map = st.map || {}; st.pins = st.pins || {}; st.nick = st.nick || {};
      let fresh = 0;
      (d.students || []).forEach(x => { if (!x.id) return; st.map[x.id] = x.mcId; st.nick[x.mcId] = x.nickname; if (x.pin) { st.pins[x.mcId] = x.pin; fresh++; } });
      State.save(true); Class.log('app', `페르소나 스쿨 명단 맞추기 (${list.length}명)`);
      return { d, fresh };
    },
    async report() {
      const st = PS.st(); if (!st.code) return null;
      const d = await PS.api(`/api/t/class/${encodeURIComponent(st.code)}/report`);
      st.report = { at: Date.now(), students: (d.students || []).map(x => ({ id: x.id, mcId: x.mcId || '', nick: x.nickname, persona: x.persona ? x.persona.name || '' : '', vt: +x.virtueTotal || 0, virtues: x.virtues || {}, totals: x.totals || {}, acc: x.accuracy, last: +x.lastActiveAt || 0 })),
        questions: (d.questions || []).map(q => ({ id: q.id, q: q.q, task: q.taskName, acc: q.accuracy, c: q.correct || 0, w: q.wrong || 0, n: (q.correct || 0) + (q.wrong || 0) })) };
      State.save(true);
      return st.report;
    },
    rows() {
      const st = PS.st(), rep = st.report; if (!rep) return [];
      const m = new Map(Class.students().map(s => [String(s.id), s]));
      return rep.students.map(x => {
        const t = x.totals || {}, tot = (+t.quizCorrect || 0) + (+t.quizWrong || 0), active = (+t.commands || 0) + (+t.tasks || 0) + tot > 0 || !!x.persona;
        return { s: m.get(x.mcId || (st.map || {})[x.id]) || null, id: x.id, who: x.nick, persona: x.persona, vt: x.vt, virtues: x.virtues, tasks: +t.tasks || 0, missions: +t.missions || 0, cmds: +t.commands || 0, ok: +t.quizCorrect || 0, tot, concerns: +t.concerns || 0, last: active ? x.last : 0, active };
      });
    },
    pending() {
      const snap = PS.st().snap || {};
      return PS.rows().filter(r => r.s).map(r => { const o = snap[r.id] || {}; return Object.assign(r, { dt: Math.max(0, r.tasks - (o.t || 0)), dm: Math.max(0, r.missions - (o.m || 0)) }); }).filter(r => r.dt || r.dm);
    },
    pull(after) {
      const rows = PS.pending();
      awardModal({ title: `🏫 페르소나 스쿨 새 기록 (${rows.length}명)`, rule: '활동 3개마다 1점 · 오늘의 학급 미션을 달성할 때마다 1점 (학생마다 최대 3점)',
        rows: rows.map(r => ({ s: r.s, r, g: Math.min(3, Math.floor(r.dt / 3) + r.dm), text: `새 활동 ${r.dt}개${r.dm ? ` · 미션 ${r.dm}번` : ''} · 덕목 ${r.vt}점` })),
        src: 'persona', reason: o => `페르소나 스쿨 활동 ${o.r.dt}개${o.r.dm ? ` · 미션 ${o.r.dm}번` : ''}`,
        done: n => { const st = PS.st(); st.snap = {}; PS.rows().forEach(r => { st.snap[r.id] = { t: r.tasks, m: r.missions }; }); st.last = Date.now(); finish('페르소나 스쿨', rows.length, n); if (after) after(); } });
    },
    toQs(x) {
      const all = items(x), list = [];
      all.forEach((q, i) => { if (!q) return; const id = psId(x, i); if (q.kind === 'ox') list.push({ id, type: 'ox', q: q.q.slice(0, 200), answer: q.a, explain: String(q.ex || '').slice(0, 200) }); else if (q.kind === 'mc' && q.ch.length <= 4) list.push({ id, type: 'choice', q: q.q.slice(0, 200), choices: q.ch.map(c => c.slice(0, 60)), answer: q.a, explain: String(q.ex || '').slice(0, 200) }); });
      return { list, all };
    },
    /** 페르소나 스쿨 활동 퀴즈로 넣기 (서버). task 없으면 모든 활동에 골고루. 넣은 문항 수 */
    async putQuiz(x, task, rep) {
      const st = PS.st(), { list } = PS.toQs(x); if (!list.length) return 0;
      const c = await PS.api(`/api/t/class/${encodeURIComponent(st.code)}`);
      const mine = list.map((q, i) => Object.assign({ task: task || PSTASK[i % PSTASK.length][0] }, q)), ids = new Set(mine.map(q => q.id));
      const quiz = (rep ? [] : (c.class.quiz || []).filter(q => !ids.has(q.id))).concat(mine).slice(0, 80);
      await PS.api(`/api/t/class/${encodeURIComponent(st.code)}/quiz`, { method: 'POST', body: { quiz } });
      Lib.use(x, 'persona'); Class.log('app', `페르소나 스쿨 퀴즈로 '${x.title}' ${mine.length}문항`); State.save(true);
      return mine.length;
    },
    /** 자료창고 퀴즈 → 페르소나 스쿨 활동 장소의 상황 퀴즈 (OX·객관식 2~4개) */
    async sendQuiz(x, after) {
      const st = PS.st();
      if (!PS.token() || !st.code) { UI.toast('먼저 페르소나 스쿨에 로그인하고 우리 반을 연결해 주세요'); return MC.go('persona'); }
      const { list, all } = PS.toQs(x);
      if (!list.length) return UI.toast(`'${x.title}'에는 페르소나 스쿨에 넣을 수 있는 문항(OX·객관식 4지선다 이하)이 없어요`);
      const body = UI.el(`<div class="col"><p class="small muted" style="margin:0">'${esc(x.title)}' ${list.length}문항을 학생이 활동 장소에 도착했을 때 뜨는 퀴즈로 넣어요.${all.length - list.length ? ` (${all.length - list.length}문항은 형식이 맞지 않아 빼요)` : ''}</p>
        <label class="field">어느 활동에서 풀까요?<select class="input" id="ps-task"><option value="">모든 활동에 골고루</option>${PSTASK.map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</select></label>
        <label class="switch"><input type="checkbox" id="ps-rep"><span class="track"></span><span>원래 들어 있던 생활 상황 퀴즈는 지우기</span></label></div>`);
      UI.modal({ title: '🏫 페르소나 스쿨 퀴즈로 넣기', body, buttons: [{ label: '취소', cls: 'ghost' }, { label: '넣기', onClick: async bd => {
        const task = bd.querySelector('#ps-task').value, rep = bd.querySelector('#ps-rep').checked;
        try {
          const n = await PS.putQuiz(x, task, rep);
          UI.toast(`페르소나 스쿨에 ${n}문항을 넣었어요`, 3000); if (after) after();
        } catch (e) { UI.toast(e.message, 4000); return false; }
      } }] });
    }
  };
  LOCAL.persona = {
    name: '페르소나 스쿨', icon: '🏫', color: '#6366f1', get url() { return PS.url(); }, folder: 'persona-school-web-magicclass', run: 'start-magicclass.bat', need: 'Node.js 18 이상',
    desc: '학생이 각자 기기로 들어와 AI 페르소나를 꾸미고 2D 학교 맵에서 활동·상황 퀴즈 · 우리 반 명단·결과 연결', takes: '우리 반 명단 · 퀴즈'
  };
  const open0 = MC.openApp;
  MC.openApp = function (id, ctx) { if (id === 'persona') return MC.go('persona'); return open0(id, ctx); };

  /* ---------- 페르소나 스쿨 연결 화면 ---------- */
  views.persona = {
    title: '🏫 페르소나 스쿨 연결',
    sub: () => `선생님 PC에서 켠 페르소나 스쿨 서버 (${PS.url()}) · 우리 반 명단 → 학생 계정 · 결과 → 성장 대시보드`,
    nav: 'apps', back: () => 'apps',
    render(root, _, actions) {
      actions.innerHTML = `<button class="btn sm ghost" id="ps-addr">${icon('gear')}서버 주소</button><button class="btn sm ghost" id="ps-open">${icon('ext')}페르소나 스쿨 열기</button>`;
      actions.querySelector('#ps-open').onclick = () => window.open(PS.url(), '_blank');
      actions.querySelector('#ps-addr').onclick = async () => {
        const v = await UI.prompt('페르소나 스쿨 서버 주소', PS.url(), '이 컴퓨터에서 켰다면 http://localhost:포트 로 써요. 다른 포트로 켰다면 바꿔 주세요 (예: http://localhost:3100)');
        if (v == null) return; const u = String(v).trim().replace(/\/+$/, '');
        if (!/^https?:\/\/[^\s/]+(:\d+)?$/.test(u)) return UI.toast('주소는 http://localhost:3000 처럼 써 주세요');
        if (u !== PS.url()) { PS.st().url = u; PS.setToken(''); State.save(true); }
        draw();
      };
      let alive = true;
      const draw = async () => {
        root.innerHTML = `<div class="card"><span class="lstat">페르소나 스쿨 서버 확인 중… (${esc(PS.url())})</span></div>`;
        const c = await PS.check(); if (!alive) return;
        if (c.s !== 'on') return how(c.s);
        if (!PS.token()) return login(c.d);
        try { await PS.api('/api/t/me'); } catch (e) { if (!alive) return; if (e.status === 401) return login(c.d); root.innerHTML = `<div class="card"><p class="coral-t">${esc(e.message)}</p></div>`; return; }
        if (!alive) return;
        const st = PS.st();
        if (st.code) { try { await PS.report(); } catch (e) { if (e.status === 404) { st.code = ''; st.report = null; State.save(true); } else UI.toast(e.message); } }
        if (alive) linked();
      };
      const how = s => {
        root.innerHTML = `<section class="card"><div class="row"><span class="lstat">${s === 'old' ? '🟡 켜져 있지만 매직클래스 연결 기능이 없는 판이에요' : '⚪ 페르소나 스쿨 서버가 꺼져 있어요'}</span><span class="grow"></span><button class="btn sm" id="ps-re">${icon('reset')}다시 확인</button></div>
          <div class="local-how" style="margin-top:12px"><b>처음 한 번 준비</b><ol>
            <li><a href="https://nodejs.org" target="_blank" rel="noopener">Node.js</a> 18 이상을 설치해요 (LTS, 한 번만).</li>
            <li>매직클래스용으로 고친 <code>persona-school-web-magicclass</code> 폴더를 열고 <code>start-magicclass.bat</code>(맥: <code>start-magicclass.command</code>)을 더블클릭해요.</li>
            <li>검은 창에 <code>http://localhost:3000</code>이 보이면 켜진 거예요. 이 화면에서 [다시 확인]을 눌러요.</li>
            <li>크롬이 '로컬 네트워크의 기기에 접근' 허용을 물으면 <b>허용</b>을 눌러요 (매직클래스가 이 PC의 서버와 이야기하는 데 필요해요).</li></ol>
            <span class="small muted">${s === 'old' ? '원래 폴더(persona-school-web)의 서버는 매직클래스와 연결할 수 없어요. 그 창을 닫고 새 폴더로 켜 주세요. 기존 학급·기록(data 폴더)은 새 폴더로 옮겨 쓸 수 있어요.' : '학생은 같은 와이파이에서 http://선생님PC의IP:3000 으로 들어와요 (IP는 Windows에서 ipconfig).'}</span></div></section>${intro()}`;
        root.querySelector('#ps-re').onclick = draw;
      };
      const intro = () => `<section class="card"><h2>${icon('spark')}페르소나 스쿨과 함께 하는 일</h2><div class="kv bd-kv">
        <div><b>👥 우리 반 명단</b><span>번호·이름 그대로 학생 계정 (닉네임 = 이름, 비밀번호 4자리)</span></div>
        <div><b>🧾 입장 카드</b><span>입장 코드·닉네임·비밀번호를 카드로 인쇄</span></div>
        <div><b>❓ 퀴즈 보내기</b><span>자료창고 OX·객관식 퀴즈를 활동 장소 퀴즈로</span></div>
        <div><b>📊 결과</b><span>덕목 점수·활동·미션·정답률·🚩 → 성장 대시보드 · 매직 점수</span></div></div></section>`;
      const login = info => {
        root.innerHTML = `<section class="card gs-login"><h2>${icon('lock')}페르소나 스쿨 선생님 계정</h2><p class="small muted">페르소나 스쿨 서버(이 PC)에 저장되는 계정이에요. 처음이면 [가입]을 눌러요.${info && info.teacherInviteRequired ? ' 이 서버는 교사 초대 코드가 필요해요.' : ''}</p>
          <div class="seg" id="ps-mode"><button class="on" data-v="login">로그인</button><button data-v="reg">가입</button></div>
          <div class="col" style="max-width:420px;margin-top:12px">
            <label class="field" data-reg hidden>이름 (12자 이내)<input class="input" id="ps-name" maxlength="12" value="${esc(S().cls.teacher || '')}"></label>
            <label class="field">아이디 (영문·숫자 4~20자)<input class="input" id="ps-id" maxlength="20" autocomplete="username"></label>
            <label class="field">비밀번호 (6자 이상)<input class="input" type="password" id="ps-pw" maxlength="64" autocomplete="current-password"></label>
            ${info && info.teacherInviteRequired ? '<label class="field" data-reg hidden>초대 코드<input class="input" id="ps-inv"></label>' : ''}
            <p class="small coral-t" id="ps-msg" style="margin:0"></p>
            <button class="btn mint" id="ps-go">로그인</button></div></section>${intro()}`;
        let mode = 'login';
        root.querySelector('#ps-mode').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; mode = b.dataset.v; root.querySelectorAll('#ps-mode button').forEach(x => x.classList.toggle('on', x === b)); root.querySelectorAll('[data-reg]').forEach(x => x.hidden = mode !== 'reg'); root.querySelector('#ps-go').textContent = mode === 'reg' ? '가입하고 시작' : '로그인'; };
        const go = async () => {
          const msg = root.querySelector('#ps-msg'), btn = root.querySelector('#ps-go'); msg.textContent = ''; btn.disabled = true;
          const body = { loginId: root.querySelector('#ps-id').value.trim(), password: root.querySelector('#ps-pw').value };
          if (mode === 'reg') { body.name = root.querySelector('#ps-name').value.trim(); const inv = root.querySelector('#ps-inv'); if (inv) body.invite = inv.value.trim(); }
          try { const d = await PS.api(mode === 'reg' ? '/api/teacher/register' : '/api/teacher/login', { method: 'POST', body, noAuth: true }); PS.setToken(d.token); Sound.play('pop'); draw(); }
          catch (e) { msg.textContent = e.message; btn.disabled = false; }
        };
        root.querySelector('#ps-go').onclick = go;
        root.querySelector('#ps-pw').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) go(); };
      };
      const linked = () => {
        const st = PS.st(), list = numbered(60), rows = PS.rows(), byM = new Map(rows.filter(r => r.s).map(r => [r.s.id, r])), pend = PS.pending().length;
        const qs = ((st.report || {}).questions || []).filter(q => q.n).sort((a, b) => a.acc - b.acc).slice(0, 5);
        root.innerHTML = `
          <section class="card"><div class="row" style="flex-wrap:wrap;gap:12px"><span class="lstat on">🟢 연결됨</span>
            ${st.code ? `<span>입장 코드 <b style="font-size:22px;letter-spacing:3px">${esc(st.code)}</b></span><span class="small muted">${esc(st.name || '')} · 학생 ${rows.length}명${st.report ? ` · 결과 ${ago(st.report.at)} 불러옴` : ''}</span>` : '<span class="small muted">아직 우리 반을 연결하지 않았어요</span>'}
            <span class="grow"></span><button class="btn sm ghost" id="ps-out">로그아웃</button></div>
            <div class="row" style="flex-wrap:wrap;gap:8px;margin-top:12px">
              <button class="btn ${st.code ? 'ghost' : 'mint'}" id="ps-sync">${icon('users')}${st.code ? '우리 반 명단 맞추기' : `우리 반 ${list.length}명 연결하기`}</button>
              ${st.code ? `<button class="btn ghost" id="ps-cards">${icon('print')}입장 카드</button><button class="btn ghost" id="ps-rep">${icon('reset')}결과 새로고침</button><button class="btn ghost" id="ps-quiz">${icon('upload')}자료창고 퀴즈 보내기</button>${pend ? `<button class="btn gold" id="ps-pull">${icon('star')}새 기록 ${pend}명 → 매직 점수</button>` : ''}<button class="btn ghost" id="ps-board">${icon('chart')}성장 대시보드</button>` : ''}
            </div>
            <p class="small muted" style="margin:10px 0 0">학생은 같은 와이파이에서 <b>http://선생님PC의IP:${esc((PS.url().match(/:(\d+)$/) || [, '3000'])[1])}</b> 에 들어와 입장 코드 → 닉네임 → 비밀번호 4자리로 들어와요. 친구 화면에 이름 대신 캐릭터 이름만 보이게 하려면 페르소나 스쿨 교사 화면 설정의 [닉네임 숨기기]를 켜요.</p></section>
          ${st.code ? `<section class="card"><h2>${icon('users')}우리 반 학생</h2><div class="tbl-wrap"><table><thead><tr><th class="r">번호</th><th>이름</th><th>닉네임</th><th>비밀번호</th><th>캐릭터</th><th class="r">덕목</th><th>활동·미션</th><th>퀴즈</th><th>최근</th><th></th></tr></thead><tbody>
            ${list.map(({ s, no }) => { const r = byM.get(s.id), pin = (st.pins || {})[s.id]; return `<tr><td class="r">${no}</td><td><b>${esc(s.name)}</b></td><td>${esc(r ? r.who : (st.nick || {})[s.id] || '-')}</td><td>${pin ? `<b>${esc(pin)}</b>` : r ? '<span class="muted small">학생이 정함</span>' : '-'}</td><td>${r && r.persona ? esc(r.persona) : '<span class="muted">-</span>'}</td><td class="r">${r ? `<b>${r.vt}</b>` : '-'}</td><td>${r ? `${r.tasks} · ${r.missions}${r.concerns ? ` <span class="pill coral">🚩 ${r.concerns}</span>` : ''}` : '-'}</td><td>${r && r.tot ? `${Math.round(r.ok / r.tot * 100)}% <small class="muted">${r.ok}/${r.tot}</small>` : '-'}</td><td><small>${r && r.last ? ago(r.last) : '-'}</small></td><td>${r ? `<button class="btn sm ghost" data-pin="${esc(s.id)}">비밀번호 새로</button>` : ''}</td></tr>`; }).join('')}
          </tbody></table></div>${rows.some(r => !r.s) ? `<p class="small muted" style="margin:8px 0 0">우리 반 명단과 맞지 않는 학생 ${rows.filter(r => !r.s).length}명 (학생이 직접 다른 닉네임으로 들어온 경우)은 대시보드에 모이지 않아요.</p>` : ''}</section>` : ''}
          ${qs.length ? `<section class="card"><h2>${icon('flag')}정답률이 낮은 상황 퀴즈</h2>${qs.map(q => `<div class="list-row small"><span class="pill ${q.acc < 60 ? 'coral' : 'gray'}">${q.acc}%</span><span class="grow">${esc(q.q)}</span><span class="muted">${esc(q.task)} · ${q.n}번</span></div>`).join('')}</section>` : ''}`;
        const on = (id, f) => { const b = root.querySelector(id); if (b) b.onclick = f; };
        on('#ps-out', () => { PS.setToken(''); draw(); });
        on('#ps-sync', async () => {
          const b = root.querySelector('#ps-sync'); b.disabled = true;
          try { const r = await PS.sync(); await PS.report().catch(() => null); UI.toast(r.d.created ? `페르소나 스쿨에 '${r.d.name}' 클래스(입장 코드 ${r.d.code})를 만들고 ${r.d.students.length}명을 넣었어요` : `명단을 맞췄어요${r.fresh ? ` · 새 학생 ${r.fresh}명` : ''}`, 3500); Sound.play('pop'); linked(); if (r.fresh) cards(); }
          catch (e) { UI.toast(e.message, 4000); b.disabled = false; }
        });
        on('#ps-rep', async () => { try { await PS.report(); UI.toast('결과를 새로 불러왔어요'); linked(); } catch (e) { UI.toast(e.message, 4000); } });
        on('#ps-cards', () => cards());
        on('#ps-pull', () => PS.pull(() => linked()));
        on('#ps-board', () => MC.go('board'));
        on('#ps-quiz', async () => { const ids = await MC.pickLib([], { single: true, type: ['quiz'] }); if (!ids || !ids[0]) return; const x = Lib.get(ids[0]); if (x) PS.sendQuiz(x, () => PS.report().then(() => linked()).catch(() => null)); });
        root.querySelectorAll('[data-pin]').forEach(b => b.onclick = async () => {
          const sid = b.dataset.pin, r = byM.get(sid); if (!r) return;
          if (!await UI.confirm(`${Class.name(sid)} 학생의 비밀번호를 새로 만들까요?`, '지금 쓰던 비밀번호로는 더 들어올 수 없어요.', '새로 만들기')) return;
          const pin = pin4();
          try { await PS.api(`/api/t/class/${encodeURIComponent(st.code)}/student/${encodeURIComponent(r.id)}`, { method: 'POST', body: { resetPin: pin } }); st.pins = st.pins || {}; st.pins[sid] = pin; State.save(true); UI.toast(`새 비밀번호: ${pin}`, 4000); linked(); }
          catch (e) { UI.toast(e.message, 4000); }
        });
      };
      const cards = () => {
        const st = PS.st(), byM = new Map(PS.rows().filter(r => r.s).map(r => [r.s.id, r]));
        const port = (PS.url().match(/:(\d+)$/) || [, '3000'])[1];
        cardsModal({ title: '🏫 페르소나 스쿨 입장 카드', prog: '페르소나 스쿨', loginLabel: '닉네임', pinLabel: '비밀번호',
          info: [['입장 코드', `<b>${esc(st.code)}</b>`], ['접속 주소', `http://선생님PC의IP:${esc(port)}`]],
          how: ['선생님이 알려 준 주소로 접속', `입장 코드 ${st.code}`, '닉네임·비밀번호 4자리 입력'],
          note: '비밀번호는 처음 만들 때만 받아 이 컴퓨터에 적어 둬요. 학생이 비밀번호를 바꿨거나 잊었으면 표의 [비밀번호 새로]를 눌러요.',
          rows: numbered(60).map(({ s, no }) => { const r = byM.get(s.id); return { no, name: s.name, login: r ? r.who : (st.nick || {})[s.id] || '-', pin: (st.pins || {})[s.id] || '(학생이 정함)' }; }) });
      };
      draw();
      return () => { alive = false; };
    }
  };

  MC.More = { CQ, DG, DJ, PS, numbered, items, cqId, psId };
})();
