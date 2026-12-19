# Read only public Firebase web configuration. No billing actions.
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$project = 'orvi-daily-7c42a'
$accountArgs = @()
if ($env:ORVI_FIREBASE_ACCOUNT) { $accountArgs = @('--account', $env:ORVI_FIREBASE_ACCOUNT) }
$raw = & .\node_modules\.bin\firebase.cmd apps:sdkconfig WEB --project $project @accountArgs --json
if ($LASTEXITCODE -ne 0) { throw 'Could not retrieve web configuration.' }
$config = ($raw | ConvertFrom-Json).result.sdkConfig
if ($config.projectId -ne $project -or !$config.apiKey -or !$config.appId) { throw 'Unexpected Firebase configuration.' }
$json = $config | ConvertTo-Json -Compress
Set-Content -LiteralPath .env.production.local -Value "VITE_FIREBASE_CONFIG='$json'" -Encoding utf8
Write-Output "Configured Orvi production build for $project."

