<#
.SYNOPSIS
  快速部署：编译 → 备份机器人当前 APK（优先 adb 拉取；不可用时降级保留上次本地部署的 APK）→ 通过 RC 网页通道上传新 APK 并安装。
.DESCRIPTION
  不需要 USB 即可上传：走 Control Hub 的 8080（Manager）HTTP 上传 + 8081 WebSocket 确认。
  上传前会尽量保留一份确实能回到旧版本的 APK：
    1) 优先用 adb 从机器人拉取当前安装的 APK（adb shell pm path + adb pull）。只选非模拟器设备，绝不会选 emulator-*。
    2) adb 离线/不可用/拉取失败时，降级为复制本机上一次成功部署的 APK（backups\apk\last-deployed.apk），并打印醒目警告。
    3) 两者都没有（首次运行 / 只有一个新 APK / 备份失败）时默认中止；确需继续请加 -AllowNoBackup（本次部署将无法回滚）。
  latest.apk 是“回滚目标”（部署前的旧版本），绝不是本次新编的 APK；备份来源和 SHA256 记录在 latest.json。
  -Rollback 只接受来源记录完整且 SHA256 校验通过的 latest.apk；旧版脚本留下的 latest.apk 无法确认来源，会被拒绝。
  详细文件说明见同目录 fast-deploy.md。
.PARAMETER SkipBuild
  跳过 gradle 编译（直接用已有的 APK）
.PARAMETER Yes
  跳过确认提示
.PARAMETER HostIP
  机器人 IP，默认 192.168.43.1
.PARAMETER Rollback
  把最近一次部署前保留的旧版 APK（latest.apk）传回机器人（单步回滚）
.PARAMETER AdbSerial
  明确指定机器人 adb 序列号。不指定时自动选择“唯一一台在线、非模拟器、且已安装 FTC RC 包的设备”；多台设备时不猜测。
.PARAMETER AdbPath
  adb.exe 路径（默认依次查 PATH、ANDROID_HOME、ANDROID_SDK_ROOT、%LOCALAPPDATA%\Android\Sdk、local.properties）
.PARAMETER AllowNoBackup
  没有可信旧版 APK 时仍继续部署；本次部署后无法用 -Rollback 回退。默认中止。
.EXAMPLE
  .\tools\fast-deploy.ps1
  .\tools\fast-deploy.ps1 -SkipBuild -Yes
  .\tools\fast-deploy.ps1 -AdbSerial R5CT20106
  .\tools\fast-deploy.ps1 -Rollback
  .\tools\fast-deploy.ps1 -AllowNoBackup
#>
param(
  [switch]$SkipBuild,
  [switch]$Yes,
  [string]$HostIP = '192.168.43.1',
  [switch]$Rollback,
  [string]$AdbSerial = '',
  [string]$AdbPath = '',
  [switch]$AllowNoBackup
)

$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$Apk = Join-Path $Root 'TeamCode\build\outputs\apk\debug\TeamCode-debug.apk'
$BackupDir = Join-Path $Root 'backups\apk'
$Latest = Join-Path $BackupDir 'latest.apk'
$LatestMeta = Join-Path $BackupDir 'latest.json'
$LastDeployed = Join-Path $BackupDir 'last-deployed.apk'
$Uploader = Join-Path $PSScriptRoot 'fast-deploy.mjs'
# 包名来自 build.common.gradle 的 applicationId；合并后的 AndroidManifest.xml 也是这个包名。
$PackageName = 'com.qualcomm.ftcrobotcontroller'
$Node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $Node) { $Node = 'node' }
$script:AdbExe = $null

function Log([string]$m) { Write-Host ('[deploy ' + (Get-Date -Format HH:mm:ss) + '] ' + $m) }
function Warn([string]$m) { Write-Host ('[deploy ' + (Get-Date -Format HH:mm:ss) + '] !! ' + $m) -ForegroundColor Yellow }
function Fail([string]$m) { Write-Host ('[deploy ' + (Get-Date -Format HH:mm:ss) + '] !! ' + $m) -ForegroundColor Red }

function Ping-Robot {
  try {
    $r = Invoke-WebRequest ('http://' + $HostIP + ':8080/') -UseBasicParsing -TimeoutSec 4
    return $r.StatusCode -eq 200
  } catch { return $false }
}

