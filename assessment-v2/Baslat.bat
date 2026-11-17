@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 22 veya daha yeni bir surum gerekli.
  pause
  exit /b 1
)
echo Oyun atolyesi: http://127.0.0.1:8791
echo Bu pencere acik kaldigi surece oyunlar calisir.
node server.cjs
pause
