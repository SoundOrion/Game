@echo off
setlocal
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0Build-HTML.ps1"
if errorlevel 1 (
  echo Build failed.
  pause
  exit /b 1
)
echo Done. Open the output folder.
pause
