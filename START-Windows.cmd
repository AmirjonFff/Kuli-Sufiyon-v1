@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
if not exist "server\local.js" goto unpack
if not exist "package-lock.json" goto unpack
where node.exe >nul 2>&1
if errorlevel 1 goto node
where npm.cmd >nul 2>&1
if errorlevel 1 goto node
call npm.cmd run dev
set "result=%errorlevel%"
if not "%result%"=="0" echo Startup stopped. Read the message above.
pause
exit /b %result%

:unpack
echo Extract the entire ZIP into a new folder before starting.
pause
exit /b 1

:node
echo Install Node.js 24 LTS or 26 with npm from https://nodejs.org/
pause
exit /b 1
