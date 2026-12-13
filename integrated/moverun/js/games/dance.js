// 💃 댄스 따라하기: 유튜브 영상을 보며 춤추기
//  - follow: 선생님이 녹화한 기준 동작과 비교해 0.5초마다 판정
//  - free:   기준 없이 움직임 양으로 점수 (아무 영상이나 바로 가능)
//  - record: 선생님이 영상을 보며 춤춰서 기준 동작 녹화
import { text, roundRect, hud, COLORS } from '../fx.js';
import {
  poseFeature, reflectFeature, RefTrack, RefRecorder, Judge, EnergyMeter, energyToSim, ghostSegments, fmtClock, GRADES,
} from '../dance-core.js';

export const DANCE_MODES = {
  follow: { name: '따라하기', emoji: '💃' },
  free: { name: '자유 댄스', emoji: '🎵' },
  record: { name: '기준 동작 녹화', emoji: '📹' },
};

export function makeDanceGame(dance, { mode = 'follow', rate = 1, flipped = false } = {}) {
  return class DanceGame {
    static meta = {
      id: 'dance', title: `${DANCE_MODES[mode].emoji} ${dance.title}`, emoji: '💃', input: 'pose',
      category: '댄스', subject: DANCE_MODES[mode].name, desc: '', howto: [], fallback: '',
      danceId: dance.id, mode, noKeyboardFallback: true,
    };

    constructor(host) {
      this.h = host;
      this.mode = mode;
      this.player = host.makeVideoPlayer({ videoId: dance.videoId, start: dance.start, end: dance.end, rate, flipped });
      if (mode === 'follow') this.ref = new RefTrack(dance.ref?.frames || [], { reflect: !!dance.ref?.flipped !== !!flipped });
      if (mode === 'record') this.rec = new RefRecorder();
      this.judge = new Judge();
      this.energy = new EnergyMeter();
      this.started = false; this.lastT = null; this.playTime = 0;
      this.popup = null; this.sim = 0; this.feature = null;
    }

    /** 레이아웃: 왼쪽 영상 / 오른쪽 내 카메라 (세로 화면이면 위·아래) */
    layout() {
      const { w, h } = this.h;
      const top = Math.max(70, h * 0.1), pad = 12;
      if (w >= h * 1.2) {
        // 가로 화면: 왼쪽 영상(55%) / 오른쪽 내 모습
        const vw = Math.min(w * 0.55, (h - top - pad * 2) * 16 / 9), vh = vw * 9 / 16;
        const video = { x: pad, y: top + (h - top - vh) / 2 - pad, w: vw, h: vh };
        const cx = video.x + vw + pad;
        const cam = { x: cx, y: top, w: w - cx - pad, h: h - top - pad, fit: 'contain' };
        return { video, cam };
      }
      // 세로 화면: 위 영상 / 아래 내 모습 (영상은 16:9 유지)
      const vh = Math.min((w - pad * 2) * 9 / 16, (h - top) * 0.45), vw = vh * 16 / 9;
      const video = { x: (w - vw) / 2, y: top, w: vw, h: vh };
      const cam = { x: pad, y: top + vh + pad, w: w - pad * 2, h: h - top - vh - pad * 2, fit: 'contain' };
      return { video, cam };
    }
    cameraRect() { return this.layout().cam; }

    onPause() { this.player.pause(); }
    onResume() { this.player.play(); }
    destroy() { this.player.destroy(); }

    update(dt, inp) {
      const L = this.layout();
      this.player.setRect(L.video);
      const st = this.player.state;
      if (st === 'error') return this.h.finish({ error: this.player.errorMsg, score: 0, correct: 0, total: 0 });
      if (!this.started && st !== 'loading') { this.player.play(); this.started = true; }
      if (st === 'ended') return this.h.finish(this.result());

      const t = this.player.getTime();
      const playing = st === 'playing';
      const lm = inp.pose?.lm || null;
      let f = lm ? poseFeature(lm) : null;
      if (f && !this.h.settings.mirror) f = reflectFeature(f); // 화면 좌우 반전을 꺼도 같은 기준으로 비교
      this.feature = f;
      if (this.popup) this.popup.t += dt;
      if (!playing || (this.lastT !== null && Math.abs(t - this.lastT) < 1e-4)) { this.lastT = t; return; }
      this.lastT = t;
      this.playTime += dt;

      if (this.mode === 'record') { this.rec.add(t, f); return; }
      let sim;
      if (this.mode === 'follow') {
        sim = this.ref.bestMatch(t, f);
        if (sim !== null) this.sim += (sim - this.sim) * 0.3;
        this.target = this.ref.at(t);
      } else {
        const e = this.energy.update(lm, t);
        sim = energyToSim(e);
        this.sim += (sim - this.sim) * 0.3;
      }
      const res = this.judge.add(t, sim);
      if (res) {
        this.popup = { ...res, t: 0 };
        if (res.grade.id === 'PERFECT') { this.h.audio.play('coin'); this.h.fx.burst(L.cam.x + L.cam.w / 2, L.cam.y + L.cam.h * 0.3, COLORS.gold, 16); }
        else if (res.grade.id === 'MISS') this.h.audio.play('tick');
      }
    }

    result() {
      if (this.mode === 'record') {
        const frames = this.rec.frames();
        return {
          record: { frames, flipped: !!flipped }, score: 0,
          correct: Math.round(this.rec.validRatio * frames.length), total: Math.max(1, frames.length),
          extra: { 녹화시간: fmtClock(frames.length / 10), 인식률: Math.round(this.rec.validRatio * 100) + '%' },
        };
      }
      const c = this.judge.counts;
      return {
        score: this.judge.score, correct: this.judge.hits, total: Math.max(1, this.judge.judged),
        extra: { PERFECT: c.PERFECT, GREAT: c.GREAT, GOOD: c.GOOD, MISS: c.MISS, 최대콤보: this.judge.maxCombo, 속도: rate + '배' },
      };
    }

    render(g) {
      const { w, h } = this.h;
      const s = Math.min(w / 1280, h / 720) || 1;
      const L = this.layout();
      this.player.setRect(L.video); // 카운트다운 중에도 영상 위치 고정
      const st = this.player.state;
      // 영상 자리(유튜브 iframe 이 이 위에 표시됨)
      roundRect(g, L.video.x - 4, L.video.y - 4, L.video.w + 8, L.video.h + 8, 14, '#000', '#ffffff55', 3);
      if (st === 'loading' || st === 'buffering') text(g, '영상 불러오는 중…', L.video.x + L.video.w / 2, L.video.y + L.video.h / 2, { size: 30 * s });
      roundRect(g, L.cam.x, L.cam.y, L.cam.w, L.cam.h, 14, null, '#ffffff55', 3);

      // 따라 할 자세(유령 인형): 내 어깨 위치에 겹쳐 그림
      if (this.mode === 'follow' && this.target) {
        const lm = this.h.lastPose;
        const anchor = lm ? { x: (lm[11].x + lm[12].x) / 2, y: (lm[11].y + lm[12].y) / 2 } : { x: L.cam.x + L.cam.w / 2, y: L.cam.y + L.cam.h * 0.3 };
        const size = lm ? Math.max(40, Math.hypot((lm[11].x + lm[12].x) / 2 - (lm[23].x + lm[24].x) / 2, (lm[11].y + lm[12].y) / 2 - (lm[23].y + lm[24].y) / 2)) : L.cam.h * 0.25;
        g.save();
        g.globalAlpha = 0.55; g.strokeStyle = COLORS.gold; g.lineWidth = Math.max(6, size * 0.09); g.lineCap = 'round';
        for (const [a, b] of ghostSegments(this.target, anchor, size)) { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
        g.restore();
      }

      if (this.mode === 'record') {
        hud(g, w, { score: this.rec.size, left: '● 녹화 중', right: `인식률 ${Math.round(this.rec.validRatio * 100)}%` });
        text(g, this.feature ? '✅ 동작 인식 중' : '🧍 몸(상체)이 보이게 서 주세요', L.cam.x + L.cam.w / 2, L.cam.y + 30 * s, { size: 22 * s, color: this.feature ? COLORS.good : COLORS.warn });
      } else {
        hud(g, w, { score: this.judge.score, left: this.judge.combo >= 2 ? `🔥 ${this.judge.combo} 콤보` : DANCE_MODES[this.mode].name });
        // 일치도/움직임 막대
        const bx = L.cam.x + 16, by = L.cam.y + L.cam.h - 40 * s, bw = L.cam.w - 32;
        roundRect(g, bx, by, bw, 22 * s, 10, 'rgba(0,0,0,0.55)');
        const col = GRADES.find((x) => this.sim >= x.min).color;
        roundRect(g, bx, by, Math.max(20, bw * Math.min(1, this.sim)), 22 * s, 10, col);
        text(g, this.mode === 'follow' ? `동작 일치 ${Math.round(this.sim * 100)}%` : `움직임 ${Math.round(this.sim * 100)}%`, bx + bw / 2, by + 11 * s, { size: 16 * s });
        if (this.popup && this.popup.t < 0.6) {
          const p = this.popup;
          const y = L.cam.y + L.cam.h * 0.18 - p.t * 30;
          g.globalAlpha = Math.max(0, 1 - p.t / 0.6);
          text(g, p.grade.id, L.cam.x + L.cam.w / 2, y, { size: (48 + (p.grade.id === 'PERFECT' ? 10 : 0)) * s, color: p.grade.color });
          g.globalAlpha = 1;
        }
      }
      // 진행 시간
      const t = this.player.getTime();
      const endT = dance.end;
      text(g, `${fmtClock(t)}${endT ? ' / ' + fmtClock(endT) : ''}${rate !== 1 ? `  (${rate}배속)` : ''}`, L.video.x + L.video.w / 2, L.video.y + L.video.h + 26 * s, { size: 20 * s, color: '#ddd' });
      if (st === 'paused' && this.started) text(g, '⏸ 영상이 멈췄어요 — 영상의 ▶ 를 누르세요', L.video.x + L.video.w / 2, L.video.y - 18 * s, { size: 20 * s, color: COLORS.warn });
      if (st === 'ready' && this.started && this.playTime === 0) text(g, '▶ 영상이 시작되지 않으면 영상을 한 번 눌러 주세요', L.video.x + L.video.w / 2, L.video.y - 18 * s, { size: 20 * s, color: COLORS.warn });
    }
  };
}
