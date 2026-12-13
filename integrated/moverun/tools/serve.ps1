# 무브런 모션 아케이드 - Windows 내장 PowerShell 로컬 서버 (Node.js/Python 설치 불필요)
# start.bat 이 이 파일을 실행합니다. 종료: 이 창을 닫거나 Ctrl+C
param([int]$Port = 8080, [switch]$NoBrowser)

$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}
$Host.UI.RawUI.WindowTitle = '무브런 모션 아케이드 (이 창을 닫으면 종료됩니다)'

$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if (-not (Test-Path (Join-Path $root 'index.html'))) {
  Write-Host ''
  Write-Host '[오류] index.html 을 찾을 수 없습니다.' -ForegroundColor Red
  Write-Host '압축(ZIP) 파일을 먼저 풀어 주세요: ZIP 파일 오른쪽 클릭 > [압축 풀기] 후 폴더 안의 start.bat 실행'
  exit 1
}

$types = @{
  '.html' = 'text/html; charset=utf-8'; '.htm' = 'text/html; charset=utf-8'
  '.js' = 'text/javascript; charset=utf-8'; '.mjs' = 'text/javascript; charset=utf-8'
  '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json; charset=utf-8'
  '.webmanifest' = 'application/manifest+json'; '.svg' = 'image/svg+xml'; '.png' = 'image/png'
  '.ico' = 'image/x-icon'; '.wasm' = 'application/wasm'; '.task' = 'application/octet-stream'
  '.md' = 'text/plain; charset=utf-8'; '.txt' = 'text/plain; charset=utf-8'
}

# 사용 가능한 포트 찾기 (8080 이 사용 중이면 8081, 8082 ...)
$listener = $null
for ($p = $Port; $p -lt ($Port + 30); $p++) {
  $l = New-Object System.Net.HttpListener
  $l.Prefixes.Add("http://localhost:$p/")
  try { $l.Start(); $listener = $l; $Port = $p; break } catch { try { $l.Close() } catch {} }
}
if (-not $listener) {
  Write-Host '[오류] 서버를 시작할 수 없습니다 (포트 8080~8109 모두 사용 중이거나 보안 프로그램이 차단).' -ForegroundColor Red
  exit 1
}

$url = "http://localhost:$Port/"
Write-Host ''
Write-Host '  ======================================================' -ForegroundColor Cyan
Write-Host '    무브런 모션 아케이드 실행 중' -ForegroundColor Cyan
Write-Host "    주소: $url" -ForegroundColor Yellow
Write-Host '    * 게임하는 동안 이 창을 닫지 마세요 (최소화는 가능)' -ForegroundColor Cyan
Write-Host '    * 크롬 또는 엣지 브라우저를 권장합니다' -ForegroundColor Cyan
Write-Host '  ======================================================' -ForegroundColor Cyan
Write-Host ''

if (-not $NoBrowser) {
  $chrome = @(
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
  ) | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
  try {
    if ($chrome) { Start-Process -FilePath $chrome -ArgumentList $url } else { Start-Process $url }
  } catch { Write-Host "브라우저를 직접 열고 주소창에 $url 를 입력하세요." -ForegroundColor Yellow }
}

function Send-Status($res, [int]$code, [string]$msg) {
  $b = [System.Text.Encoding]::UTF8.GetBytes($msg)
  $res.StatusCode = $code
  $res.ContentType = 'text/plain; charset=utf-8'
  $res.ContentLength64 = $b.Length
  $res.OutputStream.Write($b, 0, $b.Length)
}

try {
  while ($listener.IsListening) {
    $task = $listener.GetContextAsync()
    while (-not $task.AsyncWaitHandle.WaitOne(300)) { }   # Ctrl+C 로 종료 가능하도록 대기
    $ctx = $task.GetAwaiter().GetResult()
    $req = $ctx.Request; $res = $ctx.Response
    try {
      $rel = [System.Uri]::UnescapeDataString($req.Url.AbsolutePath)
      if ($rel.EndsWith('/')) { $rel += 'index.html' }
      $full = [System.IO.Path]::GetFullPath((Join-Path $root ($rel.TrimStart('/') -replace '/', '\')))
      if (-not $full.StartsWith($root.TrimEnd('\') + '\', [System.StringComparison]::OrdinalIgnoreCase)) {
        Send-Status $res 403 'Forbidden'
      } elseif (-not [System.IO.File]::Exists($full)) {
        Send-Status $res 404 'Not found'
      } else {
        $ext = [System.IO.Path]::GetExtension($full).ToLowerInvariant()
        $ct = $types[$ext]; if (-not $ct) { $ct = 'application/octet-stream' }
        $res.ContentType = $ct
        $res.Headers.Add('Cache-Control', 'no-cache')
        $res.Headers.Add('X-Content-Type-Options', 'nosniff')
        $fs = [System.IO.File]::OpenRead($full)
        try {
          $res.ContentLength64 = $fs.Length
          if ($req.HttpMethod -ne 'HEAD') { $fs.CopyTo($res.OutputStream) }
        } finally { $fs.Dispose() }
      }
    } catch {
      try { Send-Status $res 500 'Server error' } catch {}
    } finally {
      try { $res.OutputStream.Close() } catch {}
    }
  }
} finally {
  $listener.Stop(); $listener.Close()
}
