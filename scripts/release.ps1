<#
  Publie une nouvelle version de Relais sur GitHub (lhinari/Relais).

  1. Monte la version dans package.json, src-tauri/tauri.conf.json et src-tauri/Cargo.toml.
  2. Lance :  powershell -ExecutionPolicy Bypass -File scripts\release.ps1 -Notes "Ce qui change"
     Ajoute -Draft pour préparer la release sans la publier.

  Le script compile l'installateur signé, écrit latest.json (lu par Relais pour se mettre à jour),
  crée le tag vX.Y.Z et la release GitHub avec les deux fichiers.

  La clé de signature des mises à jour doit être dans %USERPROFILE%\.tauri\relais-updater.key.
  Ne la mets jamais sur GitHub. Si tu la perds, les Relais déjà installés ne pourront plus se mettre à jour.
#>
param(
  [string]$Notes = "",
  [switch]$Draft
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

$key = Join-Path $env:USERPROFILE '.tauri\relais-updater.key'
if (-not (Test-Path $key)) { throw "Clé de signature introuvable : $key" }
$version = (Get-Content src-tauri\tauri.conf.json -Raw | ConvertFrom-Json).version
$tag = "v$version"
Write-Host "Relais $version"

# Le dossier du projet a un chemin assez court, mais on compile hors du dossier pour rester sous la limite de Windows.
if (-not $env:CARGO_TARGET_DIR) { $env:CARGO_TARGET_DIR = Join-Path $env:LOCALAPPDATA 'relais-build' }
$env:PATH = "$env:USERPROFILE\.cargo\bin;$env:PATH"
$env:TAURI_SIGNING_PRIVATE_KEY = $key
$env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD = ''

npx tauri build
if ($LASTEXITCODE -ne 0) { throw "La compilation a échoué" }

$bundle = Join-Path $env:CARGO_TARGET_DIR 'release\bundle\nsis'
$exeName = "Relais_${version}_x64-setup.exe"
$exe = Join-Path $bundle $exeName
$sig = Get-Content "$exe.sig" -Raw

New-Item -ItemType Directory -Force dist | Out-Null
Get-ChildItem dist -Filter 'Relais_*_x64-setup.exe' | Remove-Item
Copy-Item $exe dist\
$manifest = [ordered]@{
  version   = $version
  notes     = $Notes
  pub_date  = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
  platforms = [ordered]@{
    'windows-x86_64' = [ordered]@{
      signature = $sig.Trim()
      url       = "https://github.com/lhinari/Relais/releases/download/$tag/$exeName"
    }
  }
}
$latest = Join-Path $root 'dist\latest.json'
[IO.File]::WriteAllText($latest, ($manifest | ConvertTo-Json -Depth 5), [Text.UTF8Encoding]::new($false))

$ghArgs = @('release', 'create', $tag, (Join-Path 'dist' $exeName), $latest, '-R', 'lhinari/Relais', '--title', "Relais $version", '--notes', ($(if ($Notes) { $Notes } else { "Relais $version" })))
if ($Draft) { $ghArgs += '--draft' }
gh @ghArgs
if ($LASTEXITCODE -ne 0) { throw "La création de la release a échoué" }
Write-Host "Release $tag publiée."
