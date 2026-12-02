@echo off
echo Building HWiNFO Panel...
powershell -ExecutionPolicy Bypass -File "%~dp0build.ps1" %*
pause
