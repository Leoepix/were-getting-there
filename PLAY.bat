@echo off
setlocal
cd /d "%~dp0"
if not exist "server\server.js" goto unzip
set "NODE=runtime\node.exe"
if exist "%NODE%" goto run
node -e "process.exit(parseInt(process.versions.node)>=18?0:1)" >nul 2>nul
if errorlevel 1 goto fetch
set "NODE=node"
goto run

:fetch
echo First start: getting the game's server, about 35 MB. This happens once.
powershell -NoProfile -ExecutionPolicy Bypass -File "server\get-node.ps1"
if exist "%NODE%" goto run
echo Starting without it. You can play, but phones can't join until it downloads.
start "" cmd /c "ping -n 3 127.0.0.1 >nul & start http://localhost:8123/index.html"
powershell -NoProfile -ExecutionPolicy Bypass -File "serve.ps1"
goto end

:run
"%NODE%" server\server.js --local --open
goto end

:unzip
echo Unzip the whole folder first: right-click the zip and choose Extract All. Then open PLAY.bat from there.

:end
pause
