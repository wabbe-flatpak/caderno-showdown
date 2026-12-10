@echo off
rem Liga o Orbe Música (mostra na Orbe Arena a música que está tocando no PC). Fica minimizado; feche a janela para desligar.
start "Orbe Musica" /min powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0orbe-musica.ps1"
