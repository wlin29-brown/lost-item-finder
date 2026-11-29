$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
$pidFile = Join-Path $repo '.cache/qwen-server.pid'
if (!(Test-Path -LiteralPath $pidFile)) { Write-Output 'No project server PID recorded'; exit }
$serverId = [int](Get-Content -LiteralPath $pidFile)
$server = Get-Process -Id $serverId -ErrorAction SilentlyContinue
if (!$server) { Write-Output 'Project server already stopped'; exit }
$expected = [IO.Path]::GetFullPath((Join-Path $repo '.cache/ollama-0.40.19/ollama.exe'))
if ($server.Path -ne $expected) { throw 'PID does not belong to the expected project runtime; not stopping it' }
$listener = @(Get-NetTCPConnection -OwningProcess $serverId -State Listen -ErrorAction Stop | Where-Object LocalAddress -EQ '127.0.0.1')
if ($listener.Count -ne 1) { throw 'Cannot identify a unique loopback port owned by the project runtime' }
$localUrl = "http://127.0.0.1:$($listener[0].LocalPort)"
# Ask our isolated server to unload its model before stopping the process.
try {
  Invoke-RestMethod -Uri "$localUrl/api/generate" -Method Post -ContentType 'application/json' -Body '{"model":"qwen3-vl:8b-instruct","keep_alive":0}' -TimeoutSec 30 | Out-Null
} catch { Write-Warning 'Unload request failed; stopping the verified project server' }
Stop-Process -Id $serverId
Write-Output "Stopped project Ollama PID $serverId"
