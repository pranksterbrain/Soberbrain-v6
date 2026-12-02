@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
    echo Node.js nao encontrado. Instale Node.js 24.
    pause
    exit /b 1
)
if not exist node_modules\mysql2\promise.js (
    call npm.cmd ci
    if errorlevel 1 (pause & exit /b 1)
)
echo Inicie o MySQL no XAMPP antes de acessar http://localhost:3000
call npm.cmd start
if errorlevel 1 pause
