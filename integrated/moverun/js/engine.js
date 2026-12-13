// 게임 호스트: 캔버스 루프, 입력 통합(모션+키보드+마우스), 카운트다운, 일시정지, 결과
import { Particles, text, circle, COLORS, roundRect } from './fx.js';
import { analyzeHand, poseBasics, smoothLandmarks, HAND_CONNECTIONS, POSE_CONNECTIONS } from './gestures.js';

export class GameHost {
  constructor({ canvas, video, vision, audio, settings, content, onEnd, onExit, makeVideoPlayer }) {
    Object.assign(this, { canvas, video, vision, audio, settings, content, onEnd, onExit, makeVideoPlayer });
    this.g = canvas.getContext('2d');
    this.fx = new Particles();
    this.keys = new Set(); this.pressed = new Set(); this.click = null; this.mouse = null;
    this.raf = 0; this.state = 'idle';
    this.prevHands = []; this.prevPose = null; this.lastHands = []; this.lastPose = null;
    this.visionFrames = 0; this.visionAcc = 0; this.visionFps = 0; this.noBodyT = 0;
    this._onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (this.state === 'playing' || this.state === 'countdown') {
        if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
      }
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
      if ((k === 'p' || k === 'escape') && this.Game && !this.Game.meta.tool) this.togglePause();
    };
    this._onKeyUp = (e) => this.keys.delete(e.key.toLowerCase());
    this._onPointer = (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse = { x: e.clientX - r.left, y: e.clientY - r.top, source: 'mouse' };
      if (e.type === 'pointerdown') { this.click = { ...this.mouse }; this.audio.unlock(); }
    };
    this._onResize = () => this.resize();
    this._onVis = () => { if (document.hidden && this.state === 'playing') this.pause(); };
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const r = this.canvas.getBoundingClientRect();
    this.w = Math.max(320, r.width); this.h = Math.max(240, r.height);
    this.canvas.width = Math.round(this.w * dpr); this.canvas.height = Math.round(this.h * dpr);
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  get hasCamera() { return this.vision?.hasCamera; }
  get timeLeft() { return this.Game?.meta.timed ? Math.max(0, this.settings.duration - this.elapsed) : null; }

