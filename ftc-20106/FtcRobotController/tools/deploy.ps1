<#
.SYNOPSIS
  One-click deploy: build TeamCode -> switch to robot Wi-Fi -> adb install -> restart RC app -> switch back.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File tools\deploy.ps1
  powershell -ExecutionPolicy Bypass -File tools\deploy.ps1 -Stay        # stay on robot Wi-Fi and open Dashboard (for human tuning)
  powershell -ExecutionPolicy Bypass -File tools\deploy.ps1 -SkipBuild   # reuse the last built APK

.NOTES
  - The robot Wi-Fi profile must already be saved in Windows (connect to it manually once).
  - This PC has ONE Wi-Fi adapter: while connected to the robot there is NO internet,
    so Claude/agents are offline until the script switches back. Default mode always switches back.
  - Only one deploy can run at a time (system-wide mutex), so parallel agents queue up safely.
#>
param(
    [string]$RobotSsid = "FTC-NOkn",   # 这台 Control Hub 的 Wi-Fi 名（读 /sdcard/FIRST 配置实测），不是 20106-RC
    [string]$RobotIp   = "192.168.43.1",
    [string]$HomeSsid  = "",          # default: the network you are on when the script starts
    [switch]$SkipBuild,
    [switch]$Stay,                    # stay on robot Wi-Fi and open Dashboard in the browser
    [int]$TimeoutSec   = 40
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot           # repo (or worktree) root
$Apk  = Join-Path $Root "TeamCode\build\outputs\apk\debug\TeamCode-debug.apk"
$Adb  = Join-Path $env:LOCALAPPDATA "Android\Sdk\platform-tools\adb.exe"
if (-not (Test-Path $Adb)) { $Adb = "adb" }
$Target = "${RobotIp}:5555"

function Log($msg) { Write-Host ("[deploy {0:HH:mm:ss}] {1}" -f (Get-Date), $msg) }

function Get-Ssid {
    $line = netsh wlan show interfaces | Select-String '^\s*SSID\s*:' | Select-Object -First 1
    if ($line) { return ($line.ToString() -split ':', 2)[1].Trim() } else { return "" }
}

function Test-Tcp($hostName, $port, $ms = 1500) {
    $c = New-Object Net.Sockets.TcpClient
    try { $ok = $c.BeginConnect($hostName, $port, $null, $null).AsyncWaitHandle.WaitOne($ms); return ($ok -and $c.Connected) }
    catch { return $false } finally { $c.Close() }
}

Add-Type -Namespace Native -Name Wlan -MemberDefinition @'
[DllImport("wlanapi.dll")] public static extern int WlanOpenHandle(uint v, IntPtr r, out uint nv, out IntPtr h);
[DllImport("wlanapi.dll")] public static extern int WlanEnumInterfaces(IntPtr h, IntPtr r, out IntPtr list);
[DllImport("wlanapi.dll")] public static extern int WlanScan(IntPtr h, ref Guid g, IntPtr s, IntPtr ie, IntPtr r);
[DllImport("wlanapi.dll")] public static extern int WlanCloseHandle(IntPtr h, IntPtr r);
'@

# Windows only connects to networks in its scan cache; force a fresh scan first.
function Invoke-WlanScan {
    $nv = 0; $h = [IntPtr]::Zero; $list = [IntPtr]::Zero
    if ([Native.Wlan]::WlanOpenHandle(2, [IntPtr]::Zero, [ref]$nv, [ref]$h)) { return }
    try {
        if ([Native.Wlan]::WlanEnumInterfaces($h, [IntPtr]::Zero, [ref]$list)) { return }
        $buf = New-Object byte[] 16
        [Runtime.InteropServices.Marshal]::Copy([IntPtr]($list.ToInt64() + 8), $buf, 0, 16)   # first interface GUID
        $guid = New-Object Guid (, $buf)
        [void][Native.Wlan]::WlanScan($h, [ref]$guid, [IntPtr]::Zero, [IntPtr]::Zero, [IntPtr]::Zero)
    } finally { [void][Native.Wlan]::WlanCloseHandle($h, [IntPtr]::Zero) }
}

function Connect-Wifi($ssid, [scriptblock]$ready) {
    $deadline = (Get-Date).AddSeconds($TimeoutSec)
    $nextTry = Get-Date
    while ((Get-Date) -lt $deadline) {
        $cur = Get-Ssid
        if ($cur -eq $ssid -and (& $ready)) { Log "Connected to '$ssid'."; return }
        if ($cur -ne $ssid -and (Get-Date) -ge $nextTry) {
            Log "Scanning and connecting to '$ssid'..."
            Invoke-WlanScan; Start-Sleep -Seconds 3
            netsh wlan connect name="$ssid" | Out-Null
            $nextTry = (Get-Date).AddSeconds(8)
        }
        Start-Sleep -Milliseconds 700
    }
    if ((Get-Ssid) -eq $ssid) { throw "Joined '$ssid' but the target did not respond (robot app / adb not ready?)" }
    throw "Could not join '$ssid' within $TimeoutSec s (robot powered on? in range?)"
}

# ---- one deploy at a time --------------------------------------------------
$mutex = New-Object Threading.Mutex($false, "Global\FTC-Robot-Deploy")
Log "Waiting for deploy lock..."
try { [void]$mutex.WaitOne() } catch [Threading.AbandonedMutexException] { }   # previous deploy crashed
$switched = $false
$original = Get-Ssid
if (-not $HomeSsid) { $HomeSsid = $original }

try {
    # 1. Build while we still have internet (Gradle may need to download dependencies)
    if (-not $SkipBuild) {
        Log "Building TeamCode..."
        Push-Location $Root
        try { & .\gradlew.bat :TeamCode:assembleDebug --console=plain -q; if ($LASTEXITCODE) { throw "Build failed (exit $LASTEXITCODE)" } }
        finally { Pop-Location }
    }
    if (-not (Test-Path $Apk)) { throw "APK not found: $Apk" }
    Log ("APK: {0} ({1:N1} MB)" -f $Apk, ((Get-Item $Apk).Length / 1MB))

    # 2. Switch to the robot network
    if ($original -ne $RobotSsid) { $switched = $true }
    Connect-Wifi $RobotSsid { Test-Tcp $RobotIp 5555 }

    # 3. Install over adb and restart the Robot Controller app
    & $Adb start-server 2>&1 | Out-Null
    $connected = $false
    for ($i = 1; $i -le 5 -and -not $connected; $i++) {
        $out = (& $Adb connect $Target 2>&1 | Out-String).Trim()
        Log "adb connect: $out"
        $connected = $out -match "connected to"
        if (-not $connected) { Start-Sleep -Seconds 2 }
    }
    if (-not $connected) { throw "adb could not connect to $Target" }
    Log "Installing..."
    & $Adb -s $Target install -r -t $Apk | Out-Host
    if ($LASTEXITCODE) { throw "adb install failed (exit $LASTEXITCODE)" }
    & $Adb -s $Target shell monkey -p com.qualcomm.ftcrobotcontroller -c android.intent.category.LAUNCHER 1 | Out-Null
    Log "Installed and Robot Controller restarted. SUCCESS"

    if ($Stay) {
        $switched = $false
        Start-Process "http://${RobotIp}:8080/dash"
        Log "Staying on '$RobotSsid' (no internet). Dashboard opened."
    }
}
finally {
    # The adb server daemon inherits our stdout; stop it, or callers that capture output never see the script finish
    & $Adb kill-server 2>&1 | Out-Null

    # 4. Always go back to the original network, so agents get internet again
    if ($switched -and $HomeSsid -and $HomeSsid -ne $RobotSsid) {
        try { Connect-Wifi $HomeSsid { [bool](Resolve-DnsName "github.com" -ErrorAction SilentlyContinue) } }
        catch { Log "WARNING: could not reconnect to '$HomeSsid': $_" }
    }
    $mutex.ReleaseMutex()
}
