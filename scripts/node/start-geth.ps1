
param(
    [string]$NodeRoot = "D:\Blockchain\hoodi-node",
    [string]$RpcVHosts = "localhost"
)

$ErrorActionPreference = "Stop"

$DataDir = Join-Path $NodeRoot "geth-data"
$JwtPath = Join-Path $NodeRoot "jwt.hex"

if (-not (Test-Path $DataDir -PathType Container)) {
    throw "Geth data directory not found: $DataDir"
}

if (-not (Test-Path $JwtPath -PathType Leaf)) {
    throw "JWT file not found: $JwtPath"
}

Write-Host "Starting Geth - Ethereum Hoodi" -ForegroundColor Cyan
Write-Host "Data directory: $DataDir"
Write-Host "JSON-RPC: http://127.0.0.1:8545"
Write-Host "Engine API: http://127.0.0.1:8551"

geth --hoodi `
    --datadir "$DataDir" `
    --syncmode snap `
    --cache 2048 `
    --datadir.minfreedisk 20480 `
    --http `
    --http.addr 127.0.0.1 `
    --http.port 8545 `
    --http.api "eth,net,web3" `
    --http.vhosts "$RpcVHosts" `
    --authrpc.addr 127.0.0.1 `
    --authrpc.port 8551 `
    --authrpc.vhosts "localhost" `
    --authrpc.jwtsecret "$JwtPath"
