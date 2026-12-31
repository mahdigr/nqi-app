@echo off
setlocal
title NQI - Site local (garder cette fenetre ouverte)
cd /d "%~dp0"
set "PATH=C:\Program Files\nodejs;%PATH%"
set "NEXT_TELEMETRY_DISABLED=1"

rem --- Le site tourne deja ? On ouvre simplement le navigateur ---
netstat -ano | findstr /R /C:":3000 .*LISTENING" >nul
if not errorlevel 1 (
  echo Le site NQI tourne deja sur http://localhost:3000
  start "" "http://localhost:3000"
  timeout /t 3 >nul
  exit /b 0
)

rem --- Verifier que PostgreSQL est demarre ---
sc query postgresql-x64-18 | find /i "RUNNING" >nul
if errorlevel 1 (
  echo Demarrage de la base de donnees PostgreSQL...
  net start postgresql-x64-18 >nul 2>&1
)

echo.
echo   NQI - lancement du site sur http://localhost:3000
echo   Le navigateur va s'ouvrir tout seul dans quelques secondes.
echo.
echo   Pour ARRETER le site : ferme cette fenetre (ou Ctrl + C).
echo.

start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 7; Start-Process 'http://localhost:3000'"

call npm.cmd run dev

echo.
echo Le site est arrete.
pause
