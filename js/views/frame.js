/* 모든 프로그램 — 함께 들어 있는 프로그램은 매직클래스 안에서 열고(자료 주고받기), 웹·내 PC 프로그램은 상태 확인 후 실행
   함께 들어 있음: 크로마키 교실무대 PRO · 초등 교육과정 나침반 · CLASS·OS · VoiceCanvas AI
                   (+ fusion.js: 에듀 게임 스테이션 · 사진·자막 3D 스튜디오 · 고전 라디오)
   내 PC에서 실행: 소리랩(AI 작곡) · 글숲 서버(학생 계정 글쓰기) · VoiceCanvas 내 목소리(GPT-SoVITS) · 페르소나 스쿨(fusion2.js)
   구름섬 지식 탐험대 · 도트 게임 메이커 · 꿈잡 키우기는 fusion2.js에서 INTEG에 더해요 */
(function () {
  'use strict';
  const { icon, esc, UI, S, State, Class, today, views, Sound } = MC;
  const Lib = MC.Lib;
  const STEP = s => s.replace(/\s+/g, ' ');

  /* ---------- 무브런 모션 아케이드 연결 ---------- */
  const MR = {
    /** 자료창고 퀴즈·낱말 → 무브런 '나만의 퀴즈' 문제집 (OX · 2~4지선다만) */
    toSet(x) {
      let items = x.type === 'words' ? MR.wordsToQ(x.body.items || []) : (x.body.items || []);
      let skip = 0; const qs = [];
      items.forEach((q, i) => {
        const id = 'mcq' + i;
        if (q.kind === 'ox') qs.push({ id, type: 'ox', q: q.q, choices: [], answer: String(q.a).toUpperCase() === 'O' ? 0 : 1, ex: q.ex || '' });
        else if (q.kind === 'mc' && q.ch && q.ch.length >= 2 && q.ch.length <= 4 && new Set(q.ch).size === q.ch.length && q.ch.every(c => String(c).trim())) qs.push({ id, type: 'choice', q: q.q, choices: q.ch.map(String), answer: +q.a, ex: q.ex || '' });
        else skip++;
      });
      return { id: 'mc' + String(x.id).replace(/[^\w-]/g, '').slice(0, 36), title: String(x.title).slice(0, 40), author: '매직클래스', timeLimit: 20, shuffle: false, createdAt: x.ts || Date.now(), updatedAt: Date.now(), questions: qs.slice(0, 50), skip };
    },
    wordsToQ(ws) {
      ws = ws.filter(w => w.t && w.d); if (ws.length < 2) return [];
      return ws.map((w, i) => {
        const others = ws.filter((_, j) => j !== i).map(o => o.t).sort(() => Math.random() - .5).slice(0, Math.min(3, ws.length - 1));
        const ch = [w.t].concat(others).sort(() => Math.random() - .5);
        return { kind: 'mc', q: `'${w.d}' — 어떤 낱말일까요?`, ch, a: ch.indexOf(w.t), ex: `${w.t}: ${w.d}` };
      });
    },
    match(nick) { const n = String(nick || '').replace(/\s+/g, ''); if (!n || n === '익명') return null; return Class.students().find(s => s.name === n || n.endsWith(s.name) || n === `${s.no}${s.name}` || n === `${s.no}번${s.name}`) || null; },
    /** 기록 남길 학생(닉네임) 정하기 */
    who(w, api) {
      const app = w.__app; if (!app) return UI.toast('무브런이 아직 준비 중이에요');
      const cur = (app.profile || {}).nickname || '';
      const body = UI.el(`<div class="col"><p class="small muted" style="margin:0">고른 학생 이름으로 게임 기록이 남아요. [결과 가져오기]를 누르면 그 학생의 매직 점수로 이어져요.</p><div class="who-grid">${Class.students().map(s => `<button class="chip ${s.name === cur ? 'on' : ''}" data-n="${esc(s.name)}">${s.no}. ${esc(s.name)}</button>`).join('')}</div><label class="field">모둠·반 (선택)<input class="input" id="mr-g" value="${esc((app.profile || {}).group || S().cls.name || '')}"></label></div>`);
      let pick = cur;
      body.querySelector('.who-grid').onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; pick = b.dataset.n; body.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', x === b)); };
      UI.modal({ title: '🕹️ 누가 플레이하나요?', body, wide: true, buttons: [{ label: '취소', cls: 'ghost' }, { label: '이 학생으로', onClick: bd => {
        if (!pick) { UI.toast('학생을 골라 주세요'); return false; }
        const p = { nickname: pick.slice(0, 20), group: bd.querySelector('#mr-g').value.trim().slice(0, 20) };
        app.profile = p; w.localStorage.setItem('ma.profile', JSON.stringify(p));
        const nk = w.document.querySelector('#nickname'); if (nk) { nk.value = p.nickname; nk.dispatchEvent(new w.Event('change')); }
        api.say(`이제 '${p.nickname}' 이름으로 기록돼요`);
      } }] });
    },
    /** 무브런 기록 → 매직 점수, 문제집 문항별 정답률 → 자료창고 퀴즈 */
    pull(w) {
      const st = S(); st.moverun = st.moverun || {}; st.moverun.sets = st.moverun.sets || {};
      const since = Math.max(st.moverun.last || 0, st.cls.since || 0);
      const read = (k, d) => { try { return JSON.parse(w.localStorage.getItem(k) || '') || d; } catch (e) { return d; } };
      const qs = read('ma.qstats', {});
      let nq = 0;
      Object.entries(st.moverun.sets).forEach(([sid, lid]) => {
        const x = Lib.get(lid); if (!x || !qs[sid]) return;
        x.mr = {}; Object.entries(qs[sid]).forEach(([qid, v]) => { const m = /^mcq(\d+)$/.exec(qid); if (m) x.mr[m[1]] = { t: v.tries, c: v.correct }; }); nq++;
      });
      if (nq) State.save(true);
      const recs = read('ma.records', []).filter(r => r && r.at > since).map(r => ({ r, s: MR.match(r.nickname) }));
      if (!recs.length) { UI.toast(nq ? `퀴즈 ${nq}개의 문항별 정답률을 자료창고에 반영했어요` : '새로 가져올 기록이 없어요'); return; }
      const matched = recs.filter(o => o.s);
      const body = UI.el(`<div class="col">${nq ? `<p class="small" style="margin:0">✓ 퀴즈 ${nq}개의 문항별 정답률을 자료창고에 반영했어요.</p>` : ''}
        <div class="mr-list">${recs.map((o, i) => `<label class="list-row small"><input type="checkbox" data-i="${i}" ${o.s ? 'checked' : 'disabled'}><b>${esc(o.s ? o.s.name : (o.r.nickname || '익명'))}</b>${o.s ? '' : '<span class="pill gray">명단에 없음</span>'}<span class="grow">${esc(o.r.title || o.r.game)}</span><span>${o.r.total ? `${o.r.correct}/${o.r.total}` : ''} · ${o.r.score}점</span><span class="muted">${MC.ago(o.r.at)}</span></label>`).join('')}</div>
        <div class="row"><label class="field" style="width:170px">한 판마다 매직 점수<input class="input" type="number" id="mr-pt" value="1" min="0" max="5"></label><label class="switch grow"><input type="checkbox" id="mr-acc" checked><span class="track"></span><span>정답률 80% 이상이면 +1 더</span></label></div></div>`);
      UI.modal({ title: `🕹️ 무브런 기록 ${recs.length}판 (명단과 맞는 ${matched.length}판)`, body, wide: true, buttons: [{ label: '점수 없이 기록만', cls: 'ghost', onClick: () => { MR.done(st, recs, 0); } }, { label: '매직 점수 주기', onClick: bd => {
        const pt = Math.max(0, +bd.querySelector('#mr-pt').value || 0), acc = bd.querySelector('#mr-acc').checked;
        let n = 0;
        recs.forEach((o, i) => { if (!o.s || !bd.querySelector(`[data-i="${i}"]`).checked) return; const g = pt + (acc && o.r.total && o.r.correct / o.r.total >= 0.8 ? 1 : 0); if (g) { Class.award(o.s.id, g, `무브런 '${o.r.title || o.r.game}'${o.r.total ? ` ${o.r.correct}/${o.r.total}` : ''}`, 'moverun'); n++; } });
        MR.done(st, recs, n);
      } }] });
    },
    done(st, recs, n) {
      st.moverun.last = Math.max(st.moverun.last || 0, ...recs.map(o => o.r.at));
      Class.log('app', `무브런 기록 ${recs.length}판 가져오기${n ? ` · ${n}판 점수 반영` : ''}`); State.save(); Sound.play('coin');
      UI.toast(n ? `${n}판의 점수를 학생들에게 줬어요` : '기록을 가져왔어요');
    }
  };
  MC.MoveRun = MR;

  /* ---------- 원본 매직클래스 화면 바로 열기 ---------- */
  const MCO = MC.MagicOrig = {
    TABS: {
      students: ['학생 관리', '🪄 매직클래스', '원래 매직클래스 화면 · 학생 관리·출석·제출·과제·상담·매직 점수·외부 자료'],
      talk: ['Magic TALK', '💬 매직톡', '실시간 학급 소통 · 질문 스레드 · 익명창 · 이해도 신호 · AI 답변'],
      quiz: ['학생출제 퀴즈', '🧩 학생출제 퀴즈·게임', '학생이 문제를 내고 카훗형·ZEP 방탈출·블록 오비 게임으로 함께 풀어요'],
      tool: ['Magic TOOL', '🧰 Magic TOOL', '그림 답변·OX·객관식·주관식·화이트보드·타이머·랜덤 학생'],
      mastery: ['완전 학습', '🧠 완전 학습', '중요 개념·한자 사전·복습 슬라이드 · 매직톡에서 보낸 자료'],
      points: ['매직 점수', '✨ 매직 점수·안내장', '다중 선택 칭찬/노력 · 종합 리포트 · 가정통신문 안내장 인쇄'],
      externals: ['외부 자료', '🔗 외부 자료', '디지털 교과서·자주 쓰는 사이트 모음'],
      attend: ['출석 관리', '✅ 출석 관리', ''], subs: ['제출 관리', '📮 제출 관리', ''],
      tasks: ['과제 관리', '📚 과제 관리', ''], status: ['과제 현황', '📊 과제 현황', ''], counseling: ['학생 상담', '💬 학생 상담', '']
    },
    /** iframe 안 원본 매직클래스에서 탭 열기 (화면이 준비될 때까지 기다림) */
    go(w, tab, api) {
      const t = MCO.TABS[tab]; if (!t || !w) return;
      let n = 0;
      const click = (label, exact) => { const b = [...w.document.querySelectorAll('button')].find(b => exact ? (b.textContent || '').trim() === label || [...b.querySelectorAll('span')].some(s => s.textContent.trim() === label) : (b.textContent || '').includes(label)); if (b) { b.click(); return true; } return false; };
      const alive = () => { try { return !w.closed && w.document && w.frameElement && w.frameElement.isConnected; } catch (e) { return false; } };
      const tick = () => {
        if (++n > 40 || !alive()) return;
        const d = w.document; if (!d || !d.querySelector('#magic-talk-sidebar-button')) return setTimeout(tick, 250);
        if (tab === 'talk' || tab === 'quiz') {
          try { w.dispatchEvent(new w.CustomEvent('magic-talk-open')); } catch (e) { return; }
          if (tab === 'quiz') { let m = 0; const q = () => { if (!alive() || click('학생출제 퀴즈') || ++m > 30) return; setTimeout(q, 300); }; setTimeout(q, 600); if (api) api.say('Magic TALK 학급방을 만든 뒤 [🧠 학생출제 퀴즈]에서 문제방을 열어요'); }
          return;
        }
        if (!click(t[0], true)) setTimeout(tick, 250);
      };
      tick();
    }
  };

  /* ---------- 함께 들어 있는 프로그램 ---------- */
  const INTEG = {
    chroma: {
      name: '크로마키 교실무대 PRO', icon: '🎬', color: '#ec4899', file: 'integrated/chroma.html',
      desc: '웹캠 배경을 지우고 교과 장면 속에서 수업 · 차시표 CSV로 장면 자동 등록',
      takes: '차시·장면 자료, 수업 계획', gives: '-',
      send(w, ctx) {
        const x = ctx.lib; if (!x) return false;
        const csv = Lib.Export.chromaCSV(x);
        if (!csv || typeof w.loadCSV !== 'function') return false;
        w.loadCSV(new File([csv], 'magicclass.csv', { type: 'text/csv' }));
        return `'${x.title}' 장면을 등록했어요`;
      },
      tools: [{ label: '자료창고에서 차시표 보내기', pick: { type: 'topics' } }]
    },
    compass: {
      name: '초등 교육과정 나침반', icon: '🧭', color: '#1d4ed8', file: 'integrated/compass.html', key: 'cc2022_compass_v2',
      desc: '성취기준 탐색 · 학년·단원 재구성 · 프로젝트 설계 · 장학 컨설팅',
      takes: '성취기준 (바구니)', gives: '바구니 · 프로젝트',
      before(ctx) {
        const codes = ctx.codes || (ctx.lib ? (ctx.lib.body.codes || ctx.lib.stds || []) : null);
        if (!codes || !codes.length) return '';
        let o = {}; try { o = JSON.parse(localStorage.getItem(this.key) || '{}') || {}; } catch (e) { }
        o.basket = [...new Set((o.basket || []).concat(codes))];
        localStorage.setItem(this.key, JSON.stringify(o));
        return `성취기준 ${codes.length}개를 나침반 바구니에 담았어요`;
      },
      pull() {
        let o = {}; try { o = JSON.parse(localStorage.getItem(this.key) || '{}') || {}; } catch (e) { }
        const codes = (o.basket || []).filter(c => MC.Curri.std(c)), out = [];
        if (codes.length) {
          const st = S(); st.basket = [...new Set((st.basket || []).concat(codes))];
          out.push(Lib.add({ type: 'stdset', title: `나침반 바구니 (${MC.fmtDate(today())})`, body: { codes }, stds: codes.slice(), src: 'compass', grade: '', sub: '' }));
        }
        (o.projects || []).forEach(p => {
          const title = p.title || p.name; if (!title || Lib.all().some(x => x.src === 'compass' && x.title === title)) return;
          const codes2 = (p.codes || p.stds || p.standards || []).filter(c => MC.Curri.std(c));
          out.push(Lib.add({ type: 'lesson', title, body: { text: STEP([p.goal, p.question, p.desc, p.summary].filter(Boolean).join('\n')) || JSON.stringify(p, null, 1).slice(0, 2000) }, stds: codes2, src: 'compass', tags: ['프로젝트'] }, { silent: true }));
        });
        State.save();
        return out;
      },
      tools: [{ label: '교육과정 바구니 보내기', run: () => MC.openApp('compass', { codes: S().basket || [] }) }]
    },
    classos: {
      name: 'CLASS·OS 교사 운영체제', icon: '🧠', color: '#0f172a', file: 'integrated/classos.html',
      desc: '교무 비서 · 세컨드 브레인 · 메일·공문 · 루틴 자동화 (데모 데이터로 시작)',
      takes: '학생 명단 · 오늘 출결 · 자료(세컨드 브레인 노트) · AI 설정', gives: '내가 쓴 노트 → 자료창고',
      send(w, ctx) {
        const st = S(), mapSt = { present: '출석', absent: '결석', late: '지각', early: '조퇴' };
        const data = {
          students: Class.students().map(s => ({ no: s.no, name: s.name, memo: s.memo || '' })),
          att: Object.fromEntries(Object.entries(st.att[today()] || {}).filter(([, v]) => v.st && v.st !== 'present').map(([sid, v]) => [Class.name(sid), { st: mapSt[v.st] || '출석', memo: v.memo || '' }])),
          notes: ctx.lib ? [{ mcid: ctx.lib.id, cat: CATMAP[ctx.lib.type] || 'etc', title: ctx.lib.title, body: Lib.toText(ctx.lib, 8000), tags: ['매직클래스'].concat(ctx.lib.tags || []).slice(0, 6) }] : [],
          ai: aiShare()
        };
        if (typeof w.eval !== 'function') return false;
        const r = w.eval(`(${CLASSOS_SYNC.toString()})(${JSON.stringify(data)})`);
        return r || false;
      },
      pull(w) {
        let notes = [];
        try { notes = w.eval('(S.notes||[]).filter(n=>n.user&&!n.mcid).map(n=>({id:n.id,cat:n.cat,title:n.title,body:n.body,tags:n.tags}))'); } catch (e) { }
        const have = new Set(Lib.all().filter(x => x.src === 'classos').map(x => x.cid));
        return notes.filter(n => !have.has(n.id)).map(n => Lib.add({ type: 'note', cid: n.id, title: n.title || '노트', body: { text: n.body || '' }, tags: (n.tags || []).slice(0, 5), src: 'classos' }, { silent: true }));
      },
      tools: [{ label: '우리 반 명단·출결 보내기', run: (w, f) => f.send({}) }, { label: '자료창고 자료를 노트로', pick: {} }]
    },
    magicclass: {
      name: '매직클래스', icon: '🪄', color: '#4f46e5', file: 'integrated/magicclass/index.html',
      desc: 'Magic TALK 실시간 소통·학생출제 퀴즈·게임 · Magic TOOL · 완전 학습 · 외부 자료 · 매직 점수 리포트·안내장 — 원래 매직클래스 그대로',
      takes: '학생·출결·제출물·과제·평가·상담·매직 점수 (자동으로 같은 학급) · 낱말 카드 → 완전 학습', gives: '모든 기록 자동 반영 · 완전 학습·매직톡 자료 → 자료창고',
      onload(w, ctx, api) { if (ctx.tab) MCO.go(w, ctx.tab, api); },
      send(w, ctx) {
        const x = ctx.lib; if (!x) return false;
        if (x.type !== 'words') return `'${x.title}'은 낱말 카드가 아니라서 완전 학습에 넣을 수 없어요`;
        const n = window.MagicSync ? MagicSync.pushWords(x) : 0;
        MCO.go(w, 'mastery');
        return `'${x.title}' ${n}개 낱말을 [완전 학습]에 넣었어요`;
      },
      pull() {
        if (!window.MagicSync) return [];
        MagicSync.run(); State.reload();
        const xs = Lib.all().filter(x => x.src === 'magicclass');
        if (!xs.length) { UI.toast('학급 기록은 이미 맞춰져 있어요. 완전 학습에 개념을 넣으면 자료창고로 와요'); return null; }
        return xs;
      },
      tools: [
        { label: 'Magic TALK', run: (w, api) => MCO.go(w, 'talk', api) },
        { label: '학생출제 퀴즈', run: (w, api) => MCO.go(w, 'quiz', api) },
        { label: '낱말 카드 → 완전 학습', pick: { type: 'words' } }
      ]
    },
    moverun: {
      name: '무브런 모션 아케이드', icon: '🕹️', color: '#f97316', file: 'integrated/moverun/index.html',
      desc: '웹캠으로 손가락·손모양·몸을 움직여 푸는 게임 7종 + 나만의 퀴즈 · 유튜브 댄스 따라하기',
      takes: '퀴즈 → 나만의 퀴즈 문제집 · OX 문항 → 몸으로 OX', gives: '학생별 기록 → 매직 점수 · 문항별 정답률',
      send(w, ctx) {
        const x = ctx.lib; if (!x) return false;
        const app = w.__app; if (!app || !app.content) return false;
        const set = MR.toSet(x);
        if (!set.questions.length) return `'${x.title}'에는 보낼 수 있는 문항(OX·2~4지선다)이 없어요`;
        const c = app.content;
        c.quizSets = [set].concat((c.quizSets || []).filter(s => s.id !== set.id)).slice(0, 60);
        const ox = set.questions.filter(q => q.type === 'ox').map(q => ({ q: q.q, a: q.answer === 0 ? 'O' : 'X', ex: q.ex }));
        if (ox.length) { const have = new Set(c.ox.map(o => o.q)); c.ox = ox.filter(o => !have.has(o.q)).concat(c.ox).slice(0, 300); }
        w.localStorage.setItem('ma.content', JSON.stringify(c));
        const card = w.document.querySelector('#cardMaker'); if (card) card.click();
        const st = S(); st.moverun = st.moverun || {}; st.moverun.sets = st.moverun.sets || {}; st.moverun.sets[set.id] = x.id; State.save(true);
        return `'${x.title}' ${set.questions.length}문항을 [나만의 퀴즈]에 넣었어요${set.skip ? ` (단답형 ${set.skip}문항 제외)` : ''}${ox.length ? ` · 몸으로 OX에도 ${ox.length}문항` : ''} — 문제집을 눌러 풀기 방식을 고르세요`;
      },
      pull(w) { MR.pull(w); return null; },
      tools: [
        { label: '자료창고 퀴즈 보내기', pick: { type: ['quiz', 'words'] } },
        { label: '플레이할 학생 고르기', run: (w, api) => MR.who(w, api) }
      ]
    },
    voicecanvas: {
      name: 'VoiceCanvas AI', icon: '🎙️', color: '#7c3aed', file: 'integrated/voicecanvas.html',
      desc: '글을 AI 음성·말하는 사진·아바타 영상으로 · 내 목소리(GPT-SoVITS) 연결',
      takes: '글·대본·받아쓰기·듣기평가 원고', gives: '-',
      before(ctx) {
        const text = ctx.text || (ctx.lib && (ctx.lib.type === 'quiz' || ctx.lib.type === 'words' ? Lib.Export.voiceScript(ctx.lib) : Lib.toText(ctx.lib)));
        if (!text) return '';
        localStorage.setItem('magicclass-plus:voice-handoff', JSON.stringify({ text, page: ctx.page || 'quick', ts: Date.now() }));
        return '글을 넘겼어요 — 입력 칸에 들어가 있어요';
      },
      hash: ctx => '#' + (ctx.page || 'quick'),
      tools: [{ label: '자료창고 글 보내기', pick: {}, reopen: true }]
    }
  };
  const CATMAP = { quiz: 'eval', lesson: 'lesson', topics: 'lesson', prompt: 'lesson', words: 'lesson', text: 'lesson', note: 'etc', table: 'etc', stdset: 'lesson' };
  function aiShare() {
    const c = MC.AI.cfg(); if (!MC.AI.ready() || c.shareOthers === false) return null;
    const p = { gemini: 'gemini', openai: 'openai', claude: 'anthropic', custom: 'custom' }[c.provider];
    return { p, key: c.keys[c.provider], model: c.provider === 'claude' ? 'claude-sonnet-5-5' : (c.model || ''), base: c.base || '' };
  }
  /* CLASS·OS 안에서 실행되는 함수 (iframe의 전역 S·save·Secrets 사용) */
  function CLASSOS_SYNC(d) {
    try {
      const done = [];
      if (d.students && d.students.length) {
        const old = S.students;
        S.students = d.students.map(s => { const o = old.find(x => x.name === s.name) || {}; return { id: o.id || 'mc' + s.no, no: s.no, name: s.name, parent: o.parent || '', tags: o.tags || [], note: s.memo || o.note || '' }; });
        S.students.forEach(s => { S.scores[s.id] = S.scores[s.id] || {}; });
        if (Array.isArray(S.seats)) S.seats = S.students.map(s => s.id);
        const k = typeof dkey === 'function' ? dkey(new Date()) : new Date().toISOString().slice(0, 10);
        S.att[k] = {};
        Object.entries(d.att || {}).forEach(([name, v]) => { const s = S.students.find(x => x.name === name); if (s) S.att[k][s.id] = v; });
        done.push(`학생 ${S.students.length}명`);
      }
      (d.notes || []).forEach(n => {
        const ex = S.notes.find(x => x.mcid === n.mcid);
        const v = { cat: n.cat, title: n.title, body: n.body, tags: n.tags, updated: typeof stamp === 'function' ? stamp() : new Date().toLocaleString(), user: true, mcid: n.mcid };
        if (ex) Object.assign(ex, v); else S.notes.unshift(Object.assign({ id: 'mc' + n.mcid }, v));
        done.push(`노트 '${n.title}'`);
      });
      if (d.ai && d.ai.key && typeof Secrets !== 'undefined') {
        Secrets.set('ai.' + d.ai.p, d.ai.key); S.ai.provider = d.ai.p; S.ai.cfg[d.ai.p] = Object.assign(S.ai.cfg[d.ai.p] || {}, d.ai.model ? { model: d.ai.model } : {}, d.ai.base ? { base: d.ai.base } : {});
        done.push('AI 연결');
      }
      save();
      return done.length ? done.join(' · ') + ' 반영했어요' : '';
    } catch (e) { console.error(e); return ''; }
  }

  /* ---------- 내 PC에서 실행하는 프로그램 ---------- */
  const LOCAL = {
    sorilab: { name: '소리랩 (AI 작곡)', icon: '🎵', color: '#f97316', url: 'http://localhost:8000', folder: 'local/sorilab', run: 'start.bat (시험: start_test_mode.bat)', need: 'Python 3.12 · NVIDIA 그래픽카드(8GB 이상) · 처음 설치 20~60분', desc: '가사·설명으로 보컬이 들어간 노래 만들기 (ACE-Step 1.5)', takes: '노래 가사' },
    geulsup: { name: '글숲 서버 (학생 계정 글쓰기)', icon: '🌲', color: '#16a34a', url: 'http://localhost:3000', folder: 'local/geulsup', run: 'start-windows.bat / start-mac.command', need: 'Node.js 18 이상', desc: '학생이 각자 기기에서 로그인해 쓰는 글쓰기 수업 서버 · 같은 와이파이에서 접속', takes: '글감' },
    sovits: { name: 'VoiceCanvas 내 목소리', icon: '🗣️', color: '#7c3aed', url: 'http://127.0.0.1:9881', folder: 'local/voicecanvas-voice', run: 'start-voicecanvas.bat (GPT-SoVITS 폴더 안에서)', need: 'GPT-SoVITS 통합 패키지 · NVIDIA 그래픽카드', desc: '선생님 목소리 30초로 VoiceCanvas가 내 목소리로 읽어 줘요', takes: '-', ext: 'https://github.com/RVC-Boss/GPT-SoVITS' }
  };
  const ping = url => new Promise(res => { const c = new AbortController(); const t = setTimeout(() => { c.abort(); res(false); }, 1500); fetch(url, { mode: 'no-cors', signal: c.signal }).then(() => { clearTimeout(t); res(true); }).catch(() => { clearTimeout(t); res(false); }); });

  /* ---------- 열기 ---------- */
  let pendingCtx = null;
  MC.openApp = function (id, ctx) {
    ctx = ctx || {};
    if (INTEG[id]) { pendingCtx = { id, ctx }; return MC.go('open-' + id); }
    if (LOCAL[id]) return localDialog(id, ctx);
    if (id === 'voicecanvas') return MC.go('open-voicecanvas');
    MC.launchApp(id, ctx);
  };
  /* 기존 VoiceCanvas 실행도 화면 안에서 열리게 */
  const launch0 = MC.launchApp;
  MC.launchApp = function (id, ctx) { if (id === 'voicecanvas') return MC.openApp('voicecanvas', ctx || {}); return launch0(id, ctx); };

  views.open = {
    title: p => (INTEG[p] || {}).name || '프로그램',
    sub: p => (INTEG[p] || {}).desc || '',
    nav: 'apps', back: () => 'apps',
    render(root, id, actions) {
      const f = INTEG[id]; if (!f) { root.innerHTML = '<div class="card empty">프로그램을 찾을 수 없어요.</div>'; return; }
      let ctx = pendingCtx && pendingCtx.id === id ? pendingCtx.ctx : null; pendingCtx = null;
      if (!ctx) { // CLASS·OS 창에서 열 때: 주소로 넘어온 자료 (?for=chroma&lib=…)
        const q = new URLSearchParams(location.search); ctx = {};
        if (q.get('for') === id) { if (q.get('lib')) ctx.lib = Lib.get(q.get('lib')); if (q.get('tab')) ctx.tab = q.get('tab'); if (q.get('codes')) ctx.codes = q.get('codes').split(','); ['lib', 'tab', 'codes'].forEach(k => q.delete(k)); history.replaceState(null, '', location.pathname + '?' + q.toString() + location.hash); }
      }
      document.body.classList.add('framed');
      let msg = ''; try { msg = f.before ? f.before(ctx) : ''; } catch (e) { console.error(e); }
      actions.innerHTML = `${(f.tools || []).map((t, i) => `<button class="btn sm ghost" data-t="${i}">${icon('upload')}${esc(t.label)}</button>`).join('')}${f.pull ? `<button class="btn sm mint" id="f-pull">${icon('download')}결과 가져오기</button>` : ''}<button class="btn sm ghost" id="f-new" title="새 창으로">${icon('ext')}</button>`;
      root.innerHTML = `<div class="frame-wrap"><div class="frame-note" id="fnote" hidden></div><iframe id="ifr" src="${esc(f.file + (f.hash ? f.hash(ctx) : ''))}" title="${esc(f.name)}" allow="camera; microphone; fullscreen; clipboard-read; clipboard-write; display-capture; autoplay"></iframe></div>`;
      const ifr = root.querySelector('#ifr'), note = root.querySelector('#fnote');
      const say = (t, cls) => { if (!t) return; note.hidden = false; note.className = 'frame-note ' + (cls || ''); note.innerHTML = `${esc(t)}<button class="icon-btn" aria-label="닫기">${icon('x')}</button>`; note.querySelector('button').onclick = () => note.hidden = true; clearTimeout(say.t); say.t = setTimeout(() => note.hidden = true, 6000); };
      const api = { say, id, get win() { return ifr.contentWindow; }, send(c) { try { const r = f.send && f.send(ifr.contentWindow, c); if (r) say('✓ ' + r); else if (r === false) say('이 프로그램이 아직 준비되지 않았어요. 잠시 뒤 다시 눌러 주세요.', 'warn'); } catch (e) { say('보내지 못했어요: ' + e.message, 'warn'); } } };
      MC.frameApi = api;
      ifr.addEventListener('load', () => { if (msg) say('✓ ' + msg); if (f.onload) f.onload(ifr.contentWindow, ctx, api); if (MC.QBank) setTimeout(() => MC.QBank.flush(id, ifr.contentWindow, api), 900); if (f.send && (ctx.lib || id === 'classos')) setTimeout(() => api.send(ctx), 700); }, { once: true });
      actions.onclick = async e => {
        const t = e.target.closest('[data-t]');
        if (t) {
          const tool = f.tools[+t.dataset.t];
          if (tool.run) return tool.run(ifr.contentWindow, api);
          const ids = await MC.pickLib([], Object.assign({ single: true }, tool.pick)); if (!ids || !ids[0]) return;
          const x = Lib.get(ids[0]);
          if (tool.reopen) { pendingCtx = { id, ctx: { lib: x } }; return MC.refresh(); }
          api.send({ lib: x }); Lib.use(x, id); return;
        }
        if (e.target.closest('#f-pull')) { const out = f.pull(ifr.contentWindow); if (out === null) return; if (!out || !out.length) return UI.toast('새로 가져올 결과가 없어요'); if (!out.length) return UI.toast('새로 가져올 결과가 없어요'); Sound.play('pop'); UI.modal({ title: `${out.length}개를 자료창고에 담았어요`, body: `<div class="col">${out.map(x => `<a class="rel" href="#lib-${x.id}"><span>${Lib.TYPES[x.type].icon}</span><span class="grow"><b>${esc(x.title)}</b></span></a>`).join('')}</div>`, buttons: [{ label: '확인' }] }); return; }
        if (e.target.closest('#f-new')) window.open(f.file, '_blank');
      };
      Class.log('app', `${f.name} 열기`); State.save(true);
      return () => document.body.classList.remove('framed');
    }
  };

  function localDialog(id, ctx) {
    const a = LOCAL[id];
    const body = UI.el(`<div class="col"><div class="row"><span class="lstat" id="ls">확인 중…</span><span class="grow small muted">${esc(a.url)}</span></div>
      <div class="local-how"><b>처음 한 번 준비</b><ol><li>매직클래스 폴더의 <code>${esc(a.folder)}</code> 폴더를 내 PC에 복사해요.${a.ext ? ` (<a href="${a.ext}" target="_blank" rel="noopener">GPT-SoVITS 받기</a>)` : ''}</li><li>필요한 것: ${esc(a.need)}</li><li><code>${esc(a.run)}</code>를 더블클릭해서 켜요.</li></ol><span class="small muted">켜 둔 상태에서 이 창의 [열기]를 누르면 돼요. 자세한 설명은 폴더 안 README에 있어요.</span></div>
      ${ctx.lib ? `<p class="small" style="margin:0">'${esc(ctx.lib.title)}' 내용을 복사해 두었어요. 프로그램에서 붙여넣기 하세요.</p>` : ''}</div>`);
    if (ctx.lib) UI.copy(Lib.toText(ctx.lib), '내용을 복사했어요');
    ping(a.url).then(ok => { const s = body.querySelector('#ls'); s.textContent = ok ? '🟢 켜져 있어요' : '⚪ 꺼져 있어요'; s.className = 'lstat ' + (ok ? 'on' : ''); });
    UI.modal({ title: `${a.icon} ${a.name}`, sub: a.desc, body, wide: true, buttons: [{ label: '닫기', cls: 'ghost' }, { label: '열기', onClick: () => { window.open(a.url, '_blank'); Class.log('app', `${a.name} 열기`); } }] });
  }

  /** AI 연결을 CLASS·OS에도 (같은 브라우저 안에서만) */
  MC.syncCompanions = function () {
    const ai = aiShare(); if (!ai) return;
    try {
      const s = JSON.parse(localStorage.getItem('classos.secrets.v1') || '{}') || {};
      s['ai.' + ai.p] = ai.key; localStorage.setItem('classos.secrets.v1', JSON.stringify(s));
      const t = JSON.parse(localStorage.getItem('classos.teacher.v1') || 'null');
      if (t && t.ai) { t.ai.provider = ai.p; t.ai.cfg = t.ai.cfg || {}; t.ai.cfg[ai.p] = Object.assign(t.ai.cfg[ai.p] || {}, ai.model ? { model: ai.model } : {}, ai.base ? { base: ai.base } : {}); localStorage.setItem('classos.teacher.v1', JSON.stringify(t)); }
    } catch (e) { }
  };

  /* ---------- 모든 프로그램 화면 ---------- */
  /* 매직클래스(원본) 기능을 왼쪽 메뉴에서 바로: #mc-talk, #mc-quiz … */
  views.mc = {
    title: p => ((MCO.TABS[p] || [])[1] || '매직클래스').replace(/^\S+\s/, ''),
    sub: p => (MCO.TABS[p] || [])[2] || '',
    nav: p => 'mc-' + p, back: () => '',
    render(root, p) {
      const tab = MCO.TABS[p] ? p : 'students', url = 'integrated/magicclass/index.html#' + tab;
      let os = null; try { os = window.parent !== window && window.parent.OS ? window.parent.OS : null; } catch (e) { }
      const go = () => { if (os) os.open('magic', { tab }); else window.open(url, 'magicclass'); };
      root.innerHTML = `<section class="card mc-hand"><div class="mc-hand-ic">🪄</div><h2>매직클래스 원래 화면으로 열었어요</h2><p class="muted">매직클래스는 원래 메뉴와 화면 그대로 ${os ? 'CLASS·OS의 <b>매직클래스 창</b>' : '<b>새 탭</b>'}에서 열려요. 학생·출결·과제·점수·상담은 수업 플러스와 자동으로 같은 학급이에요.</p><button class="btn lg" id="mc-go" style="background:#4f46e5">${icon('ext')}매직클래스 ${esc((MCO.TABS[tab] || [])[0] || '')} 열기</button></section>`;
      root.querySelector('#mc-go').onclick = go;
      go();
    }
  };

  views.apps = {
    title: '모든 프로그램',
    sub: '매직클래스 안에서 열리는 프로그램은 자료를 바로 주고받아요. 웹 프로그램은 명단·주제를 넘겨 주고, 결과는 점수로 돌아와요.',
    render(root, _, actions) {
      actions.innerHTML = `<button class="btn sm ghost" id="ap-add">${icon('plus')}웹 프로그램 추가</button>`;
      actions.querySelector('#ap-add').onclick = () => MC.appDialog(null, () => MC.refresh());
      const st = S(), web = st.apps.filter(a => a.id !== 'voicecanvas');
      root.innerHTML = `<h2 class="sec-h">${icon('spark')}함께 들어 있음 <span class="small muted">매직클래스 안에서 열리고, 자료창고와 바로 주고받아요</span></h2>
        <div class="app-grid">${Object.entries(INTEG).map(([k, a]) => `<button class="app-card" data-i="${k}" style="--c:${a.color}"><span class="ic">${a.icon}</span><b>${esc(a.name)}</b><small>${esc(a.desc)}</small><span class="io"><span>받는 것: ${esc(a.takes)}</span>${a.gives !== '-' ? `<span>가져오는 것: ${esc(a.gives)}</span>` : ''}</span></button>`).join('')}</div>
        <h2 class="sec-h">${icon('ext')}웹 프로그램 <span class="small muted">새 창으로 열려요 · 돌아오면 활동 점수를 줄 수 있어요</span></h2>
        <div class="app-grid">${web.map(a => `<div class="app-card web" style="--c:${a.color}"><div class="row"><span class="ic">${esc(a.icon)}</span><span class="grow"></span><button class="icon-btn" data-edit="${a.id}" aria-label="편집">${icon('edit')}</button></div><b>${esc(a.name)}</b><small>${esc(a.desc)}</small>${a.tags ? `<span class="small muted">${esc(a.tags)}</span>` : ''}<button class="btn sm" data-open="${a.id}" style="background:${a.color};margin-top:auto">${icon('ext')}열기</button></div>`).join('')}</div>
        <h2 class="sec-h">${icon('screen')}내 PC에서 실행 <span class="small muted">그래픽카드·서버가 필요한 프로그램 — 켜 두면 바로 연결돼요</span></h2>
        <div class="app-grid">${Object.entries(LOCAL).map(([k, a]) => `<button class="app-card local" data-l="${k}" style="--c:${a.color}"><div class="row"><span class="ic">${a.icon}</span><span class="grow"></span><span class="lstat" data-ping="${k}">…</span></div><b>${esc(a.name)}</b><small>${esc(a.desc)}</small><span class="io"><span>${esc(a.need)}</span></span></button>`).join('')}</div>`;
      root.querySelectorAll('[data-ping]').forEach(el => ping(LOCAL[el.dataset.ping].url).then(ok => { el.textContent = ok ? '🟢 켜짐' : '⚪ 꺼짐'; el.classList.toggle('on', ok); }));
      root.onclick = e => {
        const i = e.target.closest('[data-i]'); if (i) return MC.openApp(i.dataset.i, {});
        const l = e.target.closest('[data-l]'); if (l) return MC.openApp(l.dataset.l, {});
        const o = e.target.closest('[data-open]'); if (o) return MC.launchApp(o.dataset.open, {});
        const ed = e.target.closest('[data-edit]'); if (ed) MC.appDialog(S().apps.find(a => a.id === ed.dataset.edit), () => MC.refresh());
      };
    }
  };
  MC.INTEG = INTEG; MC.LOCAL = LOCAL;
})();
