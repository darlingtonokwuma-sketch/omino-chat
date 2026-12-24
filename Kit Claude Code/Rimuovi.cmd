@echo off
setlocal
title Omino Claude
set "RUNNER=%ProgramFiles%\nodejs\node.exe"
if not exist "%RUNNER%" set "RUNNER=%LOCALAPPDATA%\Programs\Antigravity IDE\Antigravity IDE.exe"
if not exist "%RUNNER%" set "RUNNER=%ProgramFiles%\Antigravity IDE\Antigravity IDE.exe"
if not exist "%RUNNER%" (
  echo Antigravity IDE o Node.js non trovati nei percorsi standard.
  echo Controlla che Antigravity IDE sia installato su questo PC.
  pause
  exit /b 1
)
set "ELECTRON_RUN_AS_NODE=1"
"%RUNNER%" "%~dp0gestisci.cjs" rimuovi
set "RESULT=%ERRORLEVEL%"
if not "%RESULT%"=="0" echo Operazione non completata. Leggi il messaggio qui sopra.
pause
exit /b %RESULT%
