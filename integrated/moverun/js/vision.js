// 카메라 + MediaPipe Tasks Vision 래퍼
// 영상은 브라우저 안에서만 처리되며 서버로 전송되지 않습니다.

const VER = '0.10.14';
const CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VER}`;
// 동적 import는 모듈 위치 기준으로 해석되므로 절대 URL로 변환
const abs = (p) => new URL(p, import.meta.url).href;
const LOCAL = abs('../vendor/mediapipe');
const MODELS = {
  hand: {
    local: abs('../vendor/models/hand_landmarker.task'),
    remote: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
  },
  pose: {
    local: abs('../vendor/models/pose_landmarker_lite.task'),
    remote: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
  },
};

export const PATHS = { CDN, LOCAL, MODELS };

async function exists(url) {
  try { const r = await fetch(url, { method: 'HEAD', cache: 'no-store' }); return r.ok; } catch { return false; }
}

export class Vision {
  constructor() {
    this.lib = null; this.fileset = null; this.hand = null; this.pose = null;
    this.video = null; this.stream = null; this.lastTs = -1; this.useGpu = true;
    this.status = 'idle';
  }

  async init(onStatus = () => {}) {
    if (this.fileset) return;
    onStatus('인식 엔진 불러오는 중…');
    const localOk = await exists(`${LOCAL}/vision_bundle.mjs`);
    const base = localOk ? LOCAL : CDN;
    this.lib = await import(/* @vite-ignore */ `${base}/vision_bundle.mjs`);
    this.fileset = await this.lib.FilesetResolver.forVisionTasks(`${base}/wasm`);
    this.source = localOk ? 'local' : 'cdn';
  }

  async modelPath(kind) {
    return (await exists(MODELS[kind].local)) ? MODELS[kind].local : MODELS[kind].remote;
  }

  async create(Klass, opts) {
    try {
      return await Klass.createFromOptions(this.fileset, { ...opts, baseOptions: { ...opts.baseOptions, delegate: this.useGpu ? 'GPU' : 'CPU' } });
    } catch (e) {
      if (!this.useGpu) throw e;
      console.warn('GPU 초기화 실패 → CPU로 전환', e);
      return Klass.createFromOptions(this.fileset, { ...opts, baseOptions: { ...opts.baseOptions, delegate: 'CPU' } });
    }
  }

  async ensure(kind, onStatus = () => {}) {
    await this.init(onStatus);
    if (kind === 'hand' && !this.hand) {
      onStatus('손 인식 모델 불러오는 중… (첫 실행 시 약 8MB)');
      this.hand = await this.create(this.lib.HandLandmarker, {
        baseOptions: { modelAssetPath: await this.modelPath('hand') },
        runningMode: 'VIDEO', numHands: 2,
        minHandDetectionConfidence: 0.5, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5,
      });
    }
    if (kind === 'pose' && !this.pose) {
      onStatus('전신 인식 모델 불러오는 중… (첫 실행 시 약 6MB)');
      this.pose = await this.create(this.lib.PoseLandmarker, {
        baseOptions: { modelAssetPath: await this.modelPath('pose') },
        runningMode: 'VIDEO', numPoses: 1,
        minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5,
      });
    }
  }

  static async listCameras() {
    try {
      const devs = await navigator.mediaDevices.enumerateDevices();
      return devs.filter((d) => d.kind === 'videoinput');
    } catch { return []; }
  }

  async startCamera(video, deviceId = '') {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('이 브라우저는 카메라를 지원하지 않거나, https/localhost 주소가 아닙니다.');
    if (this.stream && this.video === video && (!deviceId || this.deviceId === deviceId)) return;
    this.stopCamera();
    const constraints = {
      audio: false,
      video: deviceId
        ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
        : { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
    };
    this.stream = await navigator.mediaDevices.getUserMedia(constraints);
    this.deviceId = deviceId;
    video.srcObject = this.stream;
    video.muted = true; video.playsInline = true;
    await video.play();
    if (!video.videoWidth) await new Promise((r) => video.addEventListener('loadeddata', r, { once: true }));
    this.video = video;
  }

  stopCamera() {
    if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
    this.stream = null;
    if (this.video) this.video.srcObject = null;
  }

  get hasCamera() { return !!(this.stream && this.video && this.video.readyState >= 2); }

  /** kinds: {hand:bool, pose:bool} → {hands:[{lm,handed}], pose:lm|null} (정규화 좌표, 원본 영상 기준) */
  detect(kinds) {
    const out = { hands: [], pose: null, fresh: false };
    if (!this.hasCamera) return out;
    let ts = performance.now();
    if (ts <= this.lastTs) ts = this.lastTs + 1;
    if (this.video.currentTime === this.lastVideoTime) return out;
    this.lastVideoTime = this.video.currentTime;
    this.lastTs = ts;
    out.fresh = true;
    if (kinds.hand && this.hand) {
      const r = this.hand.detectForVideo(this.video, ts);
      const hd = r.handedness || r.handednesses || [];
      out.hands = (r.landmarks || []).map((lm, i) => ({ lm, handed: hd[i]?.[0]?.categoryName || '' }));
    }
    if (kinds.pose && this.pose) {
      const r = this.pose.detectForVideo(this.video, ts);
      out.pose = r.landmarks?.[0] || null;
    }
    return out;
  }
}
