@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  start "RackIndex local server" cmd /k py -m http.server 8000 --bind 127.0.0.1
) else (
  where python >nul 2>nul
  if %errorlevel%==0 (
    start "RackIndex local server" cmd /k python -m http.server 8000 --bind 127.0.0.1
  ) else (
    echo Python was not found. Install Python or run: python -m http.server 8000
    pause
    exit /b 1
  )
)
timeout /t 2 /nobreak >nul
start "" http://127.0.0.1:8000/index.html
