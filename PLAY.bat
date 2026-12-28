@echo off
cd /d "%~dp0"
start "" cmd /c "ping -n 3 127.0.0.1 >nul & start http://localhost:8123/index.html"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1"
pause
