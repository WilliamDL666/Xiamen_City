@echo off
setlocal
chcp 65001 >nul
title 厦门online - 小鹭个人试玩
echo 国内免安装版请直接打开上一级的 厦门online.html，不需要密钥。
echo 仅在 OpenAI API 支持地区使用本机在线对话。不要把密钥发给任何人。
set "NODE_OPTIONS="
set "NODE_EXTRA_CA_CERTS="
set "NODE_TLS_REJECT_UNAUTHORIZED=1"
set "OPENAI_API_KEY="
node.exe -e "process.exit(+process.versions.node.split('.')[0]>=24?0:1)" >nul 2>&1
if errorlevel 1 (
 echo 本机在线试玩需要 Node.js 24 或更新版本。离线游戏不需要。
 pause
 exit /b 1
)
node.exe "%~dp0server.mjs" "%~dp0..\厦门online.html" --ask
if errorlevel 1 pause
endlocal
