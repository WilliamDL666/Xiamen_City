@echo off
chcp 65001 >nul
cd /d "%~dp0"
rem Tripo 地标模型导入：把 assets\tripo\ 里的 .glb 整理到 assets\tripo\out\（tools\v2\tripo_import.py）
rem 可以带参数：导入Tripo模型.bat --only kempinski    或    导入Tripo模型.bat --force
set "B=C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"
if not exist "%B%" for /d %%d in ("C:\Program Files\Blender Foundation\Blender*") do if exist "%%d\blender.exe" set "B=%%d\blender.exe"
if not exist "%B%" (
  echo 没找到 Blender。请装在 C:\Program Files\Blender Foundation\ 下面，或者改这个文件第 6 行的路径。
  pause
  exit /b 1
)
if not exist "assets\tripo" mkdir "assets\tripo"
echo 正在整理 assets\tripo\ 里的模型，一个大概 1～3 分钟，请稍等……
echo.
"%B%" -b -P tools\v2\tripo_import.py -- %* 2>&1 | findstr /L /B /C:"[tripo]"
echo.
echo 好了。打开（或刷新）游戏就能看到：http://localhost:8765/v2/
echo 每个模型的正面对照图在 assets\tripo\out\ 里（名字_front.png），朝向不对就改配置表里的 yaw。
pause
