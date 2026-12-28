@echo off
chcp 65001 >nul
echo ==============================================
echo   Сборщик Telegram-материалов для Studio
echo ==============================================
python -m pip install telethon pillow --quiet
python reader.py
echo.
pause
