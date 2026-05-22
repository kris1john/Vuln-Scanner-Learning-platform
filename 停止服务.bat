@echo off
chcp 65001 >nul
title 停止服务

echo 正在停止漏洞扫描平台服务...

:: 关闭占用 8000 端口的进程（后端）
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8000.*LISTENING" 2^>nul') do (
    taskkill /f /pid %%a >nul 2>&1
    echo 后端服务已停止
)

:: 关闭占用 5173 端口的进程（前端Vite）
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5173.*LISTENING" 2^>nul') do (
    taskkill /f /pid %%a >nul 2>&1
    echo 前端服务已停止
)

echo 完成。
pause
