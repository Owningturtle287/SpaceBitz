@echo off
setlocal
cd /d "%~dp0"
set "OUT=SpaceBitz-Windows-Godot-4.8-v1.14.0.zip"
if exist "%OUT%" goto exists
copy /b SpaceBitz.zip.001+SpaceBitz.zip.002+SpaceBitz.zip.003+SpaceBitz.zip.004+SpaceBitz.zip.005+SpaceBitz.zip.006+SpaceBitz.zip.007+SpaceBitz.zip.008+SpaceBitz.zip.009 "%OUT%"
if errorlevel 1 exit /b 1
powershell -NoProfile -Command "if ((Get-FileHash -Algorithm SHA256 -LiteralPath $env:OUT).Hash -ne '8d40cedfa6c5c28fb178d49be0c93ec6c615912c767112b9528ed7d6a0d69dd5') { throw 'Checksum mismatch. Check the nine archive parts.' }"
if errorlevel 1 exit /b 1
echo Verified. Extract %OUT% to a new folder to play.
pause
exit /b 0
:exists
echo %OUT% already exists. Move it before joining again.
pause
exit /b 1
