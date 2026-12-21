@echo off
setlocal
cd /d "%~dp0"
set "OUT=SpaceBitz-Windows-Godot-4.8-v1.14.0.zip"
if exist "%OUT%" goto exists
copy /b SpaceBitz.zip.001+SpaceBitz.zip.002+SpaceBitz.zip.003+SpaceBitz.zip.004+SpaceBitz.zip.005+SpaceBitz.zip.006+SpaceBitz.zip.007+SpaceBitz.zip.008+SpaceBitz.zip.009 "%OUT%"
if errorlevel 1 exit /b 1
powershell -NoProfile -Command "if ((Get-FileHash -Algorithm SHA256 -LiteralPath $env:OUT).Hash -ne 'f63a69409f8f93ae66e881954405c5df6cb231f945bdb128bd04c55b3b16bfec') { throw 'Checksum mismatch. Check the nine archive parts.' }"
if errorlevel 1 exit /b 1
echo Verified. Extract %OUT% to a new folder to play.
pause
exit /b 0
:exists
echo %OUT% already exists. Move it before joining again.
pause
exit /b 1
