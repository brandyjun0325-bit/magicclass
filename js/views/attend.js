/* 출석 — 결석·지각 정보가 학생 뽑기, 모둠, 자리, 키오스크에 바로 반영 */
(function () {
  const { icon, esc, UI, S, State, Class, today, fmtDate, addDays, moodOf, views } = MC;
  const ST = [['present', '출석', 'mint'], ['late', '지각', 'gold'], ['early', '조퇴', 'blue'], ['absent', '결석', 'coral']];
  let date = null;
  views.attend = {
    title: '출석',
    sub: '누르면 출석 → 지각 → 조퇴 → 결석 순서로 바뀌어요. 결석생은 모든 수업 도구에서 자동으로 빠져요.',
    render(root, _, actions) {
      date = date || today();
      const st = S();
      const draw = () => {
        const kids = Class.students();
        const day = st.att[date] || {};
        const cnt = k => kids.filter(s => Class.attOf(date, s.id) === k).length;
        root.innerHTML = `<div class="row" style="margin-bottom:14px">
          <button class="icon-btn" id="d-prev" aria-label="이전 날">${icon('back')}</button>
          <b style="font-size:18px">${fmtDate(date, true)}</b>
          <button class="icon-btn" id="d-next" aria-label="다음 날" style="transform:rotate(180deg)">${icon('back')}</button>
          ${date !== today() ? `<button class="btn sm ghost" id="d-today">오늘</button>` : ''}
          <span class="grow"></span>${ST.map(x => `<span class="pill ${x[2]}">${x[1]} ${cnt(x[0])}</span>`).join('')}
          <button class="btn sm mint" id="d-all">${icon('check')}전원 출석</button></div>
          <div class="sgrid" id="ag">${kids.map(s => {
            const a = day[s.id] || { st: 'present' }; const k = ST.find(x => x[0] === a.st); const d = Class.diaryOf(s.id, date);
            return `<div class="scard ${a.st === 'absent' ? 'absent' : ''}" data-id="${s.id}" role="button" tabindex="0" style="${a.st !== 'present' ? `border-color:var(--${k[2]})` : ''}">
              <span class="no">${s.no}</span>${d ? `<span class="mood">${moodOf(d.mood).e}</span>` : ''}
              <div class="nm" style="margin-top:6px">${esc(s.name)}</div><span class="pill ${k[2]}" style="margin-top:4px">${k[1]}</span>
              ${a.memo ? `<span class="small muted">${esc(a.memo)}</span>` : `<button class="btn text sm" data-memo="${s.id}" style="height:24px">비고</button>`}</div>`;
          }).join('')}</div>
          <section class="card" style="margin-top:18px"><h2>${icon('cal')}이번 달 출결 요약</h2><div class="tbl-wrap" id="month"></div></section>`;
        root.querySelector('#d-prev').onclick = () => { date = addDays(date, -1); draw(); };
        root.querySelector('#d-next').onclick = () => { date = addDays(date, 1); draw(); };
        const td = root.querySelector('#d-today'); if (td) td.onclick = () => { date = today(); draw(); };
        root.querySelector('#d-all').onclick = () => { st.att[date] = {}; State.save(); draw(); UI.toast('전원 출석으로 표시했어요'); };
        root.querySelector('#ag').onclick = async e => {
          const m = e.target.closest('[data-memo]');
          const c = e.target.closest('[data-id]'); if (!c) return;
          const id = c.dataset.id;
          st.att[date] = st.att[date] || {};
          const cur = st.att[date][id] || { st: 'present', memo: '' };
          if (m) { const v = await UI.prompt(`${Class.name(id)} 비고`, cur.memo, '예: 병결, 체험학습, 늦잠'); if (v === null) return; cur.memo = v.trim(); }
          else { const i = ST.findIndex(x => x[0] === cur.st); cur.st = ST[(i + 1) % ST.length][0]; MC.Sound.play('click'); }
          if (cur.st === 'present' && !cur.memo) delete st.att[date][id]; else st.att[date][id] = cur;
          State.save(); draw();
        };
        // 월 요약
        const d0 = MC.parseYmd(date); const ym = date.slice(0, 7);
        const days = Object.keys(st.att).filter(d => d.startsWith(ym)).sort();
        const rows = kids.map(s => { const c = { absent: 0, late: 0, early: 0 }; days.forEach(d => { const a = st.att[d][s.id]; if (a && c[a.st] !== undefined) c[a.st]++; }); return { s, c }; }).filter(r => r.c.absent + r.c.late + r.c.early);
        root.querySelector('#month').innerHTML = rows.length ? `<table><thead><tr><th>학생</th><th class="r">결석</th><th class="r">지각</th><th class="r">조퇴</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r.s.no}. ${esc(r.s.name)}</td><td class="r">${r.c.absent || ''}</td><td class="r">${r.c.late || ''}</td><td class="r">${r.c.early || ''}</td></tr>`).join('')}</tbody></table>` : `<p class="muted small">${d0.getMonth() + 1}월에는 출결 특이사항이 없어요.</p>`;
      };
      actions.innerHTML = `<button class="btn sm ghost" id="a-csv">${icon('download')}CSV 저장</button>`;
      actions.querySelector('#a-csv').onclick = () => {
        const lines = ['날짜,번호,이름,출결,비고,마음'];
        Object.keys(st.att).sort().forEach(d => Class.students().forEach(s => { const a = st.att[d][s.id]; const di = Class.diaryOf(s.id, d); if (a || di) lines.push([d, s.no, s.name, a ? ST.find(x => x[0] === a.st)[1] : '출석', (a && a.memo || '').replace(/,/g, ' '), di ? moodOf(di.mood).t : ''].join(',')); }));
        UI.download(`출결_마음_${today()}.csv`, '﻿' + lines.join('\n'), 'text/csv;charset=utf-8');
      };
      draw();
    }
  };
})();
