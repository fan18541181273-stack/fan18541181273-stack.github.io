# tools/check.ps1 — 提交前本地检查，等价于 CI 的 build job
# 用法：powershell -ExecutionPolicy Bypass -File tools\check.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Push-Location $root
try {
    Write-Host "[check] gradle: assembleDebug + testDebugUnitTest" -ForegroundColor Cyan
    & .\gradlew.bat :TeamCode:assembleDebug :TeamCode:testDebugUnitTest --console=plain
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[check] FAILED: gradle exit $LASTEXITCODE" -ForegroundColor Red
        exit $LASTEXITCODE
    }
    Write-Host "[check] git diff --check" -ForegroundColor Cyan
    git diff --check
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[check] FAILED: whitespace/conflict markers" -ForegroundColor Red
        exit $LASTEXITCODE
    }
    Write-Host "[check] OK" -ForegroundColor Green
} finally {
    Pop-Location
}
