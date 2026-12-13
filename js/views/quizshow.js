/* 퀴즈쇼 — 자료창고의 퀴즈를 큰 화면에서 한 문제씩 (모둠 점수판·타이머·정답 공개)
   낱말 카드 넘기기 · 학생 키오스크 퀴즈 풀기(결과 → 자료창고 분석) */
(function () {
  'use strict';
  const { icon, esc, UI, S, State, Class, uid, views, Sound, Confetti } = MC;
  const Lib = MC.Lib;
  const MK = '①②③④⑤⑥';

  views.quizshow = {
    title: p => { const x = Lib.get((p || '').split('~')[0]); return x ? x.title : '퀴즈쇼'; },
    sub: p => (p || '').includes('~cards') ? '낱말 카드 — 클릭·스페이스로 뒤집고 ←→로 넘겨요' : '스페이스: 정답 보기 · → 다음 · ← 이전 · 숫자키로 모둠 점수',
    nav: 'lib', back: p => p ? 'lib-' + p.split('~')[0] : 'lib',
    render(root, param, actions) {
      const [id, mode] = (param || '').split('~');
      const x = Lib.get(id);
      if (!x) {
        const qs = Lib.all().filter(y => y.type === 'quiz' || y.type === 'words');
        root.innerHTML = qs.length ? `<div class="lgrid">${qs.map(MC.libCard).join('')}</div>` : '<div class="card empty">퀴즈나 낱말 카드를 먼저 만들어 주세요.</div>';
        root.onclick = e => { const c = e.target.closest('[data-lib]'); if (c) MC.go('quizshow-' + c.dataset.lib + (Lib.get(c.dataset.lib).type === 'words' ? '~cards' : '')); };
        return;
      }
      actions.innerHTML = `<button class="btn sm ghost" id="qs-big">${icon('screen')}큰 화면</button>`;
      actions.querySelector('#qs-big').onclick = () => MC.present(true);
      Lib.use(x, mode === 'cards' ? 'cards' : 'show');
      return mode === 'cards' || x.type === 'words' ? cards(root, x) : show(root, x);
    }
  };

  function show(root, x) {
    const items = x.body.items.slice();
    const st = S();
    const groups = (st.groups && st.groups.list && st.groups.list.length) ? st.groups.list.map((m, i) => ({ name: `${i + 1}모둠`, sids: m, score: 0 })) : [1, 2, 3, 4].map(i => ({ name: `${i}모둠`, sids: [], score: 0 }));
    let i = 0, open = false, sec = 20, left = 0, tmr = null, order = items.map((_, k) => k);
    root.innerHTML = `<div class="qshow"><div class="qs-top"><span class="pill gray" id="qs-n"></span><span class="grow"></span><div id="qs-sec"></div><button class="btn sm ghost" id="qs-shuf">${icon('shuffle')}섞기</button></div>
      <div class="qs-stage" id="stage"></div>
      <div class="qs-ctrl"><button class="btn ghost lg" id="prev">${icon('back')}</button><button class="btn lg" id="tm">${icon('timer')}<span id="tml">타이머</span></button><button class="btn gold lg" id="reveal">정답 보기</button><button class="btn ghost lg" id="nextb">다음 →</button></div>
      <div class="qs-teams" id="teams"></div></div>`;
    root.querySelector('#qs-sec').appendChild(UI.seg([{ value: 10, label: '10초' }, { value: 20, label: '20초' }, { value: 30, label: '30초' }, { value: 60, label: '1분' }], sec, v => sec = +v));
    const stage = root.querySelector('#stage');
    function draw() {
      const q = items[order[i]];
      stopT();
      root.querySelector('#qs-n').textContent = `${i + 1} / ${items.length}`;
      if (!q) { stage.innerHTML = '<div class="qs-q">문항이 없어요</div>'; return; }
      stage.innerHTML = `<div class="qs-kind">${q.kind === 'mc' ? '객관식' : q.kind === 'ox' ? 'O · X' : '단답형'}</div><div class="qs-q">${esc(q.q)}</div>
        ${q.kind === 'mc' ? `<div class="qs-ch">${q.ch.map((c, k) => `<div class="qs-c ${open && k === q.a ? 'ok' : open ? 'dim' : ''}"><b>${MK[k]}</b>${esc(c)}</div>`).join('')}</div>`
          : q.kind === 'ox' ? `<div class="qs-ox"><div class="${open && q.a === 'O' ? 'ok' : open ? 'dim' : ''}">O</div><div class="${open && q.a === 'X' ? 'ok' : open ? 'dim' : ''}">X</div></div>`
          : `<div class="qs-short">${open ? esc(q.a) : '?'}</div>`}
        ${open && q.ex ? `<div class="qs-ex">💡 ${esc(q.ex)}</div>` : ''}`;
      root.querySelector('#reveal').textContent = open ? '정답 숨기기' : '정답 보기';
      drawTeams();
    }
    function drawTeams() {
      root.querySelector('#teams').innerHTML = groups.map((g, k) => `<div class="qs-team"><b>${esc(g.name)}</b><span class="sc">${g.score}</span><div class="row"><button class="icon-btn" data-m="${k}">${icon('minus')}</button><button class="btn sm mint" data-p="${k}">+1</button></div></div>`).join('') + `<button class="btn sm ghost" id="qs-end">${icon('crown')}끝내고 점수 주기</button>`;
    }
    const stopT = () => { clearInterval(tmr); tmr = null; root.querySelector('#tml').textContent = '타이머'; root.querySelector('#tm').classList.remove('coral'); };
    const startT = () => { if (tmr) return stopT(); left = sec; const l = root.querySelector('#tml'); l.textContent = left + '초'; tmr = setInterval(() => { left--; l.textContent = left + '초'; if (left <= 3 && left > 0) Sound.play('click'); if (left <= 0) { stopT(); Sound.play('alarm'); open = true; draw(); } }, 1000); root.querySelector('#tm').classList.add('coral'); };
    const nav = d => { i = MC.clamp(i + d, 0, items.length - 1); open = false; draw(); };
    root.querySelector('#prev').onclick = () => nav(-1);
    root.querySelector('#nextb').onclick = () => { if (i === items.length - 1) return finish(); nav(1); };
    root.querySelector('#reveal').onclick = () => { open = !open; if (open) Sound.play('dingdong'); draw(); };
    root.querySelector('#tm').onclick = startT;
    root.querySelector('#qs-shuf').onclick = () => { order = MC.shuffle(order); i = 0; open = false; draw(); UI.toast('문제 순서를 섞었어요'); };
    root.querySelector('#teams').onclick = e => { const p = e.target.closest('[data-p]'), m = e.target.closest('[data-m]'); if (p) { groups[+p.dataset.p].score++; Sound.play('coin'); } if (m) groups[+m.dataset.m].score = Math.max(0, groups[+m.dataset.m].score - 1); if (e.target.closest('#qs-end')) return finish(); drawTeams(); };
    async function finish() {
      stopT();
      const best = Math.max(...groups.map(g => g.score));
      if (best <= 0) return UI.toast('마지막 문제예요');
      const win = groups.filter(g => g.score === best);
      Confetti.burst(); Sound.play('tada');
      const sids = win.flatMap(g => g.sids);
      UI.reveal('퀴즈쇼 우승', win.map(g => g.name).join(', '), { sub: `${best}점`, actions: sids.length ? [{ label: '우승 모둠 +2점', icon: 'star', cls: 'gold', onClick: () => { Class.award(sids, 2, `퀴즈쇼 '${x.title}' 우승`, 'quiz'); UI.toast('우승 모둠에 2점씩 줬어요'); } }] : [] });
      Class.log('lib', `퀴즈쇼 '${x.title}' — ${win.map(g => g.name).join(', ')} 우승`); State.save(true);
    }
    const key = e => {
      if (!MC.hotkeyOk(e)) return;
      if (e.key === ' ') { e.preventDefault(); root.querySelector('#reveal').click(); }
      else if (e.key === 'ArrowRight') nav(1); else if (e.key === 'ArrowLeft') nav(-1);
      else if (e.key === 't' || e.key === 'T') startT();
      else if (/^[1-9]$/.test(e.key) && groups[+e.key - 1]) { groups[+e.key - 1].score++; Sound.play('coin'); drawTeams(); }
    };
    document.addEventListener('keydown', key);
    draw();
    return () => { stopT(); document.removeEventListener('keydown', key); };
  }

  function cards(root, x) {
    const its = x.type === 'words' ? x.body.items.map(w => ({ f: w.t, b: w.d })) : x.body.items.map(q => ({ f: q.q, b: Lib.answerText(q) }));
    let order = its.map((_, k) => k), i = 0, flip = false, rev = false;
    root.innerHTML = `<div class="qshow"><div class="qs-top"><span class="pill gray" id="cn"></span><span class="grow"></span><button class="btn sm ghost" id="c-rev">${icon('undo')}뜻 먼저</button><button class="btn sm ghost" id="c-shuf">${icon('shuffle')}섞기</button></div>
      <div class="fcard" id="fc"><div class="fc-in"><div class="fc-f"></div><div class="fc-b"></div></div></div>
      <div class="qs-ctrl"><button class="btn ghost lg" id="cp">${icon('back')}</button><button class="btn lg" id="cf">뒤집기</button><button class="btn ghost lg" id="cx">다음 →</button></div></div>`;
    const fc = root.querySelector('#fc');
    const draw = () => { const c = its[order[i]]; if (!c) return; fc.classList.toggle('flip', flip); fc.querySelector('.fc-f').textContent = rev ? c.b : c.f; fc.querySelector('.fc-b').textContent = rev ? c.f : c.b; root.querySelector('#cn').textContent = `${i + 1} / ${its.length}`; };
    const nav = d => { i = (i + d + its.length) % its.length; flip = false; draw(); };
    fc.onclick = root.querySelector('#cf').onclick = () => { flip = !flip; draw(); };
    root.querySelector('#cp').onclick = () => nav(-1); root.querySelector('#cx').onclick = () => nav(1);
    root.querySelector('#c-shuf').onclick = () => { order = MC.shuffle(order); i = 0; flip = false; draw(); };
    root.querySelector('#c-rev').onclick = () => { rev = !rev; flip = false; draw(); };
    const key = e => { if (!MC.hotkeyOk(e)) return; if (e.key === ' ') { e.preventDefault(); flip = !flip; draw(); } else if (e.key === 'ArrowRight') nav(1); else if (e.key === 'ArrowLeft') nav(-1); };
    document.addEventListener('keydown', key); draw();
    return () => document.removeEventListener('keydown', key);
  }

  /* ---------- 학생 키오스크: 퀴즈 풀기 ---------- */
  MC.quizKiosk = function (sid, host, done) {
    const st = S(); const kq = (st.kq || []).filter(k => k.on && Lib.get(k.lib));
    if (!kq.length) { host.innerHTML = '<div class="k-empty">지금 풀 퀴즈가 없어요 ❓</div>'; return; }
    const res = l => (st.quizRes || []).filter(r => r.lib === l && r.sid === sid);
    host.innerHTML = `<div class="k-list">${kq.map(k => { const x = Lib.get(k.lib), r = res(k.lib), best = r.length ? Math.max(...r.map(y => y.score)) : null; const lock = r.length && !k.retry; return `<button class="k-item" data-kq="${k.id}" ${lock ? 'disabled' : ''}><span class="k-ic">❓</span><span class="grow"><b>${esc(x.title)}</b><small>${x.body.items.length}문항${k.pt ? ` · 맞힌 문제마다 ${k.pt}점` : ''}</small></span>${best != null ? `<span class="pill mint">${best}/${x.body.items.length}</span>` : '<span class="pill grape">새 퀴즈</span>'}</button>`; }).join('')}</div>`;
    host.onclick = e => { const b = e.target.closest("[data-kq]"); if (b && !b.disabled) play(kq.find(k => k.id === b.dataset.kq)); };
    function play(k) {
      const x = Lib.get(k.lib), its = x.body.items, ans = [], ok = [];
      let i = 0;
      const step = () => {
        const q = its[i];
        host.innerHTML = `<div class="k-quiz"><div class="k-prog"><i style="width:${i / its.length * 100}%"></i></div><div class="small muted">${i + 1} / ${its.length}</div><div class="k-q">${esc(q.q)}</div>
          ${q.kind === 'mc' ? `<div class="k-ch">${q.ch.map((c, j) => `<button data-v="${j}"><b>${MK[j]}</b>${esc(c)}</button>`).join('')}</div>` : q.kind === 'ox' ? `<div class="k-ch ox"><button data-v="O">O</button><button data-v="X">X</button></div>` : `<div class="row"><input class="input k-in" id="ki" placeholder="정답을 써요" autocomplete="off"><button class="btn lg" id="kok">확인</button></div>`}</div>`;
        const answer = v => {
          const right = q.kind === 'mc' ? +v === q.a : q.kind === 'ox' ? v === q.a : norm(v) === norm(q.a) || String(q.a).split(/[,/|]/).some(a => norm(a) === norm(v));
          ans[i] = v; ok[i] = right;
          Sound.play(right ? 'coin' : 'boing');
          host.querySelector('.k-quiz').insertAdjacentHTML('beforeend', `<div class="k-res ${right ? 'ok' : 'no'}">${right ? '⭕ 정답!' : `❌ 정답은 ${esc(Lib.answerText(q))}`}${q.ex ? `<small>${esc(q.ex)}</small>` : ''}<button class="btn lg" id="kn">${i < its.length - 1 ? '다음 문제' : '결과 보기'}</button></div>`);
          host.querySelectorAll('[data-v],#kok,#ki').forEach(b => b.disabled = true);
          host.querySelector('#kn').onclick = () => { i++; i < its.length ? step() : end(); };
        };
        host.querySelectorAll('[data-v]').forEach(b => b.onclick = () => answer(b.dataset.v));
        const ki = host.querySelector('#ki'); if (ki) { ki.focus(); host.querySelector('#kok').onclick = () => ki.value.trim() && answer(ki.value.trim()); ki.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing && ki.value.trim()) answer(ki.value.trim()); }; }
      };
      const end = () => {
        const score = ok.filter(Boolean).length, prev = res(x.id), prevBest = prev.length ? Math.max(...prev.map(r => r.score)) : 0;
        st.quizRes = st.quizRes || []; st.quizRes.push({ id: uid(), lib: x.id, sid, score, total: its.length, ans, ok, ts: Date.now() });
        const gain = k.pt ? Math.max(0, score - prevBest) * k.pt : 0;
        if (gain) Class.award(sid, gain, `퀴즈 '${x.title}' ${score}/${its.length}`, 'quiz');
        State.save();
        if (score === its.length) Confetti.burst();
        host.innerHTML = `<div class="k-fb"><div class="k-big">${score === its.length ? '🏆 만점!' : score >= its.length * 0.7 ? '🎉 잘했어요!' : '👍 수고했어요!'}</div><div class="k-score">${score}<small>/${its.length}</small></div>${gain ? `<p>매직 점수 +${gain}</p>` : ''}<button class="btn lg" id="kx">다 했어요</button></div>`;
        host.querySelector('#kx').onclick = () => done('');
      };
      step();
    }
  };
  const norm = s => String(s == null ? '' : s).replace(/[\s.·,'"]/g, '').toLowerCase();
})();
