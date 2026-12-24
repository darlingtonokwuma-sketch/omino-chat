@echo off
setlocal
title Omini Pico e Clawd
rem Installa i due omini in Antigravity IDE: Pico in Codex e Clawd nella chat di Claude Code.
set "ACTION=%~1"
if "%ACTION%"=="" set "ACTION=attiva"
set "RUNNER=%ProgramFiles%\nodejs\node.exe"
if not exist "%RUNNER%" set "RUNNER=%LOCALAPPDATA%\Programs\Antigravity IDE\Antigravity IDE.exe"
if not exist "%RUNNER%" set "RUNNER=%ProgramFiles%\Antigravity IDE\Antigravity IDE.exe"
if not exist "%RUNNER%" (
  echo Antigravity IDE o Node.js non trovati nei percorsi standard.
  pause
  exit /b 1
)
set "ELECTRON_RUN_AS_NODE=1"
echo === Pico, il robot di Codex
"%RUNNER%" "%~dp0Kit Windows\gestisci.cjs" %ACTION%
set "PICO=%ERRORLEVEL%"
echo.
echo === Clawd, l'omino di Claude Code
"%RUNNER%" "%~dp0Kit Claude Code\gestisci.cjs" %ACTION%
set "CLAWD=%ERRORLEVEL%"
echo.
if "%PICO%%CLAWD%"=="00" (echo Fatto. In Antigravity premi F1 e scegli Developer: Reload Window.) else (echo Qualcosa non ha funzionato: leggi i messaggi qui sopra.)
pause
if not "%PICO%%CLAWD%"=="00" exit /b 1
exit /b 0
