/* 통합 디자인 — 모든 프로그램을 한 가족처럼
   - 브랜드 색: CLASS·OS 설정의 강조색을 모든 프로그램이 함께 씀 (설정에서 바꾸면 모두 바로 바뀜)
   - 글꼴 Pretendard, 둥근 모서리, 같은 포커스 테두리·선택 색·스크롤 막대·체크 상자 색
   - 모든 프로그램 맨 위에 같은 브랜드 색 줄, 따로 연 창에서는 '매직클래스 플러스' 가족 배지 (눌러서 돌아가기)
   사용: <script src=".../js/unify.js" data-prog="chroma"></script> (각 프로그램 <head>) */
(function () {
  'use strict';
  var KEY = 'classos.teacher.v1', DEF = '255 106 74';
  var me = document.currentScript, d = document.documentElement;
  var prog = (me && me.getAttribute('data-prog')) || '';
  var NAMES = {
    mc: '수업 플러스', magic: '매직클래스', classos: 'CLASS·OS', chroma: '크로마키 교실무대', compass: '교육과정 나침반', voicecanvas: 'VoiceCanvas AI', moverun: '무브런',
    edugame: '에듀 게임 스테이션', photo3d: '사진·자막 3D 스튜디오', radio: '고전 라디오', cloudquest: '구름섬 지식 탐험대', dotgame: '도트 게임 메이커', dreamjob: '꿈잡 키우기'
  };
  d.classList.add('unified'); if (prog) d.setAttribute('data-prog', prog);
  function brand() { try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && /^\d+\s+\d+\s+\d+$/.test(String(s.accent || '').trim())) return String(s.accent).trim(); } catch (e) { } return DEF; }
  function apply() {
    var rgb = brand(), c = rgb.split(/\s+/).map(Number);
    var mix = function (t, to) { return c.map(function (v, i) { return Math.round(v + (to[i] - v) * t); }).join(' '); };
    var W = [255, 255, 255], K = [0, 0, 0];
    var sh = { 50: mix(.93, W), 100: mix(.86, W), 200: mix(.72, W), 300: mix(.52, W), 400: mix(.28, W), 500: mix(.1, W), 600: rgb, 700: mix(.16, K), 800: mix(.32, K), 900: mix(.46, K), 950: mix(.62, K) };
    d.style.setProperty('--brand-rgb', rgb);
    Object.keys(sh).forEach(function (k) { d.style.setProperty('--b-' + k, sh[k]); });
  }
  apply();
  window.addEventListener('storage', function (e) { if (e.key === KEY) apply(); });
  var base = me && me.src ? me.src.replace(/js\/unify\.js(\?.*)?$/, '') : '';
  var head = document.head || d;
  var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = base + 'css/unify.css'; head.appendChild(l);
  // 같은 글꼴 (Pretendard) — 이미 불러온 프로그램은 그대로
  if (!document.querySelector('link[href*="pretendard" i]')) {
    var f = document.createElement('link'); f.rel = 'stylesheet'; f.href = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css'; head.appendChild(f);
  }
  var embedded = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();
  if (embedded) d.classList.add('unified-embed');
  function chrome() {
    if (!document.body || document.querySelector('.mcu-stripe')) return;
    var s = document.createElement('div'); s.className = 'mcu-stripe'; s.setAttribute('aria-hidden', 'true'); document.body.appendChild(s);
    // 따로 연 창: 가족 배지 (매직클래스 플러스로 돌아가기)
    if (!embedded && prog && prog !== 'mc' && prog !== 'classos') {
      var a = document.createElement('a'); a.className = 'mcu-fam'; a.href = base + 'classroom.html#apps'; a.title = '매직클래스 플러스 — 모든 프로그램';
      a.innerHTML = '<span class="mcu-logo">🪄</span><span class="mcu-t">매직클래스 플러스</span><b>' + (NAMES[prog] || '') + '</b>';
      document.body.appendChild(a);
    }
  }
  if (document.body) chrome(); else document.addEventListener('DOMContentLoaded', chrome);
  window.Unify = { apply: apply, prog: prog, names: NAMES, embedded: embedded };
})();
