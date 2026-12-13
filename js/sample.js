/* 예시 데이터 — 처음 열었을 때 '사용 중인 학급'처럼 보이도록. 설정에서 한 번에 지울 수 있어요. */
(function () {
  const { uid, ymd, addDays, today } = MC;
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const rp = a => a[Math.floor(rnd() * a.length)];
  const NAMES = ['김하준', '이서윤', '박도윤', '최지우', '정시우', '강하은', '조은우', '윤서아', '장민준', '임지아', '한예준', '오수아', '서주원', '신하린', '권지호', '황유나', '안선우', '송채원', '류건우', '홍다은', '전이안', '고나윤', '문태오', '배소율'];
  const ROLES = ['칠판 지킴이', '우유 배달', '화분 돌봄', '분리수거', '책장 정리', '불 끄기', '창문 관리', '급식 도우미', '', ''];
  const DIARY = {
    5: ['체육 시간에 피구에서 마지막까지 살아남았다! 너무 신났다.', '오늘 수학 단원평가 100점 받아서 엄마한테 자랑할 거다.', '친구랑 쉬는 시간에 그림 그리기 했는데 엄청 재밌었다.'],
    4: ['급식에 내가 좋아하는 떡볶이가 나왔다.', '발표를 했는데 선생님이 칭찬해 주셔서 기분이 좋았다.', '모둠 활동에서 내 의견이 뽑혔다.', '오늘은 평범했지만 기분 좋은 하루였다.'],
    3: ['그냥 그런 하루였다. 조금 졸렸다.', '숙제가 많아서 조금 귀찮다.', '특별한 일은 없었다.'],
    2: ['친구가 내 말을 무시한 것 같아서 서운했다.', '수학 문제가 너무 어려워서 답답했다.', '동생이랑 싸워서 아침부터 기분이 안 좋았다.'],
    1: ['요즘 쉬는 시간에 같이 놀 친구가 없어서 외롭다.', '어제 잠을 못 자서 너무 힘들다. 집에 일이 좀 있다.']
  };
  const EMO = { 5: ['기쁜', '신나는', '뿌듯한'], 4: ['편안한', '고마운', '재미있는'], 3: ['지루한', '피곤한'], 2: ['서운한', '답답한', '화나는'], 1: ['외로운', '슬픈', '걱정되는'] };
  window.MC_SAMPLE = function (st) {
    st.sample = true;
    st.cls = Object.assign(st.cls, { name: '5학년 2반', teacher: '김매직', school: '햇살초등학교', goal: { target: 600, reward: '금요일 교실 영화의 날 🎬', start: new Date(addDays(today(), -9) + 'T00:00').getTime() } });
    st.students = NAMES.map((n, i) => ({ id: 'st' + (i + 1), no: i + 1, name: n, memo: '', role: ROLES[i % ROLES.length], birth: '' }));
    const ids = st.students.map(s => s.id);
    const R = st.reasons.plus, M = st.reasons.minus;
    // 지난 10일 점수/출석/일기
    for (let k = 9; k >= 0; k--) {
      const date = addDays(today(), -k);
      const dow = new Date(date + 'T12:00').getDay();
      if ((dow === 0 || dow === 6) && k !== 0) continue;
      const base = Math.min(new Date(date + 'T09:10').getTime(), Date.now() - 6 * 3600e3);
      st.att[date] = {};
      ids.forEach((id, i) => {
        if (rnd() < 0.035) st.att[date][id] = { st: rnd() < .5 ? 'absent' : 'late', memo: rnd() < .5 ? '병결' : '' };
        const n = Math.floor(rnd() * 3);
        for (let j = 0; j < n; j++) { const r = rp(R); st.points.push({ id: uid(), sid: id, amt: r[1], reason: r[0], src: 'manual', ts: base + Math.floor(rnd() * 5 * 3600e3) }); }
        if (rnd() < .06) { const r = rp(M); st.points.push({ id: uid(), sid: id, amt: -r[1], reason: r[0], src: 'manual', ts: base + Math.floor(rnd() * 5 * 3600e3) }); }
        if (k > 0 && rnd() < .78 || (k === 0 && i < 17)) {
          let mood = rp([5, 5, 4, 4, 4, 4, 3, 3, 2]);
          if (id === 'st7') mood = k < 4 ? rp([1, 2, 2]) : 3;
          if (id === 'st14' && k === 0) mood = 2;
          const text = id === 'st7' && k < 4 ? DIARY[1][0] : rp(DIARY[mood]);
          const d = { id: uid(), sid: id, date, mood, emos: [rp(EMO[mood])].concat(rnd() < .4 ? [rp(EMO[mood])] : []).filter((v, x, a) => a.indexOf(v) === x), text, q: '', help: id === 'st7' && k === 0 || (id === 'st14' && k === 0), ts: Math.min(Date.now() - 60e3 * (5 + Math.floor(rnd() * 200)), base + 8 * 3600e3 * rnd()), reply: '', replyTs: 0, seen: false };
          if (k > 1 && rnd() < .35) { d.reply = rp(['💛 응원해! 내일은 더 좋은 하루가 될 거야.', '👍 정말 멋졌어! 선생님도 기뻐.', '🤝 쉬는 시간에 선생님이랑 잠깐 이야기해요.']); d.replyTs = d.ts + 3600e3; d.seen = true; }
          st.diary.push(d);
        }
      });
    }
    st.points.push({ id: uid(), sid: null, amt: 10, reason: '조용 챌린지 성공', src: 'class', ts: Date.now() - 86400e3 });
    // 과제
    st.subjects = [{ id: 'k', name: '국어' }, { id: 'm', name: '수학' }, { id: 's', name: '과학' }];
    st.tasks = [
      { id: 't1', subj: 'k', title: '국어활동 52~53쪽', due: addDays(today(), -2) },
      { id: 't2', subj: 'm', title: '분수의 나눗셈 익힘책 36쪽', due: addDays(today(), -1) },
      { id: 't3', subj: 's', title: '용해 실험 보고서', due: today() },
      { id: 't4', subj: 'm', title: '단원평가 오답 정리', due: addDays(today(), 2) }
    ];
    ['t1', 't2', 't3'].forEach((t, ti) => {
      st.taskSt[t] = {};
      ids.forEach(id => {
        const r = rnd(); if (ti === 2 && r < .4) return;
        const v = r < .45 ? 'A' : r < .8 ? 'B' : r < .93 ? 'C' : '-'; st.taskSt[t][id] = v;
        const amt = { A: 3, B: 2, C: 1 }[v];
        if (amt) st.points.push({ id: uid(), sid: id, amt, reason: `${st.tasks[ti].title} ${{ A: '◎', B: '○', C: '△' }[v]}`, src: 'task', ref: t, ts: new Date(st.tasks[ti].due + 'T15:00').getTime() });
      });
    });
    st.subs = [{ id: 'u1', title: '현장체험학습 동의서', date: addDays(today(), -3) }, { id: 'u2', title: '방과후 신청서', date: addDays(today(), -1) }];
    st.subSt = { u1: {}, u2: {} };
    ids.forEach((id, i) => { if (i % 9 !== 4) st.subSt.u1[id] = true; if (i % 3 !== 1) st.subSt.u2[id] = true; });
    st.counsel = [
      { id: uid(), sid: 'st7', date: addDays(today(), -2), title: '교우 관계', content: '쉬는 시간에 혼자 있는 시간이 늘었다고 이야기함. 지난주 모둠 변경 이후 친한 친구와 떨어짐.', action: '다음 모둠 구성 시 배려. 점심시간 보드게임 동아리 안내.', done: false, ts: Date.now() - 2 * 86400e3, by: '담임' },
      { id: uid(), sid: 'st3', date: addDays(today(), -6), title: '학습 습관', content: '수학 과제를 자주 미완료. 이해는 하지만 집에서 시간이 부족하다고 함.', action: '아침 활동 시간 10분 활용하도록 약속.', done: true, ts: Date.now() - 6 * 86400e3, by: '담임' }
    ];
    st.notice = { date: today(), text: '1. 내일은 과학 실험이 있어요. 비커 대신 투명 컵 1개 준비!\n2. 방과후 신청서 아직 안 낸 친구는 내일까지 제출해요.\n3. 금요일 교실 영화의 날까지 학급 점수 조금만 더 모아요!' };
    st.groups = { list: [], ts: 0 };
    st.timetable.apps = { '1-2': 'quiz', '1-5': 'rap', '2-3': 'voicecanvas', '3-3': 'kumbit', '4-5': 'sports', '5-1': 'quiz' };

    /* 자료창고 예시 — 엑셀 퀴즈 → 낱말 카드 → 노래 가사 → 차시표가 서로 이어진 모습 */
    const T0 = Date.now();
    const L = (id, o, ago) => Object.assign({ id, sub: '', grade: 5, stds: [], tags: [], from: [], src: 'sample', ts: T0 - ago * 3600e3, upd: T0 - ago * 3600e3, body: {} }, o);
    st.lib = [
      L('Lq1', { type: 'quiz', title: '용해와 용액 형성평가', sub: '과학', stds: ['6과03-01'], tags: ['3단원', '형성평가'], src: 'excel', body: { items: [
        { q: '물에 녹는 물질을 무엇이라고 하나요?', kind: 'mc', ch: ['용매', '용질', '용액', '용해'], a: 1, ex: '녹는 물질은 용질, 녹이는 물질은 용매예요.' },
        { q: '설탕이 물에 녹아 골고루 섞이는 현상은?', kind: 'mc', ch: ['증발', '응결', '용해', '분리'], a: 2, ex: '' },
        { q: '물의 온도가 높을수록 백반이 더 많이 녹는다.', kind: 'ox', ch: [], a: 'O', ex: '대부분의 고체는 물이 따뜻할수록 많이 녹아요.' },
        { q: '용액은 시간이 지나면 녹은 물질이 바닥에 가라앉는다.', kind: 'ox', ch: [], a: 'X', ex: '용액은 오래 두어도 가라앉거나 뜨지 않아요.' },
        { q: '용질이 용매에 녹아 고르게 섞여 있는 물질을 무엇이라고 하나요?', kind: 'short', ch: [], a: '용액', ex: '' },
        { q: '같은 양의 물에 소금·설탕·베이킹 소다를 녹일 때 녹는 양은?', kind: 'mc', ch: ['모두 같다', '물질마다 다르다', '소금이 가장 적다', '알 수 없다'], a: 1, ex: '용질의 종류에 따라 녹는 양이 달라요.' }
      ] } }, 30),
      L('Lw1', { type: 'words', title: '용해와 용액 핵심 낱말', sub: '과학', stds: ['6과03-01'], tags: ['3단원'], from: ['Lq1'], src: 'convert', body: { items: [
        { t: '용해', d: '어떤 물질이 다른 물질에 녹아 골고루 섞이는 현상' }, { t: '용질', d: '녹는 물질 (예: 설탕, 소금)' }, { t: '용매', d: '녹이는 물질 (예: 물)' },
        { t: '용액', d: '용질이 용매에 녹아 골고루 섞여 있는 물질' }, { t: '진하기', d: '용액에 용질이 얼마나 많이 녹아 있는지의 정도' }
      ] } }, 26),
      L('Ls1', { type: 'text', title: '녹아라 녹아 용해송', sub: '과학', stds: ['6과03-01'], tags: ['AI', '노래·랩 가사'], from: ['Lw1'], src: 'ai', body: { kind: 'lyrics', text: '[verse]\n물에 설탕 한 숟갈 휘휘 저으면\n어디 갔지? 사라졌나? 아니 아니 녹았지\n[chorus]\n녹는 건 용질 녹이는 건 용매\n둘이 만나 골고루 용액이 돼\n[verse]\n따뜻한 물에선 더 많이 녹아요\n물질마다 녹는 양은 달라요\n\n스타일: 신나는 동요 팝, 밝게, 120bpm' } }, 20),
      L('Lt1', { type: 'topics', title: '용해와 용액 단원 차시 계획', sub: '과학', stds: ['6과03-01'], tags: ['3단원'], from: ['Lq1'], src: 'ai', body: { rows: [
        { g: 5, sem: 1, subj: '과학', unit: '용해와 용액', les: '1차시', scene: '여러 가지 물질을 물에 넣는 실험실' },
        { g: 5, sem: 1, subj: '과학', unit: '용해와 용액', les: '2차시', scene: '설탕이 녹는 모습을 확대한 미시 세계' },
        { g: 5, sem: 1, subj: '과학', unit: '용해와 용액', les: '3차시', scene: '온도가 다른 물이 담긴 비커 세 개' },
        { g: 5, sem: 1, subj: '과학', unit: '용해와 용액', les: '4차시', scene: '진하기를 비교하는 메추리알 실험대' }
      ] } }, 18),
      L('Lp1', { type: 'prompt', title: '내가 만든 용액 탐구 보고서', sub: '국어', stds: ['6과03-01'], tags: ['보고서'], from: ['Lq1'], src: 'ai', body: { genre: 'report', desc: '오늘 한 용해 실험을 떠올리며 무엇을, 어떻게 했고, 무엇을 알게 되었는지 보고서로 써 보아요.', questions: ['어떤 물질을 녹여 보았나요?', '물의 온도를 바꾸었을 때 무엇이 달라졌나요?', '실험으로 새롭게 알게 된 점은?'], min: 250 } }, 16),
      L('Lq2', { type: 'quiz', title: '분수의 덧셈과 뺄셈 골든벨', sub: '수학', stds: ['6수01-08'], tags: ['골든벨'], src: 'paste', body: { items: [
        { q: '1/2 + 1/3 = ?', kind: 'short', ch: [], a: '5/6', ex: '통분하면 3/6 + 2/6' }, { q: '3/4 - 1/2 = ?', kind: 'short', ch: [], a: '1/4', ex: '' },
        { q: '2/5 와 3/10 중 더 큰 수는?', kind: 'mc', ch: ['2/5', '3/10', '같다'], a: 0, ex: '2/5 = 4/10' }, { q: '분모가 다른 분수는 통분한 뒤 더한다.', kind: 'ox', ch: [], a: 'O', ex: '' }
      ] } }, 40),
      L('Ll1', { type: 'lesson', title: '토의로 학급 문제 해결하기 (40분)', sub: '국어', stds: ['6국01-06'], tags: ['토의'], src: 'ai', body: { text: '학습 목표: 토의에 협력적으로 참여하며 의견을 비교하고 조정할 수 있다.\n도입 (5분): 우리 반 고민 투표 (학생 키오스크)\n전개1 (15분): 모둠 토의 — 모둠 나누기 도구로 4모둠 편성, 의견 카드 작성\n전개2 (15분): 모둠별 발표와 의견 조정, 퀴즈쇼로 토의 규칙 확인\n정리 (5분): 마음일기에 오늘 토의 소감 쓰기\n평가: 관찰 체크리스트\n준비물: 의견 카드, 타이머' } }, 50)
    ];
    st.kq = [{ id: 'kq1', lib: 'Lq1', on: true, pt: 1, retry: true, ts: T0 - 20 * 3600e3 }];
    st.quizRes = [];
    ids.slice(0, 18).forEach((sid, i) => {
      const ok = [rnd() < .9, rnd() < .85, rnd() < .55, rnd() < .45, rnd() < .7, rnd() < .6];
      st.quizRes.push({ id: uid(), lib: 'Lq1', sid, score: ok.filter(Boolean).length, total: 6, ans: ok.map(() => 0), ok, ts: T0 - (19 - i) * 600e3 });
    });
    st.basket = ['6과03-01', '6국01-06'];
    st.wassign = [{ id: 'wa1', lib: 'Lp1', title: '내가 만든 용액 탐구 보고서', genre: 'report', desc: '오늘 한 용해 실험을 떠올리며 무엇을, 어떻게 했고, 무엇을 알게 되었는지 보고서로 써 보아요.', questions: ['어떤 물질을 녹여 보았나요?', '물의 온도를 바꾸었을 때 무엇이 달라졌나요?', '실험으로 새롭게 알게 된 점은?'], min: 250, due: addDays(today(), 2), style: 'coach', pt: 2, on: true, ts: T0 - 15 * 3600e3 }];
    const WT = ['오늘 과학 시간에 설탕과 소금을 물에 녹이는 실험을 했다. 처음에는 설탕을 한 숟가락 넣고 저었더니 금방 사라졌다. 그래서 신기했다.\n\n두 번째로 따뜻한 물과 차가운 물에 백반을 넣어 보았다. 따뜻한 물에서 훨씬 많이 녹았다. 물의 온도가 높으면 더 많이 녹는다는 것을 알게 되었다.\n\n이번 실험으로 용질과 용매라는 말을 배웠다. 다음에는 다른 물질도 녹여 보고 싶다.',
      '나는 소금을 물에 녹여 보았다. 처음엔 잘 녹았는데 계속 넣으니까 바닥에 쌓였다. 더 이상 않되는 것 같았다. 선생님께서 그것이 포화 상태라고 하셨다. 따뜻한 물로 바꾸니 조금 더 녹았다.',
      '실험을 했다. 재미있었다. 설탕이 녹았다.'];
    const WW = MC_WRITE;
    st.writings = [0, 1, 2].map(i => { const text = WT[i]; const fb = WW.basicFeedback({ text, genre: 'report', minChars: 250, title: '용액 탐구 보고서', style: 'coach' }); return { id: 'w' + (i + 1), aid: 'wa1', sid: ids[i * 4 + 1], title: '내가 만든 용액 탐구 보고서', text, status: i === 0 ? 'done' : 'submitted', fb, care: false, history: [], tFb: i === 0 ? '실험 과정이 순서대로 잘 드러났어요! 👍' : '', ts: T0 - (10 - i) * 3600e3, upd: T0 - (8 - i) * 3600e3 }; });
    return st;
  };
})();
