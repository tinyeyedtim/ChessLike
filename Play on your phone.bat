@echo off
title Chesslike
cd /d "%~dp0"
set "PATH=%~dp0.tools\node;%PATH%"
if not exist dist\index.html (
  echo Getting the game ready. This takes about a minute.
  call node node_modules\vite\bin\vite.js build
)
node tools\serve.mjs phone
pause
