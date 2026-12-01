@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 厦门游戏本地服务器已启动：http://localhost:8765/v2/
echo 这个窗口开着游戏就能访问，关掉窗口服务器就停了。
start "" "http://localhost:8765/v2/"
python -m http.server 8765
pause
