@echo off
cd /d "%~dp0"
echo.
echo ===============================
echo   GeniusHire demo baslatiliyor
echo ===============================
echo.
call node build.js || goto hata
call node db-kur.js || goto hata
call node ornek-veri.js || goto hata
echo.
echo Tarayici aciliyor...
start "" http://127.0.0.1:8787/
start "" http://127.0.0.1:8787/panel.html
echo.
echo Kurum girisi: panel@ornek.gh
echo Kapatmak icin bu pencereyi kapat.
echo.
node server.js
goto son
:hata
echo.
echo HATA: node kurulu mu? "node -v" yazip dene.
:son
pause
