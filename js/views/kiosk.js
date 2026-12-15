/* 학생 키오스크 — 교실 공용 태블릿. 마음일기 / 과제 자가 체크 / 내 점수·쿠폰 / 선생님 답장 */
(function () {
  const { icon, esc, UI, S, State, Class, today, fmtDate, uid, moodOf, Sound, Confetti, views } = MC;
  const SELF = [['A', '◎', '매우 잘했어요'], ['B', '○', '잘했어요'], ['C', '△', '더 연습할래요'], ['-', '−', '아직 안 했어요']];

  views.kiosk = {
    title: '학생 키오스크', nav: 'kiosk',
    render(root) {
      let sid = null, idle = 0;
      const resetIdle = () => { clearTimeout(idle); if (sid) idle = setTimeout(() => { sid = null; draw(); }, 90000); };
      root.innerHTML = `<div class="kiosk" id="k"></div>`;
      const k = root.querySelector('#k');
      const head = (title, back) => `<div class="row" style="margin-bottom:18px">${back ? `<button class="btn ghost" data-k="home">${icon('back')}처음으로</button>` : ''}<span class="grow"></span><span class="muted small">${esc(S().cls.name)} · ${fmtDate(today(), true)}</span><button class="icon-btn" data-k="exit" title="선생님 화면으로">${icon('lock')}</button></div><h2 style="font-size:clamp(26px,4vw,36px);margin:0 0 18px;letter-spacing:-.02em">${title}</h2>`;
      function draw(screen) {
        resetIdle();
        if (!sid) {
          const kids = Class.present();
          k.innerHTML = head('반가워요! 나는 누구인가요?') + `<div class="who">${kids.map(s => `<button data-s="${s.id}" class="${Class.diaryOf(s.id, today()) ? 'done' : ''}">${MC.Char ? MC.Char.svgOf(s.id, 30) : ''}${s.no}. ${esc(s.name)}${Class.diaryOf(s.id, today()) ? ' ✓' : ''}</button>`).join('')}</div><p class="muted small" style="margin-top:16px">✓ 표시는 오늘 마음일기를 쓴 친구예요. 1분 30초 동안 아무것도 안 하면 처음 화면으로 돌아가요.</p>`;
          return;
        }
        const s = Class.byId(sid), lv = Class.level(sid), st = S();
        if (screen === 'char' && MC.Char) {
          k.innerHTML = head(`🎨 ${esc(s.name)}, 나만의 캐릭터를 만들어요`, true) + '<div class="card" id="cs"></div>';
          MC.Char.editor(k.querySelector('#cs'), sid, { kid: true, onSave: () => done('내 캐릭터 완성! 모든 프로그램에서 이 모습으로 만나요') });
          return;
        }
        if (screen === 'diary') {
          k.innerHTML = head(`${esc(s.name)}, 오늘 마음은 어때요?`, true) + '<div class="card" id="df"></div>';
          MC.diaryForm(k.querySelector('#df'), sid, isNew => { Confetti.burst(80); done(isNew && +st.settings.diaryPoint ? `마음일기 저장 완료! +${st.settings.diaryPoint}점` : '마음일기 저장 완료!'); });
          return;
        }
        if (screen === 'tasks') {
          const t = today(); const list = st.tasks.filter(x => x.due >= MC.addDays(t, -3) && x.due <= MC.addDays(t, 1)).sort((a, b) => a.due.localeCompare(b.due));
          k.innerHTML = head('📚 나의 과제 체크', true) + (list.length ? list.map(x => { const v = (st.taskSt[x.id] || {})[sid]; const sub = st.subjects.find(y => y.id === x.subj); return `<div class="card" style="margin-bottom:12px"><div class="small muted">${esc(sub ? sub.name : '')} · ${fmtDate(x.due)} 까지</div><b style="font-size:19px">${esc(x.title)}</b><div class="reason-grid" style="margin-top:10px" data-t="${x.id}">${SELF.map(o => `<button class="reason ${v === o[0] ? 'on' : ''}" data-v="${o[0]}" style="${v === o[0] ? 'border-color:var(--mint);background:var(--mint-soft)' : ''}"><span style="font-size:20px">${o[1]}</span>${o[2]}</button>`).join('')}</div></div>`; }).join('') + `<button class="btn lg mint" data-k="done" style="width:100%">${icon('check')}체크 끝!</button>` : '<div class="card empty">지금 체크할 과제가 없어요. 🎉</div>');
          return;
        }
        if (screen === 'quiz' || screen === 'write') {
          k.innerHTML = head(screen === 'quiz' ? '❓ 퀴즈 풀기' : '🌲 글쓰기 숲', true) + '<div id="kx"></div>';
          (screen === 'quiz' ? MC.quizKiosk : MC.writeKiosk)(sid, k.querySelector('#kx'), m => m ? done(m) : draw());
          return;
        }
        if (screen === 'shop') {
          const w = Class.wallet(sid);
          k.innerHTML = head(`🎁 쿠폰 교환 · 내 잔액 ${w}점`, true) + `<div class="shop">${st.shop.map(it => `<div class="item"><span class="ic">${esc(it.icon)}</span><b>${esc(it.name)}</b><span class="small muted">${esc(it.desc || '')}</span><div class="row" style="margin-top:auto"><span class="price grow">${it.cost}점</span><button class="btn sm gold" data-buy="${it.id}" ${w < it.cost ? 'disabled' : ''}>신청</button></div></div>`).join('')}</div><p class="muted small">신청하면 선생님이 확인한 뒤 쿠폰을 줘요.</p>`;
          return;
        }
        // 학생 홈
        const d = Class.diaryOf(sid, today());
        const unseen = st.diary.filter(x => x.sid === sid && x.reply && !x.seen);
        const myBuys = st.buys.filter(b => b.sid === sid && (b.status === 'pending' || (b.status === 'ok' && !b.used)));
        k.innerHTML = head(`${lv.icon} 안녕, ${esc(s.name)}!`, true) + `
          ${unseen.length ? `<div class="card" style="margin-bottom:14px;background:var(--mint-soft);border-color:transparent"><b>💌 선생님의 답장이 도착했어요</b>${unseen.map(x => `<div class="diary-entry" style="margin:10px 0 0"><div class="small muted">${fmtDate(x.date)}에 쓴 일기 ${moodOf(x.mood).e}</div><p style="font-size:17px;margin-top:4px">${esc(x.reply)}</p></div>`).join('')}</div>` : ''}
          ${st.settings.kioskShowPoints ? `<div class="card" style="margin-bottom:14px;display:flex;gap:16px;align-items:center;flex-wrap:wrap"><div class="av lg" style="width:72px;height:72px;font-size:40px">${lv.icon}</div><div class="grow"><b style="font-size:18px">${lv.name} 단계</b><div class="goal-bar" style="height:12px;margin:6px 0;max-width:360px"><i style="width:${lv.prog * 100}%"></i></div><span class="small muted">${lv.next ? `다음 단계까지 ${lv.next - lv.pos}점` : '최고 단계예요!'}</span></div><div style="text-align:right"><div class="num" style="font-size:36px;color:light-dark(#a87800,#ffcf3d)">${Class.earned(sid)}</div><span class="small muted">매직 점수 · 잔액 ${Class.wallet(sid)}</span></div></div>` : ''}
          <div class="groups-out" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">
            <button class="gbox" data-k="diary" style="border:0;cursor:pointer;padding:24px;text-align:left;background:${d ? 'var(--mint-soft)' : 'var(--grape-soft)'}"><div style="font-size:40px">${d ? moodOf(d.mood).e : '💭'}</div><b style="font-size:20px">마음일기 ${d ? '고치기' : '쓰기'}</b><div class="small muted">${d ? '오늘 이미 썼어요' : '오늘 내 마음을 기록해요'}</div></button>
            <button class="gbox" data-k="tasks" style="border:0;cursor:pointer;padding:24px;text-align:left;background:var(--blue-soft)"><div style="font-size:40px">📚</div><b style="font-size:20px">과제 체크</b><div class="small muted">스스로 평가해요</div></button>
            ${(st.kq || []).some(q => q.on && MC.Lib.get(q.lib)) ? `<button class="gbox" data-k="quiz" style="border:0;cursor:pointer;padding:24px;text-align:left;background:var(--blue-soft)"><div style="font-size:40px">❓</div><b style="font-size:20px">퀴즈 풀기</b><div class="small muted">${(st.kq || []).filter(q => q.on && MC.Lib.get(q.lib) && !(st.quizRes || []).some(r => r.lib === q.lib && r.sid === sid)).length || '모두 풀었어요 ·'} 새 퀴즈</div></button>` : ''}
            ${(st.wassign || []).some(a => a.on) ? `<button class="gbox" data-k="write" style="border:0;cursor:pointer;padding:24px;text-align:left;background:var(--mint-soft)"><div style="font-size:40px">🌲</div><b style="font-size:20px">글쓰기</b><div class="small muted">${(st.writings || []).some(w => w.sid === sid && w.status === 'returned') ? '고쳐 쓸 글이 있어요' : '오늘의 글감으로 써요'}</div></button>` : ''}
            ${MC.Char ? `<button class="gbox" data-k="char" style="border:0;cursor:pointer;padding:24px;text-align:left;background:var(--coral-soft)"><div>${MC.Char.svgOf(sid, 48)}</div><b style="font-size:20px">내 캐릭터</b><div class="small muted">꾸미면 모든 프로그램에 나와요</div></button>` : ''}
            <button class="gbox" data-k="shop" style="border:0;cursor:pointer;padding:24px;text-align:left;background:var(--gold-soft)"><div style="font-size:40px">🎁</div><b style="font-size:20px">쿠폰 교환</b><div class="small muted">${myBuys.length ? `내 쿠폰 ${myBuys.map(b => b.icon).join('')}` : '모은 점수로 신청해요'}</div></button>
          </div>
          <button class="btn lg ghost" data-k="next" style="width:100%;margin-top:16px">다 했어요! 다음 친구에게 넘기기 →</button>`;
        if (unseen.length) { unseen.forEach(x => x.seen = true); State.save(true); }
      }
      function done(msg) { Sound.play('tada'); k.innerHTML = `<div class="card" style="text-align:center;padding:48px 20px"><div style="font-size:72px">🌟</div><h2 style="font-size:28px">${esc(msg)}</h2><div class="row" style="justify-content:center;margin-top:16px"><button class="btn lg ghost" data-k="home2">더 할래요</button><button class="btn lg mint" data-k="next">다음 친구에게 넘기기 →</button></div></div>`; }
      k.addEventListener('click', async e => {
        resetIdle();
        const s = e.target.closest('[data-s]'); if (s) { sid = s.dataset.s; Sound.play('pop'); return draw(); }
        const b = e.target.closest('[data-k]');
        const by = e.target.closest('[data-buy]');
        if (by) { const it = S().shop.find(x => x.id === by.dataset.buy); if (Class.wallet(sid) < it.cost) return; S().buys.push({ id: uid(), sid, itemId: it.id, name: it.name, icon: it.icon, cost: it.cost, status: 'pending', used: false, ts: Date.now() }); State.save(); done(`${it.icon} ${it.name} 신청 완료!`); return; }
        const tv = e.target.closest('[data-t] [data-v]');
        if (tv) { const tid = tv.closest('[data-t]').dataset.t; MC.setTask(tid, sid, tv.dataset.v); S().taskSt[tid][sid + '_self'] = true; State.save(); Sound.play('click'); return draw('tasks'); }
        if (!b) return;
        const a = b.dataset.k;
        if (a === 'exit') { const pin = await UI.prompt('선생님 비밀번호', '', '설정에서 바꿀 수 있어요 (처음 비밀번호 0000)'); if (pin === null) return; if (pin === (S().cls.pin || '0000')) MC.go('today'); else UI.toast('비밀번호가 달라요'); return; }
        if (a === 'home' || a === 'next') { sid = null; return draw(); }
        if (a === 'home2') return draw();
        if (a === 'done') return done('과제 체크 완료! 과제와 매직 점수에 반영됐어요.');
        draw(a);
      });
      draw();
      return () => clearTimeout(idle);
    }
  };
})();
