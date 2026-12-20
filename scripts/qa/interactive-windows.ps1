# Compare the existing keyboard probe in a fresh, signed-in hosted desktop.
$ErrorActionPreference = 'Stop'
if ($env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $env:RUNNER_OS -ne 'Windows' -or
    $env:EXPECTED_ARCH -ne 'arm64' -or $env:QA_WINDOWS_WORKSPACE -ne 'true') {
    throw 'Requires the disposable hosted ARM64 keyboard lane'
}
$user = [Security.Principal.WindowsIdentity]::GetCurrent().Name
Write-Output "Current runner session: $([Diagnostics.Process]::GetCurrentProcess().SessionId)"
quser.exe
if ($LASTEXITCODE -ne 0) { throw 'No interactive Windows session was reported' }
$task = 'Venky-QA-' + [guid]::NewGuid().ToString('N')
$wrapper = Join-Path $env:RUNNER_TEMP "$task.ps1"
$log = Join-Path $env:RUNNER_TEMP "$task.log"
$result = Join-Path $env:RUNNER_TEMP "$task.exit"
function Literal([string]$Value) { return "'" + $Value.Replace("'", "''") + "'" }
$lines = @("$" + "ErrorActionPreference = 'Stop'")
foreach ($name in 'RUNNER_ENVIRONMENT','RUNNER_OS','RUNNER_TEMP','GITHUB_WORKSPACE','EXPECTED_ARCH','QA_CAPTURE','QA_INTERACT','QA_WINDOWS_WORKSPACE','PATH') {
    $lines += '$env:' + $name + ' = ' + (Literal ([Environment]::GetEnvironmentVariable($name)))
}
$lines += '$env:QA_WINDOWS_KEYBOARD_ARM = ''true'''
$lines += '$env:QA_WEBVIEW_PORT = $null'
$lines += 'Set-Location -LiteralPath ' + (Literal $env:GITHUB_WORKSPACE)
$lines += '$code = 1'
$lines += ('try {{ & {{ Write-Output "Interactive task session: $([Diagnostics.Process]::GetCurrentProcess().SessionId)"; ./scripts/release/check-windows.ps1 }} *> {0}; $code = 0 }} catch {{ $_ | Out-String | Add-Content -LiteralPath {0} }} finally {{ Set-Content -LiteralPath {1} $code }}' -f (Literal $log), (Literal $result))
Set-Content -LiteralPath $wrapper -Value $lines
$pwsh = (Get-Process -Id $PID).Path
$action = New-ScheduledTaskAction -Execute $pwsh -Argument ('-NoLogo -NoProfile -NonInteractive -File "' + $wrapper + '"') -WorkingDirectory $env:GITHUB_WORKSPACE
$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -ExecutionTimeLimit (New-TimeSpan -Minutes 7)
try {
    Register-ScheduledTask -TaskName $task -Action $action -Principal $principal -Settings $settings | Out-Null
    Start-ScheduledTask -TaskName $task
    $deadline = [DateTime]::UtcNow.AddMinutes(7)
    while (!(Test-Path -LiteralPath $result) -and [DateTime]::UtcNow -lt $deadline) {
        Start-Sleep -Seconds 2
    }
    if (Test-Path -LiteralPath $log) { Get-Content -LiteralPath $log }
    if (!(Test-Path -LiteralPath $result)) {
        Get-ScheduledTaskInfo -TaskName $task | Select-Object LastRunTime, LastTaskResult
        throw 'Interactive Windows task did not finish before the deadline'
    }
    if ((Get-Content -LiteralPath $result -Raw).Trim() -ne '0') { throw 'Interactive Windows keyboard check failed' }
} finally {
    Stop-ScheduledTask -TaskName $task -ErrorAction SilentlyContinue
    Unregister-ScheduledTask -TaskName $task -Confirm:$false -ErrorAction SilentlyContinue
}
