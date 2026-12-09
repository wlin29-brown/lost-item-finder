param([string]$Version = '0.40.19')
$ErrorActionPreference = 'Stop'
if ($Version -notmatch '^\d+\.\d+\.\d+$') { throw 'Invalid version' }
$repo = Split-Path $PSScriptRoot -Parent
$target = Join-Path $repo ".cache/ollama-$Version"
New-Item -ItemType Directory -Force -Path $target | Out-Null
$archive = Join-Path $target 'ollama-windows-amd64.zip'
$checksums = Join-Path $target 'sha256sum.txt'
$baseUrl = "https://github.com/ollama/ollama/releases/download/v$Version"
if (!(Test-Path -LiteralPath $archive)) {
  & curl.exe --fail --location --retry 2 --silent --show-error --output $archive "$baseUrl/ollama-windows-amd64.zip"
  if ($LASTEXITCODE -ne 0) { throw 'Runtime download failed' }
}
& curl.exe --fail --location --silent --show-error --output $checksums "$baseUrl/sha256sum.txt"
if ($LASTEXITCODE -ne 0) { throw 'Checksum download failed' }
$line = Get-Content -LiteralPath $checksums | Where-Object { $_ -match '\s\*?(?:\./)?ollama-windows-amd64.zip$' }
if (!$line) { throw 'No checksum for archive' }
$expected = ($line.Trim() -split '\s+')[0]
$actual = (Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash
if ($expected -ne $actual) { throw 'Runtime checksum mismatch; inspect the cached archive before retrying' }
if (!(Test-Path -LiteralPath (Join-Path $target 'ollama.exe'))) {
  Expand-Archive -LiteralPath $archive -DestinationPath $target
}
Write-Output "Verified portable Ollama $Version at $target"
