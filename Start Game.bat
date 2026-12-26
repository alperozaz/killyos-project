@echo off
rem Windows: double-click. It starts the game on this computer and makes a link for friends.
setlocal
title Killyo's Project
cd /d "%~dp0"
if not exist "server\play.mjs" goto zipped
set "V=v24.24.0"
set "TOOLS=%USERPROFILE%\Killyos Project World\tools"
if exist "%USERPROFILE%\Dead Idle World" set "TOOLS=%USERPROFILE%\Dead Idle World\tools"
if defined DEAD_IDLE_DATA set "TOOLS=%DEAD_IDLE_DATA%\tools"
set "NODE=node"
where node >nul 2>nul
if errorlevel 1 goto own
node -e "process.exit(parseInt(process.versions.node) >= 18 ? 0 : 1)" >nul 2>nul
if not errorlevel 1 goto play
:own
set "NODE=%TOOLS%\node-%V%.exe"
if exist "%NODE%" goto play
set "KIND=win-x64"
set "SUM=48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e"
if /i "%PROCESSOR_ARCHITECTURE%"=="ARM64" set "KIND=win-arm64"
if /i "%PROCESSOR_ARCHITECTURE%"=="ARM64" set "SUM=d195496fd982b3eb399836039a4e94a110c887aa500d33ac3e4c0a4f347de096"
echo.
echo   The game needs Node. Fetching it from nodejs.org, about 90 MB, only this once.
echo.
if not exist "%TOOLS%" mkdir "%TOOLS%"
curl.exe -fL --retry 2 -o "%NODE%.part" "https://nodejs.org/dist/%V%/%KIND%/node.exe"
if errorlevel 1 goto nonode
certutil -hashfile "%NODE%.part" SHA256 | findstr /i "%SUM%" >nul
if errorlevel 1 goto nonode
move /y "%NODE%.part" "%NODE%" >nul
:play
rem One line, because an update may put a newer copy of this file here while the game is on
"%NODE%" "server\play.mjs" %* & (if errorlevel 1 pause) & exit /b
:nonode
if exist "%NODE%.part" del "%NODE%.part"
echo.
echo   That did not work. Check the internet connection and try again, or install Node from nodejs.org.
echo.
pause
exit /b 1
:zipped
echo.
echo   Unzip the whole folder first, then start this file from inside it.
echo.
pause
exit /b 1
