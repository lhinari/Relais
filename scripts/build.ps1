<#
  Compile Relais et son installateur, sans rien publier.  npm run build

  Deux fichiers sont produits dans dist :
  - Relais_X.Y.Z_x64-setup.exe  : l'installateur à télécharger (fenêtre de src-tauri/setup).
  - Relais_X.Y.Z_x64-update.exe : l'installateur NSIS signé, utilisé en silence par les mises à jour.
  Le premier contient le second.
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

$key = Join-Path $env:USERPROFILE '.tauri\relais-updater.key'
if (-not (Test-Path $key)) { throw "Clé de signature introuvable : $key" }
$version = (Get-Content src-tauri\tauri.conf.json -Raw | ConvertFrom-Json).version

# Le dossier du projet a un chemin assez court, mais on compile hors du dossier pour rester sous la limite de Windows.
if (-not $env:CARGO_TARGET_DIR) { $env:CARGO_TARGET_DIR = Join-Path $env:LOCALAPPDATA 'relais-build' }
$env:PATH = "$env:USERPROFILE\.cargo\bin;$env:PATH"
$env:TAURI_SIGNING_PRIVATE_KEY = $key
$env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD = ''

npx tauri build
if ($LASTEXITCODE -ne 0) { throw "La compilation a échoué" }
$nsis = Join-Path $env:CARGO_TARGET_DIR "release\bundle\nsis\Relais_${version}_x64-setup.exe"

$env:RELAIS_PAYLOAD = $nsis
$env:RELAIS_VERSION = $version
cargo build --release --manifest-path src-tauri\setup\Cargo.toml --features installer
if ($LASTEXITCODE -ne 0) { throw "La compilation de l'installateur a échoué" }

New-Item -ItemType Directory -Force dist | Out-Null
Get-ChildItem dist -Filter 'Relais_*_x64-*.exe*' | Remove-Item
Copy-Item $nsis "dist\Relais_${version}_x64-update.exe"
Copy-Item "$nsis.sig" "dist\Relais_${version}_x64-update.exe.sig"
Copy-Item (Join-Path $env:CARGO_TARGET_DIR 'release\relais-setup.exe') "dist\Relais_${version}_x64-setup.exe"
Write-Host "Installateur prêt : dist\Relais_${version}_x64-setup.exe"
