<#
.SYNOPSIS
  插上机器人后自动恢复飞轮调参状态：补端口转发 -> 启动 Shooter Basic -> 写入标定参数 -> 打开网页。
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File tools\restore-pid.ps1
  powershell -ExecutionPolicy Bypass -File tools\restore-pid.ps1 -WaitMinutes 10
#>
param([int]$WaitMinutes = 15)

$ErrorActionPreference = 'Continue'
$Root = Split-Path -Parent $PSScriptRoot
$Adb = Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe'
if (-not (Test-Path $Adb)) { $Adb = 'adb' }
$Node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $Node) { $Node = 'node' }

function Log($m) { Write-Host ('[restore ' + (Get-Date -Format HH:mm:ss) + '] ' + $m) }

Log '等待机器人连接（USB 或 adb）...'
$deadline = (Get-Date).AddMinutes($WaitMinutes)
$found = $false
while ((Get-Date) -lt $deadline) {
  & $Adb start-server 2>&1 | Out-Null
  $dev = (& $Adb devices 2>&1) | Select-String '\sdevice$'
  if ($dev) { $found = $true; break }
  # 顺便试试无线
  & $Adb connect 192.168.43.1:5555 2>&1 | Out-Null
  $dev = (& $Adb devices 2>&1) | Select-String '\sdevice$'
  if ($dev) { $found = $true; break }
  Start-Sleep -Seconds 3
}

if (-not $found) { Log '超时：没有检测到机器人，先插 USB 或连上 FTC-NOkn 再跑一次'; exit 1 }
Log '检测到设备，建立端口转发'
& $Adb forward tcp:8080 tcp:8080 | Out-Null
& $Adb forward tcp:8000 tcp:8000 | Out-Null

$ok = $false
for ($i = 0; $i -lt 40; $i++) {
  try { $r = Invoke-WebRequest 'http://127.0.0.1:8080/dash' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200) { $ok = $true; break } } catch { }
  Start-Sleep -Milliseconds 1000
}
if (-not $ok) { Log '警告：8080 还没起来（RC 应用可能正在重启），继续尝试发送命令' }

Log '启动 Shooter Basic 并写入调参参数'
Push-Location (Join-Path $Root 'tools\tuner')
& $Node 'start-shooter.mjs'
Pop-Location

Log '打开网页'
Start-Process 'http://127.0.0.1:8080/dash'
Start-Sleep -Milliseconds 800
Start-Process 'http://127.0.0.1:8080/?page=java/editor.html'
Log '完成：Dashboard 与 OnBot Java 已打开'