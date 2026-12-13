// 유튜브 공식 IFrame Player API 어댑터 (영상 내려받기·화면 분석 없음 → 유튜브 약관 준수)
// 게임은 이 어댑터의 공통 인터페이스만 사용: state, getTime(), play(), pause(), setRect(), destroy()

let apiPromise = null;
export function loadYouTubeApi(timeoutMs = 15000) {
  if (globalThis.YT?.Player) return Promise.resolve(globalThis.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    const timer = setTimeout(() => { apiPromise = null; reject(new Error('유튜브에 연결할 수 없어요. 인터넷 연결 또는 학교 방화벽(youtube.com 차단 여부)을 확인해 주세요.')); }, timeoutMs);
    const prev = globalThis.onYouTubeIframeAPIReady;
    globalThis.onYouTubeIframeAPIReady = () => { clearTimeout(timer); prev?.(); resolve(globalThis.YT); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    s.onerror = () => { clearTimeout(timer); apiPromise = null; reject(new Error('유튜브 플레이어를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.')); };
    document.head.appendChild(s);
  });
  return apiPromise;
}

export const YT_ERRORS = {
  2: '영상 주소가 올바르지 않아요.',
  5: '이 브라우저에서 영상을 재생할 수 없어요.',
  100: '영상을 찾을 수 없어요 (삭제되었거나 비공개).',
  101: '영상 소유자가 다른 사이트에서 재생을 허용하지 않았어요. 다른 영상을 선택해 주세요.',
  150: '영상 소유자가 다른 사이트에서 재생을 허용하지 않았어요. 다른 영상을 선택해 주세요.',
  153: '파일로 직접 열면 유튜브가 재생되지 않아요. start.bat 으로 실행해 주세요.',
};

export class YouTubePlayer {
  constructor(layer, { videoId, start = 0, end = null, rate = 1, flipped = false }) {
    this.state = 'loading'; this.errorMsg = ''; this.rate = rate; this.start = start; this.end = end;
    this.anchorT = start; this.anchorAt = performance.now(); this.lastReported = null;
    this.box = document.createElement('div');
    this.box.className = 'yt-box';
    if (flipped) this.box.classList.add('flipped');
    const inner = document.createElement('div');
    this.box.appendChild(inner);
    layer.appendChild(this.box);
    const YT = globalThis.YT;
    const playerVars = { start, playsinline: 1, rel: 0, modestbranding: 1, controls: 1, fs: 0, iv_load_policy: 3, disablekb: 1 };
    if (end) playerVars.end = end;
    if (location.protocol.startsWith('http')) playerVars.origin = location.origin;
    this.player = new YT.Player(inner, {
      width: '100%', height: '100%', videoId, playerVars,
      events: {
        onReady: () => {
          this.state = 'ready';
          try { this.player.setPlaybackRate(rate); } catch { /* 일부 영상은 속도 변경 불가 */ }
          if (this.wantPlay) this.play();
        },
        onStateChange: (e) => {
          const S = YT.PlayerState;
          const map = { [S.PLAYING]: 'playing', [S.PAUSED]: 'paused', [S.BUFFERING]: 'buffering', [S.ENDED]: 'ended', [S.CUED]: 'ready', [-1]: 'ready' };
          this.state = map[e.data] || this.state;
          this.syncAnchor(true);
        },
        onPlaybackRateChange: (e) => { this.rate = e.data; this.syncAnchor(true); },
        onError: (e) => { this.state = 'error'; this.errorMsg = YT_ERRORS[e.data] || `영상 재생 오류 (코드 ${e.data})`; },
      },
    });
  }

  syncAnchor(force = false) {
    let t;
    try { t = this.player.getCurrentTime?.(); } catch { return; }
    if (!Number.isFinite(t)) return;
    if (force || t !== this.lastReported) { this.lastReported = t; this.anchorT = t; this.anchorAt = performance.now(); }
  }

  /** 영상 현재 시간(초). 플레이어 보고값 사이를 보간해 부드럽게 */
  getTime() {
    this.syncAnchor();
    if (this.state !== 'playing') return this.anchorT;
    const t = this.anchorT + ((performance.now() - this.anchorAt) / 1000) * this.rate;
    return Math.min(t, this.anchorT + 0.6 * this.rate);
  }

  play() { this.wantPlay = true; if (this.state !== 'loading') try { this.player.playVideo(); } catch { /* 준비 전 */ } }
  pause() { this.wantPlay = false; try { this.player.pauseVideo(); } catch { /* 준비 전 */ } }
  setRect(r) {
    const s = this.box.style;
    s.left = r.x + 'px'; s.top = r.y + 'px'; s.width = r.w + 'px'; s.height = r.h + 'px';
  }
  destroy() {
    try { this.player.destroy(); } catch { /* 무시 */ }
    this.box.remove();
  }
}
