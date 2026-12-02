# Build script for HWiNFO Panel
# Run with: powershell -ExecutionPolicy Bypass -File scripts\build.ps1

param(
    [switch]$Release,
    [switch]$FrontendOnly
)

$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot

# MSVC environment setup
$msvcPath = "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Tools\MSVC"
$msvcVersion = Get-ChildItem $msvcPath -ErrorAction SilentlyContinue | Sort-Object Name -Descending | Select-Object -First 1
if ($msvcVersion) {
    $msvcBin = "$($msvcVersion.FullName)\bin\Hostx64\x64"
} else {
    Write-Warning "MSVC not found. Install Visual Studio Build Tools with C++ workload."
}

$sdkPath = "C:\Program Files (x86)\Windows Kits\10"
$sdkVersion = "10.0.22621.0"

$env:Path = "$msvcBin;$sdkPath\bin\$sdkVersion\x64;$env:USERPROFILE\.cargo\bin;$env:Path"
$env:LIB = "$($msvcVersion.FullName)\lib\x64;$sdkPath\Lib\$sdkVersion\um\x64;$sdkPath\Lib\$sdkVersion\ucrt\x64"
$env:INCLUDE = "$($msvcVersion.FullName)\include;$sdkPath\Include\$sdkVersion\ucrt;$sdkPath\Include\$sdkVersion\um;$sdkPath\Include\$sdkVersion\shared"

Write-Host "Building HWiNFO Panel..." -ForegroundColor Cyan

# Frontend build
Write-Host "`n[1/2] Building frontend..." -ForegroundColor Yellow
Push-Location $projectRoot
npm install
npm run build
Pop-Location

if ($FrontendOnly) {
    Write-Host "`nFrontend build complete!" -ForegroundColor Green
    exit 0
}

# Rust/Tauri build
Write-Host "`n[2/2] Building Tauri backend..." -ForegroundColor Yellow
Push-Location "$projectRoot\src-tauri"

if ($Release) {
    cargo build --release
    $binaryPath = "target\release\hwinfo-panel.exe"
} else {
    cargo build
    $binaryPath = "target\debug\hwinfo-panel.exe"
}

Pop-Location

if (Test-Path "$projectRoot\src-tauri\$binaryPath") {
    Write-Host "`nBuild successful!" -ForegroundColor Green
    Write-Host "Binary: $projectRoot\src-tauri\$binaryPath"
} else {
    Write-Error "Build failed - binary not found"
}
