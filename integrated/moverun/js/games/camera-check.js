import { text, roundRect, COLORS } from '../fx.js';
import { RPS_EMOJI, RPS_LABEL, sideZone, armDirection } from '../gestures.js';

/** 카메라·인식 점검 도구 (기록 저장 안 함) */
export default class CameraCheck {
  static meta = {
    id: 'camera-check', title: '카메라 · 인식 점검', emoji: '📷', input: 'both', numHands: 2, tool: true,
    category: '도구', subject: '설치 점검',
    desc: '손가락 개수, 손모양, 전신 인식 상태를 실시간으로 확인합니다.',
    howto: ['밝은 곳에서 사용하세요(역광 피하기).', '손 게임: 카메라에서 50cm~1m', '전신 게임: 카메라에서 2~3m'],
    fallback: '카메라가 필요합니다',
  };
  constructor(host) { this.h = host; this.fps = 0; this.acc = 0; this.frames = 0; }
  update(dt, inp) {
    this.inp = inp;
    this.acc += dt; this.frames++;
    if (this.acc >= 0.5) { this.fps = Math.round(this.frames / this.acc); this.acc = 0; this.frames = 0; }
    if (inp.pressed.has('escape')) this.h.finish(null);
  }
  render(g) {
    const { w, h } = this.h;
    const s = Math.min(w / 1280, h / 720) || 1;
    const inp = this.inp;
    if (!inp) return;
    const lines = [];
    lines.push(`카메라: ${this.h.hasCamera ? '✅ 연결됨' : '❌ 없음 (권한/연결 확인)'}`);
    lines.push(`인식 속도: ${this.h.visionFps ?? 0} fps · 화면 ${this.fps} fps`);
    lines.push(`손: ${inp.hands.length}개 인식`);
    inp.hands.forEach((hd, i) => {
      lines.push(`  손${i + 1}: 손가락 ${hd.count}개 · 모양 ${hd.shape ? RPS_EMOJI[hd.shape] + ' ' + RPS_LABEL[hd.shape] : '-'}`);
    });
    if (inp.pose) {
      const zx = (inp.pose.hipMid || inp.pose.shMid).x / w;
      const a = armDirection(inp.pose.screenLeft), b = armDirection(inp.pose.screenRight);
      lines.push(`전신: ✅ 인식 · 위치 ${sideZone(zx) === 'O' ? '왼쪽(⭕)' : sideZone(zx) === 'X' ? '오른쪽(❌)' : '가운데'}`);
      lines.push(`  팔 각도: 왼 ${a === null ? '-' : Math.round(a) + '°'} / 오 ${b === null ? '-' : Math.round(b) + '°'} · 하체 ${inp.pose.hipMid ? '보임' : '안 보임'}`);
    } else lines.push('전신: ❌ 미인식 (뒤로 물러나 상체가 모두 보이게)');
    const bw = 560 * s, bh = (lines.length * 38 + 30) * s;
    roundRect(g, 20, 20, bw, bh, 18, 'rgba(0,0,0,0.65)', COLORS.primary, 3);
    lines.forEach((l, i) => text(g, l, 40, 20 + (34 + i * 38) * s, { size: 24 * s, align: 'left' }));
    text(g, 'ESC 또는 [그만하기]로 나가기', w / 2, h - 30 * s, { size: 22 * s, color: '#ddd' });
  }
}
