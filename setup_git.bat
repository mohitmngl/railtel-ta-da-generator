@echo off
echo ============================================
echo Git Setup for RailTel TA/DA Project
echo ============================================
echo.

REM Suppress Git Bash terminal database warning
set "MSYS_NO_PATHCONV=1"
set "GIT_SETUP_GUIDE=1"

REM Add Git to PATH for current session
set "GIT_PATH=C:\Users\aryan\AppData\Roaming\Mario Agent\bootstrap\portable-git-1782720213683-267045\mingw64\bin"
set "PATH=%GIT_PATH%;%PATH%"

echo [1/4] Configuring Git...
git config --global core.autocrlf true
git config --global user.name "Mario Agent"
git config --global user.email "agents-noreply@mario-agent.local"
git config --global init.defaultBranch main
git config --global --add safe.directory "*"
git config --global --unset msys.gitProjTerminalDatabase 2>nul

echo.
echo [2/4] Verifying Git installation...
git --version
if %errorlevel% neq 0 (
    echo ERROR: Git verification failed
    pause
    exit /b 1
)

echo.
echo [3/4] Verifying project repository...
cd /d "C:\Users\aryan\OneDrive\Desktop\Mario Railtel TADA"

echo.
echo Current branch:
git branch 2>nul

echo.
echo Recent commits:
git log --oneline -5 2>nul

echo.
echo [4/4] Repository status:
git status --short 2>nul

echo.
echo ============================================
echo Git setup completed successfully!
echo ============================================
echo.
echo You can now use 'git' command in this terminal.
echo.
pause
