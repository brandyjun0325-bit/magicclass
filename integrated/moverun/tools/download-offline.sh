#!/usr/bin/env sh
# 오프라인 패키지 내려받기 (macOS / Linux)
set -e
VER=0.10.14
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MP="$ROOT/vendor/mediapipe"; MODELS="$ROOT/vendor/models"
mkdir -p "$MP/wasm" "$MODELS"
CDN="https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@$VER"
get() { echo "내려받는 중: $1"; curl -fL --retry 3 -o "$2" "$1"; }
get "$CDN/vision_bundle.mjs" "$MP/vision_bundle.mjs"
for f in vision_wasm_internal.js vision_wasm_internal.wasm vision_wasm_nosimd_internal.js vision_wasm_nosimd_internal.wasm; do
  get "$CDN/wasm/$f" "$MP/wasm/$f"
done
get "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task" "$MODELS/hand_landmarker.task"
get "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task" "$MODELS/pose_landmarker_lite.task"
echo "완료! vendor 폴더에 오프라인 파일이 준비되었습니다."
