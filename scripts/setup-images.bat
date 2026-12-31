@echo off
cd /d "%~dp0.."
pythonw -X utf8 scripts\retiehe.py
if errorlevel 1 pause