  async start(Game) {
    this.stop();
    this.Game = Game; this.elapsed = 0; this.state = 'countdown'; this.countdown = 3.2; this.lastCount = 4;
    this.fx = new Particles();
    this.prevHands = []; this.prevPose = null; this.lastHands = []; this.lastPose = null;
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('resize', this._onResize);
    document.addEventListener('visibilitychange', this._onVis);
    this.canvas.addEventListener('pointermove', this._onPointer);
    this.canvas.addEventListener('pointerdown', this._onPointer);
    this.resize();
    this.game = new Game(this);
    if (Game.meta.tool) this.state = 'playing';
    this.last = performance.now();
    const loop = (t) => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (t - this.last) / 1000);
      this.last = t;
      try { this.frame(dt); } catch (e) { console.error(e); this.error = e; }
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVis);
    this.canvas.removeEventListener('pointermove', this._onPointer);
    this.canvas.removeEventListener('pointerdown', this._onPointer);
    try { this.game?.destroy?.(); } catch (e) { console.error(e); }
    this.state = 'idle'; this.game = null;
  }

  pause() {
    if (this.state === 'playing' || this.state === 'countdown') { this.prevState = this.state; this.state = 'paused'; this.game?.onPause?.(); }
  }
  resume() {
    if (this.state === 'paused') { this.state = this.prevState || 'playing'; this.last = performance.now(); if (this.state === 'playing') this.game?.onResume?.(); }
  }
  togglePause() { this.state === 'paused' ? this.resume() : this.pause(); }

  finish(result) {
    if (this.state === 'ended') return;
    this.state = 'ended';
    if (!result) { this.stop(); this.onExit?.(); return; }
    if (!result.error) this.audio.play('win');
    const r = {
      ...result,
      seconds: Math.round(this.elapsed),
      accuracy: result.total ? Math.round((result.correct / result.total) * 100) : 0,
      camera: !!this.hasCamera,
    };
    setTimeout(() => { this.stop(); this.onEnd?.(r); }, 600);
  }

  // ---- 좌표 변환: 정규화(원본 영상) → 캔버스 픽셀 (object-fit: cover + 거울모드)
  /** 카메라를 그릴 영역 (게임이 cameraRect 를 정의하면 그 영역, 아니면 전체 화면) */
  viewRect() {
    return this.game?.cameraRect?.(this.w, this.h) || { x: 0, y: 0, w: this.w, h: this.h, fit: 'cover' };
  }

  mapper() {
    const vw = this.video?.videoWidth || 1280, vh = this.video?.videoHeight || 720;
    const R = this.viewRect();
    const sc = R.fit === 'contain' ? Math.min(R.w / vw, R.h / vh) : Math.max(R.w / vw, R.h / vh);
    const dw = vw * sc, dh = vh * sc, ox = R.x + (R.w - dw) / 2, oy = R.y + (R.h - dh) / 2;
    const mirror = this.settings.mirror;
    return { dw, dh, ox, oy, R, map: (p) => ({ ...p, x: ox + (mirror ? 1 - p.x : p.x) * dw, y: oy + p.y * dh }) };
  }

  buildInput(dt) {
    const meta = this.Game.meta;
    const kinds = { hand: meta.input === 'hand' || meta.input === 'both', pose: meta.input === 'pose' || meta.input === 'both' };
    if (meta.input === 'both') { this.alt = !this.alt; kinds.hand = this.alt; kinds.pose = !this.alt; }
    const det = this.vision?.detect(kinds) || { hands: [], pose: null, fresh: false };
    const { map } = this.mapper();
    const a = this.settings.smoothing;
    if (det.fresh) {
      this.visionFrames++;
      if (kinds.hand) {
        const sorted = det.hands.map((hd) => ({ ...hd, lm: hd.lm.map(map) })).sort((x, y) => x.lm[0].x - y.lm[0].x);
        this.lastHands = sorted.slice(0, meta.numHands || 2).map((hd, i) => {
          const prev = this.prevHands[i];
          const lm = prev && sorted.length === this.prevHands.length ? smoothLandmarks(prev, hd.lm, a) : hd.lm;
          return { ...hd, lm };
        });
        this.prevHands = this.lastHands.map((x) => x.lm);
      }
      if (kinds.pose) {
        this.lastPose = det.pose ? smoothLandmarks(this.prevPose, det.pose.map(map), a) : null;
        this.prevPose = this.lastPose;
      }
    }
    this.visionAcc += dt;
    if (this.visionAcc >= 1) { this.visionFps = Math.round(this.visionFrames / this.visionAcc); this.visionFrames = 0; this.visionAcc = 0; }

    const sens = this.settings.sensitivity;
    const hands = this.lastHands.map((hd) => {
      const an = analyzeHand(hd.lm, sens);
      return { ...hd, ...an, tip: { x: hd.lm[8].x, y: hd.lm[8].y } };
    });
    const pose = this.lastPose ? poseBasics(this.lastPose) : null;
    this.lastPoseSeen = !!pose;
    const pointers = hands.map((hd) => ({ ...hd.tip, source: 'hand' }));
    if (this.mouse) pointers.push(this.mouse);
    const inp = { hands, pose, pointers, click: this.click, keys: this.keys, pressed: this.pressed, hasCamera: this.hasCamera };
    return inp;
  }

  frame(dt) {
    const g = this.g;
    if (!this.game) return;
    const inp = this.buildInput(this.state === 'paused' ? 0 : dt);
    if (this.state === 'countdown') {
      this.countdown -= dt;
      const c = Math.ceil(this.countdown);
      if (c !== this.lastCount && c > 0) { this.audio.play('count'); this.lastCount = c; }
      if (this.countdown <= 0) { this.state = 'playing'; this.audio.play('go'); }
    } else if (this.state === 'playing') {
      this.elapsed += dt;
      this.game.update(dt, inp);
      this.fx.update(dt);
      if (this.Game.meta.timed && this.timeLeft <= 0 && this.state === 'playing') this.finish(this.game.result());
      // 인식 안내
      const needPose = this.Game.meta.input === 'pose', needHand = this.Game.meta.input === 'hand';
      const missing = this.hasCamera && ((needPose && !inp.pose) || (needHand && !inp.hands.length));
      this.noBodyT = missing ? this.noBodyT + dt : 0;
    }
    this.pressed.clear(); this.click = null;

    // ---- 렌더링
    g.clearRect(0, 0, this.w, this.h);
    this.drawCamera(g);
    if (this.settings.showSkeleton) this.drawSkeleton(g, inp);
    this.game?.render(g);
    this.fx.render(g);
    this.drawPointers(g, inp);
    const s = Math.min(this.w / 1280, this.h / 720) || 1;
    if (this.noBodyT > 1.2) {
      const msg = this.Game.meta.input === 'pose' ? '🧍 몸(상체)이 화면에 보이게 뒤로 물러나 주세요' : '✋ 손을 카메라에 보여 주세요';
      roundRect(g, this.w / 2 - 330 * s, this.h - 140 * s, 660 * s, 56 * s, 16, 'rgba(255,176,32,0.92)');
      text(g, msg, this.w / 2, this.h - 112 * s, { size: 26 * s, color: '#222', stroke: false });
    }
    if (this.state === 'countdown') {
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, this.w, this.h);
      text(g, this.Game.meta.title, this.w / 2, this.h * 0.3, { size: 48 * s, color: COLORS.gold });
      text(g, String(Math.max(1, Math.ceil(this.countdown))), this.w / 2, this.h * 0.55, { size: 200 * s });
    }
    if (this.state === 'paused') {
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 0, this.w, this.h);
      text(g, '⏸ 일시정지', this.w / 2, this.h * 0.45, { size: 72 * s });
      text(g, 'P 키 또는 [계속하기] 버튼', this.w / 2, this.h * 0.58, { size: 28 * s, color: '#ddd' });
    }
  }

  drawCamera(g) {
    const grd = g.createLinearGradient(0, 0, 0, this.h);
    grd.addColorStop(0, '#1c2a5a'); grd.addColorStop(1, '#3a1c5a');
    g.fillStyle = grd; g.fillRect(0, 0, this.w, this.h);
    if (!this.hasCamera) return;
    const { dw, dh, ox, oy, R } = this.mapper();
    g.save();
    g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip();
    g.fillStyle = '#000'; g.fillRect(R.x, R.y, R.w, R.h);
    g.globalAlpha = this.settings.cameraOpacity;
    if (this.settings.mirror) { g.translate(this.w, 0); g.scale(-1, 1); g.drawImage(this.video, this.w - ox - dw, oy, dw, dh); }
    else g.drawImage(this.video, ox, oy, dw, dh);
    g.restore();
    g.fillStyle = `rgba(10,15,40,${0.55 * (1 - this.settings.cameraOpacity) + 0.15})`;
    g.fillRect(R.x, R.y, R.w, R.h);
  }

  drawSkeleton(g, inp) {
    g.lineWidth = 4; g.lineCap = 'round';
    for (const hd of inp.hands) {
      g.strokeStyle = 'rgba(91,140,255,0.85)';
      for (const [a, b] of HAND_CONNECTIONS) { g.beginPath(); g.moveTo(hd.lm[a].x, hd.lm[a].y); g.lineTo(hd.lm[b].x, hd.lm[b].y); g.stroke(); }
      const tips = { thumb: 4, index: 8, middle: 12, ring: 16, pinky: 20 };
      for (const [k, i] of Object.entries(tips)) circle(g, hd.lm[i].x, hd.lm[i].y, 7, hd.states?.[k] ? COLORS.good : 'rgba(255,255,255,0.5)');
    }
    if (inp.pose) {
      const lm = inp.pose.lm;
      g.strokeStyle = 'rgba(46,204,113,0.8)'; g.lineWidth = 6;
      for (const [a, b] of POSE_CONNECTIONS) {
        if ((lm[a].visibility ?? 1) < 0.4 || (lm[b].visibility ?? 1) < 0.4) continue;
        g.beginPath(); g.moveTo(lm[a].x, lm[a].y); g.lineTo(lm[b].x, lm[b].y); g.stroke();
      }
      circle(g, lm[0].x, lm[0].y, 10, 'rgba(255,255,255,0.7)');
    }
    g.lineCap = 'butt';
  }

  drawPointers(g, inp) {
    for (const p of inp.pointers) {
      if (p.source !== 'hand') continue;
      circle(g, p.x, p.y, 16, 'rgba(255,213,74,0.35)', '#ffd54a', 4);
    }
  }
}
