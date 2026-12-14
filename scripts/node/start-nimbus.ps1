
param(
    [string]$NodeRoot = "D:\Blockchain\hoodi-node"
)

$ErrorActionPreference = "Stop"

$DataDir = Join-Path $NodeRoot "nimbus-checkpoint-data"
$JwtPath = Join-Path $NodeRoot "jwt.hex"
$BinDir = Join-Path $NodeRoot "bin\nimbus"

if (-not (Test-Path $DataDir -PathType Container)) {
    throw "Nimbus data directory not found: $DataDir"
}

if (-not (Test-Path $JwtPath -PathType Leaf)) {
    throw "JWT file not found: $JwtPath"
}

$Nimbus = Get-ChildItem $BinDir `
    -Filter "nimbus_beacon_node.exe" `
    -Recurse |
    Select-Object -First 1

if (-not $Nimbus) {
    throw "Nimbus executable not found"
}

Write-Host "Starting Nimbus - Ethereum Hoodi" -ForegroundColor Cyan
Write-Host "Data directory: $DataDir"
Write-Host "Engine API: http://127.0.0.1:8551"
Write-Host "REST API: http://127.0.0.1:5052"

& $Nimbus.FullName `
    --network=hoodi `
    "--data-dir=$DataDir" `
    --el=http://127.0.0.1:8551 `
    "--jwt-secret=$JwtPath" `
    --history=prune `
    --rest `
    --rest-address=127.0.0.1 `
    --rest-port=5052
