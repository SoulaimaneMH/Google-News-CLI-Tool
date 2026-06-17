@echo off
set SCRIPT_DIR=%~dp0
set INDEX_JS=%SCRIPT_DIR%index.js

where node >nul 2>nul
if %ERRORLEVEL% equ 0 (
    node "%INDEX_JS%" %*
) else (
    if exist "C:\Users\LENOVO\AppData\Local\ms-playwright-go\1.57.0\node.exe" (
        "C:\Users\LENOVO\AppData\Local\ms-playwright-go\1.57.0\node.exe" "%INDEX_JS%" %*
    ) else (
        echo Error: Node.js is not installed on this system.
        echo Please install Node.js from https://nodejs.org or make sure it is in your PATH.
        exit /b 1
    )
)
