/* 처음 시작 마법사 — 예시 반을 둘러본 뒤 '우리 반으로 시작하기'
   1 우리 반 정보 → 2 학생 명단 (붙여넣기·엑셀) → 3 예시 자료 남기기 → 4 AI 쓰는 방법 */
(function () {
  'use strict';
  const { icon, esc, UI, S, State, uid, Sound } = MC;
  const Lib = MC.Lib;
  const WK = 'magicclass-plus:welcome';

  /** "번호 이름" / "이름" / 엑셀 표(번호·이름 열) → [{no,name}] */
  function parseRoster(txt) {
    const lines = String(txt || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const out = [];
    lines.forEach(l => {
      const cells = l.split(/\t|,/).map(c => c.trim()).filter(Boolean);
      if (!cells.length || /^(번호|이름|성명|no)$/i.test(cells[0])) return;
      let no = 0, name = '';
      const m = l.match(/^(\d+)[\s.)번]*\s*(.+)$/);
      if (cells.length >= 2 && /^\d+$/.test(cells[0])) { no = +cells[0]; name = cells[1]; }
      else if (m) { no = +m[1]; name = m[2].split(/\t|,/)[0].trim(); }
      else name = cells[0];
      name = name.replace(/\s+/g, '').slice(0, 20);
      if (name && !/^\d+$/.test(name)) out.push({ no, name });
    });
    let n = 0; out.forEach(r => { if (!r.no) r.no = ++n; else n = Math.max(n, r.no); });
    return out;
  }

  MC.startWizard = function () {
    const st0 = S();
    const d = {
      school: st0.sample ? '' : (st0.cls.school || ''), grade: st0.sample ? '' : (st0.cls.grade || ''), ban: '', teacher: st0.sample ? '' : String(st0.cls.teacher || '').replace(/\s*선생님$/, ''),
      pin: '', roster: [], keepLib: true, ai: 'manual'
    };
    let step = 0;
    const STEPS = ['우리 반', '학생 명단', '수업 자료', 'AI 쓰는 법'];
    const body = UI.el('<div class="wiz"><div class="wiz-steps"></div><div class="wiz-body"></div></div>');
    const sampleLib = () => Lib.all();

    const paint = () => {
      body.querySelector('.wiz-steps').innerHTML = STEPS.map((s, i) => `<span class="${i === step ? 'on' : i < step ? 'done' : ''}"><b>${i < step ? '✓' : i + 1}</b>${s}</span>`).join('');
      const h = body.querySelector('.wiz-body');
      if (step === 0) {
        h.innerHTML = `<p class="wiz-lead">반갑습니다! 몇 가지만 정하면 바로 시작할 수 있어요.</p>
          <div class="row"><label class="field grow">학교 (선택)<input class="input" id="wz-sc" value="${esc(d.school)}" placeholder="예: 매직초등학교"></label></div>
          <div class="row"><label class="field" style="width:120px">학년<select class="select" id="wz-g"><option value="">고르기</option>${[1, 2, 3, 4, 5, 6].map(g => `<option ${+d.grade === g ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
          <label class="field" style="width:120px">반<input class="input" id="wz-b" value="${esc(d.ban)}" placeholder="예: 2"></label>
          <label class="field grow">선생님 이름<input class="input" id="wz-t" value="${esc(d.teacher)}" placeholder="예: 김매직"></label></div>
          <label class="field" style="max-width:260px">학생 키오스크 잠금 비밀번호 (숫자 4자리)<input class="input" id="wz-p" inputmode="numeric" maxlength="8" value="${esc(d.pin)}" placeholder="비워 두면 0000"></label>
          <p class="small muted" style="margin:0">학생이 키오스크 화면에서 선생님 화면으로 나가지 못하게 막는 비밀번호예요.</p>`;
      } else if (step === 1) {
        h.innerHTML = `<p class="wiz-lead">학생 명단을 넣어 주세요. 나이스·엑셀에서 복사해 붙여넣거나 파일을 올리면 돼요.</p>
          <div class="row"><button class="btn sm ghost" id="wz-f">${icon('upload')}엑셀·CSV 파일 올리기</button><span class="small muted grow">한 줄에 한 명 · "1 김하준" 또는 "김하준"</span></div>
          <textarea class="textarea" id="wz-r" style="min-height:190px" placeholder="1 김하준&#10;2 이서윤&#10;3 박도윤">${esc(d.roster.map(r => `${r.no} ${r.name}`).join('\n'))}</textarea>
          <div class="small" id="wz-rc"></div>`;
        const ta = h.querySelector('#wz-r'), rc = h.querySelector('#wz-rc');
        const count = () => { d.roster = parseRoster(ta.value); rc.innerHTML = d.roster.length ? `<b style="color:var(--mint)">${d.roster.length}명</b> · ${d.roster.slice(0, 6).map(r => `${r.no}. ${esc(r.name)}`).join(', ')}${d.roster.length > 6 ? ' …' : ''}` : '<span class="muted">나중에 [설정 → 학생 명단]에서 넣어도 돼요.</span>'; };
        ta.oninput = count; count();
        h.querySelector('#wz-f').onclick = async () => {
          const f = await UI.pickFile('.xlsx,.xls,.csv,text/csv'); if (!f) return;
          try {
            let txt;
            if (/\.csv$/i.test(f.name)) txt = await UI.readText(f);
            else { if (!window.XLSX) throw new Error('엑셀 읽기 도구가 없어요'); const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' }); txt = XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]]); }
            const rows = txt.split(/\r?\n/).map(l => l.split(',').map(c => c.replace(/^"|"$/g, '').trim()));
            const head = rows[0] || []; const ni = head.findIndex(c => /이름|성명/.test(c)), bi = head.findIndex(c => /번호/.test(c));
            ta.value = ni >= 0 ? rows.slice(1).filter(r => r[ni]).map(r => `${bi >= 0 ? r[bi] + ' ' : ''}${r[ni]}`).join('\n') : txt.replace(/,/g, '\t');
            count();
          } catch (e) { UI.toast('파일을 읽지 못했어요: ' + e.message); }
        };
      } else if (step === 2) {
        const sl = sampleLib();
        h.innerHTML = `<p class="wiz-lead">예시 학생과 기록은 지우고 시작해요. 예시 수업 자료는 남겨 둘 수 있어요.</p>
          <label class="wiz-opt ${d.keepLib ? 'on' : ''}"><input type="radio" name="wz-k" value="1" ${d.keepLib ? 'checked' : ''}><span><b>자료창고의 수업 자료 ${sl.length}개 남겨 두기</b><small>${sl.slice(0, 5).map(x => esc(x.title)).join(' · ')}${sl.length > 5 ? ' …' : ''} — 고쳐 쓰거나 다른 자료로 바꿔 보며 익히기 좋아요.</small></span></label>
          <label class="wiz-opt ${!d.keepLib ? 'on' : ''}"><input type="radio" name="wz-k" value="0" ${!d.keepLib ? 'checked' : ''}><span><b>자료창고도 비우고 시작</b><small>처음부터 우리 반 자료로만 채워요.</small></span></label>
          <p class="small muted" style="margin:0">시간표·리워드 상점·칭찬 이유·연결 프로그램 목록은 그대로 둬요. 언제든 설정에서 바꿀 수 있어요.</p>`;
        h.querySelectorAll('[name=wz-k]').forEach(r => r.onchange = () => { d.keepLib = r.value === '1' && r.checked ? true : r.value === '0' && r.checked ? false : d.keepLib; paint(); });
      } else {
        h.innerHTML = `<p class="wiz-lead">AI로 퀴즈·낱말 카드·수업 계획·피드백을 만들 수 있어요. 어떻게 쓸까요?</p>
          <label class="wiz-opt ${d.ai === 'manual' ? 'on' : ''}"><input type="radio" name="wz-a" value="manual" ${d.ai === 'manual' ? 'checked' : ''}><span><b>키 없이 쓰기 (추천 · 무료)</b><small>AI 버튼을 누르면 부탁 글이 복사돼요 → 평소 쓰는 ChatGPT·Gemini·Claude에 붙여넣기 → 답을 다시 붙여넣으면 자료로 저장. 가입·결제가 필요 없어요.</small></span></label>
          <label class="wiz-opt ${d.ai === 'key' ? 'on' : ''}"><input type="radio" name="wz-a" value="key" ${d.ai === 'key' ? 'checked' : ''}><span><b>AI 키 한 번 넣고 자동으로</b><small>Gemini(무료 사용량 있음)·OpenAI·Claude 키를 한 번만 넣으면 버튼 한 번에 결과가 들어와요. 학생 이름은 자동으로 가려서 보내요. 다 끝나면 설정 화면을 열어 드려요.</small></span></label>`;
        h.querySelectorAll('[name=wz-a]').forEach(r => r.onchange = () => { if (r.checked) d.ai = r.value; paint(); });
      }
      const foot = body.closest('.modal') && body.closest('.modal').querySelector('.foot');
      if (foot) { const [back, next] = foot.querySelectorAll('.btn'); back.textContent = step ? '이전' : '나중에'; next.textContent = step === STEPS.length - 1 ? '시작하기 🎉' : '다음'; }
      const f = h.querySelector('input:not([type=radio]),textarea'); if (f) setTimeout(() => f.focus(), 40);
    };

    const read = () => {
      const q = s => body.querySelector(s);
      if (step === 0) { d.school = q('#wz-sc').value.trim(); d.grade = q('#wz-g').value; d.ban = q('#wz-b').value.trim(); d.teacher = q('#wz-t').value.trim(); d.pin = q('#wz-p').value.trim(); }
      if (step === 1) d.roster = parseRoster(q('#wz-r').value);
    };

    const finish = () => {
      const st = S();
      const keep = { timetable: st.timetable, apps: st.apps, shop: st.shop, reasons: st.reasons, settings: st.settings, subjects: st.subjects, persona: st.persona && st.persona.url ? { url: st.persona.url } : undefined };
      const lib = d.keepLib ? JSON.parse(JSON.stringify(sampleLib())) : [];
      lib.forEach(x => { delete x.mr; delete x.eg; delete x.uses; delete x.lastUse; if (x.body && x.body.songs) delete x.body.songs; });
      State.reset();
      const n = S();
      Object.keys(keep).forEach(k => { if (keep[k] !== undefined) n[k] = keep[k]; });
      n.sample = false;
      const ban = d.ban.replace(/반$/, '');
      n.cls.school = d.school; n.cls.grade = d.grade; n.cls.teacher = d.teacher.replace(/\s*선생님$/, '');
      n.cls.name = d.grade && ban ? `${d.grade}학년 ${ban}반` : d.grade ? `${d.grade}학년` : '우리 반';
      if (/^\d{4,8}$/.test(d.pin)) n.cls.pin = d.pin;
      n.cls.goal = Object.assign({}, n.cls.goal, { start: Date.now() });
      n.cls.since = Date.now(); // 성장 대시보드·프로그램 기록은 이때부터 셈
      n.moverun = { last: n.cls.since }; n.edugame = { last: n.cls.since };
      n.dotgame = { last: n.cls.since }; // 구름섬·꿈잡·페르소나 스쿨은 우리 반 학급을 새로 만들어 이어 씀
      n.students = d.roster.map(r => ({ id: uid(), no: r.no, name: r.name, role: '', memo: '', birth: '' }));
      n.lib = lib.map(x => Object.assign(x, { grade: x.grade && d.grade ? d.grade : x.grade }));
      State.save();
      if (MC.Fusion) MC.Fusion.EG.syncRoster(); // 에듀 게임 학생 로그인 명단도 바로 우리 반으로
      localStorage.setItem(WK, '1');
      Sound.play('tada');
      MC.Class && MC.Class.log && MC.Class.log('app', '우리 반으로 시작');
      if (d.ai === 'key') { MC.go('settings-ai'); UI.toast('AI 키를 넣고 [저장하고 연결 확인]을 눌러 주세요', 4000); }
      else { MC.go('today'); UI.toast(`${n.cls.name}${n.students.length ? ` ${n.students.length}명` : ''}으로 시작했어요!`, 3000); }
      MC.redrawNav && MC.redrawNav();
    };

    UI.modal({
      title: '✨ 우리 반으로 시작하기', body, wide: true, persistent: true,
      buttons: [
        { label: '나중에', cls: 'ghost', onClick: () => { if (!step) { localStorage.setItem(WK, '1'); return; } read(); step--; paint(); return false; } },
        { label: '다음', cls: 'mint', onClick: () => { read(); if (step < STEPS.length - 1) { step++; paint(); return false; } finish(); } }
      ],
      onOpen: () => paint()
    });
  };

  /** 처음 연 사람에게 한 번만: 둘러볼까요, 바로 시작할까요? */
  MC.welcome = function () {
    if (!S().sample || localStorage.getItem(WK)) return;
    localStorage.setItem(WK, '1');
    const body = UI.el(`<div class="col wiz-welcome"><div class="wz-hero">✨</div><p class="wiz-lead" style="text-align:center">학급 운영 · 수업 자료 만들기 · 프로그램 연결을 한곳에서.<br>지금은 <b>예시 반</b>이 들어 있어요.</p>
      <div class="wiz-two"><button class="wiz-card" data-v="tour"><b>👀 먼저 둘러보기</b><small>예시 반과 예시 자료로 이것저것 눌러 봐요. 오늘 화면의 노란 띠에서 언제든 시작할 수 있어요.</small></button>
      <button class="wiz-card on" data-v="start"><b>🚀 우리 반으로 바로 시작</b><small>학년·반, 학생 명단, AI 방식만 정하면 끝 (1분)</small></button></div></div>`);
    UI.modal({ body, wide: true, buttons: [], onOpen: (bd, close) => bd.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; close(); if (b.dataset.v === 'start') setTimeout(MC.startWizard, 80); else UI.toast('Ctrl+K로 어디든 찾아갈 수 있어요', 3000); } });
  };

  MC.parseRoster = parseRoster;
  setTimeout(() => { if (window.MC_MODE || window.parent !== window || !/^#?(today)?$/.test(location.hash)) return; MC.welcome(); }, 900);
})();
