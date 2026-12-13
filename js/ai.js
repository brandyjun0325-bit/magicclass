/* 매직클래스 AI — 누구나 쓰는 두 가지 방법
   ① 키 없이: 부탁할 말(프롬프트)을 복사 → ChatGPT·Gemini·Claude에 붙여넣기 → 답을 다시 붙여넣기 (무료)
   ② 키 연결: 설정에서 키를 한 번 넣으면 버튼 한 번으로 바로 만들어져요 (Gemini는 무료 키로 시작 가능)
   - 키는 학급 백업 파일에 들어가지 않고 이 브라우저에만 저장돼요.
   - 학생 이름은 보내기 전에 [학생03]처럼 바꾸고, 답을 받은 뒤 되돌려요. */
(function () {
  'use strict';
  const { esc, UI, icon, Class } = MC;
  const KEY = 'magicclass-plus:ai';

  const PROVIDERS = {
    gemini: {
      name: 'Google Gemini', short: 'Gemini', badge: '무료 키로 시작', color: '#1a73e8',
      keyUrl: 'https://aistudio.google.com/apikey', models: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.5-flash-lite'],
      steps: ['아래 [키 받으러 가기]를 눌러 구글 계정으로 로그인해요.', '[API 키 만들기(Create API key)]를 누르면 AIza로 시작하는 키가 나와요.', '키를 복사해서 아래 칸에 붙여넣고 [연결 확인]을 누르면 끝!'],
      note: '무료 사용량 안에서는 비용이 들지 않아요. 무료 사용분은 구글이 품질 개선에 활용할 수 있으니 학생 개인정보는 넣지 마세요.'
    },
    openai: {
      name: 'OpenAI (ChatGPT)', short: 'ChatGPT', badge: '사용량만큼 결제', color: '#10a37f',
      keyUrl: 'https://platform.openai.com/api-keys', models: ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4.1', 'gpt-4o'],
      steps: ['[키 받으러 가기] → OpenAI 플랫폼에 로그인해요.', '[Create new secret key]로 sk-로 시작하는 키를 만들어요.', '결제 수단 등록(크레딧 충전)이 되어 있어야 동작해요.'],
      note: 'ChatGPT 유료 구독과 API 결제는 별개예요.'
    },
    claude: {
      name: 'Anthropic Claude', short: 'Claude', badge: '사용량만큼 결제', color: '#d97757',
      keyUrl: 'https://console.anthropic.com/settings/keys', models: ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'],
      steps: ['[키 받으러 가기] → Claude 콘솔에 로그인해요.', '[Create Key]로 sk-ant-로 시작하는 키를 만들어요.', '크레딧이 충전되어 있어야 동작해요.'],
      note: '빠르고 저렴하게 쓰려면 모델에서 claude-haiku-5-5를 고르세요.'
    },
    custom: {
      name: 'OpenAI 호환 (학교·기관 게이트웨이)', short: '호환 API', badge: '고급', color: '#64748b',
      keyUrl: '', models: [], editBase: true,
      steps: ['학교·교육청에서 받은 주소(…/v1)와 키, 모델 이름을 넣어요.', 'Upstage, OpenRouter, Groq, LM Studio 같은 OpenAI 형식 API를 쓸 수 있어요.'],
      note: ''
    }
  };
  const SITES = [
    { name: 'ChatGPT', url: 'https://chatgpt.com/', q: p => 'https://chatgpt.com/?q=' + encodeURIComponent(p) },
    { name: 'Gemini', url: 'https://gemini.google.com/app', q: null },
    { name: 'Claude', url: 'https://claude.ai/new', q: p => 'https://claude.ai/new?q=' + encodeURIComponent(p) }
  ];

  function load() {
    let c = null;
    try { c = JSON.parse(localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || 'null'); } catch (e) { }
    return Object.assign({ provider: 'gemini', model: '', keys: {}, base: '', mask: true, session: false, effort: 'low' }, c || {});
  }
  function store(c) {
    try {
      const s = JSON.stringify(c);
      if (c.session) { sessionStorage.setItem(KEY, s); localStorage.setItem(KEY, JSON.stringify({ ...c, keys: {} })); }
      else { localStorage.setItem(KEY, s); sessionStorage.removeItem(KEY); }
    } catch (e) { }
    MC.bus.emit('ai');
  }
  const cfg = () => load();
  const ready = () => { const c = cfg(); return !!(c.keys[c.provider] && (c.provider !== 'custom' || c.base)); };
  const modelOf = c => c.model && (PROVIDERS[c.provider].models.includes(c.model) || c.provider === 'custom' || c.customModel) ? c.model : (PROVIDERS[c.provider].models[0] || c.model);

  /* ---------- 학생 이름 가명 처리 ---------- */
  function maskMap() {
    const list = Class.students().slice().sort((a, b) => b.name.length - a.name.length);
    const pairs = [];
    list.forEach(s => {
      const tag = `[학생${String(s.no).padStart(2, '0')}]`;
      pairs.push([s.name, tag]);
      if (s.name.length === 3) pairs.push([s.name.slice(1), tag]);
    });
    return pairs;
  }
  function mask(text) {
    if (!cfg().mask || !text) return text;
    let t = String(text);
    maskMap().forEach(([n, tag]) => { if (n.length >= 2) t = t.split(n).join(tag); });
    return t;
  }
  function unmask(text) {
    if (!text) return text;
    return String(text).replace(/\[학생(\d{1,2})\]/g, (m, n) => { const s = Class.students().find(x => x.no === +n); return s ? s.name : m; });
  }

  /* ---------- 호출 ---------- */
  async function http(url, opt, ms) {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), ms || 90000);
    try {
      const r = await fetch(url, { ...opt, signal: ctrl.signal });
      const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch (e) { }
      if (!r.ok) {
        const m = (j && (j.error && (j.error.message || j.error.type) || j.message)) || txt.slice(0, 200) || ('HTTP ' + r.status);
        const e = new Error(friendly(r.status, m)); e.status = r.status; throw e;
      }
      return j;
    } catch (e) {
      if (e.name === 'AbortError') throw new Error('응답이 너무 오래 걸려 멈췄어요. 잠시 뒤 다시 해 보세요.');
      if (e instanceof TypeError) throw new Error('AI 서버에 연결하지 못했어요. 인터넷 연결이나 학교 방화벽을 확인해 주세요.');
      throw e;
    } finally { clearTimeout(t); }
  }
  function friendly(status, m) {
    if (status === 400 && /API key|api_key|API_KEY/i.test(m)) return '키가 올바르지 않아요. 다시 복사해서 넣어 주세요.';
    if (status === 401 || status === 403) return '키가 올바르지 않거나 권한이 없어요. (' + m + ')';
    if (status === 429) return '사용량 한도에 걸렸어요. 1~2분 뒤 다시 하거나 결제·무료 한도를 확인해 주세요.';
    if (status === 404) return '모델 이름을 찾지 못했어요. 설정 → AI 연결에서 다른 모델을 골라 주세요. (' + m + ')';
    if (status >= 500) return 'AI 서버가 바빠요. 잠시 뒤 다시 해 주세요.';
    return m;
  }
  async function call(system, prompt, c) {
    c = c || cfg();
    const key = c.keys[c.provider], model = modelOf(c);
    if (c.provider === 'gemini') {
      const j = await http(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: prompt }] }] })
      });
      const cand = j && j.candidates && j.candidates[0];
      if (!cand) throw new Error((j && j.promptFeedback && j.promptFeedback.blockReason) ? '안전 기준 때문에 답을 받지 못했어요. 표현을 바꿔 보세요.' : '빈 답이 왔어요.');
      return (cand.content && cand.content.parts || []).map(p => p.text || '').join('');
    }
    if (c.provider === 'claude') {
      const body = { model, max_tokens: 16000, system, messages: [{ role: 'user', content: prompt }], output_config: { effort: c.effort || 'low' } };
      const headers = { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' };
      if (/^claude-(opus-5-5|sonnet-5-5|opus-5|fable)/.test(model)) { body.fallbacks = 'default'; headers['anthropic-beta'] = 'server-side-fallback-2026-07-01'; }
      const j = await http('https://api.anthropic.com/v1/messages', { method: 'POST', headers, body: JSON.stringify(body) }, 180000);
      if (j.stop_reason === 'refusal') throw new Error('AI가 이 요청에는 답하지 않았어요. 표현을 바꿔 다시 해 보세요.');
      return (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    }
    const base = c.provider === 'custom' ? String(c.base || '').replace(/\/+$/, '') : 'https://api.openai.com/v1';
    const j = await http(base + '/chat/completions', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({ model, messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }] })
    });
    return j.choices && j.choices[0] && j.choices[0].message ? j.choices[0].message.content : '';
  }

  const SYS = '당신은 대한민국 초등학교 선생님의 수업 자료 제작 도우미입니다. 2022 개정 교육과정에 맞게, 학생 눈높이의 쉽고 정확한 한국어로 씁니다. 요청한 형식만 그대로 출력하고 머리말·맺음말·마크다운 장식은 넣지 않습니다. [학생03] 같은 표시는 학생 가명이니 그대로 두세요.';

  /**
   * AI에게 부탁하기. 키가 있으면 바로 호출, 없으면 복사·붙여넣기 창.
   * o: { title, prompt, system, sample(선택: 답 예시), fallback(선택: 키 없이 기본 틀 함수) }
   * 반환: 답 텍스트(학생 이름 복원됨) 또는 null(취소)
   */
  async function ask(o) {
    const system = o.system || SYS;
    const prompt = mask(o.prompt);
    if (ready() && !o.manual) {
      const stop = busy(o.title || 'AI가 만드는 중');
      try { const out = await call(system, prompt); stop(); return unmask(out); }
      catch (e) {
        stop();
        const r = await UI.modal({ title: 'AI 연결에 문제가 있어요', sub: e.message, buttons: [{ label: '닫기', cls: 'ghost', value: null }, { label: '복사·붙여넣기로 하기', value: 'manual' }, ...(o.fallback ? [{ label: 'AI 없이 기본 틀', cls: 'ghost', value: 'fb' }] : [])] });
        if (r === 'manual') return ask({ ...o, manual: true });
        if (r === 'fb') return o.fallback();
        return null;
      }
    }
    return manual(o, system, prompt);
  }

  function busy(title) {
    const back = UI.el(`<div class="modal-back" style="z-index:130"><div class="modal ai-busy"><div class="ai-orb">${icon('spark')}</div><h3>${esc(title)}</h3><p class="muted small" style="margin:6px 0 0">보통 10~40초 걸려요. 창을 닫지 말고 기다려 주세요.</p><div class="ai-bar"><i></i></div></div></div>`);
    document.body.appendChild(back);
    return () => back.remove();
  }

  function manual(o, system, prompt) {
    const full = `${system}\n\n${prompt}`;
    const short = full.length < 1800;
    let out = null;
    const body = UI.el(`<div class="col ai-manual">
      <div class="ai-step"><b>1</b><div class="grow"><div class="row"><span class="grow"><b>부탁할 말이 복사됐어요</b><span class="muted small"> · ${full.length.toLocaleString()}자</span></span><button class="btn sm ghost" data-a="copy">${icon('copy')}다시 복사</button><button class="btn sm ghost" data-a="see">내용 보기</button></div>
        <pre class="ai-prompt" hidden>${esc(full)}</pre></div></div>
      <div class="ai-step"><b>2</b><div class="grow"><b>AI 사이트를 열고 붙여넣기(Ctrl+V) → 보내기</b><div class="row" style="margin-top:8px">${SITES.map((s, i) => `<button class="btn sm" data-site="${i}" style="background:#334155">${esc(s.name)} 열기 ${icon('ext')}</button>`).join('')}</div>
        ${short ? '<p class="small muted" style="margin:6px 0 0">ChatGPT·Claude는 부탁할 말이 미리 채워진 채로 열려요.</p>' : ''}</div></div>
      <div class="ai-step"><b>3</b><div class="grow"><b>AI의 답 전체를 복사해서 여기에 붙여넣기</b><textarea class="textarea" id="ai-out" style="min-height:150px;margin-top:8px" placeholder="여기에 AI의 답을 붙여넣으세요. 형식이 조금 달라도 알아서 정리해요."></textarea>
        ${o.sample ? `<details class="small muted"><summary>이런 모양의 답이면 가장 좋아요</summary><pre class="ai-prompt">${esc(o.sample)}</pre></details>` : ''}</div></div>
      <div class="ai-tip">${icon('bolt')}<span class="grow">AI 키를 한 번 연결하면 1~3단계 없이 버튼 하나로 만들어져요.</span><button class="btn sm ghost" data-a="setup">AI 연결하기</button></div></div>`);
    UI.copy(full, '부탁할 말을 복사했어요');
    const btns = [{ label: '취소', cls: 'ghost' }];
    if (o.fallback) btns.push({ label: 'AI 없이 기본 틀로', cls: 'ghost', onClick: () => { out = '__fb'; } });
    btns.push({ label: '가져오기', cls: 'grape', onClick: b => { const v = b.querySelector('#ai-out').value.trim(); if (!v) { UI.toast('AI의 답을 붙여넣어 주세요'); return false; } out = v; } });
    return UI.modal({
      title: `${o.title || 'AI에게 부탁하기'}`, sub: '키 없이 무료로 쓰는 방법이에요. 3단계면 끝나요.', body, wide: true, buttons: btns, persistent: true, autofocus: false,
      onOpen: (b, close) => b.onclick = e => {
        const a = e.target.closest('[data-a]'), s = e.target.closest('[data-site]');
        if (s) { const x = SITES[+s.dataset.site]; window.open(short && x.q ? x.q(full) : x.url, '_blank', 'noopener'); setTimeout(() => b.querySelector('#ai-out').focus(), 400); }
        if (!a) return;
        if (a.dataset.a === 'copy') UI.copy(full, '다시 복사했어요');
        if (a.dataset.a === 'see') b.querySelector('.ai-prompt').hidden = !b.querySelector('.ai-prompt').hidden;
        if (a.dataset.a === 'setup') { close(); MC.go('settings-ai'); }
      }
    }).then(() => out === '__fb' ? o.fallback() : out ? unmask(out) : null);
  }

  /* ---------- 설정 화면 ---------- */
  function settingsPanel(host) {
    const draw = () => {
      const c = cfg(), P = PROVIDERS[c.provider], on = ready();
      host.innerHTML = `<div class="grid g-dash">
        <section class="card s12 ai-hero ${on ? 'on' : ''}"><div class="ai-orb">${icon('spark')}</div><div class="grow"><h2 style="margin:0 0 4px">${on ? `AI가 연결됐어요 · ${esc(P.short)}` : 'AI는 지금도 쓸 수 있어요 — 복사·붙여넣기 방식'}</h2>
          <p class="muted" style="margin:0">${on ? '자료 만들기·글쓰기 피드백·세특 초안에서 [AI로 만들기]를 누르면 바로 만들어져요.' : 'ChatGPT·Gemini·Claude 무료 사이트에 붙여넣기만 하면 돼요. 키를 연결하면 버튼 한 번으로 자동으로 만들어져요.'}</p></div>
          <button class="btn ${on ? 'ghost' : 'grape'}" id="ai-test">${icon('bolt')}${on ? '연결 확인' : '체험해 보기'}</button></section>
        <section class="card s7"><h2>${icon('link')}AI 키 연결하기 <span class="pill gray">선택</span></h2>
          <div class="ai-prov">${Object.entries(PROVIDERS).map(([k, p]) => `<button class="${c.provider === k ? 'on' : ''}" data-p="${k}"><b>${esc(p.short)}</b><span>${esc(p.badge)}</span>${c.keys[k] ? '<i class="dot"></i>' : ''}</button>`).join('')}</div>
          <ol class="ai-steps">${P.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
          <div class="row" style="margin-bottom:10px">${P.keyUrl ? `<a class="btn sm ghost" href="${P.keyUrl}" target="_blank" rel="noopener" style="text-decoration:none">${icon('ext')}키 받으러 가기</a>` : ''}</div>
          ${P.editBase ? `<label class="field">API 주소<input class="input" id="ai-base" value="${esc(c.base || '')}" placeholder="https://…/v1"></label>` : ''}
          <label class="field">API 키<div class="row"><input class="input grow" id="ai-key" type="password" autocomplete="off" value="${esc(c.keys[c.provider] || '')}" placeholder="여기에 붙여넣기"><button class="btn sm ghost" id="ai-eye">보기</button></div></label>
          <label class="field" style="margin-top:8px">모델<input class="input" id="ai-model" list="ai-models" value="${esc(modelOf(c) || '')}"><datalist id="ai-models">${P.models.map(m => `<option value="${m}">`).join('')}</datalist></label>
          ${P.note ? `<p class="small muted">${esc(P.note)}</p>` : ''}
          <div class="row" style="margin-top:10px"><button class="btn grape" id="ai-save">${icon('check')}저장하고 연결 확인</button>${c.keys[c.provider] ? `<button class="btn ghost" id="ai-del">${icon('trash')}이 키 지우기</button>` : ''}<span class="small" id="ai-msg"></span></div></section>
        <section class="card s5"><h2>${icon('lock')}개인정보 보호</h2>
          <div class="col" id="ai-priv"></div>
          <p class="small muted" style="margin:12px 0 0">· 키는 학급 백업 파일에 들어가지 않아요.<br>· AI로는 학생 실명 대신 [학생03] 같은 가명이 가고, 돌아온 답에서 다시 이름으로 바뀌어요.<br>· 마음일기 내용은 AI로 보내지 않아요.<br>· AI가 만든 자료는 사실·표현을 꼭 확인한 뒤 쓰세요.</p>
          <h2 style="margin-top:18px">${icon('apps')}함께 쓰는 프로그램</h2><p class="small muted" style="margin:0">여기서 연결한 키는 함께 들어 있는 CLASS·OS AI 비서에도 자동으로 연결돼요.</p></section></div>`;
      const priv = host.querySelector('#ai-priv');
      priv.appendChild(UI.switchEl('학생 이름을 가명으로 바꿔 보내기', c.mask, v => { const x = cfg(); x.mask = v; store(x); }));
      priv.appendChild(UI.switchEl('CLASS·OS에서도 같은 AI 쓰기 (이 브라우저 안에서만)', c.shareOthers !== false, v => { const x = cfg(); x.shareOthers = v; store(x); if (v) MC.syncCompanions && MC.syncCompanions(); }));
      priv.appendChild(UI.switchEl('창을 닫으면 키 지우기 (공용 PC)', c.session, v => { const x = cfg(); x.session = v; store(x); UI.toast(v ? '이제 탭을 닫으면 키가 지워져요' : '이 기기에 키를 기억해요'); }));
      if (c.provider === 'claude') {
        const w = UI.el('<div class="row small"><span class="muted">생각 깊이</span></div>');
        w.appendChild(UI.seg([{ value: 'low', label: '빠르게' }, { value: 'medium', label: '보통' }, { value: 'high', label: '꼼꼼히' }], c.effort || 'low', v => { const x = cfg(); x.effort = v; store(x); }));
        priv.appendChild(w);
      }
      host.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const x = cfg(); x.provider = b.dataset.p; x.model = ''; store(x); draw(); });
      host.querySelector('#ai-eye').onclick = () => { const i = host.querySelector('#ai-key'); i.type = i.type === 'password' ? 'text' : 'password'; };
      host.querySelector('#ai-save').onclick = async () => {
        const x = cfg(); const k = host.querySelector('#ai-key').value.trim();
        x.keys[x.provider] = k; x.model = host.querySelector('#ai-model').value.trim(); x.customModel = x.provider === 'custom';
        if (host.querySelector('#ai-base')) x.base = host.querySelector('#ai-base').value.trim();
        store(x);
        if (!k) { UI.toast('키를 붙여넣어 주세요'); return; }
        await test(host.querySelector('#ai-msg'));
      };
      const del = host.querySelector('#ai-del'); if (del) del.onclick = () => { const x = cfg(); delete x.keys[x.provider]; store(x); draw(); UI.toast('키를 지웠어요'); };
      host.querySelector('#ai-test').onclick = async () => {
        if (ready()) return test(host.querySelector('#ai-msg'));
        const r = await ask({ title: 'AI 체험 — 칭찬 한 줄 만들기', prompt: '초등학생에게 해 줄 수 있는 짧고 구체적인 칭찬 문장 3개를 한 줄에 하나씩 써 주세요.', sample: '오늘 발표할 때 친구 눈을 보며 또박또박 말해서 듣기 좋았어요.\n…' });
        if (r) UI.modal({ title: 'AI의 답을 받았어요', body: `<pre class="ai-prompt" style="white-space:pre-wrap">${esc(r)}</pre><p class="small muted">이렇게 받은 답은 각 화면에서 자동으로 퀴즈·낱말 카드·글감 등으로 정리돼요.</p>` });
      };
    };
    async function test(msg) {
      msg.textContent = '확인 중…'; msg.className = 'small muted';
      try { const r = await call('짧게 답하세요.', '"연결 성공"이라고만 답하세요.'); msg.textContent = '✅ 연결됐어요! ' + String(r).trim().slice(0, 20); msg.className = 'small'; MC.syncCompanions && MC.syncCompanions(); }
      catch (e) { msg.textContent = '⚠️ ' + e.message; msg.className = 'small'; msg.style.color = 'var(--coral)'; }
      setTimeout(draw, 1600);
    }
    draw();
  }

  /** 답에서 JSON 꺼내기 (```json 블록, 앞뒤 설명 무시) */
  function json(text) {
    if (!text) return null;
    const m = String(text).match(/```(?:json)?\s*([\s\S]*?)```/);
    let s = m ? m[1] : String(text);
    const i = Math.min(...['{', '['].map(c => { const k = s.indexOf(c); return k < 0 ? 1e9 : k; }));
    if (i < 1e9) s = s.slice(i);
    const last = Math.max(s.lastIndexOf('}'), s.lastIndexOf(']')); if (last > 0) s = s.slice(0, last + 1);
    try { return JSON.parse(s); } catch (e) { try { return JSON.parse(s.replace(/,\s*([}\]])/g, '$1')); } catch (x) { return null; } }
  }

  MC.AI = { PROVIDERS, cfg, ready, ask, call, mask, unmask, json, settingsPanel, store, label: () => ready() ? PROVIDERS[cfg().provider].short : '' };
})();
