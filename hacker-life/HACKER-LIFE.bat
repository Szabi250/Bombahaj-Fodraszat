@echo off
rem HACKER LIFE — helyi gyakorló. Nem telepítő, nem szerver, nem hálózati eszköz.
chcp 65001 >nul
cd /d "%~dp0"
if not exist "%~dp0index.html" (
  echo Nem található az index.html. A HACKER-LIFE.bat maradjon a hacker-life mappában.
  pause
  exit /b 1
)
start "" "%~dp0index.html"
