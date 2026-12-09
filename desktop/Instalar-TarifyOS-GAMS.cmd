@echo off
setlocal EnableExtensions
title Instalador Oficial Tarify OS v3.3 — GAM Sucre
color 0F

echo ===========================================================================
echo   Tarify OS v3.3 — Instalador Oficial 1-Clic (GAM Sucre / 100%% Offline)
echo ===========================================================================
echo.

set "SCRIPT_DIR=%~dp0"
set "ZIP_FILE=%SCRIPT_DIR%Tarify-OS-GAMS-Portable.zip"
set "TARGET_DIR=C:\TarifyOS-GAMS"

if not exist "%ZIP_FILE%" (
  echo [ERROR] No se encontro el archivo Tarify-OS-GAMS-Portable.zip en:
  echo         %SCRIPT_DIR%
  echo Asegurese de mantener Instalar-TarifyOS-GAMS.cmd junto al archivo ZIP.
  echo.
  pause
  exit /b 1
)

echo Carpeta de instalacion: %TARGET_DIR%
echo Datos persistentes    : %%APPDATA%%\TarifyOS-GAMS\data
echo.
echo [1/4] Deteniendo instancias previas de Tarify OS...
taskkill /IM TarifyOS-GAMS.exe /F >nul 2>&1

echo [2/4] Extrayendo componentes en %TARGET_DIR% (usando PowerShell firmado)...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ErrorActionPreference='Stop';" ^
  "$zip='%ZIP_FILE%';" ^
  "$dst='%TARGET_DIR%';" ^
  "if (-not (Test-Path $dst)) { New-Item -ItemType Directory -Force -Path $dst | Out-Null };" ^
  "Add-Type -AssemblyName System.IO.Compression.FileSystem;" ^
  "$arc=[System.IO.Compression.ZipFile]::OpenRead($zip);" ^
  "try {" ^
  "  foreach($e in $arc.Entries){" ^
  "    $rel=$e.FullName -replace '/','\';" ^
  "    $out=Join-Path $dst $rel;" ^
  "    if([string]::IsNullOrEmpty($e.Name)){ New-Item -ItemType Directory -Force -Path $out | Out-Null }" ^
  "    else {" ^
  "      $dir=Split-Path $out -Parent;" ^
  "      if(-not (Test-Path $dir)){ New-Item -ItemType Directory -Force -Path $dir | Out-Null };" ^
  "      [System.IO.Compression.ZipFileExtensions]::ExtractToFile($e,$out,$true);" ^
  "    }" ^
  "  }" ^
  "} finally { $arc.Dispose() }"

if errorlevel 1 (
  echo.
  echo [ERROR] No se pudo escribir en %TARGET_DIR%.
  echo         Haga clic derecho sobre este archivo y elija "Ejecutar como administrador".
  echo.
  pause
  exit /b 1
)

echo [3/4] Creando accesos directos en Escritorio y Menu Inicio...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ErrorActionPreference='Stop';" ^
  "$exe='%TARGET_DIR%\TarifyOS-GAMS.exe';" ^
  "$wsh=New-Object -ComObject WScript.Shell;" ^
  "$desk=[Environment]::GetFolderPath('Desktop');" ^
  "$s1=$wsh.CreateShortcut((Join-Path $desk 'Tarify OS - GAM Sucre.lnk'));" ^
  "$s1.TargetPath=$exe; $s1.WorkingDirectory='%TARGET_DIR%'; $s1.IconLocation=\"$exe,0\"; $s1.Description='Tarify OS v3.3 — GAM Sucre'; $s1.Save();" ^
  "$sm=Join-Path ([Environment]::GetFolderPath('Programs')) 'Tarify OS — GAM Sucre';" ^
  "New-Item -ItemType Directory -Force -Path $sm | Out-Null;" ^
  "$s2=$wsh.CreateShortcut((Join-Path $sm 'Tarify OS - GAM Sucre.lnk'));" ^
  "$s2.TargetPath=$exe; $s2.WorkingDirectory='%TARGET_DIR%'; $s2.IconLocation=\"$exe,0\"; $s2.Description='Tarify OS v3.3 — GAM Sucre'; $s2.Save();"

echo [4/4] Iniciando Tarify OS v3.3...
start "" "%TARGET_DIR%\TarifyOS-GAMS.exe"

echo.
echo Instalacion completada exitosamente en %TARGET_DIR%.
timeout /t 3 >nul
exit /b 0
