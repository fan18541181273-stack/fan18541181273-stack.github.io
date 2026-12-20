<#
.SYNOPSIS
  打开 FTC Dashboard：优先直连机器人 Wi-Fi（192.168.43.1:8080/dash），直连不可达时才用 adb 转发。

.DESCRIPTION
  连接顺序：
    1. 直接探测 http://<RobotIp>:8080/dash。能打开就直接用这个地址，完全不碰 adb 转发。
    2. 直连不可达时，才从 adb devices -l 里挑选真正的机器人设备：
         - 排除 emulator-5554 以及 sdk_gphone / emu64 / goldfish / ranchu 等模拟器；
         - 清理占用本地 8080/8000 的旧转发（例如旧配置里指向 emulator-5554 的转发）；
         - 用 adb -s <机器人> forward 建立转发，再打开 http://127.0.0.1:8080/dash。
    3. 找不到机器人、adb 不可用或转发失败时，输出当前设备、Wi-Fi、直连探测结果和排查建议。

  脚本不会切换或断开 Wi-Fi，也不会安装/重启机器人上的应用。
  无线 adb 经常 offline：脚本在未发现在线机器人且机器人 5555 端口可达时，会尝试 adb connect。

  注意：旧 adb forward 可能把 127.0.0.1:8000 指向 emulator-5554；走 adb 转发时 tuner 脚本
  需要显式使用 --url=ws://127.0.0.1:8000（或设置 FTC_DASH_URL），详见 tools\tuner\README.md。

.PARAMETER RobotIp
  机器人 IP 或主机名，默认 192.168.43.1。未显式传参时可用环境变量 FTC_ROBOT_IP / FTC_ROBOT_HOST 覆盖。

.PARAMETER DashPort
  adb 转发后的本地网页端口，默认 8080（机器人端网页端口固定为 8080）。

.PARAMETER WsPort
  adb 转发后的本地 WebSocket 端口，默认 8000（机器人端 WebSocket 端口固定为 8000）。

.PARAMETER AdbPath
  可选：显式指定 adb.exe 路径；默认自动查找 Android SDK platform-tools 或 PATH 里的 adb。

.PARAMETER WaitSec
  adb 转发建立后等待网页响应的秒数，默认 15。

.PARAMETER ProbeTimeoutSec
  直连探测的超时秒数，默认 2。

.PARAMETER NoOpen
  不启动浏览器，只检查/建立连接并打印 URL（测试用）。

.PARAMETER NoAdbConnect
  未发现在线机器人时，不自动 adb connect。

.PARAMETER Help
  显示帮助。

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File tools\dashboard.ps1
  powershell -ExecutionPolicy Bypass -File tools\dashboard.ps1 -NoOpen
  powershell -ExecutionPolicy Bypass -File tools\dashboard.ps1 -RobotIp 192.168.43.1 -WaitSec 20
#>
param(
    [string]$RobotIp = "192.168.43.1",
    [int]$DashPort = 8080,
    [int]$WsPort = 8000,
    [string]$AdbPath = "",
    [int]$WaitSec = 15,
    [int]$ProbeTimeoutSec = 2,
    [switch]$NoOpen,
    [switch]$NoAdbConnect,
    [switch]$Help
)

$ErrorActionPreference = "Stop"

