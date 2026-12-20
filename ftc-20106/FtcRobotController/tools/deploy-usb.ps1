<#
.SYNOPSIS
  USB 直连部署：编译 -> adb install -> 重启 RC 应用。全程不切换 Wi-Fi，不断网。

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File tools\deploy-usb.ps1
  powershell -ExecutionPolicy Bypass -File tools\deploy-usb.ps1 -SkipBuild
#>
param(
    [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$Apk  = Join-Path $Root "TeamCode\build\outputs\apk\debug\TeamCode-debug.apk"
$Adb  = Join-Path $env:LOCALAPPDATA "Android\Sdk\platform-tools\adb.exe"
if (-not (Test-Path $Adb)) { $Adb = "adb" }

function Log($m) { Write-Host ("[usb {0:HH:mm:ss}] {1}" -f (Get-Date), $m) }

$mutex = New-Object System.Threading.Mutex($false, "Global\FTC20106_Deploy")
try {
    if (-not $mutex.WaitOne(60000)) { throw "another deploy is running (lock timeout)" }

    if (-not $SkipBuild) {
        Log "building TeamCode ..."
        Push-Location $Root
        & ".\gradlew.bat" ":TeamCode:assembleDebug" --console=plain | Out-Host
        if ($LASTEXITCODE) { throw "build failed (exit $LASTEXITCODE)" }
        Pop-Location
    }
    if (-not (Test-Path $Apk)) { throw "APK not found: $Apk" }
    Log ("APK: {0} ({1:N1} MB)" -f $Apk, ((Get-Item $Apk).Length / 1MB))

    & $Adb start-server 2>&1 | Out-Null
    $devices = (& $Adb devices 2>&1) | Select-String "^\S+\s+device$"
    if (-not $devices) {
        Write-Host ""
        Write-Host "!! 没有检测到 USB 连接的机器人" -ForegroundColor Yellow
        Write-Host "   1) USB 线连到 Control Hub 的 USB-C 口"
        Write-Host "   2) 第一次连可能要等 5 秒（设备端允许 USB 调试）"
        Write-Host "   3) 再跑一次这个脚本"
        Write-Host ""
        Write-Host "   adb devices 当前输出:"
        & $Adb devices | Out-Host
        exit 1
    }
    $serial = ($devices | Select-Object -First 1).ToString().Split()[0]
    Log "device: $serial"

    Log "installing ..."
    & $Adb -s $serial install -r -t $Apk | Out-Host
    if ($LASTEXITCODE) { throw "adb install failed (exit $LASTEXITCODE)" }

    & $Adb -s $serial shell monkey -p com.qualcomm.ftcrobotcontroller -c android.intent.category.LAUNCHER 1 2>&1 | Out-Null
    Log "done: installed and Robot Controller restarted"
}
finally {
    try { & $Adb kill-server 2>&1 | Out-Null } catch { }
    try { $mutex.ReleaseMutex() } catch { }
}
