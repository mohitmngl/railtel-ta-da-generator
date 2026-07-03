@echo off
echo ============================================
echo Git Setup for RailTel TA/DA Project
echo ============================================
echo.

REM Add Git to PATH for current session
set "GIT_PATH=C:\Users\aryan\AppData\Roaming\Mario Agent\bootstrap\portable-git-1782720213683-267045\mingw64\bin"
set "PATH=%GIT_PATH%;%PATH%"

echo [1/3] Configuring Git...
git config --global core.autocrlf true
git config --global user.name "Mario Agent"
git config --global user.email "agents-noreply@mario-agent.local"
git config --global init.defaultBranch main
git config --global --add safe.directory "*"

echo.
echo [2/3] Verifying Git installation...
git --version
if %errorlevel% neq 0 (
    echo ERROR: Git verification failed
    pause
    exit /b 1
)

echo.
echo [3/3] Verifying project repository...
cd /d "C:\Users\aryan\OneDrive\Desktop\Mario Railtel TADA"

echo.
echo Current branch:
git branch

echo.
echo Recent commits:
git log --oneline -5

echo.
echo ============================================
echo Git setup completed successfully!
echo ============================================
echo.
echo Current branches:
git branch -a

echo.
echo Git is now ready to use!
echo You can use 'git' command in this terminal.
echo.
pause