if ($Help) {
    Write-Host @"
用法: powershell -ExecutionPolicy Bypass -File tools\dashboard.ps1 [参数]

连接顺序: 先直连 http://<RobotIp>:8080/dash；不可达才用 adb 转发（自动选机器人、排除 emulator）。

  -RobotIp <ip>          机器人 IP/主机名，默认 192.168.43.1（可用环境变量 FTC_ROBOT_IP 覆盖）
  -DashPort <port>       adb 转发后的本地网页端口，默认 8080
  -WsPort <port>         adb 转发后的本地 WebSocket 端口，默认 8000
  -AdbPath <path>        指定 adb.exe（默认自动查找 platform-tools）
  -WaitSec <sec>         建立转发后等待网页响应的秒数，默认 15
  -ProbeTimeoutSec <sec> 直连探测超时秒数，默认 2
  -NoOpen                不启动浏览器，只打印 URL（测试用）
  -NoAdbConnect          未发现在线机器人时不自动 adb connect
  -Help                  显示本帮助

走 adb 转发时，tuner 脚本需显式指定本地地址:
  `$env:FTC_DASH_URL='ws://127.0.0.1:8000'; node _status.mjs
"@
    exit 0
}

# ---- 参数校验 / 环境变量回退 ------------------------------------------------
if (-not $PSBoundParameters.ContainsKey('RobotIp')) {
    if ($env:FTC_ROBOT_IP -and $env:FTC_ROBOT_IP.Trim()) { $RobotIp = $env:FTC_ROBOT_IP.Trim() }
    elseif ($env:FTC_ROBOT_HOST -and $env:FTC_ROBOT_HOST.Trim()) { $RobotIp = $env:FTC_ROBOT_HOST.Trim() }
}
$RobotIp = "$RobotIp".Trim()
if (-not $RobotIp) {
    Write-Host "!! -RobotIp 不能为空" -ForegroundColor Yellow
    exit 1
}
if ($RobotIp -match '[\s/]' -or $RobotIp -match ':') {
    Write-Host "!! -RobotIp 只填 IP/主机名（不带 http://、路径或端口）: $RobotIp" -ForegroundColor Yellow
    exit 1
}
if ($DashPort -lt 1 -or $DashPort -gt 65535) {
    Write-Host "!! -DashPort 无效: $DashPort（应为 1-65535）" -ForegroundColor Yellow
    exit 1
}
if ($WsPort -lt 1 -or $WsPort -gt 65535) {
    Write-Host "!! -WsPort 无效: $WsPort（应为 1-65535）" -ForegroundColor Yellow
    exit 1
}
if ($WaitSec -lt 1) { $WaitSec = 1 }
if ($ProbeTimeoutSec -lt 1) { $ProbeTimeoutSec = 1 }

$RobotHost      = $RobotIp
$RobotAdbSerial = "${RobotIp}:5555"
$DirectUrl      = "http://${RobotHost}:8080/dash"
$DirectWsUrl    = "ws://${RobotHost}:8000"
$LocalUrl       = "http://127.0.0.1:${DashPort}/dash"
$LocalWsUrl     = "ws://127.0.0.1:${WsPort}"
$script:Adb     = $null

# ---- 输出辅助 --------------------------------------------------------------
function Log([string]$Message) { Write-Host ("[dash] " + $Message) }
function Warn([string]$Message) { Write-Host ("[dash] " + $Message) -ForegroundColor Yellow }
function Fail([string]$Message) { Write-Host ("!! " + $Message) -ForegroundColor Yellow }

# ---- 网络探测 --------------------------------------------------------------
# 返回 HTTP 状态码；超时/连接失败返回 0。强制不走系统代理，避免 192.168.x.x 被代理劫持。
function Get-HttpStatus {
    param(
        [string]$Url,
        [int]$TimeoutSec = 2
    )
    $ms = [Math]::Max(500, $TimeoutSec * 1000)
    try {
        $req = [System.Net.WebRequest]::Create($Url)
        $req.Method = 'GET'
        $req.Proxy = $null
        $req.Timeout = $ms
        $req.ReadWriteTimeout = $ms
        if ($req -is [System.Net.HttpWebRequest]) { $req.AllowAutoRedirect = $true }
        $resp = $req.GetResponse()
        try {
            return [int]$resp.StatusCode
        } finally {
            try { $resp.Close() } catch { }
        }
    } catch [System.Net.WebException] {
        $resp = $_.Exception.Response
        if ($resp) {
            try { return [int]$resp.StatusCode }
            catch { return 0 }
            finally { try { $resp.Close() } catch { } }
        }
        return 0
    } catch {
        return 0
    }
}

function Test-Tcp {
    param(
        [string]$HostName,
        [int]$Port,
        [int]$TimeoutMs = 1200
    )
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $ar = $client.BeginConnect($HostName, $Port, $null, $null)
        if (-not $ar.AsyncWaitHandle.WaitOne($TimeoutMs)) { return $false }
        $client.EndConnect($ar)
        return $true
    } catch {
        return $false
    } finally {
        try { $client.Close() } catch { }
    }
}

function Get-Ssid {
    try {
        $line = netsh wlan show interfaces 2>$null | Select-String '^\s*SSID\s*:' | Select-Object -First 1
        if ($line) { return (($line.ToString() -split ':', 2)[1]).Trim() }
    } catch { }
    return ""
}

# ---- adb 辅助 --------------------------------------------------------------
function Resolve-AdbPath {
    if ($AdbPath) {
        if (Test-Path -LiteralPath $AdbPath) { return (Resolve-Path -LiteralPath $AdbPath).Path }
        return $null
    }
    $candidates = @()
    if ($env:LOCALAPPDATA) { $candidates += (Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe') }
    if ($env:ANDROID_HOME) { $candidates += (Join-Path $env:ANDROID_HOME 'platform-tools\adb.exe') }
    if ($env:ANDROID_SDK_ROOT) { $candidates += (Join-Path $env:ANDROID_SDK_ROOT 'platform-tools\adb.exe') }
    foreach ($p in $candidates) {
        if ($p -and (Test-Path -LiteralPath $p)) { return $p }
    }
    $cmd = Get-Command adb -ErrorAction SilentlyContinue
    if ($cmd) {
        if ($cmd.Path) { return $cmd.Path }
        if ($cmd.Source) { return $cmd.Source }
    }
    return $null
}

# 调用 adb 并捕获输出/退出码；不因 adb 写 stderr 而中断脚本
function Invoke-Adb {
    param([string[]]$Arguments)
    if (-not $script:Adb) {
        return [pscustomobject]@{ ExitCode = -1; Output = "adb 未找到" }
    }
    $prev = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        $out = (& $script:Adb @Arguments 2>&1 | Out-String).Trim()
        $code = $LASTEXITCODE
        if ($null -eq $code) { $code = 0 }
        return [pscustomobject]@{ ExitCode = [int]$code; Output = $out }
    } catch {
        return [pscustomobject]@{ ExitCode = -1; Output = $_.Exception.Message }
    } finally {
        $ErrorActionPreference = $prev
    }
}

# 判断设备是否为模拟器（按 serial 与 adb devices -l 的 model/product/device 字段）
function Test-IsEmulator {
    param([string]$Serial, [string]$Info)
    if ($Serial -match '^(emulator-|localhost:|127\.0\.0\.1:)') { return $true }
    if ($Info -match '(?i)(sdk_gphone|emu64|goldfish|ranchu|Android SDK built for)') { return $true }
    if ($Info -match '(?i)(^|\s)(model|product|device):(sdk_|emu|goldfish|ranchu)') { return $true }
    return $false
}

function Get-AdbDevices {
    $r = Invoke-Adb @('devices', '-l')
    $list = New-Object System.Collections.ArrayList
    if (-not $r.Output) { return $list.ToArray() }
    foreach ($line in ($r.Output -split "`r?`n")) {
        $t = $line.Trim()
        if (-not $t) { continue }
        if ($t -match '^List of devices') { continue }
        if ($t -match '^\*') { continue }
        $parts = $t -split '\s+', 3
        if ($parts.Count -lt 2) { continue }
        $serial = $parts[0]
        $state = $parts[1]
        if ($state -notin @('device', 'offline', 'unauthorized', 'authorizing', 'recovery', 'sideload', 'bootloader', 'no')) { continue }
        $info = if ($parts.Count -ge 3) { $parts[2] } else { "" }
        [void]$list.Add([pscustomobject]@{
            Serial     = $serial
            State      = $state
            Info       = $info
            IsEmulator = (Test-IsEmulator -Serial $serial -Info $info)
        })
    }
    return $list.ToArray()
}

function Get-AdbForwards {
    $r = Invoke-Adb @('forward', '--list')
    $list = New-Object System.Collections.ArrayList
    if (-not $r.Output) { return $list.ToArray() }
    foreach ($line in ($r.Output -split "`r?`n")) {
        $t = $line.Trim()
        if (-not $t) { continue }
        $parts = $t -split '\s+'
        if ($parts.Count -lt 3) { continue }
        [void]$list.Add([pscustomobject]@{
            Serial = $parts[0]
            Local  = $parts[1]
            Remote = $parts[2]
        })
    }
    return $list.ToArray()
}

function Select-RobotDevice {
    param($Devices, [string]$RobotIp)
    $online = @($Devices | Where-Object { -not $_.IsEmulator -and $_.State -eq 'device' })
    if ($online.Count -eq 0) { return $null }

    $preferred = @($online | Where-Object { $_.Serial -eq "${RobotIp}:5555" -or $_.Serial -like "${RobotIp}:*" })
    $wireless  = @($online | Where-Object { $_.Serial -match '^\d{1,3}(\.\d{1,3}){3}:\d+$' })
    if ($preferred.Count -gt 0) { $pick = $preferred[0] }
    elseif ($wireless.Count -gt 0) { $pick = $wireless[0] }
    else { $pick = $online[0] }

    if ($online.Count -gt 1) {
        Log ("检测到多个非模拟器在线设备，选择: {0}（其余忽略）" -f $pick.Serial)
    }
    return $pick
}

function Open-DashboardUrl {
    param([string]$Url)
    if ($NoOpen) {
        Log "未启动浏览器（-NoOpen）；URL: $Url"
        return
    }
    try {
        Start-Process $Url
        Log "已打开浏览器: $Url"
    } catch {
        Warn ("无法自动打开浏览器: " + $_.Exception.Message)
        Write-Host "   请手动打开: $Url"
    }
}

function Show-NoRobotError {
    param(
        $Devices,
        [string]$DirectUrl,
        [int]$DirectStatus,
        [string]$Ssid,
        [string]$ConnectOut,
        [string]$RobotAdbSerial
    )
    Write-Host ""
    Fail "找不到可用的机器人 adb 设备（模拟器已排除）。"
    $devs = @($Devices)
    if ($devs.Count -gt 0) {
        Write-Host "   当前 adb 设备:"
        foreach ($d in $devs) {
            if ($d.IsEmulator) { $tag = "模拟器，已排除" }
            elseif ($d.State -eq "device") { $tag = "在线" }
            else { $tag = $d.State }
            Write-Host ("     - {0}  {1}  [{2}]" -f $d.Serial, $d.State, $tag)
        }
    } else {
        Write-Host "   当前 adb 设备: (无)"
    }
    if ($Ssid) { $ssidText = $Ssid } else { $ssidText = "(未知)" }
    Write-Host ("   当前 Wi-Fi: {0}" -f $ssidText)
    if ($DirectStatus -eq 0) { $directText = "超时/不可达" } else { $directText = "HTTP $DirectStatus" }
    Write-Host ("   直连 {0}: {1}" -f $DirectUrl, $directText)
    if ($ConnectOut) { Write-Host ("   adb connect: {0}" -f $ConnectOut) }
    Write-Host "   排查:"
    Write-Host "     1) 机器人是否开机、在范围内？电脑是否已连机器人 Wi-Fi？"
    Write-Host "     2) RC 应用是否在运行、Dashboard 是否启用？刚重启要等十几秒。"
    Write-Host ("     3) USB 线是否插好？无线 adb 是否 offline（可试: adb connect {0}）？" -f $RobotAdbSerial)
    Write-Host "     4) 旧转发可能指向 emulator：adb forward --list 查看；本脚本不会修改 Wi-Fi。"
}

# ============================================================================
# 主流程
# ============================================================================

# 1) 优先直连机器人 Wi-Fi
Log "检查直连: $DirectUrl"
$directStatus = Get-HttpStatus -Url $DirectUrl -TimeoutSec $ProbeTimeoutSec
if ($directStatus -ge 200 -and $directStatus -lt 400) {
    Log ("直连可达（HTTP {0}），不经过 adb 转发" -f $directStatus)
    Log ("tuner 默认地址可直接用: {0}" -f $DirectWsUrl)
    Open-DashboardUrl $DirectUrl
    exit 0
}
if ($directStatus -eq 0) { $directText = "超时/不可达" } else { $directText = "HTTP $directStatus" }
Log ("直连不可达（{0}）；改用 adb 转发" -f $directText)
$ssid = Get-Ssid
if ($ssid) { Log "当前 Wi-Fi: $ssid" } else { Log "当前 Wi-Fi: (未知/未连接)" }

# 2) 直连不可达 -> adb 转发
$adb = Resolve-AdbPath
if (-not $adb) {
    if ($AdbPath) { Fail "找不到指定的 adb: $AdbPath" }
    else { Fail "找不到 adb（已查找 Android SDK platform-tools 与 PATH）" }
    Write-Host "   无法走 adb 转发；若电脑已直连机器人 Wi-Fi，请检查 $DirectUrl 是否可达。"
    exit 1
}
$script:Adb = $adb
Log "使用 adb: $adb"

$devices = @(Get-AdbDevices)
foreach ($e in @($devices | Where-Object { $_.IsEmulator })) {
    Log ("排除模拟器设备: {0}" -f $e.Serial)
}
$robot = Select-RobotDevice -Devices $devices -RobotIp $RobotIp
$connectOut = ""

if (-not $robot -and -not $NoAdbConnect) {
    if (Test-Tcp -HostName $RobotHost -Port 5555 -TimeoutMs 1000) {
        $offlineRobot = @($devices | Where-Object { -not $_.IsEmulator -and $_.Serial -eq $RobotAdbSerial -and $_.State -ne 'device' })
        if ($offlineRobot.Count -gt 0) {
            Log ("发现离线机器人 adb 条目 ${RobotAdbSerial}，先 adb disconnect 再重连")
            [void](Invoke-Adb @('disconnect', $RobotAdbSerial))
        }
        Log ("未发现在线机器人；尝试 adb connect ${RobotAdbSerial}")
        $cr = Invoke-Adb @('connect', $RobotAdbSerial)
        $connectOut = $cr.Output
        if ($connectOut) { Log ("adb connect: " + $connectOut) }
        Start-Sleep -Milliseconds 800
        $devices = @(Get-AdbDevices)
        $robot = Select-RobotDevice -Devices $devices -RobotIp $RobotIp
    } else {
        Log ("未发现在线机器人；${RobotHost}:5555 不可达，跳过 adb connect")
    }
}

if (-not $robot) {
    Show-NoRobotError -Devices $devices -DirectUrl $DirectUrl -DirectStatus $directStatus -Ssid $ssid -ConnectOut $connectOut -RobotAdbSerial $RobotAdbSerial
    exit 1
}

Log ("选择机器人设备: {0}" -f $robot.Serial)

# 3) 建立转发：只选择机器人设备；清掉占用同一本地端口的旧转发（尤其是 emulator）
$targets = @(
    [pscustomobject]@{ Local = "tcp:$DashPort"; Remote = 'tcp:8080'; Label = '网页';     LocalPort = $DashPort },
    [pscustomobject]@{ Local = "tcp:$WsPort";   Remote = 'tcp:8000'; Label = '实时数据'; LocalPort = $WsPort }
)

$forwards = @(Get-AdbForwards)
foreach ($t in $targets) {
    foreach ($f in @($forwards | Where-Object { $_.Local -eq $t.Local })) {
        if ($f.Serial -ne $robot.Serial -or $f.Remote -ne $t.Remote) {
            if ($f.Serial -match '^(emulator-|localhost:|127\.0\.0\.1:)') { $kind = '模拟器旧转发' } else { $kind = '旧转发' }
            Log ("移除{0}: {1} {2} -> {3}" -f $kind, $f.Serial, $f.Local, $f.Remote)
            $rm = Invoke-Adb @('-s', $f.Serial, 'forward', '--remove', $f.Local)
            if ($rm.ExitCode -ne 0) {
                Warn ("移除旧转发失败（{0}）: {1}" -f $f.Serial, $rm.Output)
            }
        }
    }
}

$forwards = @(Get-AdbForwards)
foreach ($t in $targets) {
    $existing = @($forwards | Where-Object { $_.Serial -eq $robot.Serial -and $_.Local -eq $t.Local -and $_.Remote -eq $t.Remote })
    if ($existing.Count -gt 0) {
        Log ("转发已存在: {0} -> 127.0.0.1:{1}" -f $t.Label, $t.LocalPort)
        continue
    }
    $add = Invoke-Adb @('-s', $robot.Serial, 'forward', $t.Local, $t.Remote)
    if ($add.ExitCode -ne 0) {
        Fail ("无法建立 adb 转发: {0} -> {1}" -f $t.Local, $t.Remote)
        if ($add.Output) { Write-Host ("   adb: " + $add.Output) -ForegroundColor Yellow }
        Write-Host "   本地端口可能被占用（检查旧转发/其他进程），或机器人 adb 连接已断开。"
        exit 1
    }
}

$forwards = @(Get-AdbForwards)
foreach ($t in $targets) {
    $okFwd = @($forwards | Where-Object { $_.Serial -eq $robot.Serial -and $_.Local -eq $t.Local -and $_.Remote -eq $t.Remote })
    if ($okFwd.Count -eq 0) {
        Fail ("转发校验失败: {0} 未指向 {1} {2}（可能被其他设备占用）" -f $t.Local, $robot.Serial, $t.Remote)
        exit 1
    }
}
Log ("已设置转发: {0} -> 127.0.0.1:{1}(网页) / 127.0.0.1:{2}(实时数据)" -f $robot.Serial, $DashPort, $WsPort)

# 4) 等网页就绪（机器人刚重启时可能十几秒才起来）
Log "等待网页就绪: $LocalUrl"
$deadline = (Get-Date).AddSeconds([Math]::Max(1, $WaitSec))
$localStatus = 0
while ((Get-Date) -lt $deadline) {
    $localStatus = Get-HttpStatus -Url $LocalUrl -TimeoutSec 2
    if ($localStatus -ge 200 -and $localStatus -lt 400) { break }
    Start-Sleep -Milliseconds 500
}

if ($localStatus -lt 200 -or $localStatus -ge 400) {
    Fail ("adb 转发已建立，但 {0} 没有响应（最后 HTTP {1}）" -f $LocalUrl, $localStatus)
    Write-Host "   可能原因:"
    Write-Host "     1) 机器人刚重启，RC 应用/网页服务还需十几秒 -> 稍后重跑本脚本"
    Write-Host "     2) RC 应用没在运行，或 Dashboard 被禁用 -> 看 Control Hub 屏幕"
    Write-Host ("     3) 机器人 adb 变 offline -> 重插 USB，或 adb connect {0}" -f $RobotAdbSerial)
    Write-Host "     4) 若已直连机器人 Wi-Fi，可直接打开 $DirectUrl"
    exit 1
}

Log "转发就绪: $LocalUrl"
Log "tuner 请显式指定本地地址: `$env:FTC_DASH_URL='$LocalWsUrl'; node _status.mjs   （或 node _status.mjs --url=$LocalWsUrl）"
Open-DashboardUrl $LocalUrl
exit 0
