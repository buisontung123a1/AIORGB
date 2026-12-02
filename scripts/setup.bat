@echo off
echo ========================================
echo   HWiNFO Panel - Quick Setup
echo ========================================
echo.
echo This will install all prerequisites:
echo   - Node.js
echo   - Rust
echo   - Visual Studio Build Tools (C++)
echo.
echo Press any key to continue or Ctrl+C to cancel...
pause > nul

powershell -ExecutionPolicy Bypass -File "%~dp0build.ps1" -Install

echo.
echo Setup complete! Now run build.bat to build the app.
pause
