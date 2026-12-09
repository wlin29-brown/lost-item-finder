param([string]$Version='0.40.19',[int]$Port=11435)
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
$exe = Join-Path $repo ".cache/ollama-$Version/ollama.exe"
if (!(Test-Path -LiteralPath $exe)) { throw 'Run setupQwenRuntime.ps1 first' }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { throw "Port $Port is already in use" }
$env:OLLAMA_HOST = "127.0.0.1:$Port"
$env:OLLAMA_MODELS = Join-Path $repo '.cache/qwen-models'
$env:OLLAMA_NO_CLOUD = '1'
$env:OLLAMA_NUM_PARALLEL = '1'
$env:OLLAMA_MAX_LOADED_MODELS = '1'
$env:OLLAMA_CONTEXT_LENGTH = '8192'
$process = Start-Process -FilePath $exe -ArgumentList 'serve' -WindowStyle Hidden -PassThru -WorkingDirectory $repo -RedirectStandardOutput (Join-Path $repo '.cache/qwen-server.stdout.log') -RedirectStandardError (Join-Path $repo '.cache/qwen-server.stderr.log')
$process.Id | Set-Content -LiteralPath (Join-Path $repo '.cache/qwen-server.pid')
Write-Output "Started isolated local Ollama PID $($process.Id) at http://127.0.0.1:$Port"
