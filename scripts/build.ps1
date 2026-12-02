# Build script for HWiNFO Panel
# Run with: powershell -ExecutionPolicy Bypass -File scripts\build.ps1

param(
    [switch]$Release,
    [switch]$FrontendOnly,
    [switch]$Install  # Install prerequisites
)

$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  HWiNFO Panel Build Script" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

# Function to find latest MSVC version
function Find-MSVC {
    $vsBasePaths = @(
        "${env:ProgramFiles(x86)}\Microsoft Visual Studio\2022\BuildTools\VC\Tools\MSVC",
        "${env:ProgramFiles(x86)}\Microsoft Visual Studio\2022\Community\VC\Tools\MSVC",
        "${env:ProgramFiles(x86)}\Microsoft Visual Studio\2022\Professional\VC\Tools\MSVC",
        "${env:ProgramFiles(x86)}\Microsoft Visual Studio\2022\Enterprise\VC\Tools\MSVC",
        "${env:ProgramFiles}\Microsoft Visual Studio\2022\BuildTools\VC\Tools\MSVC",
        "${env:ProgramFiles}\Microsoft Visual Studio\2022\Community\VC\Tools\MSVC"
    )
    
    foreach ($basePath in $vsBasePaths) {
        if (Test-Path $basePath) {
            $latest = Get-ChildItem $basePath -Directory | Sort-Object Name -Descending | Select-Object -First 1
            if ($latest -and (Test-Path "$($latest.FullName)\bin\Hostx64\x64\cl.exe")) {
                return $latest.FullName
            }
        }
    }
    return $null
}

# Function to find Windows SDK
function Find-WindowsSDK {
    $sdkPath = "${env:ProgramFiles(x86)}\Windows Kits\10"
    if (Test-Path "$sdkPath\Lib") {
        $versions = Get-ChildItem "$sdkPath\Lib" -Directory | Where-Object { $_.Name -match "^10\.0\." } | Sort-Object Name -Descending
        foreach ($ver in $versions) {
            if (Test-Path "$sdkPath\Lib\$($ver.Name)\um\x64\kernel32.lib") {
                return @{ Path = $sdkPath; Version = $ver.Name }
            }
        }
    }
    return $null
}

# Install prerequisites if requested
if ($Install) {
    Write-Host "`n[Prerequisites Installation]" -ForegroundColor Yellow
    
    # Check/Install Node.js
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
        Write-Host "Installing Node.js..." -ForegroundColor Gray
        winget install OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
    } else {
        Write-Host "Node.js: $(node --version)" -ForegroundColor Green
    }
    
    # Check/Install Rust
    if (-not (Get-Command cargo -ErrorAction SilentlyContinue)) {
        Write-Host "Installing Rust..." -ForegroundColor Gray
        winget install Rustlang.Rustup --accept-package-agreements --accept-source-agreements
        $env:Path = "$env:USERPROFILE\.cargo\bin;$env:Path"
    } else {
        Write-Host "Rust: $(cargo --version)" -ForegroundColor Green
    }
    
    # Check/Install VS Build Tools
    $msvc = Find-MSVC
    if (-not $msvc) {
        Write-Host "Installing Visual Studio Build Tools with C++ workload..." -ForegroundColor Gray
        Write-Host "This may take several minutes..." -ForegroundColor Gray
        
        $installerUrl = "https://aka.ms/vs/17/release/vs_buildtools.exe"
        $installerPath = "$env:TEMP\vs_buildtools.exe"
        Invoke-WebRequest -Uri $installerUrl -OutFile $installerPath -UseBasicParsing
        
        Start-Process -FilePath $installerPath -ArgumentList `
            "--add", "Microsoft.VisualStudio.Workload.VCTools", `
            "--add", "Microsoft.VisualStudio.Component.Windows11SDK.22621", `
            "--includeRecommended", "--passive", "--norestart" -Wait
        
        Remove-Item $installerPath -Force -ErrorAction SilentlyContinue
        Write-Host "VS Build Tools installed. You may need to restart this script." -ForegroundColor Yellow
    } else {
        Write-Host "MSVC: Found at $msvc" -ForegroundColor Green
    }
    
    Write-Host "`nPrerequisites check complete!" -ForegroundColor Green
    if (-not $FrontendOnly -and -not $Release) {
        Write-Host "Run the script again without -Install to build." -ForegroundColor Cyan
        exit 0
    }
}

# Verify prerequisites
Write-Host "`n[Checking Prerequisites]" -ForegroundColor Yellow

# Node.js
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Error "Node.js not found! Run: winget install OpenJS.NodeJS.LTS"
}
Write-Host "  Node.js: $(node --version)" -ForegroundColor Green

# Rust/Cargo
$env:Path = "$env:USERPROFILE\.cargo\bin;$env:Path"
if (-not (Get-Command cargo -ErrorAction SilentlyContinue)) {
    Write-Error "Rust/Cargo not found! Run: winget install Rustlang.Rustup"
}
Write-Host "  Cargo: $(cargo --version)" -ForegroundColor Green

