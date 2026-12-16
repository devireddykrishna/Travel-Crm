@echo off
title Travel CRM SaaS — Local Master Admin Server
echo ============================================================
echo   Travel CRM SaaS - Starting Local Master Admin Server
echo ============================================================
echo.
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed on this PC.
    echo You can still open public\master-admin\index.html directly
    echo in Chrome or Edge using built-in Local PC Mode!
    echo.
    pause
    exit /b 1
)
echo Starting server on http://localhost:3000/master-admin/
echo Open http://localhost:3000/master-admin/ in your browser.
echo Press Ctrl+C in this window to stop the server.
echo.
start "" "http://localhost:3000/master-admin/"
node "%~dp0master-admin-server\server.mjs"
pause
