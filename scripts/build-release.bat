@echo off
echo Building HWiNFO Panel (Release)...
powershell -ExecutionPolicy Bypass -File "%~dp0build.ps1" -Release
pause
