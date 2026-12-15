/* 함께 들어 있는 프로그램 더하기 (2026-12) — 에듀 게임 스테이션 · 사진·자막 3D 스튜디오 · 고전 라디오
   - 에듀 게임 스테이션: 자료창고 퀴즈·낱말 → 게임 속 퀴즈, 우리 반 명단 → 학생 로그인,
     학생별 게임·퀴즈 기록 → 매직 점수, 문항별 정답률 → 자료창고 퀴즈
   - 사진·자막 3D 스튜디오: 자료 제목·학생 이름·학급 목표 → 입체 글자·명판·장면 (.glb·.stl)
   - 고전 라디오: 듣고 있는 고전 → 대본(글·읽기자료)·생각 글감, 들은 고전 → 퀴즈 (AI 없이)
   frame.js의 '함께 들어 있는 프로그램'(MC.INTEG)에 같은 방식으로 붙어요. */
(function () {
  'use strict';
  const { esc, UI, S, State, Class, Sound, shuffle } = MC;
  const Lib = MC.Lib, INTEG = MC.INTEG;
  if (!INTEG || !Lib) return;
  const rd = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : (JSON.parse(v) || d); } catch (e) { return d; } };
  /** 받침이 있으면 a(을·이·은), 없으면 b(를·가·는) */
  const jo = (w, a, b) => { const c = String(w || '').replace(/[』」”’)\]\s]+$/, '').slice(-1).charCodeAt(0); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? a : b; };

  /* ======================= 에듀 게임 스테이션 ======================= */
  const EGK = 'eduquiz:v1', EGCLS = 'mc-class';
  const EG = {
    sid: x => 'mc_' + String(x.id).replace(/[^\w-]/g, '').slice(0, 36),
    /** 에듀 게임 자료 고치기: 화면이 열려 있으면 화면 속 데이터를, 아니면 저장된 데이터를 */
    edit(w, fn) {
      let E = null; try { E = w && w.EduQuiz && w.EduQuiz.data ? w.EduQuiz : null; } catch (e) { E = null; }
      if (E) { const r = fn(E.data); E.save(); try { E.renderBar(); } catch (e) { } return r; }
      const d = Object.assign({ version: 1, teacher: {}, settings: {}, classes: [], quizSets: [], uploads: [], sessions: [], globalActiveSet: null }, rd(EGK, {}));
      ['classes', 'quizSets', 'uploads', 'sessions'].forEach(k => { if (!Array.isArray(d[k])) d[k] = []; });
      const r = fn(d);
      try { localStorage.setItem(EGK, JSON.stringify(d)); } catch (e) { UI.toast('브라우저 저장 공간이 부족해요'); }
      return r;
    },
    data(w) { try { if (w && w.EduQuiz && w.EduQuiz.data) return w.EduQuiz.data; } catch (e) { } return rd(EGK, {}); },
    /** 우리 반 명단 → 에듀 게임 클래스 (번호·이름만, 학생 로그인용). 바뀌었으면 true */
    roster(d) {
      const list = Class.students(); if (!list.length) return false;
      const name = String(S().cls.name || '우리 반').slice(0, 30);
      let c = d.classes.find(x => x.id === EGCLS);
      const before = c ? JSON.stringify([c.name, c.students.map(s => [s.id, s.no, s.name])]) : '';
      if (!c) { c = { id: EGCLS, name, createdAt: Date.now(), activeSet: d.globalActiveSet || null, students: [] }; d.classes.unshift(c); }
      c.name = name;
      const old = new Map(c.students.map(s => [s.id, s]));
      c.students = list.map(s => Object.assign(old.get('mc_' + s.id) || { createdAt: Date.now() }, { id: 'mc_' + s.id, no: String(s.no == null ? '' : s.no).slice(0, 4), name: String(s.name).slice(0, 20) }));
      return before !== JSON.stringify([c.name, c.students.map(s => [s.id, s.no, s.name])]);
    },
    /** 자료창고 퀴즈·낱말 → 에듀 게임 퀴즈 세트 (문항 id = mcq{원래 번호}) */
    toSet(x) {
      const items = x.type === 'words' ? MC.MoveRun.wordsToQ(x.body.items || []) : (x.body.items || []);
      const qs = []; let skip = 0;
      items.forEach((q, i) => {
        const it = { id: 'mcq' + i, no: qs.length + 1, row: 0, q: String(q.q || '').trim(), explain: q.ex || '', hint: q.hint || '', topic: x.sub || '' };
        if (!it.q) { skip++; return; }
        if (q.kind === 'ox') { const a = String(q.a).trim().toUpperCase(); if (a !== 'O' && a !== 'X') { skip++; return; } it.type = 'ox'; it.answer = a; }
        else if (q.kind === 'mc') {
          const ch = (q.ch || []).map(c => String(c).trim());
          if (ch.length < 2 || ch.some(c => !c) || !(+q.a >= 0 && +q.a < ch.length)) { skip++; return; }
          it.type = 'mc'; it.choices = ch; it.answer = +q.a;
        } else {
          const acc = String(q.a == null ? '' : q.a).split(/\s*[|;]\s*/).map(s => s.trim()).filter(Boolean);
          if (!acc.length) { skip++; return; }
          it.type = 'sa'; it.answer = acc[0]; it.accepts = acc;
        }
        qs.push(it);
      });
      return { id: EG.sid(x), title: String(x.title).slice(0, 60), fileName: '매직클래스 자료창고', uploadedAt: Date.now(), target: '', topic: x.sub || '', questions: qs.slice(0, 200), errors: [], mcLib: x.id, skip };
    },
    /** 퀴즈 세트를 넣고 모든 게임에 적용 */
    push(w, x) {
      const set = EG.toSet(x);
      if (!set.questions.length) return set;
      EG.edit(w, d => {
        EG.roster(d);
        d.quizSets = [set].concat(d.quizSets.filter(s => s.id !== set.id));
        d.globalActiveSet = set.id; d.classes.forEach(c => { c.activeSet = set.id; });
        const types = { mc: 0, sa: 0, ox: 0 }; set.questions.forEach(q => { types[q.type]++; });
        d.uploads.push({ id: 'up' + Date.now().toString(36), ts: set.uploadedAt, fileName: set.fileName, setId: set.id, title: set.title, target: '', targetName: '공용(전체)', count: set.questions.length, types, skipped: set.skip || 0 });
      });
      const st = S(); st.edugame = st.edugame || {}; st.edugame.sets = st.edugame.sets || {}; st.edugame.sets[set.id] = x.id; State.save(true);
      return set;
    },
    /** 게임 속 퀴즈 응답 → 자료창고 퀴즈의 문항별 정답률(x.eg). 바뀐 퀴즈 수 */
    stats(d) {
      const sets = ((S().edugame || {}).sets) || {}; let n = 0;
      const ses = (d || rd(EGK, {})).sessions || [];
      Object.entries(sets).forEach(([sid, lid]) => {
        const x = Lib.get(lid); if (!x) return;
        const eg = {};
        ses.forEach(s => { if (s && s.setId === sid) (s.answers || []).forEach(a => { const m = /^mcq(\d+)$/.exec(a.q || ''); if (!m) return; const o = eg[m[1]] = eg[m[1]] || { t: 0, c: 0 }; o.t++; if (a.ok) o.c++; }); });
        if (!Object.keys(eg).length) return;
        if (JSON.stringify(eg) !== JSON.stringify(x.eg || {})) { x.eg = eg; n++; }
      });
      return n;
    },
    match(s) {
      if (s.studentId && /^mc_/.test(s.studentId)) { const id = s.studentId.slice(3), st = Class.students().find(x => String(x.id) === id); if (st) return st; }
      return s.studentId ? MC.MoveRun.match(s.studentName) : null;
    },
    /** 아직 매직 점수로 옮기지 않은 판 */
    /** 우리 반 명단을 에듀 게임 학생 로그인 명단으로 (바뀐 때만 저장) */
    syncRoster() {
      if (!Class.students().length) return false;
      const d = rd(EGK, null) || { version: 1, teacher: {}, settings: {}, classes: [], quizSets: [], uploads: [], sessions: [], globalActiveSet: null };
      if (!Array.isArray(d.classes)) d.classes = [];
      if (!EG.roster(d)) return false;
      try { localStorage.setItem(EGK, JSON.stringify(d)); } catch (e) { return false; }
      return true;
    },
    pending() { const since = Math.max(((S().edugame || {}).last) || 0, S().cls.since || 0); return (rd(EGK, {}).sessions || []).filter(s => s && (s.end || s.ts || 0) > since); },
    pull(w) {
      const st = S(); st.edugame = st.edugame || {}; st.edugame.sets = st.edugame.sets || {};
      const d = EG.data(w), nq = EG.stats(d);
      if (nq) State.save(true);
      const since = Math.max(st.edugame.last || 0, st.cls.since || 0);
      const recs = (d.sessions || []).filter(s => s && (s.end || s.ts || 0) > since).map(r => ({ r, s: EG.match(r) }));
      if (!recs.length) { UI.toast(nq ? `퀴즈 ${nq}개의 문항별 정답률을 자료창고에 반영했어요` : '새로 가져올 기록이 없어요'); return; }
      const qn = r => (r.answers || []).length, qok = r => (r.answers || []).filter(a => a.ok).length;
      const matched = recs.filter(o => o.s);
      const body = UI.el(`<div class="col">${nq ? `<p class="small" style="margin:0">✓ 퀴즈 ${nq}개의 문항별 정답률을 자료창고에 반영했어요.</p>` : ''}
        <div class="mr-list">${recs.map((o, i) => `<label class="list-row small"><input type="checkbox" data-i="${i}" ${o.s ? (o.r.status === '중단' ? '' : 'checked') : 'disabled'}><b>${esc(o.s ? o.s.name : (o.r.studentName || '게스트'))}</b>${o.s ? '' : '<span class="pill gray">명단에 없음</span>'}<span class="grow">${esc(o.r.gameTitle || '')}${o.r.status === '중단' ? ' <span class="pill gray">중단</span>' : ''}</span><span>${qn(o.r) ? `퀴즈 ${qok(o.r)}/${qn(o.r)}` : '퀴즈 없음'}</span><span class="muted">${(o.r.total || 0).toLocaleString()}점</span></label>`).join('')}</div>
        <div class="row"><label class="field" style="width:170px">한 판마다 매직 점수<input class="input" type="number" id="eg-pt" value="1" min="0" max="5"></label><label class="switch grow"><input type="checkbox" id="eg-acc" checked><span class="track"></span><span>퀴즈 정답률 80% 이상이면 +1</span></label></div></div>`);
      UI.modal({ title: `🎮 에듀 게임 기록 ${recs.length}판 (명단과 맞는 ${matched.length}판)`, body, wide: true, buttons: [
        { label: '점수 없이 기록만', cls: 'ghost', onClick: () => { EG.done(st, recs, 0); } },
        { label: '매직 점수 주기', onClick: bd => {
          const pt = Math.max(0, Math.min(5, +bd.querySelector('#eg-pt').value || 0)), acc = bd.querySelector('#eg-acc').checked;
          let n = 0;
          recs.forEach((o, i) => {
            if (!o.s || !bd.querySelector(`[data-i="${i}"]`).checked) return;
            const g = pt + (acc && qn(o.r) && qok(o.r) / qn(o.r) >= 0.8 ? 1 : 0);
            if (g) { Class.award(o.s.id, g, `에듀 게임 '${o.r.gameTitle || '게임'}'${qn(o.r) ? ` 퀴즈 ${qok(o.r)}/${qn(o.r)}` : ''}`, 'edugame'); n++; }
          });
          EG.done(st, recs, n);
        } }] });
      return null;
    },
    done(st, recs, n) {
      st.edugame.last = Math.max(st.edugame.last || 0, ...recs.map(o => o.r.end || o.r.ts || 0));
      Class.log('app', `에듀 게임 기록 ${recs.length}판 가져오기${n ? ` · ${n}판 점수 반영` : ''}`); State.save(); Sound.play('coin');
      UI.toast(n ? `${n}판의 점수를 학생들에게 줬어요` : '기록을 가져왔어요');
    }
  };

  INTEG.edugame = {
    name: '에듀 게임 스테이션', icon: '🎮', color: '#8b5cf6', file: 'integrated/edugame.html',
    desc: '게임 15종에 퀴즈를 섞어 풀어요 · 워밍업·퀴즈 찬스·보너스 퀴즈 · 학생 로그인과 문항 분석',
    takes: '퀴즈·낱말 → 게임 속 퀴즈 · 우리 반 명단 → 학생 로그인', gives: '학생별 게임·퀴즈 기록 → 매직 점수 · 문항별 정답률',
    before() { return EG.edit(null, d => EG.roster(d)) ? `우리 반 ${Class.students().length}명을 학생 로그인 명단에 넣었어요` : ''; },
    send(w, ctx) {
      const x = ctx.lib; if (!x) return false;
      if (!['quiz', 'words'].includes(x.type)) return `'${x.title}'은 퀴즈·낱말 카드가 아니라서 게임 퀴즈로 넣을 수 없어요`;
      let ok = false; try { ok = !!(w && w.EduQuiz && w.EduQuiz.data); } catch (e) { }
      if (!ok) return false;
      const set = EG.push(w, x);
      if (!set.questions.length) return `'${x.title}'에는 게임에 넣을 수 있는 문항이 없어요`;
      Lib.use(x, 'edugame');
      return `'${x.title}' ${set.questions.length}문항을 모든 게임의 퀴즈로 넣었어요${set.skip ? ` (${set.skip}문항 제외)` : ''} — 학생은 [학생 로그인]에서 이름을 고르고 시작해요`;
    },
    pull(w) { return EG.pull(w); },
    tools: [
      { label: '자료창고 퀴즈 보내기', pick: { type: ['quiz', 'words'] } },
      { label: '우리 반 명단 보내기', run: (w, api) => { if (!Class.students().length) return api.say('먼저 학생 명단을 등록해 주세요', 'warn'); EG.edit(w, d => EG.roster(d)); api.say(`✓ 우리 반 ${Class.students().length}명을 학생 로그인 명단에 넣었어요`); } }
    ]
  };

  /* ======================= 사진·자막 3D 스튜디오 ======================= */
  const P3D = {
    ready(w) { try { return !!(w && w.__P3APP && w.document.querySelector('#tText')); } catch (e) { return false; } },
    /** 글자 → 3D (style: balloon · gold · chrome · plastic · plate · scene) */
    make(w, text, style) {
      if (!P3D.ready(w)) return false;
      const d = w.document, A = w.__P3APP;
      d.querySelector('#tText').value = String(text || '').slice(0, 80);
      A.setTab('text');
      const card = d.querySelector(`#textStyles .card[data-style="${style || 'balloon'}"]`);
      if (card) card.click(); else A.makeText();
      return true;
    },
    /** 자료 → 3D로 만들 글자 (제목 · 낱말 몇 개 · 글감 질문) */
    textOf(x) {
      const t = String(x.title || '').replace(/\s*\(.*?\)\s*$/, '').trim();
      if (x.type === 'words' && (x.body.items || []).length) return (x.body.items || []).slice(0, 3).map(w => w.t).filter(Boolean).join('\n') || t;
      return t.slice(0, 40);
    },
    styleOf(w, text) { try { return w.P3 && w.P3.parseSentence(text).items.length ? 'scene' : 'balloon'; } catch (e) { return 'balloon'; } },
    /** 캐릭터 스튜디오의 학생 캐릭터 → 사진→3D (투명 PNG라 배경 지우기 없이 도트 입체로) */
    character(w, api) {
      const list = Class.students(); if (!list.length) return api.say('먼저 학생 명단을 등록해 주세요', 'warn');
      if (!MC.Char) return api.say('캐릭터 스튜디오를 불러오지 못했어요', 'warn');
      const body = UI.el(`<div class="col"><p class="small muted" style="margin:0">캐릭터 스튜디오에서 만든 캐릭터를 입체로 만들어요. [3D 프린터 (.stl)]로 저장하면 학생 피규어로 출력할 수 있어요.</p><div class="cs-who sm">${list.map(s => `<button data-n="${esc(s.id)}">${MC.Char.svgOf(s.id, 40)}<b>${esc(s.name)}</b></button>`).join('')}</div></div>`);
      let pick = null;
      body.querySelector('.cs-who').onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; pick = b.dataset.n; body.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', x === b)); };
      UI.modal({ title: '🎨 학생 캐릭터 3D', body, wide: true, buttons: [{ label: '취소', cls: 'ghost' }, { label: '3D로 만들기', onClick: async () => {
        const s = list.find(x => String(x.id) === pick); if (!s) { UI.toast('학생을 골라 주세요'); return false; }
        try {
          const blob = await (await fetch(MC.Char.png(s.id, 512))).blob();
          const file = new w.File([blob], `${s.name}_캐릭터.png`, { type: 'image/png' });
          const inp = w.document.querySelector('#fileIn'); const dt = new w.DataTransfer(); dt.items.add(file); inp.files = dt.files;
          try { if (w.__P3APP && w.__P3APP.setTab) w.__P3APP.setTab('photo'); else { const t = w.document.querySelector('.tab[data-tab="photo"]'); if (t) t.click(); } } catch (e) { }
          inp.dispatchEvent(new w.Event('change', { bubbles: true }));
          api.say(`'${s.name}' 캐릭터를 3D로 만들고 있어요`); Class.log('app', `3D 스튜디오 학생 캐릭터 '${s.name}'`);
        } catch (e) { api.say('3D 스튜디오가 아직 준비되지 않았어요. 잠시 뒤 다시 눌러 주세요.', 'warn'); }
      } }] });
    },
    namePlate(w, api) {
      const list = Class.students(); if (!list.length) return api.say('먼저 학생 명단을 등록해 주세요', 'warn');
      const body = UI.el(`<div class="col"><p class="small muted" style="margin:0">학생 이름으로 명판을 만들어요. 오른쪽 [3D 프린터 (.stl)]로 저장하면 바로 출력할 수 있어요.</p><div class="who-grid">${list.map(s => `<button class="chip" data-n="${esc(s.id)}">${esc(s.no ? s.no + '번 ' : '')}${esc(s.name)}</button>`).join('')}</div><label class="switch"><input type="checkbox" id="p3-cls" checked><span class="track"></span><span>윗줄에 학급 이름 넣기</span></label></div>`);
      let pick = null;
      body.querySelector('.who-grid').onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; pick = b.dataset.n; body.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', x === b)); };
      UI.modal({ title: '🪧 학생 이름표 3D', body, wide: true, buttons: [{ label: '취소', cls: 'ghost' }, { label: '명판 만들기', onClick: bd => {
        const s = list.find(x => String(x.id) === pick); if (!s) { UI.toast('학생을 골라 주세요'); return false; }
        const top = bd.querySelector('#p3-cls').checked ? String(S().cls.name || '').trim() : '';
        if (!P3D.make(w, (top ? top + '\n' : '') + s.name, 'plate')) api.say('3D 스튜디오가 아직 준비되지 않았어요. 잠시 뒤 다시 눌러 주세요.', 'warn');
        else { api.say(`'${s.name}' 이름표를 만들고 있어요`); Class.log('app', `3D 스튜디오 이름표 '${s.name}'`); }
      } }] });
    }
  };

  INTEG.photo3d = {
    name: '사진·자막 3D 스튜디오', icon: '🧊', color: '#06b6d4', file: 'integrated/photo3d.html',
    desc: '사진 한 장·글자 한 줄 → 돌려 보는 3D 모델 · AI 배경 지우기 · 3D 프린터(.stl)·PPT(.glb)·360° 영상',
    takes: '자료 제목·낱말·문장 → 입체 글자·장면 · 학생 이름 → 이름표 · 학급 목표', gives: '-',
    send(w, ctx) {
      const x = ctx.lib; if (!x) return false;
      if (!P3D.ready(w)) return false;
      const text = P3D.textOf(x), style = P3D.styleOf(w, text);
      P3D.make(w, text, style);
      Lib.use(x, 'photo3d');
      return `'${text.replace(/\n/g, ' · ')}'${jo(text, '을', '를')} ${style === 'scene' ? '문장 장면으로' : '풍선 글자로'} 만들고 있어요 — 스타일 카드를 눌러 바꿀 수 있어요`;
    },
    tools: [
      { label: '자료 제목 → 입체 글자', pick: {} },
      { label: '학생 이름표 (명판)', run: (w, api) => P3D.namePlate(w, api) },
      { label: '학생 캐릭터 3D', run: (w, api) => P3D.character(w, api) },
      { label: '학급 목표 풍선 글자', run: (w, api) => { const g = S().cls.goal || {}, t = String(g.reward || S().cls.name || '우리 반 최고!').slice(0, 30); if (!P3D.make(w, t, 'balloon')) return api.say('3D 스튜디오가 아직 준비되지 않았어요', 'warn'); api.say(`'${t}' 풍선 글자를 만들고 있어요`); } }
    ]
  };

  /* ======================= 고전 라디오 ======================= */
  const RD = {
    app(w) { try { return w && w.__app && w.__app.EPS ? w.__app : null; } catch (e) { return null; } },
    eps(A) { return A.EPS.filter(e => !e.isIntro); },
    script(ep) { return (ep.ch || []).map(c => `[${c.h}]\n` + (c.s || []).filter(s => s !== '[pause]').join(' ')).join('\n\n'); },
    tags(ep) { return ['고전 라디오'].concat(ep.isIntro ? [] : [ep.field, ep.culture, ep.era].filter(Boolean)).slice(0, 5); },
    /** 지금 고전 → 대본(글·읽기자료) + 생각 글감. 이미 있으면 그대로 */
    take(A, ep) {
      const out = [], have = t => Lib.all().find(x => x.src === 'radio' && x.rid === ep.id && x.type === t);
      let a = have('text');
      if (!a) { a = Lib.add({ type: 'text', rid: ep.id, src: 'radio', title: `고전 라디오 · ${ep.title}`, body: { text: RD.script(ep), kind: 'script' }, tags: RD.tags(ep) }, { silent: true }); out.push(a); }
      if (!ep.isIntro && ep.q && !have('prompt')) {
        out.push(Lib.add({ type: 'prompt', rid: ep.id, src: 'radio', title: `『${ep.title}』 — ${ep.q}`.slice(0, 80), sub: '국어', from: [a.id],
          body: { genre: 'free', desc: `${ep.easy || ''} (고전 라디오 『${ep.title}』${jo(ep.title, '을', '를')} 듣고 써요)`.trim(), questions: [ep.q, '이 고전에서 가장 기억에 남는 생각은 무엇인가요? 왜 그런가요?', '내 생활이나 우리 반 일과 이어 보면 어떤 일이 떠오르나요?'], min: 200 },
          tags: RD.tags(ep) }, { silent: true }));
      }
      State.save();
      return out;
    },
    /** 고전 여러 편 → 퀴즈 (지은이·질문·문화권·지역) */
    quiz(A, list) {
      const pool = RD.eps(A), items = [];
      const others = (k, e, n) => shuffle([...new Set(pool.filter(o => o.id !== e.id && o[k] && o[k] !== e[k]).map(o => o[k]))]).slice(0, n);
      const mc = (q, right, wrong, ex) => { if (wrong.length < 2) return; const ch = shuffle([right].concat(wrong)); items.push({ q, kind: 'mc', ch, a: ch.indexOf(right), ex: ex || '' }); };
      list.forEach(e => {
        const T = `『${e.title}』`;
        mc(`“${e.q}” — 이 질문을 품은 고전은 무엇일까요?`, e.title, others('title', e, 3), e.easy);
        if (e.author && !/미상|여러|공동|전승/.test(e.author)) mc(`${T}${jo(e.title, '을', '를')} 남긴 사람은 누구일까요?`, e.author, others('author', e, 6).filter(a => !/미상|여러|공동|전승/.test(a)).slice(0, 3), `${T} — ${e.author} (${e.date})`);
        if (e.culture) { const wrong = others('culture', e, 1)[0], tr = !wrong || Math.random() < 0.5, c = tr ? e.culture : wrong; items.push({ q: `${T}${jo(e.title, '은', '는')} ${c} 문화권에서 나온 고전이다.`, kind: 'ox', ch: [], a: tr ? 'O' : 'X', ex: `${e.region} · ${e.culture}` }); }
        if (e.region) mc(`${T}${jo(e.title, '이', '가')} 만들어진 곳은 어디일까요?`, e.region, others('region', e, 3), `${e.date}, ${e.region}`);
      });
      return items.slice(0, 60);
    },
    makeQuiz(w, api) {
      const A = RD.app(w); if (!A) return api.say('고전 라디오가 아직 준비되지 않았어요. 잠시 뒤 다시 눌러 주세요.', 'warn');
      const eps = RD.eps(A), byId = A.byId, cur = A.P.ep && !A.P.ep.isIntro ? A.P.ep : null;
      const done = Object.entries(A.S.done || {}).sort((a, b) => String(b[1]).localeCompare(String(a[1]))).map(([id]) => byId[id]).filter(e => e && !e.isIntro);
      const ser = cur ? A.SER.find(s => s.eps.includes(cur.id)) : null;
      const opts = [['done', `들은 고전 (최근 ${Math.min(10, done.length)}편)`, done.slice(0, 10)], ['cur', cur ? `지금 고전 『${cur.title}』` : '지금 고전 (아직 고르지 않음)', cur ? [cur] : []], ['ser', ser ? `지금 시리즈 '${ser.title}' (${ser.eps.length}편)` : '지금 시리즈 (없음)', ser ? ser.eps.map(i => byId[i]).filter(Boolean) : []], ['must', '필독 고전에서 10편 골라', shuffle(eps.filter(e => e.prio === '필독')).slice(0, 10)]];
      const first = opts.find(o => o[2].length);
      const body = UI.el(`<div class="col"><p class="small muted" style="margin:0">AI 없이 고전 정보로 퀴즈를 만들어요 (질문 → 고전 찾기 · 지은이 · 문화권 OX · 지역). 만든 퀴즈는 자료창고에 담기고 에듀 게임·무브런·퀴즈쇼로 바로 풀 수 있어요.</p>${opts.map(o => `<label class="list-row small"><input type="radio" name="rq" value="${o[0]}" ${o[2].length ? '' : 'disabled'} ${o === first ? 'checked' : ''}><span class="grow">${esc(o[1])}</span></label>`).join('')}</div>`);
      UI.modal({ title: '📻 고전으로 퀴즈 만들기', body, wide: true, buttons: [{ label: '취소', cls: 'ghost' }, { label: '퀴즈 만들기', onClick: bd => {
        const v = (bd.querySelector('input[name=rq]:checked') || {}).value, o = opts.find(x => x[0] === v);
        if (!o || !o[2].length) { UI.toast('고를 수 있는 고전이 없어요'); return false; }
        const items = RD.quiz(A, o[2]); if (!items.length) { UI.toast('퀴즈를 만들 수 없어요'); return false; }
        const title = o[0] === 'cur' ? `고전 퀴즈 · ${cur.title}` : o[0] === 'ser' ? `고전 퀴즈 · ${ser.title}` : o[0] === 'done' ? `고전 퀴즈 · 들은 고전 ${o[2].length}편` : '고전 퀴즈 · 필독 고전';
        const x = Lib.add({ type: 'quiz', title, src: 'radio', sub: '', body: { items }, tags: ['고전 라디오'] });
        Sound.play('pop');
        setTimeout(() => UI.modal({ title: `'${x.title}' ${items.length}문항을 자료창고에 담았어요`, sub: '바로 풀어 볼까요?', buttons: [
          { label: '자료 보기', cls: 'ghost', onClick: () => MC.go('lib-' + x.id) },
          { label: '🕹️ 무브런으로', cls: 'ghost', onClick: () => MC.openApp('moverun', { lib: x }) },
          { label: '🎮 에듀 게임으로', onClick: () => MC.openApp('edugame', { lib: x }) }] }), 50);
      } }] });
    },
    /** 자료 → 맞는 고전 찾기 (자료창고에 담은 고전이면 그 고전) */
    find(A, x) {
      if (x.rid != null && A.byId[x.rid]) return A.byId[x.rid];
      const hay = (x.title || '') + ' ' + Lib.toText(x, 3000);
      return RD.eps(A).slice().sort((a, b) => b.title.length - a.title.length).find(e => e.title.length >= 2 && hay.includes(e.title)) || null;
    }
  };

  INTEG.radio = {
    name: '고전 라디오', icon: '📻', color: '#ff8a3d', file: 'integrated/radio.html',
    desc: '귀로 듣는 세계 고전 150편 · 주제 시리즈 16개 · 1인 낭독/2인 진행 · 대본 인쇄 (브라우저 음성)',
    takes: '자료 속 고전 이름 → 그 고전 바로 듣기', gives: '지금 고전 → 대본(읽기자료)·생각 글감 · 들은 고전 → 퀴즈',
    send(w, ctx) {
      const x = ctx.lib, A = RD.app(w); if (!x) return false; if (!A) return false;
      const ep = RD.find(A, x);
      if (!ep) { A.search(String(x.title || '').replace(/^고전 (라디오|퀴즈) · /, '').slice(0, 20)); return `'${x.title}'${jo(x.title, '과', '와')} 맞는 고전을 바로 찾지 못해 찾아보기 화면에서 검색했어요`; }
      A.load(ep.id, null, null, false); A.openPlayer();
      Lib.use(x, 'radio');
      return `『${ep.title}』${jo(ep.title, '을', '를')} 열었어요 — ▶를 누르면 읽어 줘요`;
    },
    pull(w) {
      const A = RD.app(w); if (!A) { UI.toast('고전 라디오가 아직 준비되지 않았어요'); return null; }
      const ep = A.P.ep;
      if (!ep) { UI.toast('먼저 들을 고전을 골라 주세요'); return null; }
      const out = RD.take(A, ep);
      if (!out.length) { UI.toast(`『${ep.title}』은 이미 자료창고에 있어요`); return null; }
      Class.log('app', `고전 라디오 『${ep.title}』 대본·글감 가져오기`);
      return out;
    },
    tools: [
      { label: '고전으로 퀴즈 만들기', run: (w, api) => RD.makeQuiz(w, api) },
      { label: '자료 속 고전 듣기', pick: { type: ['text', 'prompt', 'quiz', 'note', 'lesson'] } }
    ]
  };

  MC.Fusion = { EG, P3D, RD };
})();
