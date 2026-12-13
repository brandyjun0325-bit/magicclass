/* 통합 디자인 — 모든 프로그램을 한 가족처럼
   - 브랜드 색: CLASS·OS 설정의 강조색을 모든 프로그램이 함께 씀 (설정에서 바꾸면 모두 바로 바뀜)
   - 글꼴 Pretendard, 둥근 모서리, 어두운 메뉴 막대를 통일
   사용: <script src=".../js/unify.js" data-prog="chroma"></script> (각 프로그램 <head>) */
(function () {
  'use strict';
  var KEY = 'classos.teacher.v1', DEF = '255 106 74';
  var me = document.currentScript, d = document.documentElement;
  var prog = (me && me.getAttribute('data-prog')) || '';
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
  var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = base + 'css/unify.css';
  (document.head || d).appendChild(l);
  window.Unify = { apply: apply, prog: prog };
})();
