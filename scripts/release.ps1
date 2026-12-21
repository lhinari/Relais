<#
  Publie une nouvelle version de Relais sur GitHub (lhinari/Relais).

  1. Monte la version dans package.json, src-tauri/tauri.conf.json et src-tauri/Cargo.toml.
  2. Lance :  powershell -ExecutionPolicy Bypass -File scripts\release.ps1 -Notes "Ce qui change"
     Ajoute -Draft pour préparer la release sans la publier.

  Canaux :
  - version « 2.0.0 »        -> canal stable, release normale.
  - version « 2.0.0-beta.1 » -> canal bêta, release marquée « pre-release » (les Relais stables ne la voient pas).
  Dans les deux cas, latest.json est aussi copié dans la release « beta-channel » : c'est l'adresse
  que lisent les Relais en bêta, qui reçoivent donc également les versions stables.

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
$beta = $version -match '-'
Write-Host "Relais $version ($(if ($beta) { 'canal bêta' } else { 'canal stable' }))"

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

# Le tag pointe sur le commit compilé (branche beta ou main), qui doit déjà être sur GitHub.
$commit = (git rev-parse HEAD).Trim()
$ghArgs = @('release', 'create', $tag, (Join-Path 'dist' $exeName), $latest, '-R', 'lhinari/Relais', '--target', $commit, '--title', "Relais $version", '--notes', ($(if ($Notes) { $Notes } else { "Relais $version" })))
if ($Draft) { $ghArgs += '--draft' }
if ($beta) { $ghArgs += '--prerelease' }
gh @ghArgs
if ($LASTEXITCODE -ne 0) { throw "La création de la release a échoué" }
Write-Host "Release $tag créée."

# Une release en brouillon n'est pas téléchargeable : le canal bêta ne doit pas encore pointer dessus.
if ($Draft) {
  Write-Host "Brouillon : une fois la release publiée, lance  gh release upload beta-channel dist\latest.json --clobber -R lhinari/Relais"
  return
}
$channel = gh release list -R lhinari/Relais --limit 100 --json tagName --jq '.[].tagName' | Where-Object { $_ -eq 'beta-channel' }
if (-not $channel) {
  gh release create beta-channel $latest -R lhinari/Relais --prerelease --title 'Beta channel' --notes 'Used by Relais to find beta updates. Nothing to download here: see the latest release.'
} else {
  gh release upload beta-channel $latest --clobber -R lhinari/Relais
}
if ($LASTEXITCODE -ne 0) { throw "La mise à jour du canal bêta a échoué" }
Write-Host "Canal bêta à jour."
