@echo off
title Debate Hub - Localhost Server
echo Starting Debate Hub on http://localhost:8000 ...
start "" "http://localhost:8000"
python "%~dp0server.py"
pause
