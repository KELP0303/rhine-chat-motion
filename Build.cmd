@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0"
node "%~dp0prepare.cjs" "%~1"
echo.
pause
