$ErrorActionPreference = "Stop"
$base = Join-Path $env:RUNNER_TEMP "earforge-nvda"
$profile = Join-Path $base "profile"
$portable = Join-Path $base "portable"
$installer = Join-Path $base "nvda_2026.3.2.exe"
$logFile = Join-Path $base "speech.log"
New-Item -Path $profile -ItemType Directory -Force | Out-Null
$url = "https://github.com/nvaccess/nvda/releases/download/release-2026.3.2/nvda_2026.3.2.exe"
Invoke-WebRequest $url -OutFile $installer
$expected = "daf2abfe6f94ba4cb842d39f1a65224a6c6954ad1cb965332d554b70169bd13e"
$actual = (Get-FileHash $installer -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actual -ne $expected) {throw "Unexpected NVDA installer digest"}
$identity = [ordered]@{url=$url; installedRelease="2026.3.2"; sha256=$actual; runner=$env:RUNNER_OS; image=$env:ImageVersion; harnessGitCommit=$env:GITHUB_SHA; applicationGitCommit=$env:EARFORGE_CANDIDATE}
$identity | ConvertTo-Json | Set-Content (Join-Path $base "identity.json") -Encoding utf8
$cfg = @"
[general]
    language = fr
    showWelcomeDialogAtStartup = False
    askToExit = False
    saveConfigurationOnExit = False
[update]
    autoCheck = False
    askedAllowUsageStats = True
[speech]
    synth = oneCore
    autoLanguageSwitching = True
[documentFormatting]
    reportLandmarks = True
"@
Set-Content (Join-Path $profile "nvda.ini") -Value $cfg -Encoding utf8
$setup = Start-Process -FilePath $installer -ArgumentList @('--create-portable-silent','--portable-path',('"{0}"' -f $portable)) -PassThru
if (!$setup.WaitForExit(180000) -or $setup.ExitCode -ne 0) { throw "Portable copy creation failed" }
$exe = Join-Path $portable "nvda.exe"
if (!(Test-Path $exe)) {throw "No portable NVDA executable"}
$launched = Start-Process $exe -ArgumentList @('--minimal','--config-path',('"{0}"' -f $profile),'--log-level','12','--log-file',('"{0}"' -f $logFile)) -PassThru
$deadline = (Get-Date).AddSeconds(75)
while ((Get-Date) -lt $deadline) {
    if ((Test-Path $logFile) -and (Select-String -Path $logFile -SimpleMatch 'NVDA initialized' -Quiet)) { break }
    Start-Sleep -Milliseconds 500
}
if (!(Test-Path $logFile) -or !(Select-String -Path $logFile -SimpleMatch 'NVDA initialized' -Quiet)) { throw "NVDA did not reach its initialized state" }
Write-Host "NVDA is initialized, SHA256 $actual, process $($launched.Id)."
