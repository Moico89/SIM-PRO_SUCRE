param(
  [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'

$Root = Resolve-Path (Join-Path $PSScriptRoot '..')
Set-Location $Root

$NodeExe = (Get-Command node -ErrorAction Stop).Source
$CscExe = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (-not (Test-Path $CscExe)) {
  throw "No se encontro $CscExe para compilar el lanzador e instalador."
}

$ReleaseDir = Join-Path $Root "release"
$StageDir = Join-Path $Root "dist-gams\Tarify-OS-GAMS"
$PortableZip = Join-Path $ReleaseDir "Tarify-OS-GAMS-Portable.zip"
$SetupExe = Join-Path $ReleaseDir "Tarify-OS-GAMS-Setup.exe"

Write-Host "==> 1. Preparando directorios de salida..."
if (Test-Path $StageDir) { Remove-Item -Recurse -Force (Join-Path $Root "dist-gams") }
New-Item -ItemType Directory -Force -Path $ReleaseDir | Out-Null
New-Item -ItemType Directory -Force -Path $StageDir | Out-Null

if (-not $SkipBuild) {
  Write-Host "==> 2. Compilando Next.js (output: standalone)..."
  & npm run build
  if ($LASTEXITCODE -ne 0) {
    throw "Falló npm run build (exit code $LASTEXITCODE)."
  }
}

$StandaloneDir = Join-Path $Root ".next\standalone"
if (-not (Test-Path (Join-Path $StandaloneDir "server.js"))) {
  throw "No existe .next\standalone\server.js. Verifique next.config.mjs (output: 'standalone')."
}

Write-Host "==> 3. Ensamblando paquete standalone limpio (sin secretos .env*)..."
$AppStage = Join-Path $StageDir "app"
$RuntimeStage = Join-Path $StageDir "runtime"
New-Item -ItemType Directory -Force -Path $AppStage | Out-Null
New-Item -ItemType Directory -Force -Path $RuntimeStage | Out-Null

Copy-Item -Path (Join-Path $StandaloneDir "*") -Destination $AppStage -Recurse -Force

# Seguridad: garantizar que ningún .env* haya entrado al paquete GAMS
Get-ChildItem -Path $AppStage -Filter ".env*" -Recurse -Force -ErrorAction SilentlyContinue | Remove-Item -Force
Get-ChildItem -Path $AppStage -Include "*.map" -Recurse -Force -ErrorAction SilentlyContinue | Remove-Item -Force

# Copiar .next/static y public requeridos por server.js standalone
$StaticSrc = Join-Path $Root ".next\static"
$StaticDst = Join-Path $AppStage ".next\static"
if (Test-Path $StaticSrc) {
  New-Item -ItemType Directory -Force -Path (Split-Path $StaticDst -Parent) | Out-Null
  Copy-Item -Path $StaticSrc -Destination $StaticDst -Recurse -Force
}

$PublicSrc = Join-Path $Root "public"
$PublicDst = Join-Path $AppStage "public"
if (Test-Path $PublicSrc) {
  Copy-Item -Path $PublicSrc -Destination $PublicDst -Recurse -Force
}

# Copiar binario Node.js portable
Copy-Item -Path $NodeExe -Destination (Join-Path $RuntimeStage "node.exe") -Force
Copy-Item -Path (Join-Path $Root "desktop\LEEME_GAMS.txt") -Destination (Join-Path $StageDir "LEEME_GAMS.txt") -Force

Write-Host "==> 4. Compilando TarifyOS-GAMS.exe (Launcher nativo)..."
$LauncherOut = Join-Path $StageDir "TarifyOS-GAMS.exe"
$IconPath = Join-Path $Root "public\favicon.ico"
$ManifestPath = Join-Path $Root "desktop\app.manifest"
& $CscExe /nologo /optimize+ /target:winexe "/win32icon:$IconPath" "/win32manifest:$ManifestPath" "/out:$LauncherOut" `
  /r:System.Windows.Forms.dll /r:System.Drawing.dll `
  (Join-Path $Root "desktop\TarifyLauncher.cs")
if ($LASTEXITCODE -ne 0) {
  throw "Falló la compilación de TarifyLauncher.cs."
}

Write-Host "==> 5. Empaquetando versión Portable ZIP..."
if (Test-Path $PortableZip) { Remove-Item -Force $PortableZip }
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory(
  $StageDir,
  $PortableZip,
  [System.IO.Compression.CompressionLevel]::Optimal,
  $false
)

Write-Host "==> 6. Compilando Tarify-OS-GAMS-Setup.exe (Instalador autónomo Windows)..."
if (Test-Path $SetupExe) { Remove-Item -Force $SetupExe }
$FrameworkDir = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319"
& $CscExe /nologo /optimize+ /target:winexe "/win32icon:$IconPath" "/win32manifest:$ManifestPath" "/out:$SetupExe" `
  /r:System.Windows.Forms.dll /r:System.Drawing.dll `
  "/r:$FrameworkDir\System.IO.Compression.dll" `
  "/r:$FrameworkDir\System.IO.Compression.FileSystem.dll" `
  "/res:$PortableZip,TarifyPayload.zip" `
  (Join-Path $Root "desktop\TarifySetup.cs")
if ($LASTEXITCODE -ne 0) {
  throw "Falló la compilación de TarifySetup.cs."
}

Copy-Item -Path (Join-Path $Root "desktop\Instalar-TarifyOS-GAMS.cmd") -Destination (Join-Path $ReleaseDir "Instalar-TarifyOS-GAMS.cmd") -Force

Write-Host "==> 7. Verificación de tamaños (< 100 MB) y hashes SHA-256:"
foreach ($artifact in @($PortableZip, $SetupExe)) {
  $fi = Get-Item $artifact
  $mb = [math]::Round($fi.Length / 1MB, 2)
  $sha = (Get-FileHash $artifact -Algorithm SHA256).Hash
  Write-Host ("   - {0}: {1} MB | SHA256={2}" -f $fi.Name, $mb, $sha)
  if ($mb -ge 100) {
    throw "ALERTA: $($fi.Name) excede el límite de 100 MB ($mb MB)."
  }
}

Write-Host "==> Limpiando carpeta temporal dist-gams..."
Remove-Item -Recurse -Force (Join-Path $Root "dist-gams")
Write-Host "Empaquetado GAMS completado."
