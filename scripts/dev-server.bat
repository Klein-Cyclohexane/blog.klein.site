@echo off
cd /d "%~dp0.."
python scripts\dev-server.py %*
if errorlevel 1 (
  echo.
  echo If Python is not installed, install Python 3 from https://www.python.org/downloads/
  pause
)
