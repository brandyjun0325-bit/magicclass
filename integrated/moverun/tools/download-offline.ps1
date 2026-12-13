# 오프라인 패키지 내려받기 (Windows PowerShell)
# 인터넷이 되는 PC에서 1회 실행 → vendor 폴더가 채워지면, 이후 인터넷 차단 교실에서도 동작합니다.
# 실행: 마우스 오른쪽 → "PowerShell에서 실행"  또는  powershell -ExecutionPolicy Bypass -File tools\download-offline.ps1
$ErrorActionPreference = 'Stop'
$ver = '0.10.14'
$root = Split-Path -Parent $PSScriptRoot
$mp = Join-Path $root 'vendor\mediapipe'
$wasm = Join-Path $mp 'wasm'
$models = Join-Path $root 'vendor\models'
New-Item -ItemType Directory -Force -Path $wasm, $models | Out-Null
$cdn = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@$ver"
$files = @(
  @("$cdn/vision_bundle.mjs", "$mp\vision_bundle.mjs"),
  @("$cdn/wasm/vision_wasm_internal.js", "$wasm\vision_wasm_internal.js"),
  @("$cdn/wasm/vision_wasm_internal.wasm", "$wasm\vision_wasm_internal.wasm"),
  @("$cdn/wasm/vision_wasm_nosimd_internal.js", "$wasm\vision_wasm_nosimd_internal.js"),
  @("$cdn/wasm/vision_wasm_nosimd_internal.wasm", "$wasm\vision_wasm_nosimd_internal.wasm"),
  @("https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task", "$models\hand_landmarker.task"),
  @("https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task", "$models\pose_landmarker_lite.task")
)
foreach ($f in $files) {
  Write-Host "내려받는 중: $($f[0])"
  Invoke-WebRequest -Uri $f[0] -OutFile $f[1] -UseBasicParsing
}
Write-Host "완료! vendor 폴더에 오프라인 파일이 준비되었습니다." -ForegroundColor Green
