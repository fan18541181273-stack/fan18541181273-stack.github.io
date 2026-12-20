<#
.SYNOPSIS
  Dashboard 转发看守：每 5 秒检查一次 adb 转发，丢了就补回来。
.DESCRIPTION
  为什么需要它：
    - adb 的端口转发是"挂在 adb 服务进程上"的，不是永久的。
    - Android Studio 启动/重启 adb 服务、拔插 USB、机器人重启，都会把转发清空。
    - 转发一丢，浏览器就显示 "无法访问此网站 / CAN'T BE REACHED"。
#>
$ErrorActionPreference = "SilentlyContinue"
$Adb = Join-Path $env:LOCALAPPDATA "Android\Sdk\platform-tools\adb.exe"
if (-not (Test-Path $Adb)) { $Adb = "adb" }

while ($true) {
    try {
        $devices = (& $Adb devices 2>$null) | Select-String "\sdevice$"
        if ($devices) {
            $list = (& $Adb forward --list 2>$null) -join " "
            if ($list -notmatch "tcp:8080 tcp:8080") { & $Adb forward tcp:8080 tcp:8080 | Out-Null }
            if ($list -notmatch "tcp:8000 tcp:8000") { & $Adb forward tcp:8000 tcp:8000 | Out-Null }
        } elseif (-not ((& $Adb get-state 2>$null) -match "device")) {
            # adb 服务本身挂了才重启它（每 30 秒最多一次）
            if (((Get-Date) - (Get-Item $env:TEMP\..\adbwatch.tmp -ErrorAction SilentlyContinue).LastWriteTime).TotalSeconds -gt 30) {
                & $Adb start-server 2>$null | Out-Null
                Set-Content -Path $env:TEMP\..\adbwatch.tmp -Value (Get-Date)
            }
        }
    } catch { }
    Start-Sleep -Seconds 5
}
