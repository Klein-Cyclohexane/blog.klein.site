@echo off
cd /d "%~dp0.."
python scripts\dev-server.py 8767 --open
if errorlevel 1 pause
