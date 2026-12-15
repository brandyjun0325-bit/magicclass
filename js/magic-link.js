/* 원본 매직클래스 바로 가기 — 주소 끝 #talk, #mastery … 로 원래 메뉴를 바로 열기
   (원본 화면은 그대로 두고, 왼쪽 메뉴 버튼을 대신 눌러 줌)
   #students 학생 관리 · #attend 출석 관리 · #subs 제출 관리 · #tasks 과제 관리 · #status 과제 현황
   #mastery 완전 학습 · #counseling 학생 상담 · #points 매직 점수 · #externals 외부 자료 · #tool Magic TOOL
   #talk Magic TALK · #quiz 학생출제 퀴즈 */
(function () {
  'use strict';
  var TABS = { students: '학생 관리', attend: '출석 관리', subs: '제출 관리', tasks: '과제 관리', status: '과제 현황', mastery: '완전 학습', counseling: '학생 상담', points: '매직 점수', externals: '외부 자료', tool: 'Magic TOOL' };
  var btnBy = function (fn) { return Array.prototype.slice.call(document.querySelectorAll('button')).find(fn); };
  var spanIs = function (label) { return function (b) { return Array.prototype.slice.call(b.querySelectorAll('span')).some(function (s) { return s.textContent.trim() === label; }); }; };
  function go(tab) {
    if (!tab) return;
    var n = 0;
    var tick = function () {
      if (++n > 75) return;
      if (!document.querySelector('#magic-talk-sidebar-button')) return setTimeout(tick, 200);
      if (tab === 'talk' || tab === 'quiz') {
        window.dispatchEvent(new CustomEvent('magic-talk-open'));
        if (tab === 'quiz') { var m = 0; var q = function () { var b = btnBy(function (x) { return (x.textContent || '').indexOf('학생출제 퀴즈') >= 0; }); if (b) return b.click(); if (++m < 30) setTimeout(q, 300); }; setTimeout(q, 600); }
        return;
      }
      var label = TABS[tab]; if (!label) return;
      var b = btnBy(spanIs(label));
      if (b) b.click(); else setTimeout(tick, 200);
    };
    tick();
  }
  window.MagicLink = { go: go, TABS: TABS };
  var first = location.hash.slice(1);
  if (first) window.addEventListener('load', function () { go(first); });
  window.addEventListener('hashchange', function () { go(location.hash.slice(1)); });
})();

/* 캐릭터 스튜디오: 원본 매직클래스 화면의 학생 이름 앞에도 같은 캐릭터 (화면은 그대로, 이름 칸에만 붙임) */
(function () {
  function go() { if (window.MCChar && document.body) window.MCChar.decorate(document.body, { size: 22 }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