# 统一的外部命令调用：临时放宽 EAP，避免 PowerShell 5.1 把原生 stderr 当成终止错误。
function Invoke-Capture([string]$Exe, [string[]]$Arguments) {
  $resolved = $null
  if (Test-Path -LiteralPath $Exe -PathType Leaf) {
    $resolved = (Resolve-Path -LiteralPath $Exe).Path
  } else {
    $cmd = Get-Command $Exe -ErrorAction SilentlyContinue
    if ($cmd) { $resolved = $cmd.Source }
  }
  if (-not $resolved) {
    return [pscustomobject]@{ ExitCode = -1; Output = ('找不到可执行文件: ' + $Exe) }
  }
  $old = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  $lines = New-Object System.Collections.Generic.List[string]
  $code = -1
  try {
    & $resolved @Arguments 2>&1 | ForEach-Object { [void]$lines.Add($_.ToString()) }
    $code = $LASTEXITCODE
    if ($null -eq $code) { $code = 0 }
  } catch {
    [void]$lines.Add('启动失败: ' + $_.Exception.Message)
    $code = -1
  } finally {
    $ErrorActionPreference = $old
  }
  return [pscustomobject]@{ ExitCode = [int]$code; Output = ($lines -join "`n") }
}

function Get-Sha256([string]$Path) { return (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant() }

# 只看 ZIP 魔数（PK）。真正的 APK 校验交给机器人安装器；这里用来挡住空文件、错误输出、损坏文件。
function Test-IsApkFile([string]$Path) {
  if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) { return $false }
  try {
    if ((Get-Item -LiteralPath $Path).Length -lt 4) { return $false }
    $fs = [System.IO.File]::Open($Path, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::ReadWrite)
    try {
      $buf = New-Object byte[] 4
      $n = $fs.Read($buf, 0, 4)
      return ($n -ge 2 -and $buf[0] -eq 0x50 -and $buf[1] -eq 0x4B)
    } finally { $fs.Close() }
  } catch { return $false }
}

function Get-UniquePath([string]$BasePath) {
  if (-not (Test-Path -LiteralPath $BasePath)) { return $BasePath }
  $dir = Split-Path -Parent $BasePath
  $name = [System.IO.Path]::GetFileNameWithoutExtension($BasePath)
  $ext = [System.IO.Path]::GetExtension($BasePath)
  for ($i = 2; $i -lt 1000; $i++) {
    $cand = Join-Path $dir ($name + '-' + $i + $ext)
    if (-not (Test-Path -LiteralPath $cand)) { return $cand }
  }
  throw ('无法生成唯一文件名: ' + $BasePath)
}

