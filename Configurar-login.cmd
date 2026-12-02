@echo off
cd /d "%~dp0"
call npm.cmd run login:config
if errorlevel 1 pause
