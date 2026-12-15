/* 자료창고 (지식 라이브러리)
   모든 프로그램에서 만든 결과물이 한곳에 쌓이고, 서로 연결되어 다른 자료의 재료가 됩니다.
   - 자료 유형: 퀴즈 · 낱말 카드 · 글/읽기자료 · 수업 계획 · 글감 · 차시·장면 · 표 · 메모 · 성취기준 묶음
   - 들여오기: 엑셀(xlsx/xls/csv)·붙여넣기 자동 인식 → 알맞은 자료로 정리
   - 연결: 성취기준 코드, 태그, '이 자료로 만든 자료'(계보)
   - 내보내기: ZEP 퀴즈 파일, 엑셀, 학습지 인쇄, VoiceCanvas 대본, 크로마키 차시표 … */
(function () {
  'use strict';
  const { esc, uid, UI, S, State, Class, shuffle, today, icon } = MC;

  const TYPES = {
    quiz: { name: '퀴즈', icon: '❓', color: '#3b82f6' },
    words: { name: '낱말 카드', icon: '🔤', color: '#12b886' },
    text: { name: '글·읽기자료', icon: '📄', color: '#8b5cf6' },
    lesson: { name: '수업 계획', icon: '🧭', color: '#0ea5e9' },
    prompt: { name: '글감', icon: '✏️', color: '#f59f00' },
    topics: { name: '차시·장면', icon: '🎬', color: '#ec4899' },
    table: { name: '표', icon: '📊', color: '#64748b' },
    note: { name: '메모·문서', icon: '🗒️', color: '#475569' },
    stdset: { name: '성취기준 묶음', icon: '🎯', color: '#1d4ed8' }
  };
  const TEXT_KINDS = { reading: '읽기 자료', script: '대본', lyrics: '노래·랩 가사', letter: '안내문', worksheet: '활동지', anthology: '문집', plain: '글' };
  const SRC = { excel: '엑셀·파일', paste: '붙여넣기', ai: 'AI', manual: '직접', compass: '교육과정 나침반', classos: 'CLASS·OS', writing: '글쓰기 숲', radio: '고전 라디오', convert: '변환', sample: '예시', curri: '교육과정' };

  /* ---------------- 교육과정 ---------------- */
  const C = window.MC_CURRI || { standards: [], subjects: [], areas: {} };
  const BYCODE = {}; C.standards.forEach(s => BYCODE[s.c] = s);
  const SUBJ = {}; C.subjects.forEach(s => SUBJ[s.id] = s);
  const BAND = { 2: '1~2학년', 4: '3~4학년', 6: '5~6학년' };
  const Curri = {
    data: C, BYCODE, SUBJ, BAND,
    std: c => BYCODE[c],
    area: s => (C.areas[`${s.b}|${s.s}|${s.a}`] || ''),
    band: g => g <= 2 ? 2 : g <= 4 ? 4 : 6,
    label: c => { const s = BYCODE[c]; return s ? `[${s.c}] ${s.t}` : c; },
    search(q, f) {
      f = f || {}; const words = String(q || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
      return C.standards.filter(s => {
        if (f.band && s.b !== +f.band) return false;
        if (f.subj && s.s !== f.subj) return false;
        if (!words.length) return true;
        const hay = (s.c + ' ' + s.t + ' ' + Curri.area(s) + ' ' + (SUBJ[s.s] ? SUBJ[s.s].name : '')).toLowerCase();
        return words.every(w => hay.includes(w));
      });
    },
    /** 글에서 관련 성취기준 추천 (낱말 겹침 점수) */
    suggest(text, f, n) {
      const toks = [...new Set(String(text || '').match(/[가-힣]{2,}/g) || [])].filter(w => !STOP.has(w)).slice(0, 60);
      if (!toks.length) return [];
      return C.standards.filter(s => (!f || !f.band || s.b === +f.band) && (!f || !f.subj || s.s === f.subj))
        .map(s => ({ s, sc: toks.reduce((a, w) => a + (s.t.includes(w) ? (w.length >= 3 ? 2 : 1) : 0) + (Curri.area(s).includes(w) ? 1 : 0), 0) }))
        .filter(x => x.sc > 1).sort((a, b) => b.sc - a.sc).slice(0, n || 5).map(x => x.s);
    },
    subjByName(name) { if (!name) return null; const n = String(name).replace(/\s/g, ''); return C.subjects.find(s => s.name.replace(/\s/g, '') === n || s.name.startsWith(n) || n.startsWith(s.name.replace(/\s/g, ''))) || null; }
  };
  const STOP = new Set(['있다', '한다', '이해', '활용', '수있', '하고', '하여', '통해', '대한', '관련', '방법', '알고', '여러', '다양', '자신', '생활', '탐구', '표현', '학생', '우리', '문제', '그리고', '이다', '것이', '있는', '하는', '에서', '으로', '에게']);

  /* ---------------- 저장소 ---------------- */
  const L = () => { const st = S(); if (!st.lib) st.lib = []; return st.lib; };
  const Lib = {
    TYPES, TEXT_KINDS, SRC, Curri,
    all() { return L(); },
    get(id) { return L().find(x => x.id === id); },
    add(it, opt) {
      opt = opt || {};
      const x = Object.assign({ id: 'L' + uid(), type: 'note', title: '제목 없음', sub: '', grade: S().cls.grade || '', stds: [], tags: [], from: [], src: 'manual', ts: Date.now(), body: {} }, it);
      x.upd = x.ts; x.title = String(x.title).slice(0, 80) || '제목 없음';
      L().unshift(x);
      if (!opt.silent) { Class.log('lib', `자료창고에 '${x.title}' (${TYPES[x.type].name}) 추가`); }
      State.save(opt.silent);
      MC.bus.emit('lib', x);
      return x;
    },
    update(x, patch) { Object.assign(x, patch || {}); x.upd = Date.now(); State.save(); MC.bus.emit('lib', x); return x; },
    remove(id) { const st = S(); st.lib = L().filter(x => x.id !== id); L().forEach(x => { x.from = (x.from || []).filter(f => f !== id); }); State.save(); },
    use(x, what) { x.uses = x.uses || {}; x.uses[what] = (x.uses[what] || 0) + 1; x.lastUse = Date.now(); State.save(true); },
    /** 부모 자료의 교과·학년·성취기준을 이어받아 새 자료 만들기 */
    derive(parent, it) { return Lib.add(Object.assign({ sub: parent.sub, grade: parent.grade, stds: (parent.stds || []).slice(), tags: (parent.tags || []).slice(0, 5), from: [parent.id], src: 'convert' }, it)); },
    size(x) {
      const b = x.body || {};
      if (x.type === 'quiz') return `${(b.items || []).length}문항`;
      if (x.type === 'words') return `${(b.items || []).length}개`;
      if (x.type === 'topics') return `${(b.rows || []).length}장면`;
      if (x.type === 'table') return `${(b.rows || []).length}줄`;
      if (x.type === 'stdset') return `${(b.codes || x.stds || []).length}개`;
      if (x.type === 'prompt') return TYPES.prompt.name;
      const t = b.text || ''; return `${t.length.toLocaleString()}자`;
    },
    /** 자료 내용을 사람이 읽는 글로 (AI 재료·검색·미리보기용) */
    toText(x, max) {
      const b = x.body || {}; let t = '';
      if (x.type === 'quiz') t = (b.items || []).map((q, i) => `${i + 1}. ${q.q}${q.kind === 'mc' ? '\n' + q.ch.map((c, k) => `  ${'①②③④⑤⑥'[k]} ${c}`).join('\n') : ''}\n  정답: ${Lib.answerText(q)}${q.ex ? '\n  해설: ' + q.ex : ''}`).join('\n');
      else if (x.type === 'words') t = (b.items || []).map(w => `${w.t} — ${w.d}`).join('\n');
      else if (x.type === 'topics') t = (b.rows || []).map(r => [r.g && r.g + '학년', r.subj, r.unit, r.les, r.scene].filter(Boolean).join(' / ')).join('\n');
      else if (x.type === 'table') t = [b.head || []].concat(b.rows || []).map(r => r.join('\t')).join('\n');
      else if (x.type === 'prompt') t = `${x.title}\n${b.desc || ''}\n${(b.questions || []).map(q => '- ' + q).join('\n')}`;
      else if (x.type === 'stdset') t = (b.codes || x.stds || []).map(Curri.label).join('\n');
      else t = b.text || '';
      return max ? t.slice(0, max) : t;
    },
    answerText(q) { return q.kind === 'mc' ? (q.ch[q.a] != null ? `${'①②③④⑤⑥'[q.a]} ${q.ch[q.a]}` : '') : String(q.a == null ? '' : q.a); },
    /** 연결된 자료: 같은 성취기준 · 계보 · 태그 */
    related(x) {
      const out = new Map();
      const add = (y, why) => { if (y && y.id !== x.id && !out.has(y.id)) out.set(y.id, { x: y, why }); };
      (x.from || []).forEach(id => add(Lib.get(id), '이 자료의 재료'));
      L().filter(y => (y.from || []).includes(x.id)).forEach(y => add(y, '이 자료로 만든 자료'));
      const sset = new Set(x.stds || []);
      if (sset.size) L().filter(y => (y.stds || []).some(c => sset.has(c))).forEach(y => add(y, '같은 성취기준'));
      const tset = new Set(x.tags || []);
      if (tset.size) L().filter(y => (y.tags || []).some(t => tset.has(t))).forEach(y => add(y, '같은 태그'));
      if (x.sub) L().filter(y => y.sub === x.sub && y.unit && y.unit === x.unit).forEach(y => add(y, '같은 단원'));
      return [...out.values()];
    },
    search(q, f) {
      f = f || {}; const w = String(q || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
      return L().filter(x => (!f.type || (Array.isArray(f.type) ? f.type.includes(x.type) : x.type === f.type)) && (!f.sub || x.sub === f.sub) && (!f.std || (x.stds || []).includes(f.std)) && (!f.tag || (x.tags || []).includes(f.tag)) && (!w.length || w.every(k => (x.title + ' ' + x.sub + ' ' + (x.tags || []).join(' ') + ' ' + (x.stds || []).join(' ') + ' ' + Lib.toText(x, 3000)).toLowerCase().includes(k))));
    }
  };

  /* ---------------- 표 읽기 ---------------- */
  function parseDelimited(text) {
    text = String(text || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
    const first = text.split('\n').find(l => l.trim()) || '';
    const sep = first.includes('\t') ? '\t' : (first.split(',').length >= 2 ? ',' : (first.includes('|') ? '|' : '\t'));
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; continue; }
      if (ch === '"' && cur === '') { q = true; continue; }
      if (ch === sep) { row.push(cur); cur = ''; continue; }
      if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; continue; }
      cur += ch;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return clean(rows);
  }
  function clean(rows) {
    rows = rows.map(r => r.map(c => String(c == null ? '' : c).trim())).filter(r => r.some(Boolean));
    const w = Math.max(0, ...rows.map(r => r.length));
    let last = w; while (last > 0 && rows.every(r => !r[last - 1])) last--;
    return rows.map(r => { const a = r.slice(0, last); while (a.length < last) a.push(''); return a; });
  }
  function decode(buf) {
    const u8 = new Uint8Array(buf);
    let t = new TextDecoder('utf-8').decode(u8);
    if ((t.match(/�/g) || []).length > 2) { try { t = new TextDecoder('euc-kr').decode(u8); } catch (e) { } }
    return t;
  }
  /** 파일 → { name, sheets:[{name, rows}] } */
  async function readFile(file) {
    const name = file.name || '파일';
    const buf = await file.arrayBuffer();
    if (/\.(xlsx|xlsm|xls|ods)$/i.test(name)) {
      if (!window.XLSX) throw new Error('엑셀 읽기 도구를 불러오지 못했어요.');
      const wb = XLSX.read(buf, { type: 'array' });
      return { name, sheets: wb.SheetNames.map(n => ({ name: n, rows: clean(XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '', raw: false })) })).filter(s => s.rows.length) };
    }
    const text = decode(buf);
    if (/\.(json)$/i.test(name)) return { name, json: JSON.parse(text), sheets: [] };
    if (/\.(txt|md)$/i.test(name) && !/[\t,]/.test(text.split('\n')[0])) return { name, text, sheets: [] };
    return { name, text, sheets: [{ name: name.replace(/\.[^.]+$/, ''), rows: parseDelimited(text) }] };
  }

  /* ---------------- 자동 인식 ---------------- */
  const H = {
    q: /^(문제|질문|문항|question|q|퀴즈|발문)/i,
    a: /^(정답|답|answer|a|correct|정답번호|답안)/i,
    ch: /^(보기|선지|선택|choice|option|답지|오답|①|②|③|④|[1-6]번|[가-라]\)?)\s*\d*$/i,
    ex: /^(해설|풀이|explanation|설명)/i,
    hint: /^(힌트|hint|도움말)/i, kind: /^(유형|문제유형|종류|type|형식)$/i,
    t: /^(낱말|단어|용어|어휘|개념|word|term|영어|한자|표현)/i,
    d: /^(뜻|의미|설명|정의|meaning|definition|한국어|해석)/i,
    g: /^(학년|grade)/i, sem: /^(학기|semester)/i, subj: /^(교과|과목|subject)/i, unit: /^(단원|주제|unit)/i, les: /^(차시|lesson|시간)/i, scene: /^(장면|배경|scene|활동)/i,
    no: /^(번호|no|#)$/i, name: /^(이름|성명|학생|name)/i
  };
  function headerMap(head) {
    const m = { ch: [] };
    head.forEach((h, i) => {
      const k = String(h).replace(/\s/g, '');
      if (!k) return;
      if (H.ch.test(k) && !H.a.test(k)) m.ch.push(i);
      else for (const key of ['q', 'a', 'ex', 'hint', 'kind', 't', 'd', 'g', 'sem', 'subj', 'unit', 'les', 'scene', 'no', 'name']) if (m[key] == null && H[key].test(k)) { m[key] = i; break; }
    });
    return m;
  }
  /** 표가 어떤 자료인지 맞히기 → { type, map, hasHead, why } */
  function detect(rows) {
    if (!rows.length) return { type: 'table', map: {}, hasHead: false, why: '빈 표' };
    const head = rows[0], m = headerMap(head);
    const hits = Object.keys(m).filter(k => k !== 'ch' && m[k] != null).length + (m.ch.length ? 1 : 0);
    if (hits >= 1) {
      if (m.q != null && (m.a != null || m.ch.length)) return { type: 'quiz', map: m, hasHead: true, why: `'${head[m.q]}'·'${head[m.a != null ? m.a : m.ch[0]]}' 열을 찾았어요` };
      if (m.g != null && m.unit != null) return { type: 'topics', map: m, hasHead: true, why: '학년·단원 열이 있는 차시표예요' };
      if (m.name != null && (m.no != null || head.length <= 3)) return { type: 'roster', map: m, hasHead: true, why: '번호·이름 명단이에요' };
      if (m.t != null && m.d != null) return { type: 'words', map: m, hasHead: true, why: `'${head[m.t]}'·'${head[m.d]}' 열을 찾았어요` };
      if (m.q != null) return { type: 'quiz', map: Object.assign(m, { a: m.a != null ? m.a : (m.q === 0 ? 1 : 0) }), hasHead: true, why: '문제 열을 찾았어요' };
    }
    // 머리글이 없는 경우
    const w = head.length, body = rows;
    if (w === 2 || (w >= 2 && body.every(r => r.slice(2).every(c => !c)))) {
      const left = body.map(r => r[0]), longQ = left.filter(x => x.length > 14 || /[?？]$/.test(x)).length / left.length;
      const right = body.map(r => r[1]);
      if (right.every(x => /^(o|x|O|X|○|×)$/.test(x))) return { type: 'quiz', map: { q: 0, a: 1, ch: [] }, hasHead: false, why: '문제와 O/X 정답 두 열이에요 (OX 퀴즈)' };
      if (longQ > 0.5) return { type: 'quiz', map: { q: 0, a: 1, ch: [] }, hasHead: false, why: '문제·정답 두 열이에요 (골든벨형)' };
      return { type: 'words', map: { t: 0, d: 1 }, hasHead: false, why: '낱말·뜻 두 열이에요' };
    }
    if (w >= 5 && body.every(r => /^[1-6]$/.test(r[1]) || /^[1-6]$/.test(r[r.length - 1]))) {
      const ansCol = body.every(r => /^[1-6]$/.test(r[1])) ? 1 : w - 1;
      return { type: 'quiz', map: { q: 0, a: ansCol, ch: [...Array(w).keys()].filter(i => i !== 0 && i !== ansCol) }, hasHead: false, why: '문제·정답 번호·보기 열 구성이에요 (객관식)' };
    }
    return { type: 'table', map: m, hasHead: hits > 0, why: '일반 표예요. 어떤 열이 무엇인지 정해 주면 다른 자료로 바꿀 수 있어요' };
  }
  function normAns(a, ch) {
    const s = String(a || '').trim();
    if (/^(o|○|맞음|참|true)$/i.test(s)) return { kind: 'ox', a: 'O' };
    if (/^(x|×|틀림|거짓|false)$/i.test(s)) return { kind: 'ox', a: 'X' };
    const circ = '①②③④⑤⑥'.indexOf(s[0]);
    if (ch && ch.length) {
      if (circ >= 0) return { kind: 'mc', a: circ };
      const n = parseInt(s, 10); if (/^\d+\s*(번)?$/.test(s) && n >= 1 && n <= ch.length) return { kind: 'mc', a: n - 1 };
      const abc = 'abcdef'.indexOf(s.toLowerCase()); if (s.length === 1 && abc >= 0 && abc < ch.length) return { kind: 'mc', a: abc };
      const ga = '가나다라마바'.indexOf(s[0]); if (s.length <= 2 && ga >= 0 && ga < ch.length) return { kind: 'mc', a: ga };
      const k = ch.findIndex(c => c && c.replace(/\s/g, '') === s.replace(/\s/g, '')); if (k >= 0) return { kind: 'mc', a: k };
    }
    return { kind: 'short', a: s };
  }
  /** 표 → 자료 내용 */
  function fromRows(rows, type, map, hasHead) {
    const body = hasHead ? rows.slice(1) : rows.slice();
    const get = (r, i) => i == null ? '' : (r[i] || '');
    if (type === 'quiz') {
      return {
        items: body.map(r => {
          const ch = (map.ch || []).map(i => r[i]).filter(Boolean);
          // 통합 문제 템플릿의 '유형' 열: 객관식 · OX · 단답 (없으면 정답 모양으로 알아냄)
          const kd = String(get(r, map.kind)).replace(/\s/g, '').toUpperCase();
          let n = normAns(get(r, map.a), /^(OX|○X|단답|주관|단답형|주관식|SHORT)/.test(kd) ? [] : ch);
          if (/^(OX|○X)/.test(kd) && n.kind !== 'ox') { const a = String(get(r, map.a)).trim(); n = { kind: 'ox', a: /^(x|×|틀|거짓|false|2)/i.test(a) ? 'X' : 'O' }; }
          if (/^(단답|주관|SHORT)/.test(kd)) n = { kind: 'short', a: String(get(r, map.a)).trim() };
          const it = { q: get(r, map.q), kind: n.kind, ch: n.kind === 'mc' ? ch : [], a: n.a, ex: get(r, map.ex) };
          if (map.hint != null && get(r, map.hint)) it.hint = get(r, map.hint);
          return it;
        }).filter(x => x.q)
      };
    }
    if (type === 'words') return { items: body.map(r => ({ t: get(r, map.t), d: get(r, map.d) })).filter(x => x.t) };
    if (type === 'topics') return { rows: body.map(r => ({ g: parseInt(get(r, map.g)) || '', sem: parseInt(get(r, map.sem)) || '', subj: get(r, map.subj), unit: get(r, map.unit), les: get(r, map.les), scene: get(r, map.scene) })).filter(x => x.unit || x.scene) };
    if (type === 'roster') return { items: body.map((r, i) => ({ no: parseInt(get(r, map.no)) || i + 1, name: get(r, map.name != null ? map.name : 1) })).filter(x => x.name) };
    return { head: hasHead ? rows[0] : rows[0].map((_, i) => `${i + 1}열`), rows: body };
  }

  /* ---------------- 글(붙여넣기) 인식 ---------------- */
  /** 번호 매긴 문제 글 → 퀴즈 문항 (AI 답·한글 문서·교사 직접 입력 모두 지원) */
  function parseQuizText(text) {
    const lines = String(text || '').replace(/\r/g, '').replace(/\*\*/g, '').split('\n').map(l => l.replace(/^\s*[-*•]\s*(?=\S)/, '').trim());
    const items = []; let cur = null;
    const qRe = /^(?:(?:문제|문항|Q)\s*)?(\d{1,3})\s*[.)번:]\s*(.+)$/i;
    const numCh = /^\(?([1-6])[.)]\s*(.+)$/;
    const letCh = /^\(?([a-fA-F]|[가나다라마바])[.)]\s*(.+)$/;
    const ansRe = /^(?:(?:정답|답|answer)\s*[:：)]|A\s*[:：])\s*(.+)$/i;
    const exRe = /^(?:해설|풀이|설명|explanation)\s*[:：]\s*(.+)$/i;
    const push = () => { if (cur && cur.q) items.push(cur); };
    for (const l of lines) {
      if (!l) continue;
      let m;
      if (cur && (m = l.match(ansRe))) { cur._a = m[1].trim(); continue; }
      if (cur && (m = l.match(exRe))) { cur.ex = m[1].trim(); continue; }
      if (cur && !cur._a && /^[①②③④⑤⑥]/.test(l)) { l.split(/(?=[①②③④⑤⑥])/).forEach(p => { const t = p.replace(/^[①②③④⑤⑥]\s*/, '').trim(); if (t) cur.ch.push(t); }); continue; }
      if (cur && !cur._a && (m = l.match(letCh))) { cur.ch.push(m[2].trim()); continue; }
      if (cur && !cur._a && (m = l.match(numCh)) && +m[1] === cur.ch.length + 1 && (cur.ch.length > 0 || +m[1] !== cur.n + 1)) { cur.ch.push(m[2].trim()); continue; }
      if ((m = l.match(qRe))) { push(); cur = { n: +m[1], q: m[2].trim(), ch: [], ex: '' }; continue; }
      if (cur && !cur._a && !cur.ch.length) cur.q += ' ' + l;
    }
    push();
    return items.map(it => {
      const a = String(it._a || '').trim();
      const head = a.split(/[\s(（,]/)[0] || a;
      if (it.ch.length) {
        let n = normAns(head, it.ch);
        if (n.kind !== 'mc') { const k = it.ch.findIndex(c => a.includes(c)); n = k >= 0 ? { kind: 'mc', a: k } : { kind: 'mc', a: 0 }; }
        return { q: it.q, kind: 'mc', ch: it.ch, a: n.a, ex: it.ex };
      }
      const n = normAns(head, []);
      if (n.kind === 'ox') return { q: it.q, kind: 'ox', ch: [], a: n.a, ex: it.ex };
      return { q: it.q, kind: 'short', ch: [], a: a, ex: it.ex };
    }).filter(x => x.q);
  }
  function parseWordsText(text) {
    return String(text || '').replace(/\r/g, '').split('\n').map(l => l.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, '').trim()).filter(Boolean).map(l => {
      const m = l.split(/\s*(?:\t|\||:|：| - | — | – |=)\s*/); return m.length >= 2 ? { t: m[0].trim(), d: m.slice(1).join(' ').trim() } : null;
    }).filter(Boolean);
  }
  /** 붙여넣은 글이 무엇인지 맞히기 */
  function sniff(text) {
    const t = String(text || '').trim();
    if (!t) return { type: 'text' };
    const lines = t.split('\n').filter(x => x.trim());
    const tabby = lines.filter(l => l.includes('\t')).length >= Math.max(2, lines.length * 0.6);
    if (tabby) { const rows = parseDelimited(t); return { type: 'rows', rows, det: detect(rows) }; }
    const qz = parseQuizText(t);
    if (qz.length >= 2 && qz.filter(q => q.ch.length || q.a !== '' && q.a != null).length >= qz.length * 0.6) return { type: 'quiz', items: qz };
    const ws = parseWordsText(t);
    if (ws.length >= 3 && ws.length >= lines.length * 0.7 && ws.every(w => w.t.length <= 20)) return { type: 'words', items: ws };
    const csvish = lines.length >= 2 && lines.every(l => l.split(',').length >= 3);
    if (csvish) { const rows = parseDelimited(t); return { type: 'rows', rows, det: detect(rows) }; }
    return { type: 'text' };
  }

  /* ---------------- 변환 ---------------- */
  const Convert = {
    /** 낱말 카드 → 객관식 퀴즈 (다른 낱말의 뜻을 오답으로) */
    wordsToQuiz(items, mode) {
      const ws = items.filter(w => w.t && w.d);
      return shuffle(ws).map(w => {
        const others = shuffle(ws.filter(x => x !== w));
        if (mode === 'term') { const ch = shuffle([w.t, ...others.slice(0, 3).map(x => x.t)]); return { q: `'${w.d}'에 알맞은 낱말은?`, kind: 'mc', ch, a: ch.indexOf(w.t), ex: '' }; }
        if (mode === 'short') return { q: `'${w.d}' — 이 뜻을 가진 낱말은?`, kind: 'short', ch: [], a: w.t, ex: '' };
        const ch = shuffle([w.d, ...others.slice(0, 3).map(x => x.d)]); return { q: `'${w.t}'의 뜻으로 알맞은 것은?`, kind: 'mc', ch, a: ch.indexOf(w.d), ex: '' };
      });
    },
    quizToWords(items) { return items.map(q => ({ t: Lib.answerText(q).replace(/^[①-⑥]\s*/, ''), d: q.q })).filter(w => w.t); },
    tableTo(type, body, map) { const rows = [body.head].concat(body.rows); return fromRows(rows, type, map, true); },
    /** 차시표 → 글감 목록 등 확장 가능 */
  };

  /* ---------------- 내보내기 ---------------- */
  const noComma = s => String(s == null ? '' : s).replace(/[,\n\r]+/g, m => m.includes(',') ? '，' : ' ').trim();
  const csvCell = s => { s = String(s == null ? '' : s); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const Export = {
    /** ZEP 골든벨: A열 문제, B열 정답 (문제 60자·정답 20자, 최대 100문제) */
    zepGolden(x) {
      const its = (x.body.items || []).slice(0, 100);
      const warn = its.filter(q => q.q.length > 60 || String(Export.plainAnswer(q)).length > 20).length;
      return { csv: its.map(q => [noComma(q.q), noComma(Export.plainAnswer(q))].join(',')).join('\n'), count: its.length, warn, note: warn ? `${warn}문항이 ZEP 글자 수(문제 60자·정답 20자)를 넘어요. 올린 뒤 잘리지 않았는지 확인하세요.` : '' };
    },
    /** ZEP OX: A열 문제, B열 O 또는 X */
    zepOX(x) {
      const its = (x.body.items || []).filter(q => q.kind === 'ox');
      return { csv: its.map(q => [noComma(q.q), q.a === 'O' ? 'O' : 'X'].join(',')).join('\n'), count: its.length, warn: 0, note: its.length ? '' : 'OX 문항이 없어요. OX 문항으로 바꾸거나 골든벨 파일을 쓰세요.' };
    },
    /** ZEP 객관식(학교 퀴즈룸 등): 문제, 정답 번호, 선지1~4 */
    zepMC(x) {
      const its = (x.body.items || []).filter(q => q.kind === 'mc' && q.ch.length >= 2);
      return { csv: its.map(q => { const ch = q.ch.slice(0, 4); while (ch.length < 4) ch.push(''); return [noComma(q.q), q.a + 1, ...ch.map(noComma)].join(','); }).join('\n'), count: its.length, warn: its.filter(q => q.ch.length > 4 || q.a > 3).length, note: '' };
    },
    plainAnswer(q) { return q.kind === 'mc' ? (q.ch[q.a] || '') : String(q.a == null ? '' : q.a); },
    /** 범용 엑셀 (다시 불러오기 가능한 형식) */
    quizRows(x) { return [['번호', '문제', '유형', '보기1', '보기2', '보기3', '보기4', '정답', '해설']].concat((x.body.items || []).map((q, i) => { const ch = q.ch.slice(0, 4); while (ch.length < 4) ch.push(''); return [i + 1, q.q, { mc: '객관식', ox: 'OX', short: '단답' }[q.kind], ...ch, q.kind === 'mc' ? q.a + 1 : q.a, q.ex || '']; })); },
    rowsOf(x) {
      const b = x.body;
      if (x.type === 'quiz') return Export.quizRows(x);
      if (x.type === 'words') return [['낱말', '뜻']].concat(b.items.map(w => [w.t, w.d]));
      if (x.type === 'topics') return [['학년', '학기', '교과', '단원', '차시', '장면']].concat(b.rows.map(r => [r.g, r.sem, r.subj, r.unit, r.les, r.scene]));
      if (x.type === 'table') return [b.head].concat(b.rows);
      return [['내용']].concat(Lib.toText(x).split('\n').map(l => [l]));
    },
    xlsx(x) {
      const rows = Export.rowsOf(x);
      if (!window.XLSX) { UI.download(fname(x) + '.csv', '﻿' + rows.map(r => r.map(csvCell).join(',')).join('\n'), 'text/csv'); return; }
      const ws = XLSX.utils.aoa_to_sheet(rows); ws['!cols'] = rows[0].map((_, i) => ({ wch: i === 1 ? 48 : 14 }));
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, TYPES[x.type].name.slice(0, 30));
      const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      UI.download(fname(x) + '.xlsx', new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    },
    csv(name, text, bom) { UI.download(name, (bom ? '﻿' : '') + text, 'text/csv;charset=utf-8'); },
    /** VoiceCanvas용 대본 — '이름: 대사' 화자 형식과 [쉼 n] 태그 */
    voiceScript(x, o) {
      o = o || {}; const b = x.body, gap = o.gap || 4;
      if (x.type === 'quiz') return [`선생님: ${x.title} 문제를 시작합니다. 잘 듣고 답을 적어 보세요.`, ...b.items.map((q, i) => `선생님: ${i + 1}번. ${q.q}${q.kind === 'mc' ? ' ' + q.ch.map((c, k) => `${k + 1}번, ${c}.`).join(' ') : q.kind === 'ox' ? ' 맞으면 오, 틀리면 엑스.' : ''} [쉼 ${gap}]`), ...(o.answers ? ['선생님: 이제 정답을 알려 줄게요.', ...b.items.map((q, i) => `선생님: ${i + 1}번 정답은 ${Export.plainAnswer(q)}입니다.`)] : [])].join('\n');
      if (x.type === 'words') return [`선생님: 받아쓰기를 시작합니다.`, ...b.items.map((w, i) => `선생님: ${i + 1}번. ${w.t}. [쉼 1.5] ${w.t}. [쉼 ${gap}]`)].join('\n');
      return Lib.toText(x);
    },
    /** 크로마키 교실무대 CSV 형식: 학년,학기,교과,단원,차시,장면 */
    chromaCSV(x) {
      const g = parseInt(x.grade) || parseInt(S().cls.grade) || 3;
      let rows = [];
      if (x.type === 'topics') rows = x.body.rows;
      else if (x.type === 'lesson') rows = (x.body.text || '').split('\n').filter(l => /^\s*(\d+차시|\d+[.)])/.test(l)).map((l, i) => ({ g, sem: '', subj: x.sub, unit: x.title, les: `${i + 1}차시`, scene: l.replace(/^\s*(\d+차시|\d+[.)])\s*[:：-]?\s*/, '').slice(0, 40) }));
      else if (x.type === 'quiz' || x.type === 'words') rows = [{ g, sem: '', subj: x.sub, unit: x.title, les: '1차시', scene: x.title }];
      rows = rows.map(r => ({ ...r, g: r.g || g, subj: r.subj || x.sub || '교사 등록', unit: r.unit || x.title }));
      return ['학년,학기,교과,단원,차시,장면'].concat(rows.map(r => [r.g, r.sem || '', r.subj, r.unit, r.les || '', r.scene || r.les || r.unit].map(csvCell).join(','))).join('\n');
    },
    /** 학습지 인쇄 (문제지 + 정답지) */
    print(x, o) {
      o = o || {}; const st = S(), b = x.body;
      let main = '';
      if (x.type === 'quiz') main = b.items.map((q, i) => `<div class="q"><b>${i + 1}.</b> ${esc(q.q)}${q.kind === 'mc' ? `<ol class="ch">${q.ch.map((c, k) => `<li><span>${'①②③④⑤⑥'[k]}</span> ${esc(c)}</li>`).join('')}</ol>` : q.kind === 'ox' ? '<div class="ox">( O · X )</div>' : '<div class="line"></div>'}</div>`).join('');
      else if (x.type === 'words') main = `<table class="w"><tr><th>낱말</th><th>뜻</th></tr>${b.items.map(w => `<tr><td>${esc(w.t)}</td><td>${o.blank ? '' : esc(w.d)}</td></tr>`).join('')}</table>`;
      else if (x.type === 'prompt') main = `<p>${esc(b.desc || '')}</p><ul>${(b.questions || []).map(q => `<li>${esc(q)}</li>`).join('')}</ul>${'<div class="line"></div>'.repeat(14)}`;
      else main = `<div class="txt">${esc(Lib.toText(x)).replace(/\n/g, '<br>')}</div>`;
      const ans = x.type === 'quiz' ? `<div class="ans"><h2>정답</h2>${b.items.map((q, i) => `<span><b>${i + 1}</b> ${esc(Export.plainAnswer(q))}${q.ex ? ` <em>${esc(q.ex)}</em>` : ''}</span>`).join('')}</div>` : '';
      const html = `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${esc(x.title)}</title><style>
        body{font-family:'Pretendard','Malgun Gothic',sans-serif;max-width:760px;margin:24px auto;padding:0 20px;color:#111;line-height:1.6}
        header{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #111;padding-bottom:8px;margin-bottom:18px}
        h1{font-size:22px;margin:0}.who{font-size:14px}.who span{display:inline-block;border-bottom:1px solid #111;min-width:90px;margin-left:6px}
        .q{margin:0 0 18px;break-inside:avoid}.ch{list-style:none;padding:0;margin:6px 0 0 18px;display:grid;grid-template-columns:1fr 1fr;gap:4px 18px}.ch span{font-weight:700}
        .ox{margin:6px 0 0 18px;font-weight:700}.line{border-bottom:1px solid #999;height:28px;margin:4px 0 0 18px}
        table.w{width:100%;border-collapse:collapse}table.w td,table.w th{border:1px solid #999;padding:8px;text-align:left}table.w td:first-child{width:30%;font-weight:700}
        .ans{page-break-before:always}.ans span{display:block;margin:4px 0}.ans em{color:#555;font-style:normal;font-size:13px}
        .tag{font-size:12px;color:#666}@media print{.noprint{display:none}}
        .noprint{position:fixed;right:16px;top:16px}.noprint button{font:inherit;padding:8px 14px;border-radius:8px;border:0;background:#17342b;color:#fff;font-weight:700;cursor:pointer}
      </style></head><body><div class="noprint"><button onclick="print()">인쇄 · PDF 저장</button></div>
      <header><div><div class="tag">${esc([st.cls.school, st.cls.name, x.sub].filter(Boolean).join(' · '))}</div><h1>${esc(x.title)}</h1></div><div class="who">번호<span></span> 이름<span></span></div></header>
      ${(x.stds || []).length ? `<p class="tag">성취기준 ${x.stds.map(esc).join(', ')}</p>` : ''}${main}${o.noAnswer ? '' : ans}</body></html>`;
      const w = window.open('', '_blank');
      if (!w) { UI.toast('새 창이 막혔어요. 브라우저에서 팝업을 허용해 주세요.'); return; }
      w.document.write(html); w.document.close();
      Lib.use(x, 'print');
    }
  };
  function fname(x) { return String(x.title || '자료').replace(/[\\/:*?"<>|]/g, '_').slice(0, 40); }

  /* ---------------- AI 레시피 ---------------- */
  const QUIZ_FMT = `1. 문제
① 보기 ② 보기 ③ 보기 ④ 보기
정답: ②
해설: 한 문장

(OX 문제는 보기 없이 '정답: O' 또는 '정답: X', 단답형은 보기 없이 '정답: 낱말')`;
  function material(ctx) {
    const parts = [];
    if (ctx.grade) parts.push(`대상: 초등학교 ${ctx.grade}학년`);
    if (ctx.sub) parts.push(`교과: ${ctx.sub}`);
    if (ctx.topic) parts.push(`주제·단원: ${ctx.topic}`);
    if (ctx.stds && ctx.stds.length) parts.push('관련 성취기준:\n' + ctx.stds.map(Curri.label).join('\n'));
    (ctx.src || []).forEach(x => parts.push(`[재료 자료: ${x.title} · ${TYPES[x.type].name}]\n${Lib.toText(x, 6000)}`));
    if (ctx.extra) parts.push(`추가 요청: ${ctx.extra}`);
    return parts.join('\n\n');
  }
  const RECIPES = [
    { id: 'quiz', icon: '❓', name: '형성평가 문항', out: 'quiz', desc: '객관식·OX·단답 문항과 정답·해설', opts: { n: 10, mix: '객관식 위주로 OX 2문항 포함' },
      prompt: (c, o) => `${material(c)}\n\n위 내용으로 초등학생용 형성평가 ${o.n || 10}문항을 만드세요. 구성: ${o.mix || '객관식 위주'}. 보기는 4개, 정답이 한쪽 번호에 몰리지 않게 하세요. 아래 형식만 쓰세요.\n\n${QUIZ_FMT}`,
      sample: QUIZ_FMT, parse: t => ({ items: parseQuizText(t) }), ok: b => b.items.length > 0 },
    { id: 'words', icon: '🔤', name: '핵심 낱말 카드', out: 'words', desc: '꼭 알아야 할 낱말과 쉬운 뜻', opts: { n: 12 },
      prompt: (c, o) => `${material(c)}\n\n위 내용에서 학생이 꼭 알아야 할 핵심 낱말 ${o.n || 12}개를 고르고 학년 수준에 맞는 쉬운 뜻을 쓰세요. 한 줄에 하나씩 '낱말 | 뜻' 형식만 쓰세요.`,
      sample: '광합성 | 식물이 빛을 받아 양분을 만드는 일\n잎맥 | 잎에 퍼져 있는 줄기 모양의 관', parse: t => ({ items: parseWordsText(t) }), ok: b => b.items.length > 0 },
    { id: 'reading', icon: '📄', name: '읽기 자료', out: 'text', kind: 'reading', desc: '학년 수준에 맞춘 지문', opts: { len: 600 },
      prompt: (c, o) => `${material(c)}\n\n위 내용을 바탕으로 학생이 읽을 설명 글을 약 ${o.len || 600}자로 쓰세요. 첫 줄은 제목, 문단은 빈 줄로 나누세요. 어려운 낱말은 쉽게 풀어 쓰세요.`, parse: t => ({ text: t.trim(), kind: 'reading' }), ok: b => b.text.length > 20 },
    { id: 'lesson', icon: '🧭', name: '수업 계획 (40분)', out: 'lesson', desc: '도입·전개·정리 흐름과 활동', opts: {},
      prompt: c => `${material(c)}\n\n40분 수업 계획을 쓰세요. 형식:\n학습 목표: 한 문장\n도입 (5분): 활동\n전개1 (15분): 활동\n전개2 (15분): 활동\n정리 (5분): 활동\n평가: 관찰·확인 방법\n준비물: 목록\n필요하면 이 프로그램의 기능(퀴즈쇼, 모둠 나누기, 학생 키오스크, 글쓰기 숲, VoiceCanvas 음성, 크로마키 무대)을 활동에 넣어 주세요.`,
      parse: t => ({ text: t.trim(), goal: ((t.match(/학습\s*목표\s*[:：]\s*(.+)/) || [])[1] || '').trim() }), ok: b => b.text.length > 20 },
    { id: 'unitplan', icon: '🗓️', name: '단원 차시 계획', out: 'topics', desc: '차시별 활동 장면 (크로마키 배경·시간표 주제로)', opts: { n: 6 },
      prompt: (c, o) => `${material(c)}\n\n이 단원을 ${o.n || 6}차시로 나누어 차시별 핵심 활동 장면을 정하세요. CSV 형식으로만 쓰세요. 첫 줄은 머리글입니다.\n학년,학기,교과,단원,차시,장면\n${c.grade || 3},1,${c.sub || '국어'},${c.topic || '단원 이름'},1차시,장면 설명(20자 이내)`,
      parse: t => { const rows = parseDelimited(t.replace(/```\w*|```/g, '')); const d = detect(rows); return d.type === 'topics' ? fromRows(rows, 'topics', d.map, true) : { rows: [] }; }, ok: b => b.rows.length > 0 },
    { id: 'prompt', icon: '✏️', name: '글감', out: 'prompt', desc: '글쓰기 숲에서 바로 낼 글쓰기 과제', opts: {},
      prompt: c => `${material(c)}\n\n위 내용과 연결된 초등학생 글쓰기 글감 1개를 만드세요. JSON 한 개만 쓰세요.\n{"title":"글감 제목","genre":"diary|life|explain|argument|review|poem|letter|travel|observe|report|essay|free 중 하나","desc":"학생에게 주는 안내 한두 문장","questions":["생각을 여는 질문 3개"],"minChars":200}`,
      sample: '{"title":"…","genre":"explain","desc":"…","questions":["…","…","…"],"minChars":200}',
      parse: t => { const j = MC.AI.json(t) || {}; return { title: j.title, genre: j.genre || 'free', desc: j.desc || '', questions: (j.questions || []).slice(0, 5), min: +j.minChars || 200 }; }, ok: b => !!b.desc },
    { id: 'script', icon: '🎭', name: '역할극·발표 대본', out: 'text', kind: 'script', desc: 'VoiceCanvas에서 화자별 목소리로', opts: { n: 3 },
      prompt: (c, o) => `${material(c)}\n\n위 내용을 배우는 짧은 역할극 대본을 쓰세요. 등장인물 ${o.n || 3}명, 2~3분 분량. 모든 줄은 '이름: 대사' 형식으로, 지문은 쓰지 마세요.`,
      sample: '해설: 오늘은 물의 여행을 따라가 볼까요?\n물방울: 나는 바다에서 왔어!', parse: t => ({ text: t.trim(), kind: 'script' }), ok: b => b.text.length > 20 },
    { id: 'song', icon: '🎵', name: '노래·랩 가사', out: 'text', kind: 'lyrics', desc: '개념 암기송 (소리랩·랩 스튜디오로)', opts: {},
      prompt: c => `${material(c)}\n\n위 핵심 개념을 외우기 쉬운 초등학생용 노래 가사를 쓰세요. [verse], [chorus] 표시를 넣고, 후렴은 짧고 반복되게. 마지막 줄에 '스타일: 장르, 분위기, 빠르기'를 한 줄로 적으세요.`,
      parse: t => ({ text: t.trim(), kind: 'lyrics' }), ok: b => b.text.length > 20 },
    { id: 'worksheet', icon: '📝', name: '활동지', out: 'text', kind: 'worksheet', desc: '생각 열기·활동·정리 칸', opts: {},
      prompt: c => `${material(c)}\n\n위 내용으로 A4 한 장 분량의 활동지를 쓰세요. 구성: 제목 / 생각 열기 질문 / 활동 1·2 (학생이 채울 빈칸은 '______'로) / 스스로 평가 (3문항). 마크다운 기호는 쓰지 마세요.`, parse: t => ({ text: t.trim(), kind: 'worksheet' }), ok: b => b.text.length > 20 },
    { id: 'rubric', icon: '📊', name: '평가 기준표', out: 'note', desc: '상·중·하 수준별 채점 기준', opts: {},
      prompt: c => `${material(c)}\n\n이 활동의 수행평가 채점 기준표를 쓰세요. 평가 요소 3~4개, 요소마다 '잘함/보통/노력 필요' 수준 설명을 한 줄씩. 표 대신 다음 형식:\n■ 평가 요소 (배점)\n  잘함: …\n  보통: …\n  노력 필요: …`, parse: t => ({ text: t.trim() }), ok: b => b.text.length > 20 },
    { id: 'letter', icon: '✉️', name: '가정통신문', out: 'text', kind: 'letter', desc: '학부모 안내문 초안', opts: {},
      prompt: c => `${material(c)}\n\n위 내용으로 학부모님께 보내는 가정통신문을 쓰세요. 정중하고 따뜻하게, 인사-안내 내용-부탁 말씀-맺음 순서로 500자 안팎. 학교명·날짜 자리는 ○○로 비워 두세요.`, parse: t => ({ text: t.trim(), kind: 'letter' }), ok: b => b.text.length > 20 },
    { id: 'remedial', icon: '🩹', name: '보충 학습 자료', out: 'text', kind: 'worksheet', desc: '많이 틀린 문항을 다시 익히는 자료', opts: {},
      prompt: c => `${material(c)}\n\n위 퀴즈에서 학생들이 많이 틀린 개념을 쉽게 다시 설명하고, 확인 문제 3개를 덧붙이세요. 확인 문제는 '1. 문제 / 정답: …' 형식으로.`, parse: t => ({ text: t.trim(), kind: 'worksheet' }), ok: b => b.text.length > 20 }
  ];
  /** 학생 기록 기반 레시피 (세특·행발·상담 요약) */
  function studentFacts(sid) {
    const st = S(), s = Class.byId(sid);
    const pts = st.points.filter(p => p.sid === sid && p.amt > 0);
    const reasons = {}; pts.forEach(p => reasons[p.reason] = (reasons[p.reason] || 0) + 1);
    const top = Object.entries(reasons).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([r, n]) => `${r} ${n}회`).join(', ');
    const tasks = (st.tasks || []).map(t => { const v = (st.taskSt[t.id] || {})[sid]; return v && v !== '-' ? `${t.title}(${v === 'A' ? '잘함' : v === 'B' ? '보통' : '노력'})` : null; }).filter(Boolean).join(', ');
    const writes = (st.writings || []).filter(w => w.sid === sid && w.status !== 'draft').map(w => `${w.title}${w.fb ? `(총점 ${w.fb.total})` : ''}`).join(', ');
    const qz = (st.quizRes || []).filter(r => r.sid === sid).map(r => `${(Lib.get(r.lib) || {}).title || '퀴즈'} ${r.score}/${r.total}`).slice(0, 6).join(', ');
    const role = s.role ? `1인 1역: ${s.role}` : '';
    return [`학생: ${s.name}`, role, s.memo ? `교사 메모: ${s.memo}` : '', top ? `칭찬 기록: ${top}` : '', tasks ? `과제 평가: ${tasks}` : '', writes ? `글쓰기: ${writes}` : '', qz ? `퀴즈: ${qz}` : ''].filter(Boolean).join('\n');
  }
  const STUDENT_RECIPES = [
    { id: 'setuk', icon: '🖋️', name: '교과 세특 초안', desc: '학생 기록을 바탕으로 교과 세부능력 및 특기사항',
      prompt: (sid, extra) => `${studentFacts(sid)}${extra ? '\n교과·관찰 메모: ' + extra : ''}\n\n위 기록만 근거로 학교생활기록부 교과 세부능력 및 특기사항 초안을 쓰세요. 300자 안팎, '~함.' 문체, 학생 이름은 쓰지 말고, 기록에 없는 사실은 지어내지 마세요.` },
    { id: 'behavior', icon: '🌱', name: '행동특성 종합의견', desc: '1년간 칭찬·역할·과제 기록으로',
      prompt: (sid, extra) => `${studentFacts(sid)}${extra ? '\n관찰 메모: ' + extra : ''}\n\n위 기록만 근거로 행동특성 및 종합의견 초안을 쓰세요. 350자 안팎, '~함.' 문체, 장점 중심으로 성장 가능성을 담고, 학생 이름은 쓰지 마세요.` },
    { id: 'parentnote', icon: '💌', name: '학부모 상담 메모', desc: '상담 전 준비 자료',
      prompt: (sid, extra) => `${studentFacts(sid)}${extra ? '\n상담 주제: ' + extra : ''}\n\n학부모 상담 전에 교사가 참고할 메모를 쓰세요: 학교생활 요약 3줄, 칭찬할 점 3가지, 함께 지도할 점 1~2가지(부드러운 표현), 가정에서 도와줄 방법.` }
  ];
  /** 레시피 실행 → 자료창고에 저장 → 저장된 자료 반환 */
  async function runRecipe(r, ctx, opts) {
    opts = Object.assign({}, r.opts || {}, opts || {});
    const text = await MC.AI.ask({ title: `AI로 ${r.name} 만들기`, prompt: r.prompt(ctx, opts), sample: r.sample, fallback: r.fallback });
    if (!text) return null;
    const body = r.parse(text);
    if (!r.ok(body)) {
      UI.modal({ title: '답을 자료로 정리하지 못했어요', sub: '형식이 많이 달라요. 메모로 저장할게요. 내용을 확인한 뒤 고쳐 쓰세요.', buttons: [{ label: '확인' }] });
      return Lib.add({ type: 'note', title: `${r.name} (AI 답)`, body: { text }, src: 'ai', sub: ctx.sub || '', grade: ctx.grade || '', stds: ctx.stds || [], from: (ctx.src || []).map(x => x.id), tags: ['AI'] });
    }
    let title = ctx.title || (r.out === 'prompt' && body.title) || `${ctx.topic || (ctx.src && ctx.src[0] && ctx.src[0].title) || ctx.sub || '새'} ${r.name}`;
    if (r.out === 'text' || r.out === 'lesson') { const first = (body.text.split('\n')[0] || '').replace(/^#+\s*|제목\s*[:：]\s*/g, '').trim(); if (!ctx.title && first.length > 2 && first.length < 40 && r.id === 'reading') title = first; }
    if (r.out === 'prompt') delete body.title;
    return Lib.add({ type: r.out, title, body, src: 'ai', sub: ctx.sub || '', grade: ctx.grade || '', stds: (ctx.stds || []).slice(), from: (ctx.src || []).map(x => x.id), tags: ['AI', r.name], unit: ctx.topic || '' });
  }

  Object.assign(Lib, { readFile, parseDelimited, detect, headerMap, fromRows, parseQuizText, parseWordsText, sniff, Convert, Export, RECIPES, STUDENT_RECIPES, runRecipe, material, studentFacts, normAns, fname });
  MC.Lib = Lib; MC.Curri = Curri;
})();