if (-not $FrontendOnly) {
    # MSVC
    $msvcPath = Find-MSVC
    if (-not $msvcPath) {
        Write-Host "  MSVC not found! Installing Visual Studio Build Tools..." -ForegroundColor Yellow
        Write-Host "  This may take 5-10 minutes..." -ForegroundColor Gray
        
        $installerUrl = "https://aka.ms/vs/17/release/vs_buildtools.exe"
        $installerPath = "$env:TEMP\vs_buildtools.exe"
        
        Write-Host "  Downloading installer..." -ForegroundColor Gray
        Invoke-WebRequest -Uri $installerUrl -OutFile $installerPath -UseBasicParsing
        
        Write-Host "  Installing C++ Build Tools..." -ForegroundColor Gray
        Start-Process -FilePath $installerPath -ArgumentList `
            "--add", "Microsoft.VisualStudio.Workload.VCTools", `
            "--add", "Microsoft.VisualStudio.Component.Windows11SDK.22621", `
            "--includeRecommended", "--passive", "--norestart" -Wait
        
        Remove-Item $installerPath -Force -ErrorAction SilentlyContinue
        
        # Try to find MSVC again
        $msvcPath = Find-MSVC
        if (-not $msvcPath) {
            Write-Error "MSVC installation failed! Please install Visual Studio Build Tools manually with C++ workload."
        }
        Write-Host "  MSVC installed successfully!" -ForegroundColor Green
    }
    Write-Host "  MSVC: $msvcPath" -ForegroundColor Green
    
    # Windows SDK
    $sdk = Find-WindowsSDK
    if (-not $sdk) {
        Write-Error "Windows SDK not found! Install Windows 10/11 SDK."
    }
    Write-Host "  Windows SDK: $($sdk.Version)" -ForegroundColor Green
    
    # Setup environment
    $env:Path = "$msvcPath\bin\Hostx64\x64;$($sdk.Path)\bin\$($sdk.Version)\x64;$env:Path"
    $env:LIB = "$msvcPath\lib\x64;$($sdk.Path)\Lib\$($sdk.Version)\um\x64;$($sdk.Path)\Lib\$($sdk.Version)\ucrt\x64"
    $env:INCLUDE = "$msvcPath\include;$($sdk.Path)\Include\$($sdk.Version)\ucrt;$($sdk.Path)\Include\$($sdk.Version)\um;$($sdk.Path)\Include\$($sdk.Version)\shared"
}

# Build
Write-Host "`n[Building HWiNFO Panel]" -ForegroundColor Yellow

# Frontend
Write-Host "`n  [1/2] Installing npm dependencies..." -ForegroundColor Cyan
Push-Location $projectRoot
npm install --silent
if ($LASTEXITCODE -ne 0) { Write-Error "npm install failed!" }

Write-Host "  [1/2] Building frontend..." -ForegroundColor Cyan
npm run build --silent
if ($LASTEXITCODE -ne 0) { Write-Error "Frontend build failed!" }
Pop-Location

if ($FrontendOnly) {
    Write-Host "`n========================================" -ForegroundColor Green
    Write-Host "  Frontend build complete!" -ForegroundColor Green
    Write-Host "  Output: $projectRoot\dist" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    exit 0
}

# Rust/Tauri
Write-Host "`n  [2/2] Building Tauri app (frontend bundled)..." -ForegroundColor Cyan
Write-Host "        (This may take a few minutes on first build)" -ForegroundColor Gray
Push-Location "$projectRoot"

if ($Release) {
    Write-Host "        Building RELEASE version..." -ForegroundColor Gray
    npx tauri build
    $binaryPath = "$projectRoot\src-tauri\target\release\hwinfo-panel.exe"
} else {
    Write-Host "        Building DEBUG version..." -ForegroundColor Gray
    npx tauri build --debug
    $binaryPath = "$projectRoot\src-tauri\target\debug\hwinfo-panel.exe"
}

if ($LASTEXITCODE -ne 0) {
    Pop-Location
    Write-Error "Rust build failed! Check if Windows Defender is blocking build scripts.`nAdd exclusions for: $projectRoot\src-tauri\target, $env:USERPROFILE\.cargo, $env:USERPROFILE\.rustup"
}
Pop-Location

if (Test-Path $binaryPath) {
    $size = [math]::Round((Get-Item $binaryPath).Length / 1MB, 2)
    Write-Host "`n========================================" -ForegroundColor Green
    Write-Host "  Build successful!" -ForegroundColor Green
    Write-Host "  Binary: $binaryPath" -ForegroundColor Green
    Write-Host "  Size: ${size} MB" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    
    # Offer to run
    Write-Host "`nRun now? (y/n): " -ForegroundColor Cyan -NoNewline
    $run = Read-Host
    if ($run -eq 'y') {
        Start-Process $binaryPath
    }
} else {
    Write-Error "Build completed but binary not found at: $binaryPath"
}