function Copy-FileAtomic([string]$Source, [string]$Destination) {
  $dir = Split-Path -Parent $Destination
  if ($dir -and -not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
  $tmp = $Destination + '.tmp-' + $PID
  try {
    Copy-Item -LiteralPath $Source -Destination $tmp -Force
    Move-Item -LiteralPath $tmp -Destination $Destination -Force
  } catch {
    if (Test-Path -LiteralPath $tmp) { Remove-Item -LiteralPath $tmp -Force -ErrorAction SilentlyContinue }
    throw
  }
}

function Write-TextAtomic([string]$Path, [string]$Text) {
  $tmp = $Path + '.tmp-' + $PID
  try {
    [System.IO.File]::WriteAllText($tmp, $Text, (New-Object System.Text.UTF8Encoding($false)))
    if (Test-Path -LiteralPath $Path) {
      [System.IO.File]::Copy($tmp, $Path, $true)
      Remove-Item -LiteralPath $tmp -Force
    } else {
      Move-Item -LiteralPath $tmp -Destination $Path -Force
    }
  } catch {
    if (Test-Path -LiteralPath $tmp) { Remove-Item -LiteralPath $tmp -Force -ErrorAction SilentlyContinue }
    throw
  }
}

function Invoke-Adb([string[]]$AdbArgs) {
  return Invoke-Capture -Exe $script:AdbExe -Arguments $AdbArgs
}

function Resolve-AdbPath([string]$Override) {
  if ($Override) {
    if (Test-Path -LiteralPath $Override -PathType Container) {
      foreach ($n in @('adb.exe', 'adb')) {
        $j = Join-Path $Override $n
        if (Test-Path -LiteralPath $j -PathType Leaf) { return (Resolve-Path -LiteralPath $j).Path }
      }
      return $null
    }
    if (Test-Path -LiteralPath $Override -PathType Leaf) { return (Resolve-Path -LiteralPath $Override).Path }
    $cmd = Get-Command $Override -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    return $null
  }
  $cmd = Get-Command adb -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $cands = @()
  if ($env:ANDROID_HOME) { $cands += (Join-Path $env:ANDROID_HOME 'platform-tools\adb.exe') }
  if ($env:ANDROID_SDK_ROOT) { $cands += (Join-Path $env:ANDROID_SDK_ROOT 'platform-tools\adb.exe') }
  if ($env:LOCALAPPDATA) { $cands += (Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe') }
  $lp = Join-Path $Root 'local.properties'
  if (Test-Path -LiteralPath $lp -PathType Leaf) {
    foreach ($line in (Get-Content -LiteralPath $lp -ErrorAction SilentlyContinue)) {
      if ($line -match '^\s*sdk\.dir\s*=\s*(.+)$') {
        $sdk = $Matches[1].Trim() -replace '\\\\', '\'
        if ($sdk) { $cands += (Join-Path $sdk 'platform-tools\adb.exe') }
        break
      }
    }
  }
  foreach ($cand in $cands) {
    if ($cand -and (Test-Path -LiteralPath $cand -PathType Leaf)) { return (Resolve-Path -LiteralPath $cand).Path }
  }
  return $null
}

function Test-IsEmulatorSerial([string]$Serial) {
  if (-not $Serial) { return $false }
  return ($Serial -match '^(emulator-|localhost:|127\.0\.0\.1:)')
}

# 设备序列号之外再看 qemu 属性，避免非 emulator-* 命名的模拟器混进来。
function Test-IsEmulatorDevice([string]$Serial) {
  if (Test-IsEmulatorSerial $Serial) { return $true }
  foreach ($prop in @('ro.kernel.qemu', 'ro.boot.qemu')) {
    $r = Invoke-Adb @('-s', $Serial, 'shell', 'getprop', $prop)
    if ($r.ExitCode -eq 0 -and $r.Output.Trim() -eq '1') { return $true }
  }
  return $false
}

function Get-AdbDevices {
  $list = @()
  $r = Invoke-Adb @('devices', '-l')
  if ($r.ExitCode -ne 0) { return $list }
  foreach ($raw in ($r.Output -split "`r?`n")) {
    $line = $raw.Trim()
    if (-not $line) { continue }
    if ($line -match '^List of devices attached') { continue }
    if ($line -match '^\*') { continue }
    if ($line -match '^(\S+)\s+(device|offline|unauthorized|recovery|sideload|bootloader|host|connecting|no permissions)(\s+.*)?$') {
      $list += [pscustomobject]@{ Serial = $Matches[1]; State = $Matches[2]; Detail = $line }
    }
  }
  return $list
}

function Get-RemotePackagePath([string]$Serial, [string]$Package) {
  $res = [pscustomobject]@{ Ok = $false; Path = $null; Paths = @(); Error = ''; Note = '' }
  $r = Invoke-Adb @('-s', $Serial, 'shell', 'pm', 'path', $Package)
  if ($r.ExitCode -ne 0) {
    $txt = $r.Output.Trim()
    $res.Error = 'adb shell pm path 失败 (exit ' + $r.ExitCode + ')' + $(if ($txt) { ': ' + $txt } else { '' })
    return $res
  }
  $paths = @()
  foreach ($raw in ($r.Output -split "`r?`n")) {
    $line = $raw.Trim()
    if ($line -match '^package:(.+)$') { $paths += $Matches[1].Trim() }
  }
  if ($paths.Count -eq 0) {
    $res.Error = 'pm path 没有返回包 ' + $Package + ' 的 APK 路径（设备 ' + $Serial + ' 上可能未安装该包）'
    return $res
  }
  $apks = @($paths | Where-Object { $_ -match '\.apk$' })
  if ($apks.Count -eq 0) { $res.Error = 'pm path 返回的不是 APK 路径: ' + ($paths -join ', '); return $res }
  $base = @($apks | Where-Object { $_ -match '(^|/)base\.apk$' })
  $chosen = $apks[0]
  if ($base.Count -gt 0) { $chosen = $base[0] }
  if ($chosen -notmatch '^/.+\.apk$') { $res.Error = 'pm path 返回的路径不可用: ' + $chosen; return $res }
  if ($apks.Count -gt 1) {
    $res.Note = '设备 ' + $Serial + ' 上有 ' + $apks.Count + ' 个 APK 分片，只拉取 ' + $chosen + '（若应用使用 split APK，单独 base.apk 可能无法完整回滚）'
  }
  $res.Ok = $true
  $res.Path = $chosen
  $res.Paths = $apks
  return $res
}

function Read-BackupRecord {
  if (-not (Test-Path -LiteralPath $LatestMeta -PathType Leaf)) { return $null }
  try {
    $text = Get-Content -LiteralPath $LatestMeta -Raw -Encoding UTF8
    if (-not $text) { return $null }
    return ($text | ConvertFrom-Json)
  } catch { return $null }
}

# 写入 latest.apk（回滚目标）和 latest.json（来源/哈希）。latest.apk 始终来自“部署前的旧版本”，不是新 APK。
function Save-BackupRecord {
  param(
    [string]$SourceFile,
    [string]$TargetFile,
    [string]$SourceKind,
    [string]$SourceLabel,
    [hashtable]$Extra
  )
  $srcFull = [System.IO.Path]::GetFullPath($SourceFile)
  $dstFull = [System.IO.Path]::GetFullPath($TargetFile)
  if (-not [string]::Equals($srcFull, $dstFull, [System.StringComparison]::OrdinalIgnoreCase)) {
    Copy-FileAtomic -Source $SourceFile -Destination $TargetFile
  }
  Copy-FileAtomic -Source $TargetFile -Destination $Latest
  $sha = Get-Sha256 -Path $TargetFile
  $size = (Get-Item -LiteralPath $TargetFile).Length
  $meta = [ordered]@{
    schema = 1
    source = $SourceKind
    sourceLabel = $SourceLabel
    createdAt = (Get-Date).ToString('o')
    backupFile = Split-Path -Leaf $TargetFile
    sha256 = $sha
    sizeBytes = $size
    packageName = $PackageName
  }
  if ($Extra) { foreach ($k in $Extra.Keys) { $meta[$k] = $Extra[$k] } }
  Write-TextAtomic -Path $LatestMeta -Text ($meta | ConvertTo-Json -Depth 6)
  return [pscustomobject]@{ Sha256 = $sha; SizeBytes = $size; BackupFile = $TargetFile }
}

function Get-LatestBackupState {
  $state = [pscustomobject]@{ Exists = $false; Trusted = $false; Source = ''; SourceLabel = ''; Reason = ''; Meta = $null; Sha256 = '' }
  if (-not (Test-Path -LiteralPath $Latest -PathType Leaf)) { $state.Reason = 'latest.apk 不存在'; return $state }
  $state.Exists = $true
  if (-not (Test-IsApkFile $Latest)) { $state.Reason = 'latest.apk 不是有效的 APK 文件'; return $state }
  $meta = Read-BackupRecord
  if (-not $meta) { $state.Reason = '缺少 latest.json 来源记录（旧版脚本留下的 latest.apk 没有来源记录）'; return $state }
  $src = ''
  if ($meta.PSObject.Properties['source']) { $src = [string]$meta.source }
  if ($src -notin @('robot', 'previous-local')) { $state.Reason = 'latest.json 的 source 值无效: "' + $src + '"'; return $state }
  $recorded = ''
  if ($meta.PSObject.Properties['sha256']) { $recorded = [string]$meta.sha256 }
  $sha = Get-Sha256 -Path $Latest
  if (-not $recorded -or $recorded.ToLowerInvariant() -ne $sha) { $state.Reason = 'latest.apk 的 SHA256 与 latest.json 记录不一致'; return $state }
  $state.Trusted = $true
  $state.Source = $src
  if ($src -eq 'robot') { $state.SourceLabel = 'robot/adb' } else { $state.SourceLabel = 'previous local' }
  $state.Meta = $meta
  $state.Sha256 = $sha
  return $state
}

function Show-FallbackWarning([string]$AdbReason) {
  Write-Host ''
  Write-Host '!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!' -ForegroundColor Yellow
  Warn '无法通过 adb 从机器人拉取当前安装的 APK，本次降级备份。'
  Warn ('原因: ' + $AdbReason)
  Warn '降级备份 = 上一次本地成功部署的 APK（previous local），不是机器人当前安装的 APK。'
  Warn '如果机器人上的版本不是本机部署的，或上次部署没有真正成功，-Rollback 可能无法回到机器人原来的版本。'
  Warn '要拿到真正的机器人当前 APK 备份：用 USB 连接 Control Hub，确认 adb devices 能看到机器人（非 emulator-*），必要时用 -AdbSerial 指定。'
  Write-Host '!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!' -ForegroundColor Yellow
  Write-Host ''
}

function Show-NoBackupHelp([string]$Detail) {
  Write-Host ''
  Write-Host '!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!' -ForegroundColor Red
  Fail '没有可回滚的旧版 APK：无法从机器人拉取，也没有可用的上次本地部署 APK。'
  Fail ('原因: ' + $Detail)
  Fail '已中止部署，没有覆盖机器人。'
  Write-Host ''
  Write-Host '  可选处理：'
  Write-Host '    1) 用 USB 连接 Control Hub 并允许 adb，确认 adb devices -l 能看到机器人（不是 emulator-*），然后重跑本脚本；'
  Write-Host '       多台设备时用 -AdbSerial <机器人序列号> 明确指定。'
  Write-Host '    2) 确认不需要回滚时，加 -AllowNoBackup 继续本次部署（本次部署后无法用 -Rollback 回退）。'
  Write-Host '  说明：旧版脚本生成的 backups\apk\latest.apk 可能正是当时新编的 APK，本脚本不会把它当作可回滚备份。'
  Write-Host ''
}

function Try-BackupFromRobot([string]$Stamp) {
  $res = [pscustomobject]@{
    Success = $false; Reason = ''; Serial = ''; RemotePath = ''; BackupFile = ''; Sha256 = ''; SizeBytes = 0; Note = ''
  }
  $exe = $null
  if ($AdbPath) {
    $exe = Resolve-AdbPath -Override $AdbPath
    if (-not $exe) { $res.Reason = '指定的 -AdbPath 不可用: ' + $AdbPath; return $res }
  } else {
    $exe = Resolve-AdbPath
    if (-not $exe) { $res.Reason = '找不到 adb（PATH / ANDROID_HOME / %LOCALAPPDATA%\Android\Sdk / local.properties 都没有）'; return $res }
  }
  $script:AdbExe = $exe

  $all = @(Get-AdbDevices)
  if ($all.Count -eq 0) { $res.Reason = 'adb devices 没有返回任何设备（adb 服务异常或没有连接设备）'; return $res }
  $online = @($all | Where-Object { $_.State -eq 'device' })
  $notOnline = @($all | Where-Object { $_.State -ne 'device' })

  $emulators = @()
  $physical = @()
  foreach ($d in $online) {
    if (Test-IsEmulatorDevice -Serial $d.Serial) { $emulators += $d.Serial } else { $physical += $d }
  }
  if ($emulators.Count -gt 0) {
    Log ('已忽略模拟器设备: ' + ($emulators -join ', ') + '（不会从模拟器拉取 APK）')
  }

  $target = $null
  $pkg = $null
  if ($AdbSerial) {
    if (Test-IsEmulatorSerial $AdbSerial) {
      $res.Reason = '指定的 -AdbSerial "' + $AdbSerial + '" 是模拟器设备，拒绝从模拟器拉取'
      return $res
    }
    if ($emulators -contains $AdbSerial) {
      $res.Reason = '指定的 -AdbSerial "' + $AdbSerial + '" 被识别为模拟器设备，拒绝拉取'
      return $res
    }
    $match = @($online | Where-Object { $_.Serial -eq $AdbSerial })
    if ($match.Count -eq 0) {
      $stateInfo = @($all | Where-Object { $_.Serial -eq $AdbSerial } | ForEach-Object { $_.State })
      if ($stateInfo.Count -gt 0) { $res.Reason = '指定的 -AdbSerial "' + $AdbSerial + '" 不在线（状态: ' + ($stateInfo -join ',') + '）' }
      else { $res.Reason = '指定的 -AdbSerial "' + $AdbSerial + '" 不在 adb devices 列表中' }
      return $res
    }
    $target = $match[0]
    $pkg = Get-RemotePackagePath -Serial $target.Serial -Package $PackageName
    if (-not $pkg.Ok) { $res.Reason = $pkg.Error; return $res }
  } else {
    if ($physical.Count -eq 0) {
      $why = @()
      if ($emulators.Count -gt 0) { $why += ('已忽略模拟器: ' + ($emulators -join ', ')) }
      if ($notOnline.Count -gt 0) { $why += ('离线/未授权: ' + (($notOnline | ForEach-Object { $_.Serial + '(' + $_.State + ')' }) -join ', ')) }
      $res.Reason = '没有在线的非模拟器 adb 设备' + $(if ($why.Count -gt 0) { '（' + ($why -join '；') + '）' } else { '' })
      return $res
    }
    $found = @()
    $why2 = @()
    foreach ($d in $physical) {
      $p = Get-RemotePackagePath -Serial $d.Serial -Package $PackageName
      if ($p.Ok) { $found += [pscustomobject]@{ Device = $d; Pkg = $p } }
      else { $why2 += ($d.Serial + ': ' + $p.Error) }
    }
    if ($found.Count -eq 0) {
      $res.Reason = '非模拟器设备 ' + (($physical | ForEach-Object { $_.Serial }) -join ', ') + ' 上没有找到包 ' + $PackageName + $(if ($why2.Count -gt 0) { '（' + ($why2 -join '；') + '）' } else { '' })
      return $res
    }
    if ($found.Count -gt 1) {
      $res.Reason = '发现多台非模拟器设备都装有 ' + $PackageName + ': ' + (($found | ForEach-Object { $_.Device.Serial }) -join ', ') + '；为避免拉错设备不自动选择，请用 -AdbSerial 指定机器人'
      return $res
    }
    $target = $found[0].Device
    $pkg = $found[0].Pkg
  }

  $res.Serial = $target.Serial
  $res.RemotePath = $pkg.Path
  $res.Note = $pkg.Note
  if ($pkg.Note) { Log ('注意: ' + $pkg.Note) }

  $backupFile = Get-UniquePath (Join-Path $BackupDir ('TeamCode-robot-' + $Stamp + '.apk'))
  $part = $backupFile + '.part'
  try {
    $pull = Invoke-Adb @('-s', $target.Serial, 'pull', $pkg.Path, $part)
    if ($pull.ExitCode -ne 0) {
      $txt = $pull.Output.Trim()
      $res.Reason = 'adb pull 失败 (exit ' + $pull.ExitCode + ')' + $(if ($txt) { ': ' + $txt } else { '' })
      return $res
    }
    if (-not (Test-Path -LiteralPath $part -PathType Leaf)) { $res.Reason = 'adb pull 返回成功但没有生成文件'; return $res }
    if (-not (Test-IsApkFile $part)) { $res.Reason = 'adb pull 得到的文件不是有效 APK（' + (Get-Item -LiteralPath $part).Length + ' 字节）'; return $res }
    Move-Item -LiteralPath $part -Destination $backupFile -Force
  } catch {
    $res.Reason = 'adb pull 异常: ' + $_.Exception.Message
    return $res
  } finally {
    if (Test-Path -LiteralPath $part) { Remove-Item -LiteralPath $part -Force -ErrorAction SilentlyContinue }
  }

  try {
    $saved = Save-BackupRecord -SourceFile $backupFile -TargetFile $backupFile -SourceKind 'robot' -SourceLabel 'robot/adb' -Extra @{
      adbSerial = $target.Serial
      remotePath = $pkg.Path
      deviceDetail = $target.Detail
    }
  } catch {
    $res.Reason = '保存机器人备份/来源记录失败: ' + $_.Exception.Message
    return $res
  }
  $res.Success = $true
  $res.BackupFile = $backupFile
  $res.Sha256 = $saved.Sha256
  $res.SizeBytes = $saved.SizeBytes
  return $res
}

function New-PreDeployBackup([string]$Stamp) {
  $result = [pscustomobject]@{
    Source = 'none'; SourceLabel = 'none'; BackupFile = ''; Sha256 = ''; SizeBytes = 0; Detail = ''; AdbSerial = ''; RemotePath = ''
  }
  $robot = Try-BackupFromRobot -Stamp $Stamp
  if ($robot.Success) {
    $result.Source = 'robot'
    $result.SourceLabel = 'robot/adb'
    $result.BackupFile = $robot.BackupFile
    $result.Sha256 = $robot.Sha256
    $result.SizeBytes = $robot.SizeBytes
    $result.AdbSerial = $robot.Serial
    $result.RemotePath = $robot.RemotePath
    Log '备份来源: robot/adb（adb pull 自机器人当前安装的 APK）'
    Log ('  adb 设备: ' + $robot.Serial + '；远端路径: ' + $robot.RemotePath)
    Log ('  备份文件: ' + $robot.BackupFile + '；回滚目标 latest.apk 已更新（source=robot/adb, sha256=' + $robot.Sha256.Substring(0, 12) + '...）')
    return $result
  }

  $adbReason = $robot.Reason
  if (Test-Path -LiteralPath $LastDeployed -PathType Leaf) {
    if (-not (Test-IsApkFile $LastDeployed)) {
      $result.Detail = $adbReason + '；last-deployed.apk 不是有效 APK（文件损坏或不是 APK）'
      return $result
    }
    $backupFile = Get-UniquePath (Join-Path $BackupDir ('TeamCode-prevlocal-' + $Stamp + '.apk'))
    try {
      $saved = Save-BackupRecord -SourceFile $LastDeployed -TargetFile $backupFile -SourceKind 'previous-local' -SourceLabel 'previous local' -Extra @{ from = 'last-deployed.apk' }
    } catch {
      $result.Detail = $adbReason + '；保存 previous-local 备份失败: ' + $_.Exception.Message
      return $result
    }
    $result.Source = 'previous-local'
    $result.SourceLabel = 'previous local'
    $result.BackupFile = $backupFile
    $result.Sha256 = $saved.Sha256
    $result.SizeBytes = $saved.SizeBytes
    $result.Detail = $adbReason
    Show-FallbackWarning -AdbReason $adbReason
    Log '备份来源: previous local（保留上次本地成功部署的 APK，不是从机器人当前安装的 APK 拉取的）'
    Log ('  备份文件: ' + $backupFile + '；回滚目标 latest.apk 已更新（source=previous local, sha256=' + $saved.Sha256.Substring(0, 12) + '...）')
    return $result
  }

  $result.Detail = $adbReason + '；backups\apk\last-deployed.apk 不存在或为空（首次运行 / 只有一个新 APK / 上次部署未成功）'
  return $result
}

function Move-LatestToUnmanaged([string]$Stamp) {
  $moved = @()
  if (Test-Path -LiteralPath $Latest) {
    $q = Get-UniquePath (Join-Path $BackupDir ('TeamCode-unmanaged-' + $Stamp + '.apk'))
    Move-Item -LiteralPath $Latest -Destination $q -Force
    $moved += $q
    Log ('已将原有 latest.apk 移出回滚位置 -> ' + $q)
  }
  if (Test-Path -LiteralPath $LatestMeta) {
    $q = Get-UniquePath (Join-Path $BackupDir ('TeamCode-unmanaged-' + $Stamp + '.json'))
    Move-Item -LiteralPath $LatestMeta -Destination $q -Force
    $moved += $q
    Log ('已将原有 latest.json 移出回滚位置 -> ' + $q)
  }
  if ($moved.Count -gt 0) {
    Warn '旧的 latest.apk 不是本次部署前的上一版（来源未知或已过时），已移出回滚位置；之后 -Rollback 会报告没有可回滚的备份。'
  }
}

function Update-LastDeployed([string]$SourceApk, [string]$Why) {
  try {
    Copy-FileAtomic -Source $SourceApk -Destination $LastDeployed
    $sha = Get-Sha256 -Path $LastDeployed
    Log ('已更新 last-deployed.apk（' + $Why + '；sha256=' + $sha.Substring(0, 12) + '...）')
    return $true
  } catch {
    Warn ('更新 last-deployed.apk 失败: ' + $_.Exception.Message + '；下次 adb 不可用时的降级备份会使用更早的文件。')
    return $false
  }
}

function Invoke-Upload([string]$TargetApk) {
  $size = (Get-Item -LiteralPath $TargetApk).Length
  Log ('上传目标: ' + $TargetApk)
  Log ('上传 ' + (Split-Path $TargetApk -Leaf) + ' (' + [math]::Round($size / 1MB, 1) + ' MB) ...')
  & $Node $Uploader $HostIP $TargetApk
  $code = $LASTEXITCODE
  if ($null -eq $code) { $code = 0 }
  if ($code -ne 0) { Fail ('上传失败 (exit ' + $code + ')') }
  return [pscustomobject]@{ Ok = ($code -eq 0); ExitCode = [int]$code }
}

function Wait-RobotRecovered {
  Log '等待机器人重启完成...'
  for ($i = 0; $i -lt 90; $i++) {
    Start-Sleep -Seconds 2
    if (Ping-Robot) { Log '机器人已恢复响应'; return $true }
  }
  return $false
}

# ---------------------------------------------------------------- 预检
if (-not (Test-Path -LiteralPath $Uploader -PathType Leaf)) { Fail ('找不到上传器: ' + $Uploader); exit 1 }
if (-not (Test-Path -LiteralPath $Node -PathType Leaf)) { Fail ('找不到 node: ' + $Node); exit 1 }
New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null

# ---------------------------------------------------------------- 回滚
if ($Rollback) {
  $state = Get-LatestBackupState
  if (-not $state.Exists) {
    Fail ('没有可回滚的备份: ' + $Latest + ' 不存在。')
    Write-Host '  只有正常部署时成功保留了旧版 APK，才会生成 latest.apk。'
    exit 1
  }
  if (-not $state.Trusted) {
    Fail ('拒绝回滚: ' + $state.Reason + '。')
    Write-Host '  旧版脚本在部署前把“刚编出的新 APK”复制成了 latest.apk，所以旧的 latest.apk 很可能就是当前新版本，重传它不等于回滚。'
    Write-Host '  处理：连接 adb 后正常部署一次（脚本会先拉取机器人当前 APK 作为备份），之后可用 -Rollback 回到该版本。'
    Write-Host '  旧版脚本生成的 TeamCode-*.apk 同样没有来源记录，本脚本不会使用它们。'
    exit 1
  }
  Log ('回滚目标: ' + $Latest + '（备份来源: ' + $state.SourceLabel + '；backupFile=' + $state.Meta.backupFile + '；createdAt=' + $state.Meta.createdAt + '；sha256=' + $state.Sha256.Substring(0, 12) + '...）')
  if ($state.Source -eq 'previous-local') {
    Warn '回滚目标是上次本地成功部署的 APK（previous local），不是从机器人当前安装的 APK 拉取的；如果机器人被其他方式改过，回滚结果可能不是你以为的原版本。'
  }
  if (-not (Ping-Robot)) { Fail ('机器人 ' + $HostIP + ':8080 连不上 - 检查电脑是否连上机器人 Wi-Fi'); exit 1 }
  $up = Invoke-Upload -TargetApk $Latest
  if (-not $up.Ok) { exit $up.ExitCode }
  $recovered = Wait-RobotRecovered
  if (-not $recovered) {
    Warn '回滚 APK 已上传，但机器人 180 秒内没有恢复响应，回滚结果未能确认。'
    Warn 'latest.apk 未改动（仍可用于重试）；本次没有更新 last-deployed.apk。'
    exit 1
  }
  [void](Update-LastDeployed -SourceApk $Latest -Why '回滚成功并确认恢复')
  Log '回滚完成。注意：latest.apk 仍指向本次恢复的版本，再次 -Rollback 会重装同一版本（不会继续往前回退）。'
  exit 0
}

# ---------------------------------------------------------------- 正常部署
if (-not (Ping-Robot)) { Fail ('机器人 ' + $HostIP + ':8080 连不上 - 检查电脑是否连上机器人 Wi-Fi'); exit 1 }

if (-not $SkipBuild) {
  Log '编译中...'
  Push-Location (Join-Path $Root 'TeamCode')
  try {
    $build = Invoke-Capture -Exe (Join-Path $Root 'gradlew.bat') -Arguments @(':TeamCode:assembleDebug', '--console=plain')
  } finally {
    Pop-Location
  }
  if ($build.ExitCode -ne 0 -or $build.Output -notmatch 'BUILD SUCCESSFUL') {
    Fail '编译失败'
    $tail = @($build.Output -split "`r?`n" | Select-Object -Last 20)
    Write-Host ($tail -join "`n")
    exit 1
  }
  Log '编译成功'
}

if (-not (Test-Path -LiteralPath $Apk -PathType Leaf)) { Fail ('找不到 APK: ' + $Apk); exit 1 }
if (-not (Test-IsApkFile $Apk)) { Fail ('待部署文件不是有效 APK: ' + $Apk); exit 1 }
$newSha = Get-Sha256 -Path $Apk
$newSizeMB = [math]::Round((Get-Item -LiteralPath $Apk).Length / 1MB, 1)
Log ('待部署 APK: ' + $Apk + ' (' + $newSizeMB + ' MB, sha256=' + $newSha.Substring(0, 12) + '...)')

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backup = New-PreDeployBackup -Stamp $stamp

if ($backup.Source -ne 'none' -and $backup.Sha256 -eq $newSha) {
  Warn '注意：本次保留的备份与待部署 APK 内容相同（SHA256 一致）；部署后 -Rollback 只会重装同一版本。'
}

if ($backup.Source -eq 'none') {
  Log '备份来源: 无（没有创建回滚备份）'
  $existing = Get-LatestBackupState
  if ($existing.Exists) {
    if ($existing.Trusted) {
      Warn ('注意：现有 latest.apk 是更早的一次备份（source=' + $existing.SourceLabel + '），不是本次部署前的上一版。')
    } else {
      Warn ('注意：现有 latest.apk 无法确认为可信旧版（' + $existing.Reason + '），不会被当作回滚目标。')
    }
  }
  if (-not $AllowNoBackup) {
    Show-NoBackupHelp -Detail $backup.Detail
    exit 1
  }
  Warn '已指定 -AllowNoBackup：继续部署，但本次部署后无法用 -Rollback 回退到部署前的版本。'
}

if (-not $Yes) {
  $srcSummary = switch ($backup.Source) {
    'robot' { 'robot/adb（已从机器人当前安装的 APK 拉取）' }
    'previous-local' { 'previous local（上次本地部署的 APK，非机器人当前 APK）' }
    default { '无（本次部署不可回滚）' }
  }
  Log ('备份来源: ' + $srcSummary)
  $ans = Read-Host ('将上传并安装 ' + (Split-Path $Apk -Leaf) + ' 到机器人，确认？(y/n)')
  if ($ans -notmatch '^(y|Y|yes|是)$') { Log '已取消'; exit 0 }
}

if ($backup.Source -eq 'none') {
  # 本次没有可信旧版备份：把现有 latest.apk 移出回滚位置，避免 -Rollback 误用旧文件。
  Move-LatestToUnmanaged -Stamp $stamp
}

$up = Invoke-Upload -TargetApk $Apk
if (-not $up.Ok) { exit $up.ExitCode }
$recovered = Wait-RobotRecovered
if (-not $recovered) {
  Warn '机器人 180 秒内没有恢复响应：安装是否成功未能确认。'
  Warn '为避免把未确认的新版本记为“上次本地已部署 APK”，本次没有更新 last-deployed.apk；请先确认机器人状态。'
  exit 1
}
[void](Update-LastDeployed -SourceApk $Apk -Why '本次成功部署并确认恢复')
Log '完成'
exit 0
